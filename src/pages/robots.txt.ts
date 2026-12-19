import type { APIRoute } from 'astro';

/**
 * Search engines, AI crawlers and answer engines may index every public page.
 *
 * Visibility intent: a crawler obeys the single most specific group that names
 * it, so the named groups are what actually reach Google and the answer engines.
 * Cloudflare's AI crawler controls can block GPTBot/ClaudeBot/PerplexityBot, and
 * an explicit `Allow` group per bot is the documented way to keep them fetching
 * the site whatever that setting says — which is why every bot is named instead
 * of relying on `*` alone.
 *
 * Safety intent: every group is rendered from the same `RULES` list, so a rule
 * added here applies to all crawlers at once. A named group can therefore never
 * silently override the wildcard group. Nothing is blocked today: the site has
 * no admin, private or duplicate paths that need a `Disallow`.
 */
const CRAWLERS = [
  'Googlebot',
  'Googlebot-Image',
  'Google-Extended',
  // AdSense/AdX crawlers. AdsBot-Google fetches pages and ads.txt; naming them
  // guarantees the crawler gets the same Allow rules as Googlebot.
  'AdsBot-Google',
  'Mediapartners-Google',
  'Bingbot',
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'ClaudeBot',
  'Claude-Web',
  'Claude-User',
  'Claude-SearchBot',
  'anthropic-ai',
  'PerplexityBot',
  'Perplexity-User',
  'Applebot',
  'Applebot-Extended',
  'Amazonbot',
  'Meta-ExternalAgent',
  'Meta-ExternalFetcher',
  'CCBot',
  'DuckDuckBot',
  'YandexBot',
  'Baiduspider',
  'Slurp',
  'facebookexternalhit',
  'LinkedInBot',
  'Twitterbot',
  'Pinterestbot',
] as const;

/**
 * Every group gets these rules, so no crawler can be blocked by omission.
 * `/ads.txt` is allowed explicitly as well as `/`, matching Google's guidance
 * (support.google.com/adsense/answer/7679060): a longer Allow wins over any
 * future Disallow on an overlapping prefix.
 */
const RULES = ['Allow: /', 'Allow: /ads.txt'] as const;

export const GET: APIRoute = ({ site }) => {
  const base = site ?? new URL('https://soloyolotools.com');
  const sitemap = new URL('/sitemap.xml', base).href;

  const groups = ['*', ...CRAWLERS].flatMap((crawler) => [`User-agent: ${crawler}`, ...RULES, '']);

  const body = [
    '# Search engines, AI crawlers and answer engines may index the public site.',
    ...groups,
    `Sitemap: ${sitemap}`,
    '',
  ].join('\n');

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};
