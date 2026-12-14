import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { analyze } from "../../src/engine/audit.js";

type Fixture = {
  id: string;
  kind: string;
  text: string;
  context?: Record<string, unknown>;
  expected: string[];
  forbidden: string[];
};
const corpus = JSON.parse(
  readFileSync(new URL("../fixtures/corpus.json", import.meta.url), "utf8"),
) as Fixture[];
describe("original Spanish regression corpus", () => {
  it.each(corpus)("$id", (fixture) => {
    const result = analyze({
      text: fixture.text,
      context: { format: fixture.kind, ...fixture.context },
    });
    const rules = result.findings.map((f) => f.ruleId);
    for (const rule of fixture.expected)
      expect(rules, fixture.id).toContain(rule);
    for (const rule of fixture.forbidden)
      expect(rules, fixture.id).not.toContain(rule);
    for (const finding of result.findings)
      expect(
        fixture.text.slice(finding.position.start, finding.position.end),
      ).toBe(finding.evidence);
  });
});
