CREATE TABLE IF NOT EXISTS contact_inquiries (
  id UUID PRIMARY KEY,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  name VARCHAR(100) NOT NULL,
  email VARCHAR(254) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  organization VARCHAR(160) NOT NULL,
  audience VARCHAR(40) NOT NULL,
  domain VARCHAR(80) NOT NULL,
  category VARCHAR(80) NOT NULL,
  description TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS contact_inquiries_submitted_at_idx
  ON contact_inquiries (submitted_at DESC);
