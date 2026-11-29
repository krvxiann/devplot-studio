mod commands;
mod services;

/// Application core entry point.
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .manage(commands::preview::PreviewState::default())
        .invoke_handler(tauri::generate_handler![
            commands::ai::ai_http,
            commands::export::export_zip,
            commands::preview::start_preview,
            commands::preview::stop_preview,
            commands::preview::reload_preview,
            commands::preview::set_reload_enabled,
            commands::fs::read_text_file,
            commands::fs::write_text_file,
            commands::fs::path_exists,
            commands::fs::remove_path,
            commands::fs::ensure_dir,
            commands::fs::read_dir,
            commands::fs::rename_path,
            commands::fs::copy_path,
            commands::fs::copy_dir_recursive,
            commands::fs::create_dir,
            commands::zip::import_zip,
            commands::system::app_version,
        ])
        .run(tauri::generate_context!())
        .expect("error while running DevPlot Studio");
}
