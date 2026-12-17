/* ALAN · alanstudio.tr — sayfa bir gündür. */
(function () {
  "use strict";
  var kok = document.documentElement;
  var azHareket = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* 1. SVG yazıları satır içine al: renkleri sayfanın ışığıyla değişsin */
  var onbellek = {};
  document.querySelectorAll("img.svg-ink").forEach(function (img) {
    var src = img.getAttribute("src");
    var p = onbellek[src] || (onbellek[src] = fetch(src).then(function (r) { return r.ok ? r.text() : null; }).catch(function () { return null; }));
    p.then(function (metin) {
      if (!metin) return;
      var kap = document.createElement("div");
      kap.innerHTML = metin.trim();
      var svg = kap.querySelector("svg");
      if (!svg) return;
      svg.setAttribute("class", img.className);
      var alt = img.getAttribute("alt");
      if (alt) { svg.setAttribute("role", "img"); svg.setAttribute("aria-label", alt); }
      else { svg.setAttribute("aria-hidden", "true"); svg.removeAttribute("role"); svg.removeAttribute("aria-label"); }
      // maske kimlikleri her kopyada tekil olsun
      svg.querySelectorAll("mask[id]").forEach(function (m) {
        var yeni = m.id + "-" + Math.random().toString(36).slice(2, 7);
        svg.querySelectorAll('[mask="url(#' + m.id + ')"]').forEach(function (e) { e.setAttribute("mask", "url(#" + yeni + ")"); });
        m.id = yeni;
      });
      img.replaceWith(svg);
    });
  });

  /* 2. Gökyüzü: her bölümün rengi data-gok="zemin,yazı" */
  function hex(h) { h = h.trim().replace("#", ""); return [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  function karis(a, b, t) { return a.map(function (v, i) { return Math.round(v + (b[i] - v) * t); }); }
  function rgb(c, a) { return a == null ? "rgb(" + c.join(",") + ")" : "rgba(" + c.join(",") + "," + a + ")"; }
  function yumusak(t) { return t * t * (3 - 2 * t); }

  var bolumler = [].slice.call(document.querySelectorAll("[data-gok]")).map(function (el) {
    var r = el.getAttribute("data-gok").split(",");
    var s = (r[2] || "12:00").split(":");
    return { el: el, bg: hex(r[0]), ink: hex(r[1]), dk: (+s[0]) * 60 + (+s[1]) };
  });
  var temaMeta = document.querySelector('meta[name="theme-color"]');
  var saat = document.querySelector(".gunes-saat");
  var nokta = document.querySelector(".gunes-nokta");
  var son = "";
  var girisB = document.getElementById("giris");
  var ustSerit = document.querySelector(".ust");
  var acGunes = document.querySelector(".acilis-gunes"), acIsik = document.querySelector(".acilis-isik"), acSaat = document.querySelector(".acilis-saat");
  var kayanlar = [].slice.call(document.querySelectorAll(".detay-fotolar figure"));
  kayanlar.forEach(function (f, i) { f.dataset.hiz = [30, 90, 55][i % 3]; });

  function merkezler() { return bolumler.map(function (b) { var r = b.el.getBoundingClientRect(); return r.top + r.height / 2; }); }

  function ciz() {
    var vh = window.innerHeight, orta = vh * 0.5;
    var m = merkezler();
    var bg = bolumler[0].bg, ink = bolumler[0].ink, dakika = bolumler[0].dk;
    var sonB = bolumler[m.length - 1];
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) { bg = sonB.bg; ink = sonB.ink; dakika = sonB.dk; }
    else if (orta >= m[m.length - 1]) { bg = sonB.bg; ink = sonB.ink; dakika = sonB.dk; }
    else for (var i = 0; i < m.length - 1; i++) {
      if (orta >= m[i] && orta < m[i + 1]) {
        var dog = (orta - m[i]) / (m[i + 1] - m[i]);
        var t = yumusak(dog);
        bg = karis(bolumler[i].bg, bolumler[i + 1].bg, t);
        ink = karis(bolumler[i].ink, bolumler[i + 1].ink, t);
        dakika = bolumler[i].dk + (bolumler[i + 1].dk - bolumler[i].dk) * dog;
        break;
      }
    }
    var anahtar = bg.join() + ink.join();
    if (anahtar !== son) {
      son = anahtar;
      kok.style.setProperty("--bg", rgb(bg));
      kok.style.setProperty("--ink", rgb(ink));
      kok.style.setProperty("--ink-2", rgb(ink, .62));
      kok.style.setProperty("--cizgi", rgb(ink, .2));
      if (temaMeta) temaMeta.setAttribute("content", rgb(bg));
    }

    /* 3. Güneş: her bölümün bir saati var; aralarda saat akar */
    var s = Math.floor(dakika / 60), d = Math.floor(dakika % 60);
    if (saat) saat.textContent = (s < 10 ? "0" : "") + s + ":" + (d < 10 ? "0" : "") + d;

    // gündüz: 06:00–19:30 → güneş yayda soldan sağa
    var gun = Math.min(1, Math.max(0, (dakika - 360) / 810));
    var aci = Math.PI * (1 - gun);                 // 180° → 0°
    var yuk = Math.sin(aci);                         // 0 ufuk, 1 tepe
    var gece = dakika > 1170 ? Math.min(1, (dakika - 1170) / 60) : 0;
    if (nokta) {
      nokta.setAttribute("cx", (32 + Math.cos(aci) * 28).toFixed(2));
      nokta.setAttribute("cy", (30 - yuk * 28 + gece * 0).toFixed(2));
      nokta.style.opacity = 1 - gece * 0.75;
    }
    // gölge güneşin tersine düşer; güneş alçaldıkça uzar
    var uzun = 10 + (1 - yuk) * 26;
    kok.style.setProperty("--gx", (-Math.cos(aci) * uzun).toFixed(1) + "px");
    kok.style.setProperty("--gy", (10 + (1 - yuk) * 14).toFixed(1) + "px");
    kok.style.setProperty("--gb", (26 + (1 - yuk) * 30).toFixed(0) + "px");
    kok.style.setProperty("--ga", (0.20 - gece * 0.12).toFixed(3));
    kok.style.setProperty("--parilti", gece.toFixed(3));

    /* v2: giriş fotoğrafı ve atmosfer fotoğrafları yavaşça kayar; üst şerit fotoğrafın üstünde açık renk */
    if (girisB) {
      var gr = girisB.getBoundingClientRect();
      var p = Math.min(1, Math.max(0, -gr.top / Math.max(1, gr.height - vh)));
      if (azHareket) p = 1;
      kok.style.setProperty("--p", p.toFixed(4));
      if (ustSerit) {
        ustSerit.classList.toggle("ust-foto", gr.bottom > 70);
        ustSerit.classList.toggle("acilista", gr.bottom > vh * 0.5 && p < 0.55);
      }
      // büyük güneş: 0–0.5 arasında ufuktan 60 dereceye yükselir; saat 05:00 → 06:00
      var g = Math.min(1, p / 0.5);
      var ga = Math.PI * (1 - g * 0.36);
      var gx = 500 + Math.cos(ga) * 440, gy = 500 - Math.sin(ga) * 440;
      if (acGunes) { acGunes.setAttribute("cx", gx.toFixed(1)); acGunes.setAttribute("cy", gy.toFixed(1)); }
      if (acIsik) { acIsik.setAttribute("cx", gx.toFixed(1)); acIsik.setAttribute("cy", gy.toFixed(1)); acIsik.setAttribute("r", (70 + g * 60).toFixed(0)); }
      if (acSaat) { var dk = 300 + Math.round(g * 60); acSaat.textContent = "0" + Math.floor(dk / 60) + ":" + ("0" + dk % 60).slice(-2); }
    }
    if (!azHareket) kayanlar.forEach(function (f) {
      var r = f.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      var q = (r.top + r.height / 2 - vh / 2) / vh;      // -1 … 1
      f.style.setProperty("--kay", (q * f.dataset.hiz).toFixed(1) + "px");
    });

    /* 4. Gök şemaları: her eser kendi bölümündeki ilerlemeyle döner */
    // Şema, ekranda sabit duran metin sütunundadır. Döngü, ürünün detay bölümü boyunca yavaşça bir kez tamamlanır:
    // bölüm ekranın %85'ine girdiğinde başlar, sütunun sabitliği bittiğinde (bölümün sonu) biter.
    // Telefonda sütun sabit değil; orada döngü şemanın ekrandan geçişine yayılır.
    var genis = window.innerWidth > 860;
    semalar.forEach(function (sm) {
      var q;
      var detay = sm.bolum.querySelector(".eser-detay");
      var metin = sm.bolum.querySelector(".detay-metin");
      var semaEl = sm.bolum.querySelector(".sema");
      if (genis && detay && metin && semaEl && sm.bolum.id === "lunatio") {
        // LUNATIO: döngü, Ay'ın ekranda göründüğü bütün kaydırma yoluna yayılır (yavaş, tek tur):
        // Ay ekranın altından girdiğinde başlar, ekranın üstünden çıkarken biter.
        var d0 = detay.getBoundingClientRect(), m0 = metin.getBoundingClientRect(), s0 = semaEl.getBoundingClientRect();
        var dy = d0.top + window.scrollY, ofs = s0.top - m0.top;
        var y0 = dy + ofs - vh;
        var y1 = dy + d0.height - m0.height + ofs + s0.height / 2 - vh * 0.1;
        // onaylanan hız (16.12.2026): döngü en az 1,45 ekran boyu kaydırmaya yayılır
        q = (window.scrollY - y0) / Math.max(vh * 1.45, y1 - y0);
      } else if (genis && detay && metin) {
        var d = detay.getBoundingClientRect(), m = metin.getBoundingClientRect();
        var bas = vh * 0.85, yol = Math.max(1, d.height - m.height + (bas - vh * 0.22));
        q = (bas - d.top) / yol;
      } else {
        var r = (sm.bolum.querySelector(".sema") || sm.bolum).getBoundingClientRect();
        q = (vh * 0.95 - (r.top + r.height / 2)) / (vh * 0.85);
      }
      sm.ciz(Math.min(1, Math.max(0, q)));
    });
  }

  /* Gök şemaları */
  var semalar = [];
  var tri = document.querySelector('[data-sema="trigon"]');
  if (tri) semalar.push({ bolum: tri, ciz: function (q) {
    var don = -40 + q * 80;
    var g = tri.querySelector(".sema-trigon"); if (g) g.style.setProperty("--don", don.toFixed(1) + "deg");
    // 120° yazısı çizgilerle birlikte döner ama kendi merkezinde ters dönerek dik kalır
    var y = tri.querySelector(".aci-yazi");
    if (y) {
      if (!y._merkez) { try { var k = y.getBBox(); if (k.width) y._merkez = [k.x + k.width / 2, k.y + k.height / 2]; } catch (e) {} }
      var mz = y._merkez || [146, 86];
      y.setAttribute("transform", "rotate(" + (-don).toFixed(1) + " " + mz[0].toFixed(1) + " " + mz[1].toFixed(1) + ")");
    }
  } });
  var gno = document.querySelector('[data-sema="gnomon"]');
  if (gno) semalar.push({ bolum: gno, ciz: function (q) {
    var a = Math.PI * (1 - q), cx = 100 + Math.cos(a) * 78, cy = 150 - Math.sin(a) * 78;
    var gun = gno.querySelector(".sema-gunes"), cz = gno.querySelector(".golge-cizgi");
    if (gun) { gun.setAttribute("cx", cx.toFixed(1)); gun.setAttribute("cy", cy.toFixed(1)); }
    if (cz) {
      // çubuk boyu 72; gölge = boy / tan(yükseklik), sınırlı
      var yk = Math.max(0.12, Math.sin(a));
      var uz = Math.min(90, 72 * Math.cos(a) / yk);
      cz.setAttribute("x2", (100 - uz).toFixed(1));
    }
  } });
  var lun = document.querySelector('[data-sema="lunatio"]');
  if (lun) semalar.push({ bolum: lun, ciz: function (q) {
    var yol = lun.querySelector(".ay-evre"); if (!yol) return;
    // q: 0 yeni ay → .5 dolunay → 1 yeni ay
    var r = 62, f = q * 2 * Math.PI;
    var k = Math.cos(f);                 // 1 → -1 → 1
    var rx = Math.abs(k) * r;
    var buyuyen = q < 0.5;
    var dis = buyuyen ? 1 : 0;           // aydınlık kenar: büyürken sağ, küçülürken sol
    // hilalde (k>0) sınır aydınlık tarafa, şişkin evrede (k<0) karanlık tarafa kıvrılır
    var bayrak = buyuyen ? (k > 0 ? 0 : 1) : (k > 0 ? 1 : 0);
    yol.setAttribute("d", "M100 38 A" + r + " " + r + " 0 0 " + dis + " 100 162 A" + rx.toFixed(2) + " " + r + " 0 0 " + bayrak + " 100 38Z");
  } });

  var bekliyor = false;
  function istek() { if (!bekliyor) { bekliyor = true; requestAnimationFrame(function () { bekliyor = false; ciz(); }); } }
  window.addEventListener("scroll", istek, { passive: true });
  window.addEventListener("resize", istek);

  ciz();

  /* 5. Belirme */
  var belirler = document.querySelectorAll(".belir");
  if ("IntersectionObserver" in window && !azHareket) {
    var gozcu = new IntersectionObserver(function (girdiler) {
      girdiler.forEach(function (g) { if (g.isIntersecting) { g.target.classList.add("gorundu"); gozcu.unobserve(g.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    belirler.forEach(function (el) { gozcu.observe(el); });
  } else belirler.forEach(function (el) { el.classList.add("gorundu"); });

  /* 6. Görünüş düğmeleri */
  document.querySelectorAll(".eser-sahne").forEach(function (sahne) {
    var resimler = sahne.querySelectorAll("[data-gorunus]");
    var dugmeler = sahne.querySelectorAll("[data-git]");
    function goster(n) {
      resimler.forEach(function (im) { im.classList.toggle("gorunur", im.getAttribute("data-gorunus") === n); });
      dugmeler.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-git") === n ? "true" : "false"); });
    }
    dugmeler.forEach(function (b) { b.addEventListener("click", function () { goster(b.getAttribute("data-git")); }); });
    resimler.forEach(function (im) { im.addEventListener("error", function () { im.remove(); }); });
    goster("1");
  });

  /* 7. Sergi planı: imleci izleyen önizleme */
  var onz = document.querySelector(".plan-onizleme");
  if (onz && window.matchMedia("(hover: hover)").matches) {
    var hx = 0, hy = 0, x = 0, y = 0, akiyor = false;
    function akis() {
      x += (hx - x) * 0.16; y += (hy - y) * 0.16;
      onz.style.left = x + "px"; onz.style.top = y + "px";
      if (Math.abs(hx - x) + Math.abs(hy - y) > 0.5) requestAnimationFrame(akis); else akiyor = false;
    }
    document.querySelectorAll("[data-onizleme]").forEach(function (a) {
      a.addEventListener("mouseenter", function (e) {
        onz.src = a.getAttribute("data-onizleme"); onz.classList.add("acik");
        if (!x) { x = hx = e.clientX + 160; y = hy = e.clientY; }
      });
      a.addEventListener("mouseleave", function () { onz.classList.remove("acik"); });
      a.addEventListener("mousemove", function (e) {
        hx = e.clientX + 160; hy = e.clientY;
        if (!akiyor) { akiyor = true; requestAnimationFrame(akis); }
      });
    });
  }

  /* 8. Menü: bulunulan bölüm + telefon menüsü */
  var linkler = document.querySelectorAll(".menu a");
  if ("IntersectionObserver" in window) {
    var izle = new IntersectionObserver(function (girdiler) {
      girdiler.forEach(function (g) {
        if (!g.isIntersecting) return;
        var id = g.target.id;
        var hedef = id === "trigon" || id === "gnomon" || id === "lunatio" ? "koleksiyon" : id;
        linkler.forEach(function (a) { a.setAttribute("aria-current", a.getAttribute("href") === "#" + hedef ? "true" : "false"); });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    document.querySelectorAll("main > section[id]").forEach(function (s) { izle.observe(s); });
  }
  var menu = document.querySelector(".menu"), md = document.querySelector(".menu-dugme");
  if (menu && md) {
    md.addEventListener("click", function () {
      var acik = menu.classList.toggle("acik");
      md.setAttribute("aria-expanded", acik ? "true" : "false");
      md.textContent = acik ? "Kapat" : "Menü";
    });
    linkler.forEach(function (a) { a.addEventListener("click", function () {
      menu.classList.remove("acik"); md.setAttribute("aria-expanded", "false"); md.textContent = "Menü";
    }); });
  }
})();
