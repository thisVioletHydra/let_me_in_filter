#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
#[cfg(any(target_os = "macos", windows))]
mod engine;
#[cfg(any(target_os = "macos", windows))]
mod expedition;
#[cfg(any(target_os = "macos", windows))]
mod frame;
#[cfg_attr(windows, path = "platform_windows.rs")]
#[cfg(any(target_os = "macos", windows))]
mod platform;
#[cfg(any(target_os = "macos", windows))]
mod pricing;
#[cfg(any(target_os = "macos", windows))]
mod report;
#[cfg(any(windows, target_os = "macos"))]
mod runes;
#[cfg(any(target_os = "macos", windows))]
mod update;
#[tauri::command]
fn diagnostics(app: tauri::AppHandle) -> serde_json::Value {
    #[cfg(any(target_os = "macos", windows))]
    return serde_json::json!({"supported":true,"message":engine::status(),"allowed":platform::permitted(),"enabled":engine::enabled(),"version":app.package_info().version.to_string(),"snapshot":pricing::info(),"runeCatalog":runes::revision()});
    #[cfg(not(any(target_os = "macos", windows)))]
    {
        let _ = app;
        serde_json::json!({"supported":false,"message":"Захват пока недоступен"})
    }
}
fn main() {
    let builder = tauri::Builder::default();
    #[cfg(any(target_os = "macos", windows))]
    let builder = builder.plugin(
        tauri_plugin_global_shortcut::Builder::new()
            .with_handler(|app, _, event| {
                if event.state() == tauri_plugin_global_shortcut::ShortcutState::Pressed {
                    engine::start(app.clone());
                }
            })
            .build(),
    );
    #[cfg(any(target_os = "macos", windows))]
    let builder = builder.invoke_handler(tauri::generate_handler![
        diagnostics,
        engine::arm,
        platform::permission,
        update::update_state,
        update::update_apply,
        update::update_check,
        report::report_preview,
        report::report_submit
    ]);
    #[cfg(not(any(target_os = "macos", windows)))]
    let builder = builder.invoke_handler(tauri::generate_handler![diagnostics]);
    #[cfg(any(target_os = "macos", windows))]
    let builder = builder
        .plugin(tauri_plugin_updater::Builder::new().build())
        .setup(|app| {
            #[cfg(windows)]
            platform::setup(app.handle())?;
            update::start(app.handle());
            Ok(())
        });
    // The hidden price overlay is a window too: closing the main one must quit.
    #[cfg(windows)]
    let builder = builder.on_window_event(|window, event| {
        if window.label() == "main" && matches!(event, tauri::WindowEvent::Destroyed) {
            use tauri::Manager;
            window.app_handle().exit(0);
        }
    });
    builder.run(tauri::generate_context!()).expect("Expedition");
}
