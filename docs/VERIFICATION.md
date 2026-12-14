# Verification status / Estado de verificación

Last local review: 2026-12-11 on Windows, Node `v24.14.0`. Commands must be rerun after every source/knowledge change; this file records capability and limits, not fake green results.

## Verified locally

- `npm run typecheck` — strict source and test TypeScript.
- `npm run lint` and `npm run format:check` — ESLint/Prettier.
- `npm test` — 5 test files, 94 tests: linguistics, evidence offsets, knowledge, rubrics, integration, regression corpus, security and real MCP STDIO via the official client.
- `npm run build` — executable `dist/index.js`.
- `npm run test:install` — packed file inventory, clean production consumer, executable version, MCP tools, cached offline `npx`, isolated Git dependency `prepare` lifecycle.
- `npm audit` — zero vulnerabilities reported at the last successful run.
- `npm run benchmark` — reproducible local observations for 1k/10k/60k-character documents and retrieval. Latest observed run: startup indexing ~12.45 ms; p95 ~0.44/2.44/13.70 ms; retrieval p95 ~0.041 ms; RSS ~144 MB. These are observations, not an SLA.

## Declared but not executed here

- CI matrix: Windows/macOS/Linux × Node 22/24 is declared in `.github/workflows/ci.yml`; cloud results are pending until pushed/CI runs.
- Public GitHub `v1.0.0` tag, package resolution and release installation.
- Real Claude Code and Codex CLI/Desktop UI installation and marketplace browsing.
- Public plugin-directory review, listing or endorsement.
- Broader corpus calibration, conversion experiments and an independent legal/IP review.
- Windows client-specific `npx` spawning behavior in each installed client.

## Known limits

- Spanish `es-ES` only; no URL fetching, rendered layout, full spelling/grammar correction or semantic NLP.
- Readability and syllables approximate; AUTH style patterns cannot establish authorship.
- Evidence alignment verifies offsets, not judgment quality.
- Literal fact/phrase presence does not prove semantic preservation.
- Knowledge lexical retrieval may miss paraphrases and has bounded precision.
