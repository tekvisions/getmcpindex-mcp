import { describe, expect, it } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createServer } from "../src/server.js";
import { IndexClient } from "../src/client.js";
import { SafeFetcher } from "../src/http.js";
import { siteMock } from "./helpers.js";
import { VERSION } from "../src/constants.js";
import pkg from "../package.json" with { type: "json" };

async function connect() {
  const f = siteMock();
  const server = createServer(new IndexClient({ fetcher: new SafeFetcher({ fetchImpl: f }) }));
  const [a, b] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: "test", version: "0" });
  await Promise.all([server.connect(a), client.connect(b)]);
  return { client, f };
}
const text = (r: any) => r.content.map((c: any) => c.text).join("\n");

describe("MCP surface", () => {
  it("initialises with name and version", async () => {
    const { client } = await connect();
    expect(client.getServerVersion()).toMatchObject({ name: "getmcpindex-mcp", version: VERSION });
    expect(VERSION).toBe(pkg.version);
  });

  it("lists exactly the three read-only tools with descriptions and schemas", async () => {
    const { client } = await connect();
    const { tools } = await client.listTools();
    expect(tools.map((t) => t.name).sort()).toEqual(["get_install_command", "get_mcp_server", "search_mcp_servers"]);
    for (const t of tools) {
      expect(t.description!.length).toBeGreaterThan(60);
      expect(t.annotations).toMatchObject({ readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true });
      expect(t.inputSchema.type).toBe("object");
    }
    const search = tools.find((t) => t.name === "search_mcp_servers")!;
    expect(search.inputSchema.required).toEqual(["query"]);
    expect(Object.keys(search.inputSchema.properties!)).toEqual(["query", "client", "transport", "category", "limit"]);
    const install = tools.find((t) => t.name === "get_install_command")!;
    expect(install.inputSchema.required!.sort()).toEqual(["client", "slug"]);
    expect((install.inputSchema.properties as any).client.enum).toEqual(["claude-code", "cursor", "codex", "chatgpt", "claude-desktop", "gemini"]);
  });

  it("search_mcp_servers returns structured results and readable text", async () => {
    const { client } = await connect();
    const r: any = await client.callTool({ name: "search_mcp_servers", arguments: { query: "playwright", limit: 3 } });
    expect(r.isError).toBeFalsy();
    expect(r.structuredContent.results[0].slug).toBe("io-github-microsoft-playwright-mcp");
    expect(r.structuredContent.results.length).toBeLessThanOrEqual(3);
    expect(text(r)).toContain("https://getmcpindex.com/s/io-github-microsoft-playwright-mcp/");
  });

  it("get_mcp_server returns canonical URL and install hint", async () => {
    const { client } = await connect();
    const r: any = await client.callTool({ name: "get_mcp_server", arguments: { slug: "io-github-microsoft-playwright-mcp" } });
    expect(r.isError).toBeFalsy();
    expect(r.structuredContent.url).toBe("https://getmcpindex.com/s/io-github-microsoft-playwright-mcp/");
    expect(r.structuredContent.npm_weekly_downloads).toBe(9303866);
  });

  it("get_install_command returns a ready-to-paste snippet", async () => {
    const { client } = await connect();
    const r: any = await client.callTool({ name: "get_install_command", arguments: { slug: "io-github-microsoft-playwright-mcp", client: "codex" } });
    expect(r.isError).toBeFalsy();
    expect(text(r)).toContain("codex mcp add playwright-mcp -- npx -y @playwright/mcp");
  });

  it("validates arguments strictly (bad enum, out-of-range limit, extra keys, bad slug)", async () => {
    const { client } = await connect();
    for (const [name, args] of [
      ["search_mcp_servers", { query: "x", client: "vim" }],
      ["search_mcp_servers", { query: "x", limit: 500 }],
      ["search_mcp_servers", { query: "" }],
      ["search_mcp_servers", { query: "x", surprise: 1 }],
      ["get_mcp_server", { slug: "../../etc/passwd" }],
      ["get_install_command", { slug: "a", client: "emacs" }],
    ] as const) {
      const r: any = await client.callTool({ name, arguments: args }).catch((e) => ({ isError: true, content: [{ text: String(e) }] }));
      expect(r.isError, `${name} ${JSON.stringify(args)}`).toBe(true);
    }
  });

  it("surfaces not-found as a tool error with guidance, not a crash", async () => {
    const { client } = await connect();
    const r: any = await client.callTool({ name: "get_mcp_server", arguments: { slug: "nope-nope" } });
    expect(r.isError).toBe(true);
    expect(text(r)).toMatch(/search_mcp_servers/);
  });
});
