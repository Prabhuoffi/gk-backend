import pg from "pg";
import { buildApp } from "./app.js";
import { loadConfig } from "./config.js";
import { createPostgresInquiryRepository } from "./repository.js";

const { Pool } = pg;
const config = loadConfig();
const pool = new Pool({ connectionString: config.databaseUrl, max: 5, connectionTimeoutMillis: 5000 });
const repository = createPostgresInquiryRepository(pool);
const app = await buildApp(repository, config.allowedOrigins, { logger: true, trustProxy: config.trustProxy });
pool.on("error", (error) => app.log.error(error, "Unexpected PostgreSQL pool error"));

try {
  await repository.ping();
  await app.listen({ host: config.host, port: config.port });
} catch (error) {
  app.log.error(error, "Could not start contact API");
  await app.close();
  await pool.end();
  process.exitCode = 1;
}

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, async () => {
    await app.close();
    await pool.end();
    process.exit(0);
  });
}
