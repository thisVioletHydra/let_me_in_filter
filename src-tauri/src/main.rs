#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
#[cfg(target_os = "macos")]
mod engine;
#[cfg(target_os = "macos")]
mod expedition;
#[cfg(target_os = "macos")]
mod platform;
#[cfg(target_os = "macos")]
mod pricing;
#[tauri::command]
fn diagnostics() -> serde_json::Value {
    #[cfg(target_os = "macos")]
    let message = engine::status();
    #[cfg(not(target_os = "macos"))]
    let message = "Захват пока недоступен";
    serde_json::json!({"supported":cfg!(target_os="macos"),"message":message})
}
fn main() {
    let builder = tauri::Builder::default();
    #[cfg(target_os = "macos")]
    let builder = builder.plugin(
        tauri_plugin_global_shortcut::Builder::new()
            .with_handler(|app, _, event| {
                if event.state() == tauri_plugin_global_shortcut::ShortcutState::Pressed {
                    engine::start(app.clone());
                }
            })
            .build(),
    );
    #[cfg(target_os = "macos")]
    let builder =
        builder.invoke_handler(tauri::generate_handler![diagnostics, engine::select_league]);
    #[cfg(not(target_os = "macos"))]
    let builder = builder.invoke_handler(tauri::generate_handler![diagnostics]);
    builder
        .run(tauri::generate_context!())
        .expect("Loot Studio");
}
