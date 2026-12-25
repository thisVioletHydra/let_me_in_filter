import assert from 'node:assert/strict';
import test from 'node:test';
import talents from '../../data/atlas-masters.json' with { type: 'json' };
import strategies from '../../data/farm-strategies.json' with { type: 'json' };

test('every route names a master setup that the game allows', () => {
  const known: Record<string, { master: string, tier: number }> = talents;

  const guides: { title: string, master: { talents: string[], note?: string } }[] = JSON.parse(JSON.stringify(strategies.flatMap((mechanic): object[] => mechanic.guides)));

  for (const guide of guides) {
    const picks = guide.master.talents.map(name => known[name]);

    assert.ok(picks.every(Boolean), guide.title);
    assert.ok(new Set(picks.map(pick => pick?.master)).size <= 1, guide.title);
    // One talent per tier.
    assert.equal(new Set(picks.map(pick => pick?.tier)).size, picks.length, guide.title);
    assert.ok(picks.length || guide.master.note, guide.title);
  }
});
