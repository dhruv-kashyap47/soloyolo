/**
 * Manual Sprint 0 verification: Frankfurter v2 from Node (same HTTP API the
 * Worker cron will use). Run with: pnpm exec tsx spikes/run-frankfurter.ts
 */

import { fetchQuote, REQUIRED_PAIRS } from './frankfurter';

const results = await Promise.allSettled(
  REQUIRED_PAIRS.map(async ([base, quote]) => ({
    pair: `${base}/${quote}`,
    ...(await fetchQuote(base, quote)),
  })),
);

for (const result of results) {
  if (result.status === 'fulfilled') {
    console.log(
      `${result.value.pair} base-per-quote=${result.value.rate} as-of=${result.value.asOfDate} providers=${result.value.providersJson ? 'yes' : 'no'}`,
    );
  } else {
    console.log(`FAILED: ${String(result.reason)}`);
  }
}
