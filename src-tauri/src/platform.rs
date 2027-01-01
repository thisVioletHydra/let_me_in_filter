pub use crate::frame::{Frame, Line, badge};
use std::ffi::{CStr, CString, c_char, c_void};

type ReadPixels = unsafe extern "C" fn(*mut c_void, *const u8, usize, usize);

unsafe extern "C" {
    fn screen_access(request: bool) -> bool;
    fn scan_game(quiet: bool, target: *mut c_void, read_pixels: ReadPixels) -> *mut c_char;
    fn free_scan(p: *mut c_char);
    fn warm_ocr();
    fn set_icon(kind: i32, bytes: *const u8, count: usize);
    fn present_rows(id: u32, json: *const c_char, seconds: f64);
}
/// Swift invokes this synchronously while its tightly packed BGRA buffer is alive.
/// scan_game waits for that invocation before the owning Vec is touched again.
unsafe extern "C" fn read_pixels(target: *mut c_void, data: *const u8, w: usize, h: usize) {
    if target.is_null() || data.is_null() || !(1..=8192).contains(&w) || !(600..=1080).contains(&h) {
        return;
    }
    let pixels = unsafe { std::slice::from_raw_parts(data, w * h * 4) };
    let rewards = crate::runes::read(pixels, w, h);
    unsafe { *target.cast::<Vec<crate::frame::Reward>>() = rewards; }
}
/// A quiet capture follows prices already on screen: no placeholder and no saved frame.
pub fn capture(quiet: bool) -> Result<Frame, String> {
    // Swift returns an owned strdup buffer, released after copying.
    unsafe {
        let mut runes: Vec<crate::frame::Reward> = Vec::new();
        let p = scan_game(quiet, (&raw mut runes).cast(), read_pixels);
        if p.is_null() {
            return Err("Нет памяти".into());
        }
        let result = CStr::from_ptr(p).to_string_lossy().into_owned();
        free_scan(p);
        let mut frame: Frame = serde_json::from_str(&result).map_err(|_| {
            if result.starts_with('{') {
                "Ошибка OCR".into()
            } else {
                result
            }
        })?;
        frame.runes = runes;
        Ok(frame)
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
