//! Updates from the GitHub release, the same on Windows and Mac: a newer build is
//! downloaded in the background, then installed by the button in the window or at the
//! next start. The program never restarts on its own while it is running.
//! Only packages signed with our updater key are installed.
use std::path::PathBuf;
use std::sync::Mutex;
use std::time::Duration;

use serde::Serialize;
use tauri::{AppHandle, Emitter, Manager};
use tauri_plugin_updater::{Update, UpdaterExt};

const EVERY: Duration = Duration::from_secs(1800);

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

pub fn start(app: &AppHandle) {
    // A build without the public key cannot verify anything, so it does not look.
    let keyed = app
        .config()
        .plugins
        .0
        .get("updater")
        .and_then(|u| u.get("pubkey")?.as_str())
        .is_some_and(|key| !key.is_empty());
    if !keyed {
        note("no public key in this build");
        return;
    }
    let app = app.clone();
    std::thread::spawn(move || {
        let mut at_start = true;
        loop {
            tauri::async_runtime::block_on(look(&app, at_start));
            at_start = false;
            std::thread::sleep(EVERY);
        }
    });
}

/// Updates share the scan log, so a stuck one can be explained from the same file.
fn note(text: &str) {
    crate::engine::record(&format!("update: {text}"));
}

/// Offline or a broken release leaves the running version as it is.
async fn look(app: &AppHandle, at_start: bool) {
    let found = match app.updater() {
        Ok(updater) => updater.check().await,
        Err(e) => Err(e),
    };
    let update = match found {
        Ok(Some(update)) => update,
        Ok(None) => return,
        Err(e) => return note(&format!("check failed: {e}")),
    };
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
