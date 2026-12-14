import { mkdtemp, writeFile, rm, mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { analyze } from "../../src/engine/audit.js";
import {
  loadKnowledge,
  KnowledgeEngine,
  readJson,
} from "../../src/engine/knowledge.js";
import { CopyAuditService } from "../../src/tools/service.js";
import { loadEvaluation } from "../../src/engine/evaluation.js";

const knowledge = await loadKnowledge();
const service = new CopyAuditService(knowledge, await loadEvaluation());
describe("bounded, untrusted inputs", () => {
  it.each(["", " ".repeat(100), "x".repeat(60_001)])(
    "rejects empty, blank or oversized documents",
    (text) => {
      expect(() => analyze({ text })).toThrow();
    },
  );
  it("rejects unknown input keys, languages and rules as code", () => {
    expect(() =>
      analyze({ text: "Hello", context: { language: "en" } }),
    ).toThrow();
    expect(() => analyze({ text: "Hola", path: "../../secrets" })).toThrow();
    expect(() => knowledge.lookup({ query: "(a+)+$", limit: 1000 })).toThrow();
    expect(knowledge.lookup({ query: "(a+)+$" }).principles).toEqual([]);
  });
  it("validates all structured knowledge and source references", () => {
    const valid = {
      version: "1.0.0",
      principles: knowledge.principles,
      sources: knowledge.sources,
    };
    expect(() => new KnowledgeEngine([valid, valid])).toThrow("Duplicate");
    expect(() => new KnowledgeEngine([{ ...valid, sources: [] }])).toThrow();
    expect(
      () => new KnowledgeEngine([{ ...valid, version: "not-semver" }]),
    ).toThrow();
    const p = knowledge.principles[0];
    expect(
      () =>
        new KnowledgeEngine([
          { ...valid, principles: [{ ...p, sourceIds: ["unresolved"] }] },
        ]),
    ).toThrow("Unresolved");
  });
  it("does not let tool inputs select local file paths", () => {
    expect(() =>
      service.audit("audit_copy", { text: "Hola", library: "../../private" }),
    ).toThrow();
  });
  it("rejects duplicate version labels and excessive version count", () => {
    expect(() =>
      service.compare({
        versions: [
          { label: "a", text: "Hola" },
          { label: "a", text: "Adiós" },
        ],
      }),
    ).toThrow();
    expect(() =>
      service.compare({
        versions: Array.from({ length: 6 }, (_, i) => ({
          label: String(i),
          text: "Hola",
        })),
      }),
    ).toThrow();
  });
  it("requires explicit local-library rights and rejects non-JSON/oversized packs", async () => {
    await expect(loadKnowledge("not-read", false)).rejects.toThrow("rights");
    const root = await mkdtemp(join(tmpdir(), "copy-audit-owned-"));
    try {
      await writeFile(join(root, "oversized.json"), "x".repeat(524_289));
      await expect(loadKnowledge(root, true)).rejects.toThrow("512 KiB");
      await rm(join(root, "oversized.json"));
      await writeFile(join(root, "broken.json"), "{");
      await expect(loadKnowledge(root, true)).rejects.toThrow();
      await rm(join(root, "broken.json"));
      await mkdir(join(root, "nested.json"));
      await expect(loadKnowledge(root, true)).rejects.toThrow("regular files");
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
  it("loads a rights-confirmed original local pack without overriding built-ins", async () => {
    const root = await mkdtemp(join(tmpdir(), "copy-audit-owned-"));
    try {
      const p = knowledge.principles[0];
      const source = knowledge.sources[0];
      const pack = {
        version: "1.0.0",
        sources: [{ ...source, id: "private-original-source" }],
        principles: [
          {
            ...p,
            id: "private-original-principle",
            sourceIds: ["private-original-source"],
          },
        ],
      };
      await writeFile(join(root, "original.json"), JSON.stringify(pack));
      const extended = await loadKnowledge(root, true);
      expect(
        extended.lookup({ id: "private-original-principle" }).principles,
      ).toHaveLength(1);
      expect(extended.principles.length).toBe(knowledge.principles.length + 1);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
  it("does not read directory contents as JSON", async () => {
    await expect(readJson(tmpdir())).rejects.toThrow();
  });
  it("handles worst-size punctuation and single-word inputs within a conservative budget", () => {
    const start = performance.now();
    for (const text of [
      "a".repeat(60_000),
      "!".repeat(60_000),
      " ".repeat(59_999) + "a",
      "no solo ".repeat(7_000),
    ]) {
      const result = analyze({ text, maxFindings: 2 });
      expect(result.findings.length).toBeLessThanOrEqual(2);
    }
    expect(performance.now() - start).toBeLessThan(10_000);
  }, 15_000);
});
