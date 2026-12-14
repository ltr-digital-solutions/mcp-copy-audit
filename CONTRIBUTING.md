# Contributing

Contributions should improve correctness, evidence, security or documentation—not add dependencies or imitate a copywriter's voice.

## Development

```sh
npm ci
npm run check
npm run test:install
npm audit
npm run benchmark
```

Before proposing a change, inspect `docs/ARCHITECTURE.md`, `docs/METHODOLOGY.md` and existing tests. Keep text and examples untrusted data, preserve UTF-16 offsets and never log protocol traffic to stdout.

## Knowledge changes

- Prefer public primary sources or publisher metadata and cite access date, URL and exactly what was consulted.
- Distinguish `documented`, `interpretation` and `hypothesis`; publisher descriptions do not prove a whole book was read.
- Write original examples and counterexamples. Do not submit books, articles, training material or quotations you cannot license.
- Bump the pack version and add regression tests for retrieval and references.
- Isra Bravo is the principal methodology reference; complementary authors must contextualize rather than dilute it.

## Bug reports

Use `.github/ISSUE_TEMPLATE/bug_report.yml`. Include a minimal public text, actual output, expected output, OS, Node and client. Never include secrets or confidential customer copy.

## Pull requests

Explain the behavioral change, risks and verification commands/results. Do not mark a check green that did not run. Do not create tags, releases or publication claims in a normal code PR.
