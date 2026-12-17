export type Rule = {
  id: number,
  header: string,
  lines: string[],
  enabled: boolean,
};

export type FilterDocument = { preamble: string[], rules: Rule[] };

const ruleStart = /^\s*(?:Show|Hide)\b/u;
const disabledPrefix = '# studio-disabled ';
const actionPattern = /^(?:Set|Play|MinimapIcon\b|CustomAlertSound(?:Optional)?\b|Disable|Enable|Continue\b)/u;

export function parseFilter(source: string): FilterDocument {
  const draft: FilterDocument = { preamble: [], rules: [] };
  let rule: Rule | undefined;

  for (const line of source.replace(/^\uFEFF/u, '').split(/\r?\n/u)) {
    const disabled = line.startsWith(disabledPrefix);
    const decoded = disabled ? line.slice(disabledPrefix.length) : line;
    if (ruleStart.test(decoded)) {
      rule = { id: draft.rules.length + 1, header: decoded.trimStart(), lines: [], enabled: !disabled };
      draft.rules.push(rule);
    } else if (rule) {
      rule.lines.push(decoded);
    } else {
      draft.preamble.push(line);
    }
  }

  return draft;
}

export function writeFilter(draft: FilterDocument): string {
  const blocks = draft.rules.map((rule) => {
    const lines = [rule.header, ...rule.lines].join('\n').trimEnd().split('\n');

    return (rule.enabled ? lines : lines.map((line) => disabledPrefix + line)).join('\n');
  });

  return `${[draft.preamble.join('\n').trimEnd(), ...blocks].filter(Boolean).join('\n\n')}\n`;
}

export function command(rule: Rule, key: string): string {
  const line = rule.lines.find((line) => line.trimStart().split(/\s/u, 1)[0] === key);

  return line?.trimStart().slice(key.length).trim() ?? '';
}

export function setCommand(rule: Rule, key: string, value: string): void {
  const matches = (line: string): boolean => line.trimStart().split(/\s/u, 1)[0] === key;
  const index = rule.lines.findIndex(matches);
  if (value === '') {
    rule.lines = rule.lines.filter((line) => !matches(line));
  } else if (index === -1) {
    rule.lines.unshift(`${key} ${value}`);
  } else {
    rule.lines[index] = `${key} ${value}`;
  }
}

export function conditions(rule: Rule): string[] {
  return rule.lines.filter((line) => line.trim() !== '' && !line.trimStart().startsWith('#') && !actionPattern.test(line.trimStart()));
}

export function setConditions(rule: Rule, value: string): void {
  const previous = new Set(conditions(rule));
  const lines = value.split(/\r?\n/u).map((line) => line.trim()).filter(Boolean);
  rule.lines = [...lines, ...rule.lines.filter((line) => !previous.has(line))];
}

export function tags(rule: Rule, key: 'BaseType' | 'Class'): string[] {
  return Array.from(command(rule, key).matchAll(/"([^"]+)"/gu), (match) => match[1]);
}

export function marketGroup(rule: Rule): { tier: string, pool: string } | undefined {
  const match = /^Show # Market tier (\w+)(?: \| ([A-Za-z]+))?$/u.exec(rule.header);

  return match ? { tier: match[1], pool: match[2] ?? 'Currency' } : undefined;
}

export function rulePool(rule: Rule): string | undefined {
  const basic = /^(?:Show|Hide) # (?:Progression: )?Basic currency \| ([A-Za-z]+)$/u.exec(rule.header);
  const hidden = /^Hide # Progression: Market tier \w+(?: \| ([A-Za-z]+))?$/u.exec(rule.header);

  return basic?.[1] ?? (hidden ? hidden[1] ?? 'Currency' : marketGroup(rule)?.pool);
}

export function groupOf(rule: Rule): string {
  const market = marketGroup(rule);
  if (market)
    return market.pool === 'Currency' ? `Рынок · ${market.tier}` : `Рынок · ${market.tier} · ${market.pool}`;

  const content = rule.lines.join(' ');
  if (/^Hide\b/u.test(rule.header))
    return 'Скрытие';

  if (/GemLevel|Uncut .* Gem|Support Gems|Skill Gems/u.test(content))
    return 'Камни';

  if (/Waystone|Tablet|Relic|Pinnacle|Fate|Signet|Expedition Logbook|Djinn Barya|Inscribed Ultimatum/u.test(content))
    return 'Карты и ключи';

  if (/Stackable Currency|Omen|Augment|Rune|Essence|Catalyst|Orb|Bloodvial|BaseType == "Gold"|Class == "Coin"/u.test(content))
    return 'Currency & Crafting';

  return 'Экипировка';
}
