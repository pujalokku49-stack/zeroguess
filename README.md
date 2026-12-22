# ZeroGuess

ZeroGuess turns vague client project requests into structured, editable project briefs. It separates confirmed facts, unclear requirements, and missing decisions, and keeps clients, employees, and the immutable original request in one review workflow.

## Stack

- React 19, Vite, Tailwind CSS, React Router
- Node.js, Express, TypeScript
- Prisma and PostgreSQL
- JWT and bcrypt
- Google Gemini through `@google/generative-ai`, behind a swappable LLM provider interface
- Zod for API and LLM output validation

## Setup

Prerequisites: Node.js 20+, npm, PostgreSQL, and a Gemini API key.

1. Install dependencies:

```powershell
npm install
npm install --prefix backend
npm install --prefix frontend
```

2. Create `backend/.env` from `backend/.env.example` and set:

```text
DATABASE_URL
JWT_SECRET
GEMINI_API_KEY
```

`CORS_ORIGIN`, `PORT`, `LLM_PROVIDER`, and model settings have working defaults in `.env.example`.

3. Generate Prisma Client, migrate, and seed:

```powershell
npm run prisma:migrate
npm run prisma:seed
```

4. Start the API and web app:

```powershell
npm run dev
```

Open `http://localhost:5173`. The API runs at `http://localhost:4000/api`.

For a one-command demo setup, run `npm run demo` after PostgreSQL and `backend/.env` are configured. It migrates, seeds, and starts both applications.

## Demo Accounts

For local development only; do not use these credentials in production. Both local accounts use `Password123!`. Public registration always creates a client account.

| Role | Email |
|---|---|
| Employee | `employee@zeroguess.dev` |
| Client | `client@zeroguess.dev` |

The seed creates a sample request: "I want a modern website for my business, quickly".

Public registration always creates client accounts. To provision a private employee in production, set `BOOTSTRAP_EMPLOYEE_EMAIL` and `BOOTSTRAP_EMPLOYEE_PASSWORD` as private backend environment variables, then run the seed. Use a password of at least 16 characters. After the account is created, remove both bootstrap variables; the employee account remains available for login.

In production, the public demo login uses `DEMO_CLIENT` and `DEMO_EMPLOYEE` accounts. Requests created through the shared demo client are visible to all demo client and demo employee users. The dashboard warns users to enter fictional information only; do not submit personal, confidential, or real project details. Normal registered client requests are not marked as demo data and are not visible to the demo employee. To enable employee autofill, set `VITE_DEMO_EMPLOYEE_EMAIL` and `VITE_DEMO_EMPLOYEE_PASSWORD` in Vercel, and set matching `DEMO_EMPLOYEE_EMAIL` and `DEMO_EMPLOYEE_PASSWORD` values as private Render environment variables so the seed can provision the restricted account. Use a demo password of at least 16 characters. The `VITE_` credentials are included in public frontend assets and are not secrets. The API enforces that the demo employee can only view or change requests with `isDemo=true`. Remove the backend demo employee variables after provisioning.

## Demo Flow

1. Register or log in as the employee.
2. Open the sample request and review confirmed, unclear, and missing items.
3. Edit or move items, highlight source quotes, and select clarification questions to send.
4. Log out and log in as the client.
5. Open the request and answer the sent questions.
6. Return to the employee view and run "Re-analyze w/ Answers".
7. Review the new brief version, approve it, and confirm that it is visible only to the client in printable form.

## LLM Test

The LLM test script runs three vague project prompts:

```powershell
npm --prefix backend run test:llm
```

It requires `GEMINI_API_KEY` in `backend/.env`. The provider can be swapped through `LLM_PROVIDER=openai`; the optional OpenAI provider is selected by environment configuration.

## API Overview

Endpoints accept and return JSON. All endpoints require JWT authentication except `GET /api/health`, `POST /api/auth/register`, and `POST /api/auth/login`.

- `GET /api/health`
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `POST /api/requests`
- `GET /api/requests`
- `GET /api/requests/:id`
- `POST /api/requests/:id/retry-analysis`
- `GET /api/questions/pending`
- `POST /api/questions/:id/answer`
- `GET /api/admin/requests`
- `GET /api/admin/requests/:id`
- `POST /api/admin/requests/:id/retry-analysis`
- `PUT /api/briefs/:id`
- `POST /api/briefs/:id/questions/send`
- `POST /api/briefs/:id/reanalyze`
- `POST /api/briefs/:id/approve`

## Final Test Checklist

- Run `npm run build` and confirm both applications compile.
- Submit "I want a modern website for my business, quickly" and confirm it produces unclear items, missing decisions, and relevant questions.
- Confirm every confirmed and unclear `sourceQuote` is an exact substring of the original request or a client answer.
- Send and answer a clarification question, then re-analyze and confirm a higher brief version is created.
- Log in as two different clients and confirm neither can read the other's request detail.
- Confirm a client cannot call employee endpoints or approve a brief.
- Confirm approved brief content is shown to the client and drafts remain hidden.
- Test the print/PDF view and the initial/re-analysis retry states.
- Test invalid JSON, missing API keys, provider timeouts, and rate-limit responses from a safe local environment.
