/**
 * Representative ~50 KB HTML fixture.
 *
 * Mirrors the shape of a typical blog article Google would index:
 * full <html> skeleton, nav/aside chrome, <article> body with the
 * usual mix of h1/h2/h3, paragraphs, lists, code, blockquote, figures.
 * Generated deterministically so bench runs are comparable over time.
 */

const paragraph =
  "Cloudflare Workers run at the edge, but the free plan comes with a 10-millisecond CPU budget per request. That's plenty for serving JSON or rewriting a header, but HTML-to-markdown conversion is a fundamentally different shape of work: you're parsing a DOM, walking every node, and emitting a transformed string. The question is not whether it's possible but which approach stays under the budget.";

const codeBlock = `<pre><code class="language-typescript">
export default {
  async fetch(request: Request, env: Env): Promise&lt;Response&gt; {
    const start = performance.now();
    const html = await fetch(request.url).then((r) =&gt; r.text());
    const md = convert(html);
    const elapsed = performance.now() - start;
    return Response.json({ elapsed, size: md.length });
  },
};
</code></pre>`;

function section(n: number): string {
  return `
  <section id="section-${n}">
    <h2>Section ${n}: What the benchmark measures</h2>
    <p>${paragraph}</p>
    <p>${paragraph.replace('10-millisecond', '30-second')}</p>
    <h3>Sub-section ${n}.a</h3>
    <ul>
      <li>Input: one HTML document of representative size</li>
      <li>Library: one of turndown, readability+turndown, cheerio, node-html-parser, HTMLRewriter</li>
      <li>Iterations: ten per request, we keep the median</li>
      <li>Output: the length of the emitted markdown string</li>
    </ul>
    <h3>Sub-section ${n}.b</h3>
    <ol>
      <li>Fetch the fixture from memory (no subrequest cost).</li>
      <li>Convert.</li>
      <li>Record <code>performance.now()</code> deltas in an array.</li>
      <li>Return the median and the per-run distribution.</li>
    </ol>
    ${codeBlock}
    <blockquote>
      <p>"On the paid plan, Cloudflare handles this conversion for you through AI Gateway. On the free plan, you do it yourself." — the article this fixture is for.</p>
    </blockquote>
    <p>The measurement uses <a href="https://developers.cloudflare.com/workers/runtime-apis/performance/">Workers' <code>performance.now()</code></a>, which returns monotonic wall-clock time — the same clock the billing system observes for CPU time. There is no I/O in the measured window, so wall-clock time equals CPU time in practice.</p>
    <figure>
      <img src="https://example.invalid/figure-${n}.png" alt="Distribution of conversion times for section ${n}" />
      <figcaption>Figure ${n}: distribution across ten runs on a representative input.</figcaption>
    </figure>
  </section>`;
}

let body = '';
for (let i = 1; i <= 12; i++) {
  body += section(i);
}

export const FIXTURE_HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>HTML to Markdown on Cloudflare Workers — Benchmark Fixture</title>
  <meta name="description" content="A representative article-shaped HTML fixture for measuring HTML-to-markdown conversion strategies inside a Worker." />
  <link rel="canonical" href="https://example.invalid/fixture" />
  <meta property="og:title" content="HTML to Markdown on Cloudflare Workers" />
  <meta property="og:type" content="article" />
  <script>/* Analytics inline script that should be stripped. */</script>
  <style>/* Decorative styles that should be stripped. */</style>
</head>
<body>
  <header>
    <nav aria-label="Primary">
      <ul>
        <li><a href="/">Home</a></li>
        <li><a href="/articles">Articles</a></li>
        <li><a href="/about">About</a></li>
      </ul>
    </nav>
  </header>
  <main>
    <article>
      <header>
        <h1>HTML to Markdown on Cloudflare Workers</h1>
        <p class="byline">By Rick Cogley · April 2026 · 8 min read</p>
      </header>
      ${body}
      <footer>
        <p>Filed under <a href="/tags/cloudflare">Cloudflare</a>, <a href="/tags/workers">Workers</a>.</p>
      </footer>
    </article>
    <aside>
      <h2>Related</h2>
      <ul>
        <li><a href="/articles/markdown-for-agents-on-sveltekit-cloudflare-workers">Markdown for Agents on SvelteKit + Cloudflare Workers</a></li>
        <li><a href="/articles/cloudflare-pages-to-workers-migration">Cloudflare Pages vs Workers in 2026</a></li>
      </ul>
    </aside>
  </main>
  <footer>
    <p>&copy; 2026 Rick Cogley · <a href="/rss">RSS</a></p>
  </footer>
</body>
</html>`;

export const FIXTURE_BYTES = new TextEncoder().encode(FIXTURE_HTML).length;
