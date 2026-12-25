import mods from '../../data/kulemak.json' with { type: 'json' };

export { mods };
export type Mod = typeof mods[number];
export const profiles = ['Зачистка', 'Чары', 'Атаки', 'Приспешники'];
export const liches = ['Аманаму', 'Каргал', 'Уламан'];
const links = [
  [40, 69],
  [19, 58],
  [19, 87],
  [45, 58],
  [73, 87],
  [11, 87],
  [14, 7],
  [49, 35],
  [77, 67],
  [77, 89],
  [56, 59],
  [85, 83],
  [21, 27],
  [75, 91],
  [36, 75],
  [36, 47],
  [19, 26],
  [45, 26],
  [73, 26],
  [11, 26],
  [33, 79],
  [33, 43],
  [33, 4],
  [33, 6],
  [33, 64],
];

export function affinity(a: Mod, b: Mod): boolean {
  return links.some(([x, y]) => (a.id === x && b.id === y) || (a.id === y && b.id === x));
}

export function model(profile: number, weights: number[]) {
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  const values = mods.map(({ utility }) => {
    const demand = utility.reduce((sum, value, item) => sum + weights[item] * value, 0) / total;
    const power = profile < 0 ? Math.max(...utility) : utility[profile];

    return (60 * power + 25 * demand) / 36;
  });
  const pair = mods.map(a => mods.map(b => affinity(a, b) ? 5 : 0));

  function score(items: Mod[]) {
    let base = 0;
    let bonus = 0;

    for (const [index, item] of items.entries()) {
      base += values[mods.indexOf(item)];

      for (const other of items.slice(0, index)) {
        if (affinity(item, other))
          bonus += 5;
      }
    }

    return Math.round((base + Math.min(15, bonus)) * 10) / 10;
  }

  function rank(required: Mod[], threshold = Infinity) {
    const pool = [...required, ...mods.filter(mod => !required.includes(mod))].map(mod => mods.indexOf(mod));
    const best: { items: Mod[], value: number }[] = [];
    const n = pool.length;
    let count = 0;
    let better = 0;

    for (let index = 0; index < (required.length ? 1 : n - 3); index++) {
      const a = pool[index];

      for (let j = index + 1; j < (required.length >= 2 ? 2 : n - 2); j++) {
        const b = pool[j];

        for (let k = j + 1; k < (required.length >= 3 ? 3 : n - 1); k++) {
          const c = pool[k];
          const base = values[a] + values[b] + values[c];
          const bonus = pair[a][b] + pair[a][c] + pair[b][c];

          for (let l = k + 1; l < (required.length === 4 ? 4 : n); l++) {
            count++;
            const d = pool[l];
            const value = base + values[d] + Math.min(15, bonus + pair[a][d] + pair[b][d] + pair[c][d]);
            if (Math.round(value * 10) > threshold * 10)
              better++;

            if (best.length === 5 && value <= best[4].value)
              continue;

            best.push({ items: [mods[a], mods[b], mods[c], mods[d]], value });
            best.sort((x, y) => y.value - x.value);
            best.length = Math.min(5, best.length);
          }
        }
      }
    }

    return { best, count, better };
  }

  return { rank, score };
}
