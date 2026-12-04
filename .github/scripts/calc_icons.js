// Renders Calc's home-screen icons from calculator/icons.js. Usage: node calc_icons.js <icon number>
const { chromium } = require("playwright"), path = require("path"), fs = require("fs");
const n = +process.argv[2] || 7, dir = path.join(__dirname, "../../calculator");
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  await p.setContent("<body style='margin:0'></body>");
  await p.addScriptTag({ content: fs.readFileSync(path.join(dir, "icons.js"), "utf8") });
  for (const s of [180, 192, 512]) {
    await p.setViewportSize({ width: s, height: s });
    await p.evaluate(([n, s]) => { document.body.innerHTML = CALC_ICONS.find(i => i.id === n).svg; const v = document.querySelector("svg"); v.style.width = v.style.height = s + "px"; v.style.display = "block"; }, [n, s]);
    await p.screenshot({ path: path.join(dir, `icon-${s}.png`) });
  }
  await b.close(); console.log("icon", n, "written");
})();
