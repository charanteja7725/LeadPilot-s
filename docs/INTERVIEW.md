# Explain LeadPilot in an interview

## A 60-second explanation

“LeadPilot helps a user turn known facts about a business prospect into an outreach draft. React collects the brief. A same-origin Vercel API route forwards it to a Node backend on Render using a shared secret. The backend validates the input, calls Gemini with a JSON schema, validates the returned object with Zod, and sends it back. The user reviews the assessment and edits the email and two follow-ups. History is optional and lives in the browser.”

Be clear about which parts you built with AI assistance and what you personally understand. Do not call the project deployed or the live integration tested until those steps have been verified.

## Questions you should be able to answer

**Why React and a separate Node backend?** React meets the frontend requirement, and Node exposes a clear REST API. Separate Vercel/Render services match the deployment goal. A single-host application would also be reasonable and would reduce infrastructure complexity.

**What protects the API key?** It exists only as a Render environment variable. The browser calls a proxy; it never calls Gemini directly. The shared backend secret is also server-only. Never put secrets in a `VITE_` variable or Git.

**Why validate twice?** Input validation prevents malformed or oversized requests. Structured output guides the model, but the backend still validates it because a model or provider can fail, truncate output, or return something unexpected.

**What does a fit score mean?** An AI estimate based on supplied information, not a statistically validated probability. It has no calibration dataset or proven correlation with sales conversion.

**What happens on failure?** Missing configuration returns 503; invalid input returns 400; quota/rate limits return 429; timeouts return 504; malformed provider output returns 502. The UI shows an actionable message. There is no silent fake-result fallback.

**How do you prevent invented claims?** Separate trusted instructions from untrusted user data, ask for missing information, prohibit unsupported claims in the system prompt, and require human review. These are mitigations, not guarantees.

**Is this an agent?** It is a bounded AI-assisted workflow with one model call. An agent would usually select and execute tools in a loop toward a goal. LeadPilot does not autonomously research prospects or send messages.

**How would you scale it?** Add authentication, a database with per-user ownership, distributed rate limiting, provider spend controls, a queue for batches, and observable background jobs. Do not claim these are already present.

**What did tests prove?** The automated tests cover the HTTP and validation pipeline and simulated provider responses/errors. They do not prove actual Gemini access, output quality, deployed networking or browser behavior.

## Study order after applying

1. Trace `src/App.tsx` → `api/generate.js` → `server/proxy.js` → `server/app.js` → `server/ai.js` and back.
2. Practise promises, `async/await`, `try/catch`, object/array transformations and TypeScript unions.
3. Explain controlled inputs, state, effects, request cancellation and local storage in React.
4. Explain POST, JSON, status codes, validation, timeouts, environment variables and server/client boundaries.
5. Learn tokens, context windows, sampling, hallucinations and structured output.
6. Break the project deliberately: remove the key, corrupt a response, exceed field lengths, simulate rate limits, and explain the behavior.
7. Practise a branch/commit/pull-request workflow and describe how a deployment differs from a local build.
8. As a later extension, add retrieval over an approved product knowledge base, then add narrowly scoped tool calling. Learn embeddings and evaluation before claiming RAG expertise.

## Three short exercises

- Add a fourth tone across the shared schema, UI and tests without weakening validation.
- Add a provider-stubbed test for a malformed JSON response, then explain why schema-constrained generation alone is insufficient.
- Replace browser history with authenticated database storage and explain how you prevent one user reading another user's drafts.
