import type { Item } from '../../features/crafting/sim/item.ts';

import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { createServer } from 'vite';
import { apply, craftData, newItem } from '../../features/crafting/sim/index.ts';

import assert from 'node:assert/strict';
import test from 'node:test';

const server = await createServer({ cacheDir: 'node_modules/.vite-ssr-bones', optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, hmr: false }, logLevel: 'error' });
const preview = (await server.ssrLoadModule('/src/features/crafting/NextOdds.vue')).default;
test.after(() => server.close());

const base = craftData.bases.find(entry => entry.name === 'Voodoo Focus')!;
const focus: Item = { ...newItem(base, 33), rarity: 'rare' };
const omens = ['Omen of Dextral Necromancy', 'Omen of Abyssal Echoes'];

for (const [bone, level] of [['Ancient Jawbone', 33], ['Ancient Rib', 33], ['Gnawed Rib', 65], ['Preserved Rib', 33]] as const) {
  void test(`Voodoo Focus ilvl ${level}: odds must agree with application of ${bone}`, async () => {
    const item = { ...focus, level };
    const result = apply(craftData, item, bone, omens, () => 0);
    const html = await renderToString(createSSRApp({ render: () => h(preview, { data: craftData, item, held: bone, omens }) }));

    if (bone === 'Preserved Rib') {
      assert.equal(result.ok, true);
      assert.match(html, /суффикс/u);
    } else {
      assert.equal(result.ok, false);
      assert.doesNotMatch(html, /Кость даст скрытый/u);
    }
  });
}

const mod: Item['mods'][number] = { text: 'Existing property', affix: 's', group: 'test-fixture', rolls: [], tags: [], level: 1 };
const mark = { ...mod, text: 'Mark of the Abyssal Lord', group: 'Essence of the Abyss' };

for (const [scenario, fields] of [
  ['corrupted', { corrupted: true }],
  ['mirrored', { mirrored: true }],
  ['sanctified', { sanctified: true }],
  ['revealed desecrated', { mods: [{ ...mod, desecrated: true }] }],
  ['Mark with an incompatible omen', { mods: [mark] }],
  ['all forced suffixes fractured', { mods: [0, 1, 2].map(n => ({ ...mod, group: String(n), fractured: true })) }],
] as const) {
  void test(`cannot promise desecration: ${scenario}`, async () => {
    const item = { ...focus, ...fields };
    const cast = { ...item, mods: [...item.mods] };
    const held = 'Preserved Rib';
    const result = apply(craftData, cast, held, omens, () => 0);

    assert.equal(result.ok, false, scenario);
    assert.deepEqual(result.used, []);
    const html = await renderToString(createSSRApp({ render: () => h(preview, { data: craftData, item: cast, held, omens }) }));

    assert.doesNotMatch(html, /Кость даст скрытый/u);
  });
}
