import type { IncomingMessage, ServerResponse } from "node:http";
import pg from "pg";
import { buildApp } from "../src/app.js";
import { loadConfig } from "../src/config.js";
import { createPostgresInquiryRepository } from "../src/repository.js";

// Vercel entry: the app and a small pool are reused while the function instance stays warm.
const config = loadConfig();
const pool = new pg.Pool({ connectionString: config.databaseUrl, max: 3, connectionTimeoutMillis: 5000, idleTimeoutMillis: 10_000 });
const app = await buildApp(createPostgresInquiryRepository(pool), config.allowedOrigins, { logger: true, trustProxy: config.trustProxy });
pool.on("error", (error) => app.log.error(error, "Unexpected PostgreSQL pool error"));
await app.ready();

export default function handler(request: IncomingMessage, response: ServerResponse) {
  app.server.emit("request", request, response);
}
