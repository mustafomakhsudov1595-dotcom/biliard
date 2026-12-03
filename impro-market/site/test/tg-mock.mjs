// Minimal fake Telegram Bot API for tests. Records every call; GET /_log, POST /_reset.
import http from "node:http";
let log = [], mid = 100;
http.createServer((req, res) => {
  let b = ""; req.on("data", (d) => (b += d)); req.on("end", () => {
    const send = (o) => { res.setHeader("content-type", "application/json"); res.end(JSON.stringify(o)); };
    if (req.url === "/_log") return send(log);
    if (req.url === "/_reset") { log = []; return send({ ok: true }); }
    const m = req.url.match(/^\/bot([^/]+)\/(\w+)/); if (!m) { res.statusCode = 404; return send({ ok: false }); }
    let p = {}; try { p = JSON.parse(b || "{}"); } catch {}
    log.push({ method: m[2], p });
    if (m[2] === "getMe") return send({ ok: true, result: { id: 1, is_bot: true, username: "improtest_bot" } });
    if (p.chat_id === "666") return send({ ok: false, error_code: 403, description: "Forbidden: bot was blocked by the user" });
    send({ ok: true, result: m[2].startsWith("send") ? { message_id: ++mid } : true });
  });
}).listen(8799, "127.0.0.1", () => console.log("tg mock on 8799"));
