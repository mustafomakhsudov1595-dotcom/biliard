(function () {
  var btn = document.getElementById("aiDesc"); if (!btn) return;
  var f = btn.closest("form"), hint = document.getElementById("aiHint"), orig = btn.textContent;
  function set(msg, bad) { hint.textContent = msg; hint.style.color = bad ? "var(--bad)" : ""; }
  btn.addEventListener("click", function () {
    var g = function (n) { var e = f.elements[n]; return e ? e.value : ""; };
    if (g("title").trim().length < 3) { set("Avval mahsulot nomini yozing.", true); return; }
    btn.disabled = true; btn.textContent = "Yozilmoqda…";
    fetch("/api/seller/ai-describe", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ title: g("title"), category: g("category"), brand: g("brand"), notes: g("description") + " " + g("specs") }) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (x) {
        if (!x.ok) { set(x.j.error || "Xatolik", true); return; }
        var j = x.j;
        if (!g("description").trim() || confirm("Mavjud tavsif AI matni bilan almashtirilsinmi?")) f.elements.description.value = j.description;
        if (j.specs && j.specs.length && f.elements.specs && !f.elements.specs.value.trim()) f.elements.specs.value = j.specs.map(function (s) { return s[0] + ": " + s[1]; }).join("\n");
        var pr = j.price ? " Kategoriya narxlari: " + j.price.min.toLocaleString("ru-RU") + " – " + j.price.max.toLocaleString("ru-RU") + " (o'rtacha " + j.price.median.toLocaleString("ru-RU") + " so'm)." : "";
        set("Tayyor. Tekshirib, kerak bo'lsa tahrirlang." + pr);
      }).catch(function () { set("Tarmoq xatosi", true); })
      .then(function () { btn.disabled = false; btn.textContent = orig; });
  });
})();
