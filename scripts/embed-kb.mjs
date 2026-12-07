// Builds data/knowledge-base.embeddings.json from data/knowledge-base.json.
// Optional semantic-retrieval upgrade: the app works on lexical search without
// this; run it once (after setting AI_GATEWAY_API_KEY) to enable cosine search.
//
//   npm run kb:embed
//
// Reads env from .env.local if present. No dependencies — plain Node + fetch.

import fs from "node:fs";
import path from "node:path";

function loadEnvLocal() {
  const p = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(p)) return;
  for (const line of fs.readFileSync(p, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

async function main() {
  loadEnvLocal();
  const key = process.env.AI_GATEWAY_API_KEY;
  const base = process.env.AI_GATEWAY_BASE_URL || "https://ai-gateway.vercel.sh/v1";
  const model = process.env.AI_EMBED_MODEL || "openai/text-embedding-3-small";
  if (!key) {
    console.error("AI_GATEWAY_API_KEY is not set (add it to .env.local). Aborting.");
    process.exit(1);
  }

  const kb = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "knowledge-base.json"), "utf8"));
  const chunks = kb.chunks;
  const input = chunks.map((c) => `${c.title}\n${c.text}`);

  console.log(`Embedding ${input.length} chunks with ${model}…`);
  const res = await fetch(`${base}/embeddings`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({ model, input }),
  });
  if (!res.ok) {
    console.error(`Embed request failed ${res.status}: ${await res.text()}`);
    process.exit(1);
  }
  const json = await res.json();
  const records = json.data.map((d, i) => ({ id: chunks[i].id, embedding: d.embedding }));
  const out = path.join(process.cwd(), "data", "knowledge-base.embeddings.json");
  fs.writeFileSync(out, JSON.stringify(records));
  console.log(`Wrote ${records.length} embeddings to ${out}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
