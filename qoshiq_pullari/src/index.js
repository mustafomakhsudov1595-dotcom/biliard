import { handleUpdate } from './router.js';
import { broadcastTick } from './broadcast.js';
import { tg } from './lib.js';

const ALLOWED = ['message', 'callback_query', 'poll_answer', 'my_chat_member', 'chat_join_request'];

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url), p = url.pathname;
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

  // Har daqiqada: davom etayotgan broadcast'ni bo'laklab yuboradi
  async scheduled(_event, env, ctx) { ctx.waitUntil(broadcastTick(env)); },
};
