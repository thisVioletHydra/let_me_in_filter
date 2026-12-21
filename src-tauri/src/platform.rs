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
