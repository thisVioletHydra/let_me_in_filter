use crate::{platform::Line, pricing::Market};
use serde::Serialize;
#[derive(Serialize)]
pub struct Row {
    pub text: String,
    x: f64,
    y: f64,
    best: bool,
}
/// OCR coordinates jitter between frames; only a real change, such as a scroll, redraws.
pub fn same(a: &[Row], b: &[Row]) -> bool {
    a.len() == b.len()
        && a.iter()
            .zip(b)
            .all(|(a, b)| a.text == b.text && (a.y - b.y).abs() < 0.004)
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
fn reward(text: &str) -> Option<(u16, &str)> {
    let text = text.trim_start_matches(|c: char| !c.is_alphanumeric());
    let end = text.find(|c: char| !c.is_ascii_digit())?;
    let name = text[end..].trim_start().strip_prefix(['x', 'X', '×'])?;
    Some((text[..end].parse().ok()?, name.trim()))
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
        6..12 => 1,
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
pub fn evaluate(lines: &[Line], market: &Market) -> Vec<Row> {
    let mut values = Vec::new();
    for line in lines {
        let Some((q, name)) = reward(&line.text) else {
            continue;
        };
        let Some(unit) = price(name, market) else {
            continue;
        };
        if q > 0 {
            values.push((line, unit * f64::from(q)))
        }
    }
    let max = values.iter().map(|(_, v)| *v).fold(0., f64::max);
    values
        .into_iter()
        .map(|(line, v)| Row {
            text: format!("{:.2} Chaos · {:.4} Div", v * market.chaos, v),
            x: line.x,
            y: line.y,
            best: v == max,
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
    assert_eq!(rows.len(), 2);
    assert_eq!(rows[0].text, "6.00 Chaos · 0.0600 Div");
    assert_eq!(reward("• 3 × Regal Orb"), Some((3, "Regal Orb")));
    assert_eq!(price("Regal Orh", &market), Some(0.02));
    market.prices.insert("Flux (Level 18)".into(), 1.);
    assert_eq!(price("Flux (Level 16)", &market), None);
    assert!(rows[0].best && !rows[1].best);
}
