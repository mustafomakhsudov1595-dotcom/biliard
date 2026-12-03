(function () {
  var log = document.getElementById("aiLog"), form = document.getElementById("aiForm"), inp = document.getElementById("aiIn");
  if (!log || !form) return;
  var hist = [];
  var som = function (n) { return Number(n).toLocaleString("ru-RU") + " so'm"; };
  function bubble(cls, text) { var d = document.createElement("div"); d.className = "aib " + cls; d.textContent = text; log.appendChild(d); log.scrollTop = log.scrollHeight; return d; }
  function cards(items) {
    items.forEach(function (p) {
      var a = document.createElement("a"); a.className = "aic"; a.href = "/product/" + encodeURIComponent(p.slug);
      if (p.image) { var im = document.createElement("img"); im.src = p.image; im.alt = ""; im.loading = "lazy"; im.width = 56; im.height = 56; a.appendChild(im); }
      var t = document.createElement("div"); var b = document.createElement("b"); b.textContent = p.title; t.appendChild(b);
      var pr = document.createElement("div"); pr.className = "sm"; pr.textContent = som(p.price) + (p.stock > 0 ? "" : " · omborda yo'q"); t.appendChild(pr);
      a.appendChild(t); log.appendChild(a);
    });
    log.scrollTop = log.scrollHeight;
  }
  function ask(text) {
    bubble("me", text); var wait = bubble("bot", "…"); inp.value = ""; inp.disabled = true;
    fetch("/api/ai/chat", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: text, history: hist }) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (x) {
        if (!x.ok) { wait.textContent = x.j && x.j.error === "empty" ? "Savolni yozing." : "Hozir javob bera olmadim. Birozdan keyin urinib ko'ring."; return; }
        wait.textContent = x.j.reply; cards(x.j.products || []);
        if (x.j.escalate) { var a = document.createElement("a"); a.className = "btn sm"; a.href = "/support"; a.textContent = "Operatorga yozish"; log.appendChild(a); }
        hist.push({ role: "user", content: text }, { role: "assistant", content: x.j.reply }); hist = hist.slice(-6);
      })
      .catch(function () { wait.textContent = "Tarmoq xatosi. Qayta urinib ko'ring."; })
      .then(function () { inp.disabled = false; inp.focus(); });
  }
  form.addEventListener("submit", function (e) { e.preventDefault(); var t = inp.value.trim(); if (t.length > 1) ask(t); });
  document.querySelectorAll(".aiq").forEach(function (b) { b.addEventListener("click", function () { ask(b.textContent); }); });
})();
