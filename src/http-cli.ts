#!/usr/bin/env node
import type { AddressInfo } from "node:net";
import { VERSION } from "./constants.js";
import { startHttpServer } from "./http-server.js";

const port = Number(process.env.PORT ?? 3000);
const host = process.env.HOST ?? "127.0.0.1";
if (!Number.isInteger(port) || port < 0 || port > 65535) {
  console.error(`Invalid PORT: ${process.env.PORT}`);
  process.exit(1);
}
const server = await startHttpServer({ port, host });
const addr = server.address() as AddressInfo;
console.error(`getmcpindex-mcp ${VERSION} streamable-http listening on http://${addr.address}:${addr.port}/mcp`);
for (const sig of ["SIGINT", "SIGTERM"] as const) process.on(sig, () => server.close(() => process.exit(0)));
