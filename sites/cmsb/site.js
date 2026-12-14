/* Centre Médical Sainte Bernadette — demo interactions (vanilla JS, no framework). */
(function () {
  "use strict";
  var root = document.querySelector(".cmsb");
  if (!root) return;
  var $ = function (s, c) { return (c || root).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || root).querySelectorAll(s)); };
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Header panels: menu + search */
  var menuBtn = $(".hdr__menu");
  function closePanels() {
    root.classList.remove("is-menu", "is-search");
    if (menuBtn) menuBtn.setAttribute("aria-expanded", "false");
  }
  $$("[data-open]").forEach(function (b) {
    b.addEventListener("click", function () {
      var cls = "is-" + b.getAttribute("data-open");
      var on = !root.classList.contains(cls);
      closePanels();
      if (on) {
        root.classList.add(cls);
        if (cls === "is-menu" && menuBtn) menuBtn.setAttribute("aria-expanded", "true");
        if (cls === "is-search") setTimeout(function () { var q = $("#q"); if (q) q.focus(); }, 60);
      }
    });
  });
  $$("[data-close]").forEach(function (a) { a.addEventListener("click", closePanels); });
  var q = $("#q");
  if (q) q.addEventListener("input", function () {
    var v = q.value.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    $$("#qres li").forEach(function (li) {
      var t = li.textContent.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
      li.hidden = v !== "" && t.indexOf(v) === -1;
    });
  });

  /* Hero slider: cross-fade + slow zoom, arrows, dots, autoplay */
  var slides = $$(".hero__slide"), dots = $$(".hero__dots button"), cur = 0, timer = null;
  function go(n) {
    if (!slides.length) return;
    cur = (n + slides.length) % slides.length;
    slides.forEach(function (s, i) { s.classList.toggle("is-active", i === cur); s.setAttribute("aria-hidden", i === cur ? "false" : "true"); });
    dots.forEach(function (d, i) { d.classList.toggle("is-active", i === cur); });
  }
  function play() { if (reduce) return; clearInterval(timer); timer = setInterval(function () { go(cur + 1); }, 6500); }
  var prev = $(".hero__arrow--prev"), next = $(".hero__arrow--next");
  if (prev) prev.addEventListener("click", function () { go(cur - 1); play(); });
  if (next) next.addEventListener("click", function () { go(cur + 1); play(); });
  dots.forEach(function (d, i) { d.addEventListener("click", function () { go(i); play(); }); });
  var hero = $(".hero");
  if (hero) {
    var sx = null;
    hero.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; }, { passive: true });
    hero.addEventListener("touchend", function (e) {
      if (sx === null) return; var dx = e.changedTouches[0].clientX - sx; sx = null;
      if (Math.abs(dx) > 40) { go(cur + (dx < 0 ? 1 : -1)); play(); }
    });
  }
  go(0); play();

  /* Scroll reveal + stat count-up */
  function countUp(el) {
    var end = parseInt(el.getAttribute("data-count"), 10);
    if (!end || reduce) return;
    var suffix = el.textContent.replace(/^\d+/, ""), t0 = null;
    function step(t) {
      if (t0 === null) t0 = t;
      var p = Math.min(1, (t - t0) / 1400), e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(end * e) + suffix;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add("is-in");
        if (en.target.hasAttribute("data-count")) countUp(en.target);
        io.unobserve(en.target);
      });
    }, { threshold: 0.18, rootMargin: "0px 0px -40px 0px" });
    $$(".reveal, [data-count]").forEach(function (el) { io.observe(el); });
  } else {
    $$(".reveal").forEach(function (el) { el.classList.add("is-in"); });
  }

  /* Services: circle opens its group, button shows all */
  var more = $("#svcmore");
  function showLists(id) {
    if (!more) return;
    more.hidden = false;
    $$(".svc__list", more).forEach(function (l) { l.hidden = id ? l.getAttribute("data-list") !== id : false; });
    more.style.gridTemplateColumns = id ? "minmax(0, 360px)" : "";
  }
  $$("[data-svc]").forEach(function (b) {
    b.addEventListener("click", function () {
      var id = b.getAttribute("data-svc");
      var same = more && !more.hidden && more.getAttribute("data-on") === id;
      if (same) { more.hidden = true; more.removeAttribute("data-on"); return; }
      showLists(id); more.setAttribute("data-on", id);
      more.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "nearest" });
    });
  });
  $$("[data-toggle]").forEach(function (b) {
    b.addEventListener("click", function () {
      var all = more && !more.hidden && more.getAttribute("data-on") === "all";
      if (all) { more.hidden = true; more.removeAttribute("data-on"); return; }
      showLists(null); more.setAttribute("data-on", "all");
    });
  });

  /* 3D tour: a pentagonal room you turn by dragging, keys or the labels */
  var tour = $(".tour"), stage = $(".tour__stage"), ring = $(".tour__ring");
  if (stage && ring) {
    var yaw = 0, target = 0, vel = 0, dragging = false, lastX = 0, idle = 0, labels = $$(".tour__label");
    function setYaw(v) { ring.style.setProperty("--yaw", v.toFixed(2) + "deg"); }
    function nearest() { return ((Math.round(target / 72) % 5) + 5) % 5; }
    function markLabel() { var n = nearest(); labels.forEach(function (l, i) { l.classList.toggle("is-on", i === n); }); }
    function frame(now) {
      if (!dragging) {
        if (Math.abs(vel) > 0.01) { target += vel; vel *= 0.92; }
        else if (!reduce && now - idle > 4000 && tour.classList.contains("is-explore") === false) target += 0.03;
      }
      yaw += (target - yaw) * 0.12;
      setYaw(yaw);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    stage.addEventListener("pointerdown", function (e) {
      if (e.target.closest("button, a")) return;
      dragging = true; lastX = e.clientX; vel = 0; stage.classList.add("is-drag");
      stage.setPointerCapture(e.pointerId);
    });
    stage.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      var dx = e.clientX - lastX; lastX = e.clientX;
      target -= dx * 0.18; vel = -dx * 0.18;
    });
    function end() {
      if (!dragging) return;
      dragging = false; stage.classList.remove("is-drag"); idle = performance.now();
      setTimeout(function () { target = Math.round(target / 72) * 72; vel = 0; markLabel(); }, 260);
    }
    stage.addEventListener("pointerup", end);
    stage.addEventListener("pointercancel", end);
    stage.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") { target = Math.round(target / 72) * 72 - 72; }
      else if (e.key === "ArrowRight") { target = Math.round(target / 72) * 72 + 72; }
      else return;
      e.preventDefault(); idle = performance.now(); markLabel();
    });
    labels.forEach(function (l) {
      l.addEventListener("click", function () {
        var i = parseInt(l.getAttribute("data-goto"), 10), base = Math.round(target / 360) * 360;
        var dest = base + i * 72;
        if (dest - target > 180) dest -= 360; if (target - dest > 180) dest += 360;
        target = dest; vel = 0; idle = performance.now() + 6000;
        tour.classList.add("is-explore"); markLabel();
      });
    });
    var ex = $("[data-explore]");
    if (ex) ex.addEventListener("click", function () {
      var on = tour.classList.toggle("is-explore");
      ex.textContent = on ? "Revenir aux espaces" : "Lancer la visite";
      if (on) stage.focus();
    });
    markLabel();
  }

  /* Health tips list: up/down arrows */
  var list = $(".news__list"), items = $$(".news__item"), first = 0;
  $$("[data-news]").forEach(function (b) {
    b.addEventListener("click", function () {
      if (!list || !items.length) return;
      first = Math.max(0, Math.min(items.length - 4, first + parseInt(b.getAttribute("data-news"), 10)));
      list.style.transform = "translateY(" + (-items[first].offsetTop + items[0].offsetTop) + "px)";
    });
  });
  $$("[data-tip]").forEach(function (a) { a.addEventListener("click", function (e) { e.preventDefault(); }); });

  /* Booking modal: 4 steps */
  var bk = $("#bk");
  if (bk) {
    var step = 0, track = $(".bk__track", bk), steps = $$(".bk__steps li", bk), err = $("#bk-err", bk);
    var back = $('[data-bk="-1"]', bk), fwd = $('[data-bk="1"]', bk), sel = $("#bk-svc", bk);
    var st = { place: "Au centre", day: null, slot: null };
    var DAYS = ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."];
    var MONTHS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
    function fmt(d) { return DAYS[d.getDay()] + " " + d.getDate() + " " + MONTHS[d.getMonth()]; }
    function buildDays() {
      var box = $("#bk-days", bk); box.innerHTML = "";
      var d = new Date();
      for (var i = 0; i < 10; i++) {
        var day = new Date(d.getFullYear(), d.getMonth(), d.getDate() + i);
        var b = document.createElement("button"); b.type = "button";
        b.innerHTML = "<small>" + (i === 0 ? "auj." : DAYS[day.getDay()]) + "</small>" + day.getDate() + " " + MONTHS[day.getMonth()];
        b.setAttribute("data-i", String(i));
        (function (day, b) { b.addEventListener("click", function () { st.day = day; st.slot = null; $$("button", box).forEach(function (x) { x.classList.toggle("is-on", x === b); }); buildSlots(); }); })(day, b);
        box.appendChild(b);
      }
      $("#bk-slots", bk).innerHTML = "";
    }
    function buildSlots() {
      var box = $("#bk-slots", bk); box.innerHTML = "";
      var hours = ["08:00", "08:30", "09:30", "10:00", "11:00", "13:30", "14:30", "15:00", "16:00", "17:30"];
      var seed = st.day ? st.day.getDate() : 1, now = new Date();
      hours.forEach(function (h, i) {
        var b = document.createElement("button"); b.type = "button"; b.textContent = h;
        var hh = parseInt(h, 10), mm = parseInt(h.slice(3), 10);
        var past = st.day && st.day.toDateString() === now.toDateString() && (hh * 60 + mm) <= now.getHours() * 60 + now.getMinutes();
        if (past || (i * 7 + seed) % 5 === 0) b.disabled = true;
        b.addEventListener("click", function () { st.slot = h; $$("button", box).forEach(function (x) { x.classList.toggle("is-on", x === b); }); });
        box.appendChild(b);
      });
      var vp3 = $(".bk__viewport", bk); if (step === 1) vp3.style.height = $$(".bk__step", bk)[1].offsetHeight + "px";
    }
    function summary() {
      var rows = [["Service", sel.value], ["Lieu", st.place], ["Date", st.day ? fmt(st.day) + " à " + st.slot : ""], ["Nom", $("#bk-name", bk).value.trim()], ["Contact", $("#bk-tel", bk).value.trim()]];
      var dl = $("#bk-sum", bk); dl.innerHTML = "";
      rows.forEach(function (r) {
        var dt = document.createElement("dt"); dt.textContent = r[0];
        var dd = document.createElement("dd"); dd.textContent = r[1];
        dl.appendChild(dt); dl.appendChild(dd);
      });
    }
    function show(n) {
      step = n; err.textContent = "";
      track.style.transform = "translateX(" + (-100 * n) + "%)";
      var panes = $$(".bk__step", bk), vp = $(".bk__viewport", bk), panel = $(".bk__panel", bk);
      panes.forEach(function (p, i) { if (i === n) p.removeAttribute("inert"); else p.setAttribute("inert", ""); });
      if (n === 3) summary();
      vp.style.height = panes[n].offsetHeight + "px";
      panel.scrollTop = 0;
      steps.forEach(function (s, i) { s.classList.toggle("is-on", i <= n); });
      back.disabled = n === 0;
      fwd.textContent = n === 3 ? "Envoyer la demande" : "Continuer";
      fwd.hidden = false;
      $("#bk-done", bk).hidden = true;
    }
    function valid() {
      if (step === 1 && (!st.day || !st.slot)) { err.textContent = "Choisissez un jour puis une heure."; return false; }
      if (step === 2) {
        var nm = $("#bk-name", bk).value.trim(), tel = $("#bk-tel", bk).value.replace(/[\s.+-]/g, "");
        if (nm.length < 3) { err.textContent = "Indiquez votre nom complet."; return false; }
        if (!/^(237)?6\d{8}$/.test(tel)) { err.textContent = "Numéro camerounais attendu, ex. 6XX XX XX XX."; return false; }
      }
      return true;
    }
    window.addEventListener("resize", function () {
      if (!bk.classList.contains("is-open")) return;
      $(".bk__viewport", bk).style.height = $$(".bk__step", bk)[step].offsetHeight + "px";
    });
    fwd.addEventListener("click", function () {
      if (!valid()) return;
      if (step < 3) return show(step + 1);
      $("#bk-done", bk).hidden = false; fwd.hidden = true; back.disabled = true; var vp2 = $(".bk__viewport", bk); vp2.style.height = $$(".bk__step", bk)[3].offsetHeight + "px";
    });
    back.addEventListener("click", function () { if (step > 0) show(step - 1); });
    $$("[data-place-opt]", bk).forEach(function (b) {
      b.addEventListener("click", function () {
        st.place = b.getAttribute("data-place-opt");
        $$("[data-place-opt]", bk).forEach(function (x) { x.classList.toggle("is-on", x === b); });
      });
    });
    var opener = null;
    function open(svc, place) {
      opener = document.activeElement;
      closePanels();
      if (svc) { for (var i = 0; i < sel.options.length; i++) if (sel.options[i].text === svc) sel.selectedIndex = i; }
      st.place = place || (/domicile/i.test(svc || "") ? "À domicile" : st.place);
      $$("[data-place-opt]", bk).forEach(function (x) { x.classList.toggle("is-on", x.getAttribute("data-place-opt") === st.place); });
      st.day = null; st.slot = null; buildDays();
      $("#bk-name", bk).value = ""; $("#bk-tel", bk).value = "";
      show(0);
      bk.classList.add("is-open"); bk.setAttribute("aria-hidden", "false");
      document.documentElement.style.overflow = "hidden";
      setTimeout(function () { sel.focus(); }, 80);
    }
    function close() {
      bk.classList.remove("is-open"); bk.setAttribute("aria-hidden", "true");
      document.documentElement.style.overflow = "";
      if (opener && opener.focus) opener.focus();
    }
    root.addEventListener("click", function (e) {
      var t = e.target.closest("[data-book]");
      if (!t || bk.contains(t)) return;
      e.preventDefault();
      open(t.getAttribute("data-book"), t.getAttribute("data-place"));
    });
    $("[data-bk-close]", bk).addEventListener("click", close);
    bk.addEventListener("click", function (e) { if (e.target === bk) close(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && bk.classList.contains("is-open")) close(); });    if (root.hasAttribute("data-autobook")) setTimeout(function () { open(root.getAttribute("data-autobook") || "", null); }, 700);
  }

  /* Demo contact form: never sends anything */
  $$("[data-demo-form]").forEach(function (f) {
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var ok = $(".contact__ok", f); if (ok) ok.hidden = false;
      f.reset();
    });
  });

  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closePanels(); });
  document.addEventListener("click", function (e) {
    if (!root.classList.contains("is-search")) return;
    if (!e.target.closest(".search, [data-open]")) closePanels();
  });
  root.classList.remove("no-js");
})();
