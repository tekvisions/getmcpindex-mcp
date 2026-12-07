# Awesome-list and directory submissions for `getmcpindex-mcp`

Drafts only. **Nothing here has been submitted, published, forked, or posted.** Rechecked against live
[getmcpindex.com](https://getmcpindex.com) and each target's current README / CONTRIBUTING / submit page on
**2026-12-06, 9:15 PM PT**. Re-check the target section (lists change daily) just before opening any PR.

Checked tonight and **not listed anywhere yet:** npm `getmcpindex-mcp` (404), GitHub `tekvisions/getmcpindex-mcp` (404),
official MCP Registry search (0 hits), and a scan of all six awesome-list READMEs.

## Live site, tonight

The Concept D redesign is live. Home title is "Searchable Official MCP Registry".
[`/best-mcp-servers/`](https://getmcpindex.com/best-mcp-servers/), [`/ai/`](https://getmcpindex.com/ai/),
the five AI-app hubs, and **`/api/search`** all return HTTP 200. Snapshot **2026-12-06 18:18 UTC**:
**36,441** listed servers (of 86,689 registry records). Search API shape:

```json
{ "q": "playwright", "total": 39, "servers": [{ "slug", "name", "title", "description", "category", "transport", "npm_weekly", "url" }] }
```

`getmcpindex-mcp` already understands the `servers` key. Live `search_mcp_servers` for `"playwright"` hits this
API (not the 25 MB catalog fallback) and ranks `io-github-microsoft-playwright-mcp` first.

[`/ai/`](https://getmcpindex.com/ai/) has no Glama mention and no `getmcpindex-mcp` mention yet. Add those
backlinks in a follow-up site PR **before** the remote awesome-list submissions (see prerequisite 6).

## Prerequisites (none of these are done yet)

| # | Prerequisite | Needed by |
| --- | --- | --- |
| 1 | Public GitHub repo `tekvisions/getmcpindex-mcp` exists, README as in this folder, not archived, MIT LICENSE present | Official Registry namespace, Glama servers, mcp.so, mcpservers.org, all stdio awesome-list PRs |
| 2 | `npm publish` done: `npx -y getmcpindex-mcp` works from a clean machine | Official Registry (package-based publish), and every listing that tells people to run `npx` |
| 3 | Official MCP Registry publish (`mcp-publisher login github && mcp-publisher publish`) under `io.github.tekvisions/getmcpindex-mcp` | PulseMCP auto-import; cited by modelcontextprotocol/servers instead of a README listing; listed as "do this first" by several directories |
| 4 | Listed on **Glama servers** (<https://glama.ai/mcp/servers> → Add MCP Server) so the README badge resolves | `punkpeye/awesome-mcp-servers` (backlink is checked before merge) |
| 5 | Remote build deployed at a public HTTPS URL (assumed `https://mcp.getmcpindex.com/mcp`; use `Dockerfile`) and listed as a **Glama connector** (<https://glama.ai/mcp/connectors> → Add Server → Hosted endpoint) | `punkpeye/awesome-remote-mcp-servers`, `jaw9c/awesome-remote-mcp-servers` |
| 6 | `getmcpindex.com` links to the Glama **connector** page (recommended: a short "MCP server" block on [`/ai/`](https://getmcpindex.com/ai/) or the footer). A GitHub README or the Glama page itself does **not** count | `punkpeye/awesome-remote-mcp-servers` |
| 7 | The GitHub account opening the PR has **starred** `punkpeye/awesome-remote-mcp-servers` | that one PR only |

Recommended order once Niko says go: **repo → npm → official Registry → Glama servers → stdio awesome lists and directory forms → (later) remote URL + Glama connector + site backlink → remote awesome lists.** PulseMCP is paused and should be left to import the Registry entry. Smithery has no self-serve form. Do **not** PR `modelcontextprotocol/servers`.

Replace `tekvisions/getmcpindex-mcp` below if the repo ends up under a different owner. `NAMESPACE/NAME` in Glama connector badges is a placeholder until Glama assigns one. Suggested GitHub workflow (only after explicit yes):

```bash
gh repo fork <upstream> --clone && cd <repo> && git checkout -b add-getmcpindex-mcp
# make the edit shown below, then
git commit -am "<commit message>" && git push -u origin add-getmcpindex-mcp
gh pr create --repo <upstream> --title "<PR title>" --body-file pr-body.md
```

---

## Ranked submissions

Ranked by expected discovery value, then by how realistic a clean accept is. Counts and rules checked 2026-12-06.

---

### 1. Official MCP Registry — `registry.modelcontextprotocol.io` (do this first)

Not a GitHub PR. This is the vendor-neutral upstream. The `modelcontextprotocol/servers` README now tells authors to publish here instead of listing third-party servers. PulseMCP says it will pick Registry entries up automatically when submissions reopen. The registry is **in preview** (breaking changes or data resets are possible).

**How (from the current quickstart):** after the GitHub repo exists and the npm package is published, with `mcpName` already set to `io.github.tekvisions/getmcpindex-mcp` in `package.json` and `server.json` already valid against the 2025-12-11 schema:

```bash
# install: brew install mcp-publisher   # or the official release binary
mcp-publisher login github
mcp-publisher validate
mcp-publisher publish
```

Browse afterwards at <https://registry.modelcontextprotocol.io/>. Namespace auth is GitHub for `io.github.tekvisions/…`, so the publishing GitHub user must control the `tekvisions` org or repo. The Registry does not host the tarball; **npm must be published first**. A public `remotes` URL can be added in a later version once the Streamable HTTP endpoint is live (see `PUBLISHING.md`).

**PR title / body / diff:** none — this is a CLI publish. Draft listing metadata is already in `server.json`.

**Prerequisites:** 1 (GitHub repo) and 2 (npm publish).

---

### 2. Glama — open-source server listing (`glama.ai/mcp/servers`)

A form, not a PR. Required to unlock the punkpeye stdio list (they check the badge / backlink before merge). FAQ tonight: on <https://glama.ai/mcp/servers> click **Add MCP Server**, sign in with GitHub (write/admin access to the repo is verified), and provide:

- GitHub repository URL: `https://github.com/tekvisions/getmcpindex-mcp`
- Display name: `getmcpindex`
- Short description: `Read-only search over 36,000+ active MCP servers from the official registry, with install commands for Claude Code, Cursor, Codex, ChatGPT, Claude Desktop and Gemini CLI.`

Most submissions are indexed in minutes. Then claim the listing if needed (`glama.json` in the repo root if an organization owns it), keep the README badge, and add a short "Try it on Glama" section so users can inspect tools and open [MCP Inspector](https://glama.ai/mcp/inspector). Badge URL to confirm after listing:

```markdown
[![tekvisions/getmcpindex-mcp MCP server](https://glama.ai/mcp/servers/tekvisions/getmcpindex-mcp/badges/score.svg)](https://glama.ai/mcp/servers/tekvisions/getmcpindex-mcp)
```

**Prerequisites:** 1 (public GitHub repo). npm (2) is strongly recommended so the install command Glama shows actually works, but the form itself asks for the repo.

---

### 3. `punkpeye/awesome-mcp-servers` — 98,890 stars, last push 2026-12-03, **active**

Rules (CONTRIBUTING.md, unchanged in substance): public GitHub repo you install and run yourself; one server per line; **alphabetical order within the category**; **PR must include a backlink to your [glama.ai/mcp/servers](https://glama.ai/mcp/servers) listing** (README badge counts; note the URL in the PR body). Remote-only servers go to the other list.

**Caveat, 2026-12-06:** CONTRIBUTING still requires alphabetical order, but the live Search section is no longer strictly alpha (303 entries, many newest-first at the top). Place it alphabetically by `owner/repo` and mention the neighbors in the PR. Re-check just before opening.

**File:** `README.md` · **Section:** `### 🔎 <a name="search"></a>Search & Data Extraction`
**Placement:** alphabetically between `TechMap/mcp.techmap.io` and `telly6/searchpin`.
(Fallback if a maintainer prefers it: `### 🔗 Aggregators`, alphabetically near `team886/findagent-mcp` / `thebrierfox/the-stall`.)

**Diff line:**

```diff
+- [tekvisions/getmcpindex-mcp](https://github.com/tekvisions/getmcpindex-mcp) [![tekvisions/getmcpindex-mcp MCP server](https://glama.ai/mcp/servers/tekvisions/getmcpindex-mcp/badges/score.svg)](https://glama.ai/mcp/servers/tekvisions/getmcpindex-mcp) 📇 ☁️ 🍎 🪟 🐧 - Read-only search over 36,000+ active MCP servers from the official registry, with ready-to-paste install commands for Claude Code, Cursor, Codex, ChatGPT, Claude Desktop and Gemini CLI.
```

(Legend: 📇 TypeScript, ☁️ queries a cloud service, 🍎 🪟 🐧 cross-platform.)

**Commit:** `Add tekvisions/getmcpindex-mcp`
**PR title:** `Add tekvisions/getmcpindex-mcp`
**PR body:**

```markdown
Adds **getmcpindex-mcp** to *Search & Data Extraction*.

- What it does: a read-only MCP server (3 tools: `search_mcp_servers`, `get_mcp_server`, `get_install_command`) over the
  getmcpindex.com catalog of 36,000+ active servers from the official MCP registry, returning ready-to-paste install
  commands for Claude Code, Cursor, Codex, ChatGPT, Claude Desktop and Gemini CLI.
- Repo: https://github.com/tekvisions/getmcpindex-mcp (MIT, TypeScript, `npx -y getmcpindex-mcp`)
- Site: https://getmcpindex.com (searchable official MCP registry; /best-mcp-servers and /api/search are live)
- Safety: strictly read-only; only ever contacts https://getmcpindex.com; no filesystem writes or process spawning.
- **Glama backlink:** the repository README links to and embeds the badge for https://glama.ai/mcp/servers/tekvisions/getmcpindex-mcp
- Placement: alphabetical by owner/repo between TechMap/mcp.techmap.io and telly6/searchpin (the live section is no longer strictly sorted; happy to move it).
```

**Prerequisites:** 1 (repo), 2 (npm, so the implied install works), 4 (Glama servers listing + badge).

---

### 4. mcp.so — directory form (`https://mcp.so/submit`)

Active tonight. Types include MCP servers (GitHub repository) and remote MCP servers (hosted URL). **Repository URL is required.** Free listings are reviewed (no timeframe stated). A **$39 one-time** option publishes immediately without review, with a verified badge, featured/priority placement and a dofollow link. Do **not** pay unless Niko explicitly approves the $39.

**Draft form values (free submission):**

- Repository URL: `https://github.com/tekvisions/getmcpindex-mcp`
- Name: `getmcpindex-mcp`

**Prerequisites:** 1 (GitHub repo). npm (2) is strongly recommended so the install configs mcp.so generates are real.

---

### 5. mcpservers.org — directory form (`https://mcpservers.org/submit`)

Active tonight, separate from mcp.so. Fields:

- Server Name: `getmcpindex`
- Category: `Search` (available in the dropdown)
- Short Description: `Read-only search over 36,000+ active MCP servers from the official registry, with install commands for Claude Code, Cursor, Codex, ChatGPT, Claude Desktop and Gemini CLI.`
- Repository, Website or Documentation: `https://github.com/tekvisions/getmcpindex-mcp`
- Official MCP Registry Name (optional): `io.github.tekvisions/getmcpindex-mcp` (fill this **after** the Registry publish)
- This server supports remote connections: leave unchecked until the public HTTPS endpoint is live
- Contact Email: Niko's publishing email
- Submission plan: **Free** (review within 2 weeks). Premium is $39 for 24-hour review, official badge, search priority and a dofollow link — do not pay unless Niko approves.

**Prerequisites:** 1 (repo). Registry name field is stronger after 3. npm (2) recommended.

---

### 6. `MobinX/awesome-mcp-list` — 926 stars, last push 2026-12-04, **active**

Rules (CONTRIBUTING.md, still current): public GitHub repo required (website-only endpoints are rejected); **exactly one new bullet** in `README.md`; three spaces after `-`; bold linked `owner/repo`; stars badge for the same repo; one-sentence description; PR title `Add owner/repo to <Category>`. Alphabetical order is **not** required in tonight's CONTRIBUTING, but placing it alphabetically is still the tidy choice.

**File:** `README.md` · **Section:** `### 🔎 Search`
**Placement:** alphabetically between `sweesama/readgzh` and `tivrin/tivrin-mcp-server` (127 entries; the live section is not strictly sorted — re-check).

**Diff line:**

```diff
+-   **[tekvisions/getmcpindex-mcp](https://github.com/tekvisions/getmcpindex-mcp)** [![GitHub stars](https://img.shields.io/github/stars/tekvisions/getmcpindex-mcp?style=social)](https://github.com/tekvisions/getmcpindex-mcp): Read-only search over 36,000+ active MCP servers from the official registry, with ready-to-paste install commands for Claude Code, Cursor, Codex, ChatGPT, Claude Desktop and Gemini CLI.
```

**Commit:** `Add tekvisions/getmcpindex-mcp to Search`
**PR title:** `Add tekvisions/getmcpindex-mcp to Search`
**PR body:**

```markdown
- What it does: read-only MCP server (search, details, install commands) over the getmcpindex.com catalog of 36,000+ active servers from the official MCP registry.
- Repo: https://github.com/tekvisions/getmcpindex-mcp
- Category: Search

Checklist: public repo, not archived · exact format · not already listed · one concise sentence · diff is a single new bullet.
```

**Prerequisites:** 1 (public GitHub repo). npm (2) recommended so a clone-and-run reader can `npx` it.

---

### 7. `TensorBlock/awesome-mcp-servers` — 1,249 stars, last push 2026-12-07 04:33 UTC, **very active**

No CONTRIBUTING.md. README "Add or Improve an Entry" tonight: one markdown bullet in the best `docs/*.md` page; `Install:` suffix encouraged. Alternative: the [Add MCP server issue form](https://github.com/TensorBlock/awesome-mcp-servers/issues/new?template=add-mcp-server.yml). Their own product is called "MCP Index", so the name below is **`getmcpindex-mcp`** (never just "MCP Index").

**File:** `docs/search.md` (510 entries). The live page is effectively newest-first (not alphabetical). Place the new bullet just after the intro paragraph, which matches current practice; or alphabetically near `getwork.dev` if a reviewer prefers that.

**Diff:**

```diff
+- [getmcpindex-mcp](https://github.com/tekvisions/getmcpindex-mcp): Read-only MCP server that searches getmcpindex.com's catalog of 36,000+ active servers from the official MCP registry, shows transport, auth and package details, and returns ready-to-paste install commands for Claude Code, Cursor, Codex, ChatGPT, Claude Desktop and Gemini CLI. Transport: stdio (Streamable HTTP build available). Auth: none. License: MIT. Install: `npx -y getmcpindex-mcp`.
+
```

**Commit / PR title:** `Add getmcpindex-mcp to Search`
**PR body:**

```markdown
Adds **getmcpindex-mcp**, a read-only MCP server for searching getmcpindex.com's 36,000+ server catalog and getting install commands.

- Repo: https://github.com/tekvisions/getmcpindex-mcp (MIT)
- Install: `npx -y getmcpindex-mcp` · Transport: stdio (+ Streamable HTTP) · Auth: none
- Tools: `search_mcp_servers`, `get_mcp_server`, `get_install_command` (all read-only)
- Clients: Claude Code, Cursor, Codex, ChatGPT, Claude Desktop, Gemini CLI
- Category: Search (`docs/search.md`). Checked for duplicates by URL and name. Named getmcpindex-mcp on purpose, to stay distinct from TensorBlock MCP Index.
```

**Prerequisites:** 1 (repo) and 2 (npm, because the bullet includes `Install: npx -y getmcpindex-mcp`).

---

### 8. `YuzeHao2023/Awesome-MCP-Servers` — 1,098 stars, last push 2026-11-13, **active but slower**

No CONTRIBUTING.md. Entries are `- Name — URL` with an optional ` — description`. The Search & Web section is not alphabetical (classic reference servers first). Not already listed.

**File:** `README.md` · **Section:** `## Category: Search & Web (🔍)`
**Placement:** after `Naver Search MCP`, before the closing "Scrapeless and many web-scraping-focused MCP servers are listed in Community Servers." line.

**Diff line:**

```diff
+- getmcpindex-mcp — https://github.com/tekvisions/getmcpindex-mcp — Read-only search over 36,000+ active MCP servers from the official registry, with install commands for Claude Code, Cursor, Codex, ChatGPT, Claude Desktop and Gemini CLI.
```

**Commit / PR title:** `Add getmcpindex-mcp (Search & Web)`
**PR body:**

```markdown
Adds getmcpindex-mcp (MIT, TypeScript, `npx -y getmcpindex-mcp`) to *Search & Web*: a read-only MCP server that searches the
getmcpindex.com catalog of 36,000+ active MCP servers and returns ready-to-paste install commands. Repo: https://github.com/tekvisions/getmcpindex-mcp
```

**Prerequisites:** 1 (repo). npm (2) recommended.

---

### 9. Glama — hosted connector (`glama.ai/mcp/connectors`)

A form, not a PR. Required for the punkpeye *remote* list (CI verifies the connector badge). FAQ tonight: on <https://glama.ai/mcp/connectors> click **Add Server**, use the **Hosted endpoint** tab, and provide:

- Name: `getmcpindex`
- Short description: `Read-only search over 36,000+ active MCP servers, plus install commands for Claude Code, Cursor, Codex, ChatGPT, Claude Desktop and Gemini CLI.`
- Server URL: `https://mcp.getmcpindex.com/mcp` (must be HTTPS and speak Streamable HTTP). Test in [MCP Inspector](https://glama.ai/mcp/inspector) first.

Glama health-checks the endpoint by connecting and listing tools. After it appears, record the reverse-DNS `NAMESPACE/NAME` from the connector URL (the `com.getmcpindex/mcp` used below is a placeholder) and put that exact badge in the remote awesome-list PR.

**Prerequisites:** 5 (public remote endpoint). Do this only after the remote server answers `initialize` without auth.

---

### 10. `punkpeye/awesome-remote-mcp-servers` — 5,080 stars, last push 2026-12-03, **active**

Rules (CONTRIBUTING.md, unchanged): endpoint must answer MCP `initialize` publicly (CI checks it); Streamable HTTP or SSE; **must be a Glama connector with badge** (CI verifies); **the website must link back to the Glama connector page** and the PR must give that page's URL (a GitHub README or the Glama page itself does **not** count); the opening account must have **starred** the repo; alphabetical (case-insensitive) within category; one entry = 3 lines; description is one sentence ≤ 120 characters ending in a period; auth marker 🔓 none / 🔑 key / 🔐 OAuth.

**File:** `README.md` · **Section:** `### 🔎 <a name="search--data-extraction"></a>Search & Data Extraction`
**Placement:** alphabetically between **Gemalli** and **gluten-free.fr** (146 entries in this section; re-check).

`NAMESPACE/NAME` = the reverse-DNS id Glama shows in the connector URL; `com.getmcpindex/mcp` is a placeholder.

**Diff:**

```diff
+- [getmcpindex](https://getmcpindex.com) `https://mcp.getmcpindex.com/mcp`
+  [![getmcpindex MCP connector](https://glama.ai/mcp/connectors/com.getmcpindex/mcp/badges/score.svg)](https://glama.ai/mcp/connectors/com.getmcpindex/mcp)
+  🔓 - Search 36,000+ active MCP servers and get install commands for Claude Code, Cursor, Codex and ChatGPT.
```

(Description length is 102 characters including the period.)

**Commit / PR title:** `Add getmcpindex`
**PR body:**

```markdown
Adds **getmcpindex** (read-only MCP search and install-command lookup over getmcpindex.com) to *Search & Data Extraction*.

- Endpoint: `https://mcp.getmcpindex.com/mcp` (Streamable HTTP, stateless, no auth, public; `initialize` answers without sign-in)
- Glama connector: https://glama.ai/mcp/connectors/com.getmcpindex/mcp
- **Website backlink to the connector page:** https://getmcpindex.com/ai/ (link in the "MCP server" section)
- Source: https://github.com/tekvisions/getmcpindex-mcp (MIT)
- Starred the repo: yes. Alphabetical within category, between Gemalli and gluten-free.fr: yes.
```

**Prerequisites:** 5 (remote URL + Glama connector), 6 (site backlink on `/ai/` or footer), 7 (star the repo). Swap the placeholder badge path for the real Glama id before opening.

---

### 11. PulseMCP — `https://www.pulsemcp.com/submit` — **paused, do not submit a form**

Rechecked tonight: the submit page still says submissions and listing changes are **temporarily paused**. Last updated **September 3, 2026**. It tells authors to publish to the Official MCP Registry, "the best first step even when we are not paused," and says PulseMCP **will pick that up automatically** once it reopens. No reopening date.

**Action:** none beyond submission #1 (Official Registry). Re-check `/submit` before any later attempt.

**Prerequisites:** 3 (Registry publish) is what they will ingest. No form text to send today.

---

### 12. `jaw9c/awesome-remote-mcp-servers` — 1,224 stars, last push 2026-11-09, **active but selective**

Rules (CONTRIBUTING.md + README "Quality Criteria"): table row `| Name | Category | URL | Authentication | Maintainer |`; official / production-ready / actively maintained; OAuth 2.0 or API key preferred, though the live table already has **Open** rows (for example AWS Knowledge and the "Remote MCP" row under category **MCP Directory**). **Honest odds:** still a long shot for an unauthenticated, brand-new endpoint. Submit last, after weeks of uptime and after the redesigned site and Registry listing are live.

**File:** `README.md` · **Section:** `## Remote MCP Server List`
**Placement:** alphabetically by name between **Gamma** and **GitHub**. Use category **MCP Directory** (that category already exists; better than a generic Software Development).

**Diff line:**

```diff
+| getmcpindex | MCP Directory | `https://mcp.getmcpindex.com/mcp` | Open | [Kymata Labs](https://kymatalabs.com) |
```

**Commit / PR title:** `Add getmcpindex remote MCP server`
**PR body:**

```markdown
Adds **getmcpindex**, a read-only remote MCP server (Streamable HTTP, no auth) that searches getmcpindex.com's catalog of 36,000+
active MCP servers and returns install commands for Claude Code, Cursor, Codex, ChatGPT, Claude Desktop and Gemini CLI.

- Why it fits: official server run by the maintainers of getmcpindex.com (Kymata Labs); read-only and stateless; `GET /healthz` for monitoring.
- Category: MCP Directory (matches the existing Remote MCP row).
- Maintenance: public repo with CI, MIT, https://github.com/tekvisions/getmcpindex-mcp
- Security: GET-only upstream calls to a single fixed origin, no secrets, no writes; no user data stored.
- Support: https://github.com/tekvisions/getmcpindex-mcp/issues
```

**Prerequisites:** 5 (public remote endpoint). Stronger after 1–3 (repo, npm, Registry).

---

### 13. Smithery (`smithery.ai`) — **no self-serve submission; skip**

Rechecked tonight: the homepage is "MCP servers, now part of Arcade." The MCP Proxy and managed identity shut down on **October 31, 2026**. `smithery.ai/new` and `smithery.ai/docs` are 404. The `/future` notice says Smithery remains a public, non-proxied, **curated** directory of verified servers (direct vendor URLs). There is no Add / Publish form.

**Action:** do not invent a submission. Revisit only if Arcade/Smithery opens a path, or if they start ingesting the Official MCP Registry the way PulseMCP plans to.

**Prerequisites:** none actionable.

---

### 14. `modelcontextprotocol/servers` README community / third-party list — **retired; do not submit**

92,610 stars and very active, but CONTRIBUTING.md tonight is explicit:

> **Server listings.** The README's list of third-party servers has been retired in favor of the Registry. To make your server discoverable, follow the Registry's quickstart guide. You can browse published servers at registry.modelcontextprotocol.io.

They also do not accept new server implementations in that repo, and they **accept issues, not pull requests** from non-maintainers. A listing PR would be closed.

**Action:** publication #1 (Official MCP Registry) is the replacement. Do not open a PR or issue asking to be listed.

---

## After Niko says go

The exact publish commands (repo, npm, `mcp-publisher`) live in `PUBLISHING.md`. Then work this file from #1 downward. Every public post, paid `$39` listing, fork, or PR still waits for an explicit yes.
