// Catalog provenance is not the currency exchange tab or the filter's market pool.
const rewards = new Map<string, readonly string[]>([
  // https://poe2db.tw/us/Abyss
  ['Abyss', [
    'Omen of Abyssal Echoes',
    'Omen of the Sovereign',
    'Omen of the Liege',
    'Omen of the Blackblooded',
    'Omen of Putrefaction',
    'Omen of Light',
    'Omen of Sinistral Necromancy',
    'Omen of Dextral Necromancy',
    "Amanamu's Void Omens",
    'Abyssal Omens',
    "Kulemak's Invitation",
    'Abyss Tablet',
    'Preserved Vertebrae',
  ]],
  // https://poe2db.tw/us/Expedition
  ['Expedition', [
    "Aldur's Saga",
    "Medved's Saga",
    "Olroth's Saga",
    "Uhtred's Saga",
    "Vorana's Saga",
    'Expedition Tablet',
    'Expedition Logbook',
    'Shattered Triskelion',
    'The Triskelion Reforged',
    "Olroth's Reliquary Key",
  ]],
  // https://poe2db.tw/us/Ritual
  ['Ritual', ['An Audience with the King', 'Head of the King', 'Call of the Shadows', 'Ritual Tablet', 'Ritualistic Reliquary Key', 'Sacred Bloom']],
  // https://poe2db.tw/us/Delirium
  ['Delirium', ['Simulacrum', 'Simulacrum Splinter', "Raven's Reflection", 'Raven-Touched Shard', 'Delirium Tablet', "Tangmazu's Reliquary Key"]],
  // https://poe2db.tw/us/Breach
  ['Breach', ['Breachlord Sac', 'Breach Tablet', 'Breachstone', 'Breach Splinter', "Xesht's Reliquary Key"]],
  // The Genesis Tree has five rewards; Wombgifts retain their dedicated Breach subcategory.
  ['Wombgifts', ['Lavish Wombgift', 'Ornate Wombgift', 'Banded Wombgift', 'Signet Wombgift', 'Revelatory Wombgift']],
]);
const byName = new Map([...rewards].flatMap(([pool, names]) => names.map((name) => [name, pool] as const)));

export function mechanicHome(name: string): string | undefined {
  return byName.get(name);
}
