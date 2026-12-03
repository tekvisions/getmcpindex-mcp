/** The only origin this package will ever contact. Not configurable on purpose. */
export const BASE_URL = "https://getmcpindex.com";

export const VERSION = "0.1.0";
export const SERVER_NAME = "getmcpindex-mcp";
export const USER_AGENT = `getmcpindex-mcp/${VERSION} (+https://getmcpindex.com)`;

export const CLIENTS = ["claude-code", "cursor", "codex", "chatgpt", "claude-desktop", "gemini"] as const;
export type McpClientName = (typeof CLIENTS)[number];

export const TRANSPORTS = ["local", "remote"] as const;
export type TransportName = (typeof TRANSPORTS)[number];

export const DEFAULT_LIMIT = 10;
export const MAX_LIMIT = 25;

export const TIMEOUT_MS = 10_000;
export const CATALOG_TIMEOUT_MS = 45_000;
export const MAX_PAGE_BYTES = 2_000_000;
export const MAX_API_BYTES = 2_000_000;
export const MAX_CATALOG_BYTES = 80_000_000;
export const CATALOG_TTL_MS = 15 * 60_000;

export const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{0,298}[a-z0-9])?$/;

export const CLIENT_LABELS: Record<McpClientName, string> = {
  "claude-code": "Claude Code",
  cursor: "Cursor",
  codex: "Codex",
  chatgpt: "ChatGPT",
  "claude-desktop": "Claude Desktop",
  gemini: "Gemini CLI",
};

export const DISCLAIMER =
  "Generated from the publisher's official-registry entry as indexed by getmcpindex.com. It has not been run or tested; review the package, permissions and any required secrets before use.";
