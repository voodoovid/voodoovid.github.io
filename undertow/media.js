/* Undertow: photos (drawn as SVG, so they stay sharp when zoomed) and sound (Web Audio, made on the fly). */
(function () {
  const D = 864e5;
  const grain = id => `<filter id="g${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="${id.length * 7}"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .55 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>`;
  const vignette = id => `<radialGradient id="v${id}" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".75"/></radialGradient>`;
  const finish = id => `<rect width="1600" height="1200" filter="url(#g${id})" opacity=".35"/><rect width="1600" height="1200" fill="url(#v${id})"/>`;

  function lot(api) {
    const d = new Date(api.S.epoch - 11 * D), dd = String(d.getDate()).padStart(2, "0"), mm = String(d.getMonth() + 1).padStart(2, "0");
    let fence = "";
    for (let x = -40; x < 1640; x += 26) fence += `<line x1="${x}" y1="430" x2="${x + 60}" y2="560" /><line x1="${x + 60}" y1="430" x2="${x}" y2="560" />`;
    let lines = "";
    for (let i = -3; i <= 4; i++) lines += `<path d="M${800 + i * 140} 600 L${800 + i * 520} 1200" stroke="#cfc7a8" stroke-opacity=".28" stroke-width="${6 + Math.abs(i)}"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1200"><defs>${grain("lot")}${vignette("lot")}
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#03050a"/><stop offset="1" stop-color="#18202c"/></linearGradient>
<linearGradient id="tar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#191816"/><stop offset="1" stop-color="#0b0a09"/></linearGradient>
<radialGradient id="lamp" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffcf7a" stop-opacity=".95"/><stop offset=".25" stop-color="#ff9e3d" stop-opacity=".45"/><stop offset="1" stop-color="#ff8a20" stop-opacity="0"/></radialGradient>
<linearGradient id="body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9bec4"/><stop offset=".5" stop-color="#7d8389"/><stop offset="1" stop-color="#3b3f44"/></linearGradient>
<linearGradient id="refl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb35a" stop-opacity=".5"/><stop offset="1" stop-color="#ffb35a" stop-opacity="0"/></linearGradient></defs>
<rect width="1600" height="600" fill="url(#sky)"/>
<path d="M0 470 Q200 420 420 455 T900 440 T1600 460 V600 H0Z" fill="#0b0f16"/>
<rect y="520" width="1600" height="80" fill="#0d1520"/>
<g stroke="#3a4a5c" stroke-width="3">${[1100, 1180, 1260, 1340, 1420, 1500].map(x => `<line x1="${x}" y1="500" x2="${x}" y2="590"/>`).join("")}</g>
<rect x="1060" y="496" width="540" height="14" fill="#2b3644"/>
<g stroke="#5d6672" stroke-width="2" opacity=".6">${fence}</g>
<rect y="600" width="1600" height="600" fill="url(#tar)"/>${lines}
<ellipse cx="300" cy="980" rx="70" ry="260" fill="url(#refl)"/>
<rect x="292" y="160" width="14" height="460" fill="#2a2c30"/><rect x="250" y="150" width="110" height="20" rx="8" fill="#33363b"/>
<circle cx="300" cy="180" r="260" fill="url(#lamp)"/><ellipse cx="300" cy="172" rx="40" ry="10" fill="#fff4d6"/>
<g transform="translate(1260 390)"><rect x="-4" y="0" width="8" height="230" fill="#444"/><rect x="-120" y="-10" width="240" height="120" rx="6" fill="#e9e6da"/><rect x="-112" y="-2" width="224" height="104" rx="4" fill="none" stroke="#1d3f8a" stroke-width="4"/>
<text x="0" y="38" font-family="Arial,Helvetica,sans-serif" font-weight="700" font-size="30" text-anchor="middle" fill="#1d3f8a">PIER 6</text><text x="0" y="66" font-family="Arial,Helvetica,sans-serif" font-size="15" text-anchor="middle" fill="#1d3f8a">PERMIT PARKING ONLY</text><text x="0" y="88" font-family="Arial,Helvetica,sans-serif" font-size="12" text-anchor="middle" fill="#b3261e">VIOLATORS TOWED</text></g>
<ellipse cx="860" cy="925" rx="290" ry="34" fill="#000" opacity=".7"/>
<g transform="translate(860 740)">
<path d="M-250 170 L-262 40 Q-255 -10 -215 -20 L-170 -140 Q-160 -165 -125 -168 L125 -168 Q160 -165 170 -140 L215 -20 Q255 -10 262 40 L250 170 Q245 186 225 186 L-225 186 Q-245 186 -250 170Z" fill="url(#body)"/>
<path d="M-158 -136 Q-150 -152 -125 -154 L125 -154 Q150 -152 158 -136 L192 -34 L-192 -34Z" fill="#0f141b"/>
<path d="M-120 -146 L-40 -146 L-150 -46 L-178 -46Z" fill="#fff" opacity=".07"/>
<rect x="68" y="-70" width="58" height="22" rx="2" fill="#2a9d8f"/><text x="97" y="-61" font-family="Arial,Helvetica,sans-serif" font-weight="700" font-size="8" text-anchor="middle" fill="#fff">SALTMERE</text><text x="97" y="-52" font-family="Arial,Helvetica,sans-serif" font-size="6.5" text-anchor="middle" fill="#e6fffb">FLEET 22</text>
<path d="M-250 -6 L-170 -6 L-176 40 L-254 46Z" fill="#7a0d12"/><path d="M250 -6 L170 -6 L176 40 L254 46Z" fill="#7a0d12"/>
<path d="M-246 0 L-180 0 L-184 22 L-249 26Z" fill="#c4161c" opacity=".8"/><path d="M246 0 L180 0 L184 22 L249 26Z" fill="#c4161c" opacity=".8"/>
<rect x="-210" y="110" width="420" height="50" rx="10" fill="#2a2d31"/>
<rect x="-66" y="72" width="132" height="52" rx="5" fill="#ecebe4" stroke="#222" stroke-width="2"/>
<text x="0" y="83" font-family="Arial,Helvetica,sans-serif" font-size="8" text-anchor="middle" fill="#1d3f8a" letter-spacing="1">HARROW POINT</text>
<text x="0" y="112" font-family="'Courier New',monospace" font-weight="700" font-size="28" text-anchor="middle" fill="#14161a" letter-spacing="1">BKR 417</text>
<text x="0" y="121" font-family="Arial,Helvetica,sans-serif" font-size="6" text-anchor="middle" fill="#555">TIDAL COAST</text>
<path d="M-40 -14 L40 -14" stroke="#c8ccd1" stroke-width="3"/>
<rect x="-240" y="160" width="70" height="40" rx="10" fill="#0c0c0d"/><rect x="170" y="160" width="70" height="40" rx="10" fill="#0c0c0d"/></g>
<g fill="#ffd400" font-family="'Courier New',monospace" font-weight="700" font-size="38" opacity=".9"><text x="1120" y="1150">${dd}/${mm} 02:09:44</text></g>
${finish("lot")}</svg>`;
  }

  function boat() {
    let planks = "";
    for (let y = 870; y < 1200; y += 34) planks += `<line x1="0" y1="${y}" x2="1600" y2="${y + 10}" stroke="#3b2e24" stroke-width="3"/>`;
    let waves = "";
    for (let i = 0; i < 40; i++) waves += `<path d="M${(i * 173) % 1600} ${560 + (i * 37) % 230} q30 -8 60 0" stroke="#9fb1bd" stroke-opacity=".35" stroke-width="3" fill="none"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1200"><defs>${grain("boat")}${vignette("boat")}
<linearGradient id="bsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b7c0c7"/><stop offset="1" stop-color="#dfe3e4"/></linearGradient>
<linearGradient id="bsea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6d7f8a"/><stop offset="1" stop-color="#3e4f5a"/></linearGradient>
<linearGradient id="hull" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f4f2ec"/><stop offset="1" stop-color="#c9c6bd"/></linearGradient></defs>
<rect width="1600" height="560" fill="url(#bsky)"/><path d="M0 470 Q300 380 620 430 T1250 400 T1600 430 V560 H0Z" fill="#7e8b8f"/><path d="M0 520 Q400 470 800 505 T1600 500 V560 H0Z" fill="#5f6c70"/>
<rect y="550" width="1600" height="320" fill="url(#bsea)"/>${waves}
<g transform="translate(1020 560)">
<path d="M-40 60 L480 60 L460 250 Q450 300 400 300 L40 300 Q-10 300 -20 250Z" fill="url(#hull)" stroke="#8f8b80" stroke-width="3"/>
<rect x="-30" y="85" width="500" height="10" fill="#1f4e6e"/><path d="M60 60 L80 -70 L330 -70 L360 60Z" fill="#e8e5dd" stroke="#8f8b80" stroke-width="3"/>
<rect x="110" y="-50" width="80" height="50" fill="#26323b"/><rect x="210" y="-50" width="80" height="50" fill="#26323b"/><line x1="220" y1="-70" x2="220" y2="-260" stroke="#555" stroke-width="6"/>
<text x="220" y="190" font-family="Georgia,'Times New Roman',serif" font-weight="700" font-size="34" text-anchor="middle" fill="#1d2a33" letter-spacing="3">PETREL</text>
<text x="220" y="214" font-family="Georgia,'Times New Roman',serif" font-size="13" text-anchor="middle" fill="#1d2a33" letter-spacing="2">HARROW PT</text>
<rect x="-30" y="298" width="510" height="20" fill="#2d3a3f" opacity=".5"/></g>
<rect y="840" width="1600" height="360" fill="#5a4535"/>${planks}<rect y="840" width="1600" height="16" fill="#463428"/>
${[120, 520, 920, 1320].map(x => `<rect x="${x}" y="760" width="34" height="120" fill="#3a2b20"/>`).join("")}
<g transform="translate(560 860)"><ellipse cx="0" cy="310" rx="90" ry="16" fill="#000" opacity=".35"/>
<path d="M-60 300 L-50 120 Q-70 40 -40 -40 Q-20 -80 0 -82 Q20 -80 40 -40 Q70 40 50 120 L60 300Z" fill="#e5b021"/>
<path d="M-40 300 L-34 180 L34 180 L40 300Z" fill="#2b3036"/><circle cx="0" cy="-118" r="44" fill="#c99d80"/>
<path d="M-46 -122 Q-40 -176 0 -172 Q46 -170 46 -110 Q30 -150 -10 -146 Q-34 -140 -46 -100Z" fill="#3b2a22"/><path d="M-48 -110 Q-60 -40 -36 -10" stroke="#3b2a22" stroke-width="18" fill="none"/>
<path d="M-58 -60 Q-90 40 -64 120" stroke="#d4a01c" stroke-width="26" fill="none" stroke-linecap="round"/><path d="M58 -60 Q100 20 120 -10" stroke="#d4a01c" stroke-width="26" fill="none" stroke-linecap="round"/></g>
${[[300, 200], [380, 170], [1300, 140]].map(([x, y]) => `<path d="M${x} ${y} q18 -14 34 0 q16 -14 34 0" stroke="#2b2f33" stroke-width="5" fill="none"/>`).join("")}
${finish("boat")}</svg>`;
  }

  function cam(api) {
    const d = new Date(api.S.epoch + api.now()), dd = String(d.getDate()).padStart(2, "0"), mm = String(d.getMonth() + 1).padStart(2, "0");
    let lights = "";
    for (let i = 0; i < 6; i++) { const k = Math.pow(.7, i), w = 220 * k, y = 120 + 260 * (1 - k); lights += `<rect x="${800 - w / 2}" y="${y}" width="${w}" height="${16 * k}" fill="#e6ffe9" opacity="${.9 - i * .1}"/>`; }
    let doors = "";
    for (let i = 0; i < 4; i++) { const k = Math.pow(.68, i), x1 = 800 - 760 * k, x2 = 800 + 760 * k, h = 640 * k, t = 600 - 400 * k; doors += `<rect x="${x1 + 40 * k}" y="${t}" width="${90 * k}" height="${h}" fill="#1b2a1e" stroke="#4d6b52" stroke-width="2"/><rect x="${x2 - 130 * k}" y="${t}" width="${90 * k}" height="${h}" fill="#1b2a1e" stroke="#4d6b52" stroke-width="2"/>`; }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1200"><defs>${grain("cam")}${vignette("cam")}<radialGradient id="cg" cx=".5" cy=".45" r=".6"><stop offset="0" stop-color="#3d5a41"/><stop offset="1" stop-color="#0d160f"/></radialGradient></defs>
<rect width="1600" height="1200" fill="url(#cg)"/>
<path d="M0 0 L640 380 L960 380 L1600 0Z" fill="#263b29"/><path d="M0 1200 L640 700 L960 700 L1600 1200Z" fill="#1a281c"/>
<path d="M0 0 L640 380 L640 700 L0 1200Z" fill="#2f4733"/><path d="M1600 0 L960 380 L960 700 L1600 1200Z" fill="#2a402d"/>
<rect x="640" y="380" width="320" height="320" fill="#101a12"/>${lights}${doors}
<g transform="translate(830 690)"><path d="M-30 0 L-26 -120 Q-40 -150 -24 -190 L24 -190 Q40 -150 26 -120 L30 0Z" fill="#050806"/><circle cx="0" cy="-212" r="24" fill="#050806"/></g>
<g transform="translate(905 540)"><rect x="-22" y="-16" width="44" height="30" fill="#cfe3cf" opacity=".85"/><text x="0" y="-4" font-family="'Marker Felt','Comic Sans MS',cursive" font-size="7.5" text-anchor="middle" fill="#132016">STILL HERE</text><text x="0" y="7" font-family="'Marker Felt','Comic Sans MS',cursive" font-size="7.5" text-anchor="middle" fill="#132016">— I.B.</text></g>
<g fill="#e6ffe9" font-family="'Courier New',monospace" font-weight="700" font-size="34"><text x="50" y="80">CAM 04  S9 LOWER</text><text x="1050" y="80">${dd}/${mm} 04:12:07</text><text x="50" y="1150">&#9679; REC</text></g>
${finish("cam")}</svg>`;
  }

  // Harrow Point's keepers' memorial: the field card's stay-at-home fallback (read the plaque, zoomed in)
  function memorial() {
    let grass = "";
    for (let i = 0; i < 140; i++) { const x = (i * 97) % 1600, h = 18 + (i * 37) % 30; grass += `<path d="M${x} 1200 L${x + 6} ${1200 - h - 260 * (i % 3 === 0 ? 0 : 0)} L${x + 12} 1200Z" fill="#2c4a2a" opacity=".7" transform="translate(0 ${-150 - (i % 5) * 12})"/>`; }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1200"><defs>${grain("mem")}${vignette("mem")}<linearGradient id="msk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9aa6b2"/><stop offset="1" stop-color="#c9cfd4"/></linearGradient><linearGradient id="mst" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6f7378"/><stop offset="1" stop-color="#43474c"/></linearGradient><linearGradient id="mbr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8a6a3a"/><stop offset=".5" stop-color="#5b4424"/><stop offset="1" stop-color="#3d2d17"/></linearGradient></defs>
<rect width="1600" height="1200" fill="url(#msk)"/>
<rect y="560" width="1600" height="90" fill="#5d6c78"/><path d="M1180 560 L1240 500 L1250 560Z" fill="#4b5560"/><rect x="1236" y="470" width="10" height="40" fill="#4b5560"/>
<rect y="640" width="1600" height="560" fill="#3f5a36"/>${grass}
<path d="M560 1010 L590 330 Q800 250 1010 330 L1040 1010Z" fill="url(#mst)"/>
<path d="M590 330 Q800 250 1010 330" fill="none" stroke="#8a8f95" stroke-width="6"/>
<rect x="640" y="430" width="320" height="250" rx="6" fill="url(#mbr)" stroke="#2c2012" stroke-width="6"/>
<g font-family="Georgia,serif" text-anchor="middle" fill="#e3c88f" opacity=".9"><text x="800" y="478" font-size="22" letter-spacing="3">SKERROW ROCK LIGHT</text>
<text x="800" y="516" font-size="16" letter-spacing="2">KEPT FROM 1871 TO 1971</text>
<text x="800" y="566" font-size="11.5">THE KEEPERS ROWED OUT ON CLEAR NIGHTS</text><text x="800" y="586" font-size="11.5">AND CAME HOME BY THE TIDE</text>
<text x="800" y="640" font-size="8.5" opacity=".8">RAISED BY THE PEOPLE OF HARROW POINT</text></g>
<rect x="520" y="1000" width="560" height="40" fill="#55595e"/>
<g transform="translate(990 300)" fill="#f2f2ee" opacity=".7"><path d="M0 0 q10 -8 20 0 q-10 4 -20 0z"/></g>
${finish("mem")}</svg>`;
  }

  const PHOTOS = {
    lot: { title: "Pier 6, night", from: "Mara", info: api => ["Camera: phone, rear", "Taken: " + api.fmtDay(-11 * D) + " 02:09", "Location data: removed"], svg: lot },
    boat: { title: "Mara and the Petrel", from: "Harrow Point Ledger", info: () => ["Ledger file photo", "Town dock, last spring"], svg: boat },
    memorial: { title: "Keepers' memorial, Harbour Green", from: "Mara", info: () => ["Camera: phone, rear", "Harbour Green, Harrow Point", "Taken in daylight. Zoom in on the plaque."], svg: memorial },
    cam: { title: "Station 9, CAM 04", from: "Station 9", info: api => ["Saltmere CCTV, lower corridor", "Frame grabbed " + api.fmtDay(api.now()) + " 04:12"], svg: cam }
  };

  // ---------------- sound ----------------
  let ctx = null;
  // iPhone: Web Audio is muted by the Silent switch unless the page asks for a playback session
  // (Safari 17+) or has a playing <audio> element. Do both, from the first tap.
  let unlockEl = null;
  function silentWav() {
    const n = 800, b = new Uint8Array(44 + n), v = new DataView(b.buffer), w = (o, t) => [...t].forEach((c, i) => b[o + i] = c.charCodeAt(0));
    w(0, "RIFF"); v.setUint32(4, 36 + n, true); w(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, "data"); v.setUint32(40, n, true); b.fill(128, 44);
    let str = ""; b.forEach(x => str += String.fromCharCode(x)); return "data:audio/wav;base64," + btoa(str);
  }
  function unlock() {
    try { if (navigator.audioSession && navigator.audioSession.type !== "playback") navigator.audioSession.type = "playback"; } catch (e) {}
    try {
      if (!unlockEl) { unlockEl = document.createElement("audio"); unlockEl.src = silentWav(); unlockEl.loop = true; unlockEl.setAttribute("playsinline", ""); unlockEl.setAttribute("x-webkit-airplay", "deny"); }
      if (unlockEl.paused) { const p = unlockEl.play(); if (p && p.catch) p.catch(() => {}); }
    } catch (e) {}
  }
  function ac() {
    if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = new C(); }
    unlock();
    if (ctx.state === "suspended" || ctx.state === "interrupted") ctx.resume();
    return ctx;
  }
  function sleepAudio() { try { if (unlockEl) unlockEl.pause(); } catch (e) {} amb(false); hiss(false); }
  function tone(f, t0, dur, vol, type) {
    const c = ac(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain(); o.type = type || "sine"; o.frequency.value = f;
    g.gain.setValueAtTime(0, c.currentTime + t0); g.gain.linearRampToValueAtTime(vol, c.currentTime + t0 + .01); g.gain.exponentialRampToValueAtTime(.0001, c.currentTime + t0 + dur);
    o.connect(g).connect(c.destination); o.start(c.currentTime + t0); o.stop(c.currentTime + t0 + dur + .05);
  }
  const SFX = {
    sms() { tone(1318, 0, .12, .15); tone(1760, .1, .18, .12); },
    mail() { tone(880, 0, .15, .12, "triangle"); tone(660, .12, .2, .1, "triangle"); },
    warden() { tone(220, 0, .5, .2, "square"); tone(208, .05, .5, .12, "sawtooth"); },
    key(n) { const L = { 1: [697, 1209], 2: [697, 1336], 3: [697, 1477], 4: [770, 1209], 5: [770, 1336], 6: [770, 1477], 7: [852, 1209], 8: [852, 1336], 9: [852, 1477], 0: [941, 1336], "*": [941, 1209], "#": [941, 1477] }[n]; if (L) { tone(L[0], 0, .14, .08); tone(L[1], 0, .14, .08); } },
    beep() { tone(1000, 0, .4, .12); },
    busy() { for (let i = 0; i < 3; i++) { tone(480, i * .5, .25, .08); tone(620, i * .5, .25, .08); } }
  };
  // ---- noise beds: the line during a call, and the harbour outside ----
  let noiseBuf = null;
  function noise() {
    const c = ac(); if (!c) return null;
    if (!noiseBuf) { const n = c.sampleRate * 4; noiseBuf = c.createBuffer(1, n, c.sampleRate); const d = noiseBuf.getChannelData(0); let br = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; br = (br + .02 * w) / 1.02; d[i] = w * .5 + br * 3; } }
    const s = c.createBufferSource(); s.buffer = noiseBuf; s.loop = true; return s;
  }
  let line = null;
  function hiss(on) {
    const c = ctx;
    if (!on) { if (line && c) { const L = line; line = null; L.g.gain.setTargetAtTime(0, c.currentTime, .05); clearInterval(L.t); setTimeout(() => { try { L.s.stop(); } catch (e) {} }, 400); } return; }
    if (line) return; const cc = ac(); if (!cc) return;
    const s = noise(), bp = cc.createBiquadFilter(), g = cc.createGain();
    bp.type = "bandpass"; bp.frequency.value = 1700; bp.Q.value = .7; g.gain.value = 0; g.gain.setTargetAtTime(.035, cc.currentTime, .1);
    s.connect(bp).connect(g).connect(cc.destination); s.start();
    const t = setInterval(() => { if (Math.random() < .35) { const k = cc.createGain(), o = noise(); k.gain.setValueAtTime(.05 + Math.random() * .05, cc.currentTime); k.gain.exponentialRampToValueAtTime(.0001, cc.currentTime + .03); o.connect(k).connect(cc.destination); o.start(); o.stop(cc.currentTime + .05); } }, 700);
    line = { s, g, t };
  }
  // ringback: how many rings before they pick up, then cb
  function ringback(n, cb) {
    let i = 0;
    const one = () => { if (i++ >= n) { cb && cb(); return; } tone(440, 0, 2, .06); tone(480, 0, 2, .06); setTimeout(one, 3200); };
    one();
  }
  function hang() { tone(300, 0, .05, .1, "square"); tone(150, .03, .06, .08, "square"); }
  let harb = null;
  function amb(on) {
    const c = ctx;
    if (!on) { if (harb && c) { const H = harb; harb = null; H.g.gain.setTargetAtTime(0, c.currentTime, .6); clearTimeout(H.t); setTimeout(() => { try { H.s.stop(); H.lfo.stop(); } catch (e) {} }, 3000); } return; }
    if (harb) return; const cc = ac(); if (!cc) return;
    const s = noise(), lp = cc.createBiquadFilter(), sw = cc.createGain(), g = cc.createGain(), lfo = cc.createOscillator(), lg = cc.createGain();
    lp.type = "lowpass"; lp.frequency.value = 520; sw.gain.value = .5; lfo.frequency.value = .11; lg.gain.value = .45;
    lfo.connect(lg).connect(sw.gain); g.gain.value = 0; g.gain.setTargetAtTime(.05, cc.currentTime, 1.5);
    s.connect(lp).connect(sw).connect(g).connect(cc.destination); s.start(); lfo.start();
    harb = { s, g, lfo, t: 0 };
    const far = () => { // a distant buoy bell or a foghorn, now and then
      if (!harb) return;
      if (Math.random() < .6) { const f = 520 + Math.random() * 40; tone(f, 0, 3.5, .012, "sine"); tone(f * 2.76, 0, 2, .005, "sine"); }
      else { tone(110, 0, 2.6, .02, "sawtooth"); tone(111.5, 0, 2.6, .015, "sawtooth"); }
      harb.t = setTimeout(far, 25000 + Math.random() * 50000);
    };
    harb.t = setTimeout(far, 8000 + Math.random() * 12000);
  }
  let ringT = 0;
  function ring(on) {
    clearInterval(ringT); if (!on) return;
    const r = () => { for (let i = 0; i < 2; i++) { tone(440, i * .45, .4, .1); tone(480, i * .45, .4, .1); } };
    r(); ringT = setInterval(r, 2600);
  }

  // Morse recording 0412: NINE AWAKE, one unit = 0.6 s at normal speed.
  const MC = { N: "-.", I: "..", E: ".", A: ".-", W: ".--", K: "-.-" };
  function morseTiming(text, unit) {
    const ev = []; let t = 2;
    for (const w of text.split(" ")) {
      for (const ch of w) { for (const s of MC[ch]) { const d = s === "." ? 1 : 3; ev.push([t * unit, d * unit]); t += d + 1; } t += 2; }
      t += 4;
    }
    return { ev, len: (t + 2) * unit };
  }
  // The recordings are made as sample data and played through a plain <audio> element
  // (a WAV blob): on an iPhone that is the most dependable way to get sound out, Silent switch
  // or not, and it needs no AudioContext at all.
  const BUF = {}, SR = 22050;
  function makeBuf(id) {
    if (BUF[id]) return BUF[id];
    const sr = SR; let x, ev, len;
    if (id === "rec0412") {
      const m = morseTiming("NINE AWAKE", .6), n = Math.ceil(m.len * sr); x = new Float32Array(n); ev = m.ev; len = m.len;
      let br = 0;
      for (let i = 0; i < n; i++) { const tt = i / sr; br = (br + (Math.random() * 2 - 1) * .02) * .995; x[i] = br * 1.6 + (Math.random() * 2 - 1) * .018 + Math.sin(2 * Math.PI * 121 * tt) * .025 + Math.sin(2 * Math.PI * 243 * tt) * .02 + Math.sin(2 * Math.PI * 364 * tt) * .012; }
      for (const [t0, d] of m.ev) {
        const a = Math.floor(t0 * sr), z = Math.floor((t0 + d) * sr), att = .08 * sr;
        for (let i = a; i < z && i < n; i++) { const e = Math.min(1, (i - a) / att, (z - i) / att); const tt = i / sr, w = .75 + .25 * Math.sin(2 * Math.PI * 5 * tt);
          x[i] += e * w * (Math.sin(2 * Math.PI * 70 * tt) * .4 + Math.sin(2 * Math.PI * 140 * tt) * .2 + Math.sin(2 * Math.PI * 210 * tt) * .2 + Math.sin(2 * Math.PI * 280 * tt) * .16 + Math.sin(2 * Math.PI * 350 * tt) * .12 + Math.sin(2 * Math.PI * 420 * tt) * .08); }
      }
    } else if (id === "vm290") {
      len = 15; const n = len * sr; x = new Float32Array(n);
      const DT = { 2: [697, 1336], 9: [852, 1477], 0: [941, 1336] }, e0 = [[6.2, "2"], [7.1, "9"], [8.0, "0"]];
      let br = 0;
      for (let i = 0; i < n; i++) { const tt = i / sr; br = (br + (Math.random() * 2 - 1) * .04) * .985; const swell = .55 + .45 * Math.sin(tt * .9); x[i] = br * 2.2 * swell + (Math.random() * 2 - 1) * .015; if (tt < 1.2 || tt > 13.6) x[i] *= .3; }
      for (const [t0, k] of e0) { const [f1, f2] = DT[k], a = Math.floor(t0 * sr), z = Math.floor((t0 + .5) * sr); for (let i = a; i < z; i++) { const e = Math.min(1, (i - a) / 200, (z - i) / 200), tt = i / sr; x[i] += e * .22 * (Math.sin(2 * Math.PI * f1 * tt) + Math.sin(2 * Math.PI * f2 * tt)); } }
      ev = e0.map(e => [e[0], .5]);
    } else return null;
    let pk = 0; for (let i = 0; i < x.length; i++) pk = Math.max(pk, Math.abs(x[i]));
    const k = pk > 0 ? .95 / pk : 1; // as loud as it can be without clipping
    BUF[id] = { data: x, ev, len, url: wavURL(x, sr, k) }; return BUF[id];
  }
  function wavURL(x, sr, k) {
    const n = x.length, b = new ArrayBuffer(44 + n * 2), v = new DataView(b), w = (o, t) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
    w(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); w(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, "data"); v.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.max(-32767, Math.min(32767, Math.round(x[i] * k * 32767))), true);
    return URL.createObjectURL(new Blob([b], { type: "audio/wav" }));
  }
  // Spectrum of the samples around time t, 400 to 1700 Hz (Hann window, Goertzel per bin): dB values.
  function spectrum(x, t, lo, hi, step) {
    const N = 2048, a = Math.max(0, Math.min(x.length - N, Math.floor(t * SR) - N / 2)), out = [];
    for (let f = lo; f <= hi; f += step) {
      const c = 2 * Math.cos(2 * Math.PI * f / SR); let s1 = 0, s2 = 0;
      for (let i = 0; i < N; i++) { const s0 = x[a + i] * (.5 - .5 * Math.cos(2 * Math.PI * i / (N - 1))) + c * s1 - s2; s2 = s1; s1 = s0; }
      const m = Math.sqrt(Math.max(0, s1 * s1 + s2 * s2 - c * s1 * s2)) / (N / 4);
      out.push([f, 20 * Math.log10(m + 1e-9)]);
    }
    return out;
  }

  const AUDIO = {
    rec0412: { title: "Recording 0412", from: "quillnotes", speeds: [1, 2, 4, 8], strip: true },
    vm290: { title: "Voicemail, unknown caller", from: "Phone", speeds: [1], spectrum: true }
  };

  // A player bound to a container element. Returns { stop }.
  function player(el, id) {
    const meta = AUDIO[id];
    el.classList.add("aud");
    el.innerHTML = `<div class="aud-h"><b>${meta.title}</b><span class="aud-t">0:00</span></div>
<canvas class="aud-c" width="640" height="${meta.spectrum ? 220 : 120}"></canvas>${meta.spectrum ? '<div class="aud-pk">Strongest tones: &ndash;</div>' : ""}
<div class="aud-b"><button class="aud-play" data-tip="Play or pause">&#9654; Play</button>${meta.speeds.length > 1 ? meta.speeds.map(s => `<button class="aud-sp${s === 1 ? " on" : ""}" data-s="${s}" data-tip="Play at ${s}x speed">${s}x</button>`).join("") : ""}</div>
<input class="aud-pos" type="range" min="0" max="1000" value="0" aria-label="Position">`;
    const cv = el.querySelector("canvas"), g = cv.getContext("2d"), tEl = el.querySelector(".aud-t"), pos = el.querySelector(".aud-pos"), pk = el.querySelector(".aud-pk");
    let speed = 1, raf = 0, au = null;
    const B = () => makeBuf(id);
    function audio() {
      if (au) return au; const b = B(); if (!b) return null;
      au = new Audio(); au.setAttribute("playsinline", ""); au.preload = "auto"; au.src = b.url;
      au.preservesPitch = false; au.webkitPreservesPitch = false; au.mozPreservesPitch = false; // sped up = higher, like a tape
      au.onended = () => { au.currentTime = 0; btn(); draw(); };
      au.onpause = au.onplay = () => btn();
      return au;
    }
    const playing = () => !!(au && !au.paused && !au.ended);
    function btn() { el.querySelector(".aud-play").innerHTML = playing() ? "&#10074;&#10074; Pause" : "&#9654; Play"; }
    function cur() { return au ? au.currentTime : 0; }
    function stop() { if (au) au.pause(); btn(); }
    function play() {
      const a = audio(); if (!a) return;
      try { if (navigator.audioSession && navigator.audioSession.type !== "playback") navigator.audioSession.type = "playback"; } catch (e) {}
      a.playbackRate = speed; a.defaultPlaybackRate = speed;
      const p = a.play();
      if (p && p.catch) p.catch(err => { el.querySelector(".aud-play").innerHTML = "&#9654; Tap to play"; console.warn("audio", err); });
      btn(); loop();
    }
    function draw() {
      const b = B(); if (!b) return; const t = Math.min(cur(), b.len), W = cv.width, Hh = cv.height;
      tEl.textContent = Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0") + " / " + Math.floor(b.len / 60) + ":" + String(Math.floor(b.len % 60)).padStart(2, "0");
      if (document.activeElement !== pos) pos.value = Math.round(t / b.len * 1000);
      g.fillStyle = "#07101c"; g.fillRect(0, 0, W, Hh);
      if (meta.strip) {
        const win = 24, x0 = t - win * .7;
        g.strokeStyle = "#1c2b44"; for (let s = Math.ceil(x0); s < x0 + win; s++) { const x = (s - x0) / win * W; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, Hh); g.stroke(); }
        g.fillStyle = "#3ec6b4";
        for (const [a0, d] of b.ev) { if (a0 + d < x0 || a0 > x0 + win) continue; if (a0 > t) continue; const x = (a0 - x0) / win * W, w = Math.min(d, t - a0) / win * W; g.fillRect(x, Hh * .3, Math.max(2, w), Hh * .4); }
        g.fillStyle = "#f4b942"; g.fillRect(W * .7, 0, 2, Hh);
        g.fillStyle = "#8c9bb8"; g.font = "18px -apple-system,sans-serif"; g.fillText("pulses as heard", 8, 22);
      } else if (meta.spectrum) {
        const lo = 400, hi = 1700, xi = f => (f - lo) / (hi - lo) * W, sp = spectrum(b.data, t, lo, hi, 5);
        g.strokeStyle = "#1c2b44"; g.fillStyle = "#8c9bb8"; g.font = "15px -apple-system,sans-serif";
        for (let f = 500; f < hi; f += 100) { const x = xi(f); g.beginPath(); g.moveTo(x, 0); g.lineTo(x, Hh - 24); g.stroke(); if (f % 200 === 100) g.fillText(f, x - 14, Hh - 6); }
        g.strokeStyle = "#3ec6b4"; g.lineWidth = 2; g.beginPath();
        const peaks = [];
        sp.forEach(([f, db], i) => { const v = Math.max(0, (db + 70) / 62), y = (Hh - 26) * (1 - Math.min(1, v)); i ? g.lineTo(xi(f), y) : g.moveTo(xi(f), y); if (i && i < sp.length - 1 && db > -28 && db > sp[i - 1][1] && db >= sp[i + 1][1]) peaks.push([db, f]); });
        g.stroke(); g.lineWidth = 1;
        if (pk && (playing() || t > 0)) { const top = peaks.sort((p, q) => q[0] - p[0]).slice(0, 2).map(p => Math.round(p[1])).sort((p, q) => p - q); pk.textContent = top.length === 2 && top[1] - top[0] > 200 ? "Strongest tones: " + top[0] + " Hz and " + top[1] + " Hz" : "Strongest tones: none"; }
      }
    }
    function loop() { cancelAnimationFrame(raf); draw(); if (playing()) raf = requestAnimationFrame(loop); }
    el.querySelector(".aud-play").onclick = () => playing() ? stop() : play();
    el.querySelectorAll(".aud-sp").forEach(b => b.onclick = () => { speed = +b.dataset.s; el.querySelectorAll(".aud-sp").forEach(x => x.classList.toggle("on", x === b)); if (au) { au.playbackRate = speed; au.defaultPlaybackRate = speed; } draw(); });
    pos.oninput = () => { const b = B(), a = audio(); if (!b || !a) return; try { a.currentTime = pos.value / 1000 * b.len; } catch (e) {} draw(); };
    setTimeout(() => { try { draw(); } catch (e) {} }, 0);
    return { stop() { stop(); cancelAnimationFrame(raf); } };
  }

  window.UT_MEDIA = { PHOTOS, AUDIO, SFX, ring, player, ac, hiss, ringback, hang, amb, sleepAudio };
})();
