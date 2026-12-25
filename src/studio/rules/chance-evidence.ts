import audit from '../../data/chance-1.0.json' with { type: 'json' };

export const evidence = {
  listed: ['Вероятно да', 'Оба гайда рекомендуют эту базу. Scout отмечает её как доступную.'],
  conflict: ['Спорно', 'POE2TOOLS рекомендует базу, но Scout не отмечает предмет как доступный.'],
  blocked: ['Отказ в игре', 'На белой базе игра отклонила Сферу удачи, хотя Scout и Crafting Guide допускают её.'],
  guide: ['По гайду', 'Crafting Guide рекомендует базу по данным Scout. Независимой проверки нет.'],
  scout: ['Только Scout', 'В Scout есть отметка о доступности. Проверки в игре нет.'],
  restricted: ['Особый дроп', 'Wiki указывает ограничение дропа. Получение сферой не подтверждено.'],
  changed: ['База не совпала', 'Scout указывает другую базу. Данных по этой паре нет.'],
  negative: ['Не подтверждено', 'В Scout нет положительной отметки. Это не доказывает запрет.'],
  unknown: ['Нет данных', 'Для этой версии предмета нет проверки в 1.0.'],
} as const;

export type ChanceStatus = keyof typeof evidence;

const statuses = new Map<string, ChanceStatus>();
const reports = new Map(Object.entries(audit.reports));

for (const status of Object.keys(audit.groups) as (keyof typeof audit.groups)[]) {
  for (const pair of audit.groups[status])
    statuses.set(pair, status);
}

export function chanceStatus(base: string, name: string): ChanceStatus {
  return statuses.get(name + ' ' + base) ?? 'unknown';
}

export function reportFor(base: string, name: string) {
  return reports.get(name + ' ' + base);
}
