import { describe, expect, it } from "vitest";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const cli = fileURLToPath(new URL("../dist/cli.js", import.meta.url));
const text = (r: any): string => r.content.map((c: any) => c.text).join("\n");

describe.skipIf(!process.env.LIVE)("LIVE smoke: dist/cli.js against https://getmcpindex.com", () => {
  async function connect() {
    const client = new Client({ name: "live-smoke", version: "0" });
    await client.connect(new StdioClientTransport({ command: process.execPath, args: [cli], stderr: "pipe" }));
    return client;
  }

  it("search_mcp_servers 'playwright' finds Microsoft's Playwright MCP", async () => {
    const client = await connect();
    const r: any = await client.callTool({ name: "search_mcp_servers", arguments: { query: "playwright", limit: 5 } });
    expect(r.isError).toBeFalsy();
    expect(r.structuredContent.total).toBeGreaterThan(5);
    const slugs = r.structuredContent.results.map((s: any) => s.slug);
    expect(slugs).toContain("io-github-microsoft-playwright-mcp");
    expect(slugs[0]).toBe("io-github-microsoft-playwright-mcp");
    await client.close();
  }, 90_000);

  it("get_mcp_server returns live facts and the canonical URL", async () => {
    const client = await connect();
    const r: any = await client.callTool({ name: "get_mcp_server", arguments: { slug: "io-github-microsoft-playwright-mcp" } });
    expect(r.isError).toBeFalsy();
    const s = r.structuredContent;
    expect(s.url).toBe("https://getmcpindex.com/s/io-github-microsoft-playwright-mcp/");
    expect(s.name).toBe("io.github.microsoft/playwright-mcp");
    expect(s.transport).toBe("local");
    expect(s.npm_weekly_downloads).toBeGreaterThan(1000);
    expect(s.github_stars).toBeGreaterThan(1000);
    expect(s.repository).toContain("github.com/microsoft/playwright-mcp");
    await client.close();
  }, 60_000);

  it("get_install_command works for every client on a local and a remote server", async () => {
    const client = await connect();
    for (const slug of ["io-github-microsoft-playwright-mcp", "io-github-upstash-context7"]) {
      for (const c of ["claude-code", "cursor", "codex", "chatgpt", "claude-desktop", "gemini"]) {
        const r: any = await client.callTool({ name: "get_install_command", arguments: { slug, client: c } });
        expect(r.isError, `${slug} ${c}: ${text(r)}`).toBeFalsy();
        expect(r.structuredContent.snippets.length).toBeGreaterThan(0);
        expect(text(r)).toContain("getmcpindex.com/s/");
      }
    }
    const cc: any = await client.callTool({ name: "get_install_command", arguments: { slug: "io-github-microsoft-playwright-mcp", client: "claude-code" } });
    expect(text(cc)).toContain("claude mcp add --transport stdio playwright-mcp -- npx -y @playwright/mcp");
    await client.close();
  }, 90_000);

  it("unknown slug is a clean tool error", async () => {
    const client = await connect();
    const r: any = await client.callTool({ name: "get_mcp_server", arguments: { slug: "definitely-not-a-real-server-xyz" } });
    expect(r.isError).toBe(true);
    expect(text(r)).toContain("search_mcp_servers");
    await client.close();
  }, 30_000);
});
