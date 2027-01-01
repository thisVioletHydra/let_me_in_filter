//! Data-only patches. No screen data, device ID, remote code or remote glyph images.
use serde::Deserialize;
use std::{
    collections::HashMap,
    fs,
    io::Read,
    path::{Path, PathBuf},
    sync::{Arc, LazyLock, Once, RwLock},
    time::{Duration, SystemTime, UNIX_EPOCH},
};

const BUNDLED: &[u8] = include_bytes!("../../pages-data/expedition-runes.json");
const GLYPHS: &[u8] = include_bytes!("runes.bin");
const FEED: &str = "https://raw.githubusercontent.com/thisVioletHydra/let_me_in_filter/main/pages-data/expedition-runes.json";
const MAX_BYTES: usize = 256 * 1024;
const INTERVAL: Duration = Duration::from_secs(120);
const CACHE_NAME: &str = "expedition-runes-v1.json";

// Compatibility ID, not a security signature. It changes if the glyphs or their order change.
static TEMPLATE_SET: LazyLock<String> = LazyLock::new(|| {
    let fingerprint = GLYPHS.iter().fold(0xcbf29ce484222325u64, |hash, b| {
        (hash ^ u64::from(*b)).wrapping_mul(0x100000001b3)
    });
    format!("glyph28-{fingerprint:016x}")
});

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Feed {
    schema: u16,
    revision: u64,
    template_set: String,
    rows: usize,
    recipes: Vec<(Vec<usize>, String, u16)>,
}
pub(super) struct Catalog {
    revision: u64,
    pub(super) recipes: HashMap<Vec<usize>, (String, u16)>,
}
pub(super) fn parse(bytes: &[u8]) -> Option<Catalog> {
    if bytes.len() > MAX_BYTES {
        return None;
    }
    let data: Feed = serde_json::from_slice(bytes).ok()?;
    let rune_count = GLYPHS.len() / (super::SIZE * super::SIZE);
    if data.schema != 1
        || data.template_set != *TEMPLATE_SET
        || !(1..=2_147_483_647).contains(&data.revision)
        || !(1..=2048).contains(&data.rows)
        || data.rows != data.recipes.len()
    {
        return None;
    }
    let mut recipes = HashMap::with_capacity(data.rows);
    for (ids, name, count) in data.recipes {
        if !(2..=super::LONGEST).contains(&ids.len())
            || ids.iter().any(|&id| id >= rune_count)
            || !(1..=1000).contains(&count)
            || name.is_empty()
            || name.len() > 96
            || name.trim() != name
            || !name.bytes().any(|b| b.is_ascii_alphanumeric())
            || !name
                .bytes()
                .all(|b| b.is_ascii_alphanumeric() || b" '-(),:".contains(&b))
            || recipes.insert(ids, (name, count)).is_some()
        {
            return None;
        }
    }
    Some(Catalog {
        revision: data.revision,
        recipes,
    })
}
static LIVE: LazyLock<RwLock<Arc<Catalog>>> =
    LazyLock::new(|| RwLock::new(Arc::new(parse(BUNDLED).expect("bundled rune catalog"))));
pub(super) fn snapshot() -> Arc<Catalog> {
    LIVE.read().unwrap_or_else(|lock| lock.into_inner()).clone()
}
pub fn revision() -> u64 {
    snapshot().revision
}
fn replace(current: &RwLock<Arc<Catalog>>, next: Catalog) -> bool {
    let mut live = current.write().unwrap_or_else(|lock| lock.into_inner());
    if next.revision <= live.revision {
        return false;
    }
    *live = Arc::new(next);
    true
}
fn load_cache(dir: &Path) -> Option<Catalog> {
    let mut bytes = Vec::new();
    fs::File::open(dir.join(CACHE_NAME))
        .ok()?
        .take((MAX_BYTES + 1) as u64)
        .read_to_end(&mut bytes)
        .ok()?;
    parse(&bytes)
}
fn save_cache(dir: &Path, bytes: &[u8]) -> std::io::Result<()> {
    fs::create_dir_all(dir)?;
    let tmp = dir.join(format!("{CACHE_NAME}.{}.tmp", std::process::id()));
    fs::write(&tmp, bytes)?;
    fs::rename(&tmp, dir.join(CACHE_NAME))
}
fn refresh(etag: &mut Option<String>, dir: Option<&Path>) -> Option<()> {
    // A shared two-minute cache bucket also bounds stale CDN responses after main changes.
    let slot = SystemTime::now().duration_since(UNIX_EPOCH).ok()?.as_secs() / INTERVAL.as_secs();
    let mut request = ureq::get(format!("{FEED}?slot={slot}"))
        .config()
        .timeout_global(Some(Duration::from_secs(5)))
        .build();
    if let Some(tag) = etag.as_ref() {
        request = request.header("If-None-Match", tag);
    }
    let mut response = request.call().ok()?;
    if response.status() != 200 {
        return None;
    }
    let next_tag = response
        .headers()
        .get("ETag")
        .and_then(|v| v.to_str().ok())
        .map(str::to_owned);
    let bytes = response
        .body_mut()
        .with_config()
        .limit(MAX_BYTES as u64)
        .read_to_vec()
        .ok()?;
    let next = parse(&bytes)?;
    if replace(&LIVE, next) {
        if let Some(dir) = dir {
            let _ = save_cache(dir, &bytes);
        }
    }
    *etag = next_tag;
    Some(())
}
pub fn start(cache: Option<PathBuf>) {
    static START: Once = Once::new();
    START.call_once(move || {
        std::thread::spawn(move || {
            if let Some(last) = cache.as_deref().and_then(load_cache) {
                replace(&LIVE, last);
            }
            let mut etag = None;
            loop {
                refresh(&mut etag, cache.as_deref());
                std::thread::sleep(INTERVAL);
            }
        });
    });
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;
    fn fixture(revision: u64) -> serde_json::Value {
        json!({"schema":1,"revision":revision,"templateSet":&*TEMPLATE_SET,"rows":1,
               "recipes":[[[0,1],"Example Reward",1]]})
    }
    #[test]
    fn bundled_legacy_parity() {
        let catalog = parse(BUNDLED).unwrap();
        let legacy: Vec<(Vec<usize>, String, u16)> =
            serde_json::from_slice(include_bytes!("runes.json")).unwrap();
        if catalog.revision == 1 {
            assert_eq!(legacy.len(), 298);
            assert_eq!(catalog.recipes.len(), legacy.len());
            for (ids, name, count) in legacy {
                assert_eq!(catalog.recipes.get(&ids), Some(&(name, count)));
            }
        }
    }
    #[test]
    fn strict_and_bounded() {
        let base = fixture(2);
        for (key, val) in [
            ("schema", json!(2)),
            ("revision", json!(0)),
            ("templateSet", json!("old")),
            ("rows", json!(2)),
            ("javascript", json!("anything")),
            ("recipes", json!([[[33, 0], "Unknown glyph", 1]])),
            ("recipes", json!([[[0, 1], "<html>", 1]])),
            ("recipes", json!([[[0, 1], "Valid", 0]])),
            ("recipes", json!([[[1], "Truncated", 1]])),
            ("recipes", json!([[[1, 2], "Name", 1, "extra"]])),
        ] {
            let mut value = base.clone();
            value[key] = val;
            assert!(
                parse(value.to_string().as_bytes()).is_none(),
                "{key}: {value}"
            );
        }
        let mut dupe = base.clone();
        dupe["rows"] = json!(2);
        dupe["recipes"] = json!([[[0, 1], "A", 1], [[0, 1], "B", 2]]);
        assert!(parse(dupe.to_string().as_bytes()).is_none());
        assert!(parse(&vec![b' '; MAX_BYTES + 1]).is_none());
        assert!(parse(br#"{"schema":1}"#).is_none());
    }
    #[test]
    fn atomic_newer_only_and_previous_frame_stable() {
        let decode = |revision| parse(fixture(revision).to_string().as_bytes()).unwrap();
        let current = RwLock::new(Arc::new(decode(1)));
        let old_frame = current.read().unwrap().clone();
        assert!(replace(&current, decode(2)));
        assert!(!replace(&current, decode(1)));
        assert!(!replace(&current, decode(2)));
        assert_eq!(old_frame.revision, 1);
        assert_eq!(current.read().unwrap().revision, 2);
    }
}
