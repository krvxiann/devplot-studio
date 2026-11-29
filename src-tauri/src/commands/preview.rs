use std::path::PathBuf;
use std::process::Child;
use std::sync::Mutex;

use serde::Serialize;

use crate::services::preview_server::{self, PreviewHandle};

#[derive(Default)]
pub struct PreviewState {
    inner: Mutex<Option<PreviewHandle>>,
    vite_child: Mutex<Option<Child>>,
}

#[derive(Serialize)]
pub struct PreviewInfo {
    pub url: String,
    pub port: u16,
    pub mode: String,
}

fn is_vite_project(root: &std::path::Path) -> bool {
    let pkg = root.join("package.json");
    if !pkg.exists() { return false; }
    if let Ok(text) = std::fs::read_to_string(pkg) {
        if let Ok(json) = serde_json::from_str::<serde_json::Value>(&text) {
            let has_vite = json.get("devDependencies").and_then(|d| d.get("vite")).is_some()
                || json.get("dependencies").and_then(|d| d.get("vite")).is_some();
            let has_dev = json.get("scripts").and_then(|s| s.get("dev")).is_some();
            return has_vite && has_dev;
        }
    }
    false
}

/// Start preview. Vite projects are served by Vite itself; otherwise a built-in static server.
#[tauri::command]
pub fn start_preview(state: tauri::State<'_, PreviewState>, root: String) -> Result<PreviewInfo, String> {
    stop_preview_inner(&state);

    let root_path = PathBuf::from(&root);
    if !root_path.exists() {
        return Err(format!("project root does not exist: {root}"));
    }

    if is_vite_project(&root_path) {
        return start_vite(state, root_path);
    }

    let handle = preview_server::start(root_path.clone()).map_err(|e| format!("start preview server: {e}"))?;
    let info = PreviewInfo { url: handle.url(), port: handle.port, mode: "static".into() };
    *state.inner.lock().map_err(|e| e.to_string())? = Some(handle);
    Ok(info)
}

fn start_vite(state: tauri::State<'_, PreviewState>, root: PathBuf) -> Result<PreviewInfo, String> {
    // pick a port; let Vite choose then parse — we use strictPort on a high port
    let port: u16 = 5173;
    let npm = if cfg!(windows) { "npx.cmd" } else { "npx" };
    let child = std::process::Command::new(npm)
        .args(["vite", "--host", "127.0.0.1", "--port", &port.to_string(), "--strictPort"])
        .current_dir(&root)
        .spawn()
        .map_err(|e| format!("spawn vite: {e}"))?;

    *state.vite_child.lock().map_err(|e| e.to_string())? = Some(child);
    Ok(PreviewInfo {
        url: format!("http://127.0.0.1:{port}/"),
        port,
        mode: "vite".into(),
    })
}

fn stop_preview_inner(state: &tauri::State<'_, PreviewState>) {
    if let Ok(mut guard) = state.inner.lock() {
        if let Some(handle) = guard.take() { handle.stop(); }
    }
    if let Ok(mut guard) = state.vite_child.lock() {
        if let Some(mut child) = guard.take() { let _ = child.kill(); }
    }
}

#[tauri::command]
pub fn stop_preview(state: tauri::State<'_, PreviewState>) -> Result<(), String> {
    stop_preview_inner(&state);
    Ok(())
}

#[tauri::command]
pub fn set_reload_enabled(state: tauri::State<'_, PreviewState>, enabled: bool) -> Result<(), String> {
    if let Ok(guard) = state.inner.lock() {
        if let Some(handle) = guard.as_ref() { handle.set_reload_enabled(enabled); }
    }
    Ok(())
}

#[tauri::command]
pub fn reload_preview(state: tauri::State<'_, PreviewState>) -> Result<(), String> {
    if let Ok(guard) = state.inner.lock() {
        if let Some(handle) = guard.as_ref() { handle.reload(); }
    }
    Ok(())
}
