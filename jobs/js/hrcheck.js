/* EaseBiz HR Health Check: 3-step survey with instant score. */
(function () {
  "use strict";
  var f = document.getElementById("hrcheck"); if (!f) return;
  var Q = JSON.parse(document.getElementById("hr-questions").textContent);
  var step = 1, panels = Array.prototype.slice.call(f.querySelectorAll("[data-step]"));
  var dots = Array.prototype.slice.call(document.querySelectorAll(".wiz-steps span"));
  var st = f.querySelector(".status");

  function show(n) {
    step = n;
    panels.forEach(function (p) { p.hidden = +p.dataset.step !== n; });
    dots.forEach(function (d, i) { d.classList.toggle("on", i < n); });
    f.querySelector("[data-back]").hidden = n === 1;
    f.querySelector("[data-next]").hidden = n === 3;
    f.querySelector("[type=submit]").hidden = n !== 3;
    document.getElementById("hc-top").scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function valid(n) {
    var ok = true;
    Array.prototype.forEach.call(f.querySelectorAll('[data-step="' + n + '"] [required]'), function (el) {
      if (el.type === "radio") { if (!f.querySelector('input[name="' + el.name + '"]:checked')) ok = false; }
      else if (!el.checkValidity()) ok = false;
    });
    if (!ok) { st.className = "status err"; st.textContent = "Please answer all required fields to continue."; } else { st.textContent = ""; }
    return ok;
  }
  f.querySelector("[data-next]").addEventListener("click", function () { if (valid(step)) show(step + 1); });
  f.querySelector("[data-back]").addEventListener("click", function () { show(step - 1); });
  // Q6 only when Q5 = Yes
  var q6 = f.querySelector('[data-q="q6"]');
  Array.prototype.forEach.call(f.querySelectorAll('input[name="q5"]'), function (r) {
    r.addEventListener("change", function () { q6.hidden = r.value !== "Yes" || !r.checked; });
  });

  function score() {
    var good = 0, total = 0, weak = [];
    Q.forEach(function (q) {
      if (!q.healthy) return;
      total++;
      var a = (f.querySelector('input[name="' + q.id + '"]:checked') || {}).value;
      if (a === q.healthy) good++; else weak.push(q);
    });
    return { pct: Math.round(good / total * 100), good: good, total: total, weak: weak };
  }

  f.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!valid(3)) return;
    var s = score(), btn = f.querySelector("[type=submit]");
    var band = s.pct >= 75 ? "Strong foundations" : s.pct >= 50 ? "Room to grow" : "Needs attention";
    var answers = Q.map(function (q) {
      var el = f.querySelector('[name="' + q.id + '"]:checked') || f.querySelector('[name="' + q.id + '"]');
      return q.label + " " + q.text + " → " + ((el && el.value) || "—");
    }).join("\n");
    btn.disabled = true; st.className = "status"; st.textContent = "Calculating your score…";
    window.ebSubmit(f, { score: s.pct + "%", band: band, answers: answers, weak_areas: s.weak.map(function (q) { return q.area; }).join(", ") })
      .then(function (j) {
        if (!j || !j.ok) throw new Error((j && j.error) || "failed");
        var res = document.getElementById("hc-result");
        res.querySelector(".ring").style.setProperty("--p", s.pct);
        res.querySelector(".ring div").textContent = s.pct + "%";
        res.querySelector("[data-band]").textContent = band;
        res.querySelector("[data-sub]").textContent = s.good + " of " + s.total + " people-practice foundations in place.";
        res.querySelector("#hc-recs").innerHTML = s.weak.length ? s.weak.map(function (q) { return "<li><b>" + q.area + ":</b> " + q.rec + "</li>"; }).join("") :
          "<li>Your foundations look solid. The next step is usually sharper KRAs and leadership development.</li>";
        res.querySelector("[data-mail]").textContent = j.demo ? "Demo mode: on the live site, a detailed report is emailed to you." : "We've emailed you a copy. Our HR team will share a detailed, no-obligation report.";
        f.hidden = true; res.hidden = false; document.querySelector(".wiz-steps").hidden = true;
        res.scrollIntoView({ behavior: "smooth", block: "start" });
        if (window.ebTrack) window.ebTrack("generate_lead", { form: "hr_health_check" });
      })
      .catch(function () { st.className = "status err"; st.textContent = "That didn't go through. Please try again in a moment."; })
      .then(function () { btn.disabled = false; });
  });
  show(1);
})();
