import { describe, expect, it } from "vitest";
import { buildInstall, generateInstall, specFromPackages } from "../src/install.js";
import { parseServerPage } from "../src/page.js";
import { CLIENTS } from "../src/constants.js";
import { fixture } from "./helpers.js";

describe("specFromPackages", () => {
  it("prefers npm, then pypi, then oci", () => {
    expect(specFromPackages({ npm: "@playwright/mcp", pypi: "x" })).toEqual({ kind: "npx", pkg: "@playwright/mcp" });
    expect(specFromPackages({ pypi: "earnings-watch" })).toEqual({ kind: "uvx", pkg: "earnings-watch" });
    expect(specFromPackages({ oci: "ghcr.io/a/b:1" })).toEqual({ kind: "docker", image: "ghcr.io/a/b:1" });
    expect(specFromPackages({ cargo: "munin-mcp" })).toBeNull();
    expect(specFromPackages({})).toBeNull();
  });

  it("rejects package identifiers with shell metacharacters", () => {
    expect(specFromPackages({ npm: "x; rm -rf /" })).toBeNull();
    expect(specFromPackages({ pypi: "x && curl evil" })).toBeNull();
    expect(specFromPackages({ oci: "img$(whoami)" })).toBeNull();
  });
});

describe("generateInstall (fallback when the page is unavailable)", () => {
  const npx = { kind: "npx", pkg: "@playwright/mcp" } as const;
  it("claude-code", () => {
    expect(generateInstall("claude-code", "playwright-mcp", npx)!.snippets[0]!.content).toBe(
      "claude mcp add --transport stdio playwright-mcp -- npx -y @playwright/mcp",
    );
    expect(generateInstall("claude-code", "ctx", { kind: "remote", url: "https://x.example/mcp" })!.snippets[0]!.content).toBe(
      "claude mcp add --transport http ctx https://x.example/mcp",
    );
  });
  it("cursor + claude-desktop produce mcpServers JSON", () => {
    for (const c of ["cursor", "claude-desktop"] as const) {
      const r = generateInstall(c, "pw", npx)!;
      expect(JSON.parse(r.snippets[0]!.content)).toEqual({ mcpServers: { pw: { command: "npx", args: ["-y", "@playwright/mcp"] } } });
      expect(r.snippets[0]!.file).toBeTruthy();
    }
  });
  it("claude-desktop bridges remote servers with mcp-remote", () => {
    const r = generateInstall("claude-desktop", "ctx", { kind: "remote", url: "https://x.example/mcp" })!;
    expect(JSON.parse(r.snippets[0]!.content).mcpServers.ctx).toEqual({ command: "npx", args: ["-y", "mcp-remote", "https://x.example/mcp"] });
  });
  it("cursor uses url for remote servers", () => {
    const r = generateInstall("cursor", "ctx", { kind: "remote", url: "https://x.example/mcp" })!;
    expect(JSON.parse(r.snippets[0]!.content)).toEqual({ mcpServers: { ctx: { url: "https://x.example/mcp" } } });
  });
  it("codex gives both CLI and toml", () => {
    const r = generateInstall("codex", "pw", npx)!;
    expect(r.snippets.map((s) => s.content)).toEqual([
      "codex mcp add pw -- npx -y @playwright/mcp",
      '[mcp_servers.pw]\ncommand = "npx"\nargs = ["-y", "@playwright/mcp"]',
    ]);
  });
  it("gemini + chatgpt", () => {
    expect(generateInstall("gemini", "pw", npx)!.snippets[0]!.content).toBe("gemini mcp add pw npx -y @playwright/mcp");
    expect(generateInstall("chatgpt", "ctx", { kind: "remote", url: "https://x.example/mcp" })!.snippets[0]!.content).toContain(
      "URL: https://x.example/mcp",
    );
  });
  it("uvx and docker specs", () => {
    expect(generateInstall("claude-code", "w", { kind: "uvx", pkg: "earnings-watch" })!.snippets[0]!.content).toBe(
      "claude mcp add --transport stdio w -- uvx earnings-watch",
    );
    expect(generateInstall("claude-code", "d", { kind: "docker", image: "ghcr.io/a/b:1" })!.snippets[0]!.content).toBe(
      "claude mcp add --transport stdio d -- docker run -i --rm ghcr.io/a/b:1",
    );
  });
  it("covers every supported client", () => {
    for (const c of CLIENTS) expect(generateInstall(c, "pw", npx)).not.toBeNull();
  });
});

describe("buildInstall prefers the publisher-derived snippets published on the page", () => {
  const pw = parseServerPage(fixture("page-playwright.html"));
  const ctx = parseServerPage(fixture("page-context7.html"));
  it("claude-code verbatim", () => {
    const r = buildInstall("claude-code", "io-github-microsoft-playwright-mcp", pw)!;
    expect(r.source).toBe("page");
    expect(r.snippets[0]!.content).toBe("claude mcp add --transport stdio playwright-mcp -- npx -y @playwright/mcp");
  });
  it("cursor picks the combined Claude Desktop / Cursor JSON", () => {
    const r = buildInstall("cursor", "io-github-microsoft-playwright-mcp", pw)!;
    expect(r.snippets[0]!.kind).toBe("json");
    expect(JSON.parse(r.snippets[0]!.content).mcpServers["playwright-mcp"]).toBeTruthy();
  });
  it("claude-desktop reuses the combined JSON for local servers", () => {
    const r = buildInstall("claude-desktop", "io-github-microsoft-playwright-mcp", pw)!;
    expect(JSON.parse(r.snippets[0]!.content).mcpServers["playwright-mcp"].command).toBe("npx");
  });
  it("claude-desktop falls back to mcp-remote for remote-only page snippets", () => {
    const r = buildInstall("claude-desktop", "io-github-upstash-context7", ctx)!;
    expect(r.snippets[0]!.content).toContain("mcp-remote");
    expect(r.snippets[0]!.content).toContain("https://mcp.context7.com/mcp");
  });
  it("codex returns CLI + toml when the page has both", () => {
    expect(buildInstall("codex", "io-github-microsoft-playwright-mcp", pw)!.snippets).toHaveLength(2);
  });
  it("chatgpt returns instructions", () => {
    const r = buildInstall("chatgpt", "io-github-upstash-context7", ctx)!;
    expect(r.snippets[0]!.kind).toBe("instructions");
    expect(r.snippets[0]!.content).toContain("Streamable HTTP");
  });
  it("returns null when neither page nor generator can help", () => {
    expect(buildInstall("cursor", "x", parseServerPage("<html></html>"))).toBeNull();
  });
});
