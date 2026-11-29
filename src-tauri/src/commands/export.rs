use std::io::Write;
use std::path::Path;

const SKIP: &[&str] = &["node_modules", ".git", "target", "dist", "build", ".next", ".devplot"];

/// Export a project folder as a normal ZIP (preserving original structure; no proprietary format).
#[tauri::command]
pub fn export_zip(root: String, dest: String) -> Result<(), String> {
    let root_path = Path::new(&root);
    if !root_path.is_dir() { return Err(format!("not a directory: {root}")); }

    let file = std::fs::File::create(&dest).map_err(|e| format!("create zip: {e}"))?;
    let mut zip = zip::ZipWriter::new(file);
    let options = zip::write::SimpleFileOptions::default()
        .compression_method(zip::CompressionMethod::Deflated);

    let base = root_path.canonicalize().unwrap_or_else(|_| root_path.to_path_buf());
    add_dir(&mut zip, &base, &base, options).map_err(|e| e.to_string())?;
    zip.finish().map_err(|e| e.to_string())?;
    Ok(())
}

fn add_dir(
    zip: &mut zip::ZipWriter<std::fs::File>,
    base: &Path,
    dir: &Path,
    options: zip::write::SimpleFileOptions,
) -> std::io::Result<()> {
    for entry in std::fs::read_dir(dir)? {
        let entry = entry?;
        let name = entry.file_name().to_string_lossy().to_string();
        if SKIP.contains(&name.as_str()) { continue; }
        let path = entry.path();
        let rel = path.strip_prefix(base).unwrap_or(&path).to_string_lossy().replace('\\', "/");
        if path.is_dir() {
            zip.add_directory(format!("{rel}/"), options)?;
            add_dir(zip, base, &path, options)?;
        } else if let Ok(data) = std::fs::read(&path) {
            zip.start_file(rel, options)?;
            zip.write_all(&data)?;
        }
    }
    Ok(())
}
