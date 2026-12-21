#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
#[cfg(target_os = "macos")]
mod engine;
#[cfg(target_os = "macos")]
mod platform;
#[tauri::command]
fn diagnostics() -> String {
    #[cfg(target_os = "macos")]
    return engine::status();
    #[cfg(not(target_os = "macos"))]
    format!("{} · захват пока недоступен", std::env::consts::OS)
}
fn main() {
    let builder = tauri::Builder::default();
    #[cfg(target_os = "macos")]
    let builder = builder
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(|app, _, event| {
                    if event.state() == tauri_plugin_global_shortcut::ShortcutState::Pressed {
                        engine::start(app.clone());
                    }
                })
                .build(),
        )
        .setup(|app| {
            use tauri_plugin_global_shortcut::GlobalShortcutExt;
            if let Err(e) = app.global_shortcut().register("Control+Shift+KeyE") {
                engine::report(e.to_string());
            }
            Ok(())
        });
    builder
        .invoke_handler(tauri::generate_handler![diagnostics])
        .run(tauri::generate_context!())
        .expect("Loot Studio");
}
