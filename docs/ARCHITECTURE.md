# Architecture / Arquitectura

## Decisions (2026-12-10)

1. Pure TypeScript core, four layers: language-aware deterministic audit; validated JSON knowledge retrieval; versioned rubric/scoring; MCP STDIO adapter. Engines import no MCP types. No model inference, network, telemetry or text persistence.
2. Official split SDK v2.4.0 rather than legacy v1 or v2.5.0 (released two days before review). Zod validates all public input and all bundled knowledge. Node 22/24 LTS; no native dependencies.
3. Lexical retrieval with accent-insensitive tokens, field weighting and explicit conjunctive filters. Bounded top-k; no embeddings or external database. Pack data lives outside compiled code and resolves relative to import.meta.url, never cwd.
4. Observations, heuristic interpretations, editorial ratings and commercial hypotheses remain distinct. No missing-context bonus. Deterministic score is a limited mechanical index, never the overall copy score. Editorial score needs explicit evidence and coverage.
5. Spanish linguistic profile only for v1. Unsupported language requests fail rather than applying Spanish rules to English. Language profiles implement segmentation, syllable estimation and pattern lists independently of orchestration.
6. Ship source and compile using npm prepare for Git dependencies; packed tarballs contain compiled dist and JSON. Git installs require Git, npm and initial internet access. Runtime works offline once cached. Verify both paths, never claim an unpublished tag works.
7. Local libraries are owner-configured at startup, flat JSON principle packs with size/count caps, no executable rules, no client-controlled file paths. Rights confirmation is explicit. No automated scraping or copyrighted corpus redistribution.

## Boundaries and risks

Input: plain text or Markdown, not fetched URLs/HTML/DOCX. UTF-16 half-open offsets plus one-based line/column; subject evidence uses a separate field. Response caps report truncation. Text and examples are untrusted. Prompt-injection resistance includes server instructions, provenance labels and no execution capability, but cannot guarantee that a client LLM will obey boundaries. Keep client permissions limited.

Syllabification, passive voice, adjectives and nominalizations are approximate; no syntactic parser or statistical AI classifier. An audit can return zero findings without certifying quality. Long sentences, humor and stories are not intrinsically bad. Benchmarks measure heuristics, not sales outcomes.

## Acceptance / Aceptación

Build + strict typecheck; unit, linguistic, security, retrieval, rubric and protocol tests; a real SDK client over STDIO; tarball install outside repository; Git install lifecycle; CI matrix Linux/macOS/Windows Node 22/24; dependency audit; bounded adversarial inputs; bilingual docs and source ledger. Public GitHub release installation and real Claude/Codex sessions require publication and installed clients and are reported separately.

## Español

El núcleo no depende del protocolo. Los paquetes JSON se validan al arrancar y no ejecutan código. Las reglas específicas del idioma no se mezclan. Las puntuaciones editoriales requieren evidencia; una cobertura parcial no equivale a una valoración global. La ejecución local no implica que el modelo del cliente sea local. La distribución por GitHub se prueba por separado de la ejecución STDIO y de la instalación en los clientes.
