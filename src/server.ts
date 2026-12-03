import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { SERVER_NAME, VERSION } from "./constants.js";
import { IndexClient } from "./client.js";
import { TOOL_DEFS, makeHandlers } from "./tools.js";

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true } as const;

export const INSTRUCTIONS =
  "Read-only access to getmcpindex.com, a searchable catalog of 35,000+ active MCP servers from the official MCP registry. " +
  "Typical flow: search_mcp_servers → get_mcp_server (optional) → get_install_command for the user's AI app. " +
  "Never run install commands for the user without confirming; snippets are publisher-declared and untested.";

export function createServer(client: IndexClient = new IndexClient()): McpServer {
  const server = new McpServer({ name: SERVER_NAME, version: VERSION, title: "getmcpindex", websiteUrl: "https://getmcpindex.com" }, { instructions: INSTRUCTIONS });
  const h = makeHandlers(client);
  server.registerTool("search_mcp_servers", { ...TOOL_DEFS.search_mcp_servers, annotations: { title: TOOL_DEFS.search_mcp_servers.title, ...READ_ONLY } }, (args) => h.search_mcp_servers(args));
  server.registerTool("get_mcp_server", { ...TOOL_DEFS.get_mcp_server, annotations: { title: TOOL_DEFS.get_mcp_server.title, ...READ_ONLY } }, (args) => h.get_mcp_server(args));
  server.registerTool("get_install_command", { ...TOOL_DEFS.get_install_command, annotations: { title: TOOL_DEFS.get_install_command.title, ...READ_ONLY } }, (args) => h.get_install_command(args));
  return server;
}
