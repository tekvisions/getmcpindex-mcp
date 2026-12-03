import { z } from "zod";
import { CLIENTS, DEFAULT_LIMIT, MAX_LIMIT, SLUG_RE, TRANSPORTS } from "./constants.js";
import type { IndexClient, InstallOutput, SearchOutput, ServerDetail } from "./client.js";
import { IndexError } from "./errors.js";

const slugSchema = z
  .string()
  .min(1)
  .max(300)
  .describe(
    'Server slug as used in https://getmcpindex.com/s/<slug>/ — the registry name lowercased with non-alphanumerics collapsed to "-" (e.g. "io-github-microsoft-playwright-mcp"). Get it from search_mcp_servers.',
  );

export const searchInput = z
  .object({
    query: z.string().trim().min(1).max(200).describe('What you need, in plain words or a product name: "playwright", "postgres", "github issues", "browser automation".'),
    client: z.enum(CLIENTS).optional().describe("AI app you will install into. Used as a hint (e.g. chatgpt favours remote servers); follow up with get_install_command for that client."),
    transport: z.enum(TRANSPORTS).optional().describe('"local" = runs on your machine over stdio (npx/uvx/docker); "remote" = hosted over HTTP.'),
    category: z.string().trim().min(1).max(80).optional().describe('Category name or slug, e.g. "Databases", "browser-automation", "developer-tools".'),
    limit: z.number().int().min(1).max(MAX_LIMIT).optional().describe(`Maximum results to return (1-${MAX_LIMIT}, default ${DEFAULT_LIMIT}).`),
  })
  .strict();

export const getServerInput = z.object({ slug: slugSchema }).strict();

export const installInput = z
  .object({
    slug: slugSchema,
    client: z.enum(CLIENTS).describe("Target AI app: claude-code, cursor, codex, chatgpt, claude-desktop or gemini."),
  })
  .strict();

export const TOOL_DEFS = {
  search_mcp_servers: {
    title: "Search MCP servers",
    description:
      "Search getmcpindex.com, a live catalog of 35,000+ active Model Context Protocol (MCP) servers from the official MCP registry (updated within the last 30 days). Use this first when the user wants an MCP server for a tool, API, database or task (e.g. 'playwright', 'postgres', 'stripe'). Returns ranked matches with slug, title, description, category, local/remote transport, package registries, GitHub stars and the canonical getmcpindex.com URL. Read-only; nothing is installed or executed. Next step: get_mcp_server for details or get_install_command for a ready-to-paste command.",
    inputSchema: searchInput,
  },
  get_mcp_server: {
    title: "Get MCP server details",
    description:
      "Get full metadata for one MCP server listed on getmcpindex.com: description, version, local vs remote transport, source repository, website, license, GitHub stars/forks, weekly npm downloads, declared authentication needs (env vars / HTTP headers / secrets), remote endpoint if hosted, which AI apps have install snippets, and the canonical URL https://getmcpindex.com/s/<slug>/. Facts are publisher declarations from the official registry, not a safety review. Read-only.",
    inputSchema: getServerInput,
  },
  get_install_command: {
    title: "Get install command",
    description:
      "Return the ready-to-paste install command or config snippet for one MCP server in one AI app: claude-code (claude mcp add ...), cursor (mcp.json), codex (codex mcp add / config.toml), chatgpt (connector settings steps), claude-desktop (claude_desktop_config.json) or gemini (gemini mcp add ...). Snippets come from getmcpindex.com's per-server setup panel and are not tested by getmcpindex; tell the user to review required secrets before running. Read-only: this tool never runs anything.",
    inputSchema: installInput,
  },
} as const;

export interface ToolResult {
  [key: string]: unknown;
  content: { type: "text"; text: string }[];
  structuredContent?: Record<string, unknown>;
  isError?: boolean;
}

const fmtNum = (n: number): string => n.toLocaleString("en-US");

export function renderSearch(r: SearchOutput): string {
  const lines: string[] = [];
  const shown = r.results.length;
  lines.push(
    `Found ${fmtNum(r.total)} MCP server${r.total === 1 ? "" : "s"} on getmcpindex.com for "${r.query}"${r.total > shown ? ` (showing top ${shown})` : ""}${r.snapshot ? ` — snapshot ${r.snapshot}` : ""}.`,
  );
  if (r.note) lines.push(r.note);
  r.results.forEach((s, i) => {
    const facts = [s.transport, s.package_registries.join("+") || undefined, s.category, s.github_stars !== undefined ? `★${fmtNum(s.github_stars)}` : undefined].filter(Boolean);
    lines.push(`${i + 1}. ${s.title} — ${s.name}  [${facts.join(" · ")}]`);
    if (s.description) lines.push(`   ${s.description}`);
    lines.push(`   slug: ${s.slug}  ·  ${s.url}`);
  });
  if (shown > 0) lines.push('Next: get_install_command { slug, client } for a ready-to-paste command, or get_mcp_server { slug } for details.');
  return lines.join("\n");
}

export function renderServer(s: ServerDetail): string {
  const row = (k: string, v: unknown): string | undefined => (v === undefined || v === "" ? undefined : `${k}: ${v}`);
  return [
    `${s.title} (${s.name})`,
    s.description,
    row("URL", s.url),
    row("Transport", s.transport),
    row("Category", s.category),
    row("Version", s.version),
    row("Distribution", s.distribution.join(", ")),
    row("Remote endpoint", s.remote_url),
    row("Repository", s.repository),
    row("Website", s.website),
    row("License", s.license),
    row("GitHub stars", s.github_stars !== undefined ? fmtNum(s.github_stars) : undefined),
    row("npm downloads / week", s.npm_weekly_downloads !== undefined ? fmtNum(s.npm_weekly_downloads) : undefined),
    row("Registry updated", s.updated_at),
    row("Auth", s.auth.summary),
    row("Install snippets for", s.install_clients.join(", ")),
    s.install_hint,
    "Facts are publisher declarations from the official MCP registry; not a safety review or a tested availability check.",
  ]
    .filter((x): x is string => Boolean(x))
    .join("\n");
}

export function renderInstall(r: InstallOutput): string {
  const parts: string[] = [`${r.server.title} → ${r.client_label}`];
  for (const s of r.snippets) {
    const lang = s.kind === "json" ? "json" : s.kind === "toml" ? "toml" : s.kind === "shell" ? "sh" : "text";
    parts.push(`${s.label}${s.file && !s.label.includes(s.file) ? ` — ${s.file}` : ""}:\n\`\`\`${lang}\n${s.content}\n\`\`\``);
  }
  for (const n of r.notes) parts.push(`Note: ${n}`);
  parts.push(`Details: ${r.canonical_url}`);
  parts.push(r.disclaimer);
  return parts.join("\n\n");
}

function errorResult(e: unknown): ToolResult {
  const message = e instanceof IndexError ? e.message : "Unexpected error while contacting getmcpindex.com. Try again shortly.";
  const hint = e instanceof IndexError && (e.code === "not_found" || e.code === "invalid_slug") ? "" : "";
  return { isError: true, content: [{ type: "text", text: `${message}${hint}` }], structuredContent: { error: e instanceof IndexError ? e.code : "internal" } };
}

export function makeHandlers(client: IndexClient) {
  const wrap =
    <A>(fn: (a: A) => Promise<ToolResult>) =>
    async (args: A): Promise<ToolResult> => {
      try {
        return await fn(args);
      } catch (e) {
        return errorResult(e);
      }
    };
  return {
    search_mcp_servers: wrap(async (a: z.infer<typeof searchInput>) => {
      const r = await client.search(a);
      return { content: [{ type: "text", text: renderSearch(r) }], structuredContent: { ...r } };
    }),
    get_mcp_server: wrap(async (a: z.infer<typeof getServerInput>) => {
      const r = await client.getServer(a.slug);
      return { content: [{ type: "text", text: renderServer(r) }], structuredContent: { ...r } };
    }),
    get_install_command: wrap(async (a: z.infer<typeof installInput>) => {
      const r = await client.getInstall(a.slug, a.client);
      return { content: [{ type: "text", text: renderInstall(r) }], structuredContent: { ...r } };
    }),
  };
}

export { SLUG_RE };
