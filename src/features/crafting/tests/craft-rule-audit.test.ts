import type { AuditAnnotation } from '../craft-rule-audit.ts';

import { auditedRules, auditManifest, buildCraftRuleAudit, craftRulePublication, officialApproval } from '../craft-rule-audit.ts';

import assert from 'node:assert/strict';
import test from 'node:test';
import original from '../data/craft-rules.json' with { type: 'json' };

const rule = { id: 'example', group: 'Example', status: 'legacy', text: 'Original claim', sources: ['https://example.org/old'] };
const sample: AuditAnnotation = {
  id: rule.id,
  status: 'approved',
  confidence: 10,
  patch: '1.0.1',
  checked: '2027-01-01',
  note: 'The entire claim is confirmed by the current game text.',
  evidence: [{ url: 'https://example.org/current', kind: 'game_data', detail: 'Exact current game text for the claim.' }],
};
const build = (entry: AuditAnnotation, patch = '1.0.1') => buildCraftRuleAudit([rule], { schemaVersion: 1, currentPatch: patch, rules: [entry] })[0]!;

test('publication includes all rule IDs, stable original ordinals and original source wording', () => {
  const publication = craftRulePublication();
  assert.ok(publication.numberOfRules >= 68);
  assert.equal(publication.numberOfRules, original.rules.length);
  assert.deepEqual(publication.rules.map(entry => entry.id), original.rules.map(entry => entry.id));
  assert.deepEqual(publication.rules.map(entry => entry.number), original.rules.map((_, index) => index + 1));

  for (const [index, entry] of auditedRules.entries()) {
    const source = original.rules[index]!;
    assert.equal(entry.originalText, source.text);
    assert.deepEqual(entry.originalSources, source.sources);
    assert.equal(entry.usableAsFact, entry.approved);
    assert.ok(Number.isInteger(entry.confidence));
    assert.ok(entry.confidence >= -10 && entry.confidence <= 10);
    assert.equal(entry.approved, officialApproval(auditManifest.rules.find(annotation => annotation.id === entry.id)!, publication.currentPatch));
    assert.equal(entry.approved, entry.status === 'approved');
    assert.equal(entry.approved, entry.confidence === 10);
  }
});

test('only current direct evidence can approve; outdated, unsupported or undocumented +10 is downgraded', () => {
  assert.equal(build(sample).approved, true);
  assert.equal(build(sample).usableAsFact, true);
  assert.equal(build(sample).confidence, 10);

  const unsafe = [
    { ...sample, patch: '1.0' },
    { ...sample, checked: null },
    { ...sample, confidence: 9 },
    { ...sample, evidence: [] },
    { ...sample, evidence: [{ url: 'https://example.org', detail: 'A guide', kind: 'guide' as const }] },
    { ...sample, evidence: [{ url: 'https://example.org', detail: 'A simulator', kind: 'simulator' as const }] },
    { ...sample, evidence: [{ url: 'https://example.org', detail: '  ', kind: 'game_data' as const }] },
    { ...sample, evidence: [{ url: 'src/game-list.json', detail: 'Local snapshot', kind: 'game_data' as const }] },
  ];

  for (const entry of unsafe) {
    const result = build(entry);
    assert.equal(result.status, 'needs_review');
    assert.equal(result.approved, false);
    assert.equal(result.usableAsFact, false);
    assert.ok(result.confidence < 10);
    assert.equal(result.approvalBlocked, true);
  }

  assert.equal(build(sample, '1.0.2').approved, false);
});

test('contradicted original wording and a correction stay separate, without green approval', () => {
  const result = build({ ...sample, status: 'contradicted', confidence: -10, correctedText: 'Corrected wording' });
  assert.equal(result.text, rule.text);
  assert.equal(result.originalText, rule.text);
  assert.equal(result.correctedText, 'Corrected wording');
  assert.equal(result.confidence, -10);
  assert.equal(result.usableAsFact, false);
});

test('missing, duplicated and unknown annotations are rejected', () => {
  assert.throws(() => buildCraftRuleAudit([rule], { schemaVersion: 1, currentPatch: '1.0.1', rules: [] }), /Missing audit/iu);
  assert.throws(() => buildCraftRuleAudit([rule], { schemaVersion: 1, currentPatch: '1.0.1', rules: [sample, sample] }), /Duplicate/iu);
  assert.throws(() => buildCraftRuleAudit([rule], { schemaVersion: 1, currentPatch: '1.0.1', rules: [{ ...sample, id: 'bad' }] }), /unknown/iu);
  assert.throws(() => build({ ...sample, confidence: 11 }), /Invalid status or confidence/iu);
});
