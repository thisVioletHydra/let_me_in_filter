// These are local to the rule: “oil” in an unrelated guide need not be Sanguar Oil.
// Iron/hide/gold denote whole families with multiple tiers, not single items.
const bloodvials = Object.fromEntries(['Komaki', 'Eldra', 'Rithva', 'Sevira'].map(name => [name.toLowerCase(), 'Bloodvial of ' + name]));
const materials = {
  'смола': 'Sanguar Resin',
  resin: 'Sanguar Resin',
  resins: 'Sanguar Resin',
  'нить': 'Sanguar Thread',
  thread: 'Sanguar Thread',
  threads: 'Sanguar Thread',
  'масло': 'Sanguar Oil',
  oil: 'Sanguar Oil',
  oils: 'Sanguar Oil',
};
const byRule: Record<string, Record<string, string>> = {
  bloodvial: bloodvials,
  'flux-no-duplicate': { blazing: 'Blazing Flux', chilling: 'Chilling Flux', crackling: 'Crackling Flux' },
  'astrid-crafted-limit': { 'astrid’s creativity': "Astrid's Creativity" },
  'aldur-legacy-source': { 'aldur’s legacy': "Aldur's Legacy" },
  'omen-exalt': { exalted: 'Exalted Orb' },
  'omen-whittling': { chaos: 'Chaos Orb' },
  'omen-light': { annulment: 'Orb of Annulment' },
  'omen-chance': { chance: 'Orb of Chance' },
  'omen-sanctify': { divine: 'Divine Orb' },
  'omen-blessed': { divine: 'Divine Orb' },
  unique: { divine: 'Divine Orb', vaal: 'Vaal Orb' },
  forgemark: materials,
  'forgemark-desecrated': materials,
};

export function ruleItemAliases(id: string) {
  return byRule[id];
}
