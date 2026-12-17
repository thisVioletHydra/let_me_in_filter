import baseTypes from './poe2-base-types.json' with { type: 'json' };

type Severity = 'error' | 'warning';
export type Issue = { line: number, rule: number, severity: Severity, input: string, message: string };

const numeric = new Set([
  'AreaLevel',
  'BaseArmour',
  'BaseEnergyShield',
  'BaseEvasion',
  'BaseWard',
  'CorruptedMods',
  'DropLevel',
  'GemLevel',
  'Height',
  'ItemLevel',
  'Quality',
  'Sockets',
  'StackSize',
  'UnidentifiedItemTier',
  'WaystoneTier',
  'Width',
]);
const boolean = new Set([
  'AlwaysShow',
  'AnyEnchantment',
  'Corrupted',
  'FracturedItem',
  'HasImplicitMod',
  'HasVaalUniqueMod',
  'Identified',
  'IsVaalUnique',
  'Mirrored',
  'TwiceCorrupted',
  'Vestigial',
]);
const flags = new Set(['Continue', 'DisableDropSound', 'EnableDropSound', 'DisableDropSoundIfAlertSound', 'EnableDropSoundIfAlertSound']);
const colors = new Set(['Red', 'Green', 'Blue', 'Brown', 'White', 'Yellow', 'Cyan', 'Grey', 'Orange', 'Pink', 'Purple']);
const icons = new Set(['Circle', 'Diamond', 'Hexagon', 'Square', 'Star', 'Triangle', 'Cross', 'Moon', 'Raindrop', 'Kite', 'Pentagon', 'UpsideDownHouse']);
const rarities = new Set(['Normal', 'Magic', 'Rare', 'Unique']);
const classes = new Set([
  'Amulets',
  'Augment',
  'Belts',
  'Body Armours',
  'Boots',
  'Bows',
  'Bucklers',
  'Charms',
  'Coin',
  'Crest Shields',
  'Crossbows',
  'Daggers',
  'Expedition Logbook',
  'Fishing Rods',
  'Foci',
  'Gloves',
  'Helmets',
  'Incubators',
  'Instance Local Items',
  'Jewels',
  'Life Flasks',
  'Mana Flasks',
  'Map Fragments',
  'Omen',
  'One Hand Maces',
  'One Hand Swords',
  'Pinnacle Keys',
  'Quarterstaves',
  'Quest Items',
  'Quivers',
  'Rings',
  'Sceptres',
  'Skill Gems',
  'Spears',
  'Stackable Currency',
  'Staves',
  'Support Gems',
  'Tablet',
  'Talismans',
  'Targes',
  'Tower Shields',
  'Traps',
  'Two Hand Maces',
  'Two Hand Swords',
  'Vault Keys',
  'Wands',
  'Waystones',
  'Wombgifts',
]);
const legacyClasses = new Map([
  ['Body Armour', 'Body Armours'],
  ['Shields', 'Tower Shields, Crest Shields или Targes'],
  ['Maps', 'Waystones'],
  ['Waystone', 'Waystones'],
  ['Relics', 'перечисли базы через BaseType'],
]);
const removedBases = new Set([
  'Lesser Vision Rune',
  'Vision Rune',
  'Greater Vision Rune',
  'Perfect Vision Rune',
  'Omen of Chaotic Rarity',
  'Omen of Chaotic Quantity',
  'Omen of Chaotic Monsters',
  'Omen of Chaotic Effectiveness',
]);
const catalogue = new Set(baseTypes.map((base) => base.toLowerCase()));
const operators = new Set(['=', '==', '!', '!=', '>=', '<=', '>', '<']);
const tiers = Array.from({ length: 16 }, (_, index) => index + 1);
const compare = new Map<string, (left: number, right: number) => boolean>([
  ['=', (left, right) => left === right],
  ['==', (left, right) => left === right],
  ['!', (left, right) => left !== right],
  ['!=', (left, right) => left !== right],
  ['>=', (left, right) => left >= right],
  ['<=', (left, right) => left <= right],
  ['>', (left, right) => left > right],
  ['<', (left, right) => left < right],
]);

function tokenValue(token: string): string {
  return token.startsWith('"') ? token.slice(1, -1) : token;
}

function integer(token: string | undefined, min: number, max = 2_147_483_647): boolean {
  if (token === undefined || !/^-?\d+$/u.test(token))
    return false;
  const value = Number(token);

  return value >= min && value <= max;
}

function actionError(name: string, args: string[]): string | undefined {
  if (flags.has(name)) {
    const optionalBoolean = name !== 'Continue' && args.length === 1 && ['True', 'False'].includes(args[0]);

    return !args.length || optionalBoolean ? undefined : `Проверь параметры ${name}.`;
  }
  if (['SetTextColor', 'SetBorderColor', 'SetBackgroundColor'].includes(name)) {
    return (args.length === 3 || args.length === 4) && args.every((value) => integer(value, 0, 255))
      ? undefined
      : 'Укажи RGB и при необходимости Alpha. Каждый канал — целое от 0 до 255.';
  }
  if (name === 'SetFontSize') {
    return args.length === 1 && integer(args[0], 1, 45) ? undefined : 'Размер шрифта — целое от 1 до 45.';
  }
  if (name === 'MinimapIcon') {
    return (args.length === 1 && args[0] === '-1')
      || (args.length === 3 && integer(args[0], 0, 2) && colors.has(args[1]) && icons.has(args[2]))
      ? undefined
      : 'Укажи размер 0–2, игровой цвет и форму значка, либо -1 для отключения.';
  }
  if (name === 'PlayEffect') {
    return (args.length === 1 && args[0] === 'None')
      || (colors.has(args[0]) && (args.length === 1 || (args.length === 2 && args[1] === 'Temp')))
      ? undefined
      : 'Укажи игровой цвет и необязательное Temp, либо None.';
  }
  if (['PlayAlertSound', 'PlayAlertSoundPositional'].includes(name)) {
    return (args.length === 1 && args[0] === 'None')
      || (integer(args[0], 1, 16) && (args.length === 1 || (args.length === 2 && integer(args[1], 0, 300))))
      ? undefined
      : 'Звук: ID от 1 до 16 или None. Громкость от 0 до 300.';
  }
  if (['CustomAlertSound', 'CustomAlertSoundOptional'].includes(name)) {
    return args[0] && (args.length === 1 || (args.length === 2 && integer(args[1], 0, 300)))
      ? undefined
      : 'Укажи путь к звуку и необязательную громкость 0–300.';
  }

  return `Неизвестная команда «${name}» для проверяемого синтаксиса PoE 2.`;
}

export function checkFilter(source: string): Issue[] {
  const issues: Issue[] = [];
  let rule = 0;
  let active = false;
  let remaining = tiers;
  let hasBlock = false;
  const waystoneLines = new Map<number, { line: number, input: string }>();
  const otherClasses = new Set<number>();
  const lines = source.replace(/^\uFEFF/u, '').split(/\r?\n/u);

  for (const [index, raw] of lines.entries()) {
    const input = raw.trim();
    if (input.startsWith('# studio-disabled ') && /^# studio-disabled (?:Show|Hide)\b/u.test(input)) {
      rule += 1;
      active = false;
      continue;
    }
    if (input === '' || input.startsWith('#'))
      continue;

    const line = index + 1;
    function issue(message: string, severity: Severity = 'error'): void {
      issues.push({ line, rule, severity, input, message });
    }

    // A # inside a quoted item name or filename belongs to the value.
    const tokens: string[] = input.match(/"[^"]*"|#[^\r\n]*|[^\s"#]+|"/gu) ?? [];
    const comment = tokens.findIndex((token) => token.startsWith('#'));
    if (comment !== -1)
      tokens.length = comment;
    const [name, ...args] = tokens;
    if (name === undefined)
      continue;
    if (name === 'Show' || name === 'Hide') {
      rule += 1;
      hasBlock = true;
      active = true;
      remaining = tiers;
      if (args.length)
        issue(`После ${name} допустим только комментарий.`);
      continue;
    }
    if (tokens.includes('"')) {
      issue('Не закрыта двойная кавычка.');
      continue;
    }
    if (name === 'Import') {
      if (!args[0] || args.length > 2 || (args.length === 2 && args[1] !== 'Optional')) {
        issue('Import ожидает путь и необязательное Optional.');
      } else {
        issue('Содержимое подключённого файла не проверено.', 'warning');
      }
      active = false;
      continue;
    }
    if (!active) {
      issue('Команда вне блока Show или Hide.');
      continue;
    }

    const condition = numeric.has(name) || boolean.has(name)
      || ['MapTier', 'Class', 'BaseType', 'Rarity', 'HasExplicitMod', 'HasEnchantment'].includes(name);
    const attached = condition && /^([<>!=]=?)([^=!<>].*)$/u.exec(args[0] ?? '');
    if (attached !== false && attached !== null)
      args.splice(0, 1, attached[1], attached[2]);
    const firstArg = args[0];
    const operator = condition && firstArg !== undefined && operators.has(firstArg) ? args.shift() ?? '=' : '=';
    const values = args.map(tokenValue);
    if (name === 'MapTier') {
      issue('Для карт PoE 2 используй WaystoneTier, например WaystoneTier >= 15.');
    } else if (numeric.has(name)) {
      if (args.length !== 1 || !integer(args[0], 0)) {
        issue(`${name} ожидает одно целое число без кавычек и допустимый оператор сравнения.`);
      } else if (name === 'WaystoneTier' && remaining.length) {
        waystoneLines.set(rule, { line, input });
        const value = Number(args[0]);
        const matches = compare.get(operator);
        remaining = remaining.filter((tier) => matches?.(tier, value));
        if (!remaining.length)
          issue('Условия не совпадают ни с одним тиром Waystone в PoE 2 1.0 (1–16).', 'warning');
      }
    } else if (boolean.has(name)) {
      if (values.length !== 1 || (args[0] !== 'True' && args[0] !== 'False'))
        issue(`${name} ожидает True или False.`);
    } else if (name === 'Rarity') {
      if (!values.length || values.some((value) => !rarities.has(value)))
        issue('Допустимы Normal, Magic, Rare и Unique.');
    } else if (name === 'BaseType' || name === 'Class') {
      if (!values.length || values.some((value) => value === '' || /^[=!<>]/u.test(value))) {
        issue(`${name} ожидает хотя бы одно название. Названия из нескольких слов заключай в кавычки.`);
        continue;
      }
      if (name === 'Class' && operator === '==' && !values.includes('Waystones'))
        otherClasses.add(rule);
      for (const value of values) {
        if (name === 'Class' && operator === '==' && !classes.has(value)) {
          const replacement = legacyClasses.get(value);
          issue(replacement === undefined ? `У класса «${value}» нет точного совпадения в списке PoE 2 1.0.` : `Класс «${value}»: используй ${replacement}.`);
        } else if (name === 'BaseType' && removedBases.has(value)) {
          issue(`База «${value}» удалена в PoE 2 1.0.`);
        } else if (name === 'BaseType' && operator === '==' && !catalogue.has(value.toLowerCase())) {
          issue(`Точное имя «${value}» отсутствует в торговом каталоге PoE 2. Проверь написание.`, 'warning');
        }
      }
    } else if (name === 'HasExplicitMod' || name === 'HasEnchantment') {
      if (!values.some((value) => /[^\d=<>!]/u.test(value)))
        issue(`${name} ожидает хотя бы одно название модификатора.`);
    } else {
      const problem = actionError(name, args);
      if (problem !== undefined)
        issue(problem);
    }
  }

  for (const [block, location] of waystoneLines) {
    if (otherClasses.has(block)) {
      issues.push({
        ...location,
        rule: block,
        severity: 'warning',
        message: 'WaystoneTier используется вместе с точным классом, который исключает Waystones.',
      });
    }
  }
  if (!hasBlock)
    issues.push({ line: 1, rule: 0, severity: 'error', input: '', message: 'Нужно хотя бы одно активное правило Show или Hide.' });

  return issues.sort((first, second) => first.line - second.line);
}

export function validateFilter(source: string): string | undefined {
  const issue = checkFilter(source).find((entry) => entry.severity === 'error');

  return issue === undefined ? undefined : `Строка ${issue.line}: ${issue.message}`;
}
