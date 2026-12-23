(function(){
  "use strict";
  var KEY = "ouvia-trades-config:" + location.pathname.replace(/edit\.html$/, "");
  var embedded = {};
  try { embedded = JSON.parse(document.getElementById("embedded-config").textContent); } catch (e) {}
  var cfg = JSON.parse(JSON.stringify(embedded));
  try { var s = localStorage.getItem(KEY); if (s) cfg = JSON.parse(s); } catch (e) {}
  var $ = function(id){ return document.getElementById(id); };
  var pv = $("pv");
  function status(msg){ $("save-status").textContent = msg; }
  function dirty(on){ $("dirty-flag").textContent = on ? "Changes kept in this browser only until you download or publish" : ""; }
  function save(){ try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) {} dirty(true); push(); }
  function push(){ try { if (pv.contentWindow && pv.contentWindow.OUVIARender) pv.contentWindow.OUVIARender(cfg); } catch (e) {} }
  pv.addEventListener("load", push);
  function field(tag, label, value, on){
    var l = document.createElement("label"); l.textContent = label;
    var i = document.createElement(tag); if (tag === "textarea") i.rows = 2;
    i.value = value == null ? "" : value;
    i.addEventListener("input", function(){ on(i.value); save(); });
    l.appendChild(i); return l;
  }
  function build(){
    document.querySelectorAll("[data-key]").forEach(function(el){
      el.value = cfg[el.getAttribute("data-key")] == null ? "" : cfg[el.getAttribute("data-key")];
      el.oninput = function(){ cfg[el.getAttribute("data-key")] = el.value; save(); };
    });
    document.querySelectorAll("[data-addr]").forEach(function(el){
      cfg.address = cfg.address || {};
      el.value = cfg.address[el.getAttribute("data-addr")] || "";
      el.oninput = function(){ cfg.address[el.getAttribute("data-addr")] = el.value; save(); };
    });
    var se = $("services-edit"); se.textContent = "";
    (cfg.services || []).forEach(function(s){
      var box = document.createElement("div"); box.className = "sub";
      box.appendChild(field("input", "Service name", s.name, function(v){ s.name = v; }));
      box.appendChild(field("textarea", "Summary", s.summary, function(v){ s.summary = v; }));
      box.appendChild(field("textarea", "Scope (one per line)", (s.bullets || []).join("\n"), function(v){ s.bullets = v.split("\n").map(function(x){ return x.trim(); }).filter(Boolean); }));
      se.appendChild(box);
    });
    var he = $("hours-edit"); he.textContent = "";
    $("hours-empty").hidden = !!((cfg.hours || []).length);
    (cfg.hours || []).forEach(function(h){ he.appendChild(field("input", h[0], h[1], function(v){ h[1] = v; })); });
    $("areas-edit").value = (cfg.areas || []).join("\n");
    $("areas-edit").oninput = function(){ cfg.areas = this.value.split("\n").map(function(x){ return x.trim(); }).filter(Boolean); save(); };
    var fe = $("faq-edit"); fe.textContent = "";
    (cfg.faq || []).forEach(function(f){
      var box = document.createElement("div"); box.className = "sub";
      box.appendChild(field("input", "Question", f.q, function(v){ f.q = v; }));
      box.appendChild(field("textarea", "Answer", f.a, function(v){ f.a = v; }));
      fe.appendChild(box);
    });
    var pe = $("photos-edit"); pe.textContent = "";
    var photos = [];
    if (cfg.hero_image) photos.push({get: function(){ return cfg.hero_image; }, set: function(v){ cfg.hero_image = v; }, label: "Hero photo file"});
    (cfg.gallery || []).forEach(function(g, i){ photos.push({get: function(){ return g.img; }, set: function(v){ g.img = v; }, label: "Gallery photo " + (i + 1)}); });
    if (!photos.length) { var p = document.createElement("p"); p.className = "fine"; p.textContent = "No verified photos of this business were available, so this preview uses type only."; pe.appendChild(p); }
    photos.forEach(function(ph){ pe.appendChild(field("input", ph.label, ph.get(), function(v){ if (/^assets\/img\/[A-Za-z0-9._-]+\.(jpe?g|png|webp)$/.test(v)) ph.set(v); })); });
    $("site-name").textContent = cfg.name || "";
  }
  build();
  $("btn-download").addEventListener("click", function(){
    var blob = new Blob([JSON.stringify(cfg, null, 2)], {type: "application/json"});
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "site-config.json";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function(){ URL.revokeObjectURL(a.href); }, 1000);
    status("Downloaded site-config.json"); dirty(false);
  });
  $("btn-reset").addEventListener("click", function(){
    cfg = JSON.parse(JSON.stringify(embedded));
    try { localStorage.removeItem(KEY); } catch (e) {}
    build(); push(); status("Reset to the preview content"); dirty(false);
  });
  $("btn-forget").addEventListener("click", function(){ $("gh-token").value = ""; $("gh-status").textContent = "Token cleared"; });
  $("btn-publish").addEventListener("click", function(){
    var owner = $("gh-owner").value.trim(), repo = $("gh-repo").value.trim(), branch = $("gh-branch").value.trim() || "main";
    var path = $("gh-path").value.trim().replace(/^\/|\/$/g, ""), token = $("gh-token").value.trim();
    var st = $("gh-status");
    if (!owner || !repo || !token) { st.textContent = "Enter owner, repository and token."; return; }
    var file = (path ? path + "/" : "") + "site-config.json";
    var url = "https://api.github.com/repos/" + encodeURIComponent(owner) + "/" + encodeURIComponent(repo) + "/contents/" + file.split("/").map(encodeURIComponent).join("/");
    var hdr = {"Authorization": "Bearer " + token, "Accept": "application/vnd.github+json"};
    st.textContent = "Publishing...";
    fetch(url + "?ref=" + encodeURIComponent(branch), {headers: hdr}).then(function(r){ return r.ok ? r.json() : null; }).catch(function(){ return null; }).then(function(cur){
      var body = {message: "Update site-config.json from Owner Editor", branch: branch, content: btoa(unescape(encodeURIComponent(JSON.stringify(cfg, null, 2))))};
      if (cur && cur.sha) body.sha = cur.sha;
      return fetch(url, {method: "PUT", headers: hdr, body: JSON.stringify(body)});
    }).then(function(r){ st.textContent = r.ok ? "Published site-config.json" : "Publish failed (HTTP " + r.status + ")"; }).catch(function(){ st.textContent = "Publish failed (network)"; });
  });
})();
