# ADR 0001 — Closed-RAG Budget Coach: architecture & requirements fundamentals

- **Status:** Accepted
- **Date:** 2026-12-07
- **Context:** Tech Fleet AI Development Residency, Week 7 — "AI Agent-Based App
  Experiences." The challenge is a Closed-RAG, agent-based chatbot. The published
  example is a career coach on the O\*NET dataset; this residency applies each
  week's lesson to the student's own product, so we build the **same pattern**
  themed for the **ADHD Budgeting App** instead of careers.

## Requirements fundamentals (set before building — lesson step 1)

The coach must:

1. Help an adult with ADHD understand and act on their money, as a **guided,
   multi-turn conversation that can build a plan** toward the user's goals — not a
   one-shot search box. (Lesson deliverable: "full guided conversation and make
   plans for the user based on their goals.")
2. Be a **Closed RAG**: answer **only** from internal sources — never the open
   web, never the model's own general knowledge. If the answer is not in the data,
   say so instead of guessing.
3. **Cite** which source each answer rests on, so the user can verify it.
4. Keep the model call in a **server-side service layer**; the gateway API key
   must never reach the browser or client code.
5. Handle "no good match / out of scope" gracefully — never invent a number,
   transaction, bill, or rule that is not in the data.
6. Stay calm and shame-free (WCAG 2.2 AA + W3C COGA), matching the ADHD Budgeting
   App's visual language.

## Is an agent justified? (lesson step 2 — "don't always build agents")

Yes, but narrowly. The model is used **only** to interpret free-text questions and
to phrase grounded answers conversationally. It is **not** trusted to know the
user's finances or budgeting facts. Everything factual comes from deterministic
retrieval. Where the lesson warns "don't trust the output / don't stop giving it
your own data / don't let it decide for you," we comply by:

- Computing all figures (spending, safe-to-spend, bills due) in code, not the model.
- Passing only retrieved, cited context into the prompt, and instructing the model
  to refuse anything the context does not support.

## Decision — the "three kids in a coat" (Pretend Agent) three-layer design

The lesson's recommended build: **UI → data "brain" → AI model via API service
layer.**

1. **Presentation layer** — a Next.js 14 + MUI chat UI, matched to the ADHD
   Budgeting App theme; shows progress while the agent works and renders the
   sources each answer cites.
2. **Data / "brain" layer — two closed sources, both grounded:**
   - **Personal money:** live, RLS-scoped SQL retrieval over the user's existing
     Supabase tables (`transactions`, `bills`, `categories`, `accounts`,
     `incomes`, `settings`). No new tables — this reuses the ADHD Budgeting App's
     database and Row Level Security so the coach can only ever read the signed-in
     user's own rows.
   - **Coaching knowledge base:** a curated ADHD-budgeting KB, chunked and stored
     **in-repo as JSON with pre-computed embeddings** (built from the project's
     Week 2 research report + the app's own feature docs). Retrieved at question
     time by cosine similarity. Keeping it in-repo (not a new Supabase table) is a
     deliberate choice — the Supabase Management PAT for this project is revoked,
     so new tables/`pgvector` would need manual SQL; an in-repo vector file needs
     no new infrastructure and is fully portable.
3. **Service layer** — a server-only `/api/chat` route that follows the lesson's
   network flow: **clean & sanitise input → collect grounding data (both sources)
   → compile the gateway API call → send prompt + data → receive → return to the
   client.** The AI Gateway key lives in a server-only env var.

## AI Gateway & model

- **Gateway:** Vercel AI Gateway (OpenAI-compatible; the lesson notes providers
  are swappable behind one key). Reached only from the server.
- **Models:** a chat model for answers, an embedding model for KB retrieval; both
  named via env vars so they can be swapped without code changes.

## Consequences

- The coach is a **separate app and repo** from the ADHD Budgeting App, but shares
  its Supabase project and auth, so a user logs in with the same credentials and
  sees the same data (via RLS).
- No secret is committed; `.env.local` is git-ignored and `.env.local.example`
  documents every variable.
- If the knowledge base later outgrows an in-repo file, it can move to Supabase
  `pgvector` without changing the retrieval interface.
