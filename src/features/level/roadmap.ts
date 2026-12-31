import { deathLoss, need, omenLoss, totals } from './level-100.ts';

export type Point = { level: number, filled: number };
export type Sample = { before: Point, after: Point, minutes: number, maps: number, deaths: number };
export type Measured = { net: number, rate: number, mapRate: number | undefined };
export type BuildTier = 'casual' | 'sturdy' | 'hard';
export type Text = readonly [string, string];
const words = (ru: string, en: string): Text => [ru, en];

export function validPoint(point: Point): boolean {
  return Number.isInteger(point.level) && point.level >= 95 && point.level <= 100
    && Number.isFinite(point.filled) && point.filled >= 0 && point.filled < 100
    && (point.level !== 100 || point.filled === 0);
}

// Exact level totals; percentage readings from the player's XP bar may be rounded.
export function experience(point: Point): number {
  if (validPoint(point) === false)
    return NaN;

  return totals[point.level - 1]! + (point.level === 100 ? 0 : need(point.level) * point.filled / 100);
}

export function remaining(point: Point, target = 100): number {
  if (!Number.isInteger(target) || target < 95 || target > 100)
    return NaN;

  return Math.max(0, totals[target - 1]! - experience(point));
}

export function measured(sample: Sample): Measured | undefined {
  const validLevels = validPoint(sample.before) && validPoint(sample.after) && sample.after.level >= sample.before.level;
  const validTime = Number.isFinite(sample.minutes) && sample.minutes > 0;
  const validCount = (value: number) => Number.isInteger(value) && value >= 0;
  const validCounts = validCount(sample.maps) && validCount(sample.deaths);
  if (validLevels === false || validTime === false || validCounts === false)
    return undefined;

  const net = experience(sample.after) - experience(sample.before);
  const rate = net * 60 / sample.minutes;

  return { net, rate, mapRate: sample.maps > 0 ? net / sample.maps : undefined };
}

// This is a constant-current-net-rate scenario, not a prediction of later XP penalties.
export function hoursAtRate(point: Point, netPerHour: number, target = 100): number {
  const left = remaining(point, target);
  if (!Number.isFinite(left))
    return NaN;

  if (left === 0)
    return 0;

  return Number.isFinite(netPerHour) && netPerHour > 0 ? left / netPerHour : Infinity;
}

export function nextDeathCost(point: Point, protectedDeath: boolean): number {
  if (!validPoint(point) || point.level === 100)
    return 0;

  return Math.min(point.filled / 100, protectedDeath ? omenLoss : deathLoss) * need(point.level);
}

export function readyForMore(sample: Sample, result = measured(sample)): boolean {
  // A conservative practice gate, not an in-game threshold.
  return result !== undefined && result.rate > 0 && sample.maps >= 10 && sample.deaths === 0;
}

type Tier = {
  id: BuildTier,
  name: Text,
  subtitle: Text,
  map: Text,
  safety: Text,
  mechanics: Text,
  buy: Text,
  checkpoints: Text[],
  illustration: string,
  links: { label: Text, route: string }[],
};

export const tiers: Tier[] = [
  {
    id: 'casual',
    name: words('Казуал', 'Casual'),
    subtitle: words('Стабильность прежде скорости', 'Safety before speed'),
    map: words('Обычный T15 · зона 79; T15 Irradiated · зона 80, если комфортно. Временно T14, если даже T15 не держишь.', 'Regular T15 · area 79; T15 Irradiated · area 80 if comfortable. Fall back to T14 temporarily if T15 is unsafe.'),
    safety: words('Камни с 4 безопасными свойствами — стартовый ориентир, не обязательный рецепт. Не жертвуй воскрешениями ради таблички. Избегай модов, отключающих восстановление или защиту именно твоего билда.', 'Four safe modifiers are a starting point, not a mandatory recipe. Do not trade revives for a tablet. Exclude modifiers that disable your build’s recovery or defences.'),
    mechanics: words('Обычные плотные карты. Без обязательных Delirium, без дорогих ям и боссов. Untainted Paradise — отдельный бонус, если доступен безопасный остров.', 'Regular maps with good density. No mandatory Delirium, costly pits or bosses. Untainted Paradise is a separate bonus when a safe island is available.'),
    buy: words('10 безопасных Waystones T15, активный Omen of Amelioration и запас. Дешёвый XP-мод на одной доступной плитке — только после первой чистой серии.', 'Ten safe T15 Waystones, an active Omen of Amelioration and a spare. Try a cheap XP modifier on one available tablet only after the first clean batch.'),
    checkpoints: [
      words('10 карт без смертей — запиши свой темп.', 'Ten deathless maps — record your own rate.'),
      words('Уверенно закрываешь карту и не теряешь темп? Попробуй Irradiated.', 'Clearing safely without losing pace? Try Irradiated.'),
      words('99+: оставь только проверенные раскладки. Смена билда — после повышения.', '99+: keep only proven layouts. Change build after levelling up.'),
    ],
    illustration: 'item-icons/ref-waystone.webp',
    links: [{ label: words('Фильтр модов Waystones', 'Waystone modifier filter'), route: 'waystones/' }],
  },
  {
    id: 'sturdy',
    name: words('Крепыш', 'Sturdy'),
    subtitle: words('Плотные карты без перегруза', 'More density, controlled risk'),
    map: words('T15 Irradiated / безопасный T16 · зона 80; T16 Irradiated · 81. Проверяй фактический уровень области и число воскрешений.', 'T15 Irradiated / safe T16 · area 80; T16 Irradiated · 81. Read the actual area level and available revives.'),
    safety: words('Бери только проверенные свойства. Не повышай одновременно тир, сложность тумана и эффективность монстров: иначе непонятно, что сломало темп.', 'Use only proven modifiers. Never raise tier, fog difficulty and monster effectiveness at once, or you will not know which change hurt your clear.'),
    mechanics: words('Выбери одну механику: Breach ИЛИ Abyss на поверхности. Они добавляют монстров; сравни время волн с опытом. Низкий Delirium — отдельная проба после чистой серии.', 'Choose one mechanic: Breach OR surface Abyss. Both add enemies; compare wave time with XP. Low Delirium is a separate experiment after a clean batch.'),
    buy: words('10 сопоставимых камней, плитки с XP на доступные слоты, запас защитных оменов. Не переплачивай за тяжёлую механику до замера чистого опыта.', 'Ten comparable waystones, XP tablets for available slots and spare defensive Omens. Do not pay for heavier mechanics before measuring net XP.'),
    checkpoints: [
      words('10 стабильных T15/T16 с одной механикой, без смертей.', 'Ten stable T15/T16 maps with one mechanic, deathless.'),
      words('Сравни второй набор на той же ступени уровня. Оставь только прибавку чистого XP/час.', 'Compare a second batch at the same character level. Keep only an increase in net XP/hour.'),
      words('99+: если Abyssal Depths или волны медленнее обычной карты, не гоняйся за ними.', '99+: skip Abyssal Depths or waves if they are slower than a regular map.'),
    ],
    illustration: 'farm-guides/abyss.webp',
    links: [{ label: words('Как играть Abyss', 'How to play Abyss'), route: 'farm/abyss/' }, { label: words('Как играть Breach', 'How to play Breach'), route: 'farm/breach/' }],
  },
  {
    id: 'hard',
    name: words('Хардкор', 'Hardcore'),
    subtitle: words('Для билда, который уже тянет 200% Delirium', 'For builds already clearing 200% Delirium'),
    map: words('T16 Irradiated · зона 81; Cleansed с фактическим бонусом +1 · зона 82. Не покупай 82 вслепую: сверяй уровень и опасные моды.', 'T16 Irradiated · area 81; Cleansed with actual +1 bonus · area 82. Never buy area 82 blind: confirm level and dangerous modifiers.'),
    safety: words('Любые 200% Delirium — только после 10 чистых карт именно на такой раскладке. Яма с высокой Monster Effectiveness может требовать больше защиты, чем обычная карта.', 'Run 200% Delirium only after ten clean maps with that exact setup. A high-effectiveness pit may demand more defence than a regular map.'),
    mechanics: words('Trial of Madness позволяет поднять туман региона до 200%. Тестируй плотные города при наличии дополнительных слотов, XP-моды, Abyss / Breach — не всё сразу. Туман усложняет бой, а не гарантирует прямой множитель XP.', 'Trial of Madness can raise regional fog to 200%. Test dense cities when extra slots are unlocked, XP mods and Abyss/Breach — not all at once. Fog adds difficulty, not a guaranteed direct XP multiplier.'),
    buy: words('Начни с 10 карт высокого уровня области, плиток XP и запасных Omen of Amelioration; дорогие уникальные плитки не обязательны. Смотри на чистый XP/час, а не на прибыль или размер пачки.', 'Start with ten high-area-level maps, XP tablets and spare Omens of Amelioration. Premium unique tablets are optional. Target net XP/hour, not loot profit or pack size.'),
    checkpoints: [
      words('10 обычных T16 без смертей, затем отдельная серия с Delirium.', 'Ten regular deathless T16s, then a separate Delirium batch.'),
      words('При 200% сравни чистый XP/час с предыдущим набором. Если хуже, снизь туман.', 'At 200%, compare net XP/hour with the previous batch. Reduce fog if it is worse.'),
      words('99+: не экспериментируй на накопленной полоске. При первой смерти остановись, проверь карту и защиту.', '99+: do not experiment with an accumulated XP bar. At the first death, pause and review map mods and defences.'),
    ],
    illustration: 'farm-guides/delirium.webp',
    links: [{ label: words('Как усилить Delirium', 'How to scale Delirium'), route: 'farm/delirium/' }, { label: words('Как играть Abyss', 'How to play Abyss'), route: 'farm/abyss/' }],
  },
];

export const milestones = [
  { from: 95, to: 97, title: words('Настрой стабильный маршрут', 'Establish a safe route'), text: words('Сначала контрольные 10 карт. Проверь моды, восстановление, сопротивления и защиту. Выбери механики по собственному замеру, не по чужим Div/час.', 'Start with ten baseline maps. Check modifiers, recovery, resistances and defences. Choose mechanics from your own data, not someone else’s Div/hour.') },
  { from: 97, to: 99, title: words('Повторяй то, что даёт опыт', 'Repeat what gives XP'), text: words('Сравни два коротких набора карт; меняй только один фактор. На новом уровне пересчитай темп. Если чистый опыт не растёт, снизь сложность.', 'Compare two short batches and change one factor at a time. Re-measure each level. Lower difficulty when net XP does not improve.') },
  { from: 99, to: 100, title: words('Финиш без откатов', 'Finish without setbacks'), text: words('Не проверяй новый билд, дорогого босса или незнакомые моды. Прогресс важнее лута. При смерти сделай паузу, устранить причину — и только потом продолжай.', 'Do not test a new build, expensive boss or unfamiliar modifiers. Progress beats loot. If you die, pause and address the cause before continuing.') },
];

export const sources = [
  { label: 'PoE2DB · Experience', url: 'https://poe2db.tw/us/Experience', detail: words('Точное накопленное XP по уровням.', 'Exact cumulative XP by level.') },
  { label: 'GGG · 1.0.0', url: 'https://exiledata.com/notes/1.0.0', detail: words('Текст релизных заметок GGG в зеркале ExileData.', 'GGG release notes mirrored on ExileData.') },
  { label: 'GGG · 1.0.1', url: 'https://exiledata.com/notes/1.0.1', detail: words('Текст 1.0.1, 23.12.2026 (зеркало ExileData).', '1.0.1 notes, 23 Dec 2026 (ExileData mirror).') },
  { label: 'PoE2DB · Waystones', url: 'https://poe2db.tw/us/Waystones', detail: words('Число свойств камня снижает доступные воскрешения.', 'Waystone modifiers reduce available revives.') },
  { label: 'PoE2DB · Tablet', url: 'https://poe2db.tw/us/Tablet', detail: words('Актуальный мод опыта 12–18%.', 'Current XP modifier 12–18%.') },
  { label: 'PoE2DB · Omen', url: 'https://poe2db.tw/us/Omen', detail: words('Amelioration предотвращает 75% утраты опыта.', 'Amelioration prevents 75% of XP loss.') },
  { label: 'PoE2DB · Delirium', url: 'https://poe2db.tw/us/Delirium', detail: words('Trial of Madness: региональный туман до 200%.', 'Trial of Madness: regional fog up to 200%.') },
  { label: 'PoE2DB · Keywords', url: 'https://poe2db.tw/us/Keywords', detail: words('Monster Effectiveness: каждые +2% — +1% XP, +2% стойкости.', 'Each +2% Monster Effectiveness gives +1% XP and +2% toughness.') },
  { label: 'PoE2DB · Untainted Paradise', url: 'https://poe2db.tw/us/Untainted_Paradise', detail: words('200–400% increased Experience; монстры без предметов.', '200–400% increased Experience; monsters drop no items.') },
  { label: 'PoE2DB · Rune', url: 'https://poe2db.tw/us/Rune', detail: words('Saqawal’s Rune of Memory: 2% XP в шлеме.', 'Saqawal’s Rune of Memory: 2% XP in helmet.') },
  { label: 'Mobalytics · Endgame power levelling', url: 'https://mobalytics.gg/poe-2/guides/endgame-power-leveling-experience-gain', detail: words('Уровни областей, плотность, влияние Breach/Abyss. Старые числа модов не переносим.', 'Area levels, density, Breach/Abyss. Old modifier numbers are not carried over.') },
  { label: '9SKY · Level 100 (1.0, 22.12)', url: 'https://ninthskygames.com/en/poe2/guides/poe2-how-to-reach-level-100', detail: words('Потеря до 10% текущего уровня в endgame; ниже уровня не опускается.', 'Up to 10% current-level XP loss in endgame; cannot delevel.') },
  { label: 'Reddit · u/Armorchin, 30.12.2026', url: 'https://www.reddit.com/r/PathOfExile2/comments/1yxnfmk/i_just_hit_level_98_and_on_the_road_to_level_100/', detail: words('Самоотчёт 97→98: около 10 часов, ~30 млн XP/ч, без смертей. Без полного журнала, не прогноз для тебя.', 'Self-reported level 97→98 in roughly ten deathless hours, ~30m XP/h. No full log; not a prediction for you.') },
];
