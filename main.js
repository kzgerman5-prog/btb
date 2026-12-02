// BTB — shared behaviour for every page
(function () {
  // Theme: remember the visitor's choice if storage is available
  var root = document.documentElement;
  try {
    var saved = localStorage.getItem("btb-theme");
    if (saved === "light" || saved === "dark") root.setAttribute("data-theme", saved);
  } catch (e) {}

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

    // Theme toggle
    var themeBtn = document.querySelector(".theme-btn");
    if (themeBtn) {
      themeBtn.addEventListener("click", function () {
        var current = root.getAttribute("data-theme");
        if (!current) current = "dark";
        var next = current === "light" ? "dark" : "light";
        root.setAttribute("data-theme", next);
        try { localStorage.setItem("btb-theme", next); } catch (e) {}
      });
    }

    // Copy buttons
    document.querySelectorAll(".copy-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var target = btn.parentElement.querySelector(".copy-target");
        if (!target) return;
        var text = target.innerText.trim();
        var done = function () {
          btn.textContent = "Copied";
          setTimeout(function () { btn.textContent = "Copy"; }, 1600);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done, function () {});
        }
      });
    });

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
        var whrLimit = male ? 0.90 : 0.85;
        g("r-whr-l").textContent = "Waist-to-hip " + (whr > whrLimit ? "· high" : "· healthy");
        g("r-whtr-l").textContent = "Waist-to-height " + (whtr >= 0.5 ? "· high" : "· healthy");
      };
      bf.addEventListener("input", bfUpdate);
      bf.addEventListener("change", bfUpdate);
      bfUpdate();
    }

    // Footer year
    var y = document.querySelector("[data-year]");
    if (y) y.textContent = new Date().getFullYear();
  });
})();
