# GK Innovexa contact backend

A small Fastify API for the landing page inquiry form. It validates submissions, limits repeated requests, and stores them in PostgreSQL. There is no public endpoint to read inquiries.

## Setup

Requires Node.js 22+ and PostgreSQL. Create a database and a user with permission to create tables in it. For example, with PostgreSQL running locally:

```bash
createuser --pwprompt gk_user
createdb -O gk_user gk_contact
```

Copy `.env.example` to `.env` and replace `replace_me` in `DATABASE_URL` with the database password. Set `CORS_ORIGINS` to the exact origins that serve the landing page. Keep `.env` private.

```bash
cd gk-backend
npm install
cp .env.example .env
npm run db:migrate
npm run dev
```

The migration can be run again safely. In another terminal, `curl http://127.0.0.1:4000/health` returns `{"status":"ok"}` when PostgreSQL is reachable. The landing page form at `http://localhost:3000` can then submit to `POST /api/inquiries`.

## Operations

```bash
npm run inquiries:list -- 20
npm run typecheck
npm test
npm run build
npm start
```

`inquiries:list` prints names, email addresses, and phone numbers to your terminal. Use it only in a trusted terminal. The API does not send email notifications; submitted inquiries must be reviewed in PostgreSQL or with this command.

For a deployed setup, give the backend a public HTTPS address, use a hosted PostgreSQL connection string in `DATABASE_URL`, and add the landing page's public origin to `CORS_ORIGINS`. If the API runs behind a reverse proxy or load balancer, set `TRUST_PROXY` to the number of proxy hops (usually `1`) so the rate limit applies to each client instead of to the proxy. The frontend needs `NEXT_PUBLIC_CONTACT_API_URL` set to the full `/api/inquiries` endpoint at build time. The request limit is five submissions per IP per hour in each running backend process.

## API

- `GET /health` checks the database connection.
- `POST /api/inquiries` accepts JSON with `name`, `email`, `phone`, `organization`, `audience`, `domain`, `category`, and `description`. A saved inquiry returns HTTP 201 with `{ "ok": true, "id": "..." }`. Invalid data returns 400 (or 413/415 for an oversized body or a non-JSON content type), repeated submissions return 429, and a database failure returns 503.
