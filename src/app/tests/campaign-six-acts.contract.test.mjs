import assert from 'node:assert/strict';
import fsPromises from 'node:fs/promises';
import test from 'node:test';

const data = async file => JSON.parse(await fsPromises.readFile('src/features/campaign/data/' + file, 'utf8'));
const { acts } = await data('campaign-rewards.json');
const guides = await data('reward-guides.json');
const rows = acts.flatMap(group => group.rewards);
const ids = rows.map(row => row.id);
const act = n => acts.find(group => group.title === 'Акт ' + n)?.rewards ?? [];
const searchable = row => JSON.stringify([row, guides[row.id]?.en]);
// Oracle: game-data boss/quest tables and quest item effects at https://poe2db.tw/us/Quest.
// Separate endgame Expedition boons deliberately do not contribute to campaign totals.
const sources = [
  [/Crowbell/i, /Lute/i],
  [/Kabala/i, /Tradition|Final Letter/i],
  [/Silverfist/i, /Sacrificial Heart|Blood Sacrifice/i],
  [/Omniphobia/i, /Trail of the Ancestors|Yama/i],
  [/Thrax|Dear Veronica/i, /Armando/i],
  [/Oriana/i, /Nexus of Nightmare|The Beast/i],
];

test('Six campaign acts in order, without using Expedition as the sixth act', () => {
  assert.deepEqual(acts.filter(x => x.title.startsWith('Акт ')).map(x => x.title), [1,2,3,4,5,6].map(x => 'Акт ' + x));
});

for (const [index, refs] of sources.entries()) {
  test('Act ' + (index + 1) + ' contains two distinct permanent passive rewards', () => {
    const eligible = act(index + 1).filter(row => /specialisation|specialization|(?:passive|specialisation).*points|points.*passive/i.test(row.options.map(o => o.en).join(' ')));

    for (const ref of refs) assert.ok(eligible.some(row => ref.test(searchable(row))), 'missing passive reward for ' + ref);

    assert.ok(new Set(eligible.map(row => row.id)).size >= 2);
  });
}

test('Act 4 Sulphite Potion is a permanent resistance bonus, not the boss rune', () => {
  assert.ok(act(4).some(r => /Sulphite Potion|Blind Beast/i.test(searchable(r)) && /10%.*Lightning/i.test(r.options.map(o => o.en).join(' '))));
});

test('Act 5 skull and vial retain distinct values and act; no normal gems posing as permanent rewards', () => {
  const found = act(5);
  assert.ok(found.some(r => /Blighted Crypt|Gemcrust/i.test(searchable(r)) && /40.*Spirit/i.test(JSON.stringify(r.options))));
  assert.ok(found.some(r => /Cisterns|Mysterious Vial/i.test(searchable(r)) && /5%.*maximum Life/i.test(JSON.stringify(r.options))));

  for (const r of [...found, ...act(6)]) assert.doesNotMatch(r.options.map(o => o.en).join(' '), /Uncut Skill Gem|Waystone/i);
});

test('Old saved checklist IDs remain valid and every row has a unique ID, bilingual steps and evidence', () => {
  const old = 'winter-wolf gembloom-skull candlemass lost-lute clan-relic garukhan traditions-toll venom-draught flame-core gemrot-skull karui-lesson hinekora tawhoa tasalio ngamahu justice mysterious-vial dear-veronica gemcrust-skull vorana uhtred medved'.split(' ');
  assert.equal(new Set(ids).size, ids.length);

  for (const id of old) assert.ok(ids.includes(id), id);

  for (const r of rows) {
    const g = guides[r.id];
    assert.ok(g?.ru?.length >= 2 && g?.en?.length >= 2, r.id);
    assert.match(g.ru.join(' '), /[а-яё]/iu);
    assert.match(g.en.join(' '), /[a-z]/iu);
    assert.match(g.source, /^https:\/\/(?:poe2db\.tw|(?:www\.)?pathofexile\.com|(?:www\.)?poe2wiki\.net)\//u, r.id);

    for (const o of r.options) assert.ok(o.en?.trim() && o.ru?.trim(), r.id);
  }
});
