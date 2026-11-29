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

/** Every group gets these rules, so no crawler can be blocked by omission. */
const RULES = ['Allow: /'] as const;

export const GET: APIRoute = ({ site }) => {
  const base = site ?? new URL('https://soloyolotools.com');
  const sitemap = new URL('/sitemap.xml', base).href;

  const groups = ['*', ...CRAWLERS].flatMap((crawler) => [
    `User-agent: ${crawler}`,
    ...RULES,
    '',
  ]);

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
