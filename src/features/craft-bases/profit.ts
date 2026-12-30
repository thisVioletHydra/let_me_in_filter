export function craftProfit(base: number, setup: number, prepared: number, finish: number, chance: number, sale: number, miss: number, successCost = 0) {
  const cost = (base + setup) / prepared + finish;
  const net = chance * (sale - successCost) + (1 - chance) * miss - cost;

  return {
    cost,
    net,
    perHit: cost / chance + successCost,
    perBase: net * prepared,
    hitRate: prepared * chance,
    breakEven: Math.max(0, (cost - (1 - chance) * miss) / chance + successCost),
  };
}
