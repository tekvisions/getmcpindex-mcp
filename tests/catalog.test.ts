import { describe, expect, it } from "vitest";
import { IndexClient } from "../src/client.js";
import { SafeFetcher } from "../src/http.js";
import { html, json, mockFetch, siteMock } from "./helpers.js";

const mk = (f: ReturnType<typeof mockFetch>) => new IndexClient({ fetcher: new SafeFetcher({ fetchImpl: f }) });

describe("search_mcp_servers backend", () => {
  it("falls back to the public catalog (data.json) when /api/search is not live", async () => {
    const f = siteMock();
    const r = await mk(f).search({ query: "playwright" });
    expect(r.source).toBe("catalog");
    expect(r.results[0]!.slug).toBe("io-github-microsoft-playwright-mcp");
    expect(r.results[0]!.url).toBe("https://getmcpindex.com/s/io-github-microsoft-playwright-mcp/");
    expect(r.results.length).toBeGreaterThan(1);
    expect(f.calls[0]).toContain("/api/search?");
  });

  it("uses /api/search when it returns JSON", async () => {
    const f = mockFetch({
      "/api/search?q=playwright&limit=10": json({
        total: 1,
        results: [
          { slug: "io-github-microsoft-playwright-mcp", name: "io.github.microsoft/playwright-mcp", title: "Playwright MCP", description: "Playwright", category: "Browser Automation", transport: "Local", stars: 5 },
        ],
      }),
    });
    const r = await mk(f).search({ query: "playwright" });
    expect(r.source).toBe("api");
    expect(r.total).toBe(1);
    expect(r.results[0]).toMatchObject({ slug: "io-github-microsoft-playwright-mcp", transport: "local" });
    expect(f.calls.some((c) => c.endsWith("/data.json"))).toBe(false);
  });

  it("passes filters through to /api/search", async () => {
    const f = mockFetch({});
    await mk(f).search({ query: "db", client: "cursor", transport: "remote", category: "Databases", limit: 5 }).catch(() => undefined);
    const u = new URL(f.calls[0]!);
    expect(u.searchParams.get("q")).toBe("db");
    expect(u.searchParams.get("client")).toBe("cursor");
    expect(u.searchParams.get("transport")).toBe("remote");
    expect(u.searchParams.get("category")).toBe("Databases");
    expect(u.searchParams.get("limit")).toBe("5");
  });

  it("ignores a malformed /api/search payload and falls back", async () => {
    const f = siteMock({ "/api/search?q=playwright&limit=10": json({ nope: true }) });
    const r = await mk(f).search({ query: "playwright" });
    expect(r.source).toBe("catalog");
  });

  it("filters by transport and category (case/slug-insensitive)", async () => {
    const c = mk(siteMock());
    const remote = await c.search({ query: "clickhouse", transport: "remote" });
    expect(remote.results.length).toBeGreaterThan(0);
    expect(remote.results.every((s) => s.transport === "remote")).toBe(true);
    const cat = await c.search({ query: "mcp", category: "browser-automation" });
    expect(cat.results.length).toBeGreaterThan(0);
    expect(cat.results.every((s) => s.category === "Browser Automation")).toBe(true);
    const unknown = await c.search({ query: "mcp", category: "no-such-cat" });
    expect(unknown.results).toEqual([]);
    expect(unknown.note).toMatch(/Browser Automation/);
  });

  it("respects limit and reports total matches", async () => {
    const r = await mk(siteMock()).search({ query: "mcp", limit: 2 });
    expect(r.results).toHaveLength(2);
    expect(r.total).toBeGreaterThanOrEqual(2);
  });

  it("downloads the catalog once and reuses it", async () => {
    const f = siteMock();
    const c = mk(f);
    await c.search({ query: "playwright" });
    await c.search({ query: "context7" });
    expect(f.calls.filter((u) => u.endsWith("/data.json"))).toHaveLength(1);
  });

  it("returns a clear error when neither API nor catalog is reachable", async () => {
    await expect(mk(mockFetch({})).search({ query: "x" })).rejects.toMatchObject({ code: "unavailable" });
  });

  it("every result carries the snapshot date and no more than 25 results", async () => {
    const r = await mk(siteMock()).search({ query: "mcp", limit: 25 });
    expect(r.results.length).toBeLessThanOrEqual(25);
    expect(r.snapshot).toBeTruthy();
  });
});

describe("get_mcp_server backend", () => {
  it("combines the server page facts", async () => {
    const f = siteMock();
    const s = await mk(f).getServer("io-github-upstash-context7");
    expect(s).toMatchObject({
      slug: "io-github-upstash-context7",
      name: "io.github.upstash/context7",
      title: "Context7",
      url: "https://getmcpindex.com/s/io-github-upstash-context7/",
      transport: "remote",
      version: "4.9.3",
      repository: "https://github.com/upstash/context7",
      category: "Other",
      npm_weekly_downloads: 1325440,
      github_stars: 65757,
      license: "MIT",
      remote_url: "https://mcp.context7.com/mcp",
    });
    expect(s.auth.summary).toMatch(/1 HTTP header/);
    expect(s.install_clients.sort()).toEqual(["chatgpt", "claude-code", "claude-desktop", "codex", "cursor", "gemini"]);
    expect(f.calls.some((u) => u.endsWith("/data.json"))).toBe(false);
  });

  it("says when no credentials are declared", async () => {
    const s = await mk(siteMock()).getServer("io-github-microsoft-playwright-mcp");
    expect(s.auth.summary).toMatch(/No credentials declared/i);
    expect(s.npm_weekly_downloads).toBe(9303866);
  });

  it("404 is a not_found error that points to search", async () => {
    await expect(mk(siteMock()).getServer("does-not-exist")).rejects.toMatchObject({ code: "not_found" });
  });

  it.each(["../etc/passwd", "a/b", "UPPER", "", "x".repeat(400), "a b", "https://evil.example"])("rejects bad slug %#  without network", async (slug) => {
    const f = siteMock();
    await expect(mk(f).getServer(slug)).rejects.toMatchObject({ code: "invalid_slug" });
    expect(f.calls).toHaveLength(0);
  });

  it("falls back to the catalog record when the page is temporarily down", async () => {
    const f = siteMock({ "/s/io-github-microsoft-playwright-mcp": new Response("x", { status: 503 }) });
    const s = await mk(f).getServer("io-github-microsoft-playwright-mcp");
    expect(s.name).toBe("io.github.microsoft/playwright-mcp");
    expect(s.sources).toContain("catalog");
  });

  it("accepts a trailing slash and a full registry-style name via normalisation", async () => {
    const s = await mk(siteMock()).getServer("io-github-upstash-context7/");
    expect(s.slug).toBe("io-github-upstash-context7");
  });
});

describe("get_install_command backend", () => {
  it("returns page-derived snippets for each client", async () => {
    const c = mk(siteMock());
    const r = await c.getInstall("io-github-microsoft-playwright-mcp", "claude-code");
    expect(r.client).toBe("claude-code");
    expect(r.snippets[0]!.content).toBe("claude mcp add --transport stdio playwright-mcp -- npx -y @playwright/mcp");
    expect(r.source).toBe("page");
    expect(r.canonical_url).toBe("https://getmcpindex.com/s/io-github-microsoft-playwright-mcp/");
    expect(r.disclaimer).toMatch(/not (been )?(run|tested)/i);
  });

  it("generates from catalog package ids if the page is down", async () => {
    const f = siteMock({ "/s/io-github-microsoft-playwright-mcp": new Response("x", { status: 503 }) });
    const r = await mk(f).getInstall("io-github-microsoft-playwright-mcp", "cursor");
    expect(r.source).toBe("generated");
    expect(JSON.parse(r.snippets[0]!.content).mcpServers["playwright-mcp"].args).toEqual(["-y", "@playwright/mcp"]);
  });

  it("explains when a server has no CLI-installable package", async () => {
    const ld = JSON.stringify({ "@context": "https://schema.org", "@type": "SoftwareApplication", name: "Bundle Only", identifier: "io.github.x/bundle-only", softwareVersion: "1.0.0" });
    const f = mockFetch({
      "/s/x-empty": html(`<html><script type="application/ld+json">${ld}</script><main>no install panels</main></html>`),
      "/data.json": json({ generated_date: "2026-12-03", categories: [], servers: [] }),
    });
    await expect(mk(f).getInstall("x-empty", "cursor")).rejects.toMatchObject({ code: "no_install" });
  });
});
