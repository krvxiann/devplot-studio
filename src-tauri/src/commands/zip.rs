use std::io::{Read, Write};
use std::path::{Component, Path, PathBuf};

/// Limits to guard against zip bombs / abuse.
const MAX_ENTRIES: usize = 20_000;
const MAX_TOTAL_UNCOMPRESSED: u64 = 2 * 1024 * 1024 * 1024; // 2 GiB
const MAX_ENTRY_SIZE: u64 = 512 * 1024 * 1024; // 512 MiB per entry

fn safe_join(root: &Path, name: &str) -> Result<PathBuf, String> {
    // Reject absolute paths and any parent-dir escapes (zip-slip).
    let rel = Path::new(name);
    if rel.is_absolute() {
        return Err(format!("unsafe absolute path in archive: {name}"));
    }
    let mut out = root.to_path_buf();
    for comp in rel.components() {
        match comp {
            Component::Normal(c) => out.push(c),
            Component::CurDir => {}
            Component::ParentDir => return Err(format!("unsafe '..' in archive path: {name}")),
            Component::RootDir | Component::Prefix(_) => {
                return Err(format!("unsafe rooted path in archive: {name}"))
            }
        }
    }
    // Final canonical check (best-effort; target may not exist yet).
    if let Ok(canon_root) = root.canonicalize() {
        // compute canonical of parent + filename without requiring existence
        let mut check = canon_root.clone();
        for comp in rel.components() {
            if let Component::Normal(c) = comp {
                check.push(c);
            }
        }
        if !check.starts_with(&canon_root) {
            return Err(format!("archive path escapes target dir: {name}"));
        }
    }
    Ok(out)
}

/// Safely extract a ZIP archive into `dest`.
/// Skips symlinks, rejects path traversal, enforces size/count limits.
#[tauri::command]
pub fn import_zip(zip_path: String, dest: String) -> Result<Vec<String>, String> {
    let zip_path = Path::new(&zip_path);
    let dest_root = PathBuf::from(&dest);

    let file = std::fs::File::open(zip_path).map_err(|e| format!("open zip {zip_path:?}: {e}"))?;
    let mut archive = zip::ZipArchive::new(file).map_err(|e| format!("read zip: {e}"))?;

    if archive.len() > MAX_ENTRIES {
        return Err(format!("archive has too many entries ({} > {MAX_ENTRIES})", archive.len()));
    }

    std::fs::create_dir_all(&dest_root).map_err(|e| format!("create dest: {e}"))?;

    let mut extracted: Vec<String> = Vec::new();
    let mut total_uncompressed: u64 = 0;

    for i in 0..archive.len() {
        let mut entry = archive.by_index(i).map_err(|e| format!("zip entry {i}: {e}"))?;

        // Skip symlinks (unix mode symlink) — never create links.
        if entry.unix_mode().map(|m| (m & 0o170000) == 0o120000).unwrap_or(false) {
            continue;
        }

        let name = entry.name().to_string();
        let out_path = safe_join(&dest_root, &name)?;

        if entry.is_dir() {
            std::fs::create_dir_all(&out_path).map_err(|e| format!("mkdir {name}: {e}"))?;
            continue;
        }

        let size = entry.size();
        if size > MAX_ENTRY_SIZE {
            return Err(format!("entry too large: {name} ({size} bytes)"));
        }
        total_uncompressed = total_uncompressed.saturating_add(size);
        if total_uncompressed > MAX_TOTAL_UNCOMPRESSED {
            return Err("archive uncompressed size exceeds safety limit".into());
        }

        if let Some(parent) = out_path.parent() {
            std::fs::create_dir_all(parent).map_err(|e| format!("mkdir parent {name}: {e}"))?;
        }

        let mut out = std::fs::File::create(&out_path).map_err(|e| format!("create {name}: {e}"))?;
        // Stream-copy with a hard cap (defense in depth against lying headers).
        let mut limited = entry.by_ref().take(MAX_ENTRY_SIZE + 1);
        let mut buf = Vec::new();
        limited.read_to_end(&mut buf).map_err(|e| format!("read {name}: {e}"))?;
        if buf.len() as u64 > MAX_ENTRY_SIZE {
            return Err(format!("entry too large while reading: {name}"));
        }
        out.write_all(&buf).map_err(|e| format!("write {name}: {e}"))?;

        extracted.push(out_path.to_string_lossy().to_string());
    }

    Ok(extracted)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rejects_path_traversal() {
        let root = std::env::temp_dir();
        assert!(safe_join(&root, "../evil.txt").is_err());
        assert!(safe_join(&root, "a/../../evil.txt").is_err());
        assert!(safe_join(&root, "/etc/passwd").is_err());
    }

    #[test]
    fn rejects_absolute() {
        let root = std::env::temp_dir();
        assert!(safe_join(&root, "C:\\\\Windows\\\\system32").is_err());
    }

    #[test]
    fn allows_normal() {
        let root = std::env::temp_dir();
        assert!(safe_join(&root, "a/b/c.txt").is_ok());
    }
}
