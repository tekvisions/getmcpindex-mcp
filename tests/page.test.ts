import { describe, expect, it } from "vitest";
import { parseServerPage } from "../src/page.js";
import { fixture } from "./helpers.js";

describe("parseServerPage (live getmcpindex.com server page)", () => {
  const ctx = parseServerPage(fixture("page-context7.html"));
  const pw = parseServerPage(fixture("page-playwright.html"));

  it("extracts identity and description from JSON-LD", () => {
    expect(ctx.title).toBe("Context7");
    expect(ctx.registryName).toBe("io.github.upstash/context7");
    expect(ctx.version).toBe("4.9.3");
    expect(ctx.description).toBe("Up-to-date docs for AI agents");
    expect(ctx.repository).toBe("https://github.com/upstash/context7");
    expect(ctx.website).toBe("https://context7.com");
    expect(ctx.category).toBe("Other");
    expect(ctx.publishedAt).toMatch(/^2026-12-03T/);
  });

  it("extracts facts: transport, popularity, license", () => {
    expect(ctx.transport).toBe("remote");
    expect(ctx.npmWeekly).toBe(1325440);
    expect(ctx.stars).toBe(65757);
    expect(ctx.forks).toBe(3296);
    expect(ctx.license).toBe("MIT");
    expect(ctx.lastCommit).toBe("2026-12-01");
    expect(ctx.distribution).toEqual(expect.arrayContaining(["hosted", "npm"]));
    expect(pw.transport).toBe("local");
    expect(pw.npmWeekly).toBe(9303866);
    expect(pw.license).toBe("Apache-2.0");
  });

  it("extracts declared auth requirements", () => {
    expect(ctx.auth).toEqual({ httpHeaders: 1, environmentVariables: 0, secrets: 1 });
    expect(pw.auth).toEqual({ httpHeaders: 0, environmentVariables: 0, secrets: 0 });
  });

  it("extracts the publisher-declared install line and remote endpoint", () => {
    expect(ctx.packageInstall).toBe("npx -y @upstash/context7-mcp");
    expect(ctx.remoteUrl).toBe("https://mcp.context7.com/mcp");
    expect(pw.remoteUrl).toBeUndefined();
    expect(pw.packageInstall).toBe("npx -y @playwright/mcp");
  });

  it("extracts per-client snippets verbatim and decodes HTML entities", () => {
    const cc = ctx.snippets.find((s) => s.label === "Claude Code");
    expect(cc?.content).toBe("claude mcp add --transport http context7 https://mcp.context7.com/mcp");
    const cursor = ctx.snippets.find((s) => s.label.startsWith("Cursor"));
    expect(JSON.parse(cursor!.content)).toEqual({ mcpServers: { context7: { url: "https://mcp.context7.com/mcp" } } });
    const cd = pw.snippets.find((s) => s.label.startsWith("Claude Desktop"));
    expect(JSON.parse(cd!.content).mcpServers["playwright-mcp"].command).toBe("npx");
    expect(pw.snippets.map((s) => s.label)).toEqual(
      expect.arrayContaining(["Claude Code", "Codex CLI", "Codex (~/.codex/config.toml)", "Gemini CLI", "ChatGPT"]),
    );
  });

  it("does not treat the badge markdown block as a client snippet", () => {
    expect(ctx.snippets.find((s) => s.label === "Markdown")).toBeUndefined();
  });

  it("returns a safe empty result for unrelated HTML", () => {
    const p = parseServerPage("<html><body>hello</body></html>");
    expect(p.snippets).toEqual([]);
    expect(p.registryName).toBeUndefined();
  });
  it("reads weekly npm downloads when the redesigned page appends a rank suffix", () => {
    const html = '<div class="d-stats"><span class="stat"><b>8,195,019</b> npm downloads / week · #1 of 2907 with a weekly npm count</span></div>';
    expect(parseServerPage(html).npmWeekly).toBe(8195019);
  });
});
