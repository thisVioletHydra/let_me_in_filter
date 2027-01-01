use serde::Deserialize;
use std::{
    collections::HashMap,
    sync::{Arc, Mutex},
    time::{Duration, SystemTime, UNIX_EPOCH},
};

#[derive(Default, Clone)]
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
#[derive(Clone)]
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
const FEED: &str = "https://raw.githubusercontent.com/thisVioletHydra/let_me_in_filter/main/pages-data/expedition-gems.json";
const MAX_SUPPLEMENT: usize = 64 * 1024;
const REFRESH: u64 = 120;
const STATISTIC: &str = "P25 asking price (listings, not sales)";
// Verified Expedition support rewards; no levelled skill or currency may use
// the support quote cohort. New support classifications require evidence.
const SUPPORT_REWARDS: [&str; 7] = ["Concussive Runes", "Fist Of Kalguur", "Healing Runes", "Runeforged Blades", "Runic Extraction", "Runic Infusion", "Scouring Flame"];
const ACTIVE_COHORT: &str = "standard~level-20+quality-0-19+sockets-2-4+runeforged";
#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Supplement { league: String, #[serde(rename = "date")] _date: String, statistic: String, observed_at: u64, expires_at: u64, quotes: Vec<Listing> }
#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Listing { key: String, cohort: String, unit: String, amount: f64, listings: u32, source: String, observed_at: Option<u64>, expires_at: Option<u64> }
fn now() -> u64 { SystemTime::now().duration_since(UNIX_EPOCH).unwrap_or_default().as_secs() }
impl Market {
    pub fn exact(&self, name: &str) -> Option<(f64,bool)> { self.exact_at(name, now()) }
    fn exact_at(&self, name: &str, at: u64) -> Option<(f64,bool)> {
        let exact = |key: &str| self.prices.get(key).map(|v| (*v,false)).or_else(|| {
            let &(value, observed, expires) = self.estimates.get(key)?;
            (observed..expires).contains(&at).then_some((value,true))
        });
        if let Some(value) = exact(name) { return Some(value); }
        // OCR may vary capitalization only. Require a unique canonical identity;
        // do not guess, trim, or substitute levels.
        let mut matching = self.prices.keys().chain(self.estimates.keys())
            .filter(|key| key.eq_ignore_ascii_case(name));
        let key = matching.next()?;
        if matching.any(|other| other != key) { return None; }
        exact(key)
    }
}
fn add_estimates(cache: &mut Cached, body: &str, at: u64) -> Option<()> {
    if body.len() > MAX_SUPPLEMENT { return None; }
    let feed: Supplement = serde_json::from_str(body).ok()?;
    if feed.league != "Conquerors of Wraeclast" || feed.league != cache.league ||
        feed.statistic != STATISTIC || feed.quotes.len() > 512 ||
        !(feed.observed_at..feed.expires_at).contains(&at) ||
        feed.expires_at - feed.observed_at > 48 * 3600 { return None; }
    let allowed = crate::runes::reward_names();
    let mut estimates = HashMap::new();
    let mut seen = std::collections::HashSet::new();
    for q in feed.quotes {
        if !seen.insert(q.key.clone()) { return None; }
        if !allowed.contains(&q.key) || !matches!(q.unit.as_str(), "Exalted Orb" | "Chaos Orb" | "Divine Orb") ||
            q.listings == 0 || q.listings > 1_000_000 || !q.amount.is_finite() || q.amount <= 0. ||
            q.amount > 1_000_000. || cache.market.prices.contains_key(&q.key) {continue;}
        let (observed, expires) = match (q.observed_at, q.expires_at) {
            (None,None) => (feed.observed_at, feed.expires_at),
            (Some(observed),Some(expires)) => (observed,expires),
            _ => continue,
        };
        if !(observed..expires).contains(&at) || expires-observed > 48*3600 { continue; }
        let (name, category, cohort) = if let Some(name) = q.key.strip_suffix(" (Level 20)") {
            if !allowed.contains(name) || name.ends_with("Orb") || name.ends_with("Gem") || name.ends_with("Flux") { continue; }
            (name, "skill-gems", ACTIVE_COHORT)
        } else {
            // Generic active-skill rewards have unknown levels. Never price one with
            // a support or fixed-level quote, even if the source supplies it.
            if !SUPPORT_REWARDS.contains(&q.key.as_str()) || allowed.iter().any(|other| other.strip_prefix(&q.key).is_some_and(|tail| tail.starts_with(" (Level "))) { continue; }
            (&*q.key, "support-gems", "runeforged")
        };
        let slug = name.to_ascii_lowercase().replace(' ', "-");
        let source = format!("https://www.poeoverlay.com/market-history/poe2/conquerors-of-wraeclast/{category}/{slug}");
        let source_cohort = if cohort == "runeforged" { "standard~runeforged" } else { cohort };
        if q.cohort != cohort || (q.source != source && q.source != format!("{source}/cohort/{source_cohort}")) { continue; }
        let rate = if q.unit == "Divine Orb" { 1. } else if let Some(rate) = cache.market.prices.get(&q.unit) { *rate } else { continue; };
        let value = rate * q.amount;
        if value.is_finite() && value > 0. {
            estimates.insert(q.key, (value, observed, expires));
        }
    }
    cache.market.estimates = estimates;
    Some(())
}
fn supplement() -> Option<String> {
    let slot = now() / REFRESH;
    let mut response = ureq::get(format!("{FEED}?slot={slot}"))
        .config().timeout_global(Some(Duration::from_secs(5))).build().call().ok()?;
    if response.status() != 200 { return None; }
    response.body_mut().with_config().limit(MAX_SUPPLEMENT as u64).read_to_string().ok()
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
    let next = parse(&response.body_mut().read_to_string().map_err(|_| ())?).ok_or(())?;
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
        let mut next_primary = 0;
        let mut last_body = BUNDLED.to_owned();
        loop {
            let at = now();
            let mut update = CACHE.lock().unwrap().as_deref().cloned();
            if at >= next_primary {
                let mut wait = delay(at, offset);
                match fetch(&mut tag) {
                    Ok(next) => {
                        retry = false;
                        if next.is_some() { update = next; }
                    }
                    Err(()) => {
                        if !retry { wait = wait.min(300 + offset % 120); retry = true; }
                        else { retry = false; }
                        crate::engine::report(format!("Не удалось обновить прайс. Повтор через {} мин", wait.div_ceil(60)));
                    }
                }
                next_primary = at.saturating_add(wait);
            }
            // Supplement polling must not depend on the primary market ETag.
            // Retain the last valid body on network failure and reprice it with
            // the current exchange rates; expired quotes vanish at lookup.
            if let Some(mut current) = update {
                if let Some(body) = supplement() {
                    if add_estimates(&mut current, &body, now()).is_some() { last_body = body; }
                }
                add_estimates(&mut current, &last_body, now());
                CACHE.lock().unwrap().replace(Arc::new(current));
            }
            std::thread::sleep(Duration::from_secs(REFRESH));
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
    assert_eq!(c.market.estimates.len(), 28);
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

#[test]
fn catalog_supplement_validates_exact_identity_and_row_freshness() {
    let at = 1798848000;
    let mut cache = parse(r#"{"league":"Conquerors of Wraeclast","fetchedAt":"now","quotes":[{"name":"Chaos Orb","divines":0.05}]}"#).unwrap();
    let mut feed: serde_json::Value = serde_json::from_str(BUNDLED).unwrap();
    let quote = |key: &str, source: &str, cohort: &str| serde_json::json!({"key":key,"cohort":cohort,"unit":"Chaos Orb","amount":3,"listings":25,"source":source});
    let url = "https://www.poeoverlay.com/market-history/poe2/conquerors-of-wraeclast/skill-gems/rain-of-blades";
    let valid = quote("Rain of Blades (Level 20)",url,ACTIVE_COHORT);
    let mut stale = quote("Hollow Shell (Level 20)","https://www.poeoverlay.com/market-history/poe2/conquerors-of-wraeclast/skill-gems/hollow-shell",ACTIVE_COHORT);
    stale["observedAt"] = serde_json::json!(at - 48*3600);
    stale["expiresAt"] = serde_json::json!(at);
    feed["quotes"] = serde_json::json!([valid,stale,quote("Rain of Blades",url,"runeforged"),quote("Wardbound Minions (Level 20)",url,ACTIVE_COHORT),quote("Nonexistent (Level 20)","https://www.poeoverlay.com/market-history/poe2/conquerors-of-wraeclast/skill-gems/nonexistent",ACTIVE_COHORT),
        quote("Verisium Pile","https://www.poeoverlay.com/market-history/poe2/conquerors-of-wraeclast/support-gems/verisium-pile","runeforged"),
        quote("Greater Exalted Orb (Level 20)","https://www.poeoverlay.com/market-history/poe2/conquerors-of-wraeclast/skill-gems/greater-exalted-orb",ACTIVE_COHORT),
        quote("Uncut Skill Gem (Level 20)","https://www.poeoverlay.com/market-history/poe2/conquerors-of-wraeclast/skill-gems/uncut-skill-gem",ACTIVE_COHORT)]);
    add_estimates(&mut cache, &feed.to_string(), at).unwrap();
    assert_eq!(cache.market.estimates.len(),1);
    assert_eq!(cache.market.exact_at("Rain of Blades (Level 20)",at),Some((3.*0.05,true)));
    assert_eq!(cache.market.exact_at("Rain of Blades",at),None);
    assert_eq!(cache.market.exact_at("Rain Of Blades (Level 20)",at),Some((3.*0.05,true)));
    assert_eq!(cache.market.exact_at("Hollow Shell (Level 20)",at),None);
}

#[test]
fn expanded_supplement_exact_and_expiring() {
    let now = 1798761600u64;
    let body = r#"{"league":"Conquerors of Wraeclast","fetchedAt":"2027-01-01T16:00:00Z","quotes":[{"name":"Chaos Orb","divines":0.05},{"name":"Exalted Orb","divines":0.003}]}"#;
    let active = ["Rain of Blades","Wardbound Minions","Voltaic Barrier","Hollow Shell","Explosive Transmutation","Animus Splinters"];
    let support = ["Runic Infusion","Runic Extraction","Fist Of Kalguur"];
    let mut quotes = Vec::new();
    for (i,n) in active.iter().enumerate() {
        quotes.push(serde_json::json!({"key":format!("{n} (Level 20)"),"amount":(i+1)*10,"unit":"Chaos Orb","listings":5,"cohort":"standard~level-20+quality-0-19+sockets-2-4+runeforged"}));
    }
    for n in support {
        quotes.push(serde_json::json!({"key":n,"amount":20,"unit":"Chaos Orb","listings":5,"cohort":"runeforged"}));
    }
    for (key,cohort,listings) in [("Rain of Blades (Level 19)","standard~level-20+quality-0-19+sockets-2-4+runeforged",5),("Wardbound Minions","runeforged",5),("Verisium Pile","runeforged",5),("Unknown Non-Gem","runeforged",5),("Bitter Dead (Level 20)","standard~level-20+quality-0-19+sockets-2-4+runeforged",0),("Scouring Flame","not-runeforged",5)] {
        quotes.push(serde_json::json!({"key":key,"amount":20,"unit":"Chaos Orb","listings":listings,"cohort":cohort}));
    }
    for q in &mut quotes {
        let key=q["key"].as_str().unwrap();
        let (base, category, suffix) = if let Some((name, _))=key.split_once(" (Level ") {
            (name,"skill-gems","standard~level-20+quality-0-19+sockets-2-4+runeforged")
        } else { (key,"support-gems","standard~runeforged") };
        let slug=base.to_ascii_lowercase().replace(' ', "-");
        q["source"]=serde_json::json!(format!("https://www.poeoverlay.com/market-history/poe2/conquerors-of-wraeclast/{category}/{slug}/cohort/{suffix}"));
    }
    let mut feed=serde_json::json!({"league":"Conquerors of Wraeclast","date":"2027-01-01","statistic":"P25 asking price (listings, not sales)","observedAt":now,"expiresAt":now+3600,"quotes":quotes});
    let mut c=parse(body).unwrap();
    add_estimates(&mut c,&feed.to_string(),now).unwrap();
    for (i,n) in active.iter().enumerate() {
        assert_eq!(c.market.exact_at(&format!("{n} (Level 20)"),now),Some(((i+1) as f64 * 10. * 0.05,true)));
        assert_eq!(c.market.exact_at(n,now),None);
        assert_eq!(c.market.exact_at(&format!("{n} (Level 19)"),now),None);
    }
    for n in support { assert_eq!(c.market.exact_at(n,now),Some((1.,true))); }
    for n in ["Verisium Pile","Unknown Non-Gem","Bitter Dead (Level 20)","Scouring Flame"] { assert_eq!(c.market.exact_at(n,now),None); }
    assert_eq!(c.market.exact_at("Rain of Blades (Level 20)",now+3600),None);
    let mut c=parse(body).unwrap();
    assert!(add_estimates(&mut c,&feed.to_string(),now-1).is_none());
    assert!(add_estimates(&mut c,&feed.to_string(),now+3600).is_none());
    feed["league"]=serde_json::json!("Standard");
    assert!(add_estimates(&mut c,&feed.to_string(),now).is_none());
    assert!(c.market.estimates.is_empty());
}
