import Fastify from "fastify";
import cors from "@fastify/cors";
import rateLimit from "@fastify/rate-limit";
import { inquiryBodySchema, normalizeInquiry, type InquiryInput } from "./inquiry.js";
import type { InquiryRepository } from "./repository.js";

export type AppOptions = { logger?: boolean; trustProxy?: boolean | number };

export async function buildApp(repository: InquiryRepository, allowedOrigins: string[], { logger = false, trustProxy = false }: AppOptions = {}) {
  const app = Fastify({
    logger,
    // A hop count trusts that many proxies nearest the server when reading X-Forwarded-For.
    trustProxy: typeof trustProxy === "number" ? (_address: string, hop: number) => hop < trustProxy : trustProxy,
    bodyLimit: 16 * 1024,
    ajv: { customOptions: { removeAdditional: false, coerceTypes: false, useDefaults: false } },
  });

  await app.register(cors, { origin: allowedOrigins, methods: ["GET", "POST", "OPTIONS"] });
  await app.register(rateLimit, { global: false });

  app.addHook("onSend", async (_request, reply) => {
    reply.header("X-Content-Type-Options", "nosniff");
    reply.header("Cache-Control", "no-store");
  });

  app.get("/health", async (_request, reply) => {
    try {
      await repository.ping();
      return { status: "ok" };
    } catch {
      return reply.code(503).send({ status: "unavailable" });
    }
  });

  app.post<{ Body: InquiryInput }>(
    "/api/inquiries",
    {
      schema: { body: inquiryBodySchema },
      config: { rateLimit: { max: 5, timeWindow: "1 hour" } },
    },
    async (request, reply) => {
      const input = normalizeInquiry(request.body);
      if (!input) return reply.code(400).send({ error: "Check the form fields and try again." });

      const saved = await repository.save(input);
      return reply.code(201).send({ ok: true, id: saved.id });
    },
  );

  app.setErrorHandler((error, _request, reply) => {
    const requestError = error as { statusCode?: number; validation?: unknown };
    if (requestError.statusCode === 429) {
      return reply.code(429).send({ error: "Too many inquiries. Please try again later." });
    }
    if (requestError.validation) {
      return reply.code(400).send({ error: "Check the form fields and try again." });
    }
    const statusCode = requestError.statusCode ?? 500;
    if (statusCode >= 400 && statusCode < 500) {
      return reply.code(statusCode).send({ error: "Check the form fields and try again." });
    }

    app.log.error(error, "Inquiry request failed");
    return reply.code(503).send({ error: "We could not save your inquiry. Please try again later." });
  });

  return app;
}
