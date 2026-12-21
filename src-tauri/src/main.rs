#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
#[tauri::command]
fn diagnostics() -> String {
    format!(
        "Loot Studio {} · {}",
        env!("CARGO_PKG_VERSION"),
        std::env::consts::OS
    )
}
fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![diagnostics])
        .run(tauri::generate_context!())
        .expect("Loot Studio");
}
