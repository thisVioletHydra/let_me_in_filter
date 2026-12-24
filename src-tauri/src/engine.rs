use crate::{expedition, platform, pricing};
static LEAGUE: Mutex<String> = Mutex::new(String::new());
#[tauri::command]
pub fn select_league(app: tauri::AppHandle, league: String) -> Result<(), String> {
    if !platform::permitted() {
        return Err("Разрешите запись экрана".into());
    }
    if league.trim().is_empty() || league.len() > 80 {
        return Err("Укажите лигу".into());
    }
    use tauri_plugin_global_shortcut::GlobalShortcutExt;
    let mut selected = LEAGUE.lock().unwrap();
    if selected.is_empty() {
        app.global_shortcut()
            .register("Alt+KeyE")
            .map_err(|e| e.to_string())?;
        pricing::start();
    }
    *selected = league.trim().into();
    Ok(())
}
use std::sync::Mutex;
static STATUS: Mutex<String> = Mutex::new(String::new());
static BUSY: Mutex<()> = Mutex::new(());
pub fn report(s: String) {
    *STATUS.lock().unwrap() = s
}
pub fn enabled() -> bool {
    !LEAGUE.lock().unwrap().is_empty()
}
pub fn status() -> String {
    STATUS.lock().unwrap().clone()
}
/// Tells the window what the hotkey is doing, so every press gets a visible answer.
fn signal(app: &tauri::AppHandle, stage: &str) {
    use tauri::Emitter;
    let _ = app.emit("scan", stage);
}
pub fn start(app: tauri::AppHandle) {
    signal(&app, "pressed");
    std::thread::spawn(move || {
        let Ok(_guard) = BUSY.try_lock() else { return };
        let start = std::time::Instant::now();
        match platform::capture() {
            Err(e) => {
                report(e);
                signal(&app, "failed");
                let _ =
                    app.run_on_main_thread(|| platform::show(0, platform::badge("См. статус цен")));
            }
            Ok(frame) => {
                let id = frame.id;
                let elapsed = start.elapsed().as_millis();
                let league = LEAGUE.lock().unwrap().clone();
                let result = if !expedition::visible(&frame.lines) {
                    Err("Runeshape Combinations не найден".to_string())
                } else if league.is_empty() {
                    Err("Выберите лигу".into())
                } else {
                    pricing::with_market(&league, |market, at| {
                        let rows = expedition::evaluate(&frame.lines, market);
                        let note = format!("{} цен · {league} · прайс от {at}", rows.len());
                        (serde_json::to_string(&rows).unwrap(), note)
                    })
                };
                let (rows, note) = result.unwrap_or_else(|e| ("[]".into(), e));
                report(format!(
                    "Path of Exile 2 · {}×{} · OCR {} ms · {} строк · {note}",
                    frame.width,
                    frame.height,
                    elapsed,
                    frame.lines.len()
                ));
                signal(&app, if rows == "[]" { "failed" } else { "found" });
                let rows = if rows == "[]" {
                    platform::badge(if note.contains("не найден") {
                        "Меню не найдено"
                    } else {
                        "Нет цен · см. статус"
                    })
                } else {
                    rows
                };
                let _ = app.run_on_main_thread(move || platform::show(id, rows));
            }
        }
    });
}
