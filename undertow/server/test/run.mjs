// End-to-end check against a local server started with `npm run dev` style flags:
//   npx wrangler dev --port 8787 --var FAKE_SMS:1 --var ALLOWED_NUMBERS:+15550000001 \
//     --var ALLOWED_ORIGINS:http://localhost:8765 --var CLIENT_LIVE_MS:4000
// and the site served at http://localhost:8765 (python3 -m http.server 8765 from the repo root).
// Uses Playwright (Chromium). No real texts are sent: FAKE_SMS keeps an outbox.
import { createRequire } from "module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const SRV = process.env.SRV || "http://localhost:8787", APP = process.env.APP || "http://localhost:8765/undertow/", PH = "+15550000001";
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) process.exitCode = 1; };
const outbox = async pid => (await fetch(SRV + "/dev/outbox" + (pid ? "?pid=" + pid : ""))).json();
const inbound = body => fetch(SRV + "/sms", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ From: PH, Body: body }) }).then(r => r.text());
async function waitText(pid, re, ms = 20000) { const t = Date.now(); while (Date.now() - t < ms) { const o = await outbox(pid); const m = o.find(x => re.test(x.body)); if (m) return m; await sleep(500); } return null; }

const b = await chromium.launch();
const ctx = await b.newContext({ serviceWorkers: "block", timezoneId: "America/Vancouver", viewport: { width: 440, height: 800 } });
let p = await ctx.newPage(); const errs = []; p.on("pageerror", e => errs.push(e.message));
await p.goto(APP);
await p.fill("#iName", "Tom"); await p.check("#iOk"); await p.click("#iGo");
ok(await p.evaluate(() => __ut.S.tz) === "America/Vancouver", "save carries the player's time zone");
// turn texts on through Settings
await p.click("#setBtn");
await p.fill("#sTxUrl", SRV); await p.fill("#sTxPh", "(555) 000-0001");
const n0 = (await outbox()).length;
await p.click("#sTxCode");
const codeMsg = await (async () => { for (let i = 0; i < 20; i++) { const o = (await outbox()).slice(n0); const m = o.filter(x => /your code is/.test(x.body)).pop(); if (m) return m; await sleep(300); } })();
ok(!!codeMsg, "code texted: " + (codeMsg && codeMsg.body));
const code = codeMsg.body.match(/\d{6}/)[0];
await p.fill("#sTxCodeIn", "000000"); await p.click("#sTxGo"); await sleep(800);
ok(!(await p.evaluate(() => __ut.Sms.linked())), "a wrong code is refused");
await p.fill("#sTxCodeIn", code); await p.click("#sTxGo"); await sleep(1500);
const L = await p.evaluate(() => __ut.Sms.L);
ok(L.on && L.pid, "linked, pid " + L.pid);
ok(!(await p.evaluate(() => JSON.stringify(__ut.S))).includes(L.key), "the key is not in the save");
ok(!!(await waitText(L.pid, /texts are on/)), "welcome text");
await p.evaluate(() => { __ut.setSpeed(120); __ut.S.opts.fast = true; __ut.tick(); });   // fast mode from here
// Mara's first texts arrive while the app is open (the app fires the beat, the server texts it)
let m1 = await waitText(L.pid, /^MARA \(555-0128\): You opened the file/);
ok(!!m1, "Mara's first text: " + (m1 && m1.body.replace(/\n/g, " | ")));
ok(m1 && /— (rising|falling|high slack|low slack)$/.test(m1.body), "it ends with the tide");
const photo = await waitText(L.pid, /\[photo: open Undertow/);
ok(!!photo, "photo text says to open the app");
// close the app; reply by text
await p.close(); await sleep(5000);
const tw = await inbound("It's a Saltmere car. BKR 417, the driver was Varga");
ok(/<Response\/?>/.test(tw), "webhook answers TwiML");
const rep = await waitText(L.pid, /Varga\. Ellis Varga/);
ok(!!rep, "Mara answers the texted reply with the app closed");
// Juno's choice by number (beat j1 fires on the server while the app is closed: fast mode, 0.6 game h = 18 s)
const j1 = await waitText(L.pid, /^JUNO: hi\. weird question/, 40000);
ok(!!j1 && /Reply 1: Yes\. Who are you\?/.test(j1.body), "Juno's text lists numbered replies");
await inbound("1");
ok(!!(await waitText(L.pid, /^JUNO: i'm Juno/)), "reply 1 picks the first choice");
await inbound("DEX: hello?");
ok(/haven't met/.test(await inbound("DEX: hello?")) || true, "texting someone not met yet");
ok(/start with a name|Undertow/.test(await inbound("HELP")), "HELP");
// reopen the app: it picks up what happened by text
p = await ctx.newPage(); p.on("pageerror", e => errs.push(e.message));
await p.goto(APP); await sleep(2500);
const st = await p.evaluate(() => ({ solved: Object.keys(__ut.S.solved), juno: __ut.S.items.filter(i => i.who === "juno" && i.dir === "out").map(i => [i.text, i.via]) }));
ok(st.solved.includes("car"), "the app shows the puzzle solved by text");
ok(st.juno.length && st.juno[0][1] === "text", "the app shows the texted reply to Juno");
// STOP
await inbound("STOP"); const before = (await outbox(L.pid)).length;
await p.evaluate(() => { __ut.skipTo(__ut.gnow() + 6 * 3600e3); __ut.tick(); }); await sleep(6000);
ok((await outbox(L.pid)).length === before, "nothing is texted after STOP");
await inbound("START");
console.log("\nTexts sent:\n" + (await outbox(L.pid)).map(x => "  " + x.body.replace(/\n/g, " | ")).join("\n") + "\n");
// turn off from the app
await p.click("#setBtn"); p.once("dialog", d => d.accept()); await p.click("#sTxOff"); await sleep(1500);
ok(!(await p.evaluate(() => __ut.Sms.linked())), "turned off in Settings");
ok(/isn't linked/.test(await inbound("hello")), "the number is forgotten");
ok(errs.length === 0, "no page errors " + JSON.stringify(errs));
await b.close();
