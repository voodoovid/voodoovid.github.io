/* Convivia site. Everything a later editor needs to change is in the three lists below. */
const VERSION = '1.2';

/* The five singers (names from the church's 2025 concert listing; not yet matched to the photos).
   Each portrait is cropped from the church's group photo. part: 'Soprano' etc. adds a line under the name. */
const VOICES = [
  { name: 'Debra K.S. Anderson', photo: 'photos/voice1.jpg' },
  { name: 'Alexandra Lesk Blomerus', photo: 'photos/voice2.jpg' },
  { name: 'Sandra Campbell', photo: 'photos/voice3.jpg' },
  { name: 'Claire Sauvé', photo: 'photos/voice4.jpg' },
  { name: 'Vivian Meng', photo: 'photos/voice5.jpg' }
];

/* Music. To use a real recording, add src: 'audio/file.mp3' to a track (notes are then ignored).
   Until then each track is a short public-domain melody played by the synthesizer below.
   notes: [MIDI pitch (0 = rest), length in beats]; bpm = beats per minute; drone = held notes under the tune. */
const TRACKS = [
  { title: 'Sumer is icumen in', from: 'English round, about 1260 · opening phrases', bpm: 168, drone: [48, 55],
    notes: [[72,2],[71,1],[69,2],[71,1],[72,2],[72,1],[71,1],[69,1],[67,1],[64,2],[64,1],[65,2],[62,1],[64,3],[0,3],
            [60,2],[64,1],[62,2],[65,1],[64,2],[64,1],[62,2],[60,1],[64,2],[67,1],[69,2],[69,4]] },
  { title: 'Stella splendens', from: 'Llibre Vermell de Montserrat, 14th century · opening refrain', bpm: 112, drone: [43, 50],
    notes: [[74,1],[74,.5],[72,.5],[74,1],[70,1],[67,1],[70,1],[72,2],[75,.5],[74,.5],[70,.5],[72,.5],[69,1],[67,1],[70,1],[72,1],[72,.5],[70,.5],[67,1],[65,4],
            [74,1],[74,.5],[72,.5],[74,1],[70,1],[67,1],[70,1],[72,2],[75,.5],[74,.5],[70,.5],[72,.5],[69,1],[67,1],[70,1],[72,1],[72,.5],[70,.5],[67,.5],[69,.25],[65,.25],[67,4]] },
  { title: 'Santa Maria amar', from: 'Cantigas de Santa Maria, no. 7, 13th century · opening phrases', bpm: 108, drone: [50, 57],
    notes: [[62,1],[69,2],[67,1],[69,2],[70,1],[69,1],[67,1],[69,2],[0,1],[69,1],[72,2],[69,2],[70,1],[69,.5],[67,.5],[69,1],[67,1],[65,1],[67,1],[64,3]] }
];

/* Convivia's videos on YouTube (Pacific Spirit United Church channel). id = the part after watch?v= */
const VIDEOS = [
  { id: 'P1Uit7NQlLg', title: 'A Nywe Werk', sub: 'Performed by Convivia' },
  { id: 'sNWQg8o3Yy8', title: 'For Everyone Born', sub: 'Hymn, Convivia Vocal Ensemble' },
  { id: 'bgnsps1nXs8', title: 'May Peace Be With You', sub: 'Convivia' }
];

{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const VSVG = '<svg viewBox="0 0 240 190" aria-hidden="true"><use href="#vmarkS"/></svg>';
const ROMAN = ['I', 'II', 'III', 'IV', 'V'];
const ICON = { play: '<svg viewBox="0 0 20 20"><path d="M5 2.5v15l13-7.5z"/></svg>', stop: '<svg viewBox="0 0 20 20"><rect x="4" y="4" width="12" height="12"/></svg>' };

document.querySelectorAll('[data-wordmark]').forEach(e => { e.innerHTML = 'CON' + VSVG + 'IVIA'; });
$('ver').textContent = 'v' + VERSION;

$('voicesGrid').innerHTML = VOICES.map((v, i) => `<div class="voice">${v.photo
  ? `<span class="roundel"><img src="${esc(v.photo)}" alt="${esc(v.name)}" width="480" height="480" loading="eager"></span>`
  : `<span class="roundel" role="img" aria-label="Portrait to come"><span class="num">${ROMAN[i]}</span></span>`}
  <svg class="fl" viewBox="-20 -24 40 46" aria-hidden="true"><use href="#fl" x="-20" y="-24" width="40" height="46"/></svg>
  <b>${esc(v.name)}</b>${v.part ? `<small>${esc(v.part)}</small>` : ''}</div>`).join('');

/* ---------- music ---------- */
const fmt = s => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');
const lenOf = t => t.notes.reduce((a, n) => a + n[1], 0) * 60 / t.bpm;
const REPEATS = 2;
$('tracks').innerHTML = TRACKS.map((t, i) => `<div class="track" data-i="${i}">
  <button class="play" type="button" aria-label="Play ${esc(t.title)}" data-tip="Play or stop this piece">${ICON.play}</button>
  <div><b>${esc(t.title)}</b><small>${esc(t.from)}</small></div>
  <span class="dur">${t.src ? '' : fmt(lenOf(t) * REPEATS)}</span>
  <div class="prog"><i></i></div></div>`).join('');

let ac = null, verb = null, cur = null;
const audioCtx = () => {
  if (ac) return ac;
  ac = new (window.AudioContext || window.webkitAudioContext)();
  /* a stone-room echo: 3 s of decaying noise */
  const n = ac.sampleRate * 3, buf = ac.createBuffer(2, n, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6); }
  verb = ac.createConvolver(); verb.buffer = buf;
  const wet = ac.createGain(); wet.gain.value = .55; verb.connect(wet).connect(ac.destination);
  return ac;
};
const hz = m => 440 * Math.pow(2, (m - 69) / 12);

function stop() {
  if (!cur) return;
  const c = cur; cur = null;
  cancelAnimationFrame(c.raf);
  c.row.classList.remove('on'); c.row.querySelector('.play').innerHTML = ICON.play; c.row.querySelector('.prog i').style.width = '0';
  if (c.el) { c.el.pause(); return; }
  const t = ac.currentTime;
  c.out.gain.cancelScheduledValues(t); c.out.gain.setTargetAtTime(0, t, .08);
  c.oscs.forEach(o => { try { o.stop(t + .6); } catch (e) {} });
}

function play(i) {
  const tr = TRACKS[i], row = $('tracks').children[i];
  if (cur && cur.i === i) { stop(); return; }
  stop();
  row.classList.add('on'); row.querySelector('.play').innerHTML = ICON.stop;
  const bar = row.querySelector('.prog i');
  if (tr.src) {
    const el = new Audio(tr.src); el.play();
    const tick = () => { if (!cur || cur.el !== el) return; bar.style.width = (el.duration ? el.currentTime / el.duration * 100 : 0) + '%'; cur.raf = requestAnimationFrame(tick); };
    el.addEventListener('ended', stop);
    cur = { i, row, el }; tick(); return;
  }
  const a = audioCtx(); a.resume();
  const t0 = a.currentTime + .15, beat = 60 / tr.bpm, oscs = [];
  const out = a.createGain(); out.gain.value = 1; out.connect(a.destination); out.connect(verb);
  /* the tune: a soft, voice-like tone with a little vibrato */
  const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500;
  const env = a.createGain(); env.gain.value = 0; lp.connect(env).connect(out);
  const o1 = a.createOscillator(), o2 = a.createOscillator(), g2 = a.createGain(), lfo = a.createOscillator(), lg = a.createGain();
  o1.type = 'triangle'; o2.type = 'sine'; g2.gain.value = .5; lfo.frequency.value = 5.2; lg.gain.value = 3.2;
  lfo.connect(lg); lg.connect(o1.frequency); lg.connect(o2.frequency);
  o1.connect(lp); o2.connect(g2).connect(lp);
  let t = t0;
  for (let r = 0; r < REPEATS; r++) for (const [m, b] of tr.notes) {
    const d = b * beat;
    if (m) {
      o1.frequency.setValueAtTime(hz(m), t); o2.frequency.setValueAtTime(hz(m) * 2, t);
      env.gain.setTargetAtTime(.2, t, .035);
      env.gain.setTargetAtTime(.0001, t + Math.max(.05, d - .09), .05);
    }
    t += d;
  }
  const end = t;
  /* the drone under it */
  const dg = a.createGain(); dg.gain.value = 0; dg.connect(out);
  dg.gain.setTargetAtTime(.075, t0, .6); dg.gain.setTargetAtTime(0, end, .5);
  for (const m of tr.drone || []) { const o = a.createOscillator(); o.type = 'triangle'; o.frequency.value = hz(m); o.connect(dg); oscs.push(o); }
  oscs.push(o1, o2, lfo);
  oscs.forEach(o => { o.start(t0); o.stop(end + 3); });
  const tick = () => { if (!cur || cur.out !== out) return;
    const p = (a.currentTime - t0) / (end - t0); bar.style.width = Math.max(0, Math.min(1, p)) * 100 + '%';
    if (a.currentTime > end + 1.2) { stop(); return; } cur.raf = requestAnimationFrame(tick); };
  cur = { i, row, out, oscs }; tick();
}
$('tracks').addEventListener('click', e => { const b = e.target.closest('.play'); if (b) play(+b.closest('.track').dataset.i); });

/* ---------- videos: each opens in a floating pop-up window ---------- */
$('vids').innerHTML = VIDEOS.map((v, i) => `<button class="vid" type="button" data-i="${i}" data-tip="Play this video in a pop-up window">
  <span class="th"><img src="https://i.ytimg.com/vi/${v.id}/hqdefault.jpg" alt="" width="480" height="360"><span class="pl">${ICON.play}</span></span>
  <b>${esc(v.title)}</b><small>${esc(v.sub)}</small></button>`).join('');
let lastFocus = null;
const openVid = i => { const v = VIDEOS[i]; stop(); lastFocus = document.activeElement;
  $('popTitle').textContent = v.title; $('popLink').href = 'https://www.youtube.com/watch?v=' + v.id;
  $('popFrame').innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&rel=0" title="${esc(v.title)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
  $('shade').hidden = $('pop').hidden = false; $('popClose').focus(); };
const closeVid = () => { if ($('pop').hidden) return; $('popFrame').innerHTML = ''; $('shade').hidden = $('pop').hidden = true; lastFocus?.focus?.(); };
document.querySelectorAll('[data-vid]').forEach(b => b.addEventListener('click', () => openVid(+b.dataset.vid)));
$('vids').addEventListener('click', e => { const b = e.target.closest('.vid'); if (b) openVid(+b.dataset.i); });
$('popClose').addEventListener('click', closeVid); $('shade').addEventListener('click', closeVid);
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeVid(); });

/* ---------- hover hints (mouse and trackpad only) ---------- */
const tip = $('tip');
document.addEventListener('pointerover', e => { if (e.pointerType === 'touch') return;
  const el = e.target.closest?.('[data-tip]'); if (!el) { tip.hidden = true; return; }
  tip.textContent = el.dataset.tip; tip.hidden = false;
  const r = el.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
  tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
  tip.style.top = (r.top - h - 8 < 8 ? r.bottom + 8 : r.top - h - 8) + 'px'; });
document.addEventListener('pointerdown', () => { tip.hidden = true; });
addEventListener('scroll', () => { tip.hidden = true; }, { passive: true });

/* ---------- update check: reload when a newer build is published (never while something is playing) ---------- */
const BUILD = document.querySelector('meta[name="build"]')?.content || '';
const check = async () => { if (document.hidden || !BUILD || cur || !$('pop').hidden) return;
  try { const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return;
    const v = String((await r.json()).build || ''); if (!v || v === BUILD) return;
    const k = 'convivia-reload-' + v, n = +(sessionStorage.getItem(k) || 0); if (n >= 2) return; sessionStorage.setItem(k, n + 1);
    location.replace(location.pathname + '?b=' + encodeURIComponent(v) + location.hash); } catch (e) {} };
setInterval(check, 15000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
window.__convivia = { play, stop, openVid, closeVid, VERSION };
}

// The site's service worker: the page opens offline after one visit (videos still need a connection)
if ('serviceWorker' in navigator) navigator.serviceWorker.register('../sw.js', { scope: '../' }).catch(() => {});
