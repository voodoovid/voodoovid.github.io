/* Undertow: the in-world websites. SPOILERS.
   route(url, api) returns { title, html } (html is also what "View source" shows, comments and all).
   Links: <a data-go="url">. Photos: <img-ph data-photo="id">. Audio: <div data-audio="id"></div>.
   Forms: <form data-form="id">; submit(id, fields, api) returns the url to show next. */
(function () {
  const D = 864e5, H = 3600e3;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const a = (u, t) => `<a data-go="${u}">${t || u}</a>`;

  // ---------- Harrow Point Ledger article (also the key to Mara's book cipher) ----------
  const ARTICLE = [
    "HARROW POINT. A contract scientist working for Saltmere Energy has not been seen since she took her boat out of the town dock eleven nights ago, and friends say the company's account of events does not add up.",
    "Mara Quill, 38, a hydro-acoustician who listens to the water for a living, was last seen at Pier 6 shortly after one in the morning. Her boat, the Petrel, was found drifting near Skerrow Rock two days later, its engine cold and its log book missing.",
    "Saltmere spokesman Ellis Varga said the company was \"deeply concerned\" and was cooperating fully with the search. Asked about reports that Quill had raised concerns about Station 9, the company's offshore platform, Varga said the platform had been uncrewed since 2023 and that \"there is nothing out there but instruments.\"",
    "Friends describe Quill as private and meticulous. \"She would ask you the same question three times until you gave her a straight answer,\" said harbourmaster Ruth Ilsley, who has known her since she arrived in town.",
    "Ilsley, whose family kept the Skerrow Rock light for three generations, said the water around the rock is unforgiving. \"The keepers used to say it gives back what it takes, in its own time.\"",
    "The search was scaled back on Monday. Anyone with information is asked to contact the Harrow Point detachment."
  ];
  const words = p => p.split(/\s+/).map(w => w.toLowerCase().replace(/[^a-z0-9]/g, "")).filter(Boolean);
  function cipher(msg) {
    return msg.toLowerCase().split(/\s+/).map(w => {
      for (let i = 0; i < ARTICLE.length; i++) { const j = words(ARTICLE[i]).indexOf(w); if (j >= 0) return (i + 1) + "-" + (j + 1); }
      return "?";
    }).join(" / ");
  }

  // ---------- Places used by the bait ----------
  const PLACE_LOT = { "gannet": "Skerrow Point road end (no stopping)", "pier 2": "Pier 2 short-stay lot", "cannery": "Old cannery lot, Front St", "north jetty": "North jetty turnaround", "ferry terminal": "Ferry terminal lane 3", "fish market": "Fish market loading bay", "the marina": "Marina permit lot" };

  // ---------- Seek (search engine) ----------
  const INDEX = [
    { u: "harrowpoint.town", t: "Town of Harrow Point: official site", s: "Council, parking, the harbour, garbage pickup and events.", k: "harrow point town council official" },
    { u: "parking.harrowpoint.town", t: "Parking Enforcement: look up a plate", s: "Look up tickets for a licence plate. Pay or dispute a ticket.", k: "parking ticket tickets plate licence license lookup enforcement car harrow point town" },
    { u: "harbour.harrowpoint.town", t: "Harrow Point Harbour Authority", s: "Tides now, the 24-hour tide record, Buoy 46 readings, moorage.", k: "harbour harbor tide tides buoy 46 weather visibility moorage harbourmaster ruth ilsley skerrow gannet" },
    { u: "hpledger.news", t: "The Harrow Point Ledger", s: "Local news since 1931. Classifieds every three days.", k: "ledger news newspaper harrow point dex okafor classifieds paper" },
    { u: "hpledger.news/mara-quill", t: "Scientist missing after night on the water", s: "Mara Quill, 38, was last seen at Pier 6 shortly after one in the morning...", k: "mara quill missing scientist petrel boat pier 6 saltmere dex okafor" },
    { u: "hpledger.news/classifieds", t: "Classifieds | The Harrow Point Ledger", s: "For sale, lost and found, personal notices.", k: "classifieds classified ads personal lost found" },
    { u: "quillnotes.net", t: "quillnotes: listening to the channel", s: "Notes from a hydro-acoustician.", k: "quillnotes mara quill blog notes recording acoustic hydrophone", hide: S => S.f.blogDown },
    { u: "saltmere-energy.com", t: "Saltmere Energy | Power from the tide", s: "Tidal power for the northern coast.", k: "saltmere energy tidal power company" },
    { u: "saltmere-energy.com/station-9", t: "Station 9 | Saltmere Energy", s: "Our offshore monitoring platform in the Harrow Channel.", k: "station 9 nine platform offshore saltmere" },
    { u: "saltmere-energy.com/people", t: "Our people | Saltmere Energy", s: "Who to contact at Saltmere.", k: "saltmere staff people directory contact phone varga warden security" },
    { u: "tidemark.org", t: "Tidemark: the web, remembered", s: "A volunteer archive of old web pages. Look up any address.", k: "tidemark archive old older pages page wayback snapshot history capture past previous earlier version versions compare used before cache copy copies remember deleted changed" },
    { u: "ref.signals.org/morse", t: "Morse code: the full table", s: "Letters, numbers and timing for International Morse.", k: "morse code dots dashes table signal" },
    { u: "ref.signals.org/tones", t: "Phone keypad tones (DTMF)", s: "Every key on a phone keypad is two tones played together.", k: "dtmf phone tones keypad touch tone frequencies beeps dial" },
    { u: "hpledger.news/2023/brandt", t: "Station 9 engineer lost in storm", s: "Ilse Brandt, 39, was swept from the Station 9 landing...", k: "brandt ilse obituary station 9 storm 2023", show: S => S.f.brandtDone },
    { u: "skerrowrock.info", t: "Skerrow Rock Lighthouse (1871-1971)", s: "History of the light on Skerrow Rock and its keepers.", k: "skerrow rock lighthouse light keepers history" }
  ];
  function seek(q, S) {
    const qs = q.toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 1);
    if (!qs.length) return [];
    const vis = INDEX.filter(e => !(e.hide && e.hide(S)) && (!e.show || e.show(S)));
    const hit = (e, w) => (e.k + " " + e.t.toLowerCase()).split(/[^a-z0-9]+/).some(k => k.startsWith(w));
    const all = vis.filter(e => qs.every(w => hit(e, w)));
    if (all.length || qs.length < 2) return all;
    // nothing matches every word: show pages that match most of them, best first
    const out = vis.map(e => [e, qs.filter(w => w.length > 2 && !STOP.has(w) && hit(e, w)).length]).filter(x => x[1] > 0).sort((x, y) => y[1] - x[1]).slice(0, 6).map(x => x[0]);
    out.partial = true; return out;
  }
  const STOP = new Set("the and how can see does what where who why for with from into this that are was new".split(" "));

  // ---------- Tidemark snapshots ----------
  // Typed words instead of an address ("station 9", "saltmere"): suggest archived addresses that match.
  const TM_KNOWN = [
    { u: "saltmere-energy.com/station-9", t: "Station 9 | Saltmere Energy", k: "saltmere energy station 9 nine platform offshore s9" },
    { u: "saltmere-energy.com", t: "Saltmere Energy | Power from the tide", k: "saltmere energy home tide turbines" },
    { u: "hpledger.news", t: "The Harrow Point Ledger", k: "ledger harrow point news hpledger newspaper" },
    { u: "saltmere-energy.com/ops/s9-access", t: "S9 badge access | internal", k: "saltmere ops s9 station 9 nine badge access log", need: S => S.f.capDone }
  ];
  function tmGuess(target, api) {
    if (/^[a-z0-9-]+\.[a-z]{2,}(\/|$)/.test(target) && !/\s/.test(target)) {
      // an address: suggest only if it is a near miss of a known one (same site, wrong page)
      const site = target.split("/")[0];
      return TM_KNOWN.filter(e => (!e.need || e.need(api.S)) && e.u.startsWith(site) && e.u !== target && (() => { const tp = target.split("/").slice(1).join("").replace(/[^a-z0-9]/g, ""), ep = e.u.split("/").slice(1).join("").replace(/[^a-z0-9]/g, ""); return tp.length > 1 && ep.length > 1 && (tp.includes(ep) || ep.includes(tp) || e.k.split(" ").some(k => k.length > 3 && tp.includes(k))); })());
    }
    const ws = target.split(/[^a-z0-9]+/).filter(Boolean).map(w => w === "nine" ? "9" : w);
    if (!ws.length) return [];
    return TM_KNOWN.map(e => [e, ws.filter(w => (e.k + " " + e.u).split(/[^a-z0-9]+/).some(k => k === w || (w.length > 2 && k.startsWith(w)))).length])
      .filter(x => (!x[0].need || x[0].need(api.S)) && x[1] > 0).sort((p, q) => q[1] - p[1]).slice(0, 3).map(x => x[0]);
  }
  function snaps(u, api) {
    const S = api.S;
    if (u === "saltmere-energy.com/station-9") return [
      { id: "s9a", date: "14 Mar 2023" }, { id: "s9b", date: "02 Jun 2023" }, { id: "s9c", date: api.fmtDay(-34 * D) }];
    if (u === "saltmere-energy.com/ops/s9-access") return S.f.capDone ? [{ id: "ops", date: api.fmtDay(S.capAt) }] : [];
    if (u === "saltmere-energy.com") return [{ id: "smh", date: "09 Nov 2022" }];
    if (u === "hpledger.news") return [{ id: "lgh", date: api.fmtDay(-12 * D) }];
    return null;
  }

  const SNAP = {
    smh: () => salt("Saltmere Energy | Power from the tide", `<h1>Power from the tide.</h1><p>Twelve turbines in the Harrow Channel. Enough for every home on the point, twice over.</p><p class="sm-note">Station 9 crew rotation for winter: see the staff noticeboard.</p>`),
    s9a: () => salt("Station 9 | Saltmere Energy", `<h1>Station 9</h1><p>Station 9 stands in sixty metres of water in the middle of the Harrow Channel. Its hydrophones and current meters watch over the turbine array day and night.</p>
      <h3>The crew</h3><ul class="crew"><li><b>R. Okonkwo</b>, station lead</li><li><b>I. Brandt</b>, systems</li><li><b>T. Haldane</b>, marine tech</li><li><b>S. Ferreira</b>, marine tech</li><li><b>A. Lindqvist</b>, cook and medic</li></ul><p>Crews rotate every fourteen days by tender from Pier 6.</p>`),
    s9b: () => salt("Station 9 | Saltmere Energy", `<h1>Station 9</h1><p>Station 9 stands in sixty metres of water in the middle of the Harrow Channel.</p>
      <h3>The crew</h3><ul class="crew"><li><b>R. Okonkwo</b>, station lead</li><li><b>T. Haldane</b>, marine tech</li><li><b>S. Ferreira</b>, marine tech</li><li><b>A. Lindqvist</b>, cook and medic</li></ul>
      <p class="memo">In memory of our colleague <b>Ilse Brandt</b> (1984 to 2023), lost from the Station 9 landing on 11 February. She kept the lights on.</p>`),
    s9c: () => s9now(false),
    ops: api => {
      const c = api.S.capAt, row = (d, h, who, door, ev) => `<tr><td>${api.fmtDay(c - d * D)} ${h}</td><td>${who}</td><td>${door}</td><td>${ev}</td></tr>`;
      return salt("S9 badge access | internal", `<div class="ops"><h2>STATION 9 &middot; BADGE ACCESS &middot; LAST 30 DAYS</h2><p>INTERNAL. Do not distribute. Generated ${api.fmtDay(c)}.</p>
        <table><tr><th>Time</th><th>Badge</th><th>Door</th><th>Event</th></tr>
        ${row(29, "10:02", "SYSTEM", "A1", "remote diagnostics")}${row(22, "10:01", "SYSTEM", "A1", "remote diagnostics")}
        ${row(19, "04:12", "BRANDT, I.", "B2", "granted")}${row(15, "10:03", "SYSTEM", "A1", "remote diagnostics")}
        ${row(12, "02:58", "VARGA, E.", "A1", "DENIED")}${row(12, "03:04", "VARGA, E.", "A1", "DENIED")}
        ${row(9, "04:12", "BRANDT, I.", "B2", "granted")}${row(8, "10:01", "SYSTEM", "A1", "remote diagnostics")}
        ${row(4, "04:12", "BRANDT, I.", "B2", "granted")}${row(1, "10:02", "SYSTEM", "A1", "remote diagnostics")}</table>
        <p>Door B2 remote release (station lead only): ${a("saltmere-energy.com/ops/s9-door")}</p></div>`, true);
    },
    lgh: () => ledgerHome(null, true)
  };

  // ---------- page builders ----------
  function salt(title, body, internal) {
    return { title, cls: "st-salt", html: `<div class="sm-top"><b>SALTMERE</b><span>ENERGY</span><nav>${a("saltmere-energy.com", "Home")} ${a("saltmere-energy.com/station-9", "Station 9")} ${a("saltmere-energy.com/people", "People")} ${a("saltmere-energy.com/news", "News")}</nav></div>
<div class="sm-body">${body}</div><div class="sm-foot">&copy; Saltmere Energy Ltd. ${internal ? "INTERNAL NETWORK" : "Power from the tide."}</div>` };
  }
  function s9now(withComment) {
    return salt("Station 9 | Saltmere Energy", `<h1>Station 9</h1><p>Station 9 stands in sixty metres of water in the middle of the Harrow Channel. Since 2023 it has run fully automated, watched from shore around the clock by our operations team.</p>
<p>No one lives or works on Station 9. Access is by permit only and the landing is closed to all vessels.</p>${withComment ? "\n<!-- ops: badge access log moved to /ops/s9-access (internal network only). TODO: take this link out before go-live -->" : ""}
<h3>Why automate?</h3><p>Safety first. The channel is no place for people in a February storm.</p>`);
  }

  function ledgerHome(api, old) {
    const S = api && api.S, front = S && S.f.frontPage;
    const lead = front
      ? `<article class="lead"><h2>${a("hpledger.news/warden", "Saltmere security posed as a victim to watch Quill's contacts, Ledger learns")}</h2><p>Texts from a \"fellow victim\" came from the company's own security desk. By Dex Okafor.</p></article>`
      : `<article class="lead"><h2>${a("hpledger.news/mara-quill", "Scientist missing after night on the water")}</h2><p>Mara Quill, 38, was last seen at Pier 6. Her boat was found drifting near Skerrow Rock. By Dex Okafor.</p></article>`;
    return { title: "The Harrow Point Ledger", cls: "st-ledger", html: `<div class="lg-mast"><div class="lg-name">The Harrow Point Ledger</div><div class="lg-sub">Local news since 1931 &middot; ${a("hpledger.news/classifieds", "Classifieds")} &middot; ${a("hpledger.news/contact", "Contact")}</div></div>
${lead}
<div class="lg-cols"><article><h3>Council delays vote on breakwater repair</h3><p>The decision will wait for spring, and for money.</p></article>
<article><h3>Herring back early, say skippers</h3><p>"Three weeks early and thick as porridge."</p></article>
<article><h3>Saltmere turbines pass 10,000 hours</h3><p>The tidal array has run without a stop since June.</p></article></div>
<div class="lg-foot">The Harrow Point Ledger &middot; 14 Front Street &middot; newsroom 555-0111</div>` };
  }

  function harbour(api) {
    const g = api.now(), t = api.tide(g), rows = [];
    for (let i = 0; i < 24; i++) { const at = Math.floor((g - i * H) / H) * H, x = api.tide(at); rows.push(`<tr><td>${api.fmtTime(at, true)}</td><td>${x.h.toFixed(1)} m</td><td>${x.word}</td></tr>`); }
    const buoy = [];
    for (let i = 0; i < 12; i++) { const at = Math.floor((g - i * H) / H) * H, b = api.buoy(at); buoy.push(`<tr><td>${api.fmtTime(at, true)}</td><td>${b.wind}</td><td><b>${b.vis.toFixed(1)} km</b></td><td>${b.sea.toFixed(1)}&deg;C</td></tr>`); }
    return { title: "Harrow Point Harbour Authority", cls: "st-harbour", html: `<div class="hb-top">HARROW POINT HARBOUR AUTHORITY</div>
<div class="hb-now"><div><small>TIDE NOW</small><b>${t.word.toUpperCase()}</b><span>${t.h.toFixed(1)} m above chart datum</span></div><div class="hb-clock">${api.fmtTime(g, true)}</div></div>
<h3>Buoy 46 (mid-channel): last 12 hours</h3><p class="hb-small">Readings every hour on the hour. The buoy keeps twelve hours; older readings are not stored.</p>
<table class="hb-t"><tr><th>Time</th><th>Wind</th><th>Visibility</th><th>Sea</th></tr>${buoy.join("")}</table>
<h3>Tide record: last 24 hours</h3><table class="hb-t"><tr><th>Time</th><th>Height</th><th>State</th></tr>${rows.join("")}</table>
<h3>Notices to mariners</h3><ul><li>Station 9 landing CLOSED to all vessels by order of Saltmere Energy.</li><li>Skerrow Rock: no landing. Unlit since 1971.</li></ul>
<h3>Contact</h3><p>Harbour office: <b>555-0146</b>. Ruth Ilsley, Harbourmaster. After hours, leave a message.</p>
<!-- tide states: rising / falling / high slack / low slack (within 40 minutes of high or low water) -->` };
  }

  const MORSE = { A: ".-", B: "-...", C: "-.-.", D: "-..", E: ".", F: "..-.", G: "--.", H: "....", I: "..", J: ".---", K: "-.-", L: ".-..", M: "--", N: "-.", O: "---", P: ".--.", Q: "--.-", R: ".-.", S: "...", T: "-", U: "..-", V: "...-", W: ".--", X: "-..-", Y: "-.--", Z: "--..", 1: ".----", 2: "..---", 3: "...--", 4: "....-", 5: ".....", 6: "-....", 7: "--...", 8: "---..", 9: "----.", 0: "-----" };

  // ---------- the router ----------
  function route(u, api) {
    const S = api.S, f = S.f;
    const [path, query] = u.split("?"), q = {};
    (query || "").split("&").forEach(p => { const [k, v] = p.split("="); if (k) q[k] = decodeURIComponent(v || ""); });

    if (path === "seek.search" || path === "") {
      const res = q.q ? seek(q.q, S) : null;
      return { title: "Seek", cls: "st-seek", html: `<div class="sk-logo">seek</div><form data-form="seek"><input name="q" value="${esc(q.q || "")}" placeholder="Search the web" autocomplete="off" autocapitalize="off"><button>Search</button></form>
${res ? (res.length ? (res.partial ? `<p class="sk-none">No page has all of those words. Closest matches:</p>` : "") + res.map(r => `<div class="sk-r">${a(r.u, r.t)}<small>${r.u}</small><p>${r.s}</p></div>`).join("") : `<p class="sk-none">No results for <b>${esc(q.q)}</b>. Try fewer or different words.</p>`) : `<p class="sk-none">Search for anything. Seek finds pages by their words.</p>`}` };
    }

    // Town
    if (path === "harrowpoint.town") return { title: "Town of Harrow Point", cls: "st-town", html: `<div class="tw-top">TOWN OF HARROW POINT</div><p>Welcome to Harrow Point, where the channel meets the sea.</p><ul><li>${a("parking.harrowpoint.town", "Parking: look up or pay a ticket")}</li><li>${a("harbour.harrowpoint.town", "Harbour Authority: tides and Buoy 46")}</li><li>Garbage pickup: Tuesdays (north), Thursdays (south)</li></ul>` };
    if (path === "parking.harrowpoint.town") {
      let out = "";
      if (q.plate != null) {
        const p = q.plate.toUpperCase().replace(/[^A-Z0-9]/g, "");
        api.flag("plate_" + p);
        if (p === "BKR417") {
          api.flag("lookedPlate");
          const v = api.dayStart(-11 * D), tk = [[v + 2 * H + 14 * 6e4, "Pier 6 permit lot", "No valid permit", "Driver returned to vehicle, identified as E. VARGA (Saltmere). Declined to sign."], [v + 2 * H + 51 * 6e4, "Pier 6 boat ramp", "Parked across ramp", "Vehicle unattended. Engine warm."]];
          if (f.baitTicket && S.bait) tk.push([S.baitAt || api.now(), PLACE_LOT[S.bait] || S.bait, "Stopped in a no-stopping zone", "Driver remained in vehicle, watching the water. Moved on when asked."]);
          out = `<div class="pk-res"><h3>Plate BKR 417</h3><p><b>Registered owner:</b> SALTMERE ENERGY LTD (fleet)<br><b>Vehicle:</b> grey hatchback, fleet no. 22</p><table><tr><th>Issued</th><th>Where</th><th>Offence</th><th>Officer's note</th></tr>${tk.map(r => `<tr><td>${api.fmtDay(r[0])} ${api.fmtTime(r[0], true)}</td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td></tr>`).join("")}</table></div>`;
        } else out = `<div class="pk-res"><h3>Plate ${esc(q.plate.toUpperCase())}</h3><p>No tickets found for this plate.</p></div>`;
      }
      return { title: "Parking Enforcement | Harrow Point", cls: "st-town", html: `<div class="tw-top">TOWN OF HARROW POINT &middot; PARKING</div><h2>Look up a plate</h2><form data-form="plate"><input name="plate" placeholder="e.g. ABC 123" autocapitalize="characters" autocomplete="off"><button>Look up</button></form>${out}<p class="tw-small">Tickets appear here within an hour of being issued.</p><!-- portal v2.3; plate alerts: press desk only -->` };
    }
    if (path === "harbour.harrowpoint.town") { api.flag("sawHarbour"); return harbour(api); }

    // Ledger
    if (path === "hpledger.news") return ledgerHome(api);
    if (path === "hpledger.news/mara-quill") {
      api.flag("readArticle");
      return { title: "Scientist missing after night on the water | Ledger", cls: "st-ledger", html: `<div class="lg-mast small">${a("hpledger.news", "The Harrow Point Ledger")}</div>
<h1 class="lg-h">Scientist missing after night on the water</h1><p class="lg-by">By Dex Okafor &middot; ${api.fmtDay(-10 * D)}</p>
<figure><div data-photo="boat"></div><figcaption>Mara Quill with her boat at the town dock last spring. (Ledger file photo)</figcaption></figure>
${ARTICLE.map((p, i) => `<p class="lg-p" data-n="${i + 1}">${p}</p>`).join("\n")}
<!-- photo credit: staff. Alt text: Mara Quill on the town dock, stern of her boat behind her -->` };
    }
    if (path === "hpledger.news/classifieds") {
      const live = f.dropLive, ed = S.dropAt ? (live ? S.dropAt : S.dropAt - 72 * H) : -24 * H;
      const ads = [["FOR SALE", "16 ft aluminium skiff, 25 hp, runs. Offers. Call Bill, 555-0122."], ["LOST", "Black lab, answers to Biscuit, last seen near the cannery. 555-0173."], ["WANTED", "Crab traps, any condition. Ask at the fish market."], ["LESSONS", "Piano for beginners, all ages. Mrs Arden, 555-0109."]];
      if (live) ads.unshift(["PERSONAL", "To the one who opened the file: " + cipher("ask ruth about the keepers log") + ". &mdash; P."]);
      return { title: "Classifieds | Ledger", cls: "st-ledger", html: `<div class="lg-mast small">${a("hpledger.news", "The Harrow Point Ledger")}</div><h1 class="lg-h">Classifieds</h1>
<p class="lg-by">Edition of ${api.fmtDay(ed)}. The Ledger prints every three days. ${S.dropAt && !live ? "Next edition: " + api.fmtDay(S.dropAt) + "." : ""}</p>
${ads.map(x => `<div class="lg-ad"><b>${x[0]}</b> ${x[1]}</div>`).join("")}<p class="lg-by">To place an ad, call the newsroom on 555-0111. Box numbers available.</p>` };
    }
    if (path === "hpledger.news/contact") return { title: "Contact | Ledger", cls: "st-ledger", html: `<div class="lg-mast small">${a("hpledger.news", "The Harrow Point Ledger")}</div><h1 class="lg-h">Contact us</h1><p>Newsroom: 555-0111</p><p>Dex Okafor, reporter: dex@hpledger.news, 555-0190</p>` };
    if (path === "hpledger.news/2023/brandt") return { title: "Station 9 engineer lost in storm | Ledger", cls: "st-ledger", html: `<div class="lg-mast small">${a("hpledger.news", "The Harrow Point Ledger")}</div><h1 class="lg-h">Station 9 engineer lost in storm</h1><p class="lg-by">February 2023</p>
<p>Ilse Brandt, 39, a systems engineer on Saltmere Energy's Station 9, was swept from the platform's landing during Saturday night's storm. The coast guard searched for three days. She has not been found.</p>
<p>Colleagues remembered a quiet woman who "could fix anything with a kettle and a length of wire" and who kept a hydrophone of her own off the landing "to listen to the whales, she said."</p>
<p>Saltmere said Station 9 would move to remote operation "as a matter of urgency."</p>` };
    if (path === "hpledger.news/warden") return { title: "Ledger", cls: "st-ledger", html: `<div class="lg-mast small">${a("hpledger.news", "The Harrow Point Ledger")}</div><h1 class="lg-h">Saltmere security posed as a victim to watch Quill's contacts</h1><p class="lg-by">By Dex Okafor</p>
<p>Text messages sent to at least one member of the public by a woman calling herself \"Juno\", who claimed that missing scientist Mara Quill had contacted her too, came from a number belonging to Saltmere Energy's security operations desk, the Ledger has learned.</p>
<p>Information passed to \"Juno\" reached Saltmere spokesman Ellis Varga within hours. Mr Varga did not respond to repeated requests for comment.</p><p>A reader who asked not to be named helped the Ledger with this story.</p>` };

    // Mara's blog
    if (path.startsWith("quillnotes.net")) {
      if (f.blogDown) return { title: "Account suspended", cls: "st-plain", html: `<h2>This account has been suspended.</h2><p>quillnotes.net has been taken offline following a legal complaint. Reference SE-2291.</p><!-- complainant: Saltmere Energy Ltd -->` };
      const top = `<div class="qn-top">${a("quillnotes.net", "quillnotes")}<span>listening to the channel</span></div>`;
      if (path === "quillnotes.net/0412") {
        const open = f.postOpen || (q.pw && api.check(q.pw, ["4d766a13"]));
        if (open && !f.postOpen) { api.flag("postOpen"); api.clue("Mara's locked post opened (password: the name of her boat)."); }
        if (!open) return { title: "Recording 0412 (locked) | quillnotes", cls: "st-qn", html: `${top}<h2>Recording 0412</h2><p>This post is locked.</p><form data-form="qnpw"><input name="pw" type="password" placeholder="Password" autocomplete="off" autocapitalize="off"><button>Open</button></form>${q.pw ? `<p class="qn-err">Wrong password.</p>` : ""}
<!-- note to self: the password is the boat. one word, lowercase. -->` };
        return { title: "Recording 0412 | quillnotes", cls: "st-qn", html: `${top}<h2>Recording 0412</h2><p class="qn-d">posted the night before I went out</p>
<p>Hydrophone 3, mid-channel, 04:12. Every forty-one minutes, a pulse train well under the turbines' hum. Not whales. Not the array. Not the ferry.</p>
<div data-audio="rec0412"></div>
<p>At normal speed it's slow enough to sleep through: long throbs and short ones. Speed it up and it stops being noise.</p>
<p>The pulses come from the direction of Station 9. Station 9 is empty. Saltmere says so, so it must be true.</p>
<p>I keep coming back to the crew list.</p>` };
      }
      return { title: "quillnotes", cls: "st-qn", html: `${top}
<div class="qn-post"><h3>${a("quillnotes.net/0412", "Recording 0412")} &#128274;</h3><p class="qn-d">locked</p></div>
<div class="qn-post"><h3>On turbines and whales</h3><p>The array is louder than Saltmere's consultants said it would be. The humpbacks have moved their song up an octave to talk over it. I've told them. They've thanked me for my input.</p></div>
<div class="qn-post"><h3>Listening to the channel</h3><p>I have four hydrophones in the Harrow Channel. People think the sea is quiet. It never is. Shrimp, rain, engines, the tide grinding stones. You learn to hear what doesn't belong.</p><p>My boat is small and slow and I wouldn't change her. If you ever see her at the dock, you'll know her name by her stern.</p></div>
<!-- quillnotes theme 1.2 -->` };
    }

    // Saltmere
    if (path === "saltmere-energy.com") return salt("Saltmere Energy | Power from the tide", `<h1>Power from the tide.</h1><p>Twelve turbines in the Harrow Channel. Clean power for the northern coast, from water that never stops moving.</p><p>${a("saltmere-energy.com/station-9", "Station 9: how we keep watch")}</p><p>${a("saltmere-energy.com/news", "Statement on Mara Quill")}</p>`);
    if (path === "saltmere-energy.com/station-9") { api.flag("sawS9"); return s9now(true); }
    if (path === "saltmere-energy.com/news") return salt("News | Saltmere Energy", `<h1>Statement on Mara Quill</h1><p>Saltmere Energy is deeply concerned for the safety of Mara Quill, a contractor who has worked with us on acoustic monitoring. We are supporting the search in every way we can.</p><p>Anyone with information is asked to contact Ellis Varga, Community Relations, at e.varga@saltmere-energy.com. A reward is offered.</p>`);
    if (path === "saltmere-energy.com/people") { api.flag("sawPeople"); return salt("Our people | Saltmere Energy", `<h1>Our people</h1><table class="ppl"><tr><th>Name</th><th>Role</th><th>Phone</th></tr>
<tr><td>Main switchboard</td><td></td><td>555-0100</td></tr><tr><td>Ellis Varga</td><td>Community Relations</td><td>555-0100 ext. 214</td></tr><tr><td>Rhona Okonkwo</td><td>Head of Operations</td><td>555-0100 ext. 301</td></tr><tr><td>Security Operations (WARDEN desk)</td><td>24 h monitoring</td><td>555-0163</td></tr><tr><td>Media enquiries</td><td></td><td>555-0100 ext. 200</td></tr></table>`); }
    if (path === "saltmere-energy.com/ops/s9-access") return { title: "403 Forbidden", cls: "st-plain", html: `<h2>403 Forbidden</h2><p>This page is only available on the Saltmere internal network.</p><p>Your address has been logged.</p>` };
    if (path === "saltmere-energy.com/ops/s9-door") {
      let msg = "";
      if (q.code != null) {
        const c = q.code.replace(/\D/g, "");
        if (f.compromised && c.length === 6) { msg = `<p class="dr-bad">LOCKDOWN. Remote release disabled by WARDEN. Code changed ${api.fmtDay(S.compAt || api.now())}.</p>`; api.flag("doorTried"); }
        else if (api.check(c, ["56da98e7"])) { msg = `<p class="dr-ok">DOOR B2 RELEASED.</p><div data-photo="cam"></div><p class="dr-small">CAM 04, lower corridor.</p>`; if (!f.doorTried) { api.flag("doorTried"); api.flag("doorOpen"); api.addPhoto("cam"); } }
        else msg = `<p class="dr-bad">INVALID CODE.</p>`;
      }
      if (f.doorOpen && q.code == null) msg = `<p class="dr-ok">DOOR B2 OPEN.</p><div data-photo="cam"></div>`;
      return salt("S9 remote door | internal", `<div class="ops"><h2>STATION 9 &middot; DOOR B2 &middot; REMOTE RELEASE</h2><p>Enter the six-digit code.</p><form data-form="door"><input name="code" inputmode="numeric" maxlength="6" placeholder="&bull; &bull; &bull; &bull; &bull; &bull;" autocomplete="off"><button>Release</button></form>${msg}</div>`, true);
    }

    // Tidemark
    if (path === "tidemark.org") {
      api.flag("sawTidemark");
      const target = (q.url || "").toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/+$/, "");
      let out = "";
      if (q.snap) {
        const fn = SNAP[q.snap];
        if (fn) {
          const pg = fn(api);
          if (q.snap === "s9a" || q.snap === "s9b") api.flag("sawRoster");
          if (q.snap === "ops") { api.flag("sawLog"); api.clue("Tidemark's capture of Saltmere's badge log: BRANDT, I. went through door B2 at 04:12, three times this month. Door remote release: saltmere-energy.com/ops/s9-door"); }
          return { title: "Tidemark: " + pg.title, cls: pg.cls, html: `<div class="tm-bar">TIDEMARK ARCHIVE &middot; captured copy &middot; ${a("tidemark.org?url=" + encodeURIComponent(q.from || ""), "back to the list")}</div>` + pg.html };
        }
      }
      if (target) {
        const list = snaps(target, api);
        if (target.startsWith("quillnotes.net")) out = `<p>This site is excluded from the archive at the request of its owner.</p><!-- exclusion requested by: legal@saltmere-energy.com -->`;
        else if (list && list.length) out = `<h3>${esc(target)}</h3><p>${list.length} capture${list.length > 1 ? "s" : ""}:</p><ul class="tm-l">${list.map(s => `<li>${a("tidemark.org?snap=" + s.id + "&from=" + encodeURIComponent(target), s.date)}</li>`).join("")}</ul>`;
        else if (tmGuess(target, api).length) {
          const g = tmGuess(target, api);
          out = `<h3>${esc(target)}</h3><p>Tidemark looks pages up by their web address. Did you mean:</p><ul class="tm-l">${g.map(e => `<li>${a("tidemark.org?url=" + encodeURIComponent(e.u), e.u)}<br><small>${esc(e.t)}</small></li>`).join("")}</ul>`;
        }
        else {
          const can = target.startsWith("saltmere-energy.com/ops/");
          out = `<h3>${esc(target)}</h3><p>No captures of this address.</p>`;
          if (target === "saltmere-energy.com/ops/s9-access" && f.capReq) out += `<p class="tm-q">Capture requested. Queue position ${Math.max(1, Math.ceil((S.capAt - api.now()) / (7 * D) * 1438))}. Estimated ready: <b>${api.fmtDay(S.capAt)}</b>.</p><p><button data-ics="cap">Add a calendar reminder</button></p>`;
          else out += `<form data-form="cap"><input type="hidden" name="url" value="${esc(target)}"><button>Request a capture</button></form><p class="tm-small">Requests join the public queue. ${can ? "" : ""}Typical wait: seven days.</p>`;
        }
      }
      if (q.req) out += `<p class="tm-small">${esc(q.req)}</p>`;
      return { title: "Tidemark: the web, remembered", cls: "st-tm", html: `<div class="tm-logo">TIDEMARK</div><p class="tm-sub">The web, remembered. A volunteer archive.</p><form data-form="tm"><input name="url" value="${esc(target)}" placeholder="Address of a page, e.g. example.com/about" autocomplete="off" autocapitalize="off"><button>Look up</button></form>${out}` };
    }

    // Reference
    if (path === "ref.signals.org/morse") return { title: "Morse code", cls: "st-ref", html: `<h2>International Morse code</h2><p>A dash is three dots long. The gap inside a letter is one dot; between letters, three; between words, seven.</p><div class="ref-g">${Object.keys(MORSE).map(k => `<div><b>${k}</b><span>${MORSE[k].replace(/\./g, "&middot;").replace(/-/g, "&ndash;")}</span></div>`).join("")}</div>` };
    if (path === "ref.signals.org/tones") return { title: "Phone keypad tones", cls: "st-ref", html: `<h2>Phone keypad tones (DTMF)</h2><p>Each key sounds two tones together: one from its row (low) and one from its column (high).</p>
<table class="ref-t"><tr><th></th><th>1209 Hz</th><th>1336 Hz</th><th>1477 Hz</th></tr><tr><th>697 Hz</th><td>1</td><td>2</td><td>3</td></tr><tr><th>770 Hz</th><td>4</td><td>5</td><td>6</td></tr><tr><th>852 Hz</th><td>7</td><td>8</td><td>9</td></tr><tr><th>941 Hz</th><td>*</td><td>0</td><td>#</td></tr></table>` };
    if (path === "ref.signals.org") return { title: "Signals reference", cls: "st-ref", html: `<h2>Signals reference</h2><ul><li>${a("ref.signals.org/morse", "Morse code")}</li><li>${a("ref.signals.org/tones", "Phone keypad tones")}</li></ul>` };
    if (path === "skerrowrock.info" || path === "gannetrock.info") return { title: "Skerrow Rock Lighthouse", cls: "st-plain", html: `<h2>Skerrow Rock Lighthouse (1871 to 1971)</h2><p>The light on Skerrow Rock was kept by three generations of the Ilsley family. The keepers lived on the point and rowed out each evening, but only on a clear night: the channel's fogs have drowned better rowers.</p><p>The keepers' log was kept at the harbour office after the light closed. It is not open to the public.</p>` };

    return null;
  }

  function submit(id, v, api) {
    if (id === "seek") return "seek.search?q=" + encodeURIComponent(v.q || "");
    if (id === "plate") return "parking.harrowpoint.town?plate=" + encodeURIComponent(v.plate || "");
    if (id === "qnpw") return "quillnotes.net/0412?pw=" + encodeURIComponent(v.pw || "");
    if (id === "door") return "saltmere-energy.com/ops/s9-door?code=" + encodeURIComponent(v.code || "");
    if (id === "tm") return "tidemark.org?url=" + encodeURIComponent(v.url || "");
    if (id === "cap") {
      const u = (v.url || "").toLowerCase();
      if (u === "saltmere-energy.com/ops/s9-access") {
        if (!api.S.f.capReq) { api.S.capAt = api.now() + 7 * D; api.flag("capReq"); api.clue("Requested a Tidemark capture of saltmere-energy.com/ops/s9-access. Ready " + api.fmtDay(api.S.capAt) + "."); }
        return "tidemark.org?url=" + encodeURIComponent(u);
      }
      return "tidemark.org?url=" + encodeURIComponent(u) + "&req=" + encodeURIComponent("Request received. Our crawler could not reach that address, or there is nothing there to keep.");
    }
    return null;
  }

  window.UT_SITES = { route, submit, PLACE_LOT, cipher, ARTICLE };
})();
