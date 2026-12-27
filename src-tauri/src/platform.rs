use serde::Deserialize;
use std::ffi::{CStr, CString, c_char};

#[derive(Deserialize)]
pub struct Frame {
    pub id: u32,
    pub width: u32,
    pub height: u32,
    pub lines: Vec<Line>,
    #[serde(rename = "captureMs")]
    pub capture_ms: u64,
    #[serde(rename = "ocrMs")]
    pub ocr_ms: u64,
}
#[derive(Deserialize)]
pub struct Line {
    pub text: String,
    pub x: f64,
    pub y: f64,
}

unsafe extern "C" {
    fn screen_access(request: bool) -> bool;
    fn scan_game(quiet: bool) -> *mut c_char;
    fn free_scan(p: *mut c_char);
    fn warm_ocr();
    fn set_icon(kind: i32, bytes: *const u8, count: usize);
    fn present_rows(id: u32, json: *const c_char, seconds: f64);
}
/// A quiet capture follows prices already on screen: no placeholder and no saved frame.
pub fn capture(quiet: bool) -> Result<Frame, String> {
    // Swift returns an owned strdup buffer, released after copying.
    unsafe {
        let p = scan_game(quiet);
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
pub fn warm() {
    let icons: [&[u8]; 2] = [
        include_bytes!("money/chaos.webp"),
        include_bytes!("money/divine.webp"),
    ];
    for (kind, icon) in (0..).zip(icons) {
        // Swift copies the bytes before returning.
        unsafe { set_icon(kind, icon.as_ptr(), icon.len()) }
    }
    std::thread::spawn(|| unsafe { warm_ocr() });
}
pub fn show(id: u32, json: String, seconds: f64) {
    let rows = CString::new(json).unwrap();
    // AppKit consumes the string synchronously on the main thread.
    unsafe { present_rows(id, rows.as_ptr(), seconds) }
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
pub fn badge(text: &str) -> String {
    serde_json::json!([{"text":text,"x":0.38,"y":0.12,"best":false}]).to_string()
}
