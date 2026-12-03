// Safe HTML templating: every interpolated value is escaped unless wrapped by raw()/produced by h``.
export class Raw { constructor(public s: string) {} toString() { return this.s; } }
export const raw = (s: string) => new Raw(s);
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
export function h(strs: TemplateStringsArray, ...vals: unknown[]): Raw {
  let out = strs[0];
  vals.forEach((v, i) => { out += render(v) + strs[i + 1]; });
  return new Raw(out);
}
function render(v: unknown): string {
  if (v == null || v === false || v === true) return "";
  if (v instanceof Raw) return v.s;
  if (Array.isArray(v)) return v.map(render).join("");
  return esc(String(v));
}
export const e = (v: unknown) => esc(String(v ?? ""));
export const som = (n: number) => new Intl.NumberFormat("ru-RU").format(Math.round(n)).replace(/ /g, " ") + " so'm";
export const slugify = (s: string) => s.toLowerCase().replace(/[ʻʼ'`’‘]/g, "").replace(/[^a-z0-9а-яё]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "item";
