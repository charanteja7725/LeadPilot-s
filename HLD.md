# LeadPilot — High-Level Design (HLD)

## 1. Purpose and scope
LeadPilot is a human-reviewed B2B sales outreach drafting application. It converts a user-supplied business offering and lead brief into a lead-fit estimate, supporting reasons, missing-information questions, an initial email and two follow-ups. It does not send emails or autonomously research prospects. This document describes the current source architecture, not a claim of verified production operation.

## 2. Architecture
```mermaid
flowchart TD
 U[User] --> UI[React TypeScript Vite UI]
 UI -->|Same-origin HTTP JSON| P[Vercel Node proxy]
 P -->|HTTPS shared secret| B[Render Node HTTP API]
 B --> V[Zod input validation and request limits]
 V --> A[Gemini REST integration]
 A --> G[Google Gemini API]
 G --> A
 A --> O[JSON parsing and Zod output validation]
 O --> B
 B --> P
 P --> UI
 UI -->|Explicit save| S[Browser localStorage]
 UI --> E[Copy and text or JSON export]
```

## 3. Components and responsibilities
| Component | Source | Responsibility |
|---|---|---|
| Web client | src/App.tsx, src/styles.css | Brief entry, sample leads, health status, generation, editable drafts, history and exports |
| Shared contracts | shared/schema.js | Input and output validation, provider JSON schema |
| Edge-facing proxy | api/generate.js, api/health.js, server/proxy.js | Same-origin interface, HTTPS forwarding and shared-secret authentication |
| Application service | server/app.js, server/index.js | Node HTTP routing, body limits, validation, quota checks and response envelope |
| Model adapter | server/ai.js | Prompt construction, Gemini REST call, timeout, output validation and safe error mapping |
| Persistence | src/App.tsx | Opt-in browser-local history, maximum 30 records; no server database |
| Verification | tests/api.test.js, .github/workflows/ci.yml | Provider-stubbed tests and CI configuration |

## 4. Main data flow
1. User enters offering, company, context, tone and goal. Browser validates the brief using the shared schema.
2. Browser posts JSON to /api/generate; the production proxy forwards it to the backend with a server-only secret.
3. Backend checks method, secret, content type, body size, schema, per-client limit and daily budget.
4. Adapter sends the validated brief as untrusted JSON data and a separate system instruction to Gemini; response is constrained to a JSON schema.
5. Backend rejects incomplete or invalid responses, returns a validated result with ID, timestamp, model, source and duration.
6. User reviews, edits, copies or exports drafts and may explicitly save a record to browser history.

## 5. Deployment topology
Vite builds static frontend assets for Vercel. Vercel Node functions forward API calls to a Render Node service via HTTPS. render.yaml and vercel.json define deployment configuration. Local Vite development proxies /api to port 3001; the Node service may also serve built static assets. Node 22.13+ is required. Actual public deployment and live provider operation require independent verification (see README.md).

## 6. Security, reliability and trade-offs
- GEMINI_API_KEY remains on the backend; BACKEND_SHARED_SECRET is server-only. Production generation rejects missing or invalid proxy secrets.
- Request body maximum: 16,000 bytes. Per-client limit: 10 requests per 15 minutes; per-process daily limit: 200 attempts.
- Provider timeout is 45 seconds; proxy timeout is 55 seconds; client generation timeout is 65 seconds.
- Prompt instructions prohibit invented facts and treat user data as untrusted; schema validation ensures shape, not factual truth. Human review is required.
- No server-side lead database, user authentication, automatic delivery, RAG/vector retrieval or autonomous agents are implemented.
- In-memory quotas reset on restart and are not distributed. Shared quota storage and authenticated accounts are future options, not current features.

## 7. Related documentation
See [LLD](LLD.md), [PRD](PRD.md), [README](README.md) and [API tests](tests/api.test.js).
