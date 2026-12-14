import { beforeAll, afterAll, describe, expect, it } from "vitest";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { auditTools } from "../../src/tools/service.js";

const root = fileURLToPath(new URL("../../", import.meta.url));
const entry = fileURLToPath(new URL("../../dist/index.js", import.meta.url));
const client = new Client({ name: "copy-audit-e2e", version: "1.0.0" });
const transport = new StdioClientTransport({
  command: process.execPath,
  args: [entry],
  cwd: root,
  stderr: "pipe",
});
let stderr = "";
transport.stderr?.on("data", (data: Buffer) => {
  stderr += data.toString();
});
beforeAll(async () => {
  const build = spawnSync(
    process.execPath,
    ["node_modules/typescript/bin/tsc", "-p", "tsconfig.json"],
    { cwd: root, encoding: "utf8" },
  );
  expect(build.status, build.stdout + build.stderr).toBe(0);
  await client.connect(transport);
}, 30_000);
afterAll(async () => {
  await client.close();
});
describe("real MCP STDIO subprocess", () => {
  it("lists all tools with read-only annotations and schemas", async () => {
    const result = await client.listTools();
    expect(result.tools.map((t) => t.name).sort()).toEqual(
      [
        ...auditTools,
        "knowledge_lookup",
        "compare_versions",
        "evaluate_copy",
        "compare_rubrics",
      ].sort(),
    );
    for (const tool of result.tools) {
      expect(tool.annotations?.readOnlyHint).toBe(true);
      expect(tool.inputSchema.type).toBe("object");
    }
  });
  it.each(auditTools)("calls %s over JSON-RPC", async (name) => {
    const result = await client.callTool({
      name,
      arguments: {
        text: "Ofrecemos soluciones integrales. Solicita una revisión.",
      },
    });
    expect(result.isError).not.toBe(true);
    expect(result.structuredContent).toHaveProperty(
      "analysis.findings.0.ruleId",
      "corporate",
    );
  });
  it("retrieves original knowledge with source metadata", async () => {
    const result = await client.callTool({
      name: "knowledge_lookup",
      arguments: { id: "ib-voice" },
    });
    expect(result.structuredContent).toHaveProperty(
      "principles.0.id",
      "ib-voice",
    );
    expect(result.structuredContent).toHaveProperty("sources.0.id", "ib-style");
  });
  it("compares versions without silently endorsing semantic changes", async () => {
    const result = await client.callTool({
      name: "compare_versions",
      arguments: {
        versions: [
          { label: "a", text: "Cuesta 90 euros." },
          { label: "b", text: "Cuesta 80 euros." },
        ],
      },
    });
    expect(result.isError).not.toBe(true);
    expect(result.structuredContent).toHaveProperty(
      "recommendation.version",
      null,
    );
  });
  it("returns safe validation errors without echoing sensitive text", async () => {
    const result = await client.callTool({
      name: "audit_copy",
      arguments: { text: "SENSITIVE_TEXT", context: { language: "en" } },
    });
    expect(result.isError).toBe(true);
    expect(JSON.stringify(result)).not.toContain("SENSITIVE_TEXT");
  });
  it("evaluates explicit evidence and compares rubric versions", async () => {
    const text = "Revisamos el motor.";
    const rubric = {
      id: "test",
      version: "1.0.0",
      format: "general",
      criteria: [
        {
          id: "clarity",
          label: "Claridad",
          weight: 100,
          kind: "semantic",
          question: "¿Se entiende?",
          anchors: ["No", "Parcial", "Sí"],
          requiredContext: [],
        },
      ],
    };
    const result = await client.callTool({
      name: "evaluate_copy",
      arguments: {
        text,
        rubric,
        ratings: [
          {
            criterionId: "clarity",
            status: "rated",
            score: 70,
            rationale: "Se identifica el trabajo.",
            evidence: [{ quote: text, start: 0, end: text.length }],
          },
        ],
      },
    });
    expect(result.structuredContent).toHaveProperty("editorial.value", 70);
    const compared = await client.callTool({
      name: "compare_rubrics",
      arguments: { before: rubric, after: { ...rubric, version: "2.0.0" } },
    });
    expect(compared.structuredContent).toHaveProperty(
      "directlyComparable",
      false,
    );
  });
  it("serves compact resources and a workflow prompt without client sampling", async () => {
    const resources = await client.listResources();
    expect(resources.resources).toHaveLength(2);
    const resource = await client.readResource({
      uri: "copy-audit://methodology",
    });
    expect(resource.contents[0]).toHaveProperty("text");
    const prompts = await client.listPrompts();
    expect(prompts.prompts[0]?.name).toBe("copy-audit");
    const prompt = await client.getPrompt({ name: "copy-audit" });
    expect(prompt.messages).toHaveLength(1);
    expect(stderr).toBe("");
  });
});
