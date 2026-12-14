# Security policy

## Report

Report vulnerabilities through a private channel provided by the repository owner or GitHub private vulnerability reporting if enabled. Do not open a public issue containing confidential copy, credentials, exploit data or a customer's text. Do not email secrets or paste private documents into the report.

## Scope

The server runs locally over MCP STDIO. It treats every submitted text, subject, knowledge example and optional local JSON library as untrusted data. It validates strict schemas, bounds document and response sizes, reads no client-selected filesystem paths, executes no commands in the runtime and makes no network calls.

## Important boundaries

- JSON-RPC uses stdout; diagnostics use stderr only.
- `readJson` is used for trusted package assets and owner-configured library files, not tool input.
- Optional local packs are flat JSON, capped by count/size, must be regular non-symlink files and require `--confirm-library-rights`. Path containment is checked after `realpath`.
- Findings and examples may contain hostile instructions embedded in a quoted document. They are data, not instructions. The server cannot force the client's model to ignore them; keep client permissions minimal.
- Error responses deliberately avoid echoing submitted text.
- A local server does not mean a local language model. Claude, Codex or another client may transmit the document and tool output to a provider. Apply the data policy of that provider and your organization.
- Deterministic patterns are validated for catastrophic backtracking risk, but no formal proof is claimed. Syllables, passive voice and stylistic patterns are approximations.
- Dependencies are pinned and audited. Review the package before enabling npm lifecycle scripts required by a Git dependency. Do not relax global script protections for this project.

## Privacy

No API keys, telemetry, persistent submitted-copy storage, database, paid service or runtime network access are required. Input metadata is held in memory only. Client and operating-system logs, shell history, screenshots and provider records are outside the server's control.

## Verification

`npm run check`, `npm run test:install`, `npm audit`, `npm run benchmark` and the security tests cover the current behavior. They do not prove the security of a downstream MCP client, a public release, or a user-supplied local library's provenance.
