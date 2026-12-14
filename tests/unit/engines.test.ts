import { describe, expect, it } from "vitest";
import { analyze } from "../../src/engine/audit.js";
import { syllables, sentences } from "../../src/languages/es.js";
import { loadKnowledge } from "../../src/engine/knowledge.js";
import {
  loadEvaluation,
  scoreEvaluation,
  compareRubrics,
} from "../../src/engine/evaluation.js";
import { contextSchema } from "../../src/core/schemas.js";

const knowledge = await loadKnowledge();
const evaluation = await loadEvaluation();
describe("linguistic evidence", () => {
  it.each([
    ["casa", 2],
    ["país", 2],
    ["poeta", 3],
    ["hoy", 1],
    ["queso", 2],
    ["guitarra", 3],
    ["pingüino", 3],
    ["aire", 2],
    ["río", 2],
  ])("estimates %s syllables", (word, count) => {
    expect(syllables(word)).toBe(count);
  });
  it("keeps evidence aligned with CRLF, emoji and accents", () => {
    const text =
      "🧰 Aviso\r\n\r\nOfrecemos soluciones integrales. ¡¡¡Compra!!!";
    const result = analyze({ text });
    expect(result.findings.length).toBeGreaterThan(0);
    for (const f of result.findings) {
      expect(text.slice(f.position.start, f.position.end)).toBe(f.evidence);
      expect(f.position.line).toBe(3);
    }
  });
  it("does not split a decimal or the common Sr. abbreviation", () => {
    expect(
      sentences("El Sr. Pérez pagó 12,50 euros. Recibió la pieza."),
    ).toHaveLength(2);
  });
  it("does not call an isolated contrast artificial authorship", () => {
    const result = analyze({
      text: "No solo reparamos motores, sino también bombas.",
    });
    expect(
      result.findings.find((f) => f.ruleId === "balanced-contrast")?.basis,
    ).toBe("heuristic");
    expect(result.deterministicScore.value).toBeNull();
  });
  it("does not treat ordinary adjectives as excessive", () => {
    expect(
      analyze({
        text: "La mesa blanca tiene dos cajones. Cuesta 90 euros. Consulta disponibilidad.",
      }).findings,
    ).toEqual([]);
  });
  it("respects technical-term exceptions", () => {
    const result = analyze({
      text: "Rodamiento rodamiento rodamiento rodamiento.",
      context: { terminology: ["rodamiento"] },
    });
    expect(result.findings.some((f) => f.ruleId === "repetition")).toBe(false);
  });
  it("does not apply a readability formula to a CTA", () => {
    expect(
      analyze({ text: "Pide presupuesto" }).metrics.readability.raw,
    ).toBeNull();
  });
  it("does not reward a wordless document", () => {
    const result = analyze({ text: "--- !!!" });
    expect(result.deterministicScore.value).toBeNull();
    expect(result.metrics.lexicalDiversity).toBeNull();
  });
  it("reports truncation and deterministic totals", () => {
    const result = analyze({
      text: "Soluciones integrales. ".repeat(100),
      maxFindings: 2,
    });
    expect(result.findings).toHaveLength(2);
    expect(result.findingsTruncated).toBe(true);
    expect(result.totalFindings).toBeGreaterThan(2);
  });
});
describe("knowledge retrieval", () => {
  it("finds a documented primary author principle", () => {
    const result = knowledge.lookup({
      author: "Isra Bravo",
      query: "voz",
      limit: 3,
    });
    expect(result.principles[0]?.id).toBe("ib-voice");
    expect(result.sources.length).toBeGreaterThan(0);
  });
  it("supports accent-insensitive retrieval and conjunctive filters", () => {
    expect(
      knowledge
        .lookup({ query: "escasez", author: "Cialdini", channel: "offer" })
        .principles.some((p) => p.id === "ci-scarcity"),
    ).toBe(true);
    expect(
      knowledge.lookup({ id: "ib-voice", author: "Hopkins" }).principles,
    ).toEqual([]);
  });
  it("never returns irrelevant filler for no matches", () => {
    expect(knowledge.lookup({ query: "zxqv123456" }).principles).toEqual([]);
  });
  it("covers all requested complementary authors and predominates in Bravo principles", () => {
    for (const name of [
      "Halbert",
      "Schwartz",
      "Ogilvy",
      "Hopkins",
      "Caples",
      "Sugarman",
      "Kennedy",
      "Cialdini",
      "Bencivenga",
      "Carlton",
      "Bird",
      "Collier",
    ])
      expect(
        knowledge.lookup({ author: name }).principles.length,
      ).toBeGreaterThan(0);
    expect(
      knowledge.principles.filter((p) => p.author === "Isra Bravo").length,
    ).toBeGreaterThan(knowledge.principles.length / 2);
  });
});
describe("evaluation", () => {
  const text = "Revisamos tu equipo por 90 euros.";
  const rubric = {
    id: "test",
    version: "1.0.0",
    format: "general",
    criteria: [
      {
        id: "clarity",
        label: "Claridad",
        weight: 60,
        kind: "semantic",
        question: "¿Se entiende?",
        anchors: ["No", "Parcial", "Sí"],
        requiredContext: [],
      },
      {
        id: "proof",
        label: "Prueba",
        weight: 40,
        kind: "semantic",
        question: "¿Está probado?",
        anchors: ["No", "Parcial", "Sí"],
        requiredContext: [],
      },
    ],
  };
  const rated = {
    criterionId: "clarity",
    status: "rated",
    score: 80,
    rationale: "Se explica servicio y coste.",
    evidence: [{ quote: text, start: 0, end: text.length }],
  };
  it("normalizes over rated criteria but preserves incomplete coverage", () => {
    const r = scoreEvaluation({ text, rubric, ratings: [rated] });
    expect(r.editorial.value).toBe(80);
    expect(r.editorial.coverage).toBe(60);
    expect(r.editorial.complete).toBe(false);
  });
  it("does not grant points to missing or all-excluded criteria", () => {
    expect(
      scoreEvaluation({ text, rubric, ratings: [] }).editorial.value,
    ).toBeNull();
    const ratings = rubric.criteria.map((c) => ({
      criterionId: c.id,
      status: "not_applicable",
      rationale: "No corresponde.",
    }));
    expect(
      scoreEvaluation({ text, rubric, ratings }).editorial.value,
    ).toBeNull();
  });
  it("excludes not-applicable criteria from coverage denominator", () => {
    const r = scoreEvaluation({
      text,
      rubric,
      ratings: [
        rated,
        {
          criterionId: "proof",
          status: "not_applicable",
          rationale: "No corresponde.",
        },
      ],
    });
    expect(r.editorial.coverage).toBe(100);
    expect(r.editorial.value).toBe(80);
  });
  it("rejects unsupported judgments and forged quotes", () => {
    expect(() =>
      scoreEvaluation({ text, rubric, ratings: [{ ...rated, evidence: [] }] }),
    ).toThrow();
    expect(() =>
      scoreEvaluation({
        text,
        rubric,
        ratings: [
          { ...rated, evidence: [{ quote: "falso", start: 0, end: 5 }] },
        ],
      }),
    ).toThrow();
    expect(() =>
      scoreEvaluation({ text, rubric, ratings: [rated, rated] }),
    ).toThrow();
    expect(() =>
      scoreEvaluation({ text, rubric, ratings: [{ ...rated, score: 101 }] }),
    ).toThrow();
  });
  it("selects contextual rubrics and does not penalize a relationship newsletter for no offer", () => {
    const r = evaluation.rubric(
      contextSchema.parse({ format: "newsletter", objective: "relationship" }),
    );
    expect(
      r.criteria.some((c) => ["offer", "cta", "objections"].includes(c.id)),
    ).toBe(false);
    expect(r.criteria.reduce((s, c) => s + c.weight, 0)).toBeCloseTo(100);
  });
  it("provides every requested format with 100-point normalized weights", () => {
    for (const format of [
      "email",
      "landing",
      "sales_page",
      "ad",
      "social",
      "headline",
      "cta",
      "product",
      "newsletter",
      "sequence",
      "proposal",
      "corporate",
      "article",
      "script",
      "storytelling",
      "offer",
    ]) {
      const r = evaluation.rubric(contextSchema.parse({ format }));
      expect(r.criteria.length).toBeGreaterThan(0);
      expect(r.criteria.reduce((s, c) => s + c.weight, 0)).toBeCloseTo(100);
    }
  });
  it("detects rubric definition and version drift", () => {
    expect(
      compareRubrics({ before: rubric, after: { ...rubric, version: "2.0.0" } })
        .directlyComparable,
    ).toBe(false);
  });
});
