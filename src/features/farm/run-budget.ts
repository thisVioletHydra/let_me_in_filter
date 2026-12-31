/** All values use DIV, and minutes includes preparation, failed runs and selling. */
export function netPerHour(revenue: number | undefined, expenses: number | undefined, minutes: number | undefined): number | undefined {
  if (revenue === undefined || expenses === undefined || minutes === undefined)
    return undefined;

  const values = [revenue, expenses, minutes];
  if (values.some(value => !Number.isFinite(value) || value < 0) || minutes === 0)
    return undefined;

  return (revenue - expenses) * 60 / minutes;
}
