/* Undertow: the field card. A real-world "geocache" puzzle that adapts to where the player is.
   It asks OpenStreetMap (Overpass) for something old and permanent near a ROUNDED location
   (about 1 km), and builds a question whose answer is on the thing itself and is also recorded
   in OpenStreetMap: words on a memorial's inscription, a building's street number, or the year
   on a monument. Nothing is sent anywhere else, and nothing leaves the phone except that lookup. */
(function () {
  const OVERPASS = "https://overpass-api.de/api/interpreter";
  const NOMINATIM = "https://nominatim.openstreetmap.org/search";
  const round = x => Math.round(x * 100) / 100;          // about 1 km
  const STOP = new Set("that this with from they their them were have been when where which what there here into upon unto your yours ours shall will these those also over under about after before ever never more most such only very same than then".split(" "));

  function query(lat, lon, r) {
    const a = `(around:${r},${lat},${lon})`;
    return `[out:json][timeout:25];(
nwr${a}["historic"~"^(memorial|monument|statue|milestone|wayside_cross|boundary_stone)$"]["name"];
nwr${a}["tourism"="artwork"]["artwork_type"~"^(statue|sculpture|bust|relief)$"]["name"];
nwr${a}["memorial"~"^(plaque|statue|stone|war_memorial|bust)$"]["name"];
nwr${a}["amenity"~"^(townhall|library|post_office|courthouse|fire_station|place_of_worship)$"]["name"]["addr:housenumber"]["addr:street"];
nwr${a}["historic"~"^(building|church|castle|manor)$"]["name"]["addr:housenumber"]["addr:street"];
);out center tags 250;`;
  }

  async function overpass(lat, lon, r, signal) {
    const res = await fetch(OVERPASS, { method: "POST", body: "data=" + encodeURIComponent(query(lat, lon, r)), headers: { "Content-Type": "application/x-www-form-urlencoded" }, signal });
    if (!res.ok) throw new Error("map service " + res.status);
    return (await res.json()).elements || [];
  }

  async function town(name, signal) {
    const res = await fetch(NOMINATIM + "?format=json&limit=1&q=" + encodeURIComponent(name), { headers: { "Accept-Language": "en" }, signal });
    if (!res.ok) throw new Error("place search " + res.status);
    const j = await res.json();
    if (!j.length) return null;
    return { lat: round(+j[0].lat), lon: round(+j[0].lon), label: j[0].display_name.split(",")[0] };
  }

  function dist(a, b) {
    const R = 6371e3, r = Math.PI / 180, dl = (b.lat - a.lat) * r, dn = (b.lon - a.lon) * r;
    const h = Math.sin(dl / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dn / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  function bearing(a, b) {
    const r = Math.PI / 180, y = Math.sin((b.lon - a.lon) * r) * Math.cos(b.lat * r);
    const x = Math.cos(a.lat * r) * Math.sin(b.lat * r) - Math.sin(a.lat * r) * Math.cos(b.lat * r) * Math.cos((b.lon - a.lon) * r);
    const d = (Math.atan2(y, x) / r + 360) % 360;
    return ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"][Math.round(d / 45) % 8];
  }

  function kindOf(t) {
    if (t.tourism === "artwork") return t.artwork_type === "bust" ? "a bust" : t.artwork_type === "relief" ? "a relief" : t.artwork_type === "sculpture" ? "a sculpture" : "a statue";
    if (t.memorial === "plaque") return "a plaque";
    if (t.memorial === "war_memorial") return "a war memorial";
    if (t.historic === "statue" || t.memorial === "statue") return "a statue";
    if (t.historic === "memorial" || t.memorial) return "a memorial";
    if (t.historic === "monument") return "a monument";
    if (t.historic === "milestone") return "an old milestone";
    if (t.historic === "boundary_stone") return "a boundary stone";
    if (t.historic === "wayside_cross") return "a wayside cross";
    const am = { townhall: "the town hall", library: "the library", post_office: "the post office", courthouse: "the courthouse", fire_station: "the fire station", place_of_worship: "a place of worship" };
    if (am[t.amenity]) return am[t.amenity];
    if (t.historic === "church") return "a church";
    if (t.historic === "castle") return "a castle";
    return "an old building";
  }

  // Every question a place can support, best first. ans: plain normalized answers (index.html hashes them).
  function questions(t) {
    const out = [], nameW = new Set((t.name || "").toLowerCase().split(/[^a-z0-9]+/));
    const ins = t.inscription || t["inscription:en"];
    if (ins) {
      const ws = [...new Set(ins.toLowerCase().replace(/[’']/g, "").split(/[^a-z]+/))].filter(w => w.length >= 4 && !STOP.has(w) && !nameW.has(w));
      if (ws.length >= 3) out.push({ type: "words", score: 3, ask: "There are words on it. Send Mara any one of them (not a word from its name).", ans: ws });
    }
    const hn = t["addr:housenumber"];
    if (hn && t["addr:street"] && /^\d{1,4}[a-z]?$/i.test(hn.trim())) out.push({ type: "number", score: 2.6, ask: "It's on " + t["addr:street"] + ". What's its street number? Look on the door, the wall or the gate.", ans: [hn.trim().toLowerCase()] });
    const sd = (t.start_date || "").match(/\b(1[0-9]{3}|20[0-2][0-9])\b/);
    if (sd && (t.historic === "memorial" || t.historic === "monument" || t.memorial || t.tourism === "artwork" || t.historic === "statue")) out.push({ type: "year", score: 2, ask: "There's a year on it, or on a plaque beside it. What year?", ans: [sd[1]] });
    return out;
  }

  function candidates(els, at) {
    const list = [];
    for (const e of els) {
      const t = e.tags || {}, lat = e.lat != null ? e.lat : e.center && e.center.lat, lon = e.lon != null ? e.lon : e.center && e.center.lon;
      if (lat == null || !t.name || /bench|toilet|parking/i.test(t.name)) continue;
      const qs = questions(t); if (!qs.length) continue;
      const q = qs[0], p = { lat, lon }, d = dist(at, p);
      list.push({ id: e.type + "/" + e.id, name: t.name, kind: kindOf(t), lat, lon, street: t["addr:street"] || "", dist: Math.round(d), dir: bearing(at, p), q: q.ask, type: q.type, ans: q.ans, score: q.score - d / 1500 });
    }
    return list.sort((a, b) => b.score - a.score);
  }

  // Look further out until something turns up (2.5 km, 6 km, 15 km).
  async function find(at, signal) {
    for (const r of [2500, 6000, 15000]) {
      const c = candidates(await overpass(at.lat, at.lon, r, signal), at);
      if (c.length) return c.slice(0, 8);
    }
    return [];
  }

  function here(timeout) {
    return new Promise((ok, no) => {
      if (!navigator.geolocation) return no(new Error("no location on this device"));
      navigator.geolocation.getCurrentPosition(p => ok({ lat: round(p.coords.latitude), lon: round(p.coords.longitude) }), e => no(e), { enableHighAccuracy: false, timeout: timeout || 15000, maximumAge: 600000 });
    });
  }

  // precise position for the arrival check: used on the phone only, never sent anywhere
  function exact(timeout) {
    return new Promise((ok, no) => {
      if (!navigator.geolocation) return no(new Error("no location on this device"));
      navigator.geolocation.getCurrentPosition(p => ok({ lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy || 50 }), e => no(e), { enableHighAccuracy: true, timeout: timeout || 20000, maximumAge: 0 });
    });
  }
  // close enough to read it: 60 m plus the GPS's own uncertainty, never more than 120 m
  function arrived(pos, c) { const d = dist(pos, c); return { ok: d <= Math.min(120, 60 + (pos.acc || 0)), d: Math.round(d) }; }

  function mapsUrl(c) { return "https://maps.apple.com/?q=" + encodeURIComponent(c.name) + "&ll=" + c.lat + "," + c.lon; }

    // keep an eye on position while the player is heading there; returns a stop function
  function watch(onPos) {
    if (!navigator.geolocation || !navigator.geolocation.watchPosition) return () => {};
    const id = navigator.geolocation.watchPosition(p => onPos({ lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy || 50 }), () => {}, { enableHighAccuracy: true, maximumAge: 5000, timeout: 30000 });
    return () => navigator.geolocation.clearWatch(id);
  }
  window.UT_GEO = { watch, find, town, here, exact, arrived, dist, candidates, questions, mapsUrl, round, query };
})();
