# mcp-copy-audit

![LTR Digital Solutions — mcp-copy-audit](assets/header.svg)

[Español](README.es.md)

Commercial copy needs more than a nicer sentence. It needs a clear task, an identifiable reader, believable claims and conditions that survive the rewrite.

Copy Audit is a local MCP STDIO server for that work. It measures Spanish copy, locates evidence, retrieves sourced principles and supplies format-specific rubrics. Your MCP client's model does the semantic evaluation and rewriting. The server never calls an AI provider.

**Release status:** implementation targeting `1.0.0`. The public `v1.0.0` tag is not published or verified by this work. Commands below are the intended release commands, not a claim that the tag already exists. See [verification status](docs/VERIFICATION.md).

## What runs locally

- Spanish sentence/paragraph measurements, approximate Flesch–Szigriszt readability, repetition and a bounded style/claim-review lexicon.
- Findings with exact evidence, UTF-16 offsets, confidence, severity, explanation and linked principles. Measurements and heuristics are labeled separately.
- A versioned knowledge pack with 35 original principle summaries, 18 public sources, original examples, counterexamples and contextual exceptions. Isra Bravo is the predominant methodological reference, not a voice to imitate. Twelve complementary authors are represented; source strength varies and is disclosed.
- Seventeen contextual rubric profiles with objective-sensitive weights, explicit insufficient/not-applicable states, evidence-checked editorial scoring and coverage.
- Version comparisons that flag changed numbers, missing required phrases and literal fact losses, without pretending to prove meaning preservation.

This is not a prompt wrapper: counting, evidence alignment, schema validation, retrieval, rubric selection, normalization and literal preservation checks run in code. It is also not a conversion predictor, grammar checker, AI-authorship detector or autonomous copy generator.

## Install

Requires **Node.js 22.14+** (22/24 LTS recommended), npm and Git on your PATH. Initial Git installation downloads dependencies and runs the package's TypeScript `prepare` build; no manual clone or build is needed. Review/trust the source before allowing lifecycle scripts. Do not weaken organization-wide script policies to install it.

After the release tag is published:

**Claude Code**

```sh
claude mcp add --scope user --transport stdio copy-audit -- npx -y github:ltr-digital-solutions/mcp-copy-audit#v1.0.0
```

**Codex CLI**

```sh
codex mcp add copy-audit -- npx -y github:ltr-digital-solutions/mcp-copy-audit#v1.0.0
```

The commands are single lines and work as shell syntax in PowerShell, Bash and zsh. Client spawning of npm executables still depends on the client/host. If a Windows host cannot spawn `npx`, use `cmd /d /c npx` after `--` instead, or install globally and configure the resolved executable. Windows client UI testing remains unverified here.

For stronger reproducibility replace `v1.0.0` with a reviewed full commit SHA. A tag is versioned but not intrinsically immutable. For an installed, directly executable server:

```sh
npm install --global github:ltr-digital-solutions/mcp-copy-audit#v1.0.0
mcp-copy-audit --version
```

The server itself works offline once dependencies are installed. `npx` is an installation/launch mechanism and may contact GitHub/npm unless its package and dependencies are cached. It is not a network operation performed by an audit tool. See [installation and offline operation](docs/INSTALLATION.md).

### Plugins and skill

The repository includes a Claude Code plugin/marketplace and a portable Agent Plugins `plugin.json` + `mcp.json` for supported Codex/desktop hosts. Both bundle [copy-audit](skills/copy-audit/SKILL.md). They launch the versioned GitHub package rather than assume plugin installation compiles TypeScript. They need the release tag and an initial dependency download.

Claude Code, after publication:

```text
/plugin marketplace add ltr-digital-solutions/mcp-copy-audit
/plugin install copy-audit@ltr-copy-audit
```

Codex CLI marketplace setup, after publication:

```sh
codex plugin marketplace add ltr-digital-solutions/mcp-copy-audit --ref v1.0.0
```

Then browse `/plugins`, install the entry and start a new session, as supported by your client version. The IDE extension does not support plugins according to the documentation reviewed. A local STDIO plugin is not usable in a remote/cloud-only host. No public plugin-directory listing or endorsement is implied. Full setup, standalone skill installation and compatibility caveats: [installation](docs/INSTALLATION.md).

## Tools

| Tool                   | Purpose                                                                          |
| ---------------------- | -------------------------------------------------------------------------------- |
| `audit_copy`           | General evidence-led audit, context gaps, knowledge, rubric and priorities       |
| `audit_headline`       | Headline/subject/opening measurements and interest/credibility review            |
| `audit_email`          | Body plus optional separate subject; newsletter and relationship goals supported |
| `audit_landing_page`   | Textual hierarchy, value proposition, claims, objections and CTA review          |
| `audit_offer`          | Supplied prices/conditions and evidence needed for value, risk and incentives    |
| `audit_cta`            | Action candidates, specificity and contextual commitment/friction review         |
| `detect_ai_patterns`   | Stylistic patterns only; never authorship probabilities                          |
| `analyze_storytelling` | Opening/cue inventory and narrative/commercial review                            |
| `humanize_copy`        | Fact-preserving editorial plan, not detector evasion                             |
| `compare_versions`     | Compare 2–5 versions under the same context and rubric                           |
| `rewrite_strategy`     | Preserve/remove/simplify/reorganize/develop plan; client performs rewrite        |
| `knowledge_lookup`     | Bounded lexical retrieval and conjunctive metadata filters                       |
| `evaluate_copy`        | Validate client ratings/evidence; normalize editorial score with coverage        |
| `compare_rubrics`      | Identify version, definition and weight drift before comparing scores            |

Resources: `copy-audit://methodology`, `copy-audit://knowledge`. Prompt: `copy-audit` (workflow only, no injected document).

## An audit you can reproduce

Call `audit_copy` with:

```json
{
  "text": "Ofrecemos soluciones integrales. Solicita una revisión.",
  "context": {
    "format": "email",
    "objective": "lead",
    "audience": "Responsables de talleres pequeños",
    "channel": "email",
    "awareness": "problem",
    "offer": "Revisión documental; condiciones por confirmar",
    "brandTone": "Directo, cercano, sin tacos",
    "constraints": ["No inventar resultados ni garantías"]
  }
}
```

The deterministic result contains **six words**, one corporate-language finding for `soluciones integrales` at `[10, 31)`, and a CTA candidate `Solicita`. The mechanical index is `null` because the sample is too short. The semantic score is also `null`, for a different reason: the client has not supplied an evaluation. The finding does **not** prove the business lacks a concrete offer; it identifies wording to examine.

Try a replacement only after the owner supplies what the review actually includes. Then compare original and revision, inspect changed facts and conditions, and evaluate both with the same rubric. [Runnable examples](examples/audit.mjs), [scoring](docs/EVALUATION.md), [methodology](docs/METHODOLOGY.md).

## Scores are not sales data

The mechanical index penalizes only defined length/punctuation measurements. It is separate from editorial scores. Editorial criteria require client judgments, literal evidence and necessary context; unassessed criteria receive no automatic credit. Normalization uses rated applicable weight and reports coverage. A partial 80/100 at 20% coverage is **not** an overall 80/100. Commercial hypotheses are separate again. See [evaluation](docs/EVALUATION.md).

## Privacy and limits

No API keys, paid services, telemetry, network calls, external databases or persistent copy storage in the server. It does not execute commands or open user-selected files through tools. Optional owner-configured local JSON libraries require explicit rights confirmation.

**Local server does not mean local model.** Claude/Codex or another client may send your text and tool output to its provider. Apply your organization's data policy first.

Inputs are plain text/Markdown, Spanish (`es-ES`), at most 60,000 UTF-16 code units per document. Findings default to 30 and cap at 100, with truncation reported. Other languages are rejected rather than analyzed with Spanish rules. Syllables and grammatical patterns are approximations; information density, semantic repetition, truth, tone and persuasion require review. No automatic factual certification, full spelling correction, rendered-page analysis, web scraping or email sending. [Security](SECURITY.md), [source/IP policy](docs/KNOWLEDGE.md).

## Development

```sh
npm ci
npm run check
npm run test:install
npm audit
npm run benchmark
node examples/audit.mjs
```

`npm run test:install` builds a package, installs production dependencies in an isolated path with spaces, exercises its MCP tools, checks cached offline `npx`, and tests an isolated Git dependency's `prepare` lifecycle. It does not publish, tag or modify your client configuration. CI declares Windows/macOS/Linux × Node 22/24; local observations and unexecuted matrix jobs are distinguished in [verification](docs/VERIFICATION.md).

[Architecture](docs/ARCHITECTURE.md) · [Knowledge](docs/KNOWLEDGE.md) · [Sources and research](docs/SOURCES.md) · [Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md)

MIT applies to code, original summaries and original examples only. Linked works, trademarks and user libraries retain their own rights. This is an independent LTR Digital Solutions project, not an official, sponsored or endorsed tool of any referenced author.
