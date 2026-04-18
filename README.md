# cf-workers-html-to-markdown-harness

> **This is a measurement rig, not a library.** It exists to answer one question empirically: _which HTML→markdown strategy fits inside the [Cloudflare Workers free-plan budgets](https://developers.cloudflare.com/workers/platform/limits/) (10 ms CPU per request, 1 MB compressed Worker bundle)._ It backs the article [Cloudflare Workers HTML to Markdown: Free-Plan Edition](https://cogley.jp/articles/cloudflare-workers-html-to-markdown). Don't use it in production. Do clone it, extend it, and publish measurements.

## What it measures

For each registered strategy the harness reports:

- **CPU time** — median, min, max across N runs, via `performance.now()` inside the Worker
- **Bundle size** — uncompressed + gzipped, via `wrangler deploy --dry-run`
- **Output size** — bytes of markdown produced
- **Fits free budget** — `true` when median CPU < 10 ms

## Strategies

| Strategy       | Status   | Notes                                     |
| -------------- | -------- | ----------------------------------------- |
| `htmlrewriter` | measured | Streaming, zero deps, built into workerd. |

Other libraries referenced in the article (turndown + DOM shim, Readability + turndown, cheerio, node-html-parser) are **not registered here yet**. See [`ADD_A_STRATEGY.md`](./ADD_A_STRATEGY.md) for the pattern to add one.

## Scope

**In scope:**

- Fair, reproducible measurements of HTML→markdown strategies under Cloudflare Workers free-plan budgets
- Starter implementations that demonstrate each approach minimally
- A deterministic fixture so different runs are comparable

**Out of scope:**

- Being a production-grade markdown converter. The included `htmlrewriter` strategy is a _starter_ — ordered lists come out unnumbered, nested inline code loses its fences, link text loses nested emphasis. Extend it for your input shape.
- Feature requests for the starter emitters. PRs that add a new _measured strategy_ are welcome; PRs that make the starter emitter fancier are out of scope.

## Run

```bash
npm install --ignore-scripts    # skip native deps pulled by wrangler transitively
npm run size                    # bundle size via wrangler --dry-run
npm run dev                     # start local workerd on :8791

# In another terminal:
curl 'http://127.0.0.1:8791/bench?strategy=htmlrewriter&runs=50'
curl 'http://127.0.0.1:8791/output?strategy=htmlrewriter'
curl 'http://127.0.0.1:8791/fixture' > /tmp/fixture.html  # inspect the input
```

For edge-realistic numbers (local workerd is ~1.5–2× faster than the deployed edge):

```bash
npm run dev:remote              # runs on Cloudflare's actual edge infrastructure
```

## Endpoints

- `GET /` — index of available routes
- `GET /bench?strategy=<name>&runs=<n>` — run a strategy, return timings JSON
- `GET /output?strategy=<name>` — dump the markdown the strategy produces
- `GET /fixture` — return the raw HTML fixture
- `GET /size` — report fixture byte count

## Fixture

`src/fixtures/sample.ts` generates a deterministic ~34 KB article-shaped HTML doc with the common mix of headings, paragraphs, lists, links, code, blockquote, images, plus chrome (nav, aside, footer, script, style) that should be stripped. Swap it out for a real page if you want to bench your own input.

## Contributing

PRs welcome for:

- New measured strategies (one handler file under `src/handlers/` plus one line in `src/index.ts`). See [`ADD_A_STRATEGY.md`](./ADD_A_STRATEGY.md).
- Measurement bugs — if the reported CPU time or bundle size is wrong.

Please post your numbers in the PR so the backing article can cite them.

PRs that change the starter emitter's output quality will be closed as out of scope — fork it if you want a production converter.

## License

MIT. See `LICENSE`.
