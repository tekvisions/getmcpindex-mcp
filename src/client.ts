import { BASE_URL, CLIENTS, CLIENT_LABELS, DEFAULT_LIMIT, DISCLAIMER, MAX_LIMIT, SLUG_RE, type McpClientName, type TransportName } from "./constants.js";
import { Catalog, type CatalogRecord } from "./catalog.js";
import { IndexError } from "./errors.js";
import { SafeFetcher } from "./http.js";
import { buildInstall, specFromPackages, type InstallResult } from "./install.js";
import { parseServerPage, type ParsedPage, type Snippet } from "./page.js";

export interface ServerSummary {
  slug: string;
  name: string;
  title: string;
  description: string;
  category: string;
  transport: "local" | "remote" | "unknown";
  package_registries: string[];
  github_stars?: number;
  registry_rank?: number;
  updated_at?: string;
  url: string;
}

export interface SearchParams {
  query: string;
  client?: McpClientName;
  transport?: TransportName;
  category?: string;
  limit?: number;
}
export interface SearchOutput {
  source: "api" | "catalog";
  query: string;
  total: number;
  snapshot?: string;
  note?: string;
  results: ServerSummary[];
}

export interface ServerDetail {
  slug: string;
  name: string;
  title: string;
  description: string;
  url: string;
  category?: string;
  transport?: "local" | "remote";
  version?: string;
  repository?: string;
  website?: string;
  license?: string;
  github_stars?: number;
  github_forks?: number;
  last_commit?: string;
  npm_weekly_downloads?: number;
  distribution: string[];
  packages?: Record<string, string>;
  remote_url?: string;
  auth: { http_headers: number; environment_variables: number; secrets: number; summary: string };
  published_at?: string;
  updated_at?: string;
  registry_rank?: number;
  install_clients: McpClientName[];
  install_hint: string;
  sources: ("page" | "catalog")[];
}

export interface InstallOutput {
  slug: string;
  client: McpClientName;
  client_label: string;
  server: { name: string; title: string; transport?: "local" | "remote" };
  source: "page" | "generated";
  snippets: Snippet[];
  notes: string[];
  canonical_url: string;
  disclaimer: string;
}

export const canonicalUrl = (slug: string): string => `${BASE_URL}/s/${slug}/`;

export function normaliseSlug(raw: string): string {
  const slug = String(raw ?? "").trim().replace(/\/+$/, "");
  if (!SLUG_RE.test(slug)) {
    throw new IndexError(
      "invalid_slug",
      `"${String(raw).slice(0, 80)}" is not a valid server slug. Slugs are lowercase letters, digits and hyphens (e.g. "io-github-microsoft-playwright-mcp"); find one with search_mcp_servers.`,
    );
  }
  return slug;
}

const asTransport = (v: unknown): "local" | "remote" | "unknown" => {
  const t = String(v ?? "").toLowerCase();
  return t === "local" || t === "remote" ? t : "unknown";
};
const trunc = (s: string, n = 280): string => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
const slugify = (name: string): string => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "server";

function fromRecord(r: CatalogRecord): ServerSummary {
  return {
    slug: r.slug,
    name: r.name,
    title: r.title,
    description: trunc(r.description ?? ""),
    category: r.category,
    transport: asTransport(r.transport),
    package_registries: r.registries ?? [],
    ...(typeof r.stars === "number" ? { github_stars: r.stars } : {}),
    ...(typeof r.rank === "number" ? { registry_rank: r.rank } : {}),
    ...(r.updated_at ? { updated_at: r.updated_at } : {}),
    url: canonicalUrl(r.slug),
  };
}

/** Tolerant reader for the (future) /api/search payload. Returns null if it doesn't look like search results. */
function fromApi(data: unknown): { total: number; results: ServerSummary[]; snapshot?: string } | null {
  if (!data || typeof data !== "object") return null;
  const d = data as Record<string, unknown>;
  const list = [d.results, d.servers, d.items, d.data].find(Array.isArray) as unknown[] | undefined;
  if (!list) return null;
  const results: ServerSummary[] = [];
  for (const it of list) {
    if (!it || typeof it !== "object") continue;
    const o = it as Record<string, unknown>;
    const name = typeof o.name === "string" ? o.name : undefined;
    const slug = typeof o.slug === "string" ? o.slug : name ? slugify(name) : undefined;
    if (!slug || !SLUG_RE.test(slug)) continue;
    results.push({
      slug,
      name: name ?? slug,
      title: typeof o.title === "string" ? o.title : (name ?? slug),
      description: trunc(typeof o.description === "string" ? o.description : ""),
      category: typeof o.category === "string" ? o.category : "Other",
      transport: asTransport(o.transport),
      package_registries: Array.isArray(o.registries) ? o.registries.filter((x): x is string => typeof x === "string") : [],
      ...(typeof o.stars === "number" ? { github_stars: o.stars } : typeof o.github_stars === "number" ? { github_stars: o.github_stars } : {}),
      ...(typeof o.rank === "number" ? { registry_rank: o.rank } : {}),
      ...(typeof o.updated_at === "string" ? { updated_at: o.updated_at } : {}),
      url: canonicalUrl(slug),
    });
  }
  const total = typeof d.total === "number" && d.total >= results.length ? d.total : results.length;
  const snapshot = typeof d.snapshot === "string" ? d.snapshot : undefined;
  return { total, results, snapshot };
}

function authSummary(a: ParsedPage["auth"]): string {
  const parts: string[] = [];
  if (a.environmentVariables) parts.push(`${a.environmentVariables} environment variable${a.environmentVariables === 1 ? "" : "s"}`);
  if (a.httpHeaders) parts.push(`${a.httpHeaders} HTTP header${a.httpHeaders === 1 ? "" : "s"}`);
  if (parts.length === 0) return "No credentials declared in the registry entry (a publisher declaration, not independently verified).";
  const secrets = a.secrets ? `, ${a.secrets} marked secret${a.secrets === 1 ? "" : "s"}` : "";
  return `Declares ${parts.join(" and ")}${secrets}; you will need to supply these when connecting.`;
}

function pageFromRecord(r: CatalogRecord): ParsedPage {
  return {
    title: r.title,
    registryName: r.name,
    version: r.version,
    description: r.description,
    repository: r.repository ?? undefined,
    website: r.website ?? undefined,
    category: r.category,
    publishedAt: r.published_at,
    updatedAt: r.updated_at,
    transport: asTransport(r.transport) === "unknown" ? undefined : (asTransport(r.transport) as "local" | "remote"),
    distribution: r.registries ?? [],
    stars: r.stars,
    auth: { httpHeaders: 0, environmentVariables: 0, secrets: 0 },
    snippets: [],
  };
}

export interface IndexClientOptions {
  fetcher?: SafeFetcher;
}

export class IndexClient {
  private readonly fetcher: SafeFetcher;
  private readonly catalog: Catalog;

  constructor(opts: IndexClientOptions = {}) {
    this.fetcher = opts.fetcher ?? new SafeFetcher();
    this.catalog = new Catalog(this.fetcher);
  }

  async search(p: SearchParams): Promise<SearchOutput> {
    const limit = Math.min(MAX_LIMIT, Math.max(1, Math.floor(p.limit ?? DEFAULT_LIMIT)));
    const qs = new URLSearchParams({ q: p.query });
    if (p.client) qs.set("client", p.client);
    if (p.transport) qs.set("transport", p.transport);
    if (p.category) qs.set("category", p.category);
    qs.set("limit", String(limit));

    // 1) The live search endpoint, when the site ships it.
    try {
      const { data } = await this.fetcher.getJson(`/api/search?${qs.toString()}`);
      const api = fromApi(data);
      if (api) return { source: "api", query: p.query, total: api.total, snapshot: api.snapshot, results: api.results.slice(0, limit) };
    } catch {
      /* not live yet (404/HTML) or transient: use the public catalog */
    }

    // 2) The public catalog the site itself renders from.
    try {
      const hits = await this.catalog.search({
        query: p.query,
        transport: p.transport,
        category: p.category,
        preferRemote: p.client === "chatgpt",
        limit,
      });
      return {
        source: "catalog",
        query: p.query,
        total: hits.total,
        snapshot: this.catalog.snapshot,
        ...(hits.note ? { note: hits.note } : {}),
        results: hits.hits.map(fromRecord),
      };
    } catch (e) {
      throw new IndexError("unavailable", `getmcpindex.com search is unavailable right now (${(e as Error).message}). Try again shortly or browse ${BASE_URL}/.`);
    }
  }

  /** Page first (authoritative, lightweight); the 25 MB catalog is only used when the page cannot be read. */
  private async loadServer(slug: string): Promise<{ page: ParsedPage; rec?: CatalogRecord; sources: ("page" | "catalog")[] }> {
    try {
      const res = await this.fetcher.getText(`/s/${slug}`, { accept: "text/html" });
      const page = parseServerPage(res.text);
      if (!page.registryName && !page.title && page.snippets.length === 0) throw new IndexError("not_found", `No server page for "${slug}".`);
      return { page, rec: this.catalog.peek(slug), sources: ["page"] };
    } catch (e) {
      if (e instanceof IndexError && e.code === "not_found") {
        throw new IndexError("not_found", `No server with slug "${slug}" is listed on getmcpindex.com. Use search_mcp_servers to find the right slug.`, 404);
      }
      try {
        await this.catalog.ensureLoaded();
        const rec = this.catalog.peek(slug);
        if (rec) return { page: pageFromRecord(rec), rec, sources: ["catalog"] };
      } catch {
        /* fall through to the original error */
      }
      throw e instanceof IndexError ? e : new IndexError("unavailable", String((e as Error).message));
    }
  }

  async getServer(rawSlug: string): Promise<ServerDetail> {
    const slug = normaliseSlug(rawSlug);
    const { page, rec, sources } = await this.loadServer(slug);
    const installable = CLIENTS.filter((c) => buildInstall(c, slug, page, rec ? specFromPackages(rec.pkg_ids) : null) !== null);
    const name = page.registryName ?? rec?.name ?? slug;
    return {
      slug,
      name,
      title: page.title ?? rec?.title ?? name,
      description: page.description ?? rec?.description ?? "",
      url: canonicalUrl(slug),
      category: page.category ?? rec?.category,
      transport: page.transport,
      version: page.version ?? rec?.version,
      repository: page.repository ?? rec?.repository ?? undefined,
      website: page.website ?? rec?.website ?? undefined,
      license: page.license,
      github_stars: page.stars ?? rec?.stars,
      github_forks: page.forks,
      last_commit: page.lastCommit,
      npm_weekly_downloads: page.npmWeekly,
      distribution: page.distribution.length ? page.distribution : (rec?.registries ?? []),
      ...(rec && Object.keys(rec.pkg_ids).length ? { packages: rec.pkg_ids } : {}),
      remote_url: page.remoteUrl,
      auth: {
        http_headers: page.auth.httpHeaders,
        environment_variables: page.auth.environmentVariables,
        secrets: page.auth.secrets,
        summary: sources.includes("page") ? authSummary(page.auth) : "Credential requirements unknown from the catalog snapshot; check the server page.",
      },
      published_at: page.publishedAt ?? rec?.published_at,
      updated_at: page.updatedAt ?? rec?.updated_at,
      registry_rank: rec?.rank,
      install_clients: installable,
      install_hint: `Call get_install_command with slug "${slug}" and one of: ${CLIENTS.join(", ")}.`,
      sources,
    };
  }

  async getInstall(rawSlug: string, client: McpClientName): Promise<InstallOutput> {
    const slug = normaliseSlug(rawSlug);
    if (!CLIENTS.includes(client)) throw new IndexError("invalid_slug", `Unsupported client "${client}". Use one of: ${CLIENTS.join(", ")}.`);
    const { page, rec } = await this.loadServer(slug);
    const result: InstallResult | null = buildInstall(client, slug, page, rec ? specFromPackages(rec.pkg_ids) : null);
    if (!result) {
      throw new IndexError(
        "no_install",
        `${page.title ?? slug} does not declare an npm/PyPI/Docker package or a remote endpoint that can be turned into a ${CLIENT_LABELS[client]} command (distribution: ${page.distribution.join(", ") || "unknown"}). See ${canonicalUrl(slug)} and its source repository.`,
      );
    }
    return {
      slug,
      client,
      client_label: CLIENT_LABELS[client],
      server: { name: page.registryName ?? slug, title: page.title ?? slug, ...(page.transport ? { transport: page.transport } : {}) },
      source: result.source,
      snippets: result.snippets,
      notes: result.notes,
      canonical_url: canonicalUrl(slug),
      disclaimer: DISCLAIMER,
    };
  }
}
