//! Minimal local HTTP preview server (std-only) serving a real project folder.
//! - Correct MIME, range-less streaming, SPA fallback
//! - Injects a small in-page agent: error/console capture + SSE live reload
//! - Live reload via Server-Sent Events; changes detected by polling mtime
//! - No external crates

use std::collections::HashMap;
use std::io::{BufRead, BufReader, Write};
use std::net::{TcpListener, TcpStream};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::{mpsc, Arc, Mutex};
use std::thread;
use std::time::{Duration, UNIX_EPOCH};

pub struct PreviewHandle {
    pub port: u16,
    shutdown: Arc<AtomicBool>,
    reload_enabled: Arc<AtomicBool>,
    sse_clients: Arc<Mutex<Vec<mpsc::Sender<String>>>>,
    reload_tx: mpsc::Sender<String>,
}

impl PreviewHandle {
    pub fn url(&self) -> String {
        format!("http://127.0.0.1:{}/", self.port)
    }
    pub fn reload(&self) {
        let _ = self.reload_tx.send("reload".to_string());
    }
    pub fn set_reload_enabled(&self, enabled: bool) {
        self.reload_enabled.store(enabled, Ordering::SeqCst);
    }
    pub fn stop(&self) {
        self.shutdown.store(true, Ordering::SeqCst);
        if let Ok(clients) = self.sse_clients.lock() {
            for c in clients.iter() {
                let _ = c.send("close".to_string());
            }
        }
        // poke listener so accept() wakes up
        let _ = TcpStream::connect(("127.0.0.1", self.port));
    }
}

const MIME: &[(&str, &str)] = &[
    ("html", "text/html; charset=utf-8"),
    ("htm", "text/html; charset=utf-8"),
    ("css", "text/css; charset=utf-8"),
    ("js", "text/javascript; charset=utf-8"),
    ("mjs", "text/javascript; charset=utf-8"),
    ("json", "application/json; charset=utf-8"),
    ("map", "application/json; charset=utf-8"),
    ("svg", "image/svg+xml"),
    ("png", "image/png"),
    ("jpg", "image/jpeg"),
    ("jpeg", "image/jpeg"),
    ("gif", "image/gif"),
    ("webp", "image/webp"),
    ("avif", "image/avif"),
    ("ico", "image/x-icon"),
    ("woff", "font/woff"),
    ("woff2", "font/woff2"),
    ("ttf", "font/ttf"),
    ("otf", "font/otf"),
    ("eot", "application/vnd.ms-fontobject"),
    ("mp4", "video/mp4"),
    ("webm", "video/webm"),
    ("mp3", "audio/mpeg"),
    ("wav", "audio/wav"),
    ("ogg", "audio/ogg"),
    ("pdf", "application/pdf"),
    ("xml", "application/xml; charset=utf-8"),
    ("txt", "text/plain; charset=utf-8"),
    ("md", "text/plain; charset=utf-8"),
    ("wasm", "application/wasm"),
];

fn mime_for(path: &Path) -> &'static str {
    match path.extension().and_then(|e| e.to_str()).map(|s| s.to_lowercase()) {
        Some(ext) => MIME
            .iter()
            .find(|(k, _)| *k == ext)
            .map(|(_, v)| *v)
            .unwrap_or("application/octet-stream"),
        None => "application/octet-stream",
    }
}

fn is_html(path: &Path) -> bool {
    matches!(
        path.extension().and_then(|e| e.to_str()).map(|s| s.to_lowercase()),
        Some(e) if e == "html" || e == "htm"
    )
}

const AGENT_BODY: &str = include_str!("agent.js");

fn inject_agent(html: &str) -> String {
    let script = format!("<script id=\"__devplot_agent__\">{AGENT_BODY}</script>");
    let idx = html.rfind("</body>");
    match idx {
        Some(i) => format!("{}{}{}", &html[..i], script, &html[i..]),
        None => format!("{html}{script}"),
    }
}

fn safe_resolve(root: &Path, url_path: &str) -> Option<PathBuf> {
    // strip query, decode minimal %20
    let path = url_path.split('?').next().unwrap_or("");
    let path = path.split('#').next().unwrap_or("");
    let path = path.trim_start_matches('/');
    let path = path.replace("%20", " ");
    let mut out = root.to_path_buf();
    for comp in Path::new(&path).components() {
        match comp {
            std::path::Component::Normal(c) => out.push(c),
            std::path::Component::CurDir => {}
            std::path::Component::ParentDir => return None, // no escape
            _ => return None,
        }
    }
    // ensure within root
    match (out.canonicalize(), root.canonicalize()) {
        (Ok(c), Ok(r)) if c.starts_with(&r) => Some(c),
        _ => {
            if out.exists() { None } else { Some(out) } // nonexistent -> caller handles SPA fallback
        }
    }
}

fn find_index(root: &Path) -> Option<PathBuf> {
    let p = root.join("index.html");
    if p.exists() { Some(p) } else { None }
}

fn dir_mtime(root: &Path) -> u64 {
    let mut max = 0u64;
    fn walk(dir: &Path, max: &mut u64) {
        if let Ok(rd) = std::fs::read_dir(dir) {
            for e in rd.flatten() {
                let name = e.file_name().to_string_lossy().to_string();
                if matches!(name.as_str(), "node_modules" | ".git" | "target" | "dist" | ".next") {
                    continue;
                }
                let p = e.path();
                if p.is_dir() {
                    walk(&p, max);
                } else if let Ok(meta) = e.metadata() {
                    if let Ok(m) = meta.modified() {
                        let ms = m.duration_since(UNIX_EPOCH).map(|d| d.as_millis() as u64).unwrap_or(0);
                        if ms > *max { *max = ms; }
                    }
                }
            }
        }
    }
    walk(root, &mut max);
    max
}

pub fn start(root: PathBuf) -> std::io::Result<PreviewHandle> {
    let listener = TcpListener::bind(("127.0.0.1", 0))?;
    listener.set_nonblocking(false)?;
    let port = listener.local_addr()?.port();

    let shutdown = Arc::new(AtomicBool::new(false));
    let reload_enabled = Arc::new(AtomicBool::new(true));
    let sse_clients: Arc<Mutex<Vec<mpsc::Sender<String>>>> = Arc::new(Mutex::new(Vec::new()));
    let (reload_tx, reload_rx) = mpsc::channel::<String>();

    // fan-out reload events to SSE clients
    {
        let clients = sse_clients.clone();
        thread::spawn(move || {
            while let Ok(msg) = reload_rx.recv() {
                if let Ok(mut list) = clients.lock() {
                    list.retain(|tx| tx.send(msg.clone()).is_ok());
                }
            }
        });
    }

    // poll mtime -> emit reload
    {
        let shutdown = shutdown.clone();
        let reload_enabled = reload_enabled.clone();
        let reload_tx = reload_tx.clone();
        let root = root.clone();
        thread::spawn(move || {
            let last = AtomicU64::new(dir_mtime(&root));
            loop {
                if shutdown.load(Ordering::SeqCst) { break; }
                thread::sleep(Duration::from_millis(400));
                let m = dir_mtime(&root);
                if m > last.load(Ordering::SeqCst) {
                    last.store(m, Ordering::SeqCst);
                    if reload_enabled.load(Ordering::SeqCst) {
                        let _ = reload_tx.send("reload".to_string());
                    }
                }
            }
        });
    }

    // accept loop
    {
        let shutdown = shutdown.clone();
        let clients = sse_clients.clone();
        let root = root.clone();
        thread::spawn(move || {
            for stream in listener.incoming() {
                if shutdown.load(Ordering::SeqCst) { break; }
                match stream {
                    Ok(s) => {
                        let root = root.clone();
                        let clients = clients.clone();
                        thread::spawn(move || { let _ = handle_conn(s, root, clients); });
                    }
                    Err(_) => {
                        if shutdown.load(Ordering::SeqCst) { break; }
                    }
                }
            }
        });
    }

    Ok(PreviewHandle {
        port,
        shutdown,
        reload_enabled,
        sse_clients,
        reload_tx,
    })
}

fn handle_conn(
    mut stream: TcpStream,
    root: PathBuf,
    sse_clients: Arc<Mutex<Vec<mpsc::Sender<String>>>>,
) -> std::io::Result<()> {
    let mut reader = BufReader::new(stream.try_clone()?);
    let mut request_line = String::new();
    if reader.read_line(&mut request_line)? == 0 { return Ok(()); }
    let mut parts = request_line.split_whitespace();
    let _method = parts.next().unwrap_or("GET");
    let target = parts.next().unwrap_or("/").to_string();

    // consume headers
    let mut headers = HashMap::new();
    loop {
        let mut line = String::new();
        if reader.read_line(&mut line)? == 0 { break; }
        let trimmed = line.trim_end();
        if trimmed.is_empty() { break; }
        if let Some((k, v)) = trimmed.split_once(':') {
            headers.insert(k.trim().to_lowercase(), v.trim().to_string());
        }
    }

    // SSE endpoint
    if target.starts_with("/__devplot/events") {
        let (tx, rx) = mpsc::channel::<String>();
        if let Ok(mut list) = sse_clients.lock() { list.push(tx); }
        stream.write_all(b"HTTP/1.1 200 OK\r\nContent-Type: text/event-stream\r\nCache-Control: no-cache\r\nConnection: keep-alive\r\nAccess-Control-Allow-Origin: *\r\n\r\n")?;
        stream.write_all(b": connected\n\n")?;
        stream.flush()?;
        // keep open; forward events
        loop {
            match rx.recv_timeout(Duration::from_secs(15)) {
                Ok(msg) => {
                    if msg == "close" { break; }
                    let _ = stream.write_all(format!("event: reload\ndata: {msg}\n\n").as_bytes());
                    let _ = stream.flush();
                }
                Err(mpsc::RecvTimeoutError::Timeout) => {
                    if stream.write_all(b": ping\n\n").is_err() { break; }
                    let _ = stream.flush();
                }
                Err(mpsc::RecvTimeoutError::Disconnected) => break,
            }
        }
        return Ok(());
    }

    // resolve file
    let resolved = safe_resolve(&root, &target);
    let mut file_path = match resolved {
        Some(p) => p,
        None => { send_403(&mut stream)?; return Ok(()); }
    };

    // directory -> index.html inside
    if file_path.is_dir() {
        let idx = file_path.join("index.html");
        if idx.exists() { file_path = idx; }
    }

    if !file_path.exists() {
        // SPA fallback: serve root index.html for unknown routes (non-asset)
        let looks_like_asset = target.rsplit('/').next().map(|s| s.contains('.')).unwrap_or(false);
        if !looks_like_asset {
            if let Some(index) = find_index(&root) {
                return serve_file(&mut stream, &index, true);
            }
        }
        send_404(&mut stream, &target)?;
        return Ok(());
    }

    serve_file(&mut stream, &file_path, false)
}

fn serve_file(stream: &mut TcpStream, path: &Path, _fallback: bool) -> std::io::Result<()> {
    let mime = mime_for(path);
    let raw = std::fs::read(path)?;

    let body: Vec<u8> = if is_html(path) {
        let text = String::from_utf8_lossy(&raw);
        inject_agent(&text).into_bytes()
    } else {
        raw
    };

    let headers = format!(
        "HTTP/1.1 200 OK\r\nContent-Type: {mime}\r\nContent-Length: {}\r\nCache-Control: no-cache\r\nAccess-Control-Allow-Origin: *\r\n\r\n",
        body.len()
    );
    stream.write_all(headers.as_bytes())?;
    stream.write_all(&body)?;
    stream.flush()?;
    Ok(())
}

fn send_404(stream: &mut TcpStream, target: &str) -> std::io::Result<()> {
    let body = format!("404 Not Found: {target}");
    let resp = format!(
        "HTTP/1.1 404 Not Found\r\nContent-Type: text/plain; charset=utf-8\r\nContent-Length: {}\r\n\r\n{}",
        body.len(), body
    );
    stream.write_all(resp.as_bytes())?;
    Ok(())
}

fn send_403(stream: &mut TcpStream) -> std::io::Result<()> {
    let body = "403 Forbidden";
    let resp = format!(
        "HTTP/1.1 403 Forbidden\r\nContent-Type: text/plain; charset=utf-8\r\nContent-Length: {}\r\n\r\n{}",
        body.len(), body
    );
    stream.write_all(resp.as_bytes())?;
    Ok(())
}

