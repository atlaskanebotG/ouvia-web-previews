(function(){
  "use strict";
  function tel(p){ return "+1" + String(p || "").replace(/\D/g, "").slice(-10); }
  function setAll(sel, fn){ var n = document.querySelectorAll(sel); for (var i = 0; i < n.length; i++) fn(n[i]); }
  function addr(a){ a = a || {}; return [a.street, a.city, ((a.state || "") + " " + (a.zip || "")).trim()].filter(Boolean).join(", "); }
  function li(txt){ var x = document.createElement("li"); x.textContent = txt; return x; }
  function fillList(id, arr){ var el = document.getElementById(id); if (!el || !Array.isArray(arr)) return; el.textContent = ""; arr.forEach(function(t){ el.appendChild(li(t)); }); }
  function render(c){
    if (!c || typeof c !== "object") return;
    var a = c.address || {};
    setAll("[data-f]", function(el){
      var k = el.getAttribute("data-f");
      var v = k === "address" ? addr(a) : k === "place" ? (c.trade + " contractor in " + (a.city || "") + ", Illinois") : c[k];
      if (v != null) el.textContent = v;
    });
    if (c.phone) { setAll("[data-tel]", function(el){ el.setAttribute("href", "tel:" + tel(c.phone)); }); }
    if (c.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email)) { setAll("[data-mail]", function(el){ el.setAttribute("href", "mailto:" + c.email); }); }
    fillList("proof-list", c.proof);
    fillList("area-list", c.areas);
    fillList("equip-list", c.equipment);
    fillList("sector-list", c.sectors);
    if (Array.isArray(c.services)) {
      c.services.forEach(function(s, i){
        var n = document.querySelector('[data-svc-name="' + i + '"]'); if (n) n.textContent = s.name || "";
        var m = document.querySelector('[data-svc-sum="' + i + '"]'); if (m) m.textContent = s.summary || "";
        var u = document.querySelector('[data-svc-list="' + i + '"]'); if (u && Array.isArray(s.bullets)) { u.textContent = ""; s.bullets.forEach(function(b){ u.appendChild(li(b)); }); }
      });
    }
    var hb = document.getElementById("hours-body");
    if (hb && Array.isArray(c.hours)) {
      hb.textContent = "";
      c.hours.forEach(function(h){
        var tr = document.createElement("tr"); tr.setAttribute("data-day", h[0] || "");
        var th = document.createElement("th"); th.setAttribute("scope", "row"); th.textContent = h[0] || "";
        var td = document.createElement("td"); td.textContent = h[1] || "";
        tr.appendChild(th); tr.appendChild(td); hb.appendChild(tr);
      });
    }
    var fl = document.getElementById("faq-list");
    if (fl && Array.isArray(c.faq)) {
      fl.textContent = "";
      c.faq.forEach(function(f){
        var d = document.createElement("div"); d.className = "qa";
        var h = document.createElement("h3"); h.textContent = f.q || "";
        var p = document.createElement("p"); p.className = "qa-a"; p.textContent = f.a || "";
        d.appendChild(h); d.appendChild(p); fl.appendChild(d);
      });
    }
    markToday();
  }
  function markToday(){
    var d = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][new Date().getDay()];
    setAll("#hours-body tr", function(r){ r.classList.toggle("today", r.getAttribute("data-day") === d); });
  }
  window.OUVIARender = render;
  markToday();
  if (window.fetch && location.protocol.indexOf("http") === 0) {
    fetch("site-config.json", {cache: "no-cache"}).then(function(r){ if (!r.ok) throw new Error(r.status); return r.json(); }).then(render).catch(function(){});
  }
})();
