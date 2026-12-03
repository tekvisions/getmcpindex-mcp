// Build step only (never shipped, never run by the server): mark the CLI entry points executable.
import { chmodSync } from "node:fs";
for (const f of ["dist/cli.js", "dist/http-cli.js"]) chmodSync(f, 0o755);
