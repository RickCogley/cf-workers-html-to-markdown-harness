# Adding a strategy to the harness

Each strategy is a single file under `src/handlers/` that exports two things:

1. `convert(html: string): Promise<string>` — runs the conversion once, returns markdown.
2. `run<Name>(runs: number): Promise<BenchResult>` — runs `convert()` N times, returns timings.

Register it in `src/index.ts` inside the `strategies` map.

## Example: adding turndown

```bash
npm install --ignore-scripts turndown @mixmark-io/domino
```

`@mixmark-io/domino` is a lightweight DOM implementation that turndown can use under workerd. Vanilla `jsdom` does **not** fit the 1 MB bundle budget on free plan.

Create `src/handlers/turndown.ts`:

```ts
import type { BenchResult } from '../bench';
import { FIXTURE_HTML, FIXTURE_BYTES } from '../fixtures/sample';
import TurndownService from 'turndown';
import domino from '@mixmark-io/domino';

// Shim DOMParser using domino so turndown can parse HTML under workerd.
(globalThis as any).DOMParser = class {
  parseFromString(html: string) {
    return domino.createDocument(html);
  }
};

const td = new TurndownService();

export async function convert(html: string): Promise<string> {
  return td.turndown(html);
}

export async function runTurndown(runs: number): Promise<BenchResult> {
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
    strategy: 'turndown',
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
```

Then register in `src/index.ts`:

```ts
import { runTurndown } from './handlers/turndown';

const strategies: Record<string, StrategyFn> = {
  htmlrewriter: runRewriter,
  turndown: runTurndown,
};
```

Measure:

```bash
npm run size                                                   # bundle size with turndown
curl 'http://127.0.0.1:8791/bench?strategy=turndown&runs=50'   # CPU timings
```

Common patterns:

- **Readability + turndown** — install `@mozilla/readability`, extract `article` first, pass to turndown. Requires the same DOMParser shim.
- **cheerio** — install `cheerio`, parse, write your own emitter that walks the DOM. No shim needed but bundle is heavier.
- **node-html-parser** — install `node-html-parser`, parse, walk. Smallest of the DOM-ful options.

Publish your numbers in an issue on the main repo if you'd like them cited in the article.
