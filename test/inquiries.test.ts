import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { buildApp } from "../src/app.js";
import { audiences, categories, domains, type InquiryInput } from "../src/inquiry.js";
import type { InquiryRepository } from "../src/repository.js";

const validInquiry: InquiryInput = {
  name: "Asha Kumar",
  email: "asha@example.com",
  phone: "+91 98765 43210",
  organization: "Example College",
  audience: "College student",
  domain: "AI & Machine Learning",
  category: "Student Project Mentoring",
  description: "I want to plan a final year project.",
};

function fakeRepository(saved: InquiryInput[]): InquiryRepository {
  return {
    async ping() {},
    async save(input) {
      saved.push(input);
      return { id: "b9a02781-0398-47f4-a550-4a129e45eb96", submittedAt: new Date().toISOString() };
    },
  };
}

test("saves a valid inquiry and returns only its reference", async (t) => {
  const saved: InquiryInput[] = [];
  const app = await buildApp(fakeRepository(saved), ["http://localhost:3000"]);
  t.after(() => app.close());

  const response = await app.inject({ method: "POST", url: "/api/inquiries", payload: validInquiry });
  assert.equal(response.statusCode, 201);
  assert.deepEqual(response.json(), { ok: true, id: "b9a02781-0398-47f4-a550-4a129e45eb96" });
  assert.deepEqual(saved, [validInquiry]);
  assert.equal(response.body.includes(validInquiry.email), false);
});

test("rejects invalid fields and extra properties before saving", async (t) => {
  const saved: InquiryInput[] = [];
  const app = await buildApp(fakeRepository(saved), ["http://localhost:3000"]);
  t.after(() => app.close());

  for (const payload of [
    { ...validInquiry, email: "invalid-email" },
    { ...validInquiry, audience: "Something else" },
    { ...validInquiry, description: "          " },
    { ...validInquiry, phone: "++-()--" },
    { ...validInquiry, extra: "ignored?" },
  ]) {
    const response = await app.inject({ method: "POST", url: "/api/inquiries", payload });
    assert.equal(response.statusCode, 400);
  }
  assert.equal(saved.length, 0);
});

test("limits repeated submissions", async (t) => {
  const saved: InquiryInput[] = [];
  const app = await buildApp(fakeRepository(saved), ["http://localhost:3000"]);
  t.after(() => app.close());

  for (let count = 0; count < 5; count += 1) {
    assert.equal((await app.inject({ method: "POST", url: "/api/inquiries", payload: validInquiry })).statusCode, 201);
  }
  const sixth = await app.inject({ method: "POST", url: "/api/inquiries", payload: validInquiry });
  assert.equal(sixth.statusCode, 429);
  assert.equal(saved.length, 5);
});

test("reports database availability without exposing an error", async (t) => {
  const repository: InquiryRepository = {
    async ping() { throw new Error("private database detail"); },
    async save() { throw new Error("private database detail"); },
  };
  const app = await buildApp(repository, ["http://localhost:3000"]);
  t.after(() => app.close());

  const health = await app.inject({ method: "GET", url: "/health" });
  assert.equal(health.statusCode, 503);
  assert.deepEqual(health.json(), { status: "unavailable" });

  const submission = await app.inject({ method: "POST", url: "/api/inquiries", payload: validInquiry });
  assert.equal(submission.statusCode, 503);
  assert.equal(submission.body.includes("private database detail"), false);
});

test("allows only configured browser origins", async (t) => {
  const app = await buildApp(fakeRepository([]), ["http://localhost:3000"]);
  t.after(() => app.close());

  const allowed = await app.inject({ method: "OPTIONS", url: "/api/inquiries", headers: { origin: "http://localhost:3000", "access-control-request-method": "POST" } });
  assert.equal(allowed.headers["access-control-allow-origin"], "http://localhost:3000");

  const other = await app.inject({ method: "OPTIONS", url: "/api/inquiries", headers: { origin: "https://other.example", "access-control-request-method": "POST" } });
  assert.equal(other.headers["access-control-allow-origin"], undefined);
});

test("treats unsupported content types as client errors", async (t) => {
  const app = await buildApp(fakeRepository([]), ["http://localhost:3000"]);
  t.after(() => app.close());

  const response = await app.inject({ method: "POST", url: "/api/inquiries", headers: { "content-type": "application/xml" }, payload: "<a/>" });
  assert.equal(response.statusCode, 415);
  assert.equal(response.headers["x-content-type-options"], "nosniff");
  assert.equal(response.headers["cache-control"], "no-store");
});

test("landing page form offers the same choices the API accepts", async (t) => {
  const formOptions = new URL("../../gk-landing/components/contactApi.ts", import.meta.url);
  if (!existsSync(formOptions)) return t.skip("gk-landing is not next to gk-backend");

  const landing = await import(formOptions.href);
  assert.deepEqual(landing.audiences, audiences);
  assert.deepEqual(landing.domains, domains);
  assert.deepEqual(landing.categories, categories);
});
