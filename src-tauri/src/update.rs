//! Updates from the GitHub release, the same on Windows and Mac: a newer build is
//! downloaded in the background, then installed by the button in the window or at the
//! next start. The program never restarts on its own while it is running.
//! Only packages signed with our updater key are installed.
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Mutex, mpsc};
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use serde::Serialize;
use tauri::{AppHandle, Emitter, Manager};
use tauri_plugin_updater::{Update, UpdaterExt};

const EVERY: Duration = Duration::from_secs(90);
/// The button asks GitHub no more often than this, however often it is pressed.
const COOLDOWN: u64 = 30;
/// One check at a time, so a package is not downloaded twice.
static LOOKING: AtomicBool = AtomicBool::new(false);

#[derive(Clone, Serialize)]
pub struct State {
    /// "idle", "downloading", "ready" or "installing".
    stage: &'static str,
    version: String,
    percent: u8,
}

static STATE: Mutex<State> = Mutex::new(State {
    stage: "idle",
    version: String::new(),
    percent: 0,
});
static READY: Mutex<Option<(Update, Vec<u8>)>> = Mutex::new(None);

#[tauri::command]
pub fn update_state() -> State {
    STATE.lock().unwrap().clone()
}

fn publish(app: &AppHandle, stage: &'static str, version: &str, percent: u8) {
    let state = State {
        stage,
        version: version.into(),
        percent,
    };
    *STATE.lock().unwrap() = state.clone();
    let _ = app.emit_to("main", "update", state);
}

/// A downloaded package waits here for the button or the next start.
fn saved(app: &AppHandle) -> Option<(PathBuf, PathBuf)> {
    let dir = app.path().app_local_data_dir().ok()?.join("update");
    let _ = std::fs::create_dir_all(&dir);
    Some((dir.join("version"), dir.join("package")))
}

fn keyed(app: &AppHandle) -> bool {
    app.config()
        .plugins
        .0
        .get("updater")
        .and_then(|u| u.get("pubkey")?.as_str())
        .is_some_and(|key| !key.is_empty())
}

pub fn start(app: &AppHandle) {
    // A build without the public key cannot verify anything, so it does not look.
    if !keyed(app) {
        note("no public key in this build");
        return;
    }
    let app = app.clone();
    std::thread::spawn(move || {
        let mut at_start = true;
        loop {
            tauri::async_runtime::block_on(look(&app, at_start, None));
            at_start = false;
            // Spread installations across the polling interval.
            std::thread::sleep(EVERY + Duration::from_secs(u64::from(std::process::id() % 31)));
        }
    });
}

/// Updates share the scan log, so a stuck one can be explained from the same file.
fn note(text: &str) {
    crate::engine::record(&format!("update: {text}"));
}

fn now() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_or(0, |time| time.as_secs())
}

/// The answer of the last check is kept on disk, so a restart does not end the cooldown.
/// It belongs to the version that asked: an updated program asks again.
fn remember(app: &AppHandle, answer: &str) {
    if let Some((named, _)) = saved(app) {
        let line = format!("{}\n{}\n{answer}", now(), app.package_info().version);
        let _ = std::fs::write(named.with_file_name("checked"), line);
    }
}

/// The last answer and how many seconds old it is.
fn remembered(app: &AppHandle) -> Option<(u64, String)> {
    let (named, _) = saved(app)?;
    let text = std::fs::read_to_string(named.with_file_name("checked")).ok()?;
    let mut lines = text.splitn(3, '\n');
    let at: u64 = lines.next()?.parse().ok()?;
    if lines.next()? != app.package_info().version.to_string() {
        return None;
    }
    Some((now().saturating_sub(at), lines.next()?.into()))
}

/// The button: checks now, or repeats the last answer during the cooldown.
#[tauri::command(async)]
pub fn update_check(app: AppHandle) -> String {
    if !keyed(&app) {
        return "Эта сборка сама не обновляется".into();
    }
    if let Some((age, answer)) = remembered(&app)
        && age < COOLDOWN
    {
        return answer;
    }
    let (tell, told) = mpsc::channel();
    // The download that may follow goes on after the answer.
    std::thread::spawn(move || tauri::async_runtime::block_on(look(&app, false, Some(tell))));
    told.recv_timeout(Duration::from_secs(30))
        .unwrap_or_else(|_| "Проверяю…".into())
}

struct Looking;
impl Drop for Looking {
    fn drop(&mut self) {
        LOOKING.store(false, Ordering::SeqCst);
    }
}

/// Offline or a broken release leaves the running version as it is.
async fn look(app: &AppHandle, at_start: bool, tell: Option<mpsc::Sender<String>>) {
    if LOOKING.swap(true, Ordering::SeqCst) {
        if let Some(tell) = tell {
            let _ = tell.send("Проверяю…".into());
        }
        return;
    }
    let _looking = Looking;
    let answer = |text: String| {
        remember(app, &text);
        if let Some(tell) = &tell {
            let _ = tell.send(text);
        }
    };
    let found = match app.updater() {
        Ok(updater) => updater.check().await,
        Err(e) => Err(e),
    };
    let update = match found {
        Ok(Some(update)) => update,
        Ok(None) => {
            let version = app.package_info().version.to_string();
            return answer(format!("Стоит последняя версия {version}"));
        }
        Err(e) => {
            answer("Не удалось проверить, попробуйте позже".into());
            return note(&format!("check failed: {e}"));
        }
    };
    answer(format!("Есть версия {}", update.version));
    note(&format!("found {}", update.version));
    if READY
        .lock()
        .unwrap()
        .as_ref()
        .is_some_and(|(ready, _)| ready.version == update.version)
    {
        return;
    }
    let version = update.version.clone();
    let files = saved(app);
    if let Some((named, package)) = &files
        && std::fs::read_to_string(named).is_ok_and(|v| v == version)
        && let Ok(bytes) = std::fs::read(package)
    {
        // Left from the previous run. Forget it first: a failed install must not loop.
        if at_start {
            let _ = std::fs::remove_file(named);
            install(app, &update, &bytes);
        }
        publish(app, "ready", &version, 100);
        *READY.lock().unwrap() = Some((update, bytes));
        return;
    }
    publish(app, "downloading", &version, 0);
    let (mut received, mut shown) = (0usize, 0u8);
    let download = update
        .download(
            |chunk, total| {
                received += chunk;
                let percent = total.map_or(0, |total| {
                    (received as u64 * 100 / total.max(1)).min(100) as u8
                });
                if percent != shown {
                    shown = percent;
                    publish(app, "downloading", &version, percent);
                }
            },
            || {},
        )
        .await;
    let bytes = match download {
        Ok(bytes) => bytes,
        Err(e) => {
            publish(app, "idle", "", 0);
            return note(&format!("download failed: {e}"));
        }
    };
    if let Some((named, package)) = &files
        && std::fs::write(package, &bytes).is_ok()
    {
        let _ = std::fs::write(named, &version);
    }
    publish(app, "ready", &version, 100);
    *READY.lock().unwrap() = Some((update, bytes));
    // CI presses the button through this, to prove the whole path.
    if std::env::var_os("EXPEDITION_UPDATE_NOW").is_some() {
        apply(app);
    }
}

/// Installs and restarts. Returns only if the installation failed.
/// `install` checks the signature; on Windows it closes the program and the installer
/// starts the new one.
fn install(app: &AppHandle, update: &Update, bytes: &[u8]) {
    publish(app, "installing", &update.version, 100);
    #[cfg(target_os = "macos")]
    let installed = mac::install(update, bytes);
    #[cfg(not(target_os = "macos"))]
    let installed = update.install(bytes).is_ok();
    note(&format!("installed {}: {installed}", update.version));
    if installed {
        app.restart();
    }
    publish(app, "idle", "", 0);
}

fn apply(app: &AppHandle) {
    let ready = READY.lock().unwrap().take();
    if let Some((update, bytes)) = ready {
        if let Some((named, _)) = saved(app) {
            let _ = std::fs::remove_file(named);
        }
        install(app, &update, &bytes);
    }
}

#[tauri::command]
pub fn update_apply(app: AppHandle) {
    std::thread::spawn(move || apply(&app));
}

#[cfg(target_os = "macos")]
mod mac {
    use std::path::{Path, PathBuf};
    use std::process::Command;
    use tauri_plugin_updater::Update;

    fn run(program: &str, args: &[&str], path: &Path) -> bool {
        Command::new(program)
            .args(args)
            .arg(path)
            .status()
            .is_ok_and(|status| status.success())
    }

    /// The first code signing certificate, as `sh/install-expedition.sh` picks it.
    fn identity() -> Option<String> {
        let out = Command::new("/usr/bin/security")
            .args(["find-identity", "-v", "-p", "codesigning"])
            .output()
            .ok()?;
        let text = String::from_utf8_lossy(&out.stdout).into_owned();
        let id = text.lines().next()?.split_whitespace().nth(1)?;
        id.chars()
            .all(|c| c.is_ascii_hexdigit())
            .then(|| id.to_owned())
    }

    /// macOS ties the screen recording permission to the signature, so on a Mac with its
    /// own certificate the new build is signed with it. If that fails, the old one returns.
    pub fn install(update: &Update, bytes: &[u8]) -> bool {
        let bundle: Option<PathBuf> = std::env::current_exe()
            .ok()
            .and_then(|exe| Some(exe.parent()?.parent()?.parent()?.to_path_buf()))
            .filter(|path| path.extension().is_some_and(|e| e == "app"));
        let Some((bundle, identity)) = bundle.zip(identity()) else {
            return update.install(bytes).is_ok();
        };
        let backup = std::env::temp_dir().join("expedition-previous.app");
        let _ = std::fs::remove_dir_all(&backup);
        let copy = |from: &Path, to: &Path| {
            Command::new("/usr/bin/ditto")
                .arg(from)
                .arg(to)
                .status()
                .is_ok_and(|status| status.success())
        };
        if !copy(&bundle, &backup) || update.install(bytes).is_err() {
            return false;
        }
        let signed = run(
            "/usr/bin/codesign",
            &[
                "--force",
                "--deep",
                "--options",
                "runtime",
                "--sign",
                &identity,
            ],
            &bundle,
        ) && run(
            "/usr/bin/codesign",
            &["--verify", "--deep", "--strict"],
            &bundle,
        );
        if !signed {
            let _ = std::fs::remove_dir_all(&bundle);
            copy(&backup, &bundle);
        }
        let _ = std::fs::remove_dir_all(&backup);
        signed
    }
}
