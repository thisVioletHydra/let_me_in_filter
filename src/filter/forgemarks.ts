import { command, parseFilter, setCommand, tags, writeFilter } from './studio.ts';

const fallbackHeader = 'Show # Conquerors of Wraeclast Forgemarks';
const palettes = {
  bright: { text: '255 239 179', border: '255 186 79', background: '100 19 16' },
  warm: { text: '249 218 151', border: '225 129 63', background: '75 20 18' },
  muted: { text: '228 197 150', border: '157 74 52', background: '44 20 19' },
};

const marketPalette = new Map([
  ['SS', palettes.bright],
  ['S', palettes.bright],
  ['A', palettes.warm],
  ['B', palettes.warm],
  ['C', palettes.warm],
  ['D', palettes.muted],
  ['E', palettes.muted],
  ['F', palettes.muted],
]);

export function styleForgemarks(source: string): string {
  const draft = parseFilter(source);
  const fallback = draft.rules.find((rule) => rule.header === fallbackHeader);
  if (fallback === undefined)
    return source;

  const forgemarks = new Set(tags(fallback, 'BaseType'));
  draft.rules = draft.rules.flatMap((rule) => {
    const tier = /^Show # Market tier (\w+)$/u.exec(rule.header)?.[1];
    const palette = tier === undefined ? undefined : marketPalette.get(tier);
    const bases = tags(rule, 'BaseType');
    const themed = bases.filter((base) => forgemarks.has(base));
    if (palette === undefined || themed.length === 0 || command(rule, 'BaseType').startsWith('== ') === false)
      return [rule];

    const styled = { ...rule, lines: [...rule.lines] };
    setCommand(styled, 'BaseType', `== ${themed.map((base) => `"${base}"`).join(' ')}`);
    setCommand(styled, 'SetTextColor', `${palette.text} 255`);
    setCommand(styled, 'SetBorderColor', `${palette.border} 255`);
    setCommand(styled, 'SetBackgroundColor', `${palette.background} 244`);

    const other = bases.filter((base) => !forgemarks.has(base));
    if (other.length === 0)
      return [styled];

    setCommand(rule, 'BaseType', `== ${other.map((base) => `"${base}"`).join(' ')}`);

    return [rule, styled];
  });

  return writeFilter(draft);
}
