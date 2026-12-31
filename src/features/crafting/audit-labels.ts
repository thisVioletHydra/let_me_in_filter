import type { AuditStatus, EvidenceKind } from './craft-rule-audit.ts';

import { english } from '#i18n/locale.ts';

export function label(ru: string, en: string): string {
  return english ? en : ru;
}

const labels: Record<AuditStatus, readonly [string, string]> = {
  approved: ['OK / APPROVED', 'OK / APPROVED'],
  supported: ['Поддержано', 'Supported'],
  needs_review: ['Нужна проверка', 'Needs review'],
  contradicted: ['Опровергнуто', 'Contradicted'],
  obsolete: ['Устарело', 'Obsolete'],
  internal: ['Модель эмулятора', 'Simulator rule'],
};
const sourceLabels: Record<EvidenceKind, readonly [string, string]> = {
  official_patch: ['Официальный патч', 'Official patch'],
  official_game_text: ['Официальный текст игры', 'Official game text'],
  game_data: ['Точные игровые данные', 'Exact game data'],
  in_game_test: ['Тест в игре', 'In-game test'],
  game_database: ['Игровая база', 'Game database'],
  wiki: ['Wiki', 'Wiki'],
  guide: ['Гайд', 'Guide'],
  community: ['Сообщество', 'Community'],
  simulator: ['Эмулятор', 'Simulator'],
  repository: ['Код и данные проекта', 'Project code and data'],
  other: ['Другое', 'Other'],
};

export function auditStatusLabel(status: AuditStatus): string {
  return label(...labels[status]);
}

export function evidenceKindLabel(kind: EvidenceKind): string {
  return label(...sourceLabels[kind]);
}

export function formatConfidence(value: number): string {
  return value > 0 ? '+' + value : String(value);
}
