// Calc icon designs (v1.0). Each is an SVG string on a 100 x 100 canvas, no rounding:
// iOS rounds the corners itself. Used by icons.html (to choose) and by the icon renderer.
(function () {
  const AMB = "#ffb030", GLOW = "#ff9a00";
  // seven-segment digit paths, 20 wide x 36 tall, origin top left
  const SEG = {
    a: "M3 0h14l-3 3H6z", b: "M18 1l2 2v13l-2 2-2-2V4z", c: "M18 18l2 2v13l-2 2-2-2V20z",
    d: "M3 36h14l-3-3H6z", e: "M2 18l2 2v12l-2 2-2-2V20z", f: "M2 1l2 3v12l-2 2-2-2V3z", g: "M3 18l2-2h10l2 2-2 2H5z"
  };
  const MAP = { "0": "abcdef", "1": "bc", "2": "abdeg", "3": "abcdg", "4": "bcfg", "5": "acdfg", "6": "acdefg",
    "7": "abc", "8": "abcdefg", "9": "abcdfg", "C": "adef", "A": "abcefg", "L": "def", "-": "g", "=": "dg", "$": "acdfg" };
  function seg(str, x, y, s, col, ghost) {
    let out = "";
    [...str].forEach((ch, i) => {
      const on = MAP[ch] || "";
      out += `<g transform="translate(${x + i * 24 * s} ${y}) scale(${s})">`;
      for (const k in SEG) {
        if (on.includes(k)) out += `<path d="${SEG[k]}" fill="${col}"/>`;
        else if (ghost) out += `<path d="${SEG[k]}" fill="${col}" opacity=".08"/>`;
      }
      out += "</g>";
    });
    return out;
  }
  const defs = `<defs>
    <linearGradient id="bk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2e2e2e"/><stop offset="1" stop-color="#0e0e0e"/></linearGradient>
    <linearGradient id="key" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#444"/><stop offset="1" stop-color="#222"/></linearGradient>
    <linearGradient id="ok" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a4614"/><stop offset="1" stop-color="#3d2708"/></linearGradient>
    <filter id="gl" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  </defs>`;
  const bg = `<rect width="100" height="100" fill="url(#bk)"/>`;
  const wrap = body => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${defs}${bg}${body}</svg>`;

  const ICONS = [
    { id: 1, name: "Glowing equals", svg: wrap(
      `<g filter="url(#gl)"><rect x="22" y="34" width="56" height="10" rx="3" fill="${AMB}"/><rect x="22" y="56" width="56" height="10" rx="3" fill="${AMB}"/></g>`) },
    { id: 2, name: "Little desk calculator", svg: wrap(
      `<rect x="20" y="10" width="60" height="80" rx="7" fill="#1a1a1a" stroke="#444" stroke-width="1.5"/>
       <rect x="26" y="16" width="48" height="20" rx="2" fill="#0b0702" stroke="#333"/>
       <g filter="url(#gl)">${seg("88", 44, 20, .42, AMB, false)}</g>
       ${[0, 1, 2].map(r => [0, 1, 2, 3].map(c => `<rect x="${26 + c * 12.4}" y="${42 + r * 15}" width="10" height="11" rx="2" fill="${c === 3 ? "url(#ok)" : "url(#key)"}"/>`).join("")).join("")}`) },
    { id: 3, name: "Amber digits 123", svg: wrap(
      `<rect x="8" y="26" width="84" height="48" rx="5" fill="#0b0702" stroke="#333" stroke-width="1.5"/>
       <g filter="url(#gl)">${seg("123", 17, 32, 1, AMB, true)}</g>`) },
    { id: 4, name: "Four operators", svg: wrap(
      `<g filter="url(#gl)" fill="${AMB}">
       <rect x="17" y="31" width="22" height="6" rx="2"/><rect x="25" y="23" width="6" height="22" rx="2"/>
       <rect x="61" y="31" width="22" height="6" rx="2"/>
       <g transform="rotate(45 28 72)"><rect x="17" y="69" width="22" height="6" rx="2"/><rect x="25" y="61" width="6" height="22" rx="2"/></g>
       <rect x="61" y="69" width="22" height="6" rx="2"/><circle cx="72" cy="61" r="3.5"/><circle cx="72" cy="83" r="3.5"/></g>
       <path d="M50 14v72M14 50h72" stroke="#3a3a3a" stroke-width="1.5"/>`) },
    { id: 5, name: "Dollars and arrows", svg: wrap(
      `<g filter="url(#gl)"><text x="50" y="62" font-family="Courier New,monospace" font-weight="700" font-size="40" fill="${AMB}" text-anchor="middle">C$</text>
       <path d="M20 24h52l-7-6M80 76H28l7 6" fill="none" stroke="${AMB}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></g>`) },
    { id: 6, name: "Ruler and equals", svg: wrap(
      `<g transform="rotate(-35 50 50)"><rect x="6" y="40" width="88" height="20" rx="2" fill="url(#ok)" stroke="${AMB}" stroke-width="1"/>
       ${Array.from({ length: 17 }, (_, i) => `<rect x="${10 + i * 5}" y="40" width="1.4" height="${i % 4 === 0 ? 9 : 5}" fill="${AMB}"/>`).join("")}</g>
       <g filter="url(#gl)"><rect x="56" y="70" width="28" height="5" rx="2" fill="${AMB}"/><rect x="56" y="80" width="28" height="5" rx="2" fill="${AMB}"/></g>`) },
    { id: 7, name: "CALC in segments", svg: wrap(
      `<rect x="5" y="30" width="90" height="40" rx="5" fill="#0b0702" stroke="#333" stroke-width="1.5"/>
       <g filter="url(#gl)">${seg("CALC", 12, 37, .74, AMB, true)}</g>`) },
    { id: 8, name: "Single equals key", svg: wrap(
      `<rect x="16" y="20" width="68" height="66" rx="14" fill="#2a1a04"/>
       <rect x="16" y="14" width="68" height="64" rx="14" fill="url(#ok)" stroke="#8a5a18" stroke-width="1.5"/>
       <g filter="url(#gl)"><rect x="33" y="35" width="34" height="7" rx="2.5" fill="${AMB}"/><rect x="33" y="50" width="34" height="7" rx="2.5" fill="${AMB}"/></g>`) },
  ];
  window.CALC_ICONS = ICONS;
  window.CALC_SEG = { SEG, MAP };
})();
