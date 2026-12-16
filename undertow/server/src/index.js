/* Undertow text server (v1.0).
   One Cloudflare Worker, two Durable Objects:
   - Directory (a single instance): which phone belongs to which player, and the sign-in codes.
   - Player (one per player): a copy of the player's save. It runs the same story code as the app
     (../../engine.js, ../../story.js), texts the player through Twilio when something arrives, and
     answers the player's texts. The app keeps its own copy and syncs with this one.
   Routes:
     POST /api/link    { phone }                      text a 6-digit code to an allowed number
     POST /api/verify  { phone, code, tz }            -> { pid, key }
     POST /api/state   { pid, key, base, S }          app sends its save; -> { ok, rev } or { S, rev } if ours is newer
     POST /api/pull    { pid, key, rev }              -> { S, rev } (S only if newer)
     POST /api/test    { pid, key }                   send a test text
     POST /api/unlink  { pid, key }                   stop texts and forget the phone
     POST /sms                                        Twilio's webhook for incoming texts
     GET  /dev/outbox?pid=…                           only with FAKE_SMS=1: texts that would have been sent */
import "./shim.js";
import "../../story.js";
import "../../engine.js";

const ST = globalThis.UT_STORY, P = ST.PEOPLE;
const VERSION = "v1.0";
const NOTE_NAME = { mail: "email", vm: "voicemail" };

// ---------------- helpers ----------------
const json = (o, status, h) => new Response(JSON.stringify(o), { status: status || 200, headers: Object.assign({ "content-type": "application/json" }, h || {}) });
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
const rand = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const sha = async s => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
const e164 = p => /^\+\d{8,15}$/.test(String(p || "")) ? p : "";
function allowed(env, phone) { return String(env.ALLOWED_NUMBERS || "").split(/[\s,]+/).filter(Boolean).includes(phone); }
function cors(env, req) {
  const o = req.headers.get("origin") || "", ok = String(env.ALLOWED_ORIGINS || "").split(/[\s,]+/).filter(Boolean);
  if (!ok.includes(o)) return {};
  return { "access-control-allow-origin": o, "access-control-allow-methods": "POST, GET, OPTIONS", "access-control-allow-headers": "content-type", "access-control-max-age": "86400", vary: "origin" };
}

// Twilio: send one text. With FAKE_SMS=1 nothing is sent; the caller keeps an outbox instead.
async function twilioSend(env, to, body) {
  if (env.FAKE_SMS === "1") return { fake: true };
  const r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${env.TWILIO_ACCOUNT_SID}/Messages.json`, {
    method: "POST",
    headers: { authorization: "Basic " + btoa(env.TWILIO_ACCOUNT_SID + ":" + env.TWILIO_AUTH_TOKEN), "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(env.TWILIO_FROM.startsWith("MG") ? { To: to, MessagingServiceSid: env.TWILIO_FROM, Body: body } : { To: to, From: env.TWILIO_FROM, Body: body })
  });
  if (!r.ok) throw new Error("Twilio " + r.status + ": " + (await r.text()).slice(0, 200));
  return r.json();
}
// Twilio signs every webhook: HMAC-SHA1 of the URL plus the sorted form fields, keyed by the auth token.
async function twilioValid(env, req, params) {
  if (env.FAKE_SMS === "1") return true;
  const sig = req.headers.get("x-twilio-signature") || "";
  let s = req.url; for (const k of [...params.keys()].sort()) s += k + params.get(k);
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(env.TWILIO_AUTH_TOKEN || ""), { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const mac = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(s)))));
  return mac.length === sig.length && mac === sig;
}
const twiml = msg => new Response(`<?xml version="1.0" encoding="UTF-8"?><Response>${msg ? `<Message>${msg.replace(/[<&>]/g, c => ({ "<": "&lt;", "&": "&amp;", ">": "&gt;" }[c]))}</Message>` : ""}</Response>`, { headers: { "content-type": "text/xml" } });

// ---------------- the Worker ----------------
export default {
  async fetch(req, env) {
    const url = new URL(req.url), h = cors(env, req);
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: h });
    try {
      if (url.pathname === "/" || url.pathname === "/health") return json({ ok: true, app: "undertow-sms", version: VERSION, fake: env.FAKE_SMS === "1" }, 200, h);
      if (url.pathname === "/sms" && req.method === "POST") {
        const params = new URLSearchParams(await req.text());
        if (!(await twilioValid(env, req, params))) return new Response("bad signature", { status: 403 });
        const from = params.get("From") || "", body = (params.get("Body") || "").trim();
        const pid = await dir(env).fetch("https://dir/lookup", { method: "POST", body: JSON.stringify({ phone: from }) }).then(r => r.json()).then(j => j.pid);
        if (!pid) return twiml("This number isn't linked to an Undertow game.");
        const r = await player(env, pid).fetch("https://p/inbound", { method: "POST", body: JSON.stringify({ text: body, optOut: params.get("OptOutType") || "" }) }).then(r => r.json());
        return twiml(r.say || "");
      }
      if (url.pathname === "/dev/outbox" && env.FAKE_SMS === "1") {
        const pid = url.searchParams.get("pid");
        return pid ? json(await player(env, pid).fetch("https://p/outbox").then(r => r.json()), 200, h) : json(await dir(env).fetch("https://dir/outbox").then(r => r.json()), 200, h);
      }
      if (req.method !== "POST" || !url.pathname.startsWith("/api/")) return json({ error: "Not found" }, 404, h);
      if (!h["access-control-allow-origin"] && req.headers.get("origin")) return json({ error: "This page isn't allowed to use the text server (ALLOWED_ORIGINS)." }, 403);
      const b = await req.json().catch(() => ({}));
      const op = url.pathname.slice(5);
      if (op === "link" || op === "verify") return json(...await dir(env).fetch("https://dir/" + op, { method: "POST", body: JSON.stringify(b) }).then(async r => [await r.json(), r.status]), h);
      if (!b.pid || !/^[0-9a-f]{32}$/.test(b.pid)) return json({ error: "Not linked" }, 401, h);
      const r = await player(env, b.pid).fetch("https://p/" + op, { method: "POST", body: JSON.stringify(b) });
      return json(await r.json(), r.status, h);
    } catch (e) {
      console.error(e);
      return json({ error: "Server error: " + e.message }, 500, h);
    }
  }
};
const dir = env => env.DIR.get(env.DIR.idFromName("directory"));
const player = (env, pid) => env.PLAYER.get(env.PLAYER.idFromName(pid));

// ---------------- Directory ----------------
export class Directory {
  constructor(ctx, env) { this.ctx = ctx; this.env = env; this.st = ctx.storage; }
  async fetch(req) {
    const op = new URL(req.url).pathname.slice(1), b = req.method === "POST" ? await req.json().catch(() => ({})) : {};
    const env = this.env, phone = e164(b.phone);
    if (op === "lookup") return json({ pid: phone ? await this.st.get("p:" + phone) : null });
    if (op === "outbox") return json(await this.st.get("outbox") || []);
    if (op === "forget") { await this.st.delete("p:" + phone); return json({ ok: true }); }
    if (op === "link") {
      if (!phone) return json({ error: "That doesn't look like a mobile number." }, 400);
      if (!allowed(env, phone)) return json({ error: "This test server only texts numbers on its list (ALLOWED_NUMBERS)." }, 403);
      const c = await this.st.get("c:" + phone) || { sent: [] };
      c.sent = (c.sent || []).filter(t => Date.now() - t < 3600e3);
      if (c.sent.length >= 5) return json({ error: "Too many codes. Try again in an hour." }, 429);
      const code = String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
      c.code = await sha(code); c.exp = Date.now() + 15 * 6e4; c.tries = 0; c.sent.push(Date.now());
      await this.st.put("c:" + phone, c);
      const body = `Undertow: your code is ${code}. If you didn't ask for it, ignore this text.`;
      if (env.FAKE_SMS === "1") { const o = await this.st.get("outbox") || []; o.push({ to: phone, body, at: Date.now() }); await this.st.put("outbox", o.slice(-50)); }
      else await twilioSend(env, phone, body);
      return json({ ok: true });
    }
    if (op === "verify") {
      const c = phone && await this.st.get("c:" + phone);
      if (!c || !c.code || Date.now() > c.exp) return json({ error: "That code has expired. Ask for a new one." }, 400);
      if (c.tries >= 5) return json({ error: "Too many tries. Ask for a new code." }, 429);
      if (await sha(String(b.code || "").replace(/\D/g, "")) !== c.code) { c.tries++; await this.st.put("c:" + phone, c); return json({ error: "That code isn't right." }, 400); }
      await this.st.delete("c:" + phone);
      let pid = await this.st.get("p:" + phone);
      if (!pid) { pid = rand(16); await this.st.put("p:" + phone, pid); }
      const key = rand(24);
      const r = await player(env, pid).fetch("https://p/init", { method: "POST", body: JSON.stringify({ phone, keyHash: await sha(key), tz: b.tz }) });
      if (!r.ok) return json({ error: "Could not set up the game." }, 500);
      return json({ pid, key });
    }
    return json({ error: "Not found" }, 404);
  }
}

// ---------------- Player ----------------
const MAX_BURST = 6;            // at most this many texts in one go; the rest follow 20 s later
const CLIENT_LIVE_MS = 70e3;    // while the app has been in touch this recently, the app fires the story beats
const SMS_WHO = Object.keys(P).filter(k => P[k].chan === "sms" || P[k].chan === "mail");
const ALIAS = { mara: "mara", quill: "mara", juno: "juno", dex: "dex", okafor: "dex", varga: "varga", ellis: "varga", warden: "warden", ruth: "ruth", tidemark: "tidemark", unknown: "fake" };

export class Player {
  constructor(ctx, env) { this.ctx = ctx; this.env = env; this.st = ctx.storage; this.live = +env.CLIENT_LIVE_MS || CLIENT_LIVE_MS; }

  async auth(b) { const kh = await this.st.get("keyHash"); return !!(kh && b.key && await sha(b.key) === kh); }
  async loadS() { const s = await this.st.get("S"); return s ? JSON.parse(s) : null; }
  async saveS(S) { const rev = (await this.st.get("rev") || 0) + 1; await this.st.put({ S: JSON.stringify(S), rev }); return rev; }
  engine(S) { return globalThis.UT_ENGINE.create(ST, {}).use(S); }

  async fetch(req) {
    const op = new URL(req.url).pathname.slice(1), b = req.method === "POST" ? await req.json().catch(() => ({})) : {};
    if (op === "init") {
      await this.st.put({ phone: b.phone, keyHash: b.keyHash, off: false, tz: b.tz || "" });
      await this.text("Undertow: texts are on. The people in the game will text you from this number. Reply to answer them; start with a name (JUNO: …) to choose who. Reply STOP to stop.");
      return json({ ok: true });
    }
    if (op === "outbox") return json(await this.st.get("outbox") || []);
    if (op === "inbound") return json(await this.inbound(b.text || "", b.optOut));
    if (!(await this.auth(b))) return json({ error: "This device isn't linked any more. Turn texts on again in Settings." }, 401);
    await this.st.put("seen", Date.now());
    if (op === "state") {
      const rev = await this.st.get("rev") || 0;
      if (b.base !== rev && !(b.base === -1 && !(await this.st.get("S")))) return json({ S: await this.loadS(), rev });
      const S = b.S; if (!S || S.v !== 1 || !S.clk) return json({ error: "Not a save" }, 400);
      if (await this.st.get("since") == null) {   // what had already arrived before texts were on is not texted
        const E0 = this.engine(S), sent = {};
        for (const it of S.items) if (E0.visible(it) && (it.showAt || it.at <= E0.gnow())) sent[it.id] = 1;
        await this.st.put({ since: 0, sent });
      }
      const nrev = await this.saveS(S);
      await this.run();
      const now = await this.st.get("rev");
      return now === nrev ? json({ ok: true, rev: nrev }) : json({ S: await this.loadS(), rev: now });
    }
    if (op === "pull") {
      const rev = await this.st.get("rev") || 0;
      return json(rev === b.rev ? { rev } : { S: await this.loadS(), rev });
    }
    if (op === "test") { await this.text("Undertow: test text. If you can read this, texts are working."); return json({ ok: true }); }
    if (op === "unlink") {
      const phone = await this.st.get("phone");
      if (phone) { await this.text("Undertow: texts are off. The game carries on in the app."); await dir(this.env).fetch("https://dir/forget", { method: "POST", body: JSON.stringify({ phone }) }); }
      await this.st.deleteAll();
      return json({ ok: true });
    }
    return json({ error: "Not found" }, 404);
  }

  async alarm() { await this.run(); }

  // Fire due beats (unless the app is open and doing it), text whatever has arrived, set the next alarm.
  async run() {
    const S = await this.loadS(); if (!S || !S.started) return;
    if (await this.st.get("off")) { await this.st.deleteAlarm(); return; }
    const E = this.engine(S), now = Date.now();
    const appLive = now - (await this.st.get("seen") || 0) < this.live;
    let changed = false;
    if (!appLive) changed = E.tick();
    const n = await this.flush(S, E);
    if (n) changed = true;
    if (changed) await this.saveS(S);
    await this.schedule(S, E, appLive);
  }

  // Which items have arrived and should become texts
  due(S, E, since, sent) {
    const g = E.gnow(), note = S.opts.smsNote !== false;
    return S.items.filter(it => it.id > since && it.dir === "in" && !sent[it.id] && (it.ch === "sms" || (note && (it.ch === "mail" || it.ch === "vm"))))
      .map(it => ({ it, at: it.showAt || E.realOf(it.at) }))
      .sort((a, b) => a.at - b.at || a.it.id - b.it.id)
      .filter(x => x.at <= Date.now() + 500 && (x.it.showAt || x.it.at <= g + 500));
  }
  async flush(S, E) {
    const since = await this.st.get("since") || 0, sent = await this.st.get("sent") || {};
    const list = this.due(S, E, since, sent).slice(0, MAX_BURST);
    for (const { it } of list) {
      sent[it.id] = 1;
      try { await this.text(this.format(S, it)); } catch (e) { console.error("send", e.message); }
      if (it.who !== "warden") S.lastWho = it.who;
      it.texted = Date.now();
    }
    if (list.length) await this.st.put("sent", sent);
    return list.length;
  }
  async schedule(S, E, appLive) {
    const since = await this.st.get("since") || 0, sent = await this.st.get("sent") || {}, now = Date.now(), g = S.opts.smsNote !== false;
    let next = Infinity;
    for (const it of S.items) {
      if (it.id <= since || it.dir !== "in" || sent[it.id]) continue;
      if (!(it.ch === "sms" || (g && (it.ch === "mail" || it.ch === "vm")))) continue;
      next = Math.min(next, it.showAt || E.realOf(it.at));
    }
    const ne = E.nextEvent();
    if (isFinite(ne)) next = Math.min(next, appLive ? Math.max(E.realOf(ne), now + this.live) : E.realOf(ne));   // while the app is open it fires the beats; check back once it has gone quiet
    if (!isFinite(next)) { await this.st.deleteAlarm(); return; }
    await this.st.setAlarm(Math.max(next, now + 1000));
  }

  format(S, it) {
    const p = P[it.who] || {}, app = this.env.APP_URL || "";
    if (it.ch === "mail") return `Undertow: new email from ${p.full || p.name}: "${it.subj || ""}". Read it in the app${app ? ": " + app : "."} Reply here to answer by email.`;
    if (it.ch === "vm") return `Undertow: missed call from ${p.full || p.name}. Voicemail waiting in the app${app ? ": " + app : "."}`;
    const from = it.who === "mara" ? "MARA" + (it.num ? " (" + it.num + ")" : "") : it.who === "fake" ? p.num : (p.name || "").toUpperCase();
    let t = from + ": " + String(it.text || "").replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1");
    if (it.sign) t += "\n— " + it.sign;
    for (const a of it.att || []) t += a.t === "photo" ? "\n[photo: open Undertow to see it]" : a.t === "audio" ? "\n[recording: open Undertow to hear it]" : a.t === "link" && !String(it.text).includes(a.url) ? "\n" + a.url : "";
    if (it.tide) t += "\n— " + it.tide;
    if (it.choices && !it.chosen) t += "\n" + it.choices.map((c, i) => `Reply ${i + 1}: ${c.label.replace(/^"|"$/g, "")}`).join("\n");
    return t;
  }

  async text(body) {
    const phone = await this.st.get("phone"); if (!phone) return;
    if (this.env.FAKE_SMS === "1") { const o = await this.st.get("outbox") || []; o.push({ to: phone, body, at: Date.now() }); await this.st.put("outbox", o.slice(-200)); return; }
    await twilioSend(this.env, phone, body);
  }

  // A text from the player
  async inbound(raw, optOut) {
    const t = raw.trim(), up = t.toUpperCase();
    if (optOut === "STOP" || /^(STOP|STOPALL|UNSUBSCRIBE|CANCEL|END|QUIT)$/.test(up)) { await this.st.put("off", true); await this.st.deleteAlarm(); return {}; }
    if (optOut === "START" || /^(START|UNSTOP)$/.test(up)) { await this.st.put("off", false); await this.run(); return { say: "Undertow: texts are back on." }; }
    if (/^(HELP|INFO)$/.test(up)) return { say: "Undertow: reply to whoever texted you last, or start with a name to choose: MARA: … JUNO: … DEX: … VARGA: … Reply STOP to stop texts." };
    const S = await this.loadS();
    if (!S || !S.started) return { say: "Undertow: open the app once so your game can reach this number." };
    if (await this.st.get("off")) return {};
    const E = this.engine(S); E.via = "text";
    // who is it for?
    let who = null, text = t;
    const m = t.match(/^@?([A-Za-z]+)\s*[:,]\s*([\s\S]+)$/) || t.match(/^@([A-Za-z]+)\s+([\s\S]+)$/);
    if (m && ALIAS[m[1].toLowerCase()]) { who = ALIAS[m[1].toLowerCase()]; text = m[2].trim(); }
    if (!who) who = S.lastWho || ((S.items.filter(i => i.dir === "in" && i.ch === "sms" && i.who !== "warden" && E.visible(i)).pop() || {}).who);
    if (!who || !P[who]) return { say: "Undertow: start with a name so I know who it's for, like MARA: your message" };
    if (!S.people.includes(who) && who !== "fake") return { say: `Undertow: you haven't met ${P[who].full} yet.` };
    if (P[who].chan === "call") return { say: `Undertow: ${P[who].full} doesn't text. Call from the app's keypad.` };
    if (who === "fake" && !S.items.some(i => i.who === "fake")) return { say: "Undertow: nobody by that name has texted you." };
    S.lastWho = who;
    // a numbered quick reply?
    const open = S.items.filter(i => i.who === who && i.choices && !i.chosen && E.visible(i)).pop();
    if (open) {
      const k = /^\d$/.test(text) ? +text - 1 : open.choices.findIndex(c => c.label.replace(/^"|"$/g, "").toLowerCase() === text.toLowerCase());
      if (k >= 0 && open.choices[k]) { E.choose(open.id, open.choices[k].id); return this.after(S, E); }
      if (/^\d$/.test(text)) return { say: `Undertow: reply ${open.choices.map((c, i) => i + 1).join(" or ")}.` };
    }
    if (P[who].chan === "mail") {
      const last = S.items.filter(i => i.who === who && i.ch === "mail" && i.dir === "in").pop();
      E.reply("mail", who, text, last ? last.subj.replace(/^Re:\s*/i, "") : "", last ? last.id : undefined);
    } else E.reply("sms", who, text);
    return this.after(S, E);
  }
  async after(S, E) {
    const appLive = Date.now() - (await this.st.get("seen") || 0) < this.live;
    if (!appLive) E.tick();
    await this.flush(S, E);
    await this.saveS(S);
    await this.schedule(S, E, appLive);
    return {};
  }
}
