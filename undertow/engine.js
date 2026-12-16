/* Undertow engine: the game's rules without any screen, shared by the app (index.html) and the
   text-message server (server/). It owns the clock, the tide, the buoy, the story API, beats and
   replies. The app adds drawing, sound and calls through the host hooks.
   Times: game time g is ms since the save's epoch; real time = epoch + g. Local time is in the
   player's time zone S.tz (an IANA name), so the server (which runs in UTC) agrees with the phone. */
(function () {
  "use strict";
  const H = 3600e3, D = 864e5;
  const norm = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, "");
  function hash(s) { let x = 0x811c9dc5; s = "ut1:" + s; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619) >>> 0; } return x.toString(16).padStart(8, "0"); }
  const OPP = { rising: "falling", falling: "rising", "high slack": "low slack", "low slack": "high slack" };
  const TP = 12.42 * H, T0 = Date.UTC(2026, 0, 1, 3, 17);
  function rnd(n) { let x = Math.imul(n ^ 0x9e3779b9, 2654435761) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; x ^= x >>> 13; return (x >>> 0) / 4294967296; }

  // time zone offset (ms to add to UTC to get local wall time) for a real moment t
  const fmts = {};
  function tzOff(tz, t) {
    if (!tz) return -new Date(t).getTimezoneOffset() * 6e4;
    try {
      const f = fmts[tz] || (fmts[tz] = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }));
      const p = {}; for (const x of f.formatToParts(new Date(t))) p[x.type] = +x.value || 0;
      return Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute, p.second) - Math.floor(t / 1000) * 1000;
    } catch (e) { return -new Date(t).getTimezoneOffset() * 6e4; }
  }

  function create(ST, host) {
    host = host || {};
    const hook = (k, ...a) => host[k] ? host[k](...a) : undefined;
    let S = null;
    let liveCtx = { at: 0, live: false };
    const E = {};

    // ---- clock ----
    const realNow = () => host.now ? host.now() : Date.now();
    const gnow = () => S.clk.ga + (realNow() - S.clk.ra) * S.clk.sp;
    const realOf = g => S.clk.ra + (g - S.clk.ga) / S.clk.sp;     // the real moment a game time comes round
    function setSpeed(sp) { S.clk.ga = gnow(); S.clk.ra = realNow(); S.clk.sp = sp; }
    function skipTo(g) { const n = gnow(); if (g > n) S.clk.ga += g - n; }
    // a Date whose UTC fields are the player's local wall time
    const ldate = g => { const t = S.epoch + g; return new Date(t + tzOff(S.tz, t)); };
    const fromLocal = ms => { let t = ms - tzOff(S.tz, ms); t = ms - tzOff(S.tz, t); return t - S.epoch; };   // local wall ms -> game time
    const z2 = x => String(x).padStart(2, "0");
    const fmtTime = g => { const d = ldate(g); return z2(d.getUTCHours()) + ":" + z2(d.getUTCMinutes()); };
    const fmtDay = g => ldate(g).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
    const dayName = g => ldate(g).toLocaleDateString(undefined, { weekday: "long", timeZone: "UTC" });
    const wkShort = g => ldate(g).toLocaleDateString(undefined, { weekday: "short", timeZone: "UTC" });
    const sameDay = (a, b) => ldate(a).toISOString().slice(0, 10) === ldate(b).toISOString().slice(0, 10);
    function fmtWhen(g) { const n = gnow(), t = fmtTime(g); if (sameDay(n, g)) return t; if (n - g < 6 * D) return wkShort(g) + " " + t; return fmtDay(g) + " " + t; }
    function nextMidnight(g) { const d = ldate(g); d.setUTCHours(24, 0, 0, 0); return fromLocal(d.getTime()); }
    function inQuiet(g) { if (!S.opts.quiet || S.clk.sp !== 1) return false; const h = ldate(g).getUTCHours(), a = S.opts.qs, b = S.opts.qe; return a > b ? (h >= a || h < b) : (h >= a && h < b); }
    function quietEnd(g) { let t = g; for (let i = 0; i < 48 && inQuiet(t); i++) { const d = ldate(t); d.setUTCMinutes(0, 0, 0); d.setUTCHours(d.getUTCHours() + 1); t = fromLocal(d.getTime()); } return Math.max(g, t); }

    // ---- tide and buoy ----
    function tide(g) {
      const t = S.epoch + g, ph = ((t - T0) % TP + TP) % TP / TP, h = 2.6 + 1.9 * Math.cos(2 * Math.PI * ph), fromHigh = ph * TP, toHigh = TP - fromHigh, low = Math.abs(fromHigh - TP / 2), w = 40 * 6e4;
      let word = ph < .5 ? "falling" : "rising";
      if (fromHigh < w || toHigh < w) word = "high slack"; else if (low < w) word = "low slack";
      return { h, word };
    }
    function buoy(at) {
      const k = Math.round((S.epoch + at) / H), r = rnd(k), r2 = rnd(k + 7), wx = S.wx;
      let vis = 1.6 + r * 8.2;
      if (wx) { if (Math.abs(at - wx.a) < H / 2) vis = 4.2; else if (Math.abs(at - wx.b) < H / 2) vis = 12.6; else if (Math.abs(at - wx.a) <= 5 * H) vis = 2.2 + r * 2.9; else if (Math.abs(at - wx.b) <= 5 * H) vis = 9.6 + r * 2.4; }
      const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
      return { vis: Math.round(vis * 10) / 10, wind: dirs[Math.floor(r2 * 8)] + " " + (4 + Math.floor(r2 * 18)) + " kn", sea: 7.4 + rnd(k + 3) * 1.6 };
    }

    // ---- story API ----
    function placeIn(t) { for (const [k, re] of ST.PLACES) if (re.test(t)) return k; return null; }
    const save = () => hook("save");
    const badge = (k, n) => hook("badge", k, n);
    const api = {
      get S() { return S; }, get name() { return S.name || "friend"; },
      now: () => gnow(), fmtDay, fmtTime, dayName, nextMidnight, tide, buoy, placeIn, dayStart: g => nextMidnight(g) - D,
      has: f => !!S.f[f], flag(f, v) { if (!S.f[f]) { S.f[f] = v === undefined ? true : v; (S.ft = S.ft || {})[f] = liveCtx.at || gnow(); save(); } },
      asking: who => Object.keys(S.a).some(k => ST.ASKS[k] && ST.ASKS[k].who === who),
      ask(id) { if (!S.solved[id] && !(id in S.a)) S.a[id] = gnow(); },
      trust(w, d) { S.trust[w] = (S.trust[w] || 0) + d; },
      leak() { S.leaks++; api.flag("leak1"); if (S.leaks >= 2) api.flag("leak2"); },
      compromise(who) { if (!S.f.compromised) { S.compAt = gnow(); api.flag("compromised"); api.leak(); api.leak(); api.trust("mara", -2); } },
      check: (t, hs) => hs.includes(hash(norm(t))),
      clue(text) { if (!S.clues.some(c => c.t === text)) { S.clues.push({ t: text, at: gnow() }); badge("note", 1); } },
      person(id) { if (!S.people.includes(id)) S.people.push(id); },
      addPhoto(id) { if (!S.photos.includes(id)) { S.photos.push(id); badge("media", 1); } },
      addAudio(id) { if (!S.audio.includes(id)) { S.audio.push(id); badge("media", 1); } },
      sms(who, text, o) { push(Object.assign({ ch: "sms", who, text }, o || {})); },
      mail(who, subj, text, o) { push(Object.assign({ ch: "mail", who, subj, text }, o || {})); },
      call(who, lines, o) { o = o || {}; if (host.call) host.call(who, lines, o); else missed(who, lines, o, liveCtx.at); },
      ending(id, sec) { if (!S.ending) { S.ending = { id, at: gnow(), real: realNow() + (liveCtx.live ? (sec || 10) * 1000 : 1500) }; save(); } }
    };

    function push(o) {
      const d = o.delay || 0;
      const it = { id: ++S.seq, ch: o.ch, who: o.who, text: o.text, subj: o.subj, at: liveCtx.at + d * 1000, dir: o.dir || "in",
        showAt: liveCtx.live ? realNow() + d * 1000 : 0, read: o.dir === "out", num: o.num, sign: o.sign, att: o.att, choices: o.choices, reply: o.reply, audio: o.audio };
      if (o.tide) { const w = tide(liveCtx.at).word; it.tide = o.tide === "fake" ? OPP[w] : w; }
      if (o.via) it.via = o.via;
      if (o.att) o.att.forEach(a => { if (a.t === "photo") api.addPhoto(a.id); if (a.t === "audio") api.addAudio(a.id); });
      S.items.push(it); save();
      return it;
    }
    function missed(who, lines, o, at) {
      liveCtx.at = at;
      if (!o.noAnswer) push({ ch: "missed", who, text: "" });
      const it = push({ ch: "vm", who, text: o.vm || lines.map(l => l[1]).join(" "), audio: o.audio });
      if (o.audio) S.audio.includes(o.audio) || S.audio.push(o.audio);
      return it;
    }

    // ---- beats ----
    function condOk(b) { return (b.need || []).every(f => S.f[f] || S.fired[f]) && !(b.not || []).some(f => S.f[f]); }
    function metAt(b) { const ft = S.ft || {}; let m = 0; for (const f of b.need || []) m = Math.max(m, ft[f] != null ? ft[f] : (S.fired[f] != null ? S.fired[f] : gnow())); return m; }
    // fire every beat that is due; returns true if anything changed
    function tick() {
      if (!S || !S.started) return false;
      const n = gnow();
      let changed = false;
      for (let pass = 0; pass < 6; pass++) {
        let any = false;
        for (const b of ST.BEATS) {
          if (S.fired[b.id]) continue;
          if (!condOk(b)) { if (b.not && (b.not || []).some(f => S.f[f]) && S.due[b.id]) delete S.due[b.id]; continue; }
          if (S.due[b.id] == null) { const t = b.at ? b.at(S) : metAt(b) + (b.delay || 0) * H; if (t == null) continue; S.due[b.id] = t; }
          const due = quietEnd(S.due[b.id]);
          if (n >= due) {
            S.fired[b.id] = due; liveCtx = { at: due, live: (n - due) / S.clk.sp < 90e3 };
            try { b.run(api); } catch (e) { console.error("beat", b.id, e); }
            any = changed = true;
          }
        }
        if (!any) break;
      }
      liveCtx = { at: n, live: true };
      for (const k of Object.keys(S.a)) { const q = ST.ASKS[k]; if (q && q.until && S.f[q.until]) { delete S.a[k]; changed = true; } }
      for (const l of ST.LEADS) { const k = "lead_" + l.id; if (!S.hints[k] && l.open(S) && !l.done(S)) { S.hints[k] = n; changed = true; } }
      return changed;
    }
    function nextEvent() {
      const n = gnow(); let m = Infinity;
      for (const b of ST.BEATS) { if (S.fired[b.id] || !condOk(b)) continue; let t = S.due[b.id]; if (t == null) t = b.at ? b.at(S) : metAt(b) + (b.delay || 0) * H; if (t != null && t > n) m = Math.min(m, quietEnd(t)); }
      return m;
    }

    // ---- the player acts ----
    function live() { liveCtx = { at: gnow(), live: true }; }
    function choose(itemId, cid) {
      const it = S.items.find(i => i.id === itemId); if (!it || it.chosen || !it.choices) return false;
      const c = it.choices.find(c => c.id === cid); if (!c) return false;
      it.chosen = cid; live();
      push({ ch: it.ch, who: it.who, text: c.label.replace(/^"|"$/g, ""), dir: "out", subj: it.subj ? "Re: " + it.subj : undefined, via: E.via });
      try { ST.CHOICES[cid](api); } catch (e) { console.error(e); }
      save(); return true;
    }
    // a reply by text (ch "sms") or email (ch "mail", subj = the subject replied to)
    function reply(ch, who, text, subj, replyTo) {
      live();
      const o = push({ ch, who, text, dir: "out", subj: ch === "mail" ? "Re: " + (subj || "") : undefined, via: E.via });
      if (replyTo) o.replyTo = replyTo;
      let done = false;
      for (const id of Object.keys(S.a)) {
        const q = ST.ASKS[id]; if (!q || q.who !== who) continue;
        const ws = text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).map(w => hash(w));
        const ok = q.test ? q.test(text, api) : ((q.ans || []).includes(hash(norm(text))) || (q.words || []).some(h => ws.includes(h)));
        if (ok) { delete S.a[id]; S.solved[id] = gnow(); try { q.right(api, text); } catch (e) { console.error(e); } done = true; break; }
      }
      if (!done) done = ST.onReply(who, text, api);
      if (!done) {
        const id = Object.keys(S.a).find(k => ST.ASKS[k] && ST.ASKS[k].who === who);
        if (id) { const q = ST.ASKS[id], k = (S.hints["w_" + id] = (S.hints["w_" + id] || 0) + 1); const w = q.wrong[(k - 1) % q.wrong.length]; ch === "mail" ? api.mail(who, subj ? "Re: " + subj : "Re:", w, { delay: 3 }) : api.sms(who, w, { delay: 3, tide: who === "mara" }); }
      }
      save(); return o;
    }
    const visible = it => !it.showAt || it.showAt <= realNow();

    Object.assign(E, {
      use(s) { S = s; if (S && !S.tz) { try { S.tz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) {} } return E; },
      get S() { return S; }, api, via: undefined,
      get live() { return liveCtx; }, setLive(at, isLive) { liveCtx = { at, live: isLive }; }, goLive: live,
      gnow, realOf, setSpeed, skipTo, ldate, fmtTime, fmtDay, dayName, wkShort, fmtWhen, nextMidnight, inQuiet, quietEnd,
      tide, buoy, placeIn, push, missed, tick, nextEvent, condOk, choose, reply, visible, hash, norm, OPP, rnd
    });
    return E;
  }

  const ENGINE = { create, hash, norm, tzOff, H, D };
  if (typeof window !== "undefined") window.UT_ENGINE = ENGINE;
  if (typeof globalThis !== "undefined") globalThis.UT_ENGINE = ENGINE;
})();
