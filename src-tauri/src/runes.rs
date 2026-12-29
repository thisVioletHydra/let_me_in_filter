//! Reads reward rows by their rune icons, so the language of the client does not matter.
//! The list hangs on the left of the game window and grows with its height, so every
//! position here is in pixels of a 1080 line window. A row is its runes, looked up in
//! the table of combinations; a row that is not there is left to the text reader.
use crate::platform::Reward;
use std::{collections::HashMap, sync::LazyLock};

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

struct Table {
    templates: Vec<[f32; SIZE * SIZE]>,
    recipes: HashMap<Vec<usize>, (String, u16)>,
}
static TABLE: LazyLock<Table> = LazyLock::new(|| {
    let templates = include_bytes!("runes.bin")
        .chunks_exact(SIZE * SIZE)
        .map(|cell| normalized(|i| f32::from(cell[i])).expect("runes.bin"))
        .collect();
    let recipes: Vec<(Vec<usize>, String, u16)> =
        serde_json::from_str(include_str!("runes.json")).expect("runes.json");
    Table {
        templates,
        recipes: recipes
            .into_iter()
            .map(|(runes, reward, count)| (runes, (reward, count)))
            .collect(),
    }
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
                    for (rune, template) in TABLE.templates.iter().enumerate() {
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
    fn row(&self, y: usize) -> Option<&'static (String, u16)> {
        let runes: Vec<usize> = (0..LONGEST)
            .map(|i| self.rune(column(i), y, SLACK, SLACK))
            .take_while(|&(like, _)| like >= WEAKEST)
            .map(|(_, rune)| rune)
            .collect();
        TABLE.recipes.get(&runes)
    }
}

fn column(i: usize) -> usize {
    (FIRST + STEP * i as f64).round() as usize
}

/// Rewards of the rows in a BGRA picture of the whole game window.
pub fn read(bgra: &[u8], width: usize, height: usize) -> Vec<Reward> {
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
        if let Some((name, count)) = picture.row(y) {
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
