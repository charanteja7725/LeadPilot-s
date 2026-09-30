# LeadPilot — AI Sales Outreach Assistant

A focused full-stack project for turning user-provided B2B lead facts into a fit assessment, an initial email and two follow-ups. Built with React, TypeScript, Vite, Node.js and the Gemini REST API.

**Current status:** Source implementation and production build are complete. Twelve automated backend tests pass using a stubbed provider. A real Gemini request and public Vercel/Render deployment have **not yet been verified**. No live demo URL is claimed until that verification is complete.

## Features

- Business and lead brief with validation, three fictional sample leads, tone and goal controls.
- Server-side Gemini integration with structured JSON output and independent Zod validation.
- Fit estimate with reasons and questions for missing information. The score is not a conversion prediction.
- Editable initial email and two follow-up drafts; copy and text/JSON download.
- Opt-in browser history, up to 30 results, with open, edit, save and delete controls.
- Explicit, handwritten example that works without credentials and is always labelled.
- Error handling for missing configuration, invalid input, provider quota, timeouts and malformed output.
- Private server-to-server proxy, bounded input, per-client request limits and a per-process daily limit.
- No automatic email sending, scraping, contact enrichment or invented analytics.

## Architecture

```text
Browser: React + TypeScript (Vercel static build)
  POST /api/generate
Vercel Node function: same-origin proxy
  HTTPS + BACKEND_SHARED_SECRET
Render: Node HTTP API
  Validate input → Gemini → validate JSON → return result
Browser: review/edit → copy/export → optional local storage
```

The API key stays on Render. The browser never receives it. The Vercel proxy avoids a cross-origin browser API dependency. The Node API has no Express dependency; its request handling uses the standard library.

## Local setup

Requires Node 22.13 or later.

```bash
npm ci
cp .env.example .env
# Set GEMINI_API_KEY and a model supported by your Gemini account in .env.
npm run dev:api
```

In another terminal:

```bash
npm run dev
```

Open the URL printed by Vite. It proxies `/api` to port 3001. Leave `BACKEND_SHARED_SECRET` empty for local development; production requires it. Without a key, the handwritten example remains available and Generate returns an explicit configuration error.

```bash
npm test       # Provider-stubbed API/reliability tests, no paid calls
npm run build # Type-check and production bundle
```

To serve the built frontend and API together locally:

```bash
SERVE_STATIC=true npm start
```

## Deploy: Render backend

1. Create a Render Blueprint from this repository using `render.yaml`, or create a Node web service manually.
2. Use `npm ci --omit=dev` as the build command, `npm start` as the start command and `/api/health` as the health path.
3. Set `NODE_ENV=production`, `GEMINI_API_KEY`, `GEMINI_MODEL`, and `BACKEND_SHARED_SECRET`. The Blueprint generates the shared secret; enter the API key in Render's environment settings, never in Git.
4. Save the actual service URL and securely copy the shared secret to the Vercel project.

## Deploy: Vercel frontend and proxy

1. Import this GitHub repository into a new Vercel project with the Vite framework and repository root directory.
2. `vercel.json` supplies the build command, output directory, proxy function duration and response headers.
3. Set `BACKEND_URL` to the actual HTTPS Render service URL and `BACKEND_SHARED_SECRET` to the same secret used on Render.
4. Deploy. There are **no `VITE_` secret variables**.

Free Render services may sleep; the UI reports a wake-up/unavailable error and allows retry. Do not mistake a working frontend or `/api/health` for proof that AI generation works.

## Before sharing the live link

- Confirm `/api/health` through Vercel returns `aiConfigured: true`.
- Generate with each fictional sample lead and verify the result is labelled AI-generated.
- Verify the backend request log and the returned model/result correspond to a real provider response.
- Edit each email, copy it, export both formats, save, reload, reopen and delete a test draft.
- Test at mobile width, keyboard navigation and invalid inputs.
- Check that no secret is present in the client build or repository.
- Confirm Vercel preview/production access allows your intended reviewers to open the URL.

## Reliability and limitations

The provider is instructed to treat all input fields as untrusted data and to use only supplied facts. This reduces risk; it does not prove factual accuracy or eliminate prompt injection. A person must review every draft. Follow-ups are proposed drafts, not scheduled or sent messages.

Input validation limits request size and field lengths. Response validation rejects missing fields, invalid scores, empty drafts and any result without exactly two follow-ups. Provider errors are mapped to safe messages without returning raw provider responses or secrets.

Rate limits are in memory: 10 requests per client per 15 minutes and 200 attempts per process per UTC day. They reset on restart and are not a distributed quota. Set provider-side spend/quota limits for a public deployment; production multi-instance use needs shared rate-limit storage and authentication.

Browser history is device-local, not a database. The application does not write briefs to a server database; Google processes generation input under the configured account's terms. Hosting providers may retain operational request metadata. Do not paste confidential information into the demo.

## JD alignment

| LitLabs requirement | Evidence in this project |
| --- | --- |
| HTML/CSS/JS and a frontend framework | Responsive React interface with TypeScript |
| Backend functionality and REST APIs | Node API, validation, Vercel proxy |
| AI API experience | Gemini request, structured schema, output validation |
| Git/GitHub | Source, lockfile, CI and setup documentation |
| Workflow automation | Brief → assessment → three editable outreach drafts |
| Deployed application | Configuration included; deployment verification still pending |

Agents, RAG, vector databases and MCP are optional JD bonuses, not implemented features. This is an AI-assisted workflow, not an autonomous sales agent.

See [the interview guide](docs/INTERVIEW.md) for project explanations and practice exercises.

## Resume wording

After a real AI request and deployment are verified, this wording accurately describes the intended completed project:

> Built a React/TypeScript and Node.js sales outreach assistant integrating Gemini to produce structured lead-fit assessments and three editable outreach drafts. Added request/output validation, provider error handling, browser history and exports; deployed the frontend and API to Vercel and Render.

Until verification, say **implemented** the integration and deployment configuration. Do not claim a working live AI demo, users, conversion improvements or measured time savings.

## References

- [Gemini structured outputs](https://ai.google.dev/gemini-api/docs/generate-content/structured-output)
- [Render Blueprint specification](https://render.com/docs/blueprint-spec)
- [Vercel Vite documentation](https://vercel.com/docs/frameworks/frontend/vite)
