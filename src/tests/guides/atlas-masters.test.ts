import assert from 'node:assert/strict';
import test from 'node:test';
import talents from '../../data/atlas-masters.json' with { type: 'json' };
import strategies from '../../data/farm-strategies.json' with { type: 'json' };

test('every route names a master setup that the game allows', () => {
  const known: Record<string, { master: string }> = talents;

  const guides: { title: string, master: { talents: string[], note?: string }, partner?: { talents: string[], note?: string } }[] = JSON.parse(JSON.stringify(strategies.flatMap((mechanic): object[] => mechanic.guides)));

  const setups = guides.flatMap(guide => [guide, ...(guide.partner ? [{ title: guide.title, master: guide.partner }] : [])]);

  for (const guide of setups) {
    const picks = guide.master.talents.map(name => known[name]);

    assert.ok(picks.every(Boolean), guide.title);
    assert.ok(new Set(picks.map(pick => pick?.master)).size <= 1, guide.title);
    // A master gives four points, any open row takes any of them.
    assert.ok(picks.length <= 4, guide.title);
    assert.ok(picks.length || guide.master.note, guide.title);
  }
});
