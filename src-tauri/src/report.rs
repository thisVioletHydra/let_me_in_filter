//! «У меня баг»: what the user wrote, the log and the list from the last scan.
//! Nothing leaves the computer by itself: the user sees the report, a file is saved to the
//! desktop and a new GitHub issue opens in the browser for them to check and submit.
//! No token is kept in the program, anyone could take it out.
use std::io::Write;
use std::path::{Path, PathBuf};

use tauri::{AppHandle, Manager};

const ISSUES: &str = "https://github.com/thisVioletHydra/let_me_in_filter/issues/new";
const FILE: &str = "expedition-report.zip";
/// The newest part of the log that goes into a report.
const LOG_TAIL: usize = 60_000;
/// Marks the recognised text of the list; anything else read from the screen stays home.
pub const LIST: &str = "список:";

#[derive(serde::Serialize)]
pub struct Preview {
    info: String,
    log: String,
    /// The list from the last scan as a data URL.
    picture: Option<String>,
}

/// Older entries kept every line of the screen, chat included: only marked text is taken.
fn public(log: &str) -> String {
    let mut listed = false;
    let mut out = Vec::new();
    for line in log.lines() {
        let entry = line
            .split_once(' ')
            .is_some_and(|(at, _)| at.len() >= 10 && at.bytes().all(|b| b.is_ascii_digit()));
        if entry {
            listed = false;
        }
        if entry || listed {
            out.push(line);
        }
        listed |= line == LIST;
    }
    out.join("\n")
}

/// Paths carry the account name.
fn anonymous(text: &str) -> String {
    let mut text = text.to_string();
    for variable in ["USERPROFILE", "HOME"] {
        if let Ok(home) = std::env::var(variable)
            && home.len() > 3
        {
            text = text
                .replace(&home, "~")
                .replace(&home.replace('\\', "/"), "~");
        }
    }
    for variable in ["USERNAME", "USER"] {
        if let Ok(name) = std::env::var(variable)
            && name.len() > 2
        {
            text = text.replace(&name, "user");
        }
    }
    text
}

fn system() -> String {
    #[cfg(windows)]
    let output = {
        use std::os::windows::process::CommandExt;
        // No console window for the moment the command runs.
        std::process::Command::new("cmd")
            .args(["/C", "ver"])
            .creation_flags(0x0800_0000)
            .output()
    };
    #[cfg(not(windows))]
    let output = std::process::Command::new("/usr/bin/sw_vers")
        .arg("-productVersion")
        .output();
    let version = output.map_or_else(
        |_| String::new(),
        |out| String::from_utf8_lossy(&out.stdout).into_owned(),
    );
    // The word before the number is translated and may not be UTF-8.
    let number: String = version
        .chars()
        .filter(|c| c.is_ascii_digit() || *c == '.')
        .collect();
    format!("{} {number}", std::env::consts::OS)
}

fn info(app: &AppHandle) -> String {
    let screen = app.primary_monitor().ok().flatten().map_or_else(
        || "неизвестен".into(),
        |monitor| format!("{}×{}", monitor.size().width, monitor.size().height),
    );
    format!(
        "Экспедиция {}\n{}\nЭкран {screen}",
        app.package_info().version,
        system()
    )
}

/// The last scanned frame: a 32-bit BMP on Windows, a PNG on the Mac. RGB rows from the top.
fn frame(dir: &Path) -> Option<(Vec<u8>, usize, usize)> {
    if let Ok(bmp) = std::fs::read(dir.join("last.bmp")) {
        let number = |at: usize| Some(i32::from_le_bytes(bmp.get(at..at + 4)?.try_into().ok()?));
        let width = usize::try_from(number(18)?).ok()?;
        let height = number(22)?.unsigned_abs() as usize;
        let pixels = bmp.get(54..54 + width * height * 4)?;
        let rgb = pixels.chunks(4).flat_map(|p| [p[2], p[1], p[0]]).collect();
        return Some((rgb, width, height));
    }
    let file = std::io::BufReader::new(std::fs::File::open(dir.join("last.png")).ok()?);
    let mut decoder = png::Decoder::new(file);
    decoder.set_transformations(png::Transformations::normalize_to_color8());
    let mut reader = decoder.read_info().ok()?;
    let mut bytes = vec![0; reader.output_buffer_size()?];
    let shot = reader.next_frame(&mut bytes).ok()?;
    let channels = shot.color_type.samples();
    if channels < 3 {
        return None;
    }
    let rgb = bytes[..shot.buffer_size()]
        .chunks(channels)
        .flat_map(|p| [p[0], p[1], p[2]])
        .collect();
    Some((rgb, shot.width as usize, shot.height as usize))
}

/// Cuts the reward list, which hangs on the left, out of the whole window: no chat,
/// no names of other players. The sizes are those of a 1080 line window, as in `runes.rs`.
fn list_picture(dir: &Path) -> Option<Vec<u8>> {
    let (rgb, width, height) = frame(dir)?;
    let scale = height as f64 / 1080.;
    let at = |v: f64| (v * scale) as usize;
    let (top, bottom, wide) = (at(60.), at(780.).min(height), at(590.).min(width));
    let cut: Vec<u8> = (top..bottom)
        .flat_map(|y| &rgb[y * width * 3..(y * width + wide) * 3])
        .copied()
        .collect();
    let mut out = Vec::new();
    let mut encoder = png::Encoder::new(&mut out, wide as u32, (bottom - top) as u32);
    encoder.set_color(png::ColorType::Rgb);
    encoder.write_header().ok()?.write_image_data(&cut).ok()?;
    Some(out)
}

fn log() -> String {
    let text = crate::engine::log_dir()
        .and_then(|dir| std::fs::read(dir.join("scan.log")).ok())
        .map(|bytes| public(&String::from_utf8_lossy(&bytes)))
        .unwrap_or_default();
    let mut from = text.len().saturating_sub(LOG_TAIL);
    while !text.is_char_boundary(from) {
        from += 1;
    }
    anonymous(&text[from..])
}

fn base64(bytes: &[u8]) -> String {
    const ABC: &[u8] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut out = String::with_capacity(bytes.len().div_ceil(3) * 4);
    for chunk in bytes.chunks(3) {
        let n = chunk
            .iter()
            .enumerate()
            .fold(0u32, |n, (i, &b)| n | u32::from(b) << (16 - 8 * i));
        for i in 0..4 {
            out.push(if i <= chunk.len() {
                ABC[(n >> (18 - 6 * i) & 63) as usize] as char
            } else {
                '='
            });
        }
    }
    out
}

fn picture() -> Option<Vec<u8>> {
    list_picture(&crate::engine::log_dir()?)
}

#[tauri::command]
pub fn report_preview(app: AppHandle) -> Preview {
    Preview {
        info: info(&app),
        log: log(),
        picture: picture().map(|png| format!("data:image/png;base64,{}", base64(&png))),
    }
}

fn archive(text: &str, picture: Option<Vec<u8>>) -> Result<Vec<u8>, String> {
    let mut zip = zip::ZipWriter::new(std::io::Cursor::new(Vec::new()));
    let options = zip::write::SimpleFileOptions::default();
    let mut add = |name: &str, bytes: &[u8]| -> Result<(), String> {
        zip.start_file(name, options).map_err(|e| e.to_string())?;
        zip.write_all(bytes).map_err(|e| e.to_string())
    };
    add("report.txt", text.as_bytes())?;
    if let Some(png) = picture {
        add("list.png", &png)?;
    }
    Ok(zip.finish().map_err(|e| e.to_string())?.into_inner())
}

fn reveal(path: &Path) {
    #[cfg(windows)]
    let _ = std::process::Command::new("explorer")
        .arg(format!("/select,{}", path.display()))
        .spawn();
    #[cfg(not(windows))]
    let _ = std::process::Command::new("/usr/bin/open")
        .arg("-R")
        .arg(path)
        .spawn();
}

/// A browser address with the issue already written. Addresses have a length limit,
/// so the log stays in the attached file.
fn issue(message: &str, info: &str) -> String {
    let encode = |text: &str| {
        text.bytes()
            .map(|b| match b {
                b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' => {
                    char::from(b).to_string()
                }
                _ => format!("%{b:02X}"),
            })
            .collect::<String>()
    };
    let message: String = message.chars().take(900).collect();
    let body = format!("{message}\n\n{info}\n\nПеретащите сюда файл {FILE} с рабочего стола.");
    format!(
        "{ISSUES}?title={}&body={}",
        encode("Экспедиция: у меня баг"),
        encode(&body)
    )
}

fn open(url: &str) -> std::io::Result<std::process::Child> {
    #[cfg(windows)]
    return std::process::Command::new("rundll32")
        .args(["url.dll,FileProtocolHandler", url])
        .spawn();
    #[cfg(not(windows))]
    std::process::Command::new("/usr/bin/open").arg(url).spawn()
}

/// Saves the report to the desktop and opens the issue. Says what to do next.
#[tauri::command(async)]
pub fn report_submit(app: AppHandle, message: String) -> Result<String, String> {
    let message: String = message.chars().take(2000).collect();
    let info = info(&app);
    let text = format!("{info}\n\nЧто произошло:\n{message}\n\nЖурнал:\n{}", log());
    let folder: PathBuf = app.path().desktop_dir().map_err(|e| e.to_string())?;
    let path = folder.join(FILE);
    std::fs::write(&path, archive(&text, picture())?)
        .map_err(|e| format!("Не удалось сохранить отчёт: {e}"))?;
    reveal(&path);
    Ok(match open(&issue(&message, &info)) {
        Ok(_) => format!(
            "В браузере открылся новый issue. Перетащите в него {FILE} с рабочего стола и нажмите «Submit new issue»."
        ),
        Err(_) => format!("Браузер не открылся. Отчёт на рабочем столе: {FILE}, перешлите его."),
    })
}

#[test]
fn private() {
    let log = "1766000000 Path · 1 строк\nНик: привет\n1766000001 Path · 2 строк\nсписок:\n1x Chaos Orb\n1766000002 update: ok";
    assert_eq!(
        public(log),
        "1766000000 Path · 1 строк\n1766000001 Path · 2 строк\nсписок:\n1x Chaos Orb\n1766000002 update: ok"
    );
    assert_eq!(base64(b"Ma"), "TWE=");
    assert_eq!(base64(b"Man"), "TWFu");
}
