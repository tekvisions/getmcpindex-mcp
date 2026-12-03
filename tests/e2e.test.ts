import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const cli = fileURLToPath(new URL("../dist/cli.js", import.meta.url));

describe.skipIf(!existsSync(cli))("dist/cli.js over real stdio (offline checks)", () => {
  it("answers initialize and tools/list", async () => {
    const transport = new StdioClientTransport({ command: process.execPath, args: [cli], stderr: "pipe" });
    const client = new Client({ name: "e2e", version: "0" });
    await client.connect(transport);
    expect(client.getServerVersion()?.name).toBe("getmcpindex-mcp");
    expect(client.getServerCapabilities()?.tools).toBeTruthy();
    const { tools } = await client.listTools();
    expect(tools.map((t) => t.name).sort()).toEqual(["get_install_command", "get_mcp_server", "search_mcp_servers"]);
    // Validation happens before any network use.
    const bad = await client.callTool({ name: "get_install_command", arguments: { slug: "x", client: "vim" } }).catch((e) => ({ isError: true, e }));
    expect((bad as { isError?: boolean }).isError).toBe(true);
    await client.close();
  });

  it("--version and --help do not start a server", async () => {
    const { execFileSync } = await import("node:child_process");
    expect(execFileSync(process.execPath, [cli, "--version"]).toString().trim()).toMatch(/^\d+\.\d+\.\d+$/);
    expect(execFileSync(process.execPath, [cli, "--help"]).toString()).toContain("search_mcp_servers");
  });
});
