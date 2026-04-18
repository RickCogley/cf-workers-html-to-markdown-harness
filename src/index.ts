/**
 * Harness entry point.
 *
 * GET /              → index of available routes
 * GET /bench         → run the HTMLRewriter strategy N times and return timings
 * GET /output        → return the markdown produced by the HTMLRewriter strategy
 * GET /fixture       → return the raw HTML fixture (for cross-checking)
 *
 * Launch with:
 *   pnpm install && pnpm dev         # workerd local
 *   pnpm dev:remote                  # workerd on Cloudflare edge
 *   curl http://127.0.0.1:8791/bench?runs=20
 *
 * To add a new strategy: create src/handlers/<name>.ts with an async
 * `run<Name>(runs: number): Promise<BenchResult>` export, then register
 * it in the `strategies` map below.
 */

import { runRewriter, convert as convertRewriter } from './handlers/rewriter';
import { FIXTURE_HTML, FIXTURE_BYTES } from './fixtures/sample';
import type { BenchResult } from './bench';

type StrategyFn = (runs: number) => Promise<BenchResult>;

const strategies: Record<string, StrategyFn> = {
  htmlrewriter: runRewriter,
  // Add more handlers here as they come online:
  // turndown: runTurndown,
  // readability: runReadability,
  // cheerio: runCheerio,
  // nodehtmlparser: runNodeHtmlParser,
};

const DEFAULT_RUNS = 10;

export default {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/' || url.pathname === '') {
      return Response.json({
        routes: {
          '/bench?strategy=<name>&runs=<n>':
            'Run the named strategy and return timings. Default strategy=htmlrewriter, runs=10.',
          '/output?strategy=<name>': 'Return the markdown the strategy produces.',
          '/fixture': 'Return the raw HTML fixture used by every strategy.',
          '/size': `Fixture size is ${FIXTURE_BYTES} bytes (${(FIXTURE_BYTES / 1024).toFixed(1)} KB).`,
        },
        registered_strategies: Object.keys(strategies),
      });
    }

    if (url.pathname === '/fixture') {
      return new Response(FIXTURE_HTML, {
        headers: { 'content-type': 'text/html; charset=utf-8' },
      });
    }

    if (url.pathname === '/size') {
      return Response.json({ fixtureBytes: FIXTURE_BYTES });
    }

    if (url.pathname === '/bench') {
      const name = url.searchParams.get('strategy') || 'htmlrewriter';
      const runs = Math.max(1, Math.min(100, Number(url.searchParams.get('runs') ?? DEFAULT_RUNS)));
      const fn = strategies[name];
      if (!fn) {
        return Response.json(
          { error: `Unknown strategy: ${name}`, available: Object.keys(strategies) },
          { status: 404 }
        );
      }
      const result = await fn(runs);
      return Response.json(result);
    }

    if (url.pathname === '/output') {
      const name = url.searchParams.get('strategy') || 'htmlrewriter';
      if (name === 'htmlrewriter') {
        const md = await convertRewriter(FIXTURE_HTML);
        return new Response(md, {
          headers: { 'content-type': 'text/markdown; charset=utf-8' },
        });
      }
      return Response.json({ error: `No /output adapter for strategy: ${name}` }, { status: 404 });
    }

    return new Response('Not found', { status: 404 });
  },
} satisfies ExportedHandler;
