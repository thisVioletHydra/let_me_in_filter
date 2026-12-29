//! Windows side of the checker: the same calls as `platform.rs` gives the Mac.
//! The game is copied from the screen with GDI, read by the built-in Windows OCR,
//! and prices are drawn by a click-through window that is excluded from capture.
use std::io::Write;
use std::sync::{
    OnceLock,
    atomic::{AtomicU64, AtomicUsize, Ordering},
};
use std::time::{Duration, Instant};

use tauri::{AppHandle, Emitter, Manager, PhysicalPosition, PhysicalSize};
use windows::Globalization::Language;
use windows::Graphics::Imaging::{BitmapPixelFormat, SoftwareBitmap};
use windows::Media::Ocr::OcrEngine;
use windows::Storage::Streams::DataWriter;
use windows::Win32::Foundation::{HWND, POINT, RECT};
use windows::Win32::Graphics::Gdi::{
    BI_RGB, BITMAPINFO, BITMAPINFOHEADER, CAPTUREBLT, ClientToScreen, CreateCompatibleDC,
    CreateDIBSection, DIB_RGB_COLORS, DeleteDC, DeleteObject, GetDC, HALFTONE, HDC, ReleaseDC,
    SRCCOPY, SelectObject, SetStretchBltMode, StretchBlt,
};
use windows::Win32::System::WinRT::{RO_INIT_MULTITHREADED, RoInitialize};
use windows::Win32::UI::WindowsAndMessaging::{GetClientRect, GetForegroundWindow, GetWindowTextW};
use windows::core::HSTRING;

pub use crate::frame::{Frame, Line, Reward, badge};

const NO_OCR: &str = "Нет распознавания текста Windows. Параметры → Время и язык → Язык и регион → Добавить язык → язык клиента игры (Русский или English), затем перезапустите программу";
const NO_RUSSIAN: &str = "Если игра на русском, добавьте в Windows русский язык (Параметры → Время и язык → Язык и регион) и перезапустите программу";

/// The client language is not asked: both are tried, the one that last found the list first.
const LANGUAGES: [&str; 2] = ["ru", "en-US"];
static LAST: AtomicUsize = AtomicUsize::new(0);
static APP: OnceLock<AppHandle> = OnceLock::new();
/// Every redraw starts a new generation, which ends the watcher of the previous one.
static GENERATION: AtomicU64 = AtomicU64::new(0);

/// Creates the price overlay. Call once, on the main thread.
pub fn setup(app: &AppHandle) -> tauri::Result<()> {
    let _ = APP.set(app.clone());
    let overlay = tauri::WebviewWindowBuilder::new(
        app,
        "overlay",
        tauri::WebviewUrl::App("overlay.html".into()),
    )
    .title("Экспедиция · цены")
    .transparent(true)
    .decorations(false)
    .shadow(false)
    .resizable(false)
    .always_on_top(true)
    .skip_taskbar(true)
    .focused(false)
    .focusable(false)
    .visible(false)
    // The OCR must read the game, never our own prices.
    .content_protected(true)
    .build()?;
    overlay.set_ignore_cursor_events(true)
}

/// The focused game window and its client area in screen pixels.
fn game() -> Option<(u32, RECT)> {
    unsafe {
        let window = GetForegroundWindow();
        let mut title = [0u16; 64];
        let length = GetWindowTextW(window, &mut title).max(0) as usize;
        if String::from_utf16_lossy(&title[..length]) != "Path of Exile 2" {
            return None;
        }
        let mut rect = RECT::default();
        GetClientRect(window, &mut rect).ok()?;
        let mut origin = POINT::default();
        if !ClientToScreen(window, &mut origin).as_bool() || rect.right <= 300 {
            return None;
        }
        Some((
            window.0 as usize as u32,
            RECT {
                left: origin.x,
                top: origin.y,
                right: origin.x + rect.right,
                bottom: origin.y + rect.bottom,
            },
        ))
    }
}

/// Copies a screen area into BGRA pixels, scaled to `width` × `height`.
fn grab(area: RECT, width: i32, height: i32) -> Option<Vec<u8>> {
    let screen = unsafe { GetDC(None::<HWND>) };
    let pixels = copy(screen, area, width, height);
    unsafe { ReleaseDC(None, screen) };
    pixels
}

fn copy(screen: HDC, area: RECT, width: i32, height: i32) -> Option<Vec<u8>> {
    unsafe {
        let memory = CreateCompatibleDC(Some(screen));
        let info = BITMAPINFO {
            bmiHeader: BITMAPINFOHEADER {
                biSize: size_of::<BITMAPINFOHEADER>() as u32,
                biWidth: width,
                // Negative height: rows go from the top down.
                biHeight: -height,
                biPlanes: 1,
                biBitCount: 32,
                biCompression: BI_RGB.0,
                ..Default::default()
            },
            ..Default::default()
        };
        let mut bits = std::ptr::null_mut();
        let mut pixels = None;
        if let Ok(bitmap) =
            CreateDIBSection(Some(memory), &info, DIB_RGB_COLORS, &mut bits, None, 0)
        {
            let previous = SelectObject(memory, bitmap.into());
            SetStretchBltMode(memory, HALFTONE);
            if StretchBlt(
                memory,
                0,
                0,
                width,
                height,
                Some(screen),
                area.left,
                area.top,
                area.right - area.left,
                area.bottom - area.top,
                SRCCOPY | CAPTUREBLT,
            )
            .as_bool()
            {
                let size = width as usize * height as usize * 4;
                pixels = Some(std::slice::from_raw_parts(bits.cast::<u8>(), size).to_vec());
            }
            SelectObject(memory, previous);
            let _ = DeleteObject(bitmap.into());
        }
        let _ = DeleteDC(memory);
        pixels
    }
}

fn engine(language: &str) -> Option<OcrEngine> {
    // Every capture thread needs the runtime; a repeated call is harmless.
    let _ = unsafe { RoInitialize(RO_INIT_MULTITHREADED) };
    let language = Language::CreateLanguage(&HSTRING::from(language)).ok()?;
    OcrEngine::TryCreateFromLanguage(&language).ok()
}

/// Installed engines, the one that last found the list first. Without either pack
/// the engine of the user's own languages may still read the names.
fn engines() -> Result<Vec<(usize, OcrEngine)>, String> {
    let first = LAST.load(Ordering::SeqCst);
    let mut found: Vec<(usize, OcrEngine)> = [first, 1 - first]
        .into_iter()
        .filter_map(|i| Some((i, engine(LANGUAGES[i])?)))
        .collect();
    if found.is_empty() {
        let engine = OcrEngine::TryCreateFromUserProfileLanguages().map_err(|_| NO_OCR)?;
        found.push((first, engine));
    }
    Ok(found)
}

fn recognize(
    engine: &OcrEngine,
    pixels: &[u8],
    width: i32,
    height: i32,
) -> windows::core::Result<Vec<Line>> {
    let writer = DataWriter::new()?;
    writer.WriteBytes(pixels)?;
    let bitmap = SoftwareBitmap::CreateCopyFromBuffer(
        &writer.DetachBuffer()?,
        BitmapPixelFormat::Bgra8,
        width,
        height,
    )?;
    let mut lines = Vec::new();
    for line in engine.RecognizeAsync(&bitmap)?.join()?.Lines()? {
        // The OCR joins text at the same height across the screen, such as a list row
        // and a tooltip beside it: a gap wider than the letters are tall splits them.
        let mut piece: Option<(String, f32, f32, f32)> = None;
        let mut push = |(text, right, top, bottom): (String, f32, f32, f32)| {
            lines.push(Line {
                text,
                x: f64::from(right) / f64::from(width),
                y: f64::from(top + bottom) / 2. / f64::from(height),
            });
        };
        for word in line.Words()? {
            let r = word.BoundingRect()?;
            let text = word.Text()?.to_string();
            match &mut piece {
                Some((joined, right, top, bottom))
                    if r.X - *right <= 2. * (*bottom - *top).max(r.Height) =>
                {
                    joined.push(' ');
                    joined.push_str(&text);
                    *right = r.X + r.Width;
                    *top = top.min(r.Y);
                    *bottom = bottom.max(r.Y + r.Height);
                }
                _ => {
                    if let Some(done) = piece.replace((text, r.X + r.Width, r.Y, r.Y + r.Height)) {
                        push(done);
                    }
                }
            }
        }
        if let Some(done) = piece {
            push(done);
        }
    }
    Ok(lines)
}

/// The last scanned frame stays on this PC so a missed price can be reproduced.
fn keep_frame(pixels: &[u8], width: i32, height: i32) {
    let Some(dir) = crate::engine::log_dir() else {
        return;
    };
    let _ = std::fs::create_dir_all(&dir);
    let Ok(mut file) = std::fs::File::create(dir.join("last.bmp")) else {
        return;
    };
    let mut head = Vec::with_capacity(54);
    head.extend(b"BM");
    head.extend((54 + pixels.len() as u32).to_le_bytes());
    head.extend([0; 4]);
    head.extend(54u32.to_le_bytes());
    head.extend(40u32.to_le_bytes());
    head.extend(width.to_le_bytes());
    head.extend((-height).to_le_bytes());
    head.extend(1u16.to_le_bytes());
    head.extend(32u16.to_le_bytes());
    head.extend([0; 24]);
    let _ = file.write_all(&head).and_then(|()| file.write_all(pixels));
}

/// Small interface text reads better enlarged, up to the largest image the OCR takes.
fn scaled(width: i32, height: i32) -> Result<(i32, i32), String> {
    let limit = f64::from(OcrEngine::MaxImageDimension().map_err(|e| e.message())?);
    let scale = (limit / f64::from(width.max(height))).min(2.);
    Ok((
        (f64::from(width) * scale) as i32,
        (f64::from(height) * scale) as i32,
    ))
}

/// Reads the picture with each language until one shows the reward list.
fn read(
    engines: &[(usize, OcrEngine)],
    pixels: &[u8],
    width: i32,
    height: i32,
) -> Result<(Vec<Line>, bool), String> {
    let mut lines = Vec::new();
    for (language, engine) in engines {
        let found = recognize(engine, pixels, width, height).map_err(|_| "Ошибка OCR")?;
        if crate::expedition::visible(&found) {
            LAST.store(*language, Ordering::SeqCst);
            return Ok((found, true));
        }
        // The log keeps the first reading when neither language finds the list.
        if lines.is_empty() {
            lines = found;
        }
    }
    Ok((lines, false))
}

/// A quiet capture follows prices already on screen: no placeholder and no saved frame.
pub fn capture(quiet: bool) -> Result<Frame, String> {
    let engines = engines()?;
    let (id, area) = game().ok_or("Path of Exile 2 вне фокуса")?;
    if !quiet {
        show(id, badge("Читаю награды…"), 8.);
    }
    let started = Instant::now();
    let (width, height) = scaled(area.right - area.left, area.bottom - area.top)?;
    let pixels = grab(area, width, height).ok_or("Не удалось снять окно PoE 2")?;
    let capture_ms = started.elapsed().as_millis() as u64;
    let runes = crate::runes::read(&pixels, width as usize, height as usize);
    let (lines, listed) = read(&engines, &pixels, width, height)?;
    let ocr_ms = started.elapsed().as_millis() as u64 - capture_ms;
    if !quiet {
        keep_frame(&pixels, width, height);
        if !listed && runes.len() < 2 && engine(LANGUAGES[0]).is_none() {
            crate::engine::report(NO_RUSSIAN.into());
            return Err(NO_RUSSIAN.into());
        }
    }
    Ok(Frame {
        id,
        width: width as u32,
        height: height as u32,
        lines,
        runes,
        capture_ms,
        ocr_ms,
    })
}

// The OCR engine loads its model on the first request. Pay that at launch.
pub fn warm() {
    std::thread::spawn(|| match engines() {
        Ok(engines) => {
            for (_, engine) in engines {
                let _ = recognize(&engine, &vec![0; 640 * 360 * 4], 640, 360);
            }
        }
        Err(e) => crate::engine::report(e),
    });
}

/// Draws price rows over the game (`id`), or a message over the main screen (`id` 0).
/// Empty rows hide the overlay. It also hides on a focus change, a moved game or a timeout.
pub fn show(id: u32, json: String, seconds: f64) {
    let generation = GENERATION.fetch_add(1, Ordering::SeqCst) + 1;
    let Some(app) = APP.get() else { return };
    let Some(window) = app.get_webview_window("overlay") else {
        return;
    };
    let place = |id: u32| -> Option<(i32, i32, u32, u32)> {
        if id == 0 {
            let screen = window.primary_monitor().ok().flatten()?;
            let (at, size) = (screen.position(), screen.size());
            return Some((at.x, at.y, size.width, size.height));
        }
        let (_, r) = game().filter(|(current, _)| *current == id)?;
        Some((
            r.left,
            r.top,
            (r.right - r.left) as u32,
            (r.bottom - r.top) as u32,
        ))
    };
    let Some(bounds) = place(id).filter(|_| json != "[]") else {
        let _ = window.hide();
        return;
    };
    let _ = window.set_position(PhysicalPosition::new(bounds.0, bounds.1));
    let _ = window.set_size(PhysicalSize::new(bounds.2, bounds.3));
    let _ = window.emit_to("overlay", "rows", json);
    let _ = window.show();
    let app = app.clone();
    std::thread::spawn(move || {
        let started = Instant::now();
        loop {
            std::thread::sleep(Duration::from_millis(100));
            if GENERATION.load(Ordering::SeqCst) != generation {
                return;
            }
            let same = id == 0
                || game().is_some_and(|(current, r)| {
                    current == id && r.left == bounds.0 && r.top == bounds.1
                });
            if !same || started.elapsed().as_secs_f64() >= seconds {
                break;
            }
        }
        let handle = app.clone();
        let _ = app.run_on_main_thread(move || {
            if GENERATION.load(Ordering::SeqCst) == generation
                && let Some(window) = handle.get_webview_window("overlay")
            {
                let _ = window.hide();
            }
        });
    });
}

/// Windows asks no permission to copy the screen.
pub fn permitted() -> bool {
    true
}
#[tauri::command]
pub fn permission() {}

/// A real screenshot of the Russian client through the same scaling and OCR as a capture.
/// `EXPEDITION_SHOTS` lists BMP files; CI makes them from `tests-data/`.
#[test]
#[ignore = "needs Russian OCR and EXPEDITION_SHOTS"]
fn screenshot() {
    use windows::Win32::UI::WindowsAndMessaging::{
        IMAGE_BITMAP, LR_CREATEDIBSECTION, LR_LOADFROMFILE, LoadImageW,
    };
    let market = crate::pricing::parse(include_str!("../../pages-data/market.json"))
        .unwrap()
        .market;
    let shots = std::env::var("EXPEDITION_SHOTS").unwrap();
    for path in shots.split(';') {
        let (w, h): (i32, i32) = if path.contains("4k") {
            (3840, 2160)
        } else {
            (1920, 1080)
        };
        let (width, height) = scaled(w, h).unwrap();
        let pixels = unsafe {
            let picture = LoadImageW(
                None,
                &HSTRING::from(path),
                IMAGE_BITMAP,
                0,
                0,
                LR_LOADFROMFILE | LR_CREATEDIBSECTION,
            )
            .unwrap();
            let source = CreateCompatibleDC(None);
            SelectObject(source, windows::Win32::Graphics::Gdi::HGDIOBJ(picture.0));
            let area = RECT {
                left: 0,
                top: 0,
                right: w,
                bottom: h,
            };
            copy(source, area, width, height).unwrap()
        };
        let (lines, listed) = read(&engines().unwrap(), &pixels, width, height).unwrap();
        println!("=== {path}: {width}x{height}, list found: {listed}");
        for line in &lines {
            println!("{:.3} {:.3} {}", line.x, line.y, line.text);
        }
        let runes = crate::runes::read(&pixels, width as usize, height as usize);
        println!("{} rows by runes", runes.len());
        assert_eq!(runes.len(), 7, "{path}");
        // The text reader alone, as for a row the table does not have.
        let rows = crate::expedition::evaluate(&lines, &[], &market);
        let json = serde_json::to_value(&rows).unwrap();
        println!("{json}");
        let rows = json.as_array().unwrap();
        // Where each row is at 1080p, top to bottom, and whether it has a price.
        let expected: Vec<(f64, bool)> = if path.contains("skills") {
            // Six skill gems, which nobody quotes, and one rune.
            [209., 290., 371., 452., 533., 614., 659.]
                .into_iter()
                .enumerate()
                .map(|(i, y)| (y, i == 6))
                .collect()
        } else {
            // Six runes and the unique jewellery row without a price.
            (0..7)
                .map(|i| (172. + 47.3 * f64::from(i), i != 6))
                .collect()
        };
        assert_eq!(rows.len(), expected.len(), "{path}");
        for (i, (row, (at, priced))) in rows.iter().zip(expected).enumerate() {
            let y = row["y"].as_f64().unwrap() * 1080.;
            assert!((y - at).abs() < 12., "{path}: row {i} at {y}");
            assert!((row["x"].as_f64().unwrap() - 0.279).abs() < 0.01, "{path}");
            assert_eq!(!row["div"].is_null(), priced, "{path}: row {i}");
        }
    }
}
