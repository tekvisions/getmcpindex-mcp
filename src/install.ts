import type { McpClientName } from "./constants.js";
import type { ParsedPage, Snippet } from "./page.js";

export type InstallSpec =
  | { kind: "npx"; pkg: string }
  | { kind: "uvx"; pkg: string }
  | { kind: "docker"; image: string }
  | { kind: "remote"; url: string };

export interface InstallResult {
  client: McpClientName;
  source: "page" | "generated";
  snippets: Snippet[];
  notes: string[];
}

const NPM_RE = /^(?:@[a-z0-9][a-z0-9._~-]*\/)?[a-z0-9][a-z0-9._~-]*(?:@[A-Za-z0-9._+-]+)?$/i;
const PYPI_RE = /^[A-Za-z0-9][A-Za-z0-9._-]*(?:==[A-Za-z0-9._+-]+)?$/;
const OCI_RE = /^[a-z0-9][a-z0-9._\-/:@]*$/i;
const URL_RE = /^https?:\/\/[^\s'"`$;&|<>\\]+$/;

/** Turn a registry package map ({npm, pypi, oci, ...}) into something we can safely put in a shell snippet. */
export function specFromPackages(pkgs: Record<string, string | undefined>): InstallSpec | null {
  if (pkgs.npm && NPM_RE.test(pkgs.npm)) return { kind: "npx", pkg: pkgs.npm };
  if (pkgs.pypi && PYPI_RE.test(pkgs.pypi)) return { kind: "uvx", pkg: pkgs.pypi };
  if (pkgs.oci && OCI_RE.test(pkgs.oci)) return { kind: "docker", image: pkgs.oci };
  return null;
}

function specFromInstallLine(line: string | undefined): InstallSpec | null {
  if (!line) return null;
  const m = /^(npx -y|uvx|docker run -i --rm) (\S+)$/.exec(line.trim());
  if (!m) return null;
  return specFromPackages(m[1] === "npx -y" ? { npm: m[2] } : m[1] === "uvx" ? { pypi: m[2] } : { oci: m[2] });
}

/** Short, CLI-safe server key, e.g. "io.github.microsoft/playwright-mcp" -> "playwright-mcp". */
export function shortName(nameOrSlug: string): string {
  const last = nameOrSlug.split("/").pop() ?? nameOrSlug;
  const clean = last.toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "");
  return clean || "mcp-server";
}

function command(spec: Exclude<InstallSpec, { kind: "remote" }>): string[] {
  switch (spec.kind) {
    case "npx":
      return ["npx", "-y", spec.pkg];
    case "uvx":
      return ["uvx", spec.pkg];
    case "docker":
      return ["docker", "run", "-i", "--rm", spec.image];
  }
}

const CURSOR_FILE = ".cursor/mcp.json (project) or ~/.cursor/mcp.json (global)";
const DESKTOP_FILE = "claude_desktop_config.json (Claude Desktop → Settings → Developer → Edit Config)";

export function generateInstall(client: McpClientName, name: string, spec: InstallSpec): InstallResult | null {
  const key = shortName(name);
  if (spec.kind === "remote" && !URL_RE.test(spec.url)) return null;
  const notes: string[] = [];
  const out = (snippets: Snippet[]): InstallResult => ({ client, source: "generated", snippets, notes });
  const isRemote = spec.kind === "remote";
  const cmd = isRemote ? [] : command(spec);
  const [bin, ...args] = cmd;

  switch (client) {
    case "claude-code":
      return out([
        {
          label: "Claude Code",
          kind: "shell",
          content: isRemote
            ? `claude mcp add --transport http ${key} ${spec.url}`
            : `claude mcp add --transport stdio ${key} -- ${cmd.join(" ")}`,
        },
      ]);
    case "cursor":
    case "claude-desktop": {
      let entry: Record<string, unknown>;
      if (isRemote) {
        if (client === "cursor") entry = { url: spec.url };
        else {
          entry = { command: "npx", args: ["-y", "mcp-remote", spec.url] };
          notes.push("Claude Desktop reaches remote servers through the mcp-remote bridge (or add it as a Connector in Settings).");
        }
      } else entry = { command: bin, args };
      return out([
        {
          label: client === "cursor" ? "Cursor (mcpServers JSON)" : "Claude Desktop (mcpServers JSON)",
          kind: "json",
          content: JSON.stringify({ mcpServers: { [key]: entry } }, null, 2),
          file: client === "cursor" ? CURSOR_FILE : DESKTOP_FILE,
        },
      ]);
    }
    case "codex": {
      const toml = isRemote
        ? `[mcp_servers.${key}]\nurl = "${spec.url}"`
        : `[mcp_servers.${key}]\ncommand = "${bin}"\nargs = [${args.map((a) => JSON.stringify(a)).join(", ")}]`;
      const snippets: Snippet[] = [];
      if (!isRemote) snippets.push({ label: "Codex CLI", kind: "shell", content: `codex mcp add ${key} -- ${cmd.join(" ")}` });
      snippets.push({ label: "Codex (~/.codex/config.toml)", kind: "toml", content: toml, file: "~/.codex/config.toml" });
      return out(snippets);
    }
    case "gemini":
      return out([
        {
          label: "Gemini CLI",
          kind: "shell",
          content: isRemote ? `gemini mcp add --transport http ${key} ${spec.url}` : `gemini mcp add ${key} ${cmd.join(" ")}`,
        },
      ]);
    case "chatgpt":
      return out([
        {
          label: "ChatGPT",
          kind: "instructions",
          content: isRemote
            ? `Settings → MCP servers → Add server\nName: ${key}\nType: Streamable HTTP\nURL: ${spec.url}\nSave, then Restart (Authenticate if it asks you to sign in).`
            : `Settings → MCP servers → Add server\nName: ${key}\nType: STDIO\nCommand: ${cmd.join(" ")}\nSave, then Restart.`,
        },
      ]);
  }
}

function fromPage(client: McpClientName, page: ParsedPage): Snippet[] {
  const by = (pred: (s: Snippet) => boolean): Snippet[] => page.snippets.filter(pred);
  switch (client) {
    case "claude-code":
      return by((s) => s.label === "Claude Code");
    case "cursor":
      return by((s) => /^(Claude Desktop \/ )?Cursor/i.test(s.label) && s.kind === "json").map((s) => ({ ...s, file: s.file ?? CURSOR_FILE }));
    case "claude-desktop": {
      const direct = by((s) => /^Claude Desktop/i.test(s.label) && s.kind === "json");
      return direct.map((s) => ({ ...s, file: s.file ?? DESKTOP_FILE }));
    }
    case "codex":
      return by((s) => /^Codex/i.test(s.label));
    case "gemini":
      return by((s) => /^Gemini/i.test(s.label));
    case "chatgpt":
      return by((s) => /^ChatGPT/i.test(s.label));
  }
}

/**
 * Prefer the snippets getmcpindex.com publishes for this exact server (page);
 * otherwise generate equivalent ones from the declared package or remote endpoint.
 */
export function buildInstall(
  client: McpClientName,
  slug: string,
  page: ParsedPage,
  fallbackSpec?: InstallSpec | null,
): InstallResult | null {
  const snippets = fromPage(client, page);
  if (snippets.length > 0) return { client, source: "page", snippets, notes: [] };

  const spec: InstallSpec | null =
    (page.remoteUrl ? { kind: "remote", url: page.remoteUrl } : null) ?? fallbackSpec ?? specFromInstallLine(page.packageInstall);
  if (!spec) return null;
  return generateInstall(client, page.registryName ?? slug, spec);
}
