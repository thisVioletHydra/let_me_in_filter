import type { Sieve } from '#features/craft-bases/sieves.ts';
import type { CraftNode, Term } from '#features/craft-bases/data/craft-trees.ts';

// Свойства, диапазоны и жидкости сверены с PoE2DB. Что считать ценным, взято из гайдов по 1.0.
type Mod = [en: string, ru: string];

const crit: Mod = ['(12–18)% increased Critical Damage Bonus', '(12–18)% увеличение бонуса к критическому урону'];
const attackDamage: Mod = ['(8–12)% increased Attack Damage', '(8–12)% увеличение урона от атак'];
const melee: Mod = ['(8–12)% increased Melee Damage', '(8–12)% увеличение урона в ближнем бою'];
const physical: Mod = ['(8–12)% increased Global Physical Damage', '(8–12)% увеличение глобального физического урона'];
const fire: Mod = ['(8–12)% increased Fire Damage', '(8–12)% увеличение урона от огня'];
const maces: Mod = ['(9–12)% increased Damage with Maces', '(9–12)% увеличение урона булавами'];
const rage: Mod = ['Gain 1 Rage on Melee Hit', 'Дарует 1 свирепости при нанесении удара в ближнем бою'];
const maxFire: Mod = ['+1% to Maximum Fire Resistance', '+1% к максимальному сопротивлению огню'];
const knockback: Mod = ['(8–12)% increased Knockback Distance', '(8–12)% увеличение дистанции отбрасывания'];
const warcrySpeed: Mod = ['(12–18)% increased Warcry Speed', '(12–18)% повышение скорости применения боевых кличей'];
const sandDisk: Mod = ['(4–6)% increased Sand Disk Travel Distance', '(4–6)% увеличение дальности перемещения песчаного диска'];

const projectile: Mod = ['(8–12)% increased Projectile Damage', '(8–12)% увеличение урона снарядов'];
const rares: Mod = ['(12–18)% increased Damage with Hits against Rare and Unique Enemies', '(12–18)% увеличение урона от ударов по редким и уникальным врагам'];
const bows: Mod = ['(9–12)% increased Damage with Bows', '(9–12)% увеличение урона луками'];
const quiver: Mod = ['(4–6)% increased bonuses gained from Equipped Quiver', '(4–6)% увеличение бонусов, полученных от надетого колчана'];
const attackSpeed: Mod = ['(2–4)% increased Attack Speed', '(2–4)% повышение скорости атаки'];
const moveSpeed: Mod = ['(1–2)% increased Movement Speed', '(1–2)% повышение скорости передвижения'];
const flaskCharges: Mod = ['(6–9)% increased Flask Charges gained', '(6–9)% увеличение количества получаемых зарядов флакона'];
const stunThreshold: Mod = ['(16–24)% increased Stun Threshold while Parrying', '(16–24)% увеличение порога оглушения при парировании'];
const accuracy: Mod = ['(6–9)% increased Accuracy Rating', '(6–9)% повышение глобальной меткости'];

const spell: Mod = ['(8–12)% increased Spell Damage', '(8–12)% увеличение урона от чар'];
const cold: Mod = ['(8–12)% increased Cold Damage', '(8–12)% увеличение урона от холода'];
const chaos: Mod = ['(8–12)% increased Chaos Damage', '(8–12)% увеличение урона хаосом'];
const shield: Mod = ['(12–18)% increased maximum Energy Shield', '(12–18)% увеличение максимума энергетического щита'];
const minion: Mod = ['Minions deal (8–12)% increased Damage', 'Приспешники имеют (8–12)% увеличение урона'];
const castSpeed: Mod = ['(2–4)% increased Cast Speed', '(2–4)% повышение скорости сотворения чар'];
const minionSpeed: Mod = ['Minions have (2–4)% increased Attack and Cast Speed', 'Приспешники имеют (2–4)% повышение скорости атаки и сотворения чар'];
const maxCold: Mod = ['+1% to Maximum Cold Resistance', '+1% к максимальному сопротивлению холоду'];
const triggered: Mod = ['Triggered Spells deal (12–16)% increased Spell Damage', 'Срабатывающие чары наносят увеличенный на (12–16)% урон от чар'];
const trap: Mod = ['(9–12)% increased Trap Damage', '(9–12)% увеличение урона от ловушек'];
const freezeThreshold: Mod = ['(20–30)% increased Freeze Threshold', '(20–30)% увеличение порога заморозки'];
const chill: Mod = ['(16–24)% increased Chill Duration on Enemies', '(16–24)% увеличение длительности охлаждения на врагах'];

const elemental: Mod = ['(8–12)% increased Elemental Damage', '(8–12)% увеличение урона от стихий'];
const manaOnKill: Mod = ['Recover (1–2)% of maximum Mana on Kill', 'Восстанавливает (1–2)% маны при убийстве'];

const good = (mod: Mod) => [...mod, 'good'];
const bad = (mod: Mod) => [...mod, 'bad'];
const plain = (mod: Mod) => [...mod, ''];
const swap = (mod: Mod) => [...mod, 'swap'];

type Card = Sieve['cards'][number];

function card(kind: Card['kind'], title: string, why: string, mods: string[][]): Card {
  return { kind, title, why, mods };
}

function sieve(goal: string, cards: Card[]): Sieve {
  return { goal, junk: '', badge: 'лишнее', cards };
}

export type Liquid = { name: string, mod: Mod };

type JewelGuide = {
  id: string
  base: string
  ru: string
  who: string
  magic: Sieve
  rare: Sieve
  find: Term[]
  liquids: Liquid[]
};

const terms = (mods: Mod[]): Term[] => mods.map(([EN, RU]) => ({ EN, RU }));

export const jewels: JewelGuide[] = [
  {
    id: 'ruby',
    base: 'Ruby',
    ru: 'Рубин',
    who: 'Красный. Ближний бой, огонь, физический урон.',
    magic: sieve('урон под билд + бонус крита', [
      card('keep', 'Берём', 'Префикс урона и крит. Это пара под Regal.', [good(attackDamage), good(crit)]),
      card('keep', 'Берём', 'Оба свойства часто стоят у топов на poe.ninja.', [good(elemental), good(crit)]),
      card('keep', 'Берём', 'Физика и свирепость для воина.', [good(physical), good(rage)]),
      card('sell', 'Одно хорошее: докрутить', 'Добавь Augmentation, если слот пустой. Иначе продай дёшево.', [good(maces), plain(warcrySpeed)]),
      card('trash', 'Мусорка', 'Ни урона, ни крита.', [bad(knockback), bad(sandDisk)]),
    ]),
    rare: sieve('2 префикса урона + 2 полезных суффикса', [
      card('keep', 'Топ', 'Всё работает на один билд.', [good(melee), good(physical), good(crit), good(rage)]),
      card('sell', 'Огонь и защита: прайс-чек', 'Максимум сопротивления сам по себе цены не даёт.', [good(fire), good(attackDamage), good(crit), good(maxFire)]),
      card('sell', 'Середняк', 'Два совпадения уже продаются.', [good(maces), good(crit), plain(warcrySpeed), swap(knockback)]),
      card('trash', 'Мусорка', 'Свойства под разные билды.', [bad(knockback), bad(sandDisk), bad(warcrySpeed), plain(fire)]),
    ]),
    find: terms([attackDamage, melee, physical, fire, crit]),
    liquids: [
      { name: 'Liquid Paranoia', mod: attackDamage },
      { name: 'Liquid Despair', mod: rage },
      { name: 'Concentrated Liquid Fear', mod: crit },
      { name: 'Concentrated Liquid Isolation', mod: maxFire },
    ],
  },
  {
    id: 'emerald',
    base: 'Emerald',
    ru: 'Изумруд',
    who: 'Зелёный. Луки, самострелы, копья, посохи, снаряды.',
    magic: sieve('скорость атаки или крит + урон', [
      card('keep', 'Берём', 'Самая нужная пара для атак.', [good(projectile), good(attackSpeed)]),
      card('keep', 'Берём', 'Урон по боссам и крит.', [good(rares), good(crit)]),
      card('keep', 'Берём', 'Оба свойства часто стоят у топов на poe.ninja.', [good(elemental), good(attackSpeed)]),
      card('sell', 'Один суффикс: не выбрасывать', 'Цена зависит от второго свойства. Сначала прайс-чек.', [plain(accuracy), good(attackSpeed)]),
      card('trash', 'Мусорка', 'Флаконы и парирование.', [bad(flaskCharges), bad(stunThreshold)]),
    ]),
    rare: sieve('скорость атаки + крит + 2 префикса урона', [
      card('keep', 'Топ', 'Оба главных суффикса.', [good(projectile), good(rares), good(attackSpeed), good(crit)]),
      card('keep', 'Лучник', 'Колчан и луки.', [good(bows), good(quiver), good(attackSpeed), good(moveSpeed)]),
      card('sell', 'Середняк', 'Есть скорость, остальное слабее.', [good(projectile), plain(accuracy), good(attackSpeed), swap(flaskCharges)]),
      card('trash', 'Мусорка', 'Нет ни скорости, ни крита, ни урона.', [bad(accuracy), bad(flaskCharges), bad(stunThreshold)]),
    ]),
    find: terms([projectile, rares, bows, attackSpeed, crit]),
    liquids: [
      { name: 'Liquid Paranoia', mod: attackSpeed },
      { name: 'Concentrated Liquid Fear', mod: crit },
      { name: 'Concentrated Liquid Suffering', mod: moveSpeed },
    ],
  },
  {
    id: 'sapphire',
    base: 'Sapphire',
    ru: 'Сапфир',
    who: 'Синий. Чары, холод, хаос, щит, приспешники.',
    magic: sieve('скорость чар или крит + урон чар', [
      card('keep', 'Берём', 'Главная пара кастера.', [good(spell), good(castSpeed)]),
      card('keep', 'Берём', 'Оба свойства часто стоят у топов на poe.ninja.', [good(shield), good(manaOnKill)]),
      card('keep', 'Приспешники', 'Урон и скорость миньонов.', [good(minion), good(minionSpeed)]),
      card('sell', 'Один суффикс: не выбрасывать', 'Цена зависит от второго свойства. Сначала прайс-чек.', [plain(trap), good(castSpeed)]),
      card('trash', 'Дёшево: около 1 Ex', 'Прайс-чек 24 декабря: сильный суффикс при слабом префиксе почти ничего не стоит.', [bad(maxCold), bad(triggered)]),
      card('trash', 'Мусорка', 'Заморозка и охлаждение.', [bad(freezeThreshold), bad(chill)]),
    ]),
    rare: sieve('урон чар + щит, скорость чар + крит', [
      card('keep', 'Топ', 'Полный кастер.', [good(spell), good(shield), good(castSpeed), good(crit)]),
      card('sell', 'Стихия или хаос: прайс-чек', 'Максимум сопротивления сам по себе цены не даёт.', [good(spell), good(cold), good(castSpeed), good(maxCold)]),
      card('sell', 'Середняк', 'Два совпадения уже продаются.', [good(chaos), good(castSpeed), plain(chill), swap(trap)]),
      card('trash', 'Мусорка', 'Свойства под разные билды.', [bad(freezeThreshold), bad(chill), bad(trap), plain(cold)]),
    ]),
    find: terms([spell, shield, minion, castSpeed, crit]),
    liquids: [
      { name: 'Liquid Envy', mod: spell },
      { name: 'Liquid Paranoia', mod: castSpeed },
      { name: 'Concentrated Liquid Fear', mod: crit },
      { name: 'Concentrated Liquid Isolation', mod: maxCold },
    ],
  },
  {
    id: 'diamond',
    base: 'Diamond',
    ru: 'Алмаз',
    who: 'Прозрачный. Берёт свойства всех трёх цветов, поэтому нужную пару поймать труднее.',
    magic: sieve('два свойства под один билд', [
      card('keep', 'Атака', 'Из изумруда и рубина.', [good(attackDamage), good(attackSpeed)]),
      card('keep', 'Чары', 'Из сапфира.', [good(spell), good(castSpeed)]),
      card('keep', 'Берём', 'Оба свойства часто стоят у топов на poe.ninja.', [good(shield), good(crit)]),
      card('sell', 'Редкая смесь', 'Оба суффикса сильные, оцени на трейде.', [good(crit), good(attackSpeed)]),
      card('trash', 'Мусорка', 'Половина для воина, половина для мага.', [bad(maces), bad(castSpeed)]),
    ]),
    rare: sieve('4 свойства, и все под один билд', [
      card('keep', 'Атака', 'Урон и оба суффикса.', [good(projectile), good(attackDamage), good(attackSpeed), good(crit)]),
      card('keep', 'Чары', 'Урон, щит, скорость, крит.', [good(spell), good(shield), good(castSpeed), good(crit)]),
      card('sell', 'Середняк', 'Два совпадения.', [good(spell), plain(maces), good(castSpeed), swap(knockback)]),
      card('trash', 'Мусорка', 'Каждое свойство про своё.', [bad(maces), bad(spell), bad(flaskCharges), bad(chill)]),
    ]),
    find: terms([attackDamage, spell, attackSpeed, castSpeed, crit]),
    liquids: [
      { name: 'Concentrated Liquid Isolation', mod: ['+1% to Maximum Chaos Resistance', '+1% к максимальному сопротивлению хаосу'] },
    ],
  },
];

export function jewelTree(jewel: JewelGuide): CraftNode {
  const stop = (id: string, result: string): CraftNode => ({
    id,
    use: [],
    title: 'Дальше не вкладывать',
    result,
    tone: 'trash',
    details: ['Новый самоцвет дешевле, чем спасать этот.'],
  });

  return {
    id: 'base',
    use: [],
    art: 'jewels/' + jewel.base + '.webp',
    title: jewel.ru + ' · ' + jewel.base,
    result: 'Белый неосквернённый самоцвет.',
    find: jewel.find,
    details: ['Осквернённый самоцвет крафтить нельзя.'],
    branches: [{ when: 'Шаг 1', node: {
      id: 'magic',
      use: ['Orb of Transmutation', 'Orb of Augmentation'],
      result: 'Синий самоцвет: 1 префикс и 1 суффикс.',
      details: ['Сначала сфера превращения, потом сфера усиления.', 'Удерживай Alt, чтобы увидеть, где префикс, а где суффикс.'],
      branches: [
        { when: 'Нет нужного', node: stop('magic-trash', 'Оба свойства мимо.') },
        { when: 'Есть пара', node: {
          id: 'regal',
          use: ['Regal Orb'],
          result: 'Станет редким, добавится третье свойство.',
          details: ['Если синяя пара сильная, сначала глянь её цену: иногда выгоднее продать синим.'],
          branches: [
            { when: 'Мимо', node: { id: 'sell', use: [], title: 'Продать как есть', result: 'Два хороших свойства уже товар.', tone: 'good', details: ['Сравни с лотами с такими же свойствами.'] } },
            { when: 'Попало', node: {
              id: 'exalt',
              use: ['Exalted Orb'],
              result: 'Четвёртое свойство. Больше на редком самоцвете не бывает: 2 префикса и 2 суффикса.',
              details: ['Числа внутри диапазона можно перебросить божественной сферой. Делай это только на дорогом самоцвете.'],
              branches: [{
                when: 'Всегда',
                node: {
                  id: 'done',
                  use: [],
                  title: 'Оценить и продать',
                  result: 'Три-четыре совпадения под один билд стоят дорого.',
                  tone: 'good',
                  details: ['Если одно свойство мусорное, его можно заменить жидкой эмоцией: смотри таблицу ниже.'],
                },
              }],
            } },
          ],
        } },
      ],
    } }],
  };
}
