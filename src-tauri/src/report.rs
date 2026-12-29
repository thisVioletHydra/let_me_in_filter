//! «У меня баг»: what the user wrote, the log and the list from the last scan.
//! Nothing leaves the computer by itself: the user sees the report, then a filled-in GitHub
//! issue opens in the browser for them to add a screenshot and submit.
//! No token is kept in the program, anyone could take it out.
use std::path::{Path, PathBuf};

use tauri::{AppHandle, Manager};

const ISSUES: &str = "https://github.com/thisVioletHydra/let_me_in_filter/issues/new";
const PICTURE: &str = "expedition-list.png";
/// Longest encoded issue body: GitHub refuses much longer addresses.
const ROOM: usize = 6000;
/// The newest part of the log that goes into a report.
const LOG_TAIL: usize = 60_000;
/// Marks the recognised text of the list; anything else read from the screen stays home.
pub const LIST: &str = "список:";

#[derive(serde::Serialize)]
pub struct Preview {
    info: String,
    /// What the program last said about a scan.
    said: String,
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
        if entry || listed || line == LIST {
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
        said: anonymous(&crate::engine::status()),
        log: log(),
        picture: picture().map(|png| format!("data:image/png;base64,{}", base64(&png))),
    }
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

fn encode(text: &str) -> String {
    text.bytes()
        .map(|b| match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' => {
                char::from(b).to_string()
            }
            _ => format!("%{b:02X}"),
        })
        .collect()
}

/// The text of the issue: the user's words, what the program said and as many of the newest
/// log lines as the address has room for.
fn body(message: &str, info: &str, said: &str, log: &str) -> String {
    let message: String = message.chars().take(400).collect();
    let said: String = said.chars().take(250).collect();
    let head = format!(
        "### Что произошло\n{message}\n\n### Что написала программа\n{said}\n{info}\n\n### Журнал\n```\n"
    );
    let tail = "```\n\n### Скрин\nПеретащите сюда скрин игры и нажмите «Submit new issue».\n";
    let mut room = ROOM.saturating_sub(encode(&head).len() + encode(tail).len());
    let mut lines = Vec::new();
    for line in log.lines().rev() {
        let size = encode(line).len() + 3;
        if size > room {
            break;
        }
        room -= size;
        lines.push(line);
    }
    lines.reverse();
    format!("{head}{}\n{tail}", lines.join("\n"))
}

#[cfg(windows)]
fn open(url: &str) -> bool {
    use windows::Win32::UI::Shell::ShellExecuteW;
    use windows::Win32::UI::WindowsAndMessaging::SW_SHOWNORMAL;
    use windows::core::{HSTRING, PCWSTR, w};
    let result = unsafe {
        ShellExecuteW(
            None,
            w!("open"),
            &HSTRING::from(url),
            PCWSTR::null(),
            PCWSTR::null(),
            SW_SHOWNORMAL,
        )
    };
    // The documented success test of this old call.
    result.0 as usize > 32
}
#[cfg(not(windows))]
fn open(url: &str) -> bool {
    std::process::Command::new("/usr/bin/open")
        .arg(url)
        .status()
        .is_ok_and(|status| status.success())
}

/// Opens the filled-in issue and leaves the list picture on the desktop. Says what to do next.
#[tauri::command(async)]
pub fn report_submit(app: AppHandle, message: String) -> Result<String, String> {
    let first: String = message
        .lines()
        .next()
        .unwrap_or_default()
        .chars()
        .take(60)
        .collect();
    let title = format!("Баг «Экспедиции» {}: {first}", app.package_info().version);
    let text = body(
        &message,
        &info(&app),
        &anonymous(&crate::engine::status()),
        &log(),
    );
    let url = format!("{ISSUES}?title={}&body={}", encode(&title), encode(&text));
    let saved = picture().and_then(|png| {
        let path: PathBuf = app.path().desktop_dir().ok()?.join(PICTURE);
        std::fs::write(&path, png).ok()?;
        Some(path)
    });
    let opened = open(&url);
    if let Some(path) = &saved {
        reveal(path);
    }
    if !opened {
        return Err("Браузер не открылся. Отчёт скопирован, вставьте его в новый issue.".into());
    }
    let screenshot = if saved.is_some() {
        format!("Приложите свой скрин или {PICTURE} с рабочего стола")
    } else {
        "Приложите скрин игры".into()
    };
    Ok(format!(
        "В браузере открылся issue. {screenshot} и нажмите «Submit new issue»."
    ))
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

#[test]
fn issue_fits() {
    let log: String = (0..500).map(|i| format!("{i} строка журнала\n")).collect();
    let text = body("Не видит список", "Экспедиция 1", "Меню не найдено", &log);
    assert!(encode(&text).len() <= ROOM + 100);
    assert!(text.contains("499 строка") && !text.contains("\n1 строка"));
}
