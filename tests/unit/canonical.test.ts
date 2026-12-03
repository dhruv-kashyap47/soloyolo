import {
  canonicalProblems,
  distFileForPath,
  parseRedirects,
} from '../../scripts/lib/canonical.mjs';
import { describe, expect, it } from 'vitest';

const REDIRECTS = parseRedirects(`
# legacy paths
/home / 301
/404/ /404 301

/privacy-policy /privacy/ 301
`);

describe('_redirects parsing', () => {
  it('reads sources, targets and statuses and ignores comments and blanks', () => {
    expect([...REDIRECTS.keys()]).toEqual(['/home', '/404/', '/privacy-policy']);
    expect(REDIRECTS.get('/home')).toEqual({ to: '/', status: '301' });
    expect(REDIRECTS.get('/404/')).toEqual({ to: '/404', status: '301' });
  });
});

describe('canonical URL to built file', () => {
  it('maps the root and directory routes to their index.html', () => {
    expect(distFileForPath('/')).toBe('index.html');
    expect(distFileForPath('/about/')).toBe('about/index.html');
    expect(distFileForPath('/calculators/break-even-calculator/')).toBe(
      'calculators/break-even-calculator/index.html',
    );
  });

  it('maps file pages and extensionless routes', () => {
    expect(distFileForPath('/404')).toBe('404/index.html');
    expect(distFileForPath('/sitemap.xml')).toBe('sitemap.xml');
    expect(distFileForPath('/favicon-32.png')).toBe('favicon-32.png');
  });

  it('rejects paths that are not absolute or try to escape dist', () => {
    expect(distFileForPath('about/')).toBeNull();
    expect(distFileForPath('/../../etc/passwd/')).toBeNull();
  });
});

describe('canonical problems', () => {
  const site = 'https://soloyolotools.com';

  it('accepts a directory canonical that is not redirected', () => {
    expect(
      canonicalProblems({
        canonical: `${site}/calculators/break-even-calculator/`,
        site,
        redirects: REDIRECTS,
      }),
    ).toEqual([]);
  });

  it('rejects a canonical that is a redirect source', () => {
    expect(
      canonicalProblems({ canonical: `${site}/privacy-policy`, site, redirects: REDIRECTS }),
    ).toContain('canonical points at a 301 redirect: /privacy-policy -> /privacy/');
  });

  it('rejects a canonical on another origin', () => {
    expect(
      canonicalProblems({
        canonical: 'https://www.example.com/about/',
        site,
        redirects: REDIRECTS,
      }),
    ).toContain('canonical is outside the production origin: https://www.example.com/about/');
  });

  it('requires the trailing-slash form used by the build', () => {
    expect(canonicalProblems({ canonical: `${site}/about`, site, redirects: REDIRECTS })).toContain(
      'canonical does not use the trailing-slash form: https://soloyolotools.com/about',
    );
  });

  it('reports an unparseable canonical', () => {
    expect(canonicalProblems({ canonical: '/about/', site, redirects: REDIRECTS })).toContain(
      'canonical is not an absolute URL: /about/',
    );
  });
});
