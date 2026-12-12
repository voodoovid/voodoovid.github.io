// Update check, shared by every page on the site (v1.0).
// Every 15 s, and whenever the page is shown again, it asks for version.json (written by the
// "Stamp version" Action after every push). When this page's stamp has changed it reloads:
// at once if nothing has been touched since the page opened (or the page says it isn't busy),
// otherwise it shows a small "Update" pill so a game in progress is never thrown away.
// A page can set window.__updBusy = () => true/false to decide for itself.
(function () {
  if (window.__siteUpdate) return;
  var me = document.currentScript && document.currentScript.src;
  if (!me || !/^https?:/.test(me)) return;                       // not on a web server (e.g. a downloaded file)
  var root = me.replace(/lib\/update\.js.*$/, "");
  var rel = location.href.indexOf(root) === 0 ? location.href.slice(root.length).split(/[?#]/)[0] : "";
  var app = rel.indexOf("/") > 0 ? rel.split("/")[0] : "home";
  var KEY = "siteupd." + app, base = null, next = "", touched = false, pill = null, first = true;
  ["pointerdown", "keydown", "touchstart"].forEach(function (t) {
    window.addEventListener(t, function () { touched = true; }, { capture: true, passive: true });
  });
  function pads() { try { return [].some.call(navigator.getGamepads ? navigator.getGamepads() : [], function (p) { return p && p.connected; }); } catch (e) { return false; } }
  function busy() {
    if (typeof window.__updBusy === "function") { try { return !!window.__updBusy(); } catch (e) {} }
    return touched || pads();
  }
  function go() {
    try { var k = "siteupd.n." + next, n = +(sessionStorage.getItem(k) || 0); if (n >= 2) return; sessionStorage.setItem(k, n + 1); } catch (e) {}
    try { localStorage.setItem(KEY, next); } catch (e) {}
    var done = function () { location.reload(); };
    try { fetch(location.href, { cache: "reload" }).then(done, done); } catch (e) { done(); }
  }
  function show() {
    if (pill) { pill.hidden = false; return; }
    pill = document.createElement("div");
    pill.id = "updPill"; pill.setAttribute("role", "status");
    pill.style.cssText = "position:fixed;z-index:2147483600;left:50%;top:calc(env(safe-area-inset-top,0px) + 8px);transform:translateX(-50%);display:flex;align-items:center;gap:8px;padding:5px 6px 5px 12px;border-radius:999px;background:rgba(18,20,26,.94);color:#fff;font:600 13px/1.2 -apple-system,BlinkMacSystemFont,'Segoe UI',system-ui,sans-serif;letter-spacing:0;text-transform:none;white-space:nowrap;border:1px solid rgba(255,255,255,.25);box-shadow:0 6px 20px rgba(0,0,0,.45)";
    var bs = "font:inherit;border:0;border-radius:999px;padding:5px 11px;margin:0;cursor:pointer;min-width:0;width:auto;height:auto;text-transform:none;letter-spacing:0;box-shadow:none;";
    pill.innerHTML = "<span>New version</span><button type='button' data-tip='Reload with the new version' style=\"" + bs + "background:#f4b942;color:#1a1408\">Update</button><button type='button' aria-label='Later' data-tip='Hide this until later' style=\"" + bs + "background:transparent;color:#fff;padding:6px 8px\">✕</button>";
    var b = pill.querySelectorAll("button");
    b[0].addEventListener("click", go);
    b[1].addEventListener("click", function () { pill.hidden = true; });
    document.body.appendChild(pill);
  }
  function offer() { if (!next) return; if (busy()) show(); else go(); }
  function check() {
    if (document.hidden) return Promise.resolve();
    return fetch(root + "version.json?t=" + Date.now(), { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (!j || !j.apps) return;
      var v = (j.apps[app] || "") + "." + (j.apps.lib || "");
      if (first) {                                                // the stamp this page was loaded with
        first = false; base = v;
        try { localStorage.setItem(KEY, v); } catch (e) {}
        return;
      }
      if (v !== base && v !== next) { next = v; offer(); }
    }).catch(function () {
      // offline when the page opened: fall back to the stamp of the last visit
      if (first) { first = false; try { base = localStorage.getItem(KEY); } catch (e) {} }
    });
  }
  check();
  setInterval(check, 15000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) check(); });
  window.addEventListener("pageshow", check);
  window.addEventListener("focus", check);
  window.addEventListener("online", check);
  window.__siteUpdate = { check: check, app: app, base: function () { return base; }, pending: function () { return next; }, busy: busy, go: go };
})();
