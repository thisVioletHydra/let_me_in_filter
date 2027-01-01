use serde::Deserialize;
use std::{
    collections::HashMap,
    sync::{Arc, Mutex},
    time::{Duration, SystemTime, UNIX_EPOCH},
};

#[derive(Default)]
pub struct Market {
    pub prices: HashMap<String, f64>,
    pub chaos: f64,
    pub estimates: HashMap<String, (f64, u64, u64)>,
}
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Snapshot {
    league: String,
    fetched_at: String,
    quotes: Vec<Quote>,
}
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Quote {
    name: String,
    divines: f64,
    gem_level: Option<u8>,
}
pub(crate) struct Cached {
    league: String,
    at: String,
    pub(crate) market: Market,
}
static CACHE: Mutex<Option<Arc<Cached>>> = Mutex::new(None);

pub(crate) fn parse(body: &str) -> Option<Cached> {
    let snapshot: Snapshot = serde_json::from_str(body).ok()?;
    let mut prices = HashMap::new();
    for quote in snapshot.quotes {
        if quote.divines <= 0. {
            continue;
        }
        let name = match quote.gem_level {
            Some(level) => format!("{} (Level {level})", quote.name),
            None => quote.name,
        };
        prices.insert(name, quote.divines);
    }
    // The Russian client shows the same items under its own names.
    let russian = crate::expedition::russian_names();
    let aliases: Vec<(String, f64)> = prices
        .iter()
        .filter_map(|(name, price)| {
            let (item, level) = match name.split_once(" (Level ") {
                Some((item, level)) => (item, format!(" (Уровень {level}")),
                None => (name.as_str(), String::new()),
            };
            Some((format!("{}{level}", russian.get(item)?), *price))
        })
        .collect();
    prices.extend(aliases);
    let chaos = 1. / prices.get("Chaos Orb")?;
    Some(Cached {
        league: snapshot.league,
        at: snapshot.fetched_at,
        market: Market { prices, chaos, ..Default::default() },
    })
}

const BUNDLED: &str = include_str!("../../pages-data/expedition-gems.json");
const FEED: &str = "https://thisviolethydra.github.io/let_me_in_filter/expedition-gems.json";
const ACTIVE: [&str; 5] = ["Verisium Manifestations", "Powered by Verisium", "Remnants of Kalguur", "Grim Pillars", "Bitter Dead"];
const SUPPORT: [&str; 2] = ["Scouring Flame", "Runeforged Blades"];
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Supplement { league: String, observed_at: u64, expires_at: u64, quotes: Vec<Listing> }
#[derive(Deserialize)]
struct Listing { key: String, cohort: String, unit: String, amount: f64, listings: u32 }
fn now() -> u64 { SystemTime::now().duration_since(UNIX_EPOCH).unwrap_or_default().as_secs() }
impl Market {
    pub fn exact(&self, name: &str) -> Option<(f64,bool)> { self.exact_at(name, now()) }
    fn exact_at(&self, name: &str, at: u64) -> Option<(f64,bool)> {
        self.prices.get(name).map(|v| (*v,false)).or_else(|| {
            let &(value, observed, expires) = self.estimates.get(name)?;
            (observed..expires).contains(&at).then_some((value,true))
        })
    }
}
fn add_estimates(cache: &mut Cached, body: &str, at: u64) -> Option<()> {
    let feed: Supplement = serde_json::from_str(body).ok()?;
    if feed.league != "Conquerors of Wraeclast" || feed.league != cache.league ||
        !(feed.observed_at..feed.expires_at).contains(&at) ||
        feed.expires_at - feed.observed_at > 48 * 3600 { return None; }
    for q in feed.quotes {
        let active = q.key.strip_suffix(" (Level 20)").is_some_and(|s| ACTIVE.contains(&s));
        if !(active && q.cohort == "standard~level-20+quality-0-19+sockets-2-4+runeforged" ||
             SUPPORT.contains(&q.key.as_str()) && q.cohort == "runeforged") ||
            !matches!(q.unit.as_str(), "Exalted Orb" | "Chaos Orb") ||
            q.listings == 0 || q.amount <= 0. || cache.market.prices.contains_key(&q.key) {continue;}
        let Some(rate) = cache.market.prices.get(&q.unit) else {continue;};
        let value = rate * q.amount;
        if value.is_finite() && value > 0. {
            cache.market.estimates.insert(q.key, (value,feed.observed_at,feed.expires_at));
        }
    }
    Some(())
}

// Cloudflare Cron starts at :13 and :43 UTC. Allow for build time and spread clients.
fn delay(now: u64, offset: u64) -> u64 {
    const PERIOD: u64 = 1800;
    let slot = 16 * 60 + offset;
    let wait = PERIOD - (now + PERIOD - slot) % PERIOD;
    if wait < 120 { wait + PERIOD } else { wait }
}

fn fetch(tag: &mut Option<String>) -> Result<Option<Cached>, ()> {
    let mut request = ureq::get("https://loot-studio-market.mrg0blin-tm.workers.dev/market.json");
    if let Some(value) = tag.as_deref() {
        request = request.header("If-None-Match", value);
    }
    let mut response = request
        .config()
        .timeout_global(Some(Duration::from_secs(10)))
        .build()
        .call()
        .map_err(|_| ())?;
    if response.status() == 304 && tag.is_some() {
        return Ok(None);
    }
    if response.status() != 200 {
        return Err(());
    }
    let mut next = parse(&response.body_mut().read_to_string().map_err(|_| ())?).ok_or(())?;
    let public = ureq::get(FEED).config().timeout_global(Some(Duration::from_secs(3))).build()
        .call().ok().filter(|r| r.status() == 200)
        .and_then(|mut r| r.body_mut().with_config().limit(32 * 1024).read_to_string().ok());
    let at = now();
    if public.as_deref().and_then(|body| add_estimates(&mut next, body, at)).is_none() {
        add_estimates(&mut next, BUNDLED, at);
    }
    *tag = response
        .headers()
        .get("ETag")
        .and_then(|v| v.to_str().ok())
        .map(str::to_owned);
    Ok(Some(next))
}

pub fn start() {
    std::thread::spawn(|| {
        let mut tag = None;
        let offset = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap_or_default()
            .subsec_nanos() as u64
            % 300;
        let mut retry = false;
        loop {
            let result = fetch(&mut tag);
            let now = SystemTime::now()
                .duration_since(UNIX_EPOCH)
                .unwrap_or_default()
                .as_secs();
            let mut wait = delay(now, offset);
            match result {
                Ok(next) => {
                    retry = false;
                    if let Some(next) = next {
                        let old = CACHE.lock().unwrap().replace(Arc::new(next));
                        drop(old);
                    }
                }
                Err(()) => {
                    if !retry {
                        wait = wait.min(300 + offset % 120);
                        retry = true;
                    } else {
                        retry = false;
                    }
                    crate::engine::report(format!(
                        "Не удалось обновить прайс. Повтор через {} мин",
                        wait.div_ceil(60)
                    ));
                }
            }
            std::thread::sleep(Duration::from_secs(wait));
        }
    });
}
#[test]
fn schedule() {
    assert_eq!(delay(13 * 60, 0), 180);
    assert_eq!(delay(43 * 60, 299), 479);
    assert_eq!(delay(59 * 60, 0), 17 * 60);
    assert_eq!(delay(16 * 60, 0), 1800);
    assert_eq!(delay(15 * 60, 0), 31 * 60);
}
pub fn info() -> Option<(String, String)> {
    let cache = CACHE.lock().unwrap();
    cache.as_ref().map(|c| (c.league.clone(), c.at.clone()))
}
pub fn with_market<T>(run: impl FnOnce(&Market, &str, &str) -> T) -> Result<T, String> {
    let cache = CACHE.lock().unwrap().clone();
    let c = cache.as_ref().ok_or("Прайс пока не загружен")?;
    Ok(run(&c.market, &c.league, &c.at))
}
#[test]
fn snapshot() {
    let c = parse(include_str!("../../pages-data/market.json")).unwrap();
    assert!(c.market.prices["Warding Rune of Hollowing"] > 0.);
    assert_eq!(c.market.prices["Сфера хаоса"], c.market.prices["Chaos Orb"]);
    assert!((c.market.chaos * c.market.prices["Chaos Orb"] - 1.).abs() < 1e-9);
    assert!(parse(r#"{"league":"test","fetchedAt":"now","quotes":[]}"#).is_none());
}
#[test]
#[ignore = "live network"]
fn live() {
    let mut tag = None;
    let market = fetch(&mut tag).unwrap().unwrap().market;
    assert!(tag.is_some());
    assert!(fetch(&mut tag).unwrap().is_none());
    assert!(market.prices["Regal Orb"] > 0.);
    assert!(market.prices["Thaumaturgic Flux (Level 16)"] > 0.);

    let lines = [
        "Hollowing",
        "Bodyguards",
        "Equinox",
        "Obsession",
        "Armature",
    ]
    .map(|suffix| crate::platform::Line {
        text: format!("1x Warding Rune of {suffix}"),
        x: 0.32,
        y: 0.2,
    });
    let rows = crate::expedition::evaluate(&lines, &[], &market);
    assert_eq!(rows.len(), 5);
    for row in rows {
        assert!(row.text.is_empty());
    }
}

#[test]
fn supplemental_listing_contract() {
    const JAN1: u64 = 1798761600;
    let body = r#"{"league":"Conquerors of Wraeclast","fetchedAt":"2027-01-01T16:00:00Z","quotes":[{"name":"Chaos Orb","divines":0.05},{"name":"Exalted Orb","divines":0.003},{"name":"Scouring Flame","divines":0.12}]}"#;
    let mut c = parse(body).unwrap();
    assert!(add_estimates(&mut c, BUNDLED, JAN1 - 1).is_none());
    assert!(add_estimates(&mut c, BUNDLED, JAN1 + 48*3600).is_none());
    add_estimates(&mut c, BUNDLED, JAN1).unwrap();
    assert_eq!(c.market.estimates.len(), 6);
    let quote = |key| c.market.exact_at(key, JAN1);
    assert_eq!(quote("Bitter Dead (Level 20)"), Some((7.*0.003, true)));
    assert_eq!(quote("Remnants of Kalguur (Level 20)"), Some((1.05*0.05, true)));
    assert_eq!(quote("Scouring Flame"), Some((0.12, false)));
    for key in ["Bitter Dead", "Bitter Dead (Level 19)", "Pile", "Skill: Bitter Dead"] { assert_eq!(quote(key),None); }
    assert!(c.market.exact_at("Bitter Dead (Level 20)",JAN1+48*3600).is_none());
    let mut other = parse(&body.replace("Conquerors of Wraeclast","Standard")).unwrap();
    assert!(add_estimates(&mut other, BUNDLED, JAN1).is_none());
    let mut no_ex = parse(&body.replace("Exalted Orb","Other Orb")).unwrap();
    add_estimates(&mut no_ex, BUNDLED, JAN1).unwrap();
    assert!(no_ex.market.exact_at("Bitter Dead (Level 20)",JAN1).is_none());
}
