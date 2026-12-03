import { CATALOG_TIMEOUT_MS, CATALOG_TTL_MS, MAX_CATALOG_BYTES } from "./constants.js";
import { IndexError } from "./errors.js";
import type { SafeFetcher } from "./http.js";

/** One row of https://getmcpindex.com/data.json (the public catalog the site itself renders from). */
export interface CatalogRecord {
  name: string;
  title: string;
  slug: string;
  description: string;
  version?: string;
  transport: "Local" | "Remote" | "Unknown" | string;
  registries: string[];
  pkg_ids: Record<string, string>;
  repository?: string | null;
  website?: string | null;
  published_at?: string;
  updated_at?: string;
  category: string;
  rank?: number;
  stars?: number;
  is_new?: boolean;
}

export interface CatalogQuery {
  query: string;
  transport?: "local" | "remote";
  category?: string;
  preferRemote?: boolean;
  limit: number;
}

export interface CatalogHits {
  total: number;
  hits: CatalogRecord[];
  note?: string;
}

interface Indexed {
  rec: CatalogRecord;
  name: string;
  title: string;
  slug: string;
  desc: string;
  pkgs: string;
  extra: string;
  transport: string;
  cat: string;
  boost: number;
}

export const normaliseCategory = (s: string): string =>
  s
    .toLowerCase()
    .replace(/&|\band\b/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const tokens = (q: string): string[] => q.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);

export class Catalog {
  private rows: Indexed[] = [];
  private bySlug = new Map<string, CatalogRecord>();
  private categories: string[] = [];
  private loadedAt = 0;
  private inflight?: Promise<void>;
  snapshot?: string;

  constructor(private readonly fetcher: SafeFetcher, private readonly now: () => number = Date.now) {}

  get isLoaded(): boolean {
    return this.rows.length > 0;
  }

  /** Look a slug up without triggering a download. */
  peek(slug: string): CatalogRecord | undefined {
    return this.bySlug.get(slug);
  }

  async ensureLoaded(): Promise<void> {
    if (this.isLoaded && this.now() - this.loadedAt < CATALOG_TTL_MS) return;
    this.inflight ??= this.load().finally(() => {
      this.inflight = undefined;
    });
    try {
      await this.inflight;
    } catch (e) {
      if (this.isLoaded) return; // serve a stale snapshot rather than fail
      throw e;
    }
  }

  private async load(): Promise<void> {
    const { data } = await this.fetcher.getJson("/data.json", { maxBytes: MAX_CATALOG_BYTES, timeoutMs: CATALOG_TIMEOUT_MS });
    const d = data as { servers?: unknown; generated_date?: string; generated_at?: string; categories?: string[] } | null;
    if (!d || !Array.isArray(d.servers)) throw new IndexError("bad_content_type", "Unexpected catalog format from getmcpindex.com/data.json.");
    const rows: Indexed[] = [];
    const bySlug = new Map<string, CatalogRecord>();
    for (const raw of d.servers as CatalogRecord[]) {
      if (!raw || typeof raw.slug !== "string" || typeof raw.name !== "string") continue;
      const rec: CatalogRecord = { ...raw, description: raw.description ?? "", title: raw.title ?? raw.name, pkg_ids: raw.pkg_ids ?? {}, registries: raw.registries ?? [], category: raw.category ?? "Other" };
      bySlug.set(rec.slug, rec);
      const stars = typeof rec.stars === "number" ? rec.stars : 0;
      rows.push({
        rec,
        name: rec.name.toLowerCase(),
        title: rec.title.toLowerCase(),
        slug: rec.slug,
        desc: rec.description.toLowerCase(),
        pkgs: Object.values(rec.pkg_ids).join(" ").toLowerCase(),
        extra: `${rec.category} ${rec.repository ?? ""}`.toLowerCase(),
        transport: String(rec.transport).toLowerCase(),
        cat: normaliseCategory(rec.category),
        boost: Math.min(12, Math.log10(stars + 1) * 2.5),
      });
    }
    this.rows = rows;
    this.bySlug = bySlug;
    this.categories = Array.isArray(d.categories) ? d.categories : [...new Set(rows.map((r) => r.rec.category))].sort();
    this.snapshot = d.generated_date ?? d.generated_at?.slice(0, 10);
    this.loadedAt = this.now();
  }

  async search(q: CatalogQuery): Promise<CatalogHits> {
    await this.ensureLoaded();
    const toks = tokens(q.query);
    const phrase = q.query.trim().toLowerCase();
    if (toks.length === 0) return { total: 0, hits: [] };

    let catWanted: string | undefined;
    if (q.category) {
      catWanted = normaliseCategory(q.category);
      if (!this.categories.some((c) => normaliseCategory(c) === catWanted)) {
        return { total: 0, hits: [], note: `Unknown category "${q.category}". Valid categories: ${this.categories.join(", ")}.` };
      }
    }

    const scored: { s: number; r: Indexed }[] = [];
    for (const r of this.rows) {
      if (q.transport && r.transport !== q.transport) continue;
      if (catWanted && r.cat !== catWanted) continue;
      let s = 0;
      let all = true;
      for (const t of toks) {
        let m = 0;
        if (r.title.includes(t)) m += 10;
        if (r.name.includes(t)) m += 8;
        if (r.pkgs.includes(t)) m += 6;
        if (r.desc.includes(t)) m += 3;
        if (r.extra.includes(t)) m += 1;
        if (m === 0) {
          all = false;
          break;
        }
        s += m;
      }
      if (!all) continue;
      if (r.title === phrase) s += 100;
      else if (r.title.includes(phrase) || r.name.includes(phrase)) s += 40;
      if (r.name.split("/").pop() === phrase) s += 30;
      s += r.boost;
      if (q.preferRemote && r.transport === "remote") s += 15;
      scored.push({ s, r });
    }
    scored.sort((a, b) => b.s - a.s || (a.r.rec.rank ?? 1e9) - (b.r.rec.rank ?? 1e9) || a.r.slug.localeCompare(b.r.slug));
    return { total: scored.length, hits: scored.slice(0, q.limit).map((x) => x.r.rec) };
  }
}
