use crate::{platform::Line, pricing::Market};
use serde::Serialize;
#[derive(Serialize)]
pub struct Row {
    pub text: String,
    x: f64,
    y: f64,
    best: bool,
}
pub fn visible(lines: &[Line]) -> bool {
    lines.iter().any(|line| {
        line.text
            .trim()
            .eq_ignore_ascii_case("Runeshape Combinations")
    })
}
pub fn evaluate(lines: &[Line], market: &Market) -> Vec<Row> {
    let mut values = Vec::new();
    for line in lines {
        let Some((quantity, name)) = line.text.trim().split_once("x ") else {
            continue;
        };
        let Ok(q) = quantity.trim().parse::<u16>() else {
            continue;
        };
        let Some(unit) = market.prices.get(name) else {
            continue;
        };
        if q > 0 {
            values.push((line, *unit * f64::from(q)))
        }
    }
    let max = values.iter().map(|(_, v)| *v).fold(0., f64::max);
    values
        .into_iter()
        .map(|(line, v)| Row {
            text: format!("{:.2} Ex · {:.4} Div", v * market.exalted, v),
            x: line.x,
            y: line.y,
            best: v == max,
        })
        .collect()
}
#[test]
fn rewards() {
    let mut market = Market {
        exalted: 100.,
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
    assert_eq!(rows[0].text, "6.00 Ex · 0.0600 Div");
    assert!(rows[0].best && !rows[1].best);
}
