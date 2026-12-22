export function craftProfit(base: number, setup: number, prepared: number, finish: number, chance: number, sale: number, miss: number) {
  const cost = (base + setup) / prepared + finish;
  const net = chance * sale + (1 - chance) * miss - cost;

  return {
    cost,
    net,
    perHit: cost / chance,
    breakEven: Math.max(0, (cost - (1 - chance) * miss) / chance),
  };
}
