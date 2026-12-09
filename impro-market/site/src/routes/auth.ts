import { newApp, render, go, safeNext, fval, h, csrfOk } from "../app";
import { hashPassword, verifyPassword, createSession, destroySession, normPhone, validPhone, rateLimit } from "../lib/auth";
import { audit } from "../lib/shop";
export const authRoutes = newApp();

const form = (kind: "login" | "register", next: string, err = "", v: Record<string, string> = {}, area = "") => h`
<div class="authw"><div class="authb"><b>IMPRO MARKET</b><span>Sizning tanlovingiz. Bizning imkoniyatimiz.</span><ul><li>Tekshirilgan sotuvchilar</li><li>Butun respublika bo'ylab yetkazish</li><li>14 kun ichida qaytarish</li></ul></div><div class="card authc"><h1 style="margin-top:0">${area ? area : kind === "login" ? "Kirish" : "Ro'yxatdan o'tish"}</h1>
${err ? h`<div class="alert err" role="alert">${err}</div>` : ""}
<form method="post" novalidate>
 <input type="hidden" name="next" value="${next}">
 ${kind === "register" ? h`<div class="f"><label for="n">Ism</label><input id="n" name="name" value="${v.name ?? ""}" required autocomplete="name"></div>` : ""}
 <div class="f"><label for="p">Telefon raqam</label><input id="p" name="phone" inputmode="tel" placeholder="+998 90 123 45 67" value="${v.phone ?? ""}" required autocomplete="tel"><span class="hint">O'zbekiston raqami: +998 XX XXX XX XX</span></div>
 <div class="f"><label for="pw">Parol</label><input id="pw" name="password" type="password" required minlength="8" autocomplete="${kind === "login" ? "current-password" : "new-password"}">${kind === "register" ? h`<span class="hint">Kamida 8 belgi, harf va raqam</span>` : ""}</div>
 <button class="btn block">${kind === "login" ? "Kirish" : "Ro'yxatdan o'tish"}</button></form>
 ${area.startsWith("Admin") ? "" : h`<p class="sm muted center" style="margin-top:16px">${kind === "login" ? h`Akkaunt yo'qmi? <a style="color:var(--v);font-weight:700" href="/register?next=${next}">Ro'yxatdan o'tish</a>` : h`Akkaunt bormi? <a style="color:var(--v);font-weight:700" href="/login?next=${next}">Kirish</a>`}</p>`}
</div></div>`;

authRoutes.get("/login", async (c) => c.get("user") ? go(c, "/account") : render(c, { title: "Kirish", noindex: true, active: "account", body: form("login", safeNext(c.req.query("next"))) }));
authRoutes.get("/register", (c) => render(c, { title: "Ro'yxatdan o'tish", noindex: true, active: "account", body: form("register", safeNext(c.req.query("next"))) }));
authRoutes.get("/seller/login", (c) => render(c, { title: "Seller Center — kirish", noindex: true, body: form("login", "/seller/dashboard", "", {}, "Seller Center — kirish") }));
authRoutes.get("/admin/login", (c) => render(c, { title: "Admin — kirish", noindex: true, body: form("login", "/admin/dashboard", "", {}, "Admin panel — kirish") }));

authRoutes.post("/login", async (c) => {
  if (!csrfOk(c)) return c.text("Forbidden", 403);
  const b = await c.req.parseBody(); const phone = normPhone(fval(b, "phone")); const next = safeNext(fval(b, "next"));
  const ip = c.req.header("cf-connecting-ip") ?? "x";
  if (!(await rateLimit(c.env.DB, `login:${ip}:${phone}`, 8, 600))) return render(c, { title: "Kirish", noindex: true, body: form("login", next, "Juda ko'p urinish. 10 daqiqadan keyin qayta urinib ko'ring.", { phone: fval(b, "phone") }) }, 400);
  const u = await c.env.DB.prepare("SELECT id,password_hash,status,role FROM users WHERE phone=?").bind(phone).first<any>();
  const ok = u && u.status === "active" && (await verifyPassword(fval(b, "password"), u.password_hash));
  if (!ok) { if (!u) await verifyPassword("x", "pbkdf2$100000$AAAAAAAAAAAAAAAAAAAAAA==$AAAA"); return render(c, { title: "Kirish", noindex: true, body: form("login", next, "Telefon yoki parol noto'g'ri", { phone: fval(b, "phone") }) }, 400); }
  await createSession(c, u.id); await audit(c.env.DB, u.id, "auth.login", "user", u.id);
  const dest = next !== "/" ? next : u.role === "admin" ? "/admin/dashboard" : u.role === "seller" ? "/seller/dashboard" : "/";
  return go(c, dest);
});
authRoutes.post("/register", async (c) => {
  if (!csrfOk(c)) return c.text("Forbidden", 403);
  const b = await c.req.parseBody(); const phone = normPhone(fval(b, "phone")); const name = fval(b, "name"); const pw = fval(b, "password"); const next = safeNext(fval(b, "next"));
  const v = { name, phone: fval(b, "phone") };
  const err = !name || name.length < 2 ? "Ismingizni kiriting" : !validPhone(phone) ? "Telefon raqam noto'g'ri (+998 XX XXX XX XX)" : pw.length < 8 || !/[A-Za-z]/.test(pw) || !/\d/.test(pw) ? "Parol kamida 8 belgi, harf va raqamdan iborat bo'lsin" : "";
  if (err) return render(c, { title: "Ro'yxatdan o'tish", noindex: true, body: form("register", next, err, v) }, 400);
  if (!(await rateLimit(c.env.DB, `reg:${c.req.header("cf-connecting-ip") ?? "x"}`, 10, 3600))) return render(c, { title: "Ro'yxatdan o'tish", noindex: true, body: form("register", next, "Juda ko'p urinish", v) }, 400);
  if (await c.env.DB.prepare("SELECT 1 x FROM users WHERE phone=?").bind(phone).first()) return render(c, { title: "Ro'yxatdan o'tish", noindex: true, body: form("register", next, "Bu raqam allaqachon ro'yxatdan o'tgan", v) }, 400);
  const r = await c.env.DB.prepare("INSERT INTO users(phone,name,password_hash,lang) VALUES(?,?,?,?)").bind(phone, name, await hashPassword(pw), c.get("lang")).run();
  await createSession(c, r.meta.last_row_id as number); await audit(c.env.DB, r.meta.last_row_id as number, "auth.register", "user", r.meta.last_row_id as number);
  return go(c, next, "ok", "Xush kelibsiz, " + name + "!");
});
authRoutes.post("/logout", async (c) => { if (!csrfOk(c)) return c.text("Forbidden", 403); await destroySession(c); return go(c, "/", "ok", "Tizimdan chiqdingiz"); });

// One-time bootstrap of the first super admin; requires SETUP_TOKEN secret and only works while no admin exists.
authRoutes.get("/admin/setup", async (c) => {
  const has = await c.env.DB.prepare("SELECT 1 x FROM users WHERE role='admin' LIMIT 1").first();
  if (has || !c.env.SETUP_TOKEN) return go(c, "/admin/login");
  return render(c, { title: "Admin sozlash", noindex: true, body: h`<div style="max-width:440px;margin:32px auto" class="card"><h1 style="margin-top:0">Birinchi Super Admin</h1><form method="post" action="/admin/setup">
  <div class="f"><label>Setup token</label><input name="token" type="password" required></div><div class="f"><label>Ism</label><input name="name" required></div><div class="f"><label>Telefon</label><input name="phone" required placeholder="+998..."></div><div class="f"><label>Parol (min 10)</label><input name="password" type="password" minlength="10" required></div><button class="btn block">Yaratish</button></form></div>` });
});
authRoutes.post("/admin/setup", async (c) => {
  if (!csrfOk(c)) return c.text("Forbidden", 403);
  const has = await c.env.DB.prepare("SELECT 1 x FROM users WHERE role='admin' LIMIT 1").first();
  const b = await c.req.parseBody(); const phone = normPhone(fval(b, "phone")); const pw = fval(b, "password");
  if (has || !c.env.SETUP_TOKEN || fval(b, "token") !== c.env.SETUP_TOKEN) return go(c, "/admin/login", "err", "Ruxsat yo'q");
  if (!validPhone(phone) || pw.length < 10) return go(c, "/admin/setup", "err", "Telefon yoki parol noto'g'ri");
  if (await c.env.DB.prepare("SELECT 1 x FROM users WHERE phone=?").bind(phone).first()) return go(c, "/admin/setup", "err", "Bu telefon raqam band");
  const r = await c.env.DB.prepare("INSERT INTO users(phone,name,password_hash,role,admin_role) VALUES(?,?,?, 'admin','super')").bind(phone, fval(b, "name"), await hashPassword(pw)).run();
  await audit(c.env.DB, r.meta.last_row_id as number, "admin.bootstrap", "user", r.meta.last_row_id as number);
  return go(c, "/admin/login", "ok", "Super Admin yaratildi. Endi kiring.");
});
