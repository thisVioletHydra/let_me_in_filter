use serde::Deserialize;
use std::ffi::{CStr, CString, c_char};

#[derive(Deserialize)]
pub struct Frame {
    pub id: u32,
    pub width: u32,
    pub height: u32,
    pub lines: Vec<Line>,
}
#[derive(Deserialize)]
pub struct Line {
    pub text: String,
    pub x: f64,
    pub y: f64,
}

unsafe extern "C" {
    fn screen_access(request: bool) -> bool;
    fn scan_game() -> *mut c_char;
    fn free_scan(p: *mut c_char);
    fn present_rows(id: u32, json: *const c_char);
}
pub fn capture() -> Result<Frame, String> {
    // Swift returns an owned strdup buffer, released after copying.
    unsafe {
        let p = scan_game();
        if p.is_null() {
            return Err("Нет памяти".into());
        }
        let result = CStr::from_ptr(p).to_string_lossy().into_owned();
        free_scan(p);
        serde_json::from_str(&result).map_err(|_| {
            if result.starts_with('{') {
                "Ошибка OCR".into()
            } else {
                result
            }
        })
    }
}
pub fn show(id: u32, json: String) {
    let rows = CString::new(json).unwrap();
    // AppKit consumes the string synchronously on the main thread.
    unsafe { present_rows(id, rows.as_ptr()) }
}

pub fn permitted() -> bool {
    unsafe { screen_access(false) }
}
#[tauri::command]
pub fn permission() {
    if !unsafe { screen_access(true) } {
        let _ = std::process::Command::new("/usr/bin/open")
            .arg("x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture")
            .status();
    }
}
#[tauri::command]
pub fn preview() {
    show(0, badge("Тест · Оверлей виден"))
}
pub fn badge(text: &str) -> String {
    serde_json::json!([{"text":text,"x":0.38,"y":0.12,"best":true}]).to_string()
}
