use crate::{platform::Line, pricing::Market};
use serde::Serialize;
#[derive(Serialize)]
pub struct Row {
    /// A message in place of a price; empty when there is one.
    pub text: String,
    chaos: Option<f64>,
    div: Option<f64>,
    x: f64,
    y: f64,
    best: bool,
}
/// OCR coordinates jitter between frames; only a real change, such as a scroll, redraws.
pub fn same(a: &[Row], b: &[Row]) -> bool {
    a.len() == b.len()
        && a.iter()
            .zip(b)
            .all(|(a, b)| a.text == b.text && a.div == b.div && (a.y - b.y).abs() < 0.004)
}
pub fn visible(lines: &[Line]) -> bool {
    lines
        .iter()
        .any(|line| plain(&line.text).contains("runeshapecombinations"))
}
/// Lowercase letters and digits only: OCR is loose with spaces and apostrophes.
fn plain(text: &str) -> String {
    text.chars()
        .filter(|c| c.is_alphanumeric())
        .flat_map(char::to_lowercase)
        .collect()
}
/// Splits "3x Regal Orb", also read as "3 X Regal Orb" or "3×Regal Orb".
/// Windows OCR reads the digit 1 as "l" or "I", as in "lx Chaos Orb".
fn reward(text: &str) -> Option<(u16, &str)> {
    let text = text.trim_start_matches(|c: char| !c.is_alphanumeric() && c != '|');
    let end = text.find(|c: char| !c.is_ascii_digit() && !"lI|".contains(c))?;
    let name = text[end..].trim_start().strip_prefix(['x', 'X', '×'])?;
    let count = text[..end].replace(['l', 'I', '|'], "1");
    Some((count.parse().ok()?, name.trim()))
}
fn distance(a: &str, b: &str) -> usize {
    let mut row: Vec<usize> = (0..=b.len()).collect();
    for (i, x) in a.bytes().enumerate() {
        let mut diagonal = row[0];
        row[0] = i + 1;
        for (j, y) in b.bytes().enumerate() {
            let next = (diagonal + usize::from(x != y))
                .min(row[j] + 1)
                .min(row[j + 1] + 1);
            diagonal = row[j + 1];
            row[j + 1] = next;
        }
    }
    row[b.len()]
}
/// The price of the one quote this name can mean. Two equally close quotes give nothing,
/// and digits must match, so a gem never takes the price of another level.
fn price(name: &str, market: &Market) -> Option<f64> {
    let wanted = plain(name);
    let digits = |s: &str| s.chars().filter(char::is_ascii_digit).collect::<String>();
    let limit = match wanted.len() {
        0..6 => 0,
        6..8 => 1,
        _ => 2,
    };
    let mut best = (limit + 1, None);
    for (quote, unit) in &market.prices {
        let candidate = plain(quote);
        if candidate == wanted {
            return Some(*unit);
        }
        if candidate.len().abs_diff(wanted.len()) > limit || digits(&candidate) != digits(&wanted) {
            continue;
        }
        let d = distance(&wanted, &candidate);
        if d < best.0 {
            best = (d, Some(*unit));
        } else if d == best.0 {
            best.1 = None;
        }
    }
    best.1
}
/// One row per reward. A reward with no quote says so instead of leaving a gap.
/// Only the dearest row is marked; of equal ones, the first.
pub fn evaluate(lines: &[Line], market: &Market) -> Vec<Row> {
    let values: Vec<(&Line, Option<f64>)> = lines
        .iter()
        .filter_map(|line| {
            let (q, name) = reward(&line.text).filter(|(q, _)| *q > 0)?;
            Some((line, price(name, market).map(|unit| unit * f64::from(q))))
        })
        .collect();
    let max = values.iter().filter_map(|(_, v)| *v).fold(0., f64::max);
    let best = values.iter().position(|(_, v)| *v == Some(max));
    values
        .into_iter()
        .enumerate()
        .map(|(i, (line, v))| Row {
            text: v.map_or_else(|| "нет цены".into(), |_| String::new()),
            chaos: v.map(|v| v * market.chaos),
            div: v,
            x: line.x,
            y: line.y,
            best: Some(i) == best,
        })
        .collect()
}
#[test]
fn rewards() {
    let mut market = Market {
        chaos: 100.,
        ..Market::default()
    };
    market.prices.insert("Regal Orb".into(), 0.02);
    let lines = [
        "Runeshape Combinations",
        "3x Regal Orb",
        "1x Regal Orb",
        "2x Unknown",
        "?x Regal Orb",
    ]
    .map(|text| Line {
        text: text.into(),
        x: 0.5,
        y: 0.2,
    });
    assert!(visible(&lines));
    assert!(!visible(&lines[1..]));
    let rows = evaluate(&lines, &market);
    assert_eq!(rows.len(), 3);
    assert_eq!((rows[2].text.as_str(), rows[2].div), ("нет цены", None));
    assert_eq!((rows[0].chaos, rows[0].div), (Some(6.), Some(0.06)));
    assert_eq!(reward("• 3 × Regal Orb"), Some((3, "Regal Orb")));
    assert_eq!(reward("lx Chaos Orb"), Some((1, "Chaos Orb")));
    assert_eq!(reward("IOx Regal Orb"), None);
    assert_eq!(reward("l2x Regal Orb"), Some((12, "Regal Orb")));
    assert_eq!(price("Regal Orh", &market), Some(0.02));
    market.prices.insert("Chaos Orb".into(), 0.01);
    assert_eq!(price("Cheas Orb", &market), Some(0.01));
    market.prices.insert("Flux (Level 18)".into(), 1.);
    assert_eq!(price("Flux (Level 16)", &market), None);
    // One row is marked, however much the others are worth.
    assert!(rows[0].best && !rows[1].best && !rows[2].best);
}
