import { describe, expect, it } from 'vitest';

import {
  COMPARISONS,
  COMPARISON_INDEX,
  INVOICE_ROUNDUP,
  PRICING_ROUNDUP,
  ROUNDUP_LABELS,
  getComparison,
  isComparisonSlug,
} from '@/data/comparisons';

/**
 * Anti-cannibalization gate for /compare/.
 *
 * Named comparisons target different competitor entities, so each page must
 * carry its own metadata, its own fact table and its own FAQ. A template that
 * only swaps the competitor name would pass the generic metadata tests but
 * would still be near-duplicate content; these checks stop that.
 */
describe('comparison data', () => {
  it('has one entry per named competitor and index entry', () => {
    expect(COMPARISONS.length).toBe(9);
    expect(COMPARISON_INDEX.length).toBe(COMPARISONS.length);

    for (const item of COMPARISON_INDEX) {
      expect(getComparison(item.slug), `index slug ${item.slug} resolves`).toBeDefined();
    }
  });

  it('uses unique slugs, titles, descriptions and H1s', () => {
    for (const key of ['slug', 'h1', 'seoTitle', 'description'] as const) {
      const values = COMPARISONS.map((comparison) => comparison[key]);
      expect(new Set(values).size, `unique ${key}: ${values.join(' | ')}`).toBe(values.length);
    }
  });

  it('keeps every description within the 160-character SERP display limit', () => {
    for (const comparison of COMPARISONS) {
      expect(
        comparison.description.length,
        `${comparison.slug} description length: ${comparison.description}`,
      ).toBeLessThanOrEqual(160);
    }
    for (const roundup of [INVOICE_ROUNDUP, PRICING_ROUNDUP]) {
      expect(roundup.description.length, `${roundup.h1} description length`).toBeLessThanOrEqual(
        160,
      );
    }
  });

  it('never repeats a FAQ question between comparison pages', () => {
    const seen = new Map<string, string>();
    for (const comparison of COMPARISONS) {
      for (const faq of comparison.faqs) {
        const owner = seen.get(faq.question);
        expect(owner, `"${faq.question}" is unique (also on ${owner})`).toBeUndefined();
        seen.set(faq.question, comparison.slug);
      }
    }
  });

  it('gives every comparison a substantive, source-linked page', () => {
    for (const comparison of COMPARISONS) {
      expect(comparison.answer.length, `${comparison.slug} answer-first intro`).toBeGreaterThan(
        120,
      );
      expect(comparison.atAGlance.length, `${comparison.slug} fact rows`).toBeGreaterThanOrEqual(6);
      expect(
        comparison.differences.length,
        `${comparison.slug} unique sections`,
      ).toBeGreaterThanOrEqual(3);
      expect(comparison.faqs.length, `${comparison.slug} FAQs`).toBeGreaterThanOrEqual(4);
      expect(comparison.sources.length, `${comparison.slug} sources`).toBeGreaterThanOrEqual(2);
      expect(
        comparison.caveats.length,
        `${comparison.slug} transparency notes`,
      ).toBeGreaterThanOrEqual(1);
      expect(comparison.checkedOn, `${comparison.slug} check date`).toMatch(/^\d{4}-\d{2}-\d{2}$/);

      for (const source of comparison.sources) {
        expect(source.url, `${comparison.slug} source is https`).toMatch(/^https:\/\//);
      }
      expect(comparison.toolHref, `${comparison.slug} tool link is internal`).toMatch(/^\//);
      for (const slug of comparison.related) {
        expect(isComparisonSlug(slug), `${comparison.slug} related slug ${slug} resolves`).toBe(
          true,
        );
        expect(slug, `${comparison.slug} does not link to itself`).not.toBe(comparison.slug);
      }
    }
  });

  it('links every roundup from at least one named comparison', () => {
    const referenced = new Set(COMPARISONS.flatMap((comparison) => comparison.related));
    for (const slug of Object.keys(ROUNDUP_LABELS)) {
      expect(referenced.has(slug), `roundup ${slug} is linked from a named comparison`).toBe(true);
    }
  });

  it('keeps each comparison prose unique to its competitor', () => {
    const bodies = COMPARISONS.map((comparison) =>
      comparison.differences.map((difference) => difference.body).join(' '),
    );
    expect(new Set(bodies).size).toBe(bodies.length);

    for (const comparison of COMPARISONS) {
      const prose = comparison.differences.map((difference) => difference.body).join(' ');
      expect(prose, `${comparison.slug} names its competitor`).toContain(comparison.competitor);
    }
  });

  it('keeps the two roundups distinct from each other and from the named pages', () => {
    expect(INVOICE_ROUNDUP.picks.length).toBe(7);
    expect(PRICING_ROUNDUP.picks.length).toBeGreaterThanOrEqual(5);
    expect(new Set(INVOICE_ROUNDUP.faqs.map((faq) => faq.question)).size).toBe(
      INVOICE_ROUNDUP.faqs.length,
    );
    expect(new Set(PRICING_ROUNDUP.faqs.map((faq) => faq.question)).size).toBe(
      PRICING_ROUNDUP.faqs.length,
    );
    expect(INVOICE_ROUNDUP.h1).not.toBe(PRICING_ROUNDUP.h1);
  });
});
