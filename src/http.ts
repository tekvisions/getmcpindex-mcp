import { BASE_URL, MAX_API_BYTES, TIMEOUT_MS, USER_AGENT } from "./constants.js";
import { IndexError } from "./errors.js";

export { IndexError } from "./errors.js";

export interface FetcherOptions {
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  maxBytes?: number;
}
export interface RequestOptions {
  timeoutMs?: number;
  maxBytes?: number;
  accept?: string;
  headers?: Record<string, string>;
}
export interface TextResponse {
  status: number;
  text: string;
  contentType: string;
  etag?: string;
}

const MAX_REDIRECTS = 3;
const ORIGIN = new URL(BASE_URL).origin;

/** Accept only plain absolute paths on our own origin. No schemes, no authority, no traversal, no control chars. */
function resolvePath(path: string): URL {
  if (typeof path !== "string" || !path.startsWith("/") || path.startsWith("//") || /[\\@\u0000-\u0020\u007f]/.test(path)) {
    throw new IndexError("blocked_url", "Refusing to fetch anything outside https://getmcpindex.com/.");
  }
  let decoded: string;
  try {
    decoded = decodeURIComponent(path.split("?")[0]!);
  } catch {
    throw new IndexError("blocked_url", "Malformed URL path.");
  }
  if (decoded.split("/").some((seg) => seg === "..") || decoded.includes("\\")) {
    throw new IndexError("blocked_url", "Path traversal is not allowed.");
  }
  const url = new URL(path, BASE_URL);
  if (url.origin !== ORIGIN) throw new IndexError("blocked_url", "Refusing to fetch anything outside https://getmcpindex.com/.");
  return url;
}

/**
 * The single network chokepoint of the package: GET only, one fixed origin,
 * bounded time and size, same-origin redirects only, no cookies or credentials.
 */
export class SafeFetcher {
  private readonly fetchImpl: typeof fetch;
  private readonly timeoutMs: number;
  private readonly maxBytes: number;

  constructor(opts: FetcherOptions = {}) {
    this.fetchImpl = opts.fetchImpl ?? ((...a) => fetch(...a));
    this.timeoutMs = opts.timeoutMs ?? TIMEOUT_MS;
    this.maxBytes = opts.maxBytes ?? MAX_API_BYTES;
  }

  async getText(path: string, opts: RequestOptions = {}): Promise<TextResponse> {
    let url = resolvePath(path);
    const timeoutMs = opts.timeoutMs ?? this.timeoutMs;
    const maxBytes = opts.maxBytes ?? this.maxBytes;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(new Error("timeout")), timeoutMs);
    try {
      for (let hop = 0; ; hop++) {
        let res: Response;
        try {
          res = await this.fetchImpl(url.href, {
            method: "GET",
            redirect: "manual",
            credentials: "omit",
            signal: controller.signal,
            headers: { "user-agent": USER_AGENT, accept: opts.accept ?? "*/*", ...opts.headers },
          });
        } catch (e) {
          if (controller.signal.aborted) throw new IndexError("timeout", `Timed out after ${timeoutMs} ms contacting getmcpindex.com.`);
          throw new IndexError("network", `Could not reach getmcpindex.com: ${(e as Error).message}`);
        }
        if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
          if (hop >= MAX_REDIRECTS) throw new IndexError("http_error", "Too many redirects.", res.status);
          const next = new URL(res.headers.get("location")!, url);
          if (next.origin !== ORIGIN) throw new IndexError("blocked_url", "Refusing to follow a redirect off getmcpindex.com.");
          url = next;
          void res.body?.cancel().catch(() => undefined);
          continue;
        }
        if (res.status === 404 || res.status === 410) {
          void res.body?.cancel().catch(() => undefined);
          throw new IndexError("not_found", `Not found: ${url.pathname}`, res.status);
        }
        if (!res.ok) {
          void res.body?.cancel().catch(() => undefined);
          throw new IndexError("http_error", `getmcpindex.com answered HTTP ${res.status} for ${url.pathname}`, res.status);
        }
        const text = await readCapped(res, maxBytes, controller.signal, timeoutMs);
        return {
          status: res.status,
          text,
          contentType: res.headers.get("content-type") ?? "",
          etag: res.headers.get("etag") ?? undefined,
        };
      }
    } finally {
      clearTimeout(timer);
    }
  }

  async getJson(path: string, opts: RequestOptions = {}): Promise<{ data: unknown; etag?: string }> {
    const res = await this.getText(path, { ...opts, accept: "application/json" });
    if (!/json/i.test(res.contentType)) {
      throw new IndexError("bad_content_type", `Expected JSON from ${path} but received ${res.contentType || "unknown content type"}.`);
    }
    try {
      return { data: JSON.parse(res.text), etag: res.etag };
    } catch {
      throw new IndexError("bad_content_type", `Invalid JSON from ${path}.`);
    }
  }
}

async function readCapped(res: Response, maxBytes: number, signal: AbortSignal, timeoutMs: number): Promise<string> {
  const declared = Number(res.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > maxBytes) {
    void res.body?.cancel().catch(() => undefined);
    throw new IndexError("too_large", `Response larger than ${maxBytes} bytes.`);
  }
  if (!res.body) return "";
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      if (signal.aborted) throw new IndexError("timeout", `Timed out after ${timeoutMs} ms contacting getmcpindex.com.`);
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        void reader.cancel().catch(() => undefined);
        throw new IndexError("too_large", `Response larger than ${maxBytes} bytes.`);
      }
      chunks.push(value);
    }
  } catch (e) {
    if (e instanceof IndexError) throw e;
    if (signal.aborted) throw new IndexError("timeout", `Timed out after ${timeoutMs} ms contacting getmcpindex.com.`);
    throw new IndexError("network", `Connection lost while reading response: ${(e as Error).message}`);
  }
  return new TextDecoder("utf-8").decode(Buffer.concat(chunks));
}
