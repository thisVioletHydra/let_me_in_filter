export const roundShort = (value: number) => value >= 10 ? Math.round(value) : Math.round(value * 10) / 10;

// A frozen multiplier times today's base price in divine, shown in chaos when it is under one divine.
export function approximatePrice(times: number, base: number, chaos: number) {
  const divines = times * base;

  return divines >= 1
    ? { unit: 'Divine' as const, amount: roundShort(divines) }
    : { unit: 'Chaos' as const, amount: roundShort(divines * chaos) };
}
