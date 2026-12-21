use crate::platform;
use std::sync::Mutex;
static STATUS: Mutex<String> = Mutex::new(String::new());
static BUSY: Mutex<()> = Mutex::new(());
pub fn report(s: String) {
    *STATUS.lock().unwrap() = s
}
pub fn status() -> String {
    STATUS.lock().unwrap().clone()
}
pub fn start(app: tauri::AppHandle) {
    std::thread::spawn(move || {
        let Ok(_guard) = BUSY.try_lock() else { return };
        let start = std::time::Instant::now();
        match platform::capture() {
            Err(e) => report(e),
            Ok(frame) => {
                let id = frame.id;
                let rows = String::from("[]");
                report(format!(
                    "Path of Exile 2 · {}×{} · OCR {} ms · {} строк",
                    frame.width,
                    frame.height,
                    start.elapsed().as_millis(),
                    frame.lines.len()
                ));
                let _ = app.run_on_main_thread(move || platform::show(id, rows));
            }
        }
    });
}
