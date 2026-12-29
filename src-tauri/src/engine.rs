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
        platform::warm();
    }
    *selected = league.trim().into();
    Ok(())
}
use std::sync::{
    Mutex,
    atomic::{AtomicU64, Ordering},
};
use std::time::{Duration, Instant};
static STATUS: Mutex<String> = Mutex::new(String::new());
static BUSY: Mutex<()> = Mutex::new(());
/// Counts hotkey presses, so a new one ends the watch of the previous prices.
static PRESS: AtomicU64 = AtomicU64::new(0);
/// Longest time prices stay up while the reward list is open.
const WATCH: Duration = Duration::from_secs(300);
pub fn report(s: String) {
    *STATUS.lock().unwrap() = s
}
pub fn enabled() -> bool {
    !LEAGUE.lock().unwrap().is_empty()
}
pub fn status() -> String {
    STATUS.lock().unwrap().clone()
}
/// Where the scan log and the last frame live.
pub fn log_dir() -> Option<std::path::PathBuf> {
    let (variable, folder) = if cfg!(windows) {
        ("LOCALAPPDATA", "Expedition/logs")
    } else {
        ("HOME", "Library/Logs/Expedition")
    };
    std::env::var_os(variable).map(|root| std::path::Path::new(&root).join(folder))
}
/// Appends one scan to `scan.log` in that folder, keeping the file small.
pub fn record(entry: &str) {
    use std::io::Write;
    let Some(dir) = log_dir() else {
        return;
    };
    let path = dir.join("scan.log");
    let _ = std::fs::create_dir_all(&dir);
    if std::fs::metadata(&path).is_ok_and(|file| file.len() > 1_000_000) {
        let _ = std::fs::remove_file(&path);
    }
    let at = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map_or(0, |time| time.as_secs());
    if let Ok(mut file) = std::fs::OpenOptions::new()
        .create(true)
        .append(true)
        .open(path)
    {
        let _ = writeln!(file, "{at} {entry}");
    }
}
/// Tells the window what the hotkey is doing, so every press gets a visible answer.
fn signal(app: &tauri::AppHandle, stage: &str) {
    use tauri::Emitter;
    let _ = app.emit("scan", stage);
}
pub fn start(app: tauri::AppHandle) {
    signal(&app, "pressed");
    std::thread::spawn(move || {
        let Ok(guard) = BUSY.try_lock() else { return };
        let press = PRESS.fetch_add(1, Ordering::SeqCst) + 1;
        match platform::capture(false) {
            Err(e) => {
                record(&e);
                report(e);
                signal(&app, "failed");
                let _ = app.run_on_main_thread(|| {
                    platform::show(0, platform::badge("См. статус цен"), 8.)
                });
            }
            Ok(frame) => {
                let id = frame.id;
                let league = LEAGUE.lock().unwrap().clone();
                let result = read(&frame, &league);
                let (rows, note) = match result {
                    Ok((rows, at)) => {
                        let note =
                            format!("{} строк наград · {league} · прайс от {at}", rows.len());
                        (rows, note)
                    }
                    Err(e) => (Vec::new(), e),
                };
                let summary = format!(
                    "Path of Exile 2 · {}×{} · захват {} ms · OCR {} ms · {} строк · по рунам {} · {note}",
                    frame.width,
                    frame.height,
                    frame.capture_ms,
                    frame.ocr_ms,
                    frame.lines.len(),
                    frame.runes.len()
                );
                // Only the left part, where the list is: the log may end up in a bug report,
                // and the rest of the screen has chat and names.
                let edge = 600. * f64::from(frame.height) / 1080. / f64::from(frame.width);
                let text: Vec<&str> = frame
                    .lines
                    .iter()
                    .filter(|line| line.x < edge)
                    .map(|line| line.text.as_str())
                    .collect();
                record(&format!(
                    "{summary}\n{}\n{}",
                    crate::report::LIST,
                    text.join("\n")
                ));
                report(summary);
                signal(&app, if rows.is_empty() { "failed" } else { "found" });
                if rows.is_empty() {
                    let badge = platform::badge(if note.contains("не найден") {
                        "Меню не найдено"
                    } else {
                        "Нет цен · см. статус"
                    });
                    let _ = app.run_on_main_thread(move || platform::show(id, badge, 8.));
                    return;
                }
                present(&app, press, id, &rows);
                drop(guard);
                watch(&app, press, id, &league, rows);
            }
        }
    });
}
fn read(frame: &platform::Frame, league: &str) -> Result<(Vec<expedition::Row>, String), String> {
    if !expedition::visible(&frame.lines) && frame.runes.len() < 2 {
        return Err(
            "Список наград не найден. Откройте «Рунотворческие комбинации» (Runeshape Combinations) и нажмите горячую клавишу ещё раз"
                .into(),
        );
    }
    if league.is_empty() {
        return Err("Выберите лигу".into());
    }
    pricing::with_market(league, |market, at| {
        (
            expedition::evaluate(&frame.lines, &frame.runes, market),
            at.to_string(),
        )
    })
}
/// Draws the prices unless a later press has taken over the overlay. Empty rows hide it.
fn present(app: &tauri::AppHandle, press: u64, id: u32, rows: &[expedition::Row]) {
    let json = serde_json::to_string(rows).unwrap();
    let _ = app.run_on_main_thread(move || {
        if PRESS.load(Ordering::SeqCst) == press {
            platform::show(id, json, WATCH.as_secs_f64());
        }
    });
}
/// While prices are on screen, rereads the game: they follow a scroll and leave with the list.
/// One unreadable frame is ignored, so a tooltip or an OCR slip does not blink them.
fn watch(
    app: &tauri::AppHandle,
    press: u64,
    id: u32,
    league: &str,
    mut shown: Vec<expedition::Row>,
) {
    let started = Instant::now();
    let mut misses = 0;
    while misses < 2 && started.elapsed() < WATCH {
        std::thread::sleep(Duration::from_millis(250));
        let Ok(_guard) = BUSY.lock() else { break };
        if PRESS.load(Ordering::SeqCst) != press {
            return;
        }
        let Ok(frame) = platform::capture(true) else {
            break;
        };
        match read(&frame, league) {
            Ok((rows, _)) if frame.id == id && !rows.is_empty() => {
                misses = 0;
                if !expedition::same(&shown, &rows) {
                    present(app, press, id, &rows);
                    shown = rows;
                }
            }
            _ => misses += 1,
        }
    }
    record(&format!(
        "цены убраны через {} с",
        started.elapsed().as_secs()
    ));
    present(app, press, id, &[]);
}
