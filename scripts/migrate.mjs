import { existsSync, readFileSync } from "node:fs";
import { loadEnvFile } from "node:process";
import pg from "pg";

if (existsSync(".env")) loadEnvFile(".env");
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required. See .env.example.");

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 5000 });
const migration = readFileSync(new URL("../migrations/001_contact_inquiries.sql", import.meta.url), "utf8");
let client;

try {
  client = await pool.connect();
  await client.query("BEGIN");
  await client.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
    version VARCHAR(100) PRIMARY KEY,
    applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`);
  const result = await client.query("SELECT version FROM schema_migrations WHERE version = $1", ["001_contact_inquiries"]);
  if (result.rowCount === 0) {
    await client.query(migration);
    await client.query("INSERT INTO schema_migrations (version) VALUES ($1)", ["001_contact_inquiries"]);
    console.log("Applied migration 001_contact_inquiries");
  } else {
    console.log("Migration 001_contact_inquiries already applied");
  }
  await client.query("COMMIT");
} catch (error) {
  if (client) await client.query("ROLLBACK");
  throw error;
} finally {
  client?.release();
  await pool.end();
}
