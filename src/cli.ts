#!/usr/bin/env node
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { VERSION } from "./constants.js";
import { createServer } from "./server.js";

const arg = process.argv[2];
if (arg === "--version" || arg === "-v") {
  process.stdout.write(`${VERSION}\n`);
} else if (arg === "--help" || arg === "-h") {
  process.stdout.write(
    `getmcpindex-mcp ${VERSION}\nRead-only MCP server for https://getmcpindex.com (stdio).\n\nUsage: npx -y getmcpindex-mcp\nTools: search_mcp_servers, get_mcp_server, get_install_command\nRemote/HTTP mode: npx -y -p getmcpindex-mcp getmcpindex-mcp-http  (PORT, HOST env vars)\n`,
  );
} else {
  const server = createServer();
  await server.connect(new StdioServerTransport());
  // stdout is reserved for MCP framing; diagnostics go to stderr only.
  console.error(`getmcpindex-mcp ${VERSION} ready on stdio`);
}
