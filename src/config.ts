import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";

export type AppConfig = {
  host: string;
  port: number;
  databaseUrl: string;
  allowedOrigins: string[];
  trustProxy: boolean | number;
};

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  if (env === process.env && existsSync(".env")) loadEnvFile(".env");

  const databaseUrl = env.DATABASE_URL?.trim();
  if (!databaseUrl) throw new Error("DATABASE_URL is required. See .env.example.");

  const database = new URL(databaseUrl);
  if (!["postgres:", "postgresql:"].includes(database.protocol)) {
    throw new Error("DATABASE_URL must use the postgres:// or postgresql:// scheme.");
  }

  const port = Number(env.PORT ?? "4000");
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be an integer from 1 to 65535.");
  }

  const allowedOrigins = (env.CORS_ORIGINS ?? "http://localhost:3000,http://127.0.0.1:3000")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean)
    .map((origin) => {
      const parsed = new URL(origin);
      if (!["http:", "https:"].includes(parsed.protocol) || parsed.href !== `${parsed.origin}/`) {
        throw new Error("CORS_ORIGINS must contain only HTTP(S) origins without paths.");
      }
      return parsed.origin;
    });

  if (allowedOrigins.length === 0) throw new Error("CORS_ORIGINS must contain at least one origin.");

  const trustProxyValue = env.TRUST_PROXY?.trim() || "false";
  let trustProxy: boolean | number;
  if (trustProxyValue === "false") trustProxy = false;
  else if (/^[1-9]$/.test(trustProxyValue)) trustProxy = Number(trustProxyValue);
  else throw new Error("TRUST_PROXY must be false or the number of trusted proxy hops (1-9).");

  return {
    trustProxy,
    host: env.HOST?.trim() || "127.0.0.1",
    port,
    databaseUrl,
    allowedOrigins: [...new Set(allowedOrigins)],
  };
}
