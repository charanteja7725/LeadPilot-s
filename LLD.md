# LeadPilot — Low-Level Design (LLD)

## 1. Module interfaces
| Module | Interface | Behavior |
|---|---|---|
| shared/schema.js | leadSchema, resultSchema, responseJsonSchema | Strict Zod input/output contracts and Gemini JSON schema |
| server/app.js | createApp({ env, generator, serveStatic }) | Creates Node HTTP server; injects generator for tests |
| server/ai.js | generateOutreach(input, { env, fetchImpl, timeoutMs }) | Calls Gemini and returns { result, model } |
| server/ai.js | ApiError(status, code, message) | Typed service error |
| server/proxy.js | proxy(req, res, route, fetchImpl) | Forwards health or generation to configured HTTPS backend |
| src/App.tsx | App, generate, persist, save, editDraft | UI state, API calls, local persistence and editing |

## 2. API contract
| Method and path | Input | Successful response |
|---|---|---|
| GET /api/health | None | 200: status, aiConfigured, service |
| POST /api/generate | application/json lead brief | 200: result, model, id, createdAt, source='ai', durationMs |

Production POST requests require the server-to-server x-leadpilot-secret header. Proxy attaches x-leadpilot-client for quota identity. Never expose the secret to the browser.

### Lead input example
```json
{
  "businessName": "Demo Studio",
  "offering": "A scheduling tool for small service businesses.",
  "company": "Example Services",
  "contactName": "",
  "role": "",
  "industry": "Services",
  "context": "The company manages appointments manually today.",
  "tone": "Professional",
  "goal": "Offer a product demo"
}
```
businessName and company: 2–100 characters; offering: 20–2000; context: 20–3000; optional contactName, role and industry: up to 100. Strings are trimmed. Tone is Professional, Friendly or Direct. Goal is Book a discovery call, Offer a product demo or Start a conversation. Unknown fields are rejected.

### Output model
- score: integer 0–100, uncertain fit estimate, not conversion probability.
- summary: nonempty string, up to 1200 characters.
- reasons and missingInformation: each 1–5 nonempty strings, up to 600 characters each.
- email: subject and body; followUps: exactly two objects with the same fields.
- subject: 1–200 characters; body: 1–4000 characters. The prompt asks for fewer than 150 words; the schema does not independently enforce word count.
- Envelope: UUID id, ISO timestamp createdAt, source, model and durationMs.

## 3. Generation sequence
```mermaid
sequenceDiagram
 participant U as React UI
 participant P as Vercel proxy
 participant B as Node API
 participant G as Gemini
 U->>U: leadSchema.safeParse
 U->>P: POST /api/generate
 P->>B: HTTPS JSON + shared secret
 B->>B: Validate input and quotas
 B->>G: generateContent with system instruction and JSON schema
 G-->>B: Candidate response
 B->>B: Check STOP, parse JSON, resultSchema.parse
 B-->>P: Result envelope or safe error
 P-->>U: HTTP status and JSON
 U->>U: Validate envelope, display editable drafts
```

## 4. Error handling
| HTTP status | Examples |
|---|---|
| 400 | INVALID_JSON, VALIDATION_ERROR with field errors |
| 401 | UNAUTHORIZED proxy secret |
| 404/405 | NOT_FOUND, METHOD_NOT_ALLOWED |
| 413/415 | BODY_TOO_LARGE, CONTENT_TYPE |
| 429 | RATE_LIMIT, DAILY_LIMIT, AI_QUOTA |
| 502 | AI_UNAVAILABLE, INVALID_AI_OUTPUT |
| 503 | AI_NOT_CONFIGURED, AI_CONFIGURATION, BACKEND_UNAVAILABLE |
| 504 | AI_TIMEOUT |
Unexpected backend errors map to a safe 500 response. Provider response bodies and secrets are not returned. Client displays errors, supports cancellation and resets busy state in finally.

## 5. Data storage
Browser key: leadpilot.history.v1. Saved record contains id, createdAt, source ('ai' or 'example'), input, result and optional model/durationMs. History loads through Zod validation, falls back to an empty array on failure, deduplicates by ID and retains at most 30 records. No MongoDB, SQL tables or vector index exist in this repository. The backend maintains an in-memory Map of client count/expiry and a UTC-day budget counter.

## 6. Implementation details
- UI uses useState for inputs, errors, results and history; useEffect checks health and manages cleanup; useRef tracks active requests.
- A new generation aborts an earlier request; stale results are ignored by comparing the controller reference.
- Backend reads body chunks with a 16,000-byte bound, validates the shared secret with timingSafeEqual, removes expired quota entries and increments quotas before calling the generator.
- Model adapter uses GEMINI_MODEL (default gemini-2.5-flash), temperature 0.4, maxOutputTokens 6000, application/json response format and a 45-second timeout. Only STOP candidates are accepted; thought parts are excluded before parsing.
- Handwritten examples are explicitly marked and are not substituted for failed AI generation.

## 7. Testing and verification
Run npm ci, npm test and npm run build. tests/api.test.js defines twelve provider-stubbed tests covering sample schema, health, invalid input, missing key, proxy authentication, successful response, request errors, output schema, provider failures, incomplete output, prompt injection data separation and client rate limiting. These tests do not prove real model quality or production availability. This documentation change does not rerun the tests.

See [HLD](HLD.md) and [PRD](PRD.md).
