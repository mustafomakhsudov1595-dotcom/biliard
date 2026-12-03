// LLM access with provider fallback, budget guard and usage log.
// Providers: "mock" (tests) → Anthropic (if ANTHROPIC_API_KEY) → Cloudflare Workers AI (binding AI).
import type { Env } from "./types";
import { rateLimit } from "./auth";

export interface Msg { role: "user" | "assistant"; content: string }
export interface LLMReq { system: string; messages: Msg[]; max?: number; temp?: number; json?: boolean }
export type LLMRes = { ok: true; text: string; model: string } | { ok: false; error: string };

export const DEFAULT_WAI_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";

export function providerOf(env: Env): "mock" | "anthropic" | "workers-ai" | "none" {
  if (env.LLM_PROVIDER === "mock") return "mock";
  if (env.ANTHROPIC_API_KEY) return "anthropic";
  if (env.AI) return "workers-ai";
  return "none";
}

async function callRaw(env: Env, r: LLMReq): Promise<LLMRes> {
  const prov = providerOf(env);
  if (prov === "mock") return { ok: true, text: mockReply(r), model: "mock" };
  if (prov === "anthropic") {
    const model = env.ANTHROPIC_MODEL ?? "claude-haiku-5-5";
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST", headers: { "content-type": "application/json", "x-api-key": env.ANTHROPIC_API_KEY!, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model, max_tokens: r.max ?? 600, temperature: r.temp ?? 0.3, system: r.system, messages: r.messages }),
    });
    const j: any = await res.json().catch(() => ({}));
    const text = j?.content?.map((b: any) => b.text ?? "").join("") ?? "";
    return res.ok && text ? { ok: true, text, model } : { ok: false, error: j?.error?.message ?? `anthropic ${res.status}` };
  }
  if (prov === "workers-ai") {
    const model = env.AI_MODEL ?? DEFAULT_WAI_MODEL;
    const out: any = await env.AI!.run(model, { messages: [{ role: "system", content: r.system }, ...r.messages], max_tokens: r.max ?? 600, temperature: r.temp ?? 0.3 });
    const text = typeof out === "string" ? out : out?.response ?? out?.choices?.[0]?.message?.content ?? "";
    return text ? { ok: true, text: String(text), model } : { ok: false, error: "empty response" };
  }
  return { ok: false, error: "AI provider not configured" };
}

async function dailyUsed(db: D1Database) { return (await db.prepare("SELECT COUNT(*) n FROM ai_logs WHERE at>=date('now')").first<{ n: number }>())?.n ?? 0; }
export async function aiEnabled(db: D1Database) { return (await db.prepare("SELECT v FROM settings WHERE k='ai_enabled'").first<{ v: string }>())?.v !== "0"; }

// Guarded call: global switch, daily cap, per-actor hourly limit, log. `actor` e.g. "u:12", "tg:555", "ip:1.2.3.4"
export async function ask(env: Env, req: LLMReq, o: { kind: string; actor: string; perHour?: number; userId?: number | null; chatId?: string }): Promise<LLMRes> {
  const db = env.DB;
  if (!(await aiEnabled(db))) return { ok: false, error: "disabled" };
  const cap = Number((await db.prepare("SELECT v FROM settings WHERE k='ai_daily_cap'").first<{ v: string }>())?.v ?? 3000);
  if ((await dailyUsed(db)) >= cap) return { ok: false, error: "daily_cap" };
  if (!(await rateLimit(db, `ai:${o.actor}`, o.perHour ?? 30, 3600))) return { ok: false, error: "rate_limited" };
  const t0 = Date.now(); let res: LLMRes;
  try { res = await callRaw(env, req); } catch (e: any) { res = { ok: false, error: String(e?.message ?? e).slice(0, 200) }; }
  const inC = req.system.length + req.messages.reduce((a, m) => a + m.content.length, 0);
  try { await db.prepare("INSERT INTO ai_logs(kind,user_id,chat_id,ok,ms,model,in_chars,out_chars,note) VALUES(?,?,?,?,?,?,?,?,?)").bind(o.kind, o.userId ?? null, o.chatId ?? null, res.ok ? 1 : 0, Date.now() - t0, res.ok ? res.model : null, inC, res.ok ? res.text.length : 0, res.ok ? null : res.error.slice(0, 120)).run(); } catch {}
  return res;
}

// Extract a JSON object from model output (models sometimes wrap it in prose/fences).
export function parseJson<T = any>(text: string): T | null {
  const m = text.match(/\{[\s\S]*\}/); if (!m) return null;
  try { return JSON.parse(m[0]) as T; } catch { return null; }
}

// Deterministic stand-in used by tests (LLM_PROVIDER=mock). Mirrors the JSON contracts of the real prompts.
function mockReply(r: LLMReq): string {
  const last = r.messages[r.messages.length - 1]?.content ?? "";
  if (r.system.includes("[PLANNER]")) {
    const price = last.match(/(\d[\d\s]*)\s*(ming|so'?m|mln|million)?\s*(gacha|dan arzon|ostida)/i);
    return JSON.stringify({ intent: /yetkaz|qaytar|to'lov|dostavka/i.test(last) ? "policy" : /operator|odam/i.test(last) ? "human" : "search", query: last.replace(/[^\p{L}\p{N} ]/gu, " ").split(/\s+/).filter((w) => w.length > 2).slice(0, 3).join(" "), max_price: price ? Number(price[1].replace(/\s/g, "")) * (price[2]?.toLowerCase() === "ming" ? 1000 : 1) : null });
  }
  if (r.system.includes("[WRITER]")) return "MOCK: topilgan mahsulotlar ro'yxati quyida.";
  if (r.system.includes("[DESCRIBE]")) return JSON.stringify({ title: "MOCK sarlavha", description: "MOCK tavsif", specs: [["Rang", "Qora"]], keywords: ["mock"] });
  if (r.system.includes("[MODERATE]")) return JSON.stringify({ risk: "low", flags: [], suggestion: "approve", reason: "MOCK" });
  if (r.system.includes("[TICKET]")) return "MOCK javob qoralamasi.";
  return "MOCK";
}
