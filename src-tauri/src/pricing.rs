use serde::Deserialize;
use std::{collections::HashMap, sync::Mutex, time::Duration};

#[derive(Default)]
pub struct Market {
    pub prices: HashMap<String, f64>,
    pub exalted: f64,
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
struct Cached {
    league: String,
    at: String,
    market: Market,
}
static CACHE: Mutex<Option<Cached>> = Mutex::new(None);

fn parse(body: &str) -> Option<Cached> {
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
    let exalted = 1. / prices.get("Exalted Orb")?;
    Some(Cached {
        league: snapshot.league,
        at: snapshot.fetched_at,
        market: Market { prices, exalted },
    })
}

fn fetch() -> Option<Cached> {
    let body = ureq::get("https://thisviolethydra.github.io/let_me_in_filter/market.json")
        .config()
        .timeout_global(Some(Duration::from_secs(10)))
        .build()
        .call()
        .ok()?
        .body_mut()
        .read_to_string()
        .ok()?;
    parse(&body)
}

pub fn start() {
    std::thread::spawn(|| {
        loop {
            let delay = if let Some(next) = fetch() {
                *CACHE.lock().unwrap() = Some(next);
                1800
            } else {
                crate::engine::report("Не удалось обновить прайс. Повтор через 5 минут".into());
                300
            };
            std::thread::sleep(Duration::from_secs(delay));
        }
    });
}
pub fn info() -> Option<(String, String)> {
    let cache = CACHE.lock().unwrap();
    cache.as_ref().map(|c| (c.league.clone(), c.at.clone()))
}
pub fn with_market<T>(league: &str, run: impl FnOnce(&Market, &str) -> T) -> Result<T, String> {
    let cache = CACHE.lock().unwrap();
    let c = cache.as_ref().ok_or("Прайс пока не загружен")?;
    if c.league != league {
        return Err(format!("Прайс доступен только для {}", c.league));
    }
    Ok(run(&c.market, &c.at))
}
#[test]
fn snapshot() {
    let c = parse(include_str!("../../pages-data/market.json")).unwrap();
    assert!(c.market.prices["Warding Rune of Hollowing"] > 0.);
    assert!((c.market.exalted * c.market.prices["Exalted Orb"] - 1.).abs() < 1e-9);
    assert!(parse(r#"{"league":"test","fetchedAt":"now","quotes":[]}"#).is_none());
}
#[test]
#[ignore = "live network"]
fn live() {
    let market = fetch().unwrap().market;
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
    let rows = crate::expedition::evaluate(&lines, &market);
    assert_eq!(rows.len(), 5);
    for row in rows {
        println!("{}", row.text);
    }
}
