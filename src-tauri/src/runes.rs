//! Reads reward rows by their rune icons, so the language of the client does not matter.
//! The list hangs on the left of the game window and grows with its height, so every
//! position here is in pixels of a 1080 line window. A row is its runes, looked up in
//! the table of combinations; a row that is not there is left to the text reader.
use crate::frame::Reward;
use std::sync::LazyLock;

#[path = "rune_catalog.rs"]
mod catalog;
pub use catalog::{revision, start};

/// Only the currently validated recipe names may receive supplement quotes.
pub fn reward_names() -> std::collections::HashSet<String> {
    catalog::snapshot().recipes.values().map(|(name, _)| name.clone()).collect()
}

/// Centre of the first icon, the step to the next and the right end of the reward names.
const FIRST: f64 = 73.;
const STEP: f64 = 40.5;
const RIGHT: f64 = 536.;
/// Heights the list can take.
const TOP: usize = 130;
const BOTTOM: usize = 720;
/// The compared part of an icon, and how far from its expected place it is looked for.
const SIZE: usize = 28;
const SLACK: usize = 3;
/// The part of the window worth looking at.
const WIDE: usize = 520;
const HIGH: usize = BOTTOM + SIZE;
const LONGEST: usize = 10;
/// Likeness that is surely a rune. Unlit glyphs score far less and still rank right.
const SURE: f32 = 0.6;
const WEAKEST: f32 = 0.25;

static TEMPLATES: LazyLock<Vec<[f32; SIZE * SIZE]>> = LazyLock::new(|| {
    include_bytes!("runes.bin")
        .chunks_exact(SIZE * SIZE)
        .map(|cell| normalized(|i| f32::from(cell[i])).expect("runes.bin"))
        .collect()
});

/// Zero mean and unit length, so a dot product is the correlation. Nothing for a flat patch.
fn normalized(pixel: impl Fn(usize) -> f32) -> Option<[f32; SIZE * SIZE]> {
    let mut out = [0.; SIZE * SIZE];
    for (i, value) in out.iter_mut().enumerate() {
        *value = pixel(i);
    }
    let mean = out.iter().sum::<f32>() / out.len() as f32;
    let length = out.iter().map(|v| (v - mean).powi(2)).sum::<f32>().sqrt();
    // A patch of bare parchment is noise, not a glyph.
    if length < 8. * SIZE as f32 {
        return None;
    }
    for value in &mut out {
        *value = (*value - mean) / length;
    }
    Some(out)
}

/// The corner of the window at 1080 lines, as brightness and as the blue channel:
/// a yellow glyph barely differs from the parchment in brightness.
struct Picture {
    planes: [Vec<u8>; 2],
}
impl Picture {
    fn new(bgra: &[u8], width: usize, height: usize) -> Self {
        let scale = height as f64 / 1080.;
        let mut planes = [vec![0; WIDE * HIGH], vec![0; WIDE * HIGH]];
        let span = |at: usize, limit: usize| {
            let from = ((at as f64 * scale) as usize).min(limit - 1);
            from..(((at + 1) as f64 * scale) as usize).clamp(from + 1, limit)
        };
        for y in 0..HIGH {
            for x in 0..WIDE {
                let (mut blue, mut green, mut red, mut count) = (0, 0, 0, 0);
                for row in span(y, height) {
                    for column in span(x, width) {
                        let at = (row * width + column) * 4;
                        blue += u32::from(bgra[at]);
                        green += u32::from(bgra[at + 1]);
                        red += u32::from(bgra[at + 2]);
                        count += 1;
                    }
                }
                planes[0][y * WIDE + x] =
                    ((red * 77 + green * 150 + blue * 29) / 256 / count) as u8;
                planes[1][y * WIDE + x] = (blue / count) as u8;
            }
        }
        Self { planes }
    }

    /// The rune most like the icon centred within `dx` and `dy` of this point, and how alike.
    fn rune(&self, x: usize, y: usize, dx: usize, dy: usize) -> (f32, usize) {
        let mut best = (0., 0);
        for plane in &self.planes {
            for top in y - dy - SIZE / 2..=y + dy - SIZE / 2 {
                for left in x - dx - SIZE / 2..=x + dx - SIZE / 2 {
                    let Some(patch) =
                        normalized(|i| f32::from(plane[(top + i / SIZE) * WIDE + left + i % SIZE]))
                    else {
                        continue;
                    };
                    for (rune, template) in TEMPLATES.iter().enumerate() {
                        let like: f32 = patch.iter().zip(template).map(|(a, b)| a * b).sum();
                        if like > best.0 {
                            best = (like, rune);
                        }
                    }
                }
            }
            if best.0 >= SURE {
                break;
            }
        }
        best
    }

    /// The reward of the row at this height. The whole row has to be a known combination:
    /// a part of one is often another, worth something else.
    fn row<'a>(&self, y: usize, catalog: &'a catalog::Catalog) -> Option<&'a (String, u16)> {
        let glyphs: Vec<_> = (0..LONGEST)
            .map(|i| self.rune(column(i), y, SLACK, SLACK))
            .take_while(|&(like, _)| like >= WEAKEST)
            .collect();
        let ids: Vec<_> = glyphs.iter().map(|&(_, id)| id).collect();
        if let Some(exact) = catalog.recipes.get(&ids) {
            return Some(exact);
        }
        // Text can correlate weakly with a glyph. Unlike a real slot, the text
        // has no vertical frame above/below its baseline. Trim only an entirely
        // unframed, weak tail after a high-confidence run of framed icons.
        let mut end = ids.len();
        while end > 0 && glyphs[end - 1].0 < 0.36 && self.frame_contrast(column(end - 1), y).1 < 32 {
            end -= 1;
        }
        if end < ids.len() && end >= 2 && (0..end).all(|i| {
            glyphs[i].0 >= SURE && self.frame_contrast(column(i), y).0 >= 45
        }) {
            return catalog.recipes.get(&ids[..end]);
        }
        None
    }

    /// Contrast across both expected vertical tile borders at two heights.
    /// Letters near the row centre must not act as another socketed rune.
    fn frame_contrast(&self, x: usize, y: usize) -> (u8, u8) {
        let plane = &self.planes[0];
        let mut range = (u8::MAX, 0);
        for cy in [y - 10, y + 10] {
            for cx in [x - 16, x + 16] {
                let (mut min, mut max) = (u8::MAX, 0);
                for px in cx - 4..=cx + 4 {
                    let value = ((cy - 1..=cy + 1)
                        .map(|py| u16::from(plane[py * WIDE + px])).sum::<u16>() / 3) as u8;
                    min = min.min(value);
                    max = max.max(value);
                }
                range = (range.0.min(max - min), range.1.max(max - min));
            }
        }
        range
    }
}

fn column(i: usize) -> usize {
    (FIRST + STEP * i as f64).round() as usize
}

/// Rewards of the rows in a BGRA picture of the whole game window.
pub fn read(bgra: &[u8], width: usize, height: usize) -> Vec<Reward> {
    read_with_catalog(bgra, width, height, &catalog::snapshot())
}
fn read_with_catalog(bgra: &[u8], width: usize, height: usize, catalog: &catalog::Catalog) -> Vec<Reward> {
    if height < 600 || width * 1080 < height * WIDE || bgra.len() < width * height * 4 {
        return Vec::new();
    }
    let picture = Picture::new(bgra, width, height);
    // Rows are found by their first icon, at its most likely height.
    let likeness: Vec<f32> = (TOP..BOTTOM)
        .step_by(2)
        .map(|y| picture.rune(column(0), y, 2, 1).0)
        .collect();
    let mut rewards = Vec::new();
    let mut i = 0;
    while i < likeness.len() {
        if likeness[i] < SURE {
            i += 1;
            continue;
        }
        let end = (i + 12).min(likeness.len());
        let best = (i..end)
            .max_by(|&a, &b| likeness[a].total_cmp(&likeness[b]))
            .unwrap_or(i);
        // Two icons tell the height better than one.
        let y = [-3, 0, 3]
            .map(|shift| (TOP + best * 2).saturating_add_signed(shift))
            .into_iter()
            .map(|y| {
                let like = |i| picture.rune(column(i), y, SLACK, 1).0;
                (like(0) + like(1), y)
            })
            .max_by(|a, b| a.0.total_cmp(&b.0))
            .map_or(TOP + best * 2, |(_, y)| y);
        if let Some((name, count)) = picture.row(y, catalog) {
            rewards.push(Reward {
                name: name.clone(),
                count: *count,
                x: RIGHT * height as f64 / 1080. / width as f64,
                y: y as f64 / 1080.,
            });
        }
        // Rows are at least 40 pixels apart.
        i = best + 16;
    }
    rewards
}

#[cfg(test)]
fn shot(name: &str) -> Vec<Reward> {
    let path = format!("{}/tests-data/{name}", env!("CARGO_MANIFEST_DIR"));
    let file = std::io::BufReader::new(std::fs::File::open(path).unwrap());
    let mut reader = png::Decoder::new(file).read_info().unwrap();
    let mut rgb = vec![0; reader.output_buffer_size().unwrap()];
    let info = reader.next_frame(&mut rgb).unwrap();
    let bgra: Vec<u8> = rgb
        .as_chunks::<3>()
        .0
        .iter()
        .flat_map(|p| [p[2], p[1], p[0], 255])
        .collect();
    read(&bgra, info.width as usize, info.height as usize)
}

#[test]
fn screenshots() {
    let names = |rewards: &[Reward]| {
        rewards
            .iter()
            .map(|r| format!("{}x {}", r.count, r.name))
            .collect::<Vec<_>>()
    };
    assert_eq!(
        names(&shot("russian-skills-1080p.png")),
        [
            "1x Rain of Blades (Level 20)",
            "1x Wardbound Minions (Level 20)",
            "1x Voltaic Barrier (Level 20)",
            "1x Hollow Shell (Level 20)",
            "1x Explosive Transmutation (Level 20)",
            "1x Animus Splinters (Level 20)",
            "1x Saqawal's Rune of Memory",
        ]
    );
    assert_eq!(
        names(&shot("russian-list-1080p.png")),
        [
            "1x Ancient Rune of Decay",
            "1x Ancient Rune of Discovery",
            "1x Ancient Rune of Shattering",
            "1x Ancient Rune of the Titan",
            "1x Ancient Rune of Mechanism",
            "1x Ancient Rune of Detonation",
            "1x Unique Jewellery",
        ]
    );
}

/// Render the two Expedition lists using only the known rune glyphs, no OCR text.
/// The level-20 combination and its unlevelled counterpart must stay distinct.
#[test]
fn expedition_gem_combinations_without_ocr() {
    let panels: &[&[(&[usize], &str)]] = &[
        &[
            (&[21, 2, 9, 12, 11], "Thaumaturgic Flux (Level 19)"),
            (&[26, 20, 9, 14, 7], "Verisium Manifestations (Level 20)"),
            (&[11, 2, 9, 31, 7], "Powered by Verisium (Level 20)"),
            (&[6, 28, 9, 20, 7], "Remnants of Kalguur (Level 20)"),
            (&[19, 2, 9, 21, 7], "Grim Pillars (Level 20)"),
            (&[26, 24, 9, 30, 7], "Bitter Dead (Level 20)"),
        ],
        &[
            (&[15, 6, 9], "Verisium Pile"),
            (&[19, 18, 9], "Scouring Flame"),
            (&[19, 16, 9], "Runeforged Blades"),
            (&[26, 17, 9], "Verisium Manifestations"),
            (&[11, 2, 9], "Powered by Verisium"),
            (&[6, 29, 9], "Remnants of Kalguur"),
            (&[19, 14, 9], "Grim Pillars"),
            (&[26, 14, 9], "Bitter Dead"),
        ],
    ];
    let templates = include_bytes!("runes.bin");
    for panel in panels {
        let mut pixels = vec![0_u8; 1920 * 1080 * 4];
        for (row, (ids, _)) in panel.iter().enumerate() {
            for (i, id) in ids.iter().enumerate() {
                for j in 0..SIZE * SIZE {
                    let x = column(i) - SIZE / 2 + j % SIZE;
                    let y = 180 + 52 * row - SIZE / 2 + j / SIZE;
                    let at = (1920 * y + x) * 4;
                    pixels[at..at + 3].fill(templates[id * SIZE * SIZE + j]);
                }
            }
        }
        let actual = read(&pixels, 1920, 1080);
        assert_eq!(actual.iter().map(|r| r.name.as_str()).collect::<Vec<_>>(),
                   panel.iter().map(|(_, name)| *name).collect::<Vec<_>>());
    }
}

#[test]
fn trailing_text_is_not_a_faint_fourth_rune() {
    let mut plane = vec![128; WIDE * HIGH];
    let y = 200;
    let templates = include_bytes!("runes.bin");
    for (i, id) in [26, 17, 9].iter().enumerate() {
        let x = column(i);
        for j in 0..SIZE * SIZE {
            plane[(y - SIZE / 2 + j / SIZE) * WIDE + x - SIZE / 2 + j % SIZE] =
                templates[id * SIZE * SIZE + j];
        }
        for py in y - 14..=y + 14 {
            for px in [x - 16, x + 16] {
                plane[py * WIDE + px] = 8;
            }
        }
    }
    // A weak glyph-like pattern in the middle of the next unframed text column.
    let x = column(3);
    let mut reproduced = false;
    for depth in 2..=10 {
        let mut p = plane.clone();
        for j in 0..SIZE * SIZE {
            if (j / SIZE).abs_diff(SIZE / 2) <= depth {
                p[(y - SIZE / 2 + j / SIZE) * WIDE + x - SIZE / 2 + j % SIZE] =
                    templates[11 * SIZE * SIZE + j];
            }
        }
        let picture = Picture { planes: [p.clone(), p] };
        let confidence = picture.rune(x, y, SLACK, SLACK).0;
        if (WEAKEST..0.36).contains(&confidence) {
            assert_eq!(picture.row(y, &catalog::snapshot()).map(|r| r.0.as_str()), Some("Verisium Manifestations"));
            reproduced = true;
            break;
        }
    }
    assert!(reproduced, "fixture must reproduce a weak false positive");
}

/// Controlled images made solely from repository-owned rune templates. No player screenshot.
#[test]
fn screenshot_missing_rewards_synthetic() {
    let templates = include_bytes!("runes.bin");
    let width = 1920;
    let height = 1080;
    let mut pixels = vec![0; width * height * 4];
    let combos: &[(&[usize], &str)] = &[
        (&[26, 20, 9, 14, 7], "Verisium Manifestations (Level 20)"),
        (&[11, 2, 9, 31, 7], "Powered by Verisium (Level 20)"),
        (&[6, 28, 9, 20, 7], "Remnants of Kalguur (Level 20)"),
        (&[19, 2, 9, 21, 7], "Grim Pillars (Level 20)"),
        (&[26, 24, 9, 30, 7], "Bitter Dead (Level 20)"),
        (&[15, 6, 9], "Verisium Pile"),
        (&[19, 18, 9], "Scouring Flame"),
        (&[19, 16, 9], "Runeforged Blades"),
    ];
    for (row, (combo, _)) in combos.iter().enumerate() {
        let y = 170 + 55 * row;
        for (i, &rune) in combo.iter().enumerate() {
            let x = column(i);
            for py in 0..SIZE {
                for px in 0..SIZE {
                    let value = templates[rune * SIZE * SIZE + py * SIZE + px];
                    let at = ((y - SIZE / 2 + py) * width + x - SIZE / 2 + px) * 4;
                    pixels[at..at+4].copy_from_slice(&[value,value,value,255]);
                }
            }
        }
    }
    let rows = read(&pixels, width, height);
    assert_eq!(rows.iter().map(|r| r.name.as_str()).collect::<Vec<_>>(), combos.iter().map(|(_, name)| *name).collect::<Vec<_>>());
}


#[test]
fn hot_catalog_drives_the_public_pixel_path() {
    let (w, h) = (1920, 1080);
    let mut pixels = vec![0u8; w * h * 4];
    let template = include_bytes!("runes.bin");
    for (i, id) in [26usize, 17, 9].into_iter().enumerate() {
        for j in 0..SIZE * SIZE {
            let at = ((180 + j / SIZE - SIZE / 2) * w + column(i) + j % SIZE - SIZE / 2) * 4;
            pixels[at..at+3].fill(template[id * SIZE * SIZE + j]);
        }
    }
    let old = read(&pixels, w, h);
    assert_eq!((old[0].name.as_str(), old[0].count), ("Verisium Manifestations", 1));
    let next = catalog::parse(br#"{"schema":1,"revision":2,"templateSet":"glyph28-292976255052d1fd","rows":1,"recipes":[[[26,17,9],"Example Reward",2]]}"#).unwrap();
    let rows = read_with_catalog(&pixels, w, h, &next);
    assert_eq!(rows.len(), 1);
    assert_eq!((rows[0].name.as_str(), rows[0].count), ("Example Reward", 2));
    assert_eq!((old[0].x, old[0].y), (rows[0].x, rows[0].y));
}
