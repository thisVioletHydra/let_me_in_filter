// Server-side review candidates only. Never import this module from the browser entry.
export type RedditPeriod = 'day' | 'week';

export interface RedditCandidate {
  readonly sourceUrl: string
  readonly periods: RedditPeriod[]
  readonly score: number
  readonly commentCount: number
  readonly postedAt: string
  readonly status: 'unverified'
}

export interface RedditReviewQueue {
  readonly fetchedAt: string
  readonly expiresAt: string
  readonly candidates: RedditCandidate[]
}

type RecordValue = Record<string, unknown>;

const subreddit = 'PathOfExile2';
const periods: RedditPeriod[] = ['day', 'week'];
const hour = 60 * 60 * 1000;
const discussion = /\b(?:discussion|speculation|rumou?r|theor(?:y|ies)|analysis|feedback|prediction|datamin(?:e|ing)|testing|tested|experiment|mechanic|bug)\b/i;
const topic = /\b(?:patch|league|poe\s*2|path of exile|atlas|endgame|skill|build|boss|craft|drop|currency|loot|farm|mechanic|game|balance|nerf|buff|ggg|expedition|delirium|abyss|ritual|breach|vaal)\b/i;
const spam = /\b(?:giveaway|rmt|real money|buy divines|sell divines|casino|sponsored|advertisement|boosting service)\b/i;

function asRecord(value: unknown): RecordValue | undefined {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? value as RecordValue : undefined;
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function parseListing(listing: unknown, period: RedditPeriod, now: number): RedditCandidate[] {
  const root = asRecord(listing);
  const children = asRecord(root?.data)?.children;

  if (root?.kind !== 'Listing' || !Array.isArray(children)) {
    throw new Error('Invalid Reddit listing');
  }

  const candidates: RedditCandidate[] = [];

  for (const child of children) {
    const item = asRecord(child);
    const post = asRecord(item?.data);

    if (item?.kind !== 't3' || !post || post.subreddit !== subreddit) continue;

    if (typeof post.id !== 'string' || !/^[a-z0-9]+$/.test(post.id)) continue;

    if (typeof post.title !== 'string' || typeof post.author !== 'string' || post.author === '[deleted]') continue;

    if (post.over_18 !== false || post.stickied !== false || post.is_self !== true) continue;

    if (post.promoted || post.is_robot_indexable === false || post.spoiler) continue;

    if (post.removed_by_category || post.removed || post.banned_by) continue;

    if (typeof post.selftext !== 'string' || /^\s*\[(?:deleted|removed)\]\s*$/i.test(post.selftext)) continue;

    if (!isCount(post.score) || post.score < 25) continue;

    if (!isCount(post.num_comments) || post.num_comments < 10) continue;

    if (typeof post.created_utc !== 'number' || !Number.isFinite(post.created_utc)) continue;

    const created = post.created_utc * 1000;
    const age = now - created;

    if (age < 0 || age > (period === 'day' ? 24 : 168) * hour) continue;

    // Strict heuristics, not truth checking: require both a discussion signal and a game topic.
    const flair = typeof post.link_flair_text === 'string' ? post.link_flair_text : '';
    const signal = `${post.title} ${flair}`;

    if (!discussion.test(signal) || !topic.test(post.title)) continue;

    if (spam.test(signal) || /\b(?:meme|showcase|trade|question|item)\b/i.test(flair)) continue;

    // Produce a canonical link only, with no user text, names, body, comments or copied URLs.
    candidates.push({
      sourceUrl: `https://www.reddit.com/r/PathOfExile2/comments/${post.id}/`,
      periods: [period],
      score: post.score,
      commentCount: post.num_comments,
      postedAt: new Date(created).toISOString(),
      status: 'unverified',
    });
  }

  return candidates;
}

export function selectRedditCandidates(listings: Record<RedditPeriod, unknown>, now: number): RedditReviewQueue {
  if (!Number.isFinite(now) || now < 0) throw new Error('Invalid review timestamp');

  const byUrl = new Map<string, RedditCandidate>();

  for (const period of periods) {
    const ranked = parseListing(listings[period], period, now).sort((a, b) => b.score - a.score || b.commentCount - a.commentCount || a.sourceUrl.localeCompare(b.sourceUrl));

    for (const candidate of ranked.slice(0, 8)) {
      const previous = byUrl.get(candidate.sourceUrl);

      if (previous) {
        if (!previous.periods.includes(period)) previous.periods.push(period);
      } else {
        byUrl.set(candidate.sourceUrl, candidate);
      }
    }
  }

  return {
    fetchedAt: new Date(now).toISOString(),
    expiresAt: new Date(now + 24 * hour).toISOString(),
    candidates: [...byUrl.values()],
  };
}

export async function collectApprovedRedditCandidates(
  env: Readonly<Record<string, string | undefined>>,
  fetcher: typeof fetch = fetch,
  now = Date.now(),
): Promise<RedditReviewQueue | null> {
  // An OAuth token alone is NOT permission. Operator must separately confirm approval
  // for this exact external, read-only PoE2 review use case. No network otherwise.
  if (env.REDDIT_POE2_REVIEW_APPROVED !== 'yes') return null;

  const token = env.REDDIT_OAUTH_TOKEN;
  const userAgent = env.REDDIT_USER_AGENT;

  if (!token || /\s/.test(token)) return null;

  if (!userAgent || !/^[\w.-]+:[\w.-]+:v[\w.-]+ \(by \/u\/[\w-]+\)$/.test(userAgent)) return null;

  const listings: Record<RedditPeriod, unknown> = { day: null, week: null };

  for (const period of periods) {
    const url = new URL('https://oauth.reddit.com/r/PathOfExile2/top');

    url.searchParams.set('t', period);
    url.searchParams.set('limit', '25');
    url.searchParams.set('raw_json', '1');

    const response = await fetcher(url, {
      headers: { Authorization: `Bearer ${token}`, 'User-Agent': userAgent },
      redirect: 'error',
      signal: AbortSignal.timeout(15_000),
    });

    if (!response.ok) throw new Error(`Reddit returned HTTP ${response.status}; stopped without retry`);

    const remaining = response.headers.get('x-ratelimit-remaining');

    if (remaining !== null && Number(remaining) < 1) throw new Error('Reddit rate limit exhausted; stopped without retry');

    listings[period] = await response.json();
  }

  return selectRedditCandidates(listings, now);
}
