// Research annotations are independent from the simulator's mechanics/database.
// Only an explicit, current, direct evidence record can make a claim APPROVED.
import original from './data/craft-rules.json' with { type: 'json' };
import raw from './data/craft-rule-audit.json' with { type: 'json' };

export const auditStatuses = ['approved', 'supported', 'needs_review', 'contradicted', 'obsolete', 'internal'] as const;
export const evidenceKinds = ['official_patch', 'official_game_text', 'in_game_test', 'game_data', 'game_database', 'wiki', 'guide', 'community', 'simulator', 'repository', 'other'] as const;
export type AuditStatus = typeof auditStatuses[number];
export type EvidenceKind = typeof evidenceKinds[number];
export type AuditEvidence = { url: string, kind: EvidenceKind, detail: string, detailEn?: string };
export type AuditAnnotation = {
  id: string,
  status: AuditStatus,
  confidence: number,
  patch: string,
  checked: string | null,
  evidence: AuditEvidence[],
  note: string,
  noteEn?: string,
  correctedText?: string,
  correctedTextEn?: string,
};
type SourceRule = { id: string, group: string, status: string, text: string, sources: string[] };
type AuditManifest = { schemaVersion: number, currentPatch: string, rules: AuditAnnotation[] };

const directKinds = new Set<EvidenceKind>(['official_patch', 'official_game_text', 'in_game_test', 'game_data']);
const patchName = /^(?:\d+\.\d+(?:\.\d+)?|unknown)$/u;

function isoDate(value: string | null): boolean {
  if (value === null || /^\d{4}-\d{2}-\d{2}$/u.test(value) === false)
    return false;

  const date = new Date(value);

  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function isHttps(url: string): boolean {
  try {
    return new URL(url).protocol === 'https:';
  } catch {
    return false;
  }
}

export function officialApproval(entry: AuditAnnotation, currentPatch: string): boolean {
  return entry.status === 'approved'
    && entry.confidence === 10
    && entry.patch === currentPatch
    && currentPatch !== 'unknown'
    && isoDate(entry.checked)
    && entry.evidence.some(source => directKinds.has(source.kind) && isHttps(source.url) && source.detail.trim().length > 0);
}

function validate(entry: AuditAnnotation): void {
  const scoreIsValid = Number.isInteger(entry.confidence) && entry.confidence >= -10 && entry.confidence <= 10;
  if (!auditStatuses.includes(entry.status) || !scoreIsValid)
    throw new Error(`Invalid status or confidence for ${entry.id}`);

  if (!patchName.test(entry.patch) || (entry.checked !== null && !isoDate(entry.checked)))
    throw new Error(`Invalid patch or date for ${entry.id}`);

  if (typeof entry.note !== 'string' || entry.evidence.some(source => !evidenceKinds.includes(source.kind) || typeof source.url !== 'string' || typeof source.detail !== 'string'))
    throw new Error(`Invalid evidence for ${entry.id}`);
}

export function buildCraftRuleAudit(rules: SourceRule[], manifest: AuditManifest) {
  if (manifest.schemaVersion !== 1 || !patchName.test(manifest.currentPatch) || manifest.currentPatch === 'unknown')
    throw new Error('Invalid craft rule audit manifest');

  const sourceIds = new Set(rules.map(rule => rule.id));
  const byId = new Map<string, AuditAnnotation>();

  for (const entry of manifest.rules) {
    validate(entry);
    if (byId.has(entry.id) || !sourceIds.has(entry.id))
      throw new Error(`Duplicate or unknown audit rule: ${entry.id}`);

    byId.set(entry.id, entry);
  }

  return rules.map((rule, index) => {
    const annotation = byId.get(rule.id);
    if (annotation === undefined)
      throw new Error(`Missing audit annotation: ${rule.id}`);

    const approved = officialApproval(annotation, manifest.currentPatch);
    const blocked = annotation.status === 'approved' && !approved;
    const status: AuditStatus = blocked ? 'needs_review' : annotation.status;

    return {
      ...annotation,
      number: index + 1,
      id: rule.id,
      group: rule.group,
      originalText: rule.text,
      originalStatus: rule.status,
      originalSources: rule.sources,
      text: rule.text,
      status,
      confidence: approved ? 10 : Math.min(9, annotation.confidence),
      approved,
      usableAsFact: approved,
      approvalBlocked: blocked,
      declaredStatus: annotation.status,
      declaredConfidence: annotation.confidence,
    };
  });
}

export const auditManifest = raw as AuditManifest;
export const auditedRules = buildCraftRuleAudit(original.rules, auditManifest);
export type AuditedRule = typeof auditedRules[number];

// Human/AI readers consume this stable, unhashed static endpoint. Original claims
// and sources, corrections, and independent evidence are separate fields.
export function craftRulePublication() {
  return {
    schemaVersion: 1,
    scoreAppliesTo: 'originalText',
    deprecatedMechanics: 'deprecated-mechanics.json',
    currentPatch: auditManifest.currentPatch,
    sourcePatch: original.patch,
    sourceChecked: original.checked,
    numberOfRules: auditedRules.length,
    ruleSchema: {
      $schema: 'https://json-schema.org/draft/2020-12/schema',
      type: 'object',
      required: ['number', 'id', 'group', 'text', 'originalText', 'originalStatus', 'originalSources', 'status', 'confidence', 'patch', 'checked', 'evidence', 'note', 'approved', 'usableAsFact', 'approvalBlocked'],
      properties: {
        number: { type: 'integer', minimum: 1 },
        id: { type: 'string' },
        group: { type: 'string' },
        text: { type: 'string' },
        originalText: { type: 'string' },
        originalStatus: { type: 'string' },
        originalSources: { type: 'array', items: { type: 'string' } },
        status: { enum: auditStatuses },
        confidence: { type: 'integer', minimum: -10, maximum: 10 },
        patch: { type: 'string', pattern: patchName.source },
        checked: { type: ['string', 'null'], format: 'date' },
        evidence: {
          type: 'array',
          items: {
            type: 'object',
            required: ['url', 'kind', 'detail'],
            properties: { url: { type: 'string' }, kind: { enum: evidenceKinds }, detail: { type: 'string' } },
          },
        },
        note: { type: 'string' },
        correctedText: { type: 'string' },
        approved: { type: 'boolean' },
        usableAsFact: { type: 'boolean' },
        approvalBlocked: { type: 'boolean' },
        declaredStatus: { enum: auditStatuses },
        declaredConfidence: { type: 'integer', minimum: -10, maximum: 10 },
      },
    },
    guidance: {
      confidence: 'Integer from -10 (strong evidence against the claim) to +10 (direct, current confirmation). Not a probability. 0 means no defensible conclusion.',
      status: {
        approved: 'Direct current evidence supports the exact claim; score +10.',
        supported: 'Some evidence supports the claim, but approval standard is not met.',
        needs_review: 'Evidence is insufficient, disputed, missing, or cannot establish the current patch.',
        contradicted: 'Evidence contradicts the original claim; consult correctedText and evidence.',
        obsolete: 'The claim describes an older patch and should not be used as current advice.',
        internal: 'A limitation or behavior of this project or its simulator, not a verified fact about the game.',
      },
      approval: 'Use usableAsFact=true only for the original claim. approved and usableAsFact are equivalent. This requires status approved, confidence +10, current patch, checked date, and at least one direct HTTPS evidence record with a detail. Other statuses are not approval. Re-audit when the game patch changes.',
      fields: {
        number: '1-based position in original source order, independent of searches and filters.',
        id: 'Stable identifier. Use this to join records across versions.',
        originalText: 'Claim before audit; do not treat it as verified.',
        originalStatus: 'Legacy label, not a verification status.',
        originalSources: 'Legacy sources, not independent current evidence.',
        text: 'Original claim as recorded; the status and score always evaluate this claim.',
        correctedText: 'A proposed or evidence-supported correction, not an automatically approved new claim. Read the cited audit conclusion.',
        usableAsFact: 'True only when the original claim meets the direct current approval gate.',
        evidence: 'Audit evidence records: URL or local path, kind, and specific finding. Official patch, exact current game data or official item text, and a documented in-game test are direct evidence kinds when they establish the entire claim. A simulator alone is not direct evidence.',
        note: 'Audit conclusion or uncertainty.',
        approvalBlocked: 'An invalid or stale declared approval was withheld and downgraded to needs_review.',
        declaredStatus: 'Auditor-provided value before approval gating.',
        declaredConfidence: 'Auditor-provided score before approval gating.',
      },
      warning: 'Audit records are evidence annotations, not an authoritative game API. A link alone is not proof and a corrected statement still needs its own evidence.',
    },
    rules: auditedRules,
  };
}
