use std::fs;
use std::path::{Path, PathBuf};

use serde::Serialize;

/// A single directory entry returned by `read_dir`.
#[derive(Serialize)]
pub struct DirEntry {
    pub name: String,
    pub path: String,
    pub is_dir: bool,
}

fn to_string(path: &Path) -> String {
    path.to_string_lossy().to_string()
}

/// Read a UTF-8 text file.
#[tauri::command]
pub fn read_text_file(path: String) -> Result<String, String> {
    fs::read_to_string(Path::new(&path)).map_err(|e| format!("read_text_file {path}: {e}"))
}

/// Write a UTF-8 text file, creating parent directories as needed.
#[tauri::command]
pub fn write_text_file(path: String, contents: String) -> Result<(), String> {
    let p = PathBuf::from(&path);
    if let Some(parent) = p.parent() {
        fs::create_dir_all(parent).map_err(|e| format!("create parent for {path}: {e}"))?;
    }
    fs::write(&p, contents).map_err(|e| format!("write_text_file {path}: {e}"))
}

/// Whether a path exists.
#[tauri::command]
pub fn path_exists(path: String) -> bool {
    Path::new(&path).exists()
}

/// Remove a file or directory (recursively for directories).
/// NOTE: callers are responsible for confirmation; the AI layer enforces workspace sandboxing.
#[tauri::command]
pub fn remove_path(path: String) -> Result<(), String> {
    let p = Path::new(&path);
    if !p.exists() {
        return Ok(());
    }
    if p.is_dir() {
        fs::remove_dir_all(p).map_err(|e| format!("remove_dir_all {path}: {e}"))
    } else {
        fs::remove_file(p).map_err(|e| format!("remove_file {path}: {e}"))
    }
}

/// Create a directory (and parents).
#[tauri::command]
pub fn ensure_dir(path: String) -> Result<(), String> {
    fs::create_dir_all(Path::new(&path)).map_err(|e| format!("ensure_dir {path}: {e}"))
}

/// List immediate children of a directory.
#[tauri::command]
pub fn read_dir(path: String) -> Result<Vec<DirEntry>, String> {
    let p = Path::new(&path);
    let read = fs::read_dir(p).map_err(|e| format!("read_dir {path}: {e}"))?;
    let mut out = Vec::new();
    for entry in read {
        let entry = entry.map_err(|e| format!("read_dir entry {path}: {e}"))?;
        let meta = entry.metadata().map_err(|e| format!("metadata {path}: {e}"))?;
        out.push(DirEntry {
            name: entry.file_name().to_string_lossy().to_string(),
            path: to_string(&entry.path()),
            is_dir: meta.is_dir(),
        });
    }
    out.sort_by(|a, b| b.is_dir.cmp(&a.is_dir).then(a.name.to_lowercase().cmp(&b.name.to_lowercase())));
    Ok(out)
}

/// Rename / move a path.
#[tauri::command]
pub fn rename_path(from: String, to: String) -> Result<(), String> {
    let to_path = PathBuf::from(&to);
    if let Some(parent) = to_path.parent() {
        fs::create_dir_all(parent).map_err(|e| format!("create parent for {to}: {e}"))?;
    }
    fs::rename(Path::new(&from), &to_path).map_err(|e| format!("rename {from} -> {to}: {e}"))
}

/// Copy a file. (Directory copy is handled at a higher layer.)
#[tauri::command]
pub fn copy_path(from: String, to: String) -> Result<(), String> {
    let to_path = PathBuf::from(&to);
    if let Some(parent) = to_path.parent() {
        fs::create_dir_all(parent).map_err(|e| format!("create parent for {to}: {e}"))?;
    }
    fs::copy(Path::new(&from), &to_path)
        .map(|_| ())
        .map_err(|e| format!("copy {from} -> {to}: {e}"))
}

/// Recursively copy a directory. Symlinks are skipped for safety.
#[tauri::command]
pub fn copy_dir_recursive(from: String, to: String) -> Result<(), String> {
    let src = std::path::Path::new(&from);
    let dst = std::path::PathBuf::from(&to);
    if !src.is_dir() {
        return Err(format!("copy_dir_recursive: {from} is not a directory"));
    }
    copy_dir(src, &dst).map_err(|e| format!("copy_dir_recursive {from} -> {to}: {e}"))
}

fn copy_dir(src: &std::path::Path, dst: &std::path::Path) -> std::io::Result<()> {
    std::fs::create_dir_all(dst)?;
    for entry in std::fs::read_dir(src)? {
        let entry = entry?;
        let ty = entry.file_type()?;
        // skip symlinks entirely (security: no escape via links)
        if ty.is_symlink() {
            continue;
        }
        let name = entry.file_name();
        // skip VCS/build output
        if name == ".git" || name == "node_modules" || name == "target" {
            continue;
        }
        // never copy a destination that lives inside the source (recursion guard);
        // e.g. restore point root/.devplot/restore/X under source root
        if ty.is_dir() && dst.starts_with(entry.path()) {
            continue;
        }
        let target = dst.join(&name);
        if ty.is_dir() {
            copy_dir(&entry.path(), &target)?;
        } else {
            std::fs::copy(entry.path(), &target)?;
        }
    }
    Ok(())
}

/// Create a single directory (and parents).
#[tauri::command]
pub fn create_dir(path: String) -> Result<(), String> {
    std::fs::create_dir_all(std::path::Path::new(&path)).map_err(|e| format!("create_dir {path}: {e}"))
}
