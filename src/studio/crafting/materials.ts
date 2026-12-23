const prices = new Map([
  ['Orb of Alchemy', 0.00388],
  ['Greater Orb of Transmutation', 0.00199],
  ['Greater Orb of Augmentation', 0.001578],
  ['Greater Essence of the Body', 0.002066],
  ['Bloodvial of Eldra', 0.3817],
  ['Omen of Dextral Exaltation', 0.04361],
  ['Exalted Orb', 0.003201],
  ['Regal Orb', 0.003625],
  ['Omen of Dextral Crystallisation', 0.2115],
  ['Essence of Hysteria', 0.7404],
  ['Greater Essence of Sorcery', 0.001604],
  ['Greater Essence of Haste', 0.02369],
  ['Greater Essence of Alacrity', 0.002631],
  ['Greater Essence of Seeking', 0.00456],
  ['Greater Essence of Grounding', 0.006391],
  ['Omen of Sinistral Crystallisation', 0.1441],
  ['Perfect Essence of Battle', 0.1096],
  ['Bloodvial of Komaki', 0.511],
  ['Bloodvial of Rithva', 0.04698],
]);

export function price(name: string) {
  return prices.get(name) ?? 0;
}

export function div(value: number) {
  return value.toLocaleString('ru', { maximumFractionDigits: value < 0.1 ? 3 : 2 }) + ' Div';
}

const pairs = new Map([
  ['Omen of Sinistral Crystallisation', 'Perfect Essence of Battle'],
  ['Greater Orb of Transmutation', 'Greater Orb of Augmentation'],
  ['Omen of Dextral Exaltation', 'Exalted Orb'],
  ['Omen of Dextral Crystallisation', 'Essence of Hysteria'],
]);

export function parts(item: string) {
  const second = pairs.get(item);

  return second ? [item, second] : [item];
}

export function stepCost(steps: string[][]) {
  return steps.flatMap(([item]) => parts(item)).reduce((sum, item) => sum + price(item), 0);
}
