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

    // Footer year
    var y = document.querySelector("[data-year]");
    if (y) y.textContent = new Date().getFullYear();
  });
})();
