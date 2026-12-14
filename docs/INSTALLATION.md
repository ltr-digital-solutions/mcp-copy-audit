# Installation

Current status: implementation targets version `1.0.0`; a public `v1.0.0` tag must be published before these public commands resolve. Do not substitute a version claim for an installation test.

## Requirements

- Node.js 22.14+ (22/24 LTS recommended), npm and Git.
- An MCP client that can launch a local STDIO command on the same machine.
- Initial network access for the first Git dependency resolution. Audit calls run offline once dependencies are installed or cached.

## Claude Code MCP server

After the tag exists:

```sh
claude mcp add --scope user --transport stdio copy-audit -- npx -y github:ltr-digital-solutions/mcp-copy-audit#v1.0.0
```

## Codex CLI MCP server

After the tag exists:

```sh
codex mcp add copy-audit -- npx -y github:ltr-digital-solutions/mcp-copy-audit#v1.0.0
```

For stronger reproducibility replace `v1.0.0` with the reviewed commit SHA. The Git lifecycle runs `prepare` and compiles TypeScript; package consumers do not compile manually. If a host denies npm scripts, installation cannot build this repository directly—review the source or use a trusted packed build rather than disabling policy.

Windows shells accept a single-line `-- npx -y ...` command. Some Windows clients cannot spawn `npx` directly. If the client reports spawn/ENOENT, configure `cmd /d /c npx` after `--`, or use a reviewed global install and point to the installed executable. Verify with your installed client.

## Plugins and skill

The repository contains:

- `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` for Claude Code plugin/marketplace support.
- `plugin.json`, `mcp.json` and `.agents/plugins/marketplace.json` for portable Agent Plugin/Codex-compatible hosts.
- `skills/copy-audit/SKILL.md` as a standalone skill and bundled plugin component.
- `.mcp.json` for compatible local MCP configuration.

Plugin manifests launch `npx -y github:ltr-digital-solutions/mcp-copy-audit#v1.0.0` so they can run the compiled package. They do not promise acceptance into a public directory. Cloud-only clients that cannot start local processes are out of scope.

Standalone skill use: copy `skills/copy-audit/SKILL.md` into a skill directory supported by your client after installing the MCP server.

## Local library (optional)

A trusted owner may add up to ten flat JSON packs:

```sh
mcp-copy-audit --library "C:\\path\\to\\private-packs" --confirm-library-rights
```

Each file must be a regular non-symlink JSON pack matching the public schema, <=512 KiB, with resolvable source and principle references. Use only material you can lawfully load and license. The server does not scrape remote documents or grant access to arbitrary paths.

## Verify

```sh
mcp-copy-audit --version
npm run test:install
```

The install test verifies tarball files, a production consumer, an executable, MCP tool calls, cached `npx`, and an isolated Git lifecycle. It does not modify client configuration, publish a release or prove GitHub/client UI availability.
