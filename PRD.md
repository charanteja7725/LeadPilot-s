# LeadPilot — Product Requirements Document (PRD)

## 1. Product overview
LeadPilot is an AI-assisted sales outreach drafting tool for students, small business operators and sales staff who need a starting point for relevant B2B outreach. Users supply known lead facts and review generated text before using it.

## 2. Problem statement
Manually turning a business offering and prospect context into a consistent outreach brief, fit rationale and follow-up drafts can be repetitive. Generic AI prompts may produce unstructured responses or invent facts. LeadPilot provides a guided input form, a constrained result schema and a human editing workflow.

## 3. Objectives and non-goals
Objectives: collect relevant lead facts; generate structured, editable drafts; explain uncertain fit and missing evidence; support export and optional local history; present actionable failure messages.
Non-goals: automatic email delivery, scraping, lead enrichment, CRM sync, conversion prediction, autonomous agents, vector retrieval or multi-user cloud storage.

## 4. User journey
Open the studio, enter offering and prospect details (or choose a fictional sample), choose tone and outreach goal, generate, inspect the fit estimate and supporting evidence, edit the initial email and two follow-ups, copy/export and optionally save to browser history. An explicitly labelled handwritten example is available without an API key.

## 5. Functional requirements and acceptance criteria
| ID | Requirement | Acceptance criterion |
|---|---|---|
| FR-01 | Guided lead brief | Required fields and length rules are enforced; invalid fields produce messages |
| FR-02 | Tone and goal selection | User can choose one of three supported tones and one of three goals |
| FR-03 | AI generation | Valid input with working configuration returns structured Gemini output |
| FR-04 | Fit assessment | Result has integer score 0–100, summary, reasons and missing-information questions; score is labelled as an estimate |
| FR-05 | Outreach drafts | Result contains one initial email and exactly two follow-ups with nonempty subjects and bodies |
| FR-06 | Editing and export | User can edit drafts, copy content and export text or JSON |
| FR-07 | History | Explicitly saved drafts can be reopened and deleted; history is limited to 30 browser-local records |
| FR-08 | Examples | Fictional samples populate the form; handwritten output is labelled as an example |
| FR-09 | Failure handling | Invalid input, missing configuration, quota, timeout and malformed responses display actionable errors; no fake AI success |
| FR-10 | Health status | Health endpoint indicates whether the backend is reachable and AI credentials are configured |

## 6. Non-functional requirements
| ID | Requirement | Acceptance criterion |
|---|---|---|
| NFR-01 | Secret protection | API key stays on backend; production generation requires proxy secret |
| NFR-02 | Bounded requests | Maximum 16,000-byte body; 10 requests per client per 15 minutes and 200 attempts per process per UTC day |
| NFR-03 | Reliability | Provider timeout 45 seconds; malformed or incomplete results rejected |
| NFR-04 | Usability | Responsive interface, clear busy/error states, editable drafts and retry path |
| NFR-05 | Data minimization | No server database for lead briefs; history is opt-in and browser-local |
| NFR-06 | Responsible output | Prompt instructs model to use supplied facts, avoid deceptive claims and express uncertainty; human review remains mandatory |
| NFR-07 | Maintainability | Shared contracts, separate UI/proxy/service/AI modules and automated API tests |

## 7. Validation plan and success criteria
Run the provider-stubbed API tests and production build. For production acceptance, verify health via the frontend proxy, generate with each of the three fictional samples using real Gemini credentials, inspect provenance and response shape, exercise editing/copy/export/history, and test invalid inputs, mobile layout and keyboard navigation. Confirm secrets are not present in the client bundle. No measured conversion uplift, time savings or live performance benchmark is claimed.

## 8. Scope and release status
Core source implementation and deployment configuration exist. The repository README reports twelve passing stubbed tests and a complete build, but real Gemini requests and public deployment were not verified there. A successful health check alone does not prove real generation. Future improvements may include authenticated accounts, shared quota storage and additional quality evaluation. They are not presented as implemented.

## 9. Traceability
FR-01–05: shared/schema.js, server/ai.js, server/app.js, src/App.tsx. FR-06–08: src/App.tsx and shared/examples.js. FR-09–10: server/app.js, server/proxy.js, server/ai.js. NFR tests: tests/api.test.js. Architecture and component details: [HLD](HLD.md), [LLD](LLD.md).
