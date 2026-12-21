use serde_json::Value;
use std::{
    collections::HashMap,
    sync::Mutex,
    time::{Duration, Instant},
};

#[derive(Default)]
pub struct Market {
    pub prices: HashMap<String, f64>,
    pub exalted: f64,
}
pub trait PriceProvider {
    fn fetch(&self, league: &str) -> Result<Market, String>;
}
struct Ninja;
impl PriceProvider for Ninja {
    fn fetch(&self, league: &str) -> Result<Market, String> {
        let mut market = Market::default();
        for category in ["Currency", "Expedition", "Runes"] {
            let body = ureq::get("https://poe.ninja/poe2/api/economy/exchange/current/overview")
                .query("league", league)
                .query("type", category)
                .config()
                .timeout_global(Some(Duration::from_secs(5)))
                .build()
                .call()
                .and_then(|mut r| r.body_mut().read_to_string())
                .map_err(|e| e.to_string())?;
            let data: Value = serde_json::from_str(&body).map_err(|e| e.to_string())?;
            market.load(&data).ok_or("Нет данных poe.ninja")?;
        }
        Ok(market)
    }
}
impl Market {
    fn load(&mut self, data: &Value) -> Option<()> {
        let core = &data["core"];
        if core["primary"] != "divine" {
            return None;
        }
        self.exalted = core["rates"]["exalted"].as_f64().filter(|v| *v > 0.)?;
        let mut names = HashMap::new();
        for item in data["items"].as_array()? {
            names.insert(item["id"].as_str()?, item["name"].as_str()?);
        }
        let mut count = 0;
        for line in data["lines"].as_array()? {
            if let (Some(name), Some(value)) = (
                names.get(line["id"].as_str()?),
                line["primaryValue"].as_f64().filter(|v| *v > 0.),
            ) {
                self.prices.insert(name.to_string(), value);
                count += 1;
            }
        }
        (count > 0).then_some(())
    }
}
struct Cache {
    league: String,
    at: Instant,
    result: Result<Market, String>,
}
static CACHE: Mutex<Option<Cache>> = Mutex::new(None);
pub fn with_market<T>(league: &str, run: impl FnOnce(&Market, u64) -> T) -> Result<T, String> {
    let mut cache = CACHE.lock().unwrap();
    if let Some(c) = cache.as_ref() {
        let age = c.at.elapsed().as_secs();
        if age < 15 && c.league != league {
            return Err("Подождите 15 секунд перед сменой лиги".into());
        }
        if c.league == league && age < if c.result.is_ok() { 300 } else { 30 } {
            return c.result.as_ref().map(|m| run(m, age)).map_err(Clone::clone);
        }
    }
    let result = Ninja.fetch(league);
    let output = result.as_ref().map(|m| run(m, 0)).map_err(Clone::clone);
    *cache = Some(Cache {
        league: league.into(),
        at: Instant::now(),
        result,
    });
    output
}
#[test]
#[ignore = "live network"]
fn live() {
    let market = Ninja.fetch("Conquerors of Wraeclast").unwrap();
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
