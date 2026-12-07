# Budget Coach — a Closed-RAG AI coach for the ADHD Budgeting App

Tech Fleet **AI Development Residency — Week 7: AI Agent-Based App Experiences.**

The Week 7 challenge is to build a **Closed-RAG, agent-based chatbot**. The
published example is a career coach on the O\*NET dataset; this residency applies
each week's lesson to the student's own product, so this is the **same pattern
themed for the [ADHD Budgeting App](https://week-3-adhd-budgeting-app-seven.vercel.app)**:
a calm money coach for adults with ADHD that answers **only** from two private
sources — the user's own financial records and a curated ADHD-budgeting knowledge
base — never the open web or the model's general knowledge.

## What it does

- **Conversational coach**, not a search box: it holds a multi-turn conversation,
  remembers context, asks clarifying questions, and helps build a small plan
  toward the user's goal.
- **Grounded in the user's real money**: after logging in with their ADHD
  Budgeting App account, the coach can answer "what's safe to spend?", "where did
  my money go?", "what bills are coming up?" from the user's **own** Supabase
  records (owner-only Row Level Security — it can never see anyone else's data).
- **Grounded in a trusted knowledge base**: ADHD + budgeting questions are
  answered from a curated, **sourced** knowledge base (CDC, Harvard, CFPB, PLOS
  ONE, W3C/COGA), not the open internet.
- **Shows its sources**: every answer displays which knowledge-base sources and
  whether the user's own records were used.
- **Honest about its limits**: if an answer isn't in the data, it says so instead
  of guessing, and never invents a number, bill, or statistic.

## Architecture — the "three kids in a coat" (three-layer agent)

Per the Week 7 lesson, this is the recommended **UI → data brain → model via a
service layer** design:

| Layer | What | Where |
|---|---|---|
| **Presentation** | Next.js 14 + MUI chat UI, matched to the ADHD Budgeting App theme; shows progress and renders cited sources | `app/chat`, `components/chat` |
| **Data / "brain"** | Two closed sources: live RLS-scoped SQL over the user's Supabase tables, and an in-repo knowledge base (chunked, optionally embedded) | `lib/retrieval/*`, `data/knowledge-base.json` |
| **Service layer** | Server-only `/api/chat` route: sanitise input → collect grounding data → compile the gateway call → send → return. The AI key never leaves the server. | `app/api/chat`, `lib/ai/*` |

The model is used **only** to interpret questions and phrase grounded answers.
Every figure about the user's money is computed in code from real records and
handed to the model as text — the model never calculates or invents them.

### How retrieval works

- **Personal finance** (`lib/retrieval/userFinance.ts`): queries the signed-in
  user's `accounts`, `transactions`, `bills`, `categories`, `incomes`, `settings`
  (RLS-scoped) and computes a grounded snapshot — balances, safe-to-spend,
  upcoming bills, spending by category, and transactions matching the question.
- **Knowledge base** (`lib/retrieval/knowledgeBase.ts`): dependency-free
  **lexical** retrieval by default; an optional **semantic** (cosine on
  embeddings) upgrade activates automatically once you run `npm run kb:embed`.

## Tech stack

Next.js 14 (App Router) · React 18 · Material UI v5 · Supabase (Auth + Postgres +
RLS, shared with the ADHD Budgeting App) · an OpenAI-compatible **AI Gateway**
(**OpenRouter** by default; any OpenAI-compatible provider works via env vars) ·
hosted on Vercel.

## Setup & run locally

```bash
npm install
cp .env.local.example .env.local   # then fill in the values
npm run dev                         # http://localhost:3000
```

### Environment variables

| Variable | Where it's used | Notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | browser + server | Same project as the ADHD Budgeting App |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | browser + server | Public anon key; RLS does the protecting |
| `AI_GATEWAY_API_KEY` | **server only** | Gateway key (OpenRouter `sk-or-…`) — never exposed to the browser |
| `AI_GATEWAY_BASE_URL` | server | OpenAI-compatible base URL (default: `https://openrouter.ai/api/v1`) |
| `AI_CHAT_MODEL` | server | One or more model slugs, comma-separated; tried in order with fallback on 429/errors |
| `AI_APP_URL` | server | Optional; sent to OpenRouter as `HTTP-Referer` |
| `AI_EMBED_MODEL` | server | e.g. `openai/text-embedding-3-small` (only needed for `kb:embed`) |

Because the gateway is OpenAI-compatible, swapping providers (OpenRouter ↔ Vercel
AI Gateway ↔ others) is **env-only** — no code change. The service layer tries the
listed chat models in order and falls back automatically when a free model is
rate-limited.

No secret is committed: `.env.local` is git-ignored and `.env.local.example`
documents every variable.

### Optional: enable semantic retrieval

```bash
npm run kb:embed   # writes data/knowledge-base.embeddings.json
```

## Deploy

Hosted on Vercel. Set the same environment variables in the Vercel project
settings (keep `AI_GATEWAY_API_KEY` server-side — do **not** prefix it with
`NEXT_PUBLIC_`). Because the coach shares the ADHD Budgeting App's Supabase
project, users log in with the same account and see the same data.

## Project layout

```
app/
  api/chat/route.ts     # service layer: the grounded orchestrator
  chat/page.tsx         # the coach screen
  login, signup, auth/  # Supabase auth (shared accounts)
components/chat/        # chat UI
data/knowledge-base.json # the curated, sourced "brain"
lib/ai/                 # gateway client + Closed-RAG prompt builder
lib/retrieval/          # finance + knowledge-base retrieval
lib/supabase/           # Supabase SSR helpers
docs/adr/               # architecture decision records
scripts/embed-kb.mjs    # optional embeddings builder
```
