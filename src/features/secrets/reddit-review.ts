import { collectApprovedRedditCandidates } from './reddit-candidates.ts';

import process from 'node:process';

try {
  const queue = await collectApprovedRedditCandidates(process.env);

  if (queue === null) {
    console.error('Reddit review disabled: explicit use-case approval and valid OAuth credentials are required.');
  } else {
    console.log(JSON.stringify(queue, null, 2));
  }
} catch {
  console.error('Reddit review unavailable; no candidates exported. Check authorization and rate limits.');
  process.exitCode = 1;
}
