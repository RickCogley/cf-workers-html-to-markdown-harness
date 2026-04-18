/**
 * HTMLRewriter strategy — streaming, zero npm deps, built into workerd.
 *
 * This is a STARTER implementation. It demonstrates the approach and
 * measures CPU time + bundle size; it is not a production-grade
 * markdown emitter. Extend for your input shape.
 *
 * Approach: insert markdown punctuation as TEXT around each matched
 * element using `el.before(..., { html: false })` and `el.append(...)`,
 * then strip every other tag with a catch-all `*` selector. What's
 * left is a plain-text string that is (approximately) markdown.
 *
 * Trade-off: we can't do cross-element state cleanly because selectors
 * fire independently. So lists number as `- ` uniformly (no ordered
 * indexing), links lose their anchor text disambiguation under
 * whitespace collapse, and nested inline code drops its fences. Good
 * enough for agent-friendly summaries; not good enough to round-trip.
 */

import type { BenchResult } from '../bench';
import { FIXTURE_HTML, FIXTURE_BYTES } from '../fixtures/sample';

export async function convert(html: string): Promise<string> {
  const rewriter = new HTMLRewriter()
    // Strip chrome and document head entirely.
    .on('head, nav, aside, footer, script, style, figure, .byline', {
      element(el) {
        el.remove();
      },
    })
    .on('h1', {
      element(el) {
        el.before('\n\n# ', { html: false });
        el.after('\n\n', { html: false });
      },
    })
    .on('h2', {
      element(el) {
        el.before('\n\n## ', { html: false });
        el.after('\n\n', { html: false });
      },
    })
    .on('h3', {
      element(el) {
        el.before('\n\n### ', { html: false });
        el.after('\n\n', { html: false });
      },
    })
    .on('p', {
      element(el) {
        el.before('\n\n', { html: false });
        el.after('\n\n', { html: false });
      },
    })
    .on('li', {
      element(el) {
        el.before('\n- ', { html: false });
      },
    })
    .on('pre', {
      element(el) {
        el.before('\n\n```\n', { html: false });
        el.after('\n```\n\n', { html: false });
      },
    })
    .on('blockquote', {
      element(el) {
        el.before('\n> ', { html: false });
        el.after('\n\n', { html: false });
      },
    })
    .on('a', {
      element(el) {
        const href = (el.getAttribute('href') || '').replace(/\s+/g, '');
        el.before('[', { html: false });
        el.after(`](${href})`, { html: false });
      },
    })
    .on('img', {
      element(el) {
        const src = (el.getAttribute('src') || '').replace(/\s+/g, '');
        const alt = (el.getAttribute('alt') || '').replace(/[\[\]]/g, '');
        el.replace(`![${alt}](${src})`, { html: false });
      },
    })
    // Catch-all: drop remaining tags but keep their text content.
    .on('*', {
      element(el) {
        el.removeAndKeepContent();
      },
    });

  const res = new Response(html, { headers: { 'content-type': 'text/html' } });
  const raw = await rewriter.transform(res).text();

  // Post-process:
  //   - drop any leftover <!doctype …>
  //   - decode common HTML entities
  //   - collapse whitespace inside a line but preserve blank lines
  const decoded = raw
    .replace(/<!doctype[^>]*>/gi, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ');
  return (
    decoded
      .split('\n')
      .map((line) => line.replace(/[ \t]+/g, ' ').trim())
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim() + '\n'
  );
}

export async function runRewriter(runs: number): Promise<BenchResult> {
  const timingsMs: number[] = [];
  let last = '';
  for (let i = 0; i < runs; i++) {
    const t0 = performance.now();
    last = await convert(FIXTURE_HTML);
    const t1 = performance.now();
    timingsMs.push(t1 - t0);
  }
  const sorted = [...timingsMs].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const medianMs = sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
  return {
    strategy: 'htmlrewriter',
    runs,
    fixtureBytes: FIXTURE_BYTES,
    markdownBytes: new TextEncoder().encode(last).length,
    timingsMs,
    medianMs,
    minMs: Math.min(...timingsMs),
    maxMs: Math.max(...timingsMs),
    fitsFreeBudget: medianMs < 10,
  };
}
