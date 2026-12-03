// Human-readable live smoke test: speaks MCP over stdio to dist/cli.js and prints what comes back.
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { fileURLToPath } from "node:url";

const cli = fileURLToPath(new URL("../dist/cli.js", import.meta.url));
const client = new Client({ name: "smoke", version: "0" });
await client.connect(new StdioClientTransport({ command: process.execPath, args: [cli], stderr: "inherit" }));

const show = (title, value) => console.log(`\n=== ${title}\n${typeof value === "string" ? value : JSON.stringify(value, null, 2)}`);
const text = (r) => r.content.map((c) => c.text).join("\n");

show("initialize", { server: client.getServerVersion(), capabilities: client.getServerCapabilities() });
const { tools } = await client.listTools();
show("tools/list", tools.map((t) => ({ name: t.name, required: t.inputSchema.required, readOnly: t.annotations?.readOnlyHint })));

let t = Date.now();
const search = await client.callTool({ name: "search_mcp_servers", arguments: { query: "playwright", limit: 5 } });
show(`tools/call search_mcp_servers {query:"playwright"}  (${Date.now() - t} ms, source=${search.structuredContent?.source})`, text(search));

t = Date.now();
const server = await client.callTool({ name: "get_mcp_server", arguments: { slug: "io-github-microsoft-playwright-mcp" } });
show(`tools/call get_mcp_server  (${Date.now() - t} ms)`, text(server));

for (const c of ["claude-code", "cursor", "codex"]) {
  t = Date.now();
  const inst = await client.callTool({ name: "get_install_command", arguments: { slug: "io-github-microsoft-playwright-mcp", client: c } });
  show(`tools/call get_install_command {client:"${c}"}  (${Date.now() - t} ms)`, text(inst));
}
const remote = await client.callTool({ name: "get_install_command", arguments: { slug: "io-github-upstash-context7", client: "claude-desktop" } });
show("tools/call get_install_command {context7, claude-desktop}", text(remote));
const bad = await client.callTool({ name: "get_mcp_server", arguments: { slug: "definitely-not-a-real-server-xyz" } });
show("tools/call get_mcp_server {unknown slug}  isError=" + bad.isError, text(bad));

await client.close();
