const flags = new Set(['Continue', 'DisableDropSound', 'EnableDropSound', 'DisableDropSoundIfAlertSound', 'EnableDropSoundIfAlertSound']);
const colors = new Set(['Red', 'Green', 'Blue', 'Brown', 'White', 'Yellow', 'Cyan', 'Grey', 'Orange', 'Pink', 'Purple']);
const icons = new Set(['Circle', 'Diamond', 'Hexagon', 'Square', 'Star', 'Triangle', 'Cross', 'Moon', 'Raindrop', 'Kite', 'Pentagon', 'UpsideDownHouse']);

export function integer(token: string | undefined, min: number, max = 2_147_483_647): boolean {
  if (token === undefined || !/^-?\d+$/u.test(token))
    return false;

  const value = Number(token);

  return value >= min && value <= max;
}

export function actionError(name: string, args: string[]): string | undefined {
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
