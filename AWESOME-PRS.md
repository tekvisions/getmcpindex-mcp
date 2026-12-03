# Awesome-list submissions for `getmcpindex-mcp`

Ready-to-submit text for six lists. **Nothing here has been submitted.** Formats were read from each list's README and
contributing rules on 2026-12-03; re-check the target section (they change daily) just before opening each PR.

## Gate: do these first

| # | Prerequisite | Needed by |
| --- | --- | --- |
| 1 | `getmcpindex.com` redesign + `/best-mcp-servers/` is live (so the links land on something world-class) | all |
| 2 | Public GitHub repo `tekvisions/getmcpindex-mcp` exists, README as in this folder, not archived | #1 #3 #4 #5 |
| 3 | `npm publish` done: `npx -y getmcpindex-mcp` works from a clean machine | all |
| 4 | Listed on **Glama** (<https://glama.ai/mcp/servers>) so the badge in README resolves | #1 |
| 5 | Remote build deployed at a public HTTPS URL (assumed `https://mcp.getmcpindex.com/mcp`; use `Dockerfile`) and listed as a **Glama connector** (<https://glama.ai/mcp/connectors>) | #2 #6 |
| 6 | `getmcpindex.com` links to the Glama connector page (footer or `/ai/`), because #2 verifies the backlink from the website | #2 |
| 7 | The account opening PRs has **starred** `punkpeye/awesome-remote-mcp-servers` | #2 |

Recommended order: **#1 → #5 → #4 → #3** first (stdio, only needs steps 1-4), then **#2 → #6** after the remote endpoint is live.

Replace `tekvisions/getmcpindex-mcp` below if the repo ends up under a different owner. Suggested workflow per list:

```bash
gh repo fork <upstream> --clone && cd <repo> && git checkout -b add-getmcpindex-mcp
# make the edit shown below, then
git commit -am "<commit message>" && git push -u origin add-getmcpindex-mcp
gh pr create --repo <upstream> --title "<PR title>" --body-file pr-body.md
```

---

## 1. `punkpeye/awesome-mcp-servers` (98k+ stars) — stdio server

Rules (CONTRIBUTING.md): README only; alphabetical within category; one server per line; **PR must include a backlink to
your glama.ai/mcp/servers listing** (our README carries the badge; say so in the PR); remote-only servers go to the other list.

**File:** `README.md` · **Section:** `### 🔎 <a name="search"></a>Search & Data Extraction`
(fallback if a maintainer prefers it: `### 🔗 Aggregators`)

```diff
+- [tekvisions/getmcpindex-mcp](https://github.com/tekvisions/getmcpindex-mcp) [![tekvisions/getmcpindex-mcp MCP server](https://glama.ai/mcp/servers/tekvisions/getmcpindex-mcp/badges/score.svg)](https://glama.ai/mcp/servers/tekvisions/getmcpindex-mcp) 📇 ☁️ 🍎 🪟 🐧 - Read-only search over 35,000+ active MCP servers from the official registry, with ready-to-paste install commands for Claude Code, Cursor, Codex, ChatGPT, Claude Desktop and Gemini CLI.
```

(Legend: 📇 TypeScript, ☁️ queries a cloud service, 🍎 🪟 🐧 cross-platform.)

**Commit:** `Add tekvisions/getmcpindex-mcp`
**PR title:** `Add tekvisions/getmcpindex-mcp`
**PR body (`pr-body.md`):**

```markdown
Adds **getmcpindex-mcp** to *Search & Data Extraction*.

- What it does: a read-only MCP server (3 tools: `search_mcp_servers`, `get_mcp_server`, `get_install_command`) over the
  getmcpindex.com catalog of 35,000+ active servers from the official MCP registry, returning ready-to-paste install
  commands for Claude Code, Cursor, Codex, ChatGPT, Claude Desktop and Gemini CLI.
- Repo: https://github.com/tekvisions/getmcpindex-mcp (MIT, TypeScript, `npx -y getmcpindex-mcp`)
- Safety: strictly read-only; only ever contacts https://getmcpindex.com; no filesystem writes or process spawning.
- **Glama backlink:** the repository README links to and embeds the badge for https://glama.ai/mcp/servers/tekvisions/getmcpindex-mcp
- Placed in alphabetical order within the section; one line; follows the legend.
```

---

## 2. `punkpeye/awesome-remote-mcp-servers` — hosted endpoint

Rules (CONTRIBUTING.md): endpoint must answer MCP `initialize` publicly (CI checks it); Streamable HTTP or SSE; **must be a
Glama connector with badge** (CI verifies); **website must link back to the Glama connector page and the PR must give that
page's URL**; star the repo first; alphabetical (case-insensitive) within category; one entry = 3 lines; description is one
sentence ≤ 120 chars; auth marker 🔓 none / 🔑 key / 🔐 OAuth.

**File:** `README.md` · **Section:** `### 🔎 <a name="search--data-extraction"></a>Search & Data Extraction`

`NAMESPACE/NAME` = the reverse-DNS id Glama shows in your connector URL; `com.getmcpindex/mcp` is a placeholder.

```diff
+- [getmcpindex](https://getmcpindex.com) `https://mcp.getmcpindex.com/mcp`
+  [![getmcpindex MCP connector](https://glama.ai/mcp/connectors/com.getmcpindex/mcp/badges/score.svg)](https://glama.ai/mcp/connectors/com.getmcpindex/mcp)
+  🔓 - Search 35,000+ active MCP servers and get install commands for Claude Code, Cursor, Codex and ChatGPT.
```

**Commit / PR title:** `Add getmcpindex`
**PR body:**

```markdown
Adds **getmcpindex** (read-only MCP search and install-command lookup over getmcpindex.com) to *Search & Data Extraction*.

- Endpoint: `https://mcp.getmcpindex.com/mcp` (Streamable HTTP, stateless, no auth, public; `initialize` answers without sign-in)
- Glama connector: https://glama.ai/mcp/connectors/com.getmcpindex/mcp
- **Website backlink to the connector page:** https://getmcpindex.com/ai/ (link in the "MCP server" section)
- Source: https://github.com/tekvisions/getmcpindex-mcp (MIT)
- Starred the repo: yes. Alphabetical within category: yes.
```

---

## 3. `TensorBlock/awesome-mcp-servers` — Search category page

Format (README "Add or Improve an Entry"): one markdown bullet in the best `docs/*.md` page; `Install:` suffix encouraged.
Their own product is called "MCP Index", so the name below is `getmcpindex-mcp` (never just "MCP Index"). Alternative with the
same content: the *Add MCP server* issue form, <https://github.com/TensorBlock/awesome-mcp-servers/issues/new?template=add-mcp-server.yml>.

**File:** `docs/search.md` (append under the intro paragraph; entries are blank-line separated)

```diff
+- [getmcpindex-mcp](https://github.com/tekvisions/getmcpindex-mcp): Read-only MCP server that searches getmcpindex.com's catalog of 35,000+ active servers from the official MCP registry, shows transport, auth and package details, and returns ready-to-paste install commands for Claude Code, Cursor, Codex, ChatGPT, Claude Desktop and Gemini CLI. Transport: stdio (Streamable HTTP build available). Auth: none. License: MIT. Install: `npx -y getmcpindex-mcp`.
+
```

**Commit / PR title:** `Add getmcpindex-mcp to Search`
**PR body:**

```markdown
Adds **getmcpindex-mcp**, a read-only MCP server for searching getmcpindex.com's 35,000+ server catalog and getting install commands.

- Repo: https://github.com/tekvisions/getmcpindex-mcp (MIT)
- Install: `npx -y getmcpindex-mcp` · Transport: stdio (+ Streamable HTTP) · Auth: none
- Tools: `search_mcp_servers`, `get_mcp_server`, `get_install_command` (all read-only)
- Clients: Claude Code, Cursor, Codex, ChatGPT, Claude Desktop, Gemini CLI
- Category: Search. Checked for duplicates by URL and name.
```

---

## 4. `YuzeHao2023/Awesome-MCP-Servers` — Search & Web

No contributing file; entries are `- Name — URL` with an optional ` — description`.

**File:** `README.md` · **Section:** `## Category: Search & Web (🔍)`

```diff
+- getmcpindex-mcp — https://github.com/tekvisions/getmcpindex-mcp — Read-only search over 35,000+ active MCP servers from the official registry, with install commands for Claude Code, Cursor, Codex, ChatGPT, Claude Desktop and Gemini CLI.
```

**Commit / PR title:** `Add getmcpindex-mcp (Search & Web)`
**PR body:**

```markdown
Adds getmcpindex-mcp (MIT, TypeScript, `npx -y getmcpindex-mcp`) to *Search & Web*: a read-only MCP server that searches the
getmcpindex.com catalog of 35,000+ active MCP servers and returns ready-to-paste install commands. Repo: https://github.com/tekvisions/getmcpindex-mcp
```

---

## 5. `MobinX/awesome-mcp-list` — Search

Rules (CONTRIBUTING.md): public GitHub repo (required, not archived); **exactly one new bullet** copied from their template
(three spaces after `-`, bold `owner/repo`, stars badge for the same repo, one-sentence description); PR touches only
`README.md`; title `Add owner/repo to <Category>`.

**File:** `README.md` · **Section:** `### 🔎 Search`

```diff
+-   **[tekvisions/getmcpindex-mcp](https://github.com/tekvisions/getmcpindex-mcp)** [![GitHub stars](https://img.shields.io/github/stars/tekvisions/getmcpindex-mcp?style=social)](https://github.com/tekvisions/getmcpindex-mcp): Read-only search over 35,000+ active MCP servers from the official registry, with ready-to-paste install commands for Claude Code, Cursor, Codex, ChatGPT, Claude Desktop and Gemini CLI.
```

**Commit:** `Add tekvisions/getmcpindex-mcp to Search`
**PR title:** `Add tekvisions/getmcpindex-mcp to Search`
**PR body:**

```markdown
- What it does: read-only MCP server (search, details, install commands) over the getmcpindex.com catalog of 35,000+ active servers.
- Repo: https://github.com/tekvisions/getmcpindex-mcp
- Category: Search

Checklist: public repo, not archived · exact format · not already listed · one concise sentence · diff is a single new bullet.
```

---

## 6. `jaw9c/awesome-remote-mcp-servers` — table row (lowest priority)

Rules (CONTRIBUTING.md + README "Quality Criteria"): table row `| Name | Category | URL | Authentication | Maintainer |`;
category one of *Language Models, Software Development, RAG-as-a-Service, Payments, Data Analysis, Other*; auth should be
OAuth 2.0 or API key (README also has "Open" rows such as AWS Knowledge); official, production-ready, actively maintained.
**Honest odds:** this list is selective and prefers OAuth/API-key servers from established vendors; an unauthenticated,
brand-new endpoint may be declined. Submit last, after the remote server has weeks of uptime and the redesigned site is live.

**File:** `README.md` · **Section:** `## Remote MCP Server List` (keep rows alphabetical by name)

```diff
+| getmcpindex | Software Development | `https://mcp.getmcpindex.com/mcp` | Open | [Kymata Labs](https://kymatalabs.com) |
```

**Commit / PR title:** `Add getmcpindex remote MCP server`
**PR body:**

```markdown
Adds **getmcpindex**, a read-only remote MCP server (Streamable HTTP, no auth) that searches getmcpindex.com's catalog of 35,000+
active MCP servers and returns install commands for Claude Code, Cursor, Codex, ChatGPT, Claude Desktop and Gemini CLI.

- Why it fits: official server run by the maintainers of getmcpindex.com (Kymata Labs); read-only and stateless; `GET /healthz` for monitoring.
- Maintenance: public repo with CI, MIT, https://github.com/tekvisions/getmcpindex-mcp
- Security: GET-only upstream calls to a single fixed origin, no secrets, no writes; no user data stored.
- Support: https://github.com/tekvisions/getmcpindex-mcp/issues
```

---

### Directory forms (not PRs, same prerequisites 2-3)

`mcpservers.org`, `mcp.so`, `PulseMCP`, `Smithery`, and the official MCP Registry (`mcp-publisher`, see `PUBLISHING.md`) all pick
up the same metadata. Submit after the npm release so the package resolves.
