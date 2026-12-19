/* EaseBiz site script (v3). No dependencies. */
(function () {
  "use strict";
  var C = window.EB_CONFIG || {};
  document.documentElement.classList.add("js");
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var store = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
                set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };

  // ---------- Menu
  var burger = $(".burger");
  if (burger) burger.addEventListener("click", function () { var o = document.body.classList.toggle("open"); burger.setAttribute("aria-expanded", o); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") document.body.classList.remove("open"); });

  // ---------- Image fallbacks
  $$("img[data-initials]").forEach(function (img) {
    function fb() { var d = document.createElement("div"); d.className = "initials"; d.textContent = img.dataset.initials; img.replaceWith(d); }
    if (img.complete && !img.naturalWidth) fb(); else img.addEventListener("error", fb);
  });
  $$("img[data-hide-on-error]").forEach(function (img) {
    function fb() { (img.closest("[data-hide-wrap]") || img).style.display = "none"; }
    if (img.complete && !img.naturalWidth) fb(); else img.addEventListener("error", fb);
  });

  // ---------- Scroll effects
  var io = "IntersectionObserver" in window ? function (els, cb, opt) {
    var o = new IntersectionObserver(function (es) { es.forEach(function (e) { cb(e, o); }); }, opt || { threshold: 0.15 });
    els.forEach(function (el) { o.observe(el); });
  } : function (els, cb) { els.forEach(function (el) { cb({ isIntersecting: true, target: el }, { unobserve: function () {} }); }); };

  // 1. Fade-up reveal
  io($$(".rv"), function (e, o) { if (e.isIntersecting) { e.target.classList.add("in"); o.unobserve(e.target); } }, { threshold: 0.12 });
  setTimeout(function () { $$(".rv").forEach(function (el) { el.classList.add("in"); }); }, 3000);
  // 2. Count-up numbers
  io($$("[data-count]"), function (e, o) {
    if (!e.isIntersecting) return; o.unobserve(e.target);
    var el = e.target, to = parseInt(el.dataset.count, 10), suf = el.dataset.suffix || "", t0 = null;
    if (reduce) { el.textContent = to.toLocaleString("en-IN") + suf; return; }
    function tick(ts) { if (!t0) t0 = ts; var p = Math.min((ts - t0) / 1400, 1);
      el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))).toLocaleString("en-IN") + suf; if (p < 1) requestAnimationFrame(tick); }
    requestAnimationFrame(tick);
  }, { threshold: 0.4 });
  // 3. Pinned steps: highlight the step in view
  var steps = $$(".pin-step"), bar = $(".pin-bar span");
  io(steps, function (e) {
    if (!e.isIntersecting) return;
    steps.forEach(function (s) { s.classList.toggle("on", s === e.target); });
    if (bar) bar.style.width = ((steps.indexOf(e.target) + 1) / steps.length * 100) + "%";
  }, { rootMargin: "-45% 0px -45% 0px" });
  // 4. Line-by-line reveal
  io($$(".lines .ln"), function (e) { e.target.classList.toggle("on", e.isIntersecting || e.boundingClientRect.top < 0); }, { rootMargin: "0px 0px -30% 0px" });
  // 5. Zoom-in images
  io($$(".zoom-img"), function (e, o) { if (e.isIntersecting) { e.target.classList.add("in"); o.unobserve(e.target); } }, { threshold: 0.3 });
  // 6. Reading progress + parallax (scroll-linked)
  var prog = $(".progress span"), para = $$("[data-parallax]"), heroBlocks = $$(".hero2 .blk");
  if ((prog || para.length || heroBlocks.length) && !reduce) {
    var ticking = false;
    var onScroll = function () {
      if (ticking) return; ticking = true;
      requestAnimationFrame(function () {
        var y = window.scrollY, h = document.documentElement.scrollHeight - innerHeight;
        if (prog) prog.style.width = (h > 0 ? y / h * 100 : 0) + "%";
        para.forEach(function (el) { var r = el.parentElement.getBoundingClientRect(); var sp = parseFloat(el.dataset.parallax);
          el.style.transform = "translateY(" + ((r.top + r.height / 2 - innerHeight / 2) * sp).toFixed(1) + "px) rotate(" + (el.dataset.rot || 0) + "deg)"; });
        heroBlocks.forEach(function (el, i) { el.style.translate = "0 " + (y * (i ? -0.12 : 0.08)).toFixed(1) + "px"; });
        ticking = false;
      });
    };
    addEventListener("scroll", onScroll, { passive: true }); onScroll();
  }
  // 7. Rail buttons
  $$("[data-rail]").forEach(function (nav) {
    var rail = document.getElementById(nav.dataset.rail);
    $$("button", nav).forEach(function (b) { b.addEventListener("click", function () { rail.scrollBy({ left: (b.dataset.dir === "next" ? 1 : -1) * 380, behavior: reduce ? "auto" : "smooth" }); }); });
  });

  // ---------- Analytics (GA4 after consent)
  function track(name, params) { if (window.gtag) window.gtag("event", name, params || {}); }
  window.ebTrack = track;
  function loadGA() {
    if (!C.ga4) return;
    var g = document.createElement("script"); g.async = true; g.src = "https://www.googletagmanager.com/gtag/js?id=" + C.ga4; document.head.appendChild(g);
    window.dataLayer = window.dataLayer || []; window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date()); window.gtag("config", C.ga4, { anonymize_ip: true });
  }
  var consent = store.get("eb-consent");
  if (consent === "yes") loadGA();
  else if (consent === null && C.ga4) {
    var bar2 = document.createElement("div"); bar2.className = "consent"; bar2.setAttribute("role", "dialog"); bar2.setAttribute("aria-label", "Cookie preferences");
    bar2.innerHTML = '<p>We use analytics cookies to see which pages help visitors. No advertising cookies. <a href="/privacy/">Privacy</a></p><div class="row-btns"><button class="btn btn-primary" data-c="yes">Accept</button><button class="btn btn-line" data-c="no">Decline</button></div>';
    document.body.appendChild(bar2);
    bar2.addEventListener("click", function (e) { var c = e.target.getAttribute("data-c"); if (!c) return; store.set("eb-consent", c); bar2.remove(); if (c === "yes") loadGA(); });
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest("a, button"); if (!a) return; var h = a.getAttribute("href") || "";
    if (a.dataset.track) track(a.dataset.track, { location: a.dataset.loc || location.pathname });
    else if (h.indexOf("wa.me") > -1) track("whatsapp_click"); else if (h.indexOf("tel:") === 0) track("call_click"); else if (h.indexOf("mailto:") === 0) track("email_click");
  });

  // ---------- Turnstile widgets (rendered explicitly so the key comes from config.js)
  window.ebTurnstileReady = function () {
    $$(".ts").forEach(function (el) { if (!el.dataset.done) { window.turnstile.render(el, { sitekey: C.turnstileSiteKey || "1x00000000000000000000AA", size: "flexible" }); el.dataset.done = 1; } });
  };
  if ($(".ts")) { var s = document.createElement("script"); s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?onload=ebTurnstileReady&render=explicit"; s.async = true; document.head.appendChild(s); }

  // ---------- Tabs (contact page)
  $$(".tabs").forEach(function (tabs) {
    var btns = $$("button", tabs);
    function show(id) { btns.forEach(function (b) { var on = b.dataset.tab === id; b.setAttribute("aria-selected", on); var p = document.getElementById(b.dataset.tab); if (p) p.hidden = !on; }); }
    btns.forEach(function (b) { b.addEventListener("click", function () { show(b.dataset.tab); history.replaceState(null, "", "#" + b.dataset.tab); }); });
    var h = location.hash.replace("#", ""); if (h && btns.some(function (b) { return b.dataset.tab === h; })) show(h);
  });

  // ---------- Forms -> Google Apps Script
  function readFile(file) {
    return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res({ name: file.name, type: file.type, data: String(r.result).split(",")[1] }); }; r.onerror = rej; r.readAsDataURL(file); });
  }
  window.ebSubmit = function (f, extra) {
    var data = { form: f.dataset.form, page: location.pathname, site: location.hostname };
    var files = [];
    $$("input, select, textarea", f).forEach(function (el) {
      if (!el.name || el.disabled) return;
      if (el.type === "file") { if (el.files[0]) files.push(el.files[0]); return; }
      if ((el.type === "radio" || el.type === "checkbox") && !el.checked) return;
      data[el.name] = data[el.name] ? data[el.name] + ", " + el.value : el.value;
    });
    Object.keys(extra || {}).forEach(function (k) { data[k] = extra[k]; });
    if (data.website) return Promise.resolve({ ok: true }); // honeypot
    var big = files.filter(function (x) { return x.size > 5 * 1024 * 1024; });
    if (big.length) return Promise.reject(new Error("file_size"));
    return Promise.all(files.map(readFile)).then(function (fs) {
      if (fs.length) data.file = fs[0];
      if (!C.endpoint) return { ok: true, demo: true };
      return fetch(C.endpoint, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(data) })
        .then(function (r) { return r.json(); });
    });
  };
  $$("form[data-form]").forEach(function (f) {
    if (f.dataset.custom) return;
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var st = $(".status", f), btn = $("[type=submit]", f);
      st.className = "status"; st.textContent = "Sending…"; btn.disabled = true;
      window.ebSubmit(f).then(function (j) {
        if (!j || !j.ok) throw new Error((j && j.error) || "failed");
        st.className = "status ok";
        st.textContent = j.demo ? "Demo mode: forms aren't connected to email yet (add the endpoint in config.js)." : (f.dataset.success || "Thank you. We'll get back to you within one business day.");
        track("generate_lead", { form: f.dataset.form }); f.reset();
        if (f.dataset.unlock) { store.set("eb-unlock-" + f.dataset.unlock, "1"); unlock(f.dataset.unlock); }
        if (window.turnstile) $$(".ts", f).forEach(function (t) { try { window.turnstile.reset(t); } catch (x) {} });
      }).catch(function (err) {
        st.className = "status err";
        st.innerHTML = err && err.message === "file_size" ? "Please upload a file smaller than 5 MB." :
          (err && err.message === "captcha" ? "Please complete the security check and try again." :
          "That didn't go through. Please try again, or call / WhatsApp us on <a href=\"tel:" + (C.tel || "") + "\">" + (C.phone || "") + "</a>.");
      }).then(function () { btn.disabled = false; });
    });
  });

  // ---------- Soft-gated content
  function unlock(id) { $$('[data-gate="' + id + '"]').forEach(function (el) { el.hidden = false; }); $$('[data-gate-form="' + id + '"]').forEach(function (el) { el.hidden = true; }); }
  $$("[data-gate]").forEach(function (el) { if (store.get("eb-unlock-" + el.dataset.gate)) unlock(el.dataset.gate); });
  // Min date for date inputs
  $$('input[type="date"][data-min-today]').forEach(function (d) { var t = new Date(); t.setDate(t.getDate() + 1); d.min = t.toISOString().slice(0, 10); });
  $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
