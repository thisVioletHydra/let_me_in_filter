// 1.0.1: PoE2DB /Augment (Expedition runes), /Jewel_Socket and base implicits.
// Membership is intentionally explicit: socket-bound stat bonuses alone are not morphs.
export const morphGroup = 'Морф-крафт';
export const morphGuideOnly = "Справка: мастерская пока не моделирует этот эффект. Предмет и расходники не изменены.";
type Morph = { text: string, mode: 'exact' | 'approx' | 'guide' };
const rules = new Map<string, Morph>([
  ['Raven-Touched Shard', { text: "Шлем: позволяет нанести одно зачарование у Withered Willow. Если предмет и так можно зачаровать там, второй слот не появится.", mode: 'guide' }],
  ["Astrid's Creativity", { text: "Лимит ремесленных свойств: одно → два. Нужен подходящий аффикс; свободный префикс или суффикс не появляется.", mode: 'exact' }],
  ["Serle's Triumph", { text: "Разрешает ещё один суффикс. Префикс не забирает; свойство нужно добавить отдельно.", mode: 'exact' }],
  ["Cadigan's Epiphany", { text: "Перчатки: уничтожает ВСЕ гнёзда усилителей и создаёт одно гнездо для самоцвета.", mode: 'guide' }],
  ["Katla's Gloom", { text: "Перчатки: добавляет Decay в пул. Обычные свойства остаются; нужный мод не гарантирован.", mode: 'guide' }],
  ["Vorana's Carnage", { text: "Шлем: добавляет Berserking в пул. Обычные свойства остаются; нужный мод не гарантирован.", mode: 'guide' }],
  ["Thrud's Might", { text: "Оружие: добавляет Destruction в пул. Обычные свойства остаются; нужный мод не гарантирован.", mode: 'guide' }],
  ["Kolr's Hunt", { text: "Перчатки: добавляет Marksman в пул. Обычные свойства остаются; нужный мод не гарантирован.", mode: 'guide' }],
  ["Medved's Tending", { text: "Нагрудник: добавляет Soul в пул. Обычные свойства остаются; нужный мод не гарантирован.", mode: 'guide' }],
  ["Uhtred's Sidereus", { text: "Обувь: добавляет Chronomancy в пул. Обычные свойства остаются; нужный мод не гарантирован.", mode: 'guide' }],
  ["Betrayal of Aldur", { text: "Оружие: заменяет свойства огня, холода и молнии на эквиваленты хаоса. Симулятор подбирает ближайший известный тир.", mode: 'approx' }],
  ["Breath of Aldur", { text: "Оружие: заменяет свойства огня и молнии на эквиваленты холода. Симулятор подбирает ближайший известный тир.", mode: 'approx' }],
  ["Passion of Aldur", { text: "Оружие: заменяет свойства холода и молнии на эквиваленты огня. Симулятор подбирает ближайший известный тир.", mode: 'approx' }],
  ["Ire of Aldur", { text: "Оружие: заменяет свойства огня и холода на эквиваленты молнии. Симулятор подбирает ближайший известный тир.", mode: 'approx' }],
  ["Aldur's Legacy", { text: "Уничтожает подходящий уникальный калгууранский или эзомитский предмет и создаёт руну с его силой. Не для любого уника.", mode: 'guide' }],
]);
export const morphRule = (name: string): Morph | undefined => rules.get(name);
