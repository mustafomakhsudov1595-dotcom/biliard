// Staff permissions. Server-side only; UI merely hides links.
export const ADMIN_ROLES: Record<string, string[]> = {
  super: ["*"],  // includes telegram, ai
  finance: ["finance", "payments", "refunds", "commissions", "payouts", "analytics", "orders:view", "audit"],
  operations: ["sellers", "products", "categories", "orders", "orders:view", "shipments", "users:view", "users", "analytics", "support", "disputes"],
  moderator: ["products", "reviews", "ai:use"],
  support: ["support", "ai:use", "disputes", "orders:view", "users:view", "pii", "reviews", "refunds:request"],
  marketing: ["promotions", "banners", "cms", "analytics", "telegram"],
  logistics: ["shipments", "orders:view", "orders"],
};
export const ROLE_LABELS: Record<string, string> = { super: "Super Admin", finance: "Moliya", operations: "Operatsiyalar", moderator: "Moderator", support: "Mijozlar qo'llab-quvvatlashi", marketing: "Marketing analitik", logistics: "Logistika menejeri" };
export const can = (role: string | null | undefined, perm: string) => { if (!role) return false; const p = ADMIN_ROLES[role]; return !!p && (p.includes("*") || p.includes(perm)); };
