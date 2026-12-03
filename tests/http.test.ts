import { describe, expect, it } from "vitest";
import { SafeFetcher, IndexError } from "../src/http.js";
import { BASE_URL } from "../src/constants.js";
import { html, json, mockFetch } from "./helpers.js";

describe("SafeFetcher: only https://getmcpindex.com/*", () => {
  it("builds absolute URLs on the getmcpindex.com origin", async () => {
    const f = mockFetch({ "/stats.json": json({ ok: 1 }) });
    const res = await new SafeFetcher({ fetchImpl: f }).getJson("/stats.json");
    expect(res.data).toEqual({ ok: 1 });
    expect(f.calls).toEqual([`${BASE_URL}/stats.json`]);
  });

  it.each([
    "https://evil.example/x",
    "//evil.example/x",
    "/\\evil.example",
    "/../etc/passwd",
    "/s/%2e%2e/x",
    "relative",
    "/a@evil.example",
    "/x\r\nHost: evil",
    "",
  ])("refuses %j before any network call", async (p) => {
    const f = mockFetch({});
    await expect(new SafeFetcher({ fetchImpl: f }).getText(p)).rejects.toMatchObject({ code: "blocked_url" });
    expect(f.calls).toHaveLength(0);
  });

  it("follows same-host redirects but refuses cross-host redirects", async () => {
    const f = mockFetch({
      "/a": () => new Response(null, { status: 301, headers: { location: "/b" } }),
      "/b": html("ok"),
      "/evil": () => new Response(null, { status: 302, headers: { location: "https://evil.example/steal" } }),
    });
    const sf = new SafeFetcher({ fetchImpl: f });
    expect((await sf.getText("/a")).text).toBe("ok");
    await expect(sf.getText("/evil")).rejects.toMatchObject({ code: "blocked_url" });
    expect(f.calls.some((c) => c.includes("evil.example"))).toBe(false);
  });

  it("maps 404 to not_found and 5xx to http_error", async () => {
    const f = mockFetch({ "/boom": new Response("x", { status: 503 }) });
    const sf = new SafeFetcher({ fetchImpl: f });
    await expect(sf.getText("/missing")).rejects.toMatchObject({ code: "not_found" });
    await expect(sf.getText("/boom")).rejects.toMatchObject({ code: "http_error", status: 503 });
  });

  it("times out slow responses", async () => {
    const slow = ((_u: unknown, init?: RequestInit) =>
      new Promise((_res, rej) => {
        init?.signal?.addEventListener("abort", () => rej(init.signal!.reason ?? new Error("aborted")));
      })) as typeof fetch;
    const p = new SafeFetcher({ fetchImpl: slow, timeoutMs: 40 }).getText("/slow");
    await expect(p).rejects.toMatchObject({ code: "timeout" });
  });

  it("enforces a response size cap while streaming", async () => {
    const f = mockFetch({ "/big": html("x".repeat(5000)) });
    await expect(new SafeFetcher({ fetchImpl: f, maxBytes: 1000 }).getText("/big")).rejects.toMatchObject({ code: "too_large" });
  });

  it("rejects HTML when JSON is required (SPA/404 fallbacks)", async () => {
    const f = mockFetch({ "/api/search": html("<html>nope</html>") });
    await expect(new SafeFetcher({ fetchImpl: f }).getJson("/api/search")).rejects.toMatchObject({ code: "bad_content_type" });
  });

  it("only ever issues GET requests with no body and no credentials", async () => {
    let seen: RequestInit | undefined;
    const f = mockFetch({ "/x": (_u, init) => ((seen = init), json({})) });
    await new SafeFetcher({ fetchImpl: f }).getJson("/x");
    expect(seen?.method).toBe("GET");
    expect(seen?.body).toBeUndefined();
    expect(seen?.credentials).toBe("omit");
  });

  it("exposes IndexError", () => {
    expect(new IndexError("timeout", "t")).toBeInstanceOf(Error);
  });
});
