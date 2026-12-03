/**
 * Parser for server detail pages on getmcpindex.com (/s/<slug>).
 * Pure string work, no DOM and no I/O. Tolerant: anything missing is simply left undefined.
 */

export type SnippetKind = "shell" | "json" | "toml" | "instructions";

export interface Snippet {
  label: string;
  kind: SnippetKind;
  content: string;
  file?: string;
}

export interface DeclaredAuth {
  httpHeaders: number;
  environmentVariables: number;
  secrets: number;
}

export interface ParsedPage {
  title?: string;
  registryName?: string;
  version?: string;
  description?: string;
  repository?: string;
  website?: string;
  category?: string;
  publishedAt?: string;
  updatedAt?: string;
  transport?: "local" | "remote";
  distribution: string[];
  npmWeekly?: number;
  stars?: number;
  forks?: number;
  license?: string;
  lastCommit?: string;
  auth: DeclaredAuth;
  packageInstall?: string;
  remoteUrl?: string;
  snippets: Snippet[];
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === "#") {
      const code = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : m;
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

const stripTags = (s: string): string => decodeEntities(s.replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
const num = (s: string | undefined): number | undefined => {
  if (!s) return undefined;
  const n = Number(s.replace(/[,\s]/g, ""));
  return Number.isFinite(n) ? n : undefined;
};

function jsonLdNodes(html: string): Record<string, unknown>[] {
  const out: Record<string, unknown>[] = [];
  for (const m of html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const v = JSON.parse(m[1]!);
      for (const n of Array.isArray(v) ? v : [v]) if (n && typeof n === "object") out.push(n as Record<string, unknown>);
    } catch {
      /* ignore malformed block */
    }
  }
  return out;
}

const str = (v: unknown): string | undefined => (typeof v === "string" && v ? v : undefined);

function classify(label: string, content: string): { kind: SnippetKind; file?: string } {
  const file = /\(([^)]*\.(?:toml|json))\)/.exec(label)?.[1];
  if (/^ChatGPT/i.test(label)) return { kind: "instructions" };
  if (file?.endsWith(".toml") || /^\[[\w.-]+\]/.test(content)) return { kind: "toml", file };
  if (/json/i.test(label) || file?.endsWith(".json") || /^\s*[{[]/.test(content)) return { kind: "json", file };
  return { kind: "shell" };
}

export function parseServerPage(html: string): ParsedPage {
  const page: ParsedPage = { distribution: [], auth: { httpHeaders: 0, environmentVariables: 0, secrets: 0 }, snippets: [] };

  const app = jsonLdNodes(html).find((n) => n["@type"] === "SoftwareApplication");
  if (app) {
    page.title = str(app.name);
    page.registryName = str(app.identifier);
    page.version = str(app.softwareVersion);
    page.description = str(app.description);
    page.repository = str(app.codeRepository);
    page.category = str(app.applicationSubCategory);
    page.publishedAt = str(app.datePublished);
    page.updatedAt = str(app.dateModified);
    const same = app.sameAs;
    page.website = Array.isArray(same) ? str(same[0]) : str(same);
  }
  if (!page.title) {
    const h1 = /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html);
    if (h1) page.title = stripTags(h1[1]!.replace(/<span class="new">[\s\S]*?<\/span>/i, ""));
  }

  const cell = (name: string): string | undefined => {
    const m = new RegExp(`<span>${name}</span><b>([\\s\\S]*?)</b></div>`, "i").exec(html);
    return m ? stripTags(m[1]!) : undefined;
  };
  const transport = cell("Transport")?.toLowerCase();
  if (transport === "local" || transport === "remote") page.transport = transport;
  const dist = /<div class="cell reg"><span>Distribution<\/span><b>([\s\S]*?)<\/b><\/div>/i.exec(html);
  if (dist) page.distribution = [...dist[1]!.matchAll(/<span>([^<]+)<\/span>/g)].map((m) => decodeEntities(m[1]!.trim()));

  const stat = (re: RegExp): string | undefined => re.exec(html)?.[1];
  page.stars = num(stat(/<span class="stat"><b>([\d,]+)<\/b> GitHub stars?<\/span>/i));
  page.forks = num(stat(/<span class="stat"><b>([\d,]+)<\/b> forks?<\/span>/i));
  page.npmWeekly = num(stat(/<span class="stat"><b>([\d,]+)<\/b> npm downloads \/ week<\/span>/i));
  page.license = stat(/<span class="stat">License <b>([^<]+)<\/b><\/span>/i);
  page.lastCommit = stat(/<span class="stat">Last commit <b>([^<]+)<\/b><\/span>/i);

  const lede = /<p class="d-lede"[^>]*>([\s\S]*?)<\/p>/i.exec(html);
  if (lede) {
    const text = stripTags(lede[1]!);
    const decl = /It declares ([^.]*)\./i.exec(text)?.[1] ?? "";
    page.auth.environmentVariables = num(/(\d[\d,]*) environment variables?/i.exec(decl)?.[1]) ?? 0;
    page.auth.httpHeaders = num(/(\d[\d,]*) HTTP headers?/i.exec(decl)?.[1]) ?? 0;
    page.auth.secrets = num(/(\d[\d,]*) marked secrets?/i.exec(decl)?.[1]) ?? 0;
  }

  const inst = /<span class="run-label">Install[^<]*<\/span><span class="run-verb">[^<]*<\/span><\/div><pre class="code" data-copy="([^"]*)"/i.exec(html);
  if (inst) page.packageInstall = decodeEntities(inst[1]!);

  for (const m of html.matchAll(/<span class="run-label">([^<]*)<\/span><\/div><pre class="code" data-copy="([^"]*)"/gi)) {
    const label = decodeEntities(m[1]!).trim();
    if (!label || /^markdown$/i.test(label)) continue;
    const content = decodeEntities(m[2]!);
    page.snippets.push({ label, content, ...classify(label, content) });
  }

  const cc = page.snippets.find((s) => s.label === "Claude Code")?.content;
  const gpt = page.snippets.find((s) => s.label === "ChatGPT")?.content;
  const viaCc = cc && /--transport\s+(?:http|sse)\b/.test(cc) ? /(https?:\/\/[^\s"']+)/.exec(cc)?.[1] : undefined;
  const viaGpt = gpt && /Type:\s*(?:Streamable HTTP|SSE)/i.test(gpt) ? /URL:\s*(https?:\/\/\S+)/i.exec(gpt)?.[1] : undefined;
  page.remoteUrl = viaCc ?? viaGpt;

  return page;
}
