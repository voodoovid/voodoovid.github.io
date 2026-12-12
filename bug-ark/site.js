{
const mir=s=>s+'<g transform="translate(200 0) scale(-1 1)">'+s+'</g>';
const ln=(d,c,w)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const shadow=(o=.18)=>`<ellipse cx="100" cy="190" rx="62" ry="7" fill="#000" opacity="${o}"/>`;
const BUG={
morpho:()=>`<g class="wing">${mir(`<path d="M100 92C118 44 166 18 192 30C200 60 180 98 104 106Z" fill="url(#gMor)" stroke="#0b1a3a" stroke-width="6"/><path d="M102 108C150 100 186 124 174 158C156 186 118 174 101 124Z" fill="url(#gMor)" stroke="#0b1a3a" stroke-width="6"/><circle cx="180" cy="40" r="3" fill="#fff" opacity=".85"/><circle cx="170" cy="34" r="2.2" fill="#fff" opacity=".75"/><circle cx="160" cy="158" r="2.5" fill="#fff" opacity=".7"/>`+ln('M98 78C92 60 86 50 80 40','#1b1410',2.4)+'<circle cx="80" cy="40" r="3.4" fill="#1b1410"/>')}</g><ellipse cx="100" cy="114" rx="5.5" ry="32" fill="#1b1410"/><circle cx="100" cy="80" r="7" fill="#1b1410"/>`,
atlas:()=>mir(`<path d="M100 90C122 54 170 26 194 36C202 46 196 62 184 58C176 82 150 100 104 106Z" fill="url(#gAtl)" stroke="#4a1f0f" stroke-width="3"/><path d="M102 108C146 104 186 120 178 156C168 186 124 182 101 126Z" fill="url(#gAtl)" stroke="#4a1f0f" stroke-width="3"/>`+ln('M110 100C140 84 168 66 186 52','#f3dcc0',3)+ln('M112 130C140 160 160 168 176 156','#f3dcc0',3)+`<path d="M144 68L160 60L156 78Z" fill="#fff8e8"/><path d="M132 132L148 126L142 144Z" fill="#fff8e8"/><circle cx="188" cy="46" r="5" fill="#2a1408"/><circle cx="187" cy="45" r="1.6" fill="#f3dcc0"/>`+ln('M98 80C92 66 86 60 80 54','#5a2a12',4))+`<ellipse cx="100" cy="112" rx="8" ry="28" fill="#8a3b1a"/><ellipse cx="100" cy="84" rx="8" ry="8" fill="#9c4a22"/>`+[0,1,2,3].map(i=>ln(`M93 ${104+i*9}H107`,'#5a2a12',1.6)).join(''),
beetle:(g,pc,extra,spots)=>shadow()+mir(ln('M120 84L150 70L160 46','#1a120c',5)+ln('M127 114L160 112L178 94','#1a120c',5)+ln('M125 142L160 160L170 186','#1a120c',5))+`<path d="M68 100C68 86 132 86 132 100L130 160C126 188 74 188 70 160Z" fill="url(#${g})" stroke="#1a120c" stroke-width="3"/>${spots||''}<path d="M100 92V184" stroke="#1a120c" stroke-width="2.5"/><path d="M80 106C82 130 82 150 86 168" stroke="#fff" stroke-opacity=".4" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M72 94C70 70 130 70 128 94Z" fill="${pc}" stroke="#1a120c" stroke-width="3"/><ellipse cx="100" cy="66" rx="14" ry="10" fill="${pc}" stroke="#1a120c" stroke-width="2"/>${extra}`,
hercules:()=>BUG.beetle('gHer','#17110c','<path d="M93 76C88 44 95 18 100 4C105 18 112 44 107 76Z" fill="#17110c"/><circle cx="96" cy="40" r="2.6" fill="#5b4632"/><circle cx="104" cy="52" r="2.6" fill="#5b4632"/><path d="M95 62C96 48 99 40 100 36C101 40 104 48 105 62Z" fill="#3b2a1b"/><path d="M88 80C96 76 104 76 112 80" stroke="#fff" stroke-opacity=".3" stroke-width="3" fill="none"/>',[[84,120,4],[114,132,5],[90,150,3.5],[118,160,3],[80,166,3]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#1a120c" opacity=".8"/>`).join('')),
stag:()=>BUG.beetle('gStag','url(#gStag)',mir('<path d="M106 60C122 50 130 34 122 16C118 28 112 40 100 50Z" fill="url(#gStag)" stroke="#1a120c" stroke-width="2.5"/>')),
mantis:()=>shadow(.12)+mir(ln('M108 122L146 112','#eab0c9',4)+'<ellipse cx="148" cy="112" rx="22" ry="12" fill="url(#gOrc)" transform="rotate(-18 148 112)"/>'+ln('M110 140L150 168','#eab0c9',4)+'<ellipse cx="152" cy="168" rx="20" ry="11" fill="url(#gOrc)" transform="rotate(30 152 168)"/>'+ln('M104 76L130 64L122 40','#f2c2d7',7)+ln('M122 40L110 34','#f2c2d7',4))+`<path d="M100 96C132 100 144 142 122 176C112 190 88 190 78 176C56 142 68 100 100 96Z" fill="url(#gOrc)"/>`+[0,1,2,3].map(i=>`<path d="M${80+i*2} ${122+i*14}Q100 ${130+i*14} ${120-i*2} ${122+i*14}" stroke="#e483ad" stroke-width="1.6" fill="none"/>`).join('')+`<rect x="94" y="56" width="12" height="46" rx="6" fill="#f7d6e5"/><path d="M84 48L116 48L100 64Z" fill="#fde9f1"/><circle cx="86" cy="49" r="4" fill="#7cc46a"/><circle cx="114" cy="49" r="4" fill="#7cc46a"/>`+mir(ln('M104 46C110 30 120 22 132 18','#e9a9c4',1.6)),
leaf:()=>shadow(.12)+mir(ln('M126 74L154 60','#5aa043',3)+'<ellipse cx="152" cy="60" rx="13" ry="6" fill="#86c45f" transform="rotate(-25 152 60)"/>'+ln('M140 114L170 120','#5aa043',3)+'<ellipse cx="170" cy="122" rx="13" ry="6" fill="#86c45f" transform="rotate(15 170 122)"/>'+ln('M128 154L150 182','#5aa043',3)+'<ellipse cx="150" cy="182" rx="12" ry="6" fill="#86c45f" transform="rotate(50 150 182)"/>'+ln('M104 30L116 12','#4f9a3c',2))+`<path d="M100 42C152 72 152 150 100 192C48 150 48 72 100 42Z" fill="url(#gLeaf)" stroke="#2f6b2e" stroke-width="2.5"/><path d="M100 48V186" stroke="#3d7d33" stroke-width="2.5"/>`+mir([0,1,2,3,4].map(i=>ln(`M100 ${76+i*22}L${132-i*4} ${62+i*22}`,'#3d7d33',1.6)).join(''))+`<circle cx="118" cy="120" r="3" fill="#8a6a2a" opacity=".55"/><circle cx="84" cy="146" r="2.4" fill="#8a6a2a" opacity=".5"/><ellipse cx="100" cy="36" rx="9" ry="8" fill="#7cbf55"/>`,
roach:()=>shadow()+mir(ln('M126 90L156 80L168 62','#3a1b0d',4.5)+ln('M136 116L166 124L180 112','#3a1b0d',4.5)+ln('M132 146L160 168L168 188','#3a1b0d',4.5)+ln('M106 52C120 28 146 14 176 8','#3a1b0d',2))+`<ellipse cx="100" cy="114" rx="40" ry="68" fill="url(#gRoach)" stroke="#2a140a" stroke-width="3"/>`+[0,1,2,3,4,5,6,7].map(i=>{const y=98+i*11,w=40*Math.sqrt(Math.max(0,1-((y-114)/68)**2));return `<path d="M${100-w} ${y}Q100 ${y+10} ${100+w} ${y}" stroke="#2a140a" stroke-width="2" fill="none"/>`}).join('')+`<path d="M62 80C64 50 136 50 138 80C130 90 70 90 62 80Z" fill="#3a1b0d"/><path d="M72 70C86 58 114 58 128 70" stroke="#fff" stroke-opacity=".25" stroke-width="4" fill="none"/><ellipse cx="88" cy="118" rx="6" ry="22" fill="#fff" opacity=".12"/>`,
millipede:()=>{let legs='',seg='';const N=24;for(let i=0;i<=N;i++){const t=i/N,x=26+148*t,y=112+34*Math.sin(t*Math.PI*2),r=i==N?15:12+Math.sin(t*Math.PI)*2;legs+=ln(`M${x} ${y}L${x-3} ${y+r+8}`,'#d0662f',2)+ln(`M${x+3} ${y}L${x+1} ${y+r+8}`,'#d0662f',2);seg+=`<circle cx="${x}" cy="${y}" r="${r}" fill="${i%2?'#3a1a10':'#4b2416'}" stroke="#1d0c06" stroke-width="1.5"/><ellipse cx="${x-1}" cy="${y-r*.5}" rx="${r*.4}" ry="${r*.2}" fill="#fff" opacity=".22"/>`}return `<ellipse cx="100" cy="176" rx="80" ry="6" fill="#000" opacity=".15"/>`+legs+seg+ln('M178 104C186 92 190 86 196 84','#3a1a10',2.4)+ln('M180 110C190 104 194 102 199 102','#3a1a10',2.4)}
};
const svg=(k,vb='0 0 200 200')=>`<svg viewBox="${vb}" aria-hidden="true">${BUG[k]()}</svg>`;
const m1=s=>s+'<g transform="translate(100 0) scale(-1 1)">'+s+'</g>',V='var(--lg)',K='var(--lgink)',G='#e2b33a';
const LOGOS=[
{n:'Emblem',d:'A clean, symmetrical beetle in a solid roundel. Simple enough for a favicon, a box stamp or embroidery.',w:'',m:`<circle cx="50" cy="50" r="48" fill="${V}"/><g fill="var(--bg)"><path d="M43 24h14a4 4 0 0 1 4 4v4H39v-4a4 4 0 0 1 4-4Z"/><path d="M34 35H66C70 35 71.500 38 70.500 41.500L68.500 48H31.500L29.500 41.500C28.500 38 30 35 34 35Z"/><path d="M31.500 51H48.500V83C39 81.500 31.500 73 31.500 62Z"/><path d="M68.500 51H51.500V83C61 81.500 68.500 73 68.500 62Z"/></g>`+m1(`<path d="M30 44L19 39M30.500 60L17 60M33 72L22 80M45 24C43 18 39 15 34 15" stroke="var(--bg)" stroke-width="3.500" fill="none" stroke-linecap="round"/>`)},
{n:'Scarab shield',d:'A gold winged scarab on a deep green shield. Formal and heritage-minded, suited to packaging and certificates.',w:'font:700 .72em/1 Inter,sans-serif;text-transform:uppercase;letter-spacing:.08em',m:`<path d="M50 4L90 18V50C90 74 72 89 50 97C28 89 10 74 10 50V18Z" fill="#0c2a1d" stroke="${G}" stroke-width="3"/>`+m1(`<path d="M43 52C26 48 18 36 20 22C32 24 42 34 47 46Z" fill="${G}"/><path d="M40 62L28 66M41 72L30 80" stroke="${G}" stroke-width="3" stroke-linecap="round"/>`)+`<ellipse cx="50" cy="63" rx="12" ry="18" fill="${G}"/><path d="M50 47V81" stroke="#0c2a1d" stroke-width="2"/><circle cx="50" cy="39" r="7" fill="${G}"/>`},
{n:'Stag',d:'A stag beetle seen from above, built from a few bold shapes. Strong and confident, with a collector feel.',w:'font:700 .9em/1 Inter,sans-serif;letter-spacing:-.02em',m:m1(`<path d="M44 30C28 30 20 16 30 4C32 14 38 20 48 22Z" fill="${K}"/><path d="M27 50L12 44M26 68L9 68M29 82L15 92" stroke="${K}" stroke-width="4.5" stroke-linecap="round"/>`)+`<rect x="38" y="26" width="24" height="14" rx="6" fill="${K}"/><path d="M26 54C26 38 74 38 74 54Z" fill="${V}"/><path d="M26 58H74V70C74 88 62 97 50 97C38 97 26 88 26 70Z" fill="${V}"/><path d="M50 58V97" stroke="var(--bg)" stroke-width="2.5"/>`},
{n:'Mantis hex',d:'A mantis face inside a hexagon. Modern and technical, and it works well as an app icon or sticker.',w:'font:600 .66em/1 Inter,sans-serif;text-transform:uppercase;letter-spacing:.07em',m:`<path d="M50 5L89 27.5V72.5L50 95L11 72.5V27.5Z" fill="none" stroke="${V}" stroke-width="6" stroke-linejoin="round"/><path d="M32 44H68L50 72Z" fill="${V}" stroke="${V}" stroke-width="8" stroke-linejoin="round"/>`+m1(`<circle cx="31" cy="43" r="8" fill="${K}"/><path d="M45 36C43 28 39 22 32 19" stroke="${K}" stroke-width="3" fill="none" stroke-linecap="round"/>`)},
{n:'Morpho',d:'A faceted blue butterfly. The most colourful option, and it leans toward gifts and a wider audience.',w:'font:500 1em/1 Newsreader,Georgia,serif',m:m1(`<path d="M54 48L92 12C100 34 88 50 54 52Z" fill="#2479ea"/><path d="M54 56L88 58C90 78 74 92 62 84L54 64Z" fill="#0a2c86"/><path d="M51 32C54 22 60 16 66 13" stroke="${K}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`)+`<rect x="47" y="30" width="6" height="46" rx="3" fill="${K}"/>`},
{n:'Breeder seal',d:'A round stamp with the name set around a beetle. Reads as a mark of quality on boxes, labels and invoices.',w:'font:600 .82em/1 Newsreader,Georgia,serif;text-transform:uppercase;letter-spacing:.04em',m:`<circle cx="50" cy="50" r="47" fill="none" stroke="${V}" stroke-width="3"/><circle cx="50" cy="50" r="29" fill="${V}"/><path id="arc6" d="M11.5 50a38.5 38.5 0 1 1 77 0a38.5 38.5 0 1 1-77 0" fill="none"/><text font-family="Inter,sans-serif" font-weight="700" font-size="8.5" fill="${K}"><textPath href="#arc6" textLength="236">JAMES' BUG EMPORIUM • EXOTIC •</textPath></text>`+m1(`<path d="M41 48L31 44M40 56L29 58M42 64L33 71" stroke="var(--bg)" stroke-width="2.5" stroke-linecap="round"/>`)+`<ellipse cx="50" cy="55" rx="11" ry="14" fill="var(--bg)"/><circle cx="50" cy="38" r="6" fill="var(--bg)"/><path d="M50 43V69" stroke="${V}" stroke-width="2"/>`}
];
const lock=i=>`<svg class="mark" viewBox="0 0 100 100" aria-hidden="true">${LOGOS[i].m}</svg><span class="wm"><b style="${LOGOS[i].w}">James' Bug Emporium</b><small>Captive-bred exotic insects</small></span>`;
let logo=3;
const drawLogos=()=>{document.getElementById('brand').innerHTML=lock(logo);const lg=document.getElementById('lgrid');if(lg)lg.innerHTML=LOGOS.map((l,i)=>`<div class="lcard${i==logo?' sel':''}"><div class="lshow">${lock(i)}</div><div class="bd"><h3>${i+1}. ${l.n}</h3><p>${l.d}</p><button class="btn ${i==logo?'pri':'out'}" type="button" data-logo="${i}">${i==logo?'Showing in header':'Preview in header'}</button></div></div>`).join('')};
drawLogos();
document.getElementById('lgrid')?.addEventListener('click',e=>{const b=e.target.closest('[data-logo]');if(!b)return;logo=+b.dataset.logo;try{localStorage.setItem('bugark-logo',logo)}catch(e){}drawLogos()});
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const $=n=>'$'+n.toFixed(2);
const SP=[
{k:'hercules',n:'Hercules beetle',l:'Dynastes hercules',g:'beetle',p:85,u:'Larva, L3, sexed',st:'In stock',from:'Central & South America',size:'Males to 17 cm',care:3,f:'Among the longest beetles alive. Larvae feed on rotting wood for up to two years before emerging.'},
{k:'mantis',n:'Orchid mantis',l:'Hymenopus coronatus',g:'stick',p:48,u:'Nymph, L3 to L4',st:'Only 4 left',from:'Southeast Asia',size:'Females to 7 cm',care:3,f:'So flower-like that pollinating insects fly straight to it. Needs warmth, humidity and flying prey.'},
{k:'stag',n:'Rainbow stag beetle',l:'Phalacrognathus muelleri',g:'beetle',p:42,u:'Larva, L2 to L3',st:'In stock',from:'Queensland & New Guinea',size:'Males to 7 cm',care:2,f:'Metallic colour that shifts from green to copper to violet. Adults can live well over a year.'},
{k:'morpho',n:'Blue morpho',l:'Morpho peleides',g:'flutter',p:54,u:'Pupae, set of 5',st:'Pre-order, ships Jan',from:'Central & South America',size:'Up to 20 cm wingspan',care:2,f:'The blue is not pigment: microscopic ridges on each wing scale reflect blue light.'},
{k:'atlas',n:'Atlas moth',l:'Attacus atlas',g:'flutter',p:19,u:'Cocoon, each',st:'In stock',from:'South & Southeast Asia',size:'Up to 25 cm wingspan',care:3,f:'Adults have no working mouthparts and live on reserves built up as caterpillars.'},
{k:'leaf',n:'Giant leaf insect',l:'Phyllium giganteum',g:'stick',p:28,u:'Nymph, L2',st:'In stock',from:'Malaysia',size:'Females to 11 cm',care:2,f:'Sways as it walks, like a leaf in a breeze. Females can reproduce without males.'},
{k:'roach',n:'Hissing cockroach',l:'Gromphadorhina portentosa',g:'crawl',p:18,u:'Adults, group of 3',st:'In stock',from:'Madagascar',size:'5 to 7.5 cm',care:1,f:'Hisses by pushing air out of its breathing holes. Hardy, clean and calm in the hand.'},
{k:'millipede',n:'Giant African millipede',l:'Archispirostreptus gigas',g:'crawl',p:75,u:'Subadult, 15 cm and up',st:'Only 2 left',from:'East Africa',size:'Up to 38 cm',care:1,f:'One of the largest millipedes on Earth, with roughly 250 legs. Can live seven years or more.'}
];
const ICO={kit:'<rect x="10" y="22" width="52" height="38" rx="4" fill="#cfe6f5" stroke="#52635a" stroke-width="2"/><rect x="10" y="44" width="52" height="16" fill="#6b4a2e"/><rect x="6" y="14" width="60" height="9" rx="3" fill="#17603d"/>',soil:'<path d="M18 16H54L60 62H12Z" fill="#8a6a48" stroke="#4b3622" stroke-width="2"/><rect x="24" y="30" width="24" height="16" rx="2" fill="#f5efe2"/><path d="M18 16C24 8 48 8 54 16Z" fill="#6b4a2e"/>',jelly:'<path d="M20 26H52L48 60H24Z" fill="#f2a43a" stroke="#9a5b00" stroke-width="2"/><rect x="16" y="18" width="40" height="9" rx="3" fill="#fff" stroke="#9a5b00" stroke-width="2"/><ellipse cx="30" cy="40" rx="3" ry="8" fill="#fff" opacity=".5"/>',mesh:'<rect x="16" y="10" width="40" height="54" rx="4" fill="#e9f3e6" stroke="#17603d" stroke-width="2.5"/><path d="M16 24H56M16 38H56M16 52H56M29 10V64M43 10V64" stroke="#17603d" stroke-width="1" opacity=".5"/>'};
const SUP=[
{k:'kit',n:'Beetle rearing kit',p:48,u:'6 L tank, lid, 5 L flake soil',d:'Everything needed to raise one large larva through to adulthood.'},
{k:'soil',n:'Fermented flake soil',p:16,u:'5 L bag',d:'Aged hardwood substrate, the staple food for stag and rhinoceros beetle larvae.'},
{k:'jelly',n:'Beetle jelly',p:14,u:'Pack of 50 cups',d:'Protein-enriched fruit jelly for adult beetles. Clean, and it keeps for months.'},
{k:'mesh',n:'Mesh mantis enclosure',p:32,u:'30 × 30 × 45 cm',d:'Full ventilation and a grippy roof, so mantids can hang safely to moult.'}
];
const ALL={};SP.forEach(s=>ALL[s.k]={n:s.n,u:s.u,p:s.p,live:1});SUP.forEach(s=>ALL[s.k]={n:s.n,u:s.u,p:s.p,live:0});
const GR=[['all','All'],['beetle','Beetles'],['flutter','Butterflies & moths'],['stick','Mantids & leaf insects'],['crawl','Roaches & millipedes']];
const CARE=['','Beginner','Intermediate','Advanced'];
const grid=document.getElementById('grid'),chips=document.getElementById('chips'),sort=document.getElementById('sort');
let filt='all';
const card=s=>{const pre=/^Pre/.test(s.st),low=/^Only/.test(s.st);return `<article class="sp"><div class="plate"><span class="tag${pre?' pre':low?' low':''}">${s.st}</span>${svg(s.k)}</div><div class="bd"><h3>${s.n}</h3><i>${s.l}</i><p class="fact">${s.f}</p><dl class="meta"><dt>Native to</dt><dd>${s.from}</dd><dt>Adult size</dt><dd>${s.size}</dd><dt>Keeping</dt><dd><span class="lvl">${[1,2,3].map(i=>`<s class="${i<=s.care?'on':''}"></s>`).join('')}</span>${CARE[s.care]}</dd></dl><div class="buy"><div class="price">${$(s.p)}<small>${s.u}</small></div><button class="btn pri" type="button" data-add="${s.k}">${pre?'Pre-order':'Add to cart'}</button></div></div></article>`};
if(document.getElementById('feat'))document.getElementById('feat').innerHTML=SP.slice(0,4).map(card).join('');
const drawGrid=()=>{let a=SP.filter(s=>filt=='all'||s.g==filt);const m=sort.value;if(m=='lo')a=[...a].sort((x,y)=>x.p-y.p);if(m=='hi')a=[...a].sort((x,y)=>y.p-x.p);if(m=='az')a=[...a].sort((x,y)=>x.n.localeCompare(y.n));
grid.innerHTML=a.map(card).join('')};
if(grid){chips.innerHTML=GR.map(([k,t],i)=>`<button class="chip" type="button" data-k="${k}" aria-pressed="${i==0}">${t} (${k=='all'?SP.length:SP.filter(s=>s.g==k).length})</button>`).join('');
chips.addEventListener('click',e=>{const b=e.target.closest('.chip');if(!b)return;chips.querySelectorAll('.chip').forEach(c=>c.setAttribute('aria-pressed',c==b));filt=b.dataset.k;drawGrid()});
sort.addEventListener('change',drawGrid);drawGrid()}
if(document.getElementById('sup'))document.getElementById('sup').innerHTML=SUP.map(s=>`<div class="sup"><svg viewBox="0 0 72 72" aria-hidden="true">${ICO[s.k]}</svg><div><h3>${s.n}</h3><p>${s.d}</p></div><div class="buy"><div class="price">${$(s.p)}<small>${s.u}</small></div><button class="btn pri" type="button" data-add="${s.k}">Add to cart</button></div></div>`).join('');

/* cart */
let cart={};try{const c=JSON.parse(localStorage.getItem('bugark-cart')||'{}');for(const k in c)if(ALL[k]&&c[k]>0)cart[k]=Math.min(20,c[k]|0)}catch(e){}
const el=id=>document.getElementById(id),cartEl=el('cart'),shade=el('shade');
const drawCart=()=>{const ks=Object.keys(cart);let sub=0,live=0,liveSub=0;ks.forEach(k=>{const t=ALL[k].p*cart[k];sub+=t;if(ALL[k].live){live=1;liveSub+=t}});
const ship=!ks.length?0:live?(liveSub>=150?0:39):(sub>=75?0:8);
el('count').textContent=ks.reduce((a,k)=>a+cart[k],0);
el('lines').innerHTML=ks.length?ks.map(k=>`<div class="line"><div><strong>${esc(ALL[k].n)}</strong><small>${esc(ALL[k].u)} · ${$(ALL[k].p)}</small></div><b>${$(ALL[k].p*cart[k])}</b><div class="qty"><button type="button" data-q="-1" data-id="${k}" aria-label="Decrease quantity">−</button><span>${cart[k]}</span><button type="button" data-q="1" data-id="${k}" aria-label="Increase quantity">+</button></div><button class="rm" type="button" data-rm="${k}">Remove</button></div>`).join(''):'<p class="emptyc">Your cart is empty.</p>';
el('shipl').textContent=live?'Overnight live shipping':'Shipping';el('sub').textContent=$(sub);el('shp').textContent=ship?$(ship):ks.length?'Free':$(0);el('tot').textContent=$(sub+ship);el('pay').disabled=!ks.length;el('cmsg').textContent='';
try{localStorage.setItem('bugark-cart',JSON.stringify(cart))}catch(e){}};
const show=v=>{cartEl.hidden=shade.hidden=!v;if(v)el('close').focus()};
document.addEventListener('click',e=>{const a=e.target.closest('[data-add]'),q=e.target.closest('[data-q]'),r=e.target.closest('[data-rm]');
if(a){const k=a.dataset.add;cart[k]=Math.min(20,(cart[k]||0)+1);drawCart();show(true)}
if(q){const k=q.dataset.id;cart[k]+=+q.dataset.q;if(cart[k]<1)delete cart[k];else cart[k]=Math.min(20,cart[k]);drawCart()}
if(r){delete cart[r.dataset.rm];drawCart()}});
el('open').addEventListener('click',()=>show(true));el('close').addEventListener('click',()=>show(false));shade.addEventListener('click',()=>show(false));
document.addEventListener('keydown',e=>{if(e.key=='Escape')show(false)});
el('pay').addEventListener('click',()=>{el('cmsg').textContent='This is a demo store, so checkout is not connected and no order was placed.'});
drawCart();

/* hero scene */
let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
let L='';
const leaves=(n,col,zone)=>{for(let i=0;i<n;i++){const [x0,x1,y0,y1]=zone,x=x0+rnd()*(x1-x0),y=y0+rnd()*(y1-y0),s=.6+rnd()*1.1,a=-60+rnd()*120;L+=`<use href="#lf" transform="translate(${x|0} ${y|0}) rotate(${a|0}) scale(${s.toFixed(2)})" fill="${col}"/>`}};
leaves(26,'#174a31',[600,1240,-20,660]);leaves(12,'#174a31',[-40,1240,-40,20]);leaves(14,'#1f6b40',[660,1240,400,660]);
if(el('scene'))el('scene').innerHTML=`<rect width="1200" height="640" fill="url(#gSky)"/><path d="M820 0L1010 0L760 640L520 640Z" fill="#fff" opacity=".04"/>${L}
<path d="M580 610C700 566 820 524 1000 502C1080 494 1160 488 1240 482L1240 522C1160 528 1080 534 1004 542C850 560 740 600 640 640L580 640Z" fill="url(#gWood)"/><path d="M620 592C730 556 860 528 1000 514" stroke="#a37a52" stroke-width="3" fill="none" opacity=".6"/><ellipse cx="860" cy="522" rx="40" ry="8" fill="#3f8d3a"/><ellipse cx="1090" cy="504" rx="30" ry="6" fill="#3f8d3a"/>
<path d="M720 640C720 520 710 420 720 330" stroke="#2f7a3e" stroke-width="8" fill="none"/>
${[0,72,144,216,288].map(a=>`<ellipse cx="720" cy="292" rx="26" ry="44" fill="#f7d6e5" transform="rotate(${a} 720 330)"/>`).join('')}<circle cx="720" cy="330" r="16" fill="#e8bf35"/>
<use href="#lf" transform="translate(720 470) rotate(-150) scale(1.4)" fill="#3f8d3a"/><use href="#lf" transform="translate(720 440) rotate(-20) scale(1.3)" fill="#3f8d3a"/>
<g transform="translate(660 250) scale(.62)">${BUG.mantis()}</g>
<g transform="translate(985 432) rotate(84) scale(1.1) translate(-100 -100)">${BUG.hercules().replace(shadow(),'')}</g>
<g transform="translate(880 60) rotate(14) scale(1.25)"><g class="flap">${BUG.morpho()}</g></g>
<g transform="translate(1080 220) rotate(-30) scale(.55)"><g class="flap" style="animation-delay:-.7s;animation-duration:2.3s">${BUG.morpho()}</g></g>`;

const form=el('form'),ok=el('ok');
form?.addEventListener('submit',e=>{e.preventDefault();const n=form.elements['name'].value.trim(),m=form.elements['email'].value.trim();ok.classList.add('show');if(!n||!/^\S+@\S+\.\S+$/.test(m)){ok.textContent='Please add your name and a valid email address.';return}ok.textContent=`Thanks, ${n}. This is a demo store, so nothing was sent; on the live site we would reply to ${m}.`;form.reset()});

/* version label in the footer, and the site's service worker so the store opens offline after one visit */
const VERSION='v1.1';
{const f=document.querySelector('footer .wrap');if(f){const d=document.createElement('div');d.id='ver';d.style.cssText='flex-basis:100%;opacity:.7;font-size:12px';d.textContent='Version '+VERSION;f.appendChild(d)}}
if('serviceWorker' in navigator)navigator.serviceWorker.register('../sw.js',{scope:'../'}).catch(()=>{});

/* update check: every 15 s, ask for version.json; reload when a newer build is out */
const BUILD=document.querySelector('meta[name="build"]')?.content||'';
const upd=document.createElement('div');upd.className='upd';upd.hidden=true;upd.setAttribute('role','status');
upd.innerHTML='<span>A new version of this page is ready.</span><button class="btn white" type="button">Update now</button>';
document.body.appendChild(upd);
let newBuild='';
const busy=()=>!el('cart')?.hidden||[...document.querySelectorAll('input,textarea')].some(i=>i.value.trim()!=='');
const go=()=>{try{const k='bugemp-reload-'+newBuild,n=+(sessionStorage.getItem(k)||0);if(n>=2)return;sessionStorage.setItem(k,n+1)}catch(e){}
  location.replace(location.pathname+'?b='+encodeURIComponent(newBuild)+location.hash)};
const offer=()=>{if(!newBuild)return;if(busy())upd.hidden=false;else go()};
upd.querySelector('button').addEventListener('click',go);
const check=async()=>{if(document.hidden||!BUILD)return;
  try{const r=await fetch('version.json?t='+Date.now(),{cache:'no-store'});if(!r.ok)return;const v=String((await r.json()).build||'');
    if(v&&v!==BUILD){newBuild=v;offer()}}catch(e){}};
setInterval(check,15000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});
el('close')?.addEventListener('click',()=>setTimeout(offer,50));
window.__bugUpdate={check,BUILD:()=>BUILD,pending:()=>newBuild};
}
