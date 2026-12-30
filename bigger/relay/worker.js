/* bigger's message passer. Players connect here, never to each other, so nobody sees anyone else's internet address.
   Nothing is saved or logged: it only hands each message to the other people in the same room. */
import { DurableObject } from "cloudflare:workers";
const OK = ["https://playmonke.github.io"], MAXG = 5, BIG = 65536, PER10 = 420, STALE = 12000;
export class MyDurableObject extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.seen = new Map(); this.rate = new Map(); }
  host() { return this.ctx.getWebSockets("host").find(w => w.readyState === 1); }
  guest(id) { return this.ctx.getWebSockets("g:" + id).find(w => w.readyState === 1); }
  guests() { return this.ctx.getWebSockets("guest").filter(w => w.readyState === 1); }
  shut(ws, code, why) { if (code > 3999) try { ws.send(`{"x":${code}}`); } catch (e) {} try { ws.close(code, why); } catch (e) {} }
  no(code) { const p = new WebSocketPair(); p[1].accept(); p[1].send(`{"x":${code}}`); p[1].close(code, ""); return new Response(null, { status: 101, webSocket: p[0] }); }
  async fetch(req) {
    const role = new URL(req.url).searchParams.get("as"), old = this.host();
    if (role === "host") {
      if (old) {
        if (Date.now() - (this.seen.get("h") || 0) < STALE) return this.no(4009);
      }
      for (const w of this.ctx.getWebSockets()) this.shut(w, 4001, "");
      const p = new WebSocketPair(); this.ctx.acceptWebSocket(p[1], ["host"]); p[1].serializeAttachment({ r: "h", k: crypto.randomUUID() });
      this.seen.set("h", Date.now()); p[1].send('{"o":1}');
      return new Response(null, { status: 101, webSocket: p[0] });
    }
    if (!old) return this.no(4004);
    if (this.guests().length >= MAXG) return this.no(4003);
    const id = "g" + crypto.randomUUID().replace(/-/g, "").slice(0, 14), p = new WebSocketPair();
    this.ctx.acceptWebSocket(p[1], ["guest", "g:" + id]); p[1].serializeAttachment({ r: "g", id });
    p[1].send('{"o":1}'); old.send(JSON.stringify({ o: id }));
    return new Response(null, { status: 101, webSocket: p[0] });
  }
  webSocketMessage(ws, raw) {
    const a = ws.deserializeAttachment(), me = a.r === "h" ? "h" : a.id, now = Date.now();
    if (typeof raw !== "string" || raw.length > BIG) return this.shut(ws, 4008, "");
    let q = this.rate.get(me); if (!q || now - q.t > 10000) this.rate.set(me, q = { t: now, n: 0 });
    if (++q.n > PER10) return this.shut(ws, 4008, "");
    this.seen.set(me, now);
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    if (!Array.isArray(m)) return;
    if (me === "h") {
      /* from the host: a list of [who, message]. who is a player, a list of players, or 0 for everyone */
      const out = new Map();
      for (const e of m) {
        if (!Array.isArray(e)) continue;
        const [to, d] = e;
        if (d === undefined) { const g = this.guest(to); if (g) this.shut(g, 4000, ""); continue; }
        const L = to === 0 ? this.guests().map(g => g.deserializeAttachment().id) : Array.isArray(to) ? to : [to];
        for (const id of L) { if (!out.has(id)) out.set(id, []); out.get(id).push(d); }
      }
      for (const [id, L] of out) { const g = this.guest(id); if (g) try { g.send(JSON.stringify({ d: L })); } catch (e) {} }
    } else { const h = this.host(); if (h) try { h.send(JSON.stringify({ f: me, d: m })); } catch (e) {} }
  }
  gone(ws) {
    const a = ws.deserializeAttachment(); if (!a) return;
    if (a.r === "h") { const h = this.host(); if (!h || h.deserializeAttachment()?.k === a.k) { this.seen.delete("h"); for (const g of this.ctx.getWebSockets("guest")) this.shut(g, 4001, ""); } }
    else { this.rate.delete(a.id); this.seen.delete(a.id); const h = this.host(); if (h) try { h.send(JSON.stringify({ c: a.id })); } catch (e) {} }
  }
  webSocketClose(ws, code) { this.gone(ws); this.shut(ws, 1000, ""); }
  webSocketError(ws) { this.gone(ws); }
}
export default {
  async fetch(req, env) {
    const u = new URL(req.url), m = /^\/r\/([A-Za-z0-9-]{4,40})$/.exec(u.pathname), from = req.headers.get("Origin") || "";
    if (!m || req.headers.get("Upgrade") !== "websocket") return new Response("bigger's message passer is running.", { headers: { "content-type": "text/plain" } });
    if (!OK.includes(from) && !(env.LOCAL && from.startsWith("http://127.0.0.1"))) return new Response("no", { status: 403 });
    /* the player's address and other details stop here: only the room and the role are passed on */
    const ns = env.MY_DURABLE_OBJECT, to = new Request("https://room/?as=" + (u.searchParams.get("as") === "host" ? "host" : "guest"), { headers: { Upgrade: "websocket" } });
    return ns.get(ns.idFromName(m[1])).fetch(to);
  }
};
