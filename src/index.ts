#!/usr/bin/env node
import {
  serveStdio,
  StdioServerTransport,
} from "@modelcontextprotocol/server/stdio";
import { loadKnowledge } from "./engine/knowledge.js";
import { loadEvaluation } from "./engine/evaluation.js";
import { CopyAuditService } from "./tools/service.js";
import { createServer } from "./server.js";

async function main() {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === "--version") {
    process.stdout.write("1.0.0\n");
    return;
  }
  if (args.length === 1 && args[0] === "--help") {
    process.stdout.write(
      "mcp-copy-audit: MCP STDIO server\nOptions: --version, --help, --library <directory> --confirm-library-rights\n",
    );
    return;
  }
  let library: string | undefined;
  let rights = false;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (
      arg === "--library" &&
      !library &&
      args[i + 1] &&
      !args[i + 1]?.startsWith("--")
    )
      library = args[++i];
    else if (arg === "--confirm-library-rights" && !rights) rights = true;
    else throw new Error("Invalid command line");
  }
  if (rights && !library) throw new Error("Library path required");
  const [knowledge, evaluation] = await Promise.all([
    loadKnowledge(library, rights),
    loadEvaluation(),
  ]);
  const service = new CopyAuditService(knowledge, evaluation);
  const transport = new StdioServerTransport(process.stdin, process.stdout, {
    maxBufferSize: 2 * 1024 * 1024,
  });
  const handle = serveStdio(() => createServer(service), {
    transport,
    onerror: () => {
      process.stderr.write("MCP transport error.\n");
    },
  });
  const close = () => {
    void handle.close().catch(() => {
      process.exitCode = 1;
    });
  };
  process.once("SIGINT", close);
  process.once("SIGTERM", close);
}
main().catch(() => {
  process.stderr.write(
    "Copy Audit startup failed. Check arguments, library rights, JSON schema and file limits.\n",
  );
  process.exitCode = 1;
});
