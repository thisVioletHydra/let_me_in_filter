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
    return serde_json::json!({"supported":true,"message":engine::status(),"allowed":platform::permitted(),"enabled":engine::enabled(),"snapshot":pricing::info()});
    #[cfg(not(target_os = "macos"))]
    serde_json::json!({"supported":false,"message":"Захват пока недоступен"})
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
    let builder = builder.invoke_handler(tauri::generate_handler![
        diagnostics,
        engine::select_league,
        platform::permission,
        platform::preview
    ]);
    #[cfg(not(target_os = "macos"))]
    let builder = builder.invoke_handler(tauri::generate_handler![diagnostics]);
    builder
        .run(tauri::generate_context!())
        .expect("Loot Studio");
}
