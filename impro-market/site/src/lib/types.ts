export interface Env {
  DB: D1Database; ASSETS: Fetcher;
  BOT_TOKEN?: string; WEBHOOK_SECRET?: string; SETUP_TOKEN?: string;
  CLICK_SERVICE_ID?: string; CLICK_MERCHANT_ID?: string; CLICK_SECRET_KEY?: string;
  PAYME_MERCHANT_ID?: string; PAYME_KEY?: string;
  AI?: { run(model: string, input: unknown): Promise<any> }; AI_MODEL?: string; ANTHROPIC_API_KEY?: string; ANTHROPIC_MODEL?: string; LLM_PROVIDER?: string; TG_API?: string;
}
export interface User { id: number; phone: string; name: string | null; role: "customer" | "seller" | "admin"; admin_role: string | null; status: string; lang: string; }
export type Vars = { user: User | null; cart: string; lang: string; d?: string; seller?: { id: number; store_id: number; status: string; commission_pct: number | null; store_name: string } | null };
