/**
 * Server-only AI Gateway client.
 *
 * This file must never be imported into client code: it reads the gateway API
 * key from a server-only env var and talks to the gateway directly. The gateway
 * is OpenAI-compatible (Vercel AI Gateway by default), so the same code works
 * with any OpenAI-compatible provider just by changing the env vars.
 */

import "server-only";

export class GatewayNotConfiguredError extends Error {
  constructor() {
    super("AI gateway is not configured");
    this.name = "GatewayNotConfiguredError";
  }
}

const BASE_URL = process.env.AI_GATEWAY_BASE_URL || "https://ai-gateway.vercel.sh/v1";
const CHAT_MODEL = process.env.AI_CHAT_MODEL || "anthropic/claude-3.5-haiku";
const EMBED_MODEL = process.env.AI_EMBED_MODEL || "openai/text-embedding-3-small";

function apiKey(): string {
  const key = process.env.AI_GATEWAY_API_KEY;
  if (!key) throw new GatewayNotConfiguredError();
  return key;
}

export function isGatewayConfigured(): boolean {
  return !!process.env.AI_GATEWAY_API_KEY;
}

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

/** Call the gateway's chat-completions endpoint and return the reply text. */
export async function chatComplete(
  messages: ChatMessage[],
  opts: { temperature?: number; maxTokens?: number } = {},
): Promise<string> {
  const res = await fetch(`${BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey()}`,
    },
    body: JSON.stringify({
      model: CHAT_MODEL,
      messages,
      temperature: opts.temperature ?? 0.3,
      max_tokens: opts.maxTokens ?? 700,
    }),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Gateway chat error ${res.status}: ${detail.slice(0, 300)}`);
  }
  const json = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  return json.choices?.[0]?.message?.content?.trim() ?? "";
}

/** Embed one or more strings. Used to build and query the knowledge base. */
export async function embed(input: string[]): Promise<number[][]> {
  const res = await fetch(`${BASE_URL}/embeddings`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey()}`,
    },
    body: JSON.stringify({ model: EMBED_MODEL, input }),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Gateway embed error ${res.status}: ${detail.slice(0, 300)}`);
  }
  const json = (await res.json()) as { data?: { embedding: number[] }[] };
  return (json.data ?? []).map((d) => d.embedding);
}
