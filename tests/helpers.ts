import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const fixture = (name: string): string =>
  readFileSync(fileURLToPath(new URL(`./fixtures/${name}`, import.meta.url)), "utf8");

export type Route = (url: URL, init?: RequestInit) => Response | Promise<Response>;

export interface MockFetch {
  (input: string | URL | Request, init?: RequestInit): Promise<Response>;
  calls: string[];
}

/** A fetch double that only knows about the routes you give it; anything else is a 404 HTML page like the real site. */
export function mockFetch(routes: Record<string, Route | Response | string>): MockFetch {
  const calls: string[] = [];
  const fn = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
    calls.push(url.href);
    const key = url.pathname + url.search;
    const hit = routes[key] ?? routes[url.pathname];
    if (hit === undefined) {
      return new Response("<html><title>404</title></html>", {
        status: 404,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
    if (typeof hit === "function") return hit(url, init);
    if (typeof hit === "string") return new Response(hit, { status: 200, headers: { "content-type": "text/html; charset=utf-8" } });
    return new Response(await hit.clone().text(), { status: hit.status, headers: hit.headers });
  }) as MockFetch;
  fn.calls = calls;
  return fn;
}

export const json = (body: unknown, status = 200, headers: Record<string, string> = {}): Response =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", ...headers } });

export const html = (body: string, status = 200): Response =>
  new Response(body, { status, headers: { "content-type": "text/html; charset=utf-8" } });

/** Standard offline site: mini catalog + two real server pages captured from getmcpindex.com. */
export function siteMock(extra: Record<string, Route | Response | string> = {}): MockFetch {
  return mockFetch({
    "/data.json": json(JSON.parse(fixture("data-mini.json")), 200, { etag: '"abc"' }),
    "/s/io-github-microsoft-playwright-mcp": fixture("page-playwright.html"),
    "/s/io-github-upstash-context7": fixture("page-context7.html"),
    ...extra,
  });
}
