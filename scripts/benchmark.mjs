import { performance } from "node:perf_hooks";
import {
  analyze,
  loadKnowledge,
  loadEvaluation,
  CopyAuditService,
} from "../dist/core/index.js";

const start = performance.now();
const knowledge = await loadKnowledge();
const service = new CopyAuditService(knowledge, await loadEvaluation());
const startupMs = performance.now() - start;
const percentile = (values, p) =>
  values[Math.min(values.length - 1, Math.floor(values.length * p))];
const samples = [];
for (const size of [1000, 10000, 60000]) {
  const text =
    "Ofrecemos soluciones integrales. Consulta el precio de 90 euros.\n\n"
      .repeat(1000)
      .slice(0, size);
  for (let i = 0; i < 5; i++) analyze({ text });
  const durations = [];
  for (let i = 0; i < 30; i++) {
    const t = performance.now();
    analyze({ text });
    durations.push(performance.now() - t);
  }
  durations.sort((a, b) => a - b);
  const output = service.audit("audit_copy", { text });
  samples.push({
    characters: size,
    iterations: 30,
    p50Ms: percentile(durations, 0.5),
    p95Ms: percentile(durations, 0.95),
    responseBytes: Buffer.byteLength(JSON.stringify(output)),
  });
}
const retrieval = [];
for (let i = 0; i < 100; i++) {
  const t = performance.now();
  knowledge.lookup({ query: "claridad voz público", limit: 5 });
  retrieval.push(performance.now() - t);
}
retrieval.sort((a, b) => a - b);
console.log(
  JSON.stringify(
    {
      node: process.version,
      platform: process.platform,
      arch: process.arch,
      startupMs,
      startupScope:
        "JSON load and index, excludes Node and module import startup",
      samples,
      retrievalP95Ms: percentile(retrieval, 0.95),
      rssBytes: process.memoryUsage().rss,
      caveat:
        "Local observations, not promises; no conversion or LLM performance measured.",
    },
    null,
    2,
  ),
);
