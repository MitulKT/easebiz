/* EaseBiz Jobs: client-side job board.
   Data: window.EB_CONFIG.jobsFeed (ERP JSON endpoint) or /data/jobs.json (sample).
   Applications go through the shared form handler (Google Apps Script) as form "job_application". */
(function () {
  "use strict";
  var C = window.EB_CONFIG || {};
  var FEED = C.jobsFeed || "/data/jobs.json";
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var jobs = [], sample = false;
  var EXP = { "0-2": [0, 2], "3-5": [3, 5], "6-10": [6, 10], "11-15": [11, 15], "15+": [15, 99] };

  function ago(d) { var n = Math.floor((Date.now() - new Date(d)) / 864e5); return n <= 0 ? "Today" : n === 1 ? "1 day ago" : n < 30 ? n + " days ago" : new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short" }); }
  function expTxt(j) { return j.experience_min + "–" + j.experience_max + " yrs"; }
  function fill(sel, key) { Array.from(new Set(jobs.map(function (j) { return j[key]; }))).sort().forEach(function (v) { var o = document.createElement("option"); o.value = v; o.textContent = v; sel.appendChild(o); }); }

  function filtered() {
    var q = ($("#q").value || "").toLowerCase().trim(), loc = $("#f-loc").value, fn = $("#f-fn").value, ex = $("#f-exp").value,
        mode = $("#f-mode").value, days = +$("#f-days").value, sort = $("#f-sort").value;
    var out = jobs.filter(function (j) {
      if (loc && j.location !== loc) return false;
      if (fn && j.function !== fn) return false;
      if (mode && j.work_mode !== mode) return false;
      if (ex) { var r = EXP[ex]; if (j.experience_max < r[0] || j.experience_min > r[1]) return false; }
      if (days && (Date.now() - new Date(j.posted)) / 864e5 > days) return false;
      if (!q) return true;
      return [j.title, j.company_display, j.industry, j.function, j.location, j.summary].concat(j.skills || []).join(" ").toLowerCase().indexOf(q) > -1;
    });
    if (sort === "ctc") out.sort(function (a, b) { return (b.ctc_max_lpa || 0) - (a.ctc_max_lpa || 0); });
    else out.sort(function (a, b) { return b.posted.localeCompare(a.posted); });
    return out;
  }
  function card(j) {
    return '<a class="job-card" href="/job/?id=' + encodeURIComponent(j.id) + '">' +
      '<div class="jc-top"><h3>' + esc(j.title) + '</h3><span class="jc-ago">' + ago(j.posted) + '</span></div>' +
      '<div class="co">' + esc(j.company_display) + ' · ' + esc(j.industry) + '</div>' +
      '<div class="jt"><span class="l">' + esc(j.level) + '</span><span>📍 ' + esc(j.location) + '</span><span>' + esc(j.work_mode) + '</span><span>' + expTxt(j) + '</span><span>' + esc(j.ctc_display) + '</span></div></a>';
  }
  function render() {
    var list = filtered();
    $("#count").textContent = list.length + (list.length === 1 ? " opening" : " openings") + (sample ? " · sample data" : "");
    $("#list").innerHTML = list.length ? list.map(card).join("") : '<div class="empty">No openings match these filters. <button class="btn btn-line" type="button" id="clear">Clear filters</button></div>';
    var c = $("#clear"); if (c) c.onclick = function () { ["#q", "#f-loc", "#f-fn", "#f-exp", "#f-mode", "#f-days"].forEach(function (s) { $(s).value = ""; }); render(); };
    var p = new URLSearchParams();
    [["q", "#q"], ["location", "#f-loc"], ["function", "#f-fn"], ["exp", "#f-exp"], ["mode", "#f-mode"]].forEach(function (x) { if ($(x[1]).value) p.set(x[0], $(x[1]).value); });
    history.replaceState(null, "", location.pathname + (p.toString() ? "?" + p : ""));
  }

  function detail(j) {
    var li = function (a) { return (a || []).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join(""); };
    var facts = [["Job ID", j.id], ["Location", j.location + ", " + j.state], ["Work mode", j.work_mode], ["Employment type", j.employment_type], ["Experience", expTxt(j)],
                 ["CTC", j.ctc_display], ["Openings", j.openings], ["Industry", j.industry], ["Function", j.function], ["Qualification", j.qualification],
                 ["Posted", new Date(j.posted).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })], ["Apply by", new Date(j.valid_through).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })]];
    document.title = j.title + ", " + j.location + " | EaseBiz Jobs";
    $("#jd").innerHTML = (sample ? '<span class="sample">Sample listing</span>' : "") +
      '<nav class="crumbs"><a href="/">All openings</a> / <span>' + esc(j.id) + '</span></nav><h1>' + esc(j.title) + '</h1><p class="lead">' + esc(j.company_display) + ' · ' + esc(j.location) + '</p>' +
      '<div class="split" style="margin-top:28px"><div><p class="lead" style="font-size:1.02rem">' + esc(j.summary) + '</p>' +
      '<h2 class="h-sm">What you\'ll do</h2><ul>' + li(j.responsibilities) + '</ul><h2 class="h-sm">What you\'ll bring</h2><ul>' + li(j.requirements) + '</ul>' +
      '<h2 class="h-sm">Key skills</h2><div class="chips">' + (j.skills || []).map(function (s) { return "<span>" + esc(s) + "</span>"; }).join("") + '</div>' +
      (j.benefits && j.benefits.length ? '<h2 class="h-sm">Benefits</h2><ul>' + li(j.benefits) + '</ul>' : "") + '</div>' +
      '<aside><div class="card"><table class="facts"><tbody>' + facts.map(function (f) { return "<tr><th>" + f[0] + "</th><td>" + esc(f[1]) + "</td></tr>"; }).join("") + '</tbody></table>' +
      '<div class="row-btns mt"><button class="btn btn-primary" type="button" data-apply>Apply now</button><button class="btn btn-line" type="button" data-share>Copy link</button></div></div></aside></div>';
    $("#ap-job").value = j.id; $("#ap-title").value = j.title; $("#ap-role").textContent = j.title + " · " + j.location;
    if (!sample) {
      var s = document.createElement("script"); s.type = "application/ld+json";
      s.textContent = JSON.stringify({ "@context": "https://schema.org", "@type": "JobPosting", title: j.title, description: "<p>" + j.summary + "</p><ul>" + (j.responsibilities || []).concat(j.requirements || []).map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul>",
        identifier: { "@type": "PropertyValue", name: "EaseBiz", value: j.id }, datePosted: j.posted, validThrough: j.valid_through, employmentType: "FULL_TIME",
        hiringOrganization: { "@type": "Organization", name: j.confidential ? "EaseBiz (on behalf of client)" : j.company_display, sameAs: "https://www.ease.biz" },
        jobLocation: { "@type": "Place", address: { "@type": "PostalAddress", addressLocality: j.location, addressRegion: j.state, addressCountry: "IN" } },
        baseSalary: j.ctc_min_lpa ? { "@type": "MonetaryAmount", currency: "INR", value: { "@type": "QuantitativeValue", minValue: j.ctc_min_lpa * 1e5, maxValue: j.ctc_max_lpa * 1e5, unitText: "YEAR" } } : undefined,
        jobLocationType: j.work_mode === "Remote" ? "TELECOMMUTE" : undefined });
      document.head.appendChild(s);
    }
  }

  // drawer
  document.addEventListener("click", function (e) {
    if (e.target.closest("[data-apply]")) { $("#apply").hidden = false; $("#ap-name").focus(); }
    if (e.target.closest(".drawer-x") || e.target === $("#apply")) $("#apply").hidden = true;
    var sh = e.target.closest("[data-share]");
    if (sh) { var u = location.href; (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(function () { sh.textContent = "Link copied"; }, function () { window.prompt("Copy this link", u); }); }
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && $("#apply")) $("#apply").hidden = true; });

  fetch(FEED, { headers: { Accept: "application/json" } }).then(function (r) { if (!r.ok) throw 0; return r.json(); })
    .catch(function () { return fetch("/data/jobs.json").then(function (r) { return r.json(); }); })
    .then(function (data) {
      jobs = (data.jobs || []).filter(function (j) { return (j.status || "open") === "open"; }); sample = !!data.sample;
      if ($("#list")) {
        fill($("#f-loc"), "location"); fill($("#f-fn"), "function");
        var p = new URLSearchParams(location.search);
        [["q", "#q"], ["location", "#f-loc"], ["function", "#f-fn"], ["exp", "#f-exp"], ["mode", "#f-mode"]].forEach(function (x) { if (p.get(x[0])) $(x[1]).value = p.get(x[0]); });
        ["#q", "#f-loc", "#f-fn", "#f-exp", "#f-mode", "#f-days", "#f-sort"].forEach(function (s) { $(s).addEventListener("input", render); });
        render();
      }
      if ($("#jd")) {
        var id = new URLSearchParams(location.search).get("id"), j = jobs.find(function (x) { return x.id === id; });
        if (j) detail(j); else $("#jd").innerHTML = '<h1>This role is no longer open.</h1><p><a class="btn btn-primary" href="/">See current openings</a></p>';
      }
    });
})();
