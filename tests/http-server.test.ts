import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { startHttpServer } from "../src/http-server.js";
import { IndexClient } from "../src/client.js";
import { SafeFetcher } from "../src/http.js";
import { siteMock } from "./helpers.js";

let srv: Server;
let base: string;
beforeAll(async () => {
  srv = await startHttpServer({ port: 0, host: "127.0.0.1", client: new IndexClient({ fetcher: new SafeFetcher({ fetchImpl: siteMock() }) }) });
  base = `http://127.0.0.1:${(srv.address() as AddressInfo).port}`;
});
afterAll(() => new Promise<void>((r) => srv.close(() => r())));

describe("Streamable HTTP entry point", () => {
  it("serves initialize, tools/list and tools/call over /mcp", async () => {
    const client = new Client({ name: "t", version: "0" });
    await client.connect(new StreamableHTTPClientTransport(new URL(`${base}/mcp`)));
    const { tools } = await client.listTools();
    expect(tools).toHaveLength(3);
    const r: any = await client.callTool({ name: "get_install_command", arguments: { slug: "io-github-upstash-context7", client: "claude-code" } });
    expect(r.content[0].text).toContain("claude mcp add --transport http context7");
    await client.close();
  });

  it("has /healthz and 404s elsewhere", async () => {
    const h = await fetch(`${base}/healthz`);
    expect(h.status).toBe(200);
    expect(((await h.json()) as { status: string }).status).toBe("ok");
    expect((await fetch(`${base}/other`)).status).toBe(404);
  });

  it("is stateless: GET /mcp and DELETE /mcp are 405", async () => {
    expect((await fetch(`${base}/mcp`)).status).toBe(405);
    expect((await fetch(`${base}/mcp`, { method: "DELETE" })).status).toBe(405);
  });

  it("rejects oversized and malformed bodies", async () => {
    const big = await fetch(`${base}/mcp`, { method: "POST", headers: { "content-type": "application/json", accept: "application/json, text/event-stream" }, body: "x".repeat(2_000_000) });
    expect(big.status).toBe(413);
    const bad = await fetch(`${base}/mcp`, { method: "POST", headers: { "content-type": "application/json", accept: "application/json, text/event-stream" }, body: "{nope" });
    expect([400, 415]).toContain(bad.status);
  });

  it("sends CORS + security headers", async () => {
    const r = await fetch(`${base}/mcp`, { method: "OPTIONS", headers: { origin: "https://example.com", "access-control-request-method": "POST" } });
    expect(r.status).toBe(204);
    expect(r.headers.get("access-control-allow-origin")).toBe("*");
    expect((await fetch(`${base}/healthz`)).headers.get("x-content-type-options")).toBe("nosniff");
  });
});
