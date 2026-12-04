// BTB — shared behaviour for every page
(function () {
  var root = document.documentElement;
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  document.addEventListener("DOMContentLoaded", function () {
    // Mobile nav
    var toggle = document.querySelector(".nav-toggle");
    var nav = document.querySelector(".nav");
    if (toggle && nav) {
      toggle.addEventListener("click", function () {
        var open = nav.classList.toggle("open");
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
        toggle.textContent = open ? "Close" : "Menu";
      });
    }

    // Mode toggle: dark (default) <-> light. Same design, different colours.
    var themeBtn = document.querySelector(".theme-toggle");
    if (themeBtn) {
      themeBtn.addEventListener("click", function () {
        var next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
        root.setAttribute("data-theme", next);
        store.set("btb-mode", next);
        var meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.setAttribute("content", next === "light" ? "#f6f1e7" : "#0b0a08");
      });
    }

    // Beginner / everything filter on pillar pages
    var seg = document.querySelector("[data-level-filter]");
    if (seg) {
      var buttons = seg.querySelectorAll("button");
      var apply = function (mode) {
        document.body.classList.toggle("only-beginner", mode === "beginner");
        buttons.forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.mode === mode ? "true" : "false"); });
      };
      buttons.forEach(function (b) {
        b.addEventListener("click", function () { apply(b.dataset.mode); store.set("btb-level", b.dataset.mode); });
      });
      apply(store.get("btb-level") === "beginner" ? "beginner" : "all");
    }

    // Money: three tracks, tap or swipe to switch, remembered per visitor
    var tracks = document.querySelector("[data-tracks]");
    if (tracks) {
      var tabs = Array.prototype.slice.call(tracks.querySelectorAll('.track-tabs [role="tab"]'));
      var panels = Array.prototype.slice.call(tracks.querySelectorAll('.track-panel'));
      var order = tabs.map(function (t) { return t.dataset.track; });
      var current = order[0];
      var show = function (name, dir, focus) {
        if (order.indexOf(name) === -1) name = order[0];
        tabs.forEach(function (t) {
          var on = t.dataset.track === name;
          t.setAttribute("aria-selected", on ? "true" : "false");
          t.tabIndex = on ? 0 : -1;
          if (on && focus) t.focus();
        });
        panels.forEach(function (p) {
          var on = p.dataset.track === name;
          p.hidden = !on;
          p.classList.remove("enter-left", "enter-right");
          if (on && dir) { void p.offsetWidth; p.classList.add(dir > 0 ? "enter-right" : "enter-left"); }
        });
        current = name;
        store.set("btb-track", name);
      };
      var step = function (d, focus) {
        var i = order.indexOf(current) + d;
        if (i < 0 || i >= order.length) return;
        show(order[i], d, focus);
      };
      tabs.forEach(function (t) {
        t.addEventListener("click", function () {
          var d = order.indexOf(t.dataset.track) - order.indexOf(current);
          show(t.dataset.track, d);
        });
        t.addEventListener("keydown", function (e) {
          if (e.key === "ArrowRight") { e.preventDefault(); step(1, true); }
          if (e.key === "ArrowLeft") { e.preventDefault(); step(-1, true); }
        });
      });
      var sx = 0, sy = 0, tracking = false;
      panels.forEach(function (p) {
        p.addEventListener("touchstart", function (e) { var t = e.touches[0]; sx = t.clientX; sy = t.clientY; tracking = true; }, { passive: true });
        p.addEventListener("touchend", function (e) {
          if (!tracking) return; tracking = false;
          var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
          if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) {
            step(dx < 0 ? 1 : -1);
            tracks.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        }, { passive: true });
      });
      show(store.get("btb-track") || order[0], 0);
    }

    // Money: student / job sub-tabs inside the "short on time" track
    document.querySelectorAll("[data-subtabs]").forEach(function (bar) {
      var btns = Array.prototype.slice.call(bar.querySelectorAll("[data-sub]"));
      var subs = Array.prototype.slice.call(bar.parentElement.querySelectorAll(".subpanel[data-sub]"));
      var pick = function (name, focus) {
        if (!btns.some(function (b) { return b.dataset.sub === name; })) name = btns[0].dataset.sub;
        btns.forEach(function (b) {
          var on = b.dataset.sub === name;
          b.setAttribute("aria-selected", on ? "true" : "false");
          b.tabIndex = on ? 0 : -1;
          if (on && focus) b.focus();
        });
        subs.forEach(function (s) { s.hidden = s.dataset.sub !== name; });
        store.set("btb-sub", name);
      };
      btns.forEach(function (b, i) {
        b.addEventListener("click", function () { pick(b.dataset.sub); });
        b.addEventListener("keydown", function (e) {
          if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
            e.preventDefault(); e.stopPropagation();
            var j = (i + (e.key === "ArrowRight" ? 1 : -1) + btns.length) % btns.length;
            pick(btns[j].dataset.sub, true);
          }
        });
      });
      pick(store.get("btb-sub") || btns[0].dataset.sub);
    });

    // Nav dropdown: tap to open on touch screens
    document.querySelectorAll(".nav-group > a").forEach(function (a) {
      a.addEventListener("keydown", function (e) {
        if (e.key === "ArrowDown") { e.preventDefault(); a.parentElement.classList.add("open"); var f = a.parentElement.querySelector(".nav-drop a"); if (f) f.focus(); }
        if (e.key === "Escape") a.parentElement.classList.remove("open");
      });
    });

    // Copy buttons
    document.querySelectorAll(".copy-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var target = btn.parentElement.querySelector(".copy-target");
        if (!target || !navigator.clipboard) return;
        navigator.clipboard.writeText(target.innerText.trim()).then(function () {
          btn.textContent = "Copied";
          setTimeout(function () { btn.textContent = "Copy"; }, 1600);
        }, function () {});
      });
    });


    // Course progress (per page, remembered on this device)
    var days = document.querySelectorAll(".day[data-day]");
    if (days.length) {
      var pkey = "btb-prog-" + location.pathname, saved = {};
      try { saved = JSON.parse(localStorage.getItem(pkey) || "{}"); } catch (e) {}
      var txt = document.querySelector("[data-prog-text]"), fill = document.querySelector("[data-prog-bar]");
      var upd = function () {
        var n = 0; days.forEach(function (d) { if (d.classList.contains("is-done")) n++; });
        if (txt) txt.textContent = n + " of " + days.length + " days done";
        if (fill) fill.style.width = (n / days.length * 100) + "%";
        try { localStorage.setItem(pkey, JSON.stringify(saved)); } catch (e) {}
      };
      days.forEach(function (d) {
        var cb = d.querySelector(".d-check input"), id = d.getAttribute("data-day");
        if (saved[id]) { d.classList.add("is-done"); cb.checked = true; }
        cb.addEventListener("change", function () {
          d.classList.toggle("is-done", cb.checked);
          if (cb.checked) saved[id] = 1; else delete saved[id];
          upd();
        });
      });
      var rs = document.querySelector("[data-prog-reset]");
      if (rs) rs.addEventListener("click", function () {
        saved = {}; days.forEach(function (d) { d.classList.remove("is-done"); d.querySelector(".d-check input").checked = false; }); upd();
      });
      upd();
    }

    // Table of contents: highlight the section in view
    var tocLinks = Array.prototype.slice.call(document.querySelectorAll(".toc a"));
    if (tocLinks.length && "IntersectionObserver" in window) {
      var byId = {};
      tocLinks.forEach(function (a) { byId[a.getAttribute("href").slice(1)] = a; });
      var obs = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            tocLinks.forEach(function (a) { a.classList.remove("active"); });
            var link = byId[en.target.id];
            if (link) link.classList.add("active");
          }
        });
      }, { rootMargin: "-20% 0px -70% 0px" });
      Object.keys(byId).forEach(function (id) {
        var el = document.getElementById(id);
        if (el) obs.observe(el);
      });
    }

    // Maintenance calorie calculator (Body page)
    var calc = document.getElementById("tdee-calc");
    if (calc) {
      var $ = function (id) { return document.getElementById(id); };
      var fmt = function (n) { return Math.round(n).toLocaleString("en-IN"); };
      var update = function () {
        var w = parseFloat($("c-weight").value), h = parseFloat($("c-height").value), a = parseFloat($("c-age").value);
        var act = parseFloat($("c-act").value), male = $("c-sex").value === "m";
        if (!(w > 0 && h > 0 && a > 0)) {
          ["o-bmr", "o-tdee", "o-cut", "o-bulk", "o-protein"].forEach(function (id) { $(id).textContent = "–"; });
          return;
        }
        var bmr = 10 * w + 6.25 * h - 5 * a + (male ? 5 : -161);
        var tdee = bmr * act;
        $("o-bmr").textContent = fmt(bmr);
        $("o-tdee").textContent = fmt(tdee);
        $("o-cut").textContent = fmt(tdee - 500);
        $("o-bulk").textContent = fmt(tdee + 250);
        $("o-protein").textContent = fmt(w * 1.6);
      };
      calc.addEventListener("input", update);
      calc.addEventListener("change", update);
      update();
    }

    // Body-fat calculator (US Navy method, Body page)
    var bf = document.getElementById("bf-calc");
    if (bf) {
      var g = function (id) { return document.getElementById(id); };
      var num = function (id) { return parseFloat(g(id).value); };
      var setAll = function (v) { ["r-bf", "r-lbm", "r-ffmi", "r-whr", "r-whtr"].forEach(function (id) { g(id).textContent = v; }); };
      var bfUpdate = function () {
        var male = g("b-sex").value === "m";
        var h = num("b-height"), w = num("b-weight"), neck = num("b-neck"), waist = num("b-waist"), hip = num("b-hip");
        if (!(h > 0 && w > 0 && neck > 0 && waist > 0 && hip > 0)) { setAll("–"); return; }
        var pct;
        if (male) {
          if (waist - neck <= 0) { setAll("–"); return; }
          pct = 495 / (1.0324 - 0.19077 * Math.log10(waist - neck) + 0.15456 * Math.log10(h)) - 450;
        } else {
          if (waist + hip - neck <= 0) { setAll("–"); return; }
          pct = 495 / (1.29579 - 0.35004 * Math.log10(waist + hip - neck) + 0.22100 * Math.log10(h)) - 450;
        }
        pct = Math.max(2, Math.min(60, pct));
        var lbm = w * (1 - pct / 100);
        var m = h / 100;
        var whr = waist / hip, whtr = waist / h;
        g("r-bf").textContent = pct.toFixed(1) + "%";
        g("r-lbm").textContent = lbm.toFixed(1);
        g("r-ffmi").textContent = (lbm / (m * m)).toFixed(1);
        g("r-whr").textContent = whr.toFixed(2);
        g("r-whtr").textContent = whtr.toFixed(2);
        g("r-whr-l").textContent = "Waist-to-hip " + (whr > (male ? 0.90 : 0.85) ? "· high" : "· healthy");
        g("r-whtr-l").textContent = "Waist-to-height " + (whtr >= 0.5 ? "· high" : "· healthy");
      };
      bf.addEventListener("input", bfUpdate);
      bf.addEventListener("change", bfUpdate);
      bfUpdate();
    }

    // Protocol library: search + area filter
    var lib = document.querySelector(".lib");
    if (lib) {
      var input = document.querySelector(".lib-search");
      var areaBtns = document.querySelectorAll(".lib-filters button");
      var countEl = document.querySelector(".lib-count");
      var empty = document.querySelector(".lib-empty");
      var groups = Array.prototype.slice.call(lib.querySelectorAll(".lib-group"));
      var area = "all";
      var run = function () {
        var q = (input.value || "").trim().toLowerCase();
        var shown = 0;
        groups.forEach(function (gr) {
          var inArea = area === "all" || gr.dataset.area === area;
          var groupShown = 0;
          gr.querySelectorAll(".lib-list").forEach(function (ul) {
            var listShown = 0;
            ul.querySelectorAll("li").forEach(function (li) {
              var ok = inArea && (!q || li.textContent.toLowerCase().indexOf(q) !== -1);
              li.hidden = !ok;
              if (ok) listShown++;
            });
            ul.hidden = listShown === 0;
            var sub = ul.previousElementSibling;
            if (sub && sub.classList.contains("lib-sub")) sub.hidden = listShown === 0;
            groupShown += listShown;
          });
          gr.hidden = groupShown === 0;
          shown += groupShown;
        });
        countEl.textContent = shown === 700 ? "Showing all 700 methods" : "Showing " + shown + " of 700 methods";
        empty.hidden = shown !== 0;
      };
      input.addEventListener("input", run);
      areaBtns.forEach(function (b) {
        b.addEventListener("click", function () {
          area = b.dataset.area;
          areaBtns.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
          run();
        });
      });
    }

    // Footer year
    var y = document.querySelector("[data-year]");
    if (y) y.textContent = new Date().getFullYear();
  });
})();
