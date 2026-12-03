import { randomUUID } from "node:crypto";
import type { Pool } from "pg";
import type { InquiryInput } from "./inquiry.js";

export type SavedInquiry = { id: string; submittedAt: string };

export interface InquiryRepository {
  ping(): Promise<void>;
  save(input: InquiryInput): Promise<SavedInquiry>;
}

export function createPostgresInquiryRepository(pool: Pool): InquiryRepository {
  return {
    async ping() {
      await pool.query("SELECT 1 FROM contact_inquiries LIMIT 1");
    },
    async save(input) {
      const id = randomUUID();
      const result = await pool.query<{ id: string; submitted_at: Date }>(
        `INSERT INTO contact_inquiries
          (id, name, email, phone, organization, audience, domain, category, description)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING id, submitted_at`,
        [id, input.name, input.email, input.phone, input.organization, input.audience, input.domain, input.category, input.description],
      );

      const saved = result.rows[0];
      if (!saved) throw new Error("PostgreSQL did not return the saved inquiry.");
      return { id: saved.id, submittedAt: saved.submitted_at.toISOString() };
    },
  };
}
