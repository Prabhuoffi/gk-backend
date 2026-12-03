export const audiences = ["College student", "Small industry / business"] as const;
export const domains = [
  "AI & Machine Learning",
  "Web Application",
  "Mobile Application",
  "Data Dashboard",
  "Other / Exploring",
] as const;
export const categories = [
  "Student Project Mentoring",
  "Documentation & PPT Guidance",
  "Small Business Software",
  "AI, ML & Deep Learning",
  "Web & App Development",
] as const;

export type InquiryInput = {
  name: string;
  email: string;
  phone: string;
  organization: string;
  audience: (typeof audiences)[number];
  domain: (typeof domains)[number];
  category: (typeof categories)[number];
  description: string;
};

export const inquiryBodySchema = {
  type: "object",
  additionalProperties: false,
  required: ["name", "email", "phone", "organization", "audience", "domain", "category", "description"],
  properties: {
    name: { type: "string", minLength: 2, maxLength: 100 },
    email: { type: "string", maxLength: 254, pattern: "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$" },
    phone: { type: "string", minLength: 7, maxLength: 20, pattern: "^[0-9+() .-]+$" },
    organization: { type: "string", minLength: 2, maxLength: 160 },
    audience: { type: "string", enum: [...audiences] },
    domain: { type: "string", enum: [...domains] },
    category: { type: "string", enum: [...categories] },
    description: { type: "string", minLength: 10, maxLength: 3000 },
  },
} as const;

export function normalizeInquiry(input: InquiryInput): InquiryInput | null {
  const inquiry = {
    ...input,
    name: input.name.trim(),
    email: input.email.trim(),
    phone: input.phone.trim(),
    organization: input.organization.trim(),
    description: input.description.trim(),
  };

  const digitCount = inquiry.phone.replace(/\D/g, "").length;
  if (inquiry.name.length < 2 || inquiry.organization.length < 2 || inquiry.description.length < 10 || digitCount < 7 || digitCount > 15) {
    return null;
  }

  return inquiry;
}
