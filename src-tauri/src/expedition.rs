use crate::{frame::Reward, platform::Line, pricing::Market};
use serde::Serialize;
use std::{collections::HashMap, sync::LazyLock};
#[derive(Serialize)]
pub struct Row {
    /// A message in place of a price; empty when there is one.
    pub text: String,
    chaos: Option<f64>,
    div: Option<f64>,
    x: f64,
    y: f64,
    best: bool,
    estimated: bool,
}
/// OCR coordinates jitter between frames; only a real change, such as a scroll, redraws.
pub fn same(a: &[Row], b: &[Row]) -> bool {
    a.len() == b.len()
        && a.iter()
            .zip(b)
            .all(|(a, b)| a.estimated == b.estimated && a.text == b.text && a.div == b.div && (a.y - b.y).abs() < 0.004)
}
/// Window title of the reward list, in the clients the checker reads.
const TITLES: [&str; 2] = ["Runeshape Combinations", "Рунотворческие комбинации"];
/// The list is open: its title is readable, or two rows are rewards we know by name
/// or skill gems.
/// The title is in an ornate font, so the rows alone must be enough.
pub fn visible(lines: &[Line]) -> bool {
    lines.iter().any(|line| {
        let read = plain(&line.text);
        TITLES.iter().any(|title| {
            let title = plain(title);
            read.contains(&title) || distance(&read, &title) <= 3
        })
    }) || lines
        .iter()
        .filter(|line| {
            skill(&line.text)
                || reward(&line.text).is_some_and(|(_, name)| price(name, known()).is_some())
        })
        .count()
        >= 2
}
/// Every item name in both languages, to tell a reward row from other text.
fn known() -> &'static Market {
    static KNOWN: LazyLock<Market> = LazyLock::new(|| {
        let mut market = Market::default();
        for (english, russian) in russian_names() {
            market.prices.insert(english.clone(), 1.);
            market.prices.insert(russian.clone(), 1.);
        }
        market
    });
    &KNOWN
}
/// English item name to the name the Russian client shows.
pub fn russian_names() -> &'static HashMap<String, String> {
    static NAMES: LazyLock<HashMap<String, String>> = LazyLock::new(|| {
        serde_json::from_str(include_str!("names.ru.json")).expect("names.ru.json")
    });
    &NAMES
}
/// Lowercase letters and digits only: OCR is loose with spaces and apostrophes.
/// In a Russian word it also reads Latin lookalikes and drops the dots of "ё".
fn plain(text: &str) -> String {
    let text = text.to_lowercase();
    let russian = text.chars().any(|c| ('а'..='я').contains(&c) || c == 'ё');
    text.chars()
        .filter(|c| c.is_alphanumeric())
        .map(|c| match c {
            'ё' => 'е',
            'a' if russian => 'а',
            'b' if russian => 'в',
            'c' if russian => 'с',
            'e' if russian => 'е',
            'h' if russian => 'н',
            'k' if russian => 'к',
            'm' if russian => 'м',
            'o' if russian => 'о',
            'p' if russian => 'р',
            't' if russian => 'т',
            'x' if russian => 'х',
            'y' if russian => 'у',
            c => c,
        })
        .collect()
}
/// Latin and Cyrillic "x" both mark a stack size.
const TIMES: [char; 5] = ['x', 'X', '×', 'х', 'Х'];
/// OCR reads digits as letters: 1 as "l", "I" or "|", and in Russian 3 as "З", 0 as "О".
const LOOKALIKES: &str = "lI|ЗзОо";
fn count(text: &str) -> Option<u16> {
    text.replace(['l', 'I', '|'], "1")
        .replace(['З', 'з'], "3")
        .replace(['О', 'о'], "0")
        .parse()
        .ok()
}
/// Splits "3x Regal Orb", also read as "3 X Regal Orb" or "3×Regal Orb",
/// and the trailing form "Сфера хаоса х3". A note in brackets after the name is dropped,
/// except the level of a gem.
fn reward(text: &str) -> Option<(u16, &str)> {
    let text = text
        .trim_start_matches(|c: char| !c.is_alphanumeric() && c != '|')
        .trim_end();
    let digit = |c: char| c.is_ascii_digit() || LOOKALIKES.contains(c);
    let end = text.find(|c: char| !digit(c))?;
    if let Some(name) = text[end..].trim_start().strip_prefix(TIMES)
        && let Some(count) = count(&text[..end])
    {
        return Some((count, unnoted(name)));
    }
    let bare = unnoted(text);
    let start = bare.trim_end_matches(digit).len();
    if let Some(name) = bare[..start].trim_end().strip_suffix(TIMES)
        && let Some(count) = count(&bare[start..])
    {
        return Some((count, name.trim()));
    }
    // The Russian client writes the stack after the name: "Древняя руна тлена (1)".
    let (name, stack) = text.strip_suffix(')')?.rsplit_once('(')?;
    Some((count(stack.trim())?, unnoted(name)))
}
/// A reward that is a kind of item, not one item: it has no price of its own.
fn any_of_a_kind(text: &str) -> bool {
    let read = plain(text);
    read.starts_with("уникальн") || read.starts_with("unique")
}
/// Under this many chaos a sure reward is not worth passing up a shot at a jackpot.
const PETTY: f64 = 5.;
/// Rewards that can roll something worth far more than a petty sure one (a unique belt
/// can be Headhunter or Mageblood). The higher the rank, the better the shot.
fn gamble(text: &str) -> Option<u8> {
    const RANKS: [(&[&str], u8); 5] = [
        (&["veryrareunique", "оченьредк"], 5),
        (&["uniquebelt", "уникальныйпояс"], 4),
        (&["uniquejewel", "уникальнаябижутерия"], 3),
        (&["rareunique", "редкийуникальн"], 2),
        (&["uniquering", "уникальноекольцо"], 1),
    ];
    let read = plain(text);
    RANKS
        .iter()
        .find(|(names, _)| names.iter().any(|name| read.contains(name)))
        .map(|&(_, rank)| rank)
}
/// A skill gem of a given level, written without a stack size:
/// Also retain this row if OCR damaged its level; never infer the missing price.
fn skill(text: &str) -> bool {
    let read = plain(text);
    let head: String = read.chars().take(13).collect();
    distance(&head, "уровеньумения") <= 2 || read.starts_with("skilllevel")
        || explicit_reward(text).is_some()
}
/// A labeled skill or support (or the bare pile) is a reward even without a stack.
fn explicit_reward(text: &str) -> Option<String> {
    let text = text.trim().trim_start_matches(['•', '·']).trim();
    if text.eq_ignore_ascii_case("Verisium Pile") {
        return Some("Verisium Pile".into());
    }
    let (label, name) = text.split_once(':')?;
    let name = name.trim();
    if name.is_empty() {
        return None;
    }
    let head = label.trim().to_lowercase();
    if matches!(head.as_str(), "skill" | "support" | "умение" | "поддержка") {
        return Some(name.into());
    }
    let (prefix, digits) = head.rsplit_once(' ')?;
    let marker = match prefix.trim_end() {
        "skill level" => "Level",
        "уровень умения" => "Уровень",
        _ => return None,
    };
    let level = digits.parse::<u8>().ok().filter(|n| (1..=20).contains(n))?;
    Some(format!("{name} ({marker} {level})"))
}
fn unnoted(name: &str) -> &str {
    let name = name.trim();
    match name.rsplit_once('(') {
        Some((head, note))
            if note
                .trim_end_matches(')')
                .chars()
                .all(|c| c.is_ascii_digit() || LOOKALIKES.contains(c)) =>
        {
            head.trim_end()
        }
        _ => name,
    }
}
fn distance(a: &str, b: &str) -> usize {
    let b: Vec<char> = b.chars().collect();
    let mut row: Vec<usize> = (0..=b.len()).collect();
    for (i, x) in a.chars().enumerate() {
        let mut diagonal = row[0];
        row[0] = i + 1;
        for (j, &y) in b.iter().enumerate() {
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
    let length = wanted.chars().count();
    let limit = match length {
        0..6 => 0,
        6..8 => 1,
        8..18 => 2,
        _ => 3,
    };
    let mut best = (limit + 2, None);
    let mut second = limit + 2;
    for (quote, unit) in &market.prices {
        let candidate = plain(quote);
        if candidate == wanted {
            return Some(*unit);
        }
        if candidate.chars().count().abs_diff(length) > limit
            || digits(&candidate) != digits(&wanted)
        {
            continue;
        }
        let d = distance(&wanted, &candidate);
        if d < best.0 {
            second = best.0;
            best = (d, Some(*unit));
        } else if d == best.0 {
            best.1 = None;
        } else {
            second = second.min(d);
        }
    }
    // Three slips in a long name count only when no other quote comes near.
    best.1
        .filter(|_| best.0 <= limit && (best.0 < 3 || second > best.0 + 1))
}
/// A wrapped label can appear below the rune glyphs. Match the exact reward
/// identity and stack first, one-to-one; never discard a different nearby row
/// solely because it happens to be within the larger wrap window.
fn duplicates(values: &[(&Line, Option<(f64, bool)>)], runes: &[Reward]) -> (Vec<bool>, Vec<Option<f64>>) {
    fn same_identity(line: &Line, rune: &Reward) -> bool {
        let (count, name) = match reward(&line.text) {
            Some((count, name)) => (count, name.to_owned()),
            None => (1, explicit_reward(&line.text).unwrap_or_else(|| line.text.clone())),
        };
        if count != rune.count { return false; }
        let (base, level) = rune.name.split_once(" (Level ").unwrap_or((&rune.name, ""));
        let translated = russian_names().get(base).map(|ru| {
            if level.is_empty() { ru.clone() } else { format!("{ru} (Уровень {level}") }
        });
        let name = plain(&name);
        name == plain(&rune.name) || translated.is_some_and(|ru| name == plain(&ru))
    }
    let mut matches = Vec::new();
    for (li, (line, _)) in values.iter().enumerate() {
        for (ri, rune) in runes.iter().enumerate() {
            let dy = (rune.y - line.y).abs();
            if dy < 0.02 || (dy <= 0.05 && (rune.x-line.x).abs() <= 0.06 && same_identity(line, rune)) {
                matches.push((!same_identity(line, rune), dy, li, ri));
            }
        }
    }
    matches.sort_by(|a,b| a.0.cmp(&b.0).then_with(|| a.1.total_cmp(&b.1)));
    let mut used_runes = vec![false; runes.len()];
    let mut used_lines = vec![false; values.len()];
    let mut aligned = vec![None; runes.len()];
    for (different, dy, li, ri) in matches {
        if !used_runes[ri] && !used_lines[li] {
            used_runes[ri] = true;
            used_lines[li] = true;
            if !different && dy >= 0.02 { aligned[ri] = Some(values[li].0.y); }
        }
    }
    (used_lines, aligned)
}
/// One row per reward. A reward with no quote says so instead of leaving a gap.
/// Only the dearest row is marked; of equal ones, the first.
/// A row read by its runes wins over the text read at the same height.
pub fn evaluate(lines: &[Line], runes: &[Reward], market: &Market) -> Vec<Row> {
    let names = crate::runes::reward_names();
    let reason = |name: &str| {
        if name.eq_ignore_ascii_case("Verisium Pile") {
            "объём неизвестен"
        } else if names.iter().any(|key| key.strip_suffix(" (Level 20)").is_some_and(|base| base.eq_ignore_ascii_case(name))) {
            "ур. неизвестен"
        } else {
            "нет цены"
        }
    };
    let mut values: Vec<(&Line, Option<(f64, bool)>)> = lines
        .iter()
        .filter_map(|line| match reward(&line.text) {
            Some((q, name)) if q > 0 => {
                Some((line, price(name, market).map(|unit| (unit * f64::from(q), false))))
            }
            _ if skill(&line.text) => Some((line, explicit_reward(&line.text)
                .and_then(|key| (reason(&key) == "нет цены").then(|| market.exact(&key)).flatten()))),
            _ => (any_of_a_kind(&line.text) || gamble(&line.text).is_some())
                .then_some((line, None)),
        })
        .collect();
    // The list is right aligned: text ending elsewhere on the screen is not one of its rows.
    let mut edges: Vec<f64> = values
        .iter()
        .filter(|(_, value)| value.is_some())
        .map(|(line, _)| line.x)
        .collect();
    edges.sort_by(f64::total_cmp);
    match edges.get(edges.len() / 2) {
        Some(&edge) => values
            .retain(|(line, v)| v.is_some() || skill(&line.text) || (line.x - edge).abs() < 0.02),
        None => values.retain(|(line, _)| reward(&line.text).is_some() || skill(&line.text)),
    }
    // The OCR can lose the last word of a gem name: its price tag stays at the list's edge.
    let right = values.iter().map(|(line, _)| line.x).fold(0., f64::max);
    // (x, y, price, gamble rank) of every row.
    let (consumed, aligned) = duplicates(&values, runes);
    let mut rows: Vec<(f64, f64, Option<f64>, Option<u8>, bool, &str)> = values
        .into_iter()
        .enumerate()
        .filter_map(|(i, value)| (!consumed[i]).then_some(value))
        .map(|(line, v)| {
            let x = if skill(&line.text) { right } else { line.x };
            let key = explicit_reward(&line.text).unwrap_or_else(|| line.text.clone());
            (x, line.y, v.map(|p| p.0), gamble(&line.text), v.is_some_and(|p| p.1), reason(&key))
        })
        .collect();
    // The table gives exact English names: no guessing at a neighbour's price.
    rows.extend(runes.iter().enumerate().map(|(i, r)| {
        let unit = (reason(&r.name) == "нет цены").then(|| market.exact(&r.name)).flatten();
        let value = unit.map(|p| p.0 * f64::from(r.count));
        (r.x, aligned[i].unwrap_or(r.y), value, gamble(&r.name), unit.is_some_and(|p| p.1), reason(&r.name))
    }));
    rows.sort_by(|a, b| a.1.total_cmp(&b.1));
    let max = rows.iter().filter_map(|row| row.2).fold(0., f64::max);
    // With nothing better than petty on offer the best gamble wins; of equal ones, the first.
    let shot = rows
        .iter()
        .filter_map(|row| row.3)
        .max()
        .filter(|_| max * market.chaos < PETTY);
    let best = rows.iter().position(|row| match shot {
        Some(rank) => row.3 == Some(rank),
        None => row.2 == Some(max),
    });
    rows.into_iter()
        .enumerate()
        .map(|(i, (x, y, v, rank, estimated, unknown))| Row {
            estimated,
            text: match (v, rank) {
                (Some(_), _) => String::new(),
                (None, Some(_)) => "гембл".into(),
                (None, None) => unknown.into(),
            },
            chaos: v.map(|v| v * market.chaos),
            div: v,
            x,
            y,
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
    // Without the title two known rewards are enough, one is not.
    assert!(visible(&lines[1..]));
    assert!(!visible(&lines[2..]));
    let rows = evaluate(&lines, &[], &market);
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
    // Runes replace the text of their row and add the ones the OCR missed.
    let runes = [(0.2, 2), (0.5, 1)].map(|(y, count)| Reward {
        name: "Regal Orb".into(),
        count,
        x: 0.5,
        y,
    });
    let merged = evaluate(&lines[1..2], &runes, &market);
    let values: Vec<_> = merged.iter().map(|row| row.div).collect();
    assert_eq!(values, [Some(0.04), Some(0.02)]);
    // One row is marked, however much the others are worth.
    assert!(rows[0].best && !rows[1].best && !rows[2].best);
}
#[test]
fn gambles() {
    let mut market = Market {
        chaos: 100.,
        ..Market::default()
    };
    market.prices.insert("Chaos Orb".into(), 0.01);
    let best = |names: &[&str]| {
        let lines: Vec<Line> = names
            .iter()
            .zip(0u8..)
            .map(|(name, i)| Line {
                text: (*name).into(),
                x: 0.5,
                y: 0.2 + f64::from(i) * 0.1,
            })
            .collect();
        evaluate(&lines, &[], &market)
            .iter()
            .position(|row| row.best)
    };
    assert_eq!(best(&["2x Chaos Orb", "1x Unique Belt"]), Some(1));
    assert_eq!(best(&["5x Chaos Orb", "1x Unique Belt"]), Some(0));
    assert_eq!(best(&["1x Unique Ring", "1x Unique Belt"]), Some(1));
    assert_eq!(best(&["Very Rare Unique item", "1x Unique Belt"]), Some(0));
    assert_eq!(best(&["2x Chaos Orb", "1x Unique Bow"]), Some(0));
    assert_eq!(gamble("1x Уникальный пояс (1)"), Some(4));
    assert_eq!(gamble("Уникальная бижутерия"), Some(3));
}
#[test]
fn russian() {
    let mut market = Market {
        chaos: 100.,
        ..Market::default()
    };
    market.prices.insert("Сфера хаоса".into(), 0.01);
    market.prices.insert("Студёный расплав".into(), 0.5);
    market
        .prices
        .insert("Неогранённый камень умения (Уровень 19)".into(), 1.);
    assert_eq!(reward("14х Сфера хаоса"), Some((14, "Сфера хаоса")));
    assert_eq!(reward("Сфера хаоса ×14"), Some((14, "Сфера хаоса")));
    assert_eq!(reward("1x Сфера хаоса (3)"), Some((1, "Сфера хаоса")));
    assert_eq!(
        reward("Древняя руна тлена (l)"),
        Some((1, "Древняя руна тлена"))
    );
    assert_eq!(
        reward("Неогранённый камень умения (Уровень 19) (2)"),
        Some((2, "Неогранённый камень умения (Уровень 19)"))
    );
    assert_eq!(reward("Древняя руна тлена"), None);
    assert_eq!(reward("Сфера царей (З)"), Some((3, "Сфера царей")));
    // Latin "C", "a" and "c" inside Russian words.
    assert_eq!(price("Cфера хaоcа", &market), Some(0.01));
    assert_eq!(price("Студеный расплав", &market), Some(0.5));
    assert_eq!(
        price("Неограненный камень умения (Уровень 19)", &market),
        Some(1.)
    );
    assert_eq!(
        price("Неограненный камень умения (Уровень 18)", &market),
        None
    );
    let lines = |texts: &[&str]| {
        texts
            .iter()
            .map(|text| Line {
                text: (*text).into(),
                x: 0.5,
                y: 0.2,
            })
            .collect::<Vec<_>>()
    };
    assert!(visible(&lines(&["Рунотворческие комбинаци"])));
    assert!(visible(&lines(&["1x Сфера хаоса", "2x Сфера алхимии"])));
    assert!(visible(&lines(&["1x Chaos Orb", "2x Regal Orb"])));
    assert!(!visible(&lines(&["1x Сфера хаоса", "Валютный обмен"])));
    // A list of skill gems only, with a title the OCR could not read.
    let gems = lines(&[
        "Уровень умения 20: Дождь клинков",
        "Уpовень умения 2О: Пустая оболочка",
    ]);
    assert!(visible(&gems));
    assert_eq!(evaluate(&gems, &[], &market).len(), 2);
    // As Windows really read one long name.
    market.prices.insert("Руна памяти Сакаваля".into(), 2.);
    market.prices.insert("Руна разрушения Сакаваля".into(), 3.);
    assert_eq!(price("Руна пакляти Сакавапя", &market), Some(2.));
    assert!(!skill("Уровень монстров: 80"));
}

#[cfg(test)]
mod screenshot_reward_contract {
    use super::*;

    const SKILLS: [&str; 5] = ["Verisium Manifestations", "Powered by Verisium", "Remnants of Kalguur", "Grim Pillars", "Bitter Dead"];

    fn prices() -> Market {
        let mut market = Market { chaos: 100., ..Market::default() };
        for (i, name) in SKILLS.iter().enumerate() {
            market.prices.insert(format!("{name} (Level 20)"), (i + 1) as f64);
            market.prices.insert(format!("{name} (Level 19)"), 91.);
        }
        market.prices.insert("Scouring Flame".into(), 7.);
        market.prices.insert("Thaumaturgic Flux (Level 19)".into(), 8.);
        market.prices.insert("Chaos Orb".into(), 0.01);
        market
    }

    fn result(text: &str, market: &Market) -> Option<f64> {
        let lines = [Line { text: text.to_string(), x: 0.5, y: 0.4 }];
        let rows = evaluate(&lines, &[], market);
        assert_eq!(rows.len(), 1, "missing or duplicate OCR badge: {text}");
        if rows[0].div.is_none() { assert!(!rows[0].text.is_empty(), "missing unknown marker"); }
        rows[0].div
    }

    #[test]
    fn explicit_skill_level_uses_its_own_quote() {
        for (i, name) in SKILLS.iter().enumerate() {
            assert_eq!(result(&format!("Skill Level 20: {name}"), &prices()), Some((i+1) as f64));
        }
    }

    #[test]
    fn unspecified_levels_never_borrow_a_levelled_quote() {
        for name in SKILLS { assert_eq!(result(&format!("Skill: {name}"), &prices()), None); }
    }

    #[test]
    fn supports_pile_and_control_currency_remain_visible() {
        let market = prices();
        assert_eq!(result("Support: Scouring Flame", &market), Some(7.));
        assert_eq!(result("Support: Runeforged Blades", &market), None);
        assert_eq!(result("Verisium Pile", &market), None);
        assert_eq!(result("1x Thaumaturgic Flux (Level 19)", &market), Some(8.));
        assert_eq!(result("3x Chaos Orb", &market), Some(0.03));
    }
}

#[test]
fn rune_rows_always_win_over_conflicting_ocr() {
    let mut market = Market { chaos: 100., ..Market::default() };
    market.prices.insert("Verisium Manifestations (Level 20)".into(), 20.);
    market.prices.insert("Chaos Orb".into(), 0.01);
    let runes = [
        Reward { name: "Verisium Manifestations (Level 20)".into(), count: 1, x: 0.25, y: 0.20 },
        Reward { name: "Bitter Dead (Level 20)".into(), count: 1, x: 0.25, y: 0.30 },
    ];
    let lines = [
        Line { text: "3x Chaos Orb".into(), x: 0.25, y: 0.20 },
        Line { text: "3x Chaos Orb".into(), x: 0.25, y: 0.30 },
        Line { text: "3x Chaos Orb".into(), x: 0.25, y: 0.40 },
    ];
    let rows = evaluate(&lines, &runes, &market);
    assert_eq!(rows.len(), 3);
    assert_eq!(rows.iter().map(|r| r.div).collect::<Vec<_>>(), vec![Some(20.), None, Some(0.03)]);
    assert!(rows[0].best);
    assert!(!rows[1].best);
}

#[test]
fn wrapped_labels_merge_once_without_losing_neighbour() {
    let mut market = Market { chaos: 100., ..Market::default() };
    market.prices.insert("Rain of Blades (Level 20)".into(), 1.);
    market.prices.insert("Chaos Orb".into(), 0.01);
    let runes = [Reward { name: "Rain of Blades (Level 20)".into(), count: 1, x: 0.25, y: 0.20 }];
    let lines = [
        Line { text: "Skill Level 20: Rain of Blades".into(), x: 0.25, y: 0.243 },
        Line { text: "3x Chaos Orb".into(), x: 0.25, y: 0.247 },
    ];
    let rows = evaluate(&lines, &runes, &market);
    assert_eq!(rows.len(), 2);
    assert_eq!(rows[0].y, 0.243);
    assert_eq!(rows.iter().map(|row| row.div).collect::<Vec<_>>(), vec![Some(1.), Some(0.03)]);
    let lines = [
        Line { text: "Skill Level 20: Rain of Blades".into(), x: 0.25, y: 0.243 },
        Line { text: "Skill Level 20: Rain of Blades".into(), x: 0.25, y: 0.249 },
    ];
    assert_eq!(evaluate(&lines, &runes, &market).len(), 2);
}

#[test]
fn offset_duplicate_and_distinct_neighbor() {
    let mut m = Market { chaos: 100., ..Market::default() };
    m.prices.insert("Rain of Blades (Level 20)".into(), 5.);
    m.prices.insert("Wardbound Minions (Level 20)".into(), 7.);
    let runes = [Reward { name: "Rain of Blades (Level 20)".into(), count: 1, x: 0.3, y: 0.20 }];
    let lines = [
        Line { text: "Skill Level 20: Rain of Blades".into(), x: 0.3, y: 0.2348 },
        Line { text: "Skill Level 20: Wardbound Minions".into(), x: 0.3, y: 0.275 },
    ];
    let rows = evaluate(&lines, &runes, &m);
    assert_eq!(rows.len(), 2);
    assert_eq!(rows.iter().map(|r|r.div).collect::<Vec<_>>(), vec![Some(5.), Some(7.)]);
    let lines = [Line { text: "Skill Level 20: Wardbound Minions".into(), x: 0.3, y: 0.2348 }];
    let rows = evaluate(&lines, &runes, &m);
    assert_eq!(rows.len(), 2, "different known reward is not duplicate even at same offset");
}
