import { createServer as createHttpServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { SERVER_NAME, VERSION } from "./constants.js";
import { IndexClient } from "./client.js";
import { createServer } from "./server.js";

export interface HttpServerOptions {
  port?: number;
  host?: string;
  client?: IndexClient;
  /** Max accepted JSON-RPC request body, bytes. */
  maxBodyBytes?: number;
}

const SECURITY_HEADERS: Record<string, string> = {
  "x-content-type-options": "nosniff",
  "cache-control": "no-store",
  "referrer-policy": "no-referrer",
};
const CORS_HEADERS: Record<string, string> = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "POST, OPTIONS",
  "access-control-allow-headers": "content-type, accept, mcp-protocol-version, mcp-session-id",
  "access-control-expose-headers": "mcp-session-id",
  "access-control-max-age": "86400",
};

function send(res: ServerResponse, status: number, body?: unknown, extra: Record<string, string> = {}): void {
  const payload = body === undefined ? undefined : JSON.stringify(body);
  res.writeHead(status, {
    ...SECURITY_HEADERS,
    ...CORS_HEADERS,
    ...(payload !== undefined ? { "content-type": "application/json; charset=utf-8" } : {}),
    ...extra,
  });
  res.end(payload);
}

const rpcError = (code: number, message: string) => ({ jsonrpc: "2.0", error: { code, message }, id: null });

class TooLarge extends Error {}

function readBody(req: IncomingMessage, max: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const declared = Number(req.headers["content-length"]);
    if (Number.isFinite(declared) && declared > max) return reject(new TooLarge());
    const chunks: Buffer[] = [];
    let n = 0;
    req.on("data", (c: Buffer) => {
      n += c.length;
      if (n > max) {
        req.pause();
        reject(new TooLarge());
        return;
      }
      chunks.push(c);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

/**
 * Stateless Streamable HTTP endpoint (POST /mcp). Every request gets a fresh MCP server instance,
 * so there are no sessions to leak and it scales horizontally. The catalog cache is shared.
 */
export function startHttpServer(opts: HttpServerOptions = {}): Promise<Server> {
  const client = opts.client ?? new IndexClient();
  const maxBody = opts.maxBodyBytes ?? 1_000_000;

  const server = createHttpServer(async (req, res) => {
    try {
      const path = new URL(req.url ?? "/", "http://localhost").pathname.replace(/\/+$/, "") || "/";
      if (path === "/healthz" && (req.method === "GET" || req.method === "HEAD")) {
        return send(res, 200, { status: "ok", name: SERVER_NAME, version: VERSION });
      }
      if (path === "/" && req.method === "GET") {
        return send(res, 200, { name: SERVER_NAME, version: VERSION, mcp: "/mcp", transport: "streamable-http", docs: "https://getmcpindex.com" });
      }
      if (path !== "/mcp") return send(res, 404, { error: "not_found" });
      if (req.method === "OPTIONS") return send(res, 204);
      if (req.method !== "POST") return send(res, 405, rpcError(-32000, "Method not allowed: this server is stateless; use POST /mcp."), { allow: "POST, OPTIONS" });

      let body: unknown;
      try {
        body = JSON.parse(await readBody(req, maxBody));
      } catch (e) {
        if (e instanceof TooLarge) {
          send(res, 413, rpcError(-32600, "Request body too large."), { connection: "close" });
          res.once("finish", () => req.destroy());
          return;
        }
        return send(res, 400, rpcError(-32700, "Parse error: body must be valid JSON."));
      }

      const mcp = createServer(client);
      const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
      res.on("close", () => {
        void transport.close();
        void mcp.close();
      });
      for (const [k, v] of Object.entries({ ...SECURITY_HEADERS, ...CORS_HEADERS })) res.setHeader(k, v);
      await mcp.connect(transport);
      await transport.handleRequest(req, res, body);
    } catch {
      if (!res.headersSent) send(res, 500, rpcError(-32603, "Internal server error."));
      else res.end();
    }
  });
  server.requestTimeout = 30_000;
  server.headersTimeout = 15_000;

  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(opts.port ?? 3000, opts.host ?? "127.0.0.1", () => resolve(server));
  });
}
