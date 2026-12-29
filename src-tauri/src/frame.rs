//! What a screen scan returns, the same on every system.
use serde::Deserialize;

#[derive(Deserialize)]
pub struct Frame {
    pub id: u32,
    pub width: u32,
    pub height: u32,
    pub lines: Vec<Line>,
    /// Rows recognised by their rune icons.
    #[serde(default)]
    pub runes: Vec<Reward>,
    #[serde(rename = "captureMs")]
    pub capture_ms: u64,
    #[serde(rename = "ocrMs")]
    pub ocr_ms: u64,
}
#[derive(Deserialize)]
pub struct Line {
    pub text: String,
    pub x: f64,
    pub y: f64,
}

#[derive(Deserialize)]
pub struct Reward {
    /// English name, as the price list has it.
    pub name: String,
    pub count: u16,
    pub x: f64,
    pub y: f64,
}

pub fn badge(text: &str) -> String {
    serde_json::json!([{"text":text,"x":0.38,"y":0.12,"best":false}]).to_string()
}
