import { collectApprovedRedditCandidates, selectRedditCandidates } from '../reddit-candidates.ts';

import assert from 'node:assert/strict';
import test from 'node:test';

const now = Date.UTC(2027, 0, 1, 0, 0, 0);
const post = (id: string, changes: Record<string, unknown> = {}) => ({
  kind: 't3',
  data: {
    id,
    title: 'Theory: Atlas mechanic after the new patch',
    link_flair_text: 'Discussion',
    selftext: 'Synthetic fixture only.',
    author: 'fixtureUser',
    subreddit: 'PathOfExile2',
    score: 120,
    num_comments: 25,
    created_utc: now / 1000 - 3600,
    over_18: false,
    stickied: false,
    is_self: true,
    ...changes,
  },
});
const listing = (...children: ReturnType<typeof post>[]) => ({ kind: 'Listing', data: { children } });

test('selects recent relevant discussion only, dedupes and marks unverified', () => {
  const results = selectRedditCandidates({
    day: listing(
      post('abc'),
      post('abc'),
      post('nsfw', { over_18: true }),
      post('deleted', { selftext: '[deleted]' }),
      post('promoted', { promoted: true }),
      post('removed', { removed_by_category: 'moderator' }),
      post('spam', { title: 'Atlas discussion: buy divines' }),
      post('meme', { link_flair_text: 'Meme' }),
      post('old', { created_utc: now / 1000 - 2 * 86400 }),
      post('low', { score: 2 }),
      post('foreign', { subreddit: 'Other' }),
      post('invalid', { id: '../evil' }),
      post('irrelevant', { title: 'Discussion about lunch' }),
      post('hidden', { is_robot_indexable: false }),
    ),
    week: listing(post('abc'), post('def', { created_utc: now / 1000 - 2 * 86400, score: 450 })),
  }, now);

  assert.deepEqual(results.candidates.map(({ sourceUrl, periods }) => [sourceUrl, periods]), [
    ['https://www.reddit.com/r/PathOfExile2/comments/abc/', ['day', 'week']],
    ['https://www.reddit.com/r/PathOfExile2/comments/def/', ['week']],
  ]);
  assert.equal(results.candidates[0]?.score, 120);
  assert.equal(results.candidates[0]?.status, 'unverified');
  assert.equal(results.candidates[0]?.postedAt, '2026-12-31T23:00:00.000Z');
  assert.equal(results.expiresAt, '2027-01-02T00:00:00.000Z');
  assert.doesNotMatch(JSON.stringify(results), /fixtureUser|Synthetic fixture|Theory:/);
});

test('malformed listing fails closed and missing gate or credentials make no requests', async () => {
  assert.throws(() => selectRedditCandidates({ day: {}, week: listing() }, now));
  const forbidFetch: typeof fetch = async () => { throw new Error('Unexpected network'); };

  assert.equal(await collectApprovedRedditCandidates({}, forbidFetch, now), null);
  assert.equal(await collectApprovedRedditCandidates({ REDDIT_OAUTH_TOKEN: 'token', REDDIT_USER_AGENT: 'ci:example:v1 (by /u/fixture)' }, forbidFetch, now), null);
  assert.equal(await collectApprovedRedditCandidates({ REDDIT_POE2_REVIEW_APPROVED: 'yes' }, forbidFetch, now), null);
  assert.equal(await collectApprovedRedditCandidates({ REDDIT_POE2_REVIEW_APPROVED: 'yes', REDDIT_OAUTH_TOKEN: 'token', REDDIT_USER_AGENT: 'browser' }, forbidFetch, now), null);
});

const approvedFixtureEnv = {
  REDDIT_POE2_REVIEW_APPROVED: 'yes',
  REDDIT_OAUTH_TOKEN: 'fake-fixture-token',
  REDDIT_USER_AGENT: 'ci:example:v1 (by /u/fixture)',
};

test('authorized adapter uses exactly two OAuth listing requests; no redirects', async () => {
  const requests: string[] = [];
  const mockFetch: typeof fetch = async (input, init) => {
    requests.push(String(input));
    const headers = new Headers(init?.headers);

    assert.equal(headers.get('authorization'), 'Bearer fake-fixture-token');
    assert.equal(headers.get('user-agent'), approvedFixtureEnv.REDDIT_USER_AGENT);
    assert.equal(init?.redirect, 'error');

    return Response.json(listing(post('abc')));
  };

  const queue = await collectApprovedRedditCandidates(approvedFixtureEnv, mockFetch, now);

  assert.deepEqual(requests, [
    'https://oauth.reddit.com/r/PathOfExile2/top?t=day&limit=25&raw_json=1',
    'https://oauth.reddit.com/r/PathOfExile2/top?t=week&limit=25&raw_json=1',
  ]);
  assert.equal(queue?.candidates.length, 1);
});

test('rate limit, permission denial and upstream errors abort without retry', async () => {
  for (const response of [
    Response.json(listing(), { headers: { 'x-ratelimit-remaining': '0' } }),
    new Response(null, { status: 429 }),
    new Response(null, { status: 403 }),
    new Response(null, { status: 401 }),
    new Response(null, { status: 503 }),
  ]) {
    let calls = 0;
    const mockFetch: typeof fetch = async () => {
      calls += 1;

      return response;
    };

    await assert.rejects(collectApprovedRedditCandidates(approvedFixtureEnv, mockFetch, now));
    assert.equal(calls, 1);
  }
});
