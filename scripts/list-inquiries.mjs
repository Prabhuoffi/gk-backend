import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";
import pg from "pg";

if (existsSync(".env")) loadEnvFile(".env");
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required. See .env.example.");

const limit = Number(process.argv[2] ?? 20);
if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
  throw new Error("Usage: npm run inquiries:list -- [limit from 1 to 100]");
}

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 5000 });
try {
  const result = await pool.query(
    `SELECT id, submitted_at, name, email, phone, organization,
            audience, domain, category, description
       FROM contact_inquiries
      ORDER BY submitted_at DESC
      LIMIT $1`,
    [limit],
  );
  console.log(JSON.stringify(result.rows, null, 2));
} finally {
  await pool.end();
}
