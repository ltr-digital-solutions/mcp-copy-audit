import { mkdtemp, cp, writeFile, readFile, rm, mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";

const repo = fileURLToPath(new URL("../", import.meta.url));
const npm = process.env.npm_execpath;
assert(npm, "Run through npm run test:install");
const root = await mkdtemp(join(tmpdir(), "copy-audit-install-owned-"));
const run = (command, args, cwd, env = {}) => {
  const result = spawnSync(command, args, {
    cwd,
    encoding: "utf8",
    timeout: 180_000,
    env: { ...process.env, ...env },
  });
  assert.equal(
    result.status,
    0,
    `${command} ${args.join(" ")}\n${result.stdout}\n${result.stderr}\n${result.error ?? ""}`,
  );
  return result.stdout.trim();
};
const npmRun = (args, cwd) => run(process.execPath, [npm, ...args], cwd);
async function smoke(entry, cwd) {
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [entry],
    cwd,
    stderr: "pipe",
  });
  const client = new Client({
    name: "installed-package-test",
    version: "1.0.0",
  });
  try {
    await client.connect(transport);
    const tools = await client.listTools();
    assert.equal(tools.tools.length, 14);
    const result = await client.callTool({
      name: "audit_copy",
      arguments: { text: "Ofrecemos soluciones integrales." },
    });
    assert.equal(result.isError, undefined);
    assert.equal(
      result.structuredContent.analysis.findings[0].ruleId,
      "corporate",
    );
    const knowledge = await client.callTool({
      name: "knowledge_lookup",
      arguments: { id: "ib-voice" },
    });
    assert.equal(knowledge.structuredContent.principles[0].id, "ib-voice");
  } finally {
    await client.close();
  }
}
try {
  const packed = JSON.parse(
    npmRun(["pack", "--json", "--pack-destination", root], repo),
  );
  const tarball = join(root, packed[0].filename);
  for (const file of [
    "dist/index.js",
    "knowledge/foundation.json",
    "knowledge/rubrics.json",
    "skills/copy-audit/SKILL.md",
    "plugin.json",
    "mcp.json",
    ".claude-plugin/plugin.json",
    ".mcp.json",
    "docs/METHODOLOGY.md",
    "README.es.md",
    "examples/audit.mjs",
    "assets/header.svg",
    "LICENSE",
  ])
    assert(
      packed[0].files.some((f) => f.path === file),
      `Missing packed file ${file}`,
    );
  assert(!packed[0].files.some((f) => /node_modules|tests\//u.test(f.path)));
  const consumer = join(root, "consumer with spaces");
  await mkdir(consumer);
  await writeFile(
    join(consumer, "package.json"),
    JSON.stringify({ name: "install-check", version: "1.0.0", private: true }),
  );
  npmRun(
    [
      "install",
      "--omit=dev",
      "--no-audit",
      "--no-fund",
      "--cache",
      join(root, "cache"),
      tarball,
    ],
    consumer,
  );
  const installed = join(consumer, "node_modules", "mcp-copy-audit");
  assert.equal(
    run(
      process.execPath,
      [join(installed, "dist/index.js"), "--version"],
      root,
    ),
    "1.0.0",
  );
  await smoke(join(installed, "dist/index.js"), root);
  const offline = npmRun(
    [
      "exec",
      "--offline",
      "--yes",
      "--cache",
      join(root, "cache"),
      `--package=${tarball}`,
      "--",
      "mcp-copy-audit",
      "--version",
    ],
    consumer,
  );
  assert.equal(offline, "1.0.0");
  const gitRepo = join(root, "git-source");
  await mkdir(gitRepo);
  for (const file of [
    "package.json",
    "package-lock.json",
    "tsconfig.json",
    "src",
    "knowledge",
    "skills",
    "README.md",
    "LICENSE",
  ])
    await cp(join(repo, file), join(gitRepo, file), { recursive: true });
  run("git", ["init", "--quiet"], gitRepo);
  run("git", ["add", "."], gitRepo);
  run(
    "git",
    [
      "-c",
      "user.name=Alberto Mier",
      "-c",
      "user.email=info@albertomier.com",
      "commit",
      "--quiet",
      "-m",
      "Verify isolated Git installation lifecycle",
    ],
    gitRepo,
    {
      GIT_AUTHOR_NAME: "Alberto Mier",
      GIT_AUTHOR_EMAIL: "info@albertomier.com",
      GIT_COMMITTER_NAME: "Alberto Mier",
      GIT_COMMITTER_EMAIL: "info@albertomier.com",
    },
  );
  const sha = run("git", ["rev-parse", "HEAD"], gitRepo);
  const gitConsumer = join(root, "git-consumer");
  await mkdir(gitConsumer);
  await writeFile(
    join(gitConsumer, "package.json"),
    '{"name":"git-install-check","version":"1.0.0","private":true}',
  );
  const gitUrl = `git+file://${resolve(gitRepo)
    .replaceAll("\\", "/")
    .replace(/^([A-Za-z]):/u, "/$1:")}#${sha}`;
  npmRun(
    [
      "install",
      "--no-audit",
      "--no-fund",
      "--cache",
      join(root, "git-cache"),
      gitUrl,
    ],
    gitConsumer,
  );
  const fromGit = join(gitConsumer, "node_modules", "mcp-copy-audit");
  const manifest = JSON.parse(
    await readFile(join(fromGit, "package.json"), "utf8"),
  );
  assert.equal(manifest.bin["mcp-copy-audit"], "dist/index.js");
  await smoke(join(fromGit, "dist/index.js"), root);
  console.log(
    "PASS: packed files, clean production install, executable, offline npx cache, installed MCP tools, isolated Git prepare lifecycle. Public GitHub tag and client UIs are separate release checks.",
  );
} finally {
  await rm(root, { recursive: true, force: true });
}
