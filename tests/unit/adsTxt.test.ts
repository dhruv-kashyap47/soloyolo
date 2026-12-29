import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { GET as robotsGet } from '../../src/pages/robots.txt';

const ROOT = process.cwd();

describe('ads.txt (AdSense crawler requirements)', () => {
  it('is a single plain-text google.com DIRECT line with no BOM or CRLF', async () => {
    const bytes = await readFile(join(ROOT, 'public/ads.txt'));
    const text = bytes.toString('utf8');

    // No UTF-8 BOM: Google may reject the first line as unparseable.
    expect(bytes[0]).not.toBe(0xef);
    expect(text).not.toContain('\r');
    expect(text.endsWith('\n')).toBe(true);
    expect(text.split('\n').filter(Boolean)).toHaveLength(1);
    expect(text).toMatch(/^google\.com, pub-\d{16}, DIRECT, f08c47fec0942fa0\n$/);
  });

  it('uses the same publisher id as the AdSense tag and verification meta on every page', async () => {
    const ads = await readFile(join(ROOT, 'public/ads.txt'), 'utf8');
    const layout = await readFile(join(ROOT, 'src/components/layout/BaseLayout.astro'), 'utf8');
    const publisher = /google\.com,\s*(pub-\d{16}),\s*DIRECT/i.exec(ads)?.[1];
    const client = /adsbygoogle\.js\?client=(ca-pub-\d{16})/.exec(layout)?.[1];
    const meta = /<meta\s+name="google-adsense-account"\s+content="(ca-pub-\d{16})"/i.exec(
      layout,
    )?.[1];

    expect(publisher).toMatch(/^pub-\d{16}$/);
    expect(client).toMatch(/^ca-pub-\d{16}$/);
    expect(meta).toMatch(/^ca-pub-\d{16}$/);
    expect(client?.replace(/^ca-/, '')).toBe(publisher);
    expect(meta).toBe(client);
  });
});

describe('robots.txt allows the AdSense crawlers and ads.txt', () => {
  it('emits an explicit Allow for /ads.txt in every crawler group', async () => {
    const response = await robotsGet({
      site: new URL('https://soloyolotools.com'),
    } as Parameters<typeof robotsGet>[0]);
    const body = await response.text();

    // No Disallow anywhere, and every named group carries the ads.txt Allow.
    expect(body).not.toMatch(/^\s*Disallow:/m);
    for (const crawler of ['*', 'Googlebot', 'AdsBot-Google', 'Mediapartners-Google']) {
      expect(body).toContain(`User-agent: ${crawler}\nAllow: /\nAllow: /ads.txt\n`);
    }
    // Google's ads.txt crawler must see the same permission a browser would.
    expect(body.match(/^Allow: \/ads\.txt$/gm)?.length).toBe(body.match(/^User-agent:/gm)?.length);
  });
});
