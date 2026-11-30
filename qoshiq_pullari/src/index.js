import { handleUpdate } from './router.js';
import { broadcastTick } from './broadcast.js';
import { tg, fillProfiles } from './lib.js';
import { appPage, handleAdminApi } from './miniapp.js';

const ALLOWED = ['message', 'callback_query', 'poll_answer', 'my_chat_member', 'chat_join_request'];

// Eski bot (telegram:run) qayta ishga tushganda deleteWebhook() chaqiradi — shuni tuzatamiz
export async function ensureWebhook(env) {
  if (!env.PUBLIC_URL || !env.WEBHOOK_SECRET) return;
  const want = `${env.PUBLIC_URL}/tg/${env.WEBHOOK_SECRET}`;
  const info = await tg(env, 'getWebhookInfo');
  if (info.ok && info.result?.url !== want) {
    console.warn('Webhook o\'zgargan/o\'chirilgan, qayta o\'rnatilmoqda');
    await tg(env, 'setWebhook', { url: want, allowed_updates: ALLOWED, max_connections: 100 });
  }
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url), p = url.pathname;
    // Mini App (faqat adminlar): sahifa ochiq, ma'lumot esa faqat imzolangan admin so'roviga beriladi
    if (req.method === 'GET' && p === '/app') return appPage();
    if (req.method === 'GET' && p.startsWith('/api/admin/')) return handleAdminApi(req, env, url);
    if (!env.WEBHOOK_SECRET) return new Response('not configured', { status: 503 });

    // Telegram webhook: darhol 200 qaytaramiz, ishni fonda bajaramiz (Telegram kutmaydi, qotmaydi)
    if (req.method === 'POST' && p === `/tg/${env.WEBHOOK_SECRET}`) {
      let upd; try { upd = await req.json(); } catch { return new Response('bad request', { status: 400 }); }
      ctx.waitUntil(handleUpdate(upd, env, ctx));
      return new Response('OK');
    }
    // Bir marta ochiladigan sozlash: /setup/<WEBHOOK_SECRET>
    if (req.method === 'GET' && p === `/setup/${env.WEBHOOK_SECRET}`) {
      const r = await tg(env, 'setWebhook', { url: `${url.origin}/tg/${env.WEBHOOK_SECRET}`, allowed_updates: ALLOWED, max_connections: 100 });
      return Response.json(r);
    }
    return new Response('OK');
  },

  // Har daqiqada: broadcast'ni bo'laklab yuboradi va webhook o'chib qolgan bo'lsa tiklaydi
  async scheduled(_event, env, ctx) { ctx.waitUntil(Promise.all([broadcastTick(env), ensureWebhook(env), fillProfiles(env)])); },
};
