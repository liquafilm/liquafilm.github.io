/* Liquafilm — site interactions. No dependencies. */
(function () {
  "use strict";

  var doc = document.documentElement;
  doc.classList.remove("no-js");

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Nav: scrolled state, mobile drawer, active section ---------- */

  var nav = document.querySelector(".nav");
  var toggle = document.querySelector(".nav__toggle");
  var drawer = document.getElementById("nav-drawer");

  function onScroll() {
    if (!nav) return;
    nav.classList.toggle("is-scrolled", window.scrollY > 12);
  }
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  function setDrawer(open) {
    if (!nav || !toggle || !drawer) return;
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    drawer.toggleAttribute("inert", !open);
    document.body.style.overflow = open ? "hidden" : "";
  }
  if (toggle && drawer) {
    drawer.setAttribute("inert", "");
    toggle.addEventListener("click", function () {
      setDrawer(!nav.classList.contains("is-open"));
    });
    drawer.addEventListener("click", function (e) {
      if (e.target.closest("a")) setDrawer(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("is-open")) {
        setDrawer(false);
        toggle.focus();
      }
    });
    window.matchMedia("(min-width: 1040px)").addEventListener("change", function (m) {
      if (m.matches) setDrawer(false);
    });
  }

  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".nav__links a[href^='#']"));
  if ("IntersectionObserver" in window && navLinks.length) {
    var byId = {};
    navLinks.forEach(function (a) { byId[a.getAttribute("href").slice(1)] = a; });
    var sectionObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navLinks.forEach(function (l) { l.classList.remove("is-active"); l.removeAttribute("aria-current"); });
        var link = byId[entry.target.id];
        if (link) {
          link.classList.add("is-active");
          link.setAttribute("aria-current", "true");
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    document.querySelectorAll("main > section[id]").forEach(function (el) { sectionObserver.observe(el); });
  }

  /* ---------- Reveal on scroll ---------- */

  var revealEls = document.querySelectorAll(".reveal, .hero__media");
  if ("IntersectionObserver" in window && !reduceMotion) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          revealObserver.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    revealEls.forEach(function (el) { revealObserver.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("is-in"); });
  }

  /* ---------- Counters ---------- */

  function formatNumber(value, decimals) {
    return value.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  }
  function runCounter(el) {
    var target = parseFloat(el.getAttribute("data-count"));
    var decimals = parseInt(el.getAttribute("data-decimals") || "0", 10);
    if (isNaN(target)) return;
    if (reduceMotion) { el.textContent = formatNumber(target, decimals); return; }
    var start = null;
    var duration = 1400;
    function frame(ts) {
      if (start === null) start = ts;
      var t = Math.min(1, (ts - start) / duration);
      var eased = 1 - Math.pow(1 - t, 3);
      el.textContent = formatNumber(target * eased, decimals);
      if (t < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  var counters = document.querySelectorAll("[data-count]");
  if ("IntersectionObserver" in window) {
    var counterObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          runCounter(entry.target);
          counterObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { counterObserver.observe(el); });
  } else {
    counters.forEach(runCounter);
  }

  /* ---------- Waffle: 40 of 100 cells = energy lost through windows ---------- */

  var waffle = document.querySelector(".waffle");
  if (waffle) {
    var lit = parseInt(waffle.getAttribute("data-lit") || "40", 10);
    var cells = [];
    for (var i = 0; i < 100; i++) {
      var cell = document.createElement("i");
      waffle.appendChild(cell);
      cells.push(cell);
    }
    var lightUp = function () {
      cells.forEach(function (c, idx) {
        if (idx < lit) {
          if (reduceMotion) c.classList.add("is-on");
          else setTimeout(function () { c.classList.add("is-on"); }, 18 * idx);
        }
      });
    };
    if ("IntersectionObserver" in window) {
      var wo = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) { lightUp(); wo.disconnect(); }
      }, { threshold: 0.4 });
      wo.observe(waffle);
    } else {
      lightUp();
    }
  }

  /* ---------- Signature demo: Dim / Blur / Filter ---------- */

  var demo = document.getElementById("demo");
  if (demo) initDemo(demo);

  function initDemo(root) {
    var inputs = {
      dim: root.querySelector("#knob-dim"),
      blur: root.querySelector("#knob-blur"),
      filter: root.querySelector("#knob-filter")
    };
    var outs = {
      dim: root.querySelector("#out-dim"),
      blur: root.querySelector("#out-blur"),
      filter: root.querySelector("#out-filter")
    };
    var view = root.querySelector(".pane__view");
    var frost = root.querySelector(".pane__frost");
    var dimLayer = root.querySelector(".pane__dim");
    var tint = root.querySelector(".pane__tint");
    var heat = root.querySelector(".pane__heat");
    var flow = root.querySelector(".pane__flow");
    var statePill = root.querySelector("#pane-state");
    var stateText = root.querySelector("#pane-state-text");
    var presets = Array.prototype.slice.call(root.querySelectorAll(".preset"));
    var meters = {
      vis: root.querySelector("#m-vis"),
      heat: root.querySelector("#m-heat"),
      view: root.querySelector("#m-view")
    };
    var live = root.querySelector("#demo-live");

    // --- Simple illustrative optical model ---------------------------------
    // Solar spectrum ~ blackbody(5778K) with atmospheric water/oxygen dips.
    var LMIN = 300, LMAX = 2500, STEP = 10;
    var lambdas = [];
    for (var l = LMIN; l <= LMAX; l += STEP) lambdas.push(l);

    function planck(nm) {
      var lam = nm * 1e-9, h = 6.626e-34, c = 2.998e8, k = 1.381e-23, T = 5778;
      return (2 * h * c * c) / (Math.pow(lam, 5) * (Math.exp((h * c) / (lam * k * T)) - 1));
    }
    function dip(nm, center, width, depth) {
      return 1 - depth * Math.exp(-Math.pow((nm - center) / width, 2));
    }
    var solarRaw = lambdas.map(function (nm) {
      var s = planck(nm);
      s *= 1 / (1 + Math.exp(-(nm - 318) / 9)); // ozone UV cut-off
      s *= dip(nm, 760, 6, 0.5) * dip(nm, 940, 32, 0.6) * dip(nm, 1130, 36, 0.7) *
           dip(nm, 1400, 60, 0.95) * dip(nm, 1880, 80, 0.97) * dip(nm, 2500, 120, 0.4);
      return s;
    });
    var peak = Math.max.apply(null, solarRaw);
    var solar = solarRaw.map(function (s) { return s / peak; });

    var T_CLEAR = 0.86;
    function transmission(nm, s) {
      var nir = 1 / (1 + Math.exp(-(nm - 765) / 16));
      return T_CLEAR * (1 - 0.9 * s.dim) * (1 - 0.92 * s.filter * nir) * (1 - 0.03 * s.blur);
    }
    function integrate(lo, hi, s) {
      var inc = 0, out = 0;
      for (var i = 0; i < lambdas.length; i++) {
        var nm = lambdas[i];
        if (nm < lo || nm > hi) continue;
        inc += solar[i];
        out += solar[i] * (s ? transmission(nm, s) : 1);
      }
      return out / inc;
    }

    // --- Spectrum chart ------------------------------------------------------
    var svg = root.querySelector("#spectrum-svg");
    var W = 360, H = 118, PAD_B = 16;
    // Piecewise axis so the visible band gets room: 300–380 UV, 380–780 visible, 780–2500 NIR
    function x(nm) {
      if (nm <= 380) return ((nm - 300) / 80) * 22;
      if (nm <= 780) return 22 + ((nm - 380) / 400) * 128;
      return 150 + ((nm - 780) / 1720) * (W - 150);
    }
    function y(v) { return (H - PAD_B) - v * (H - PAD_B - 20); }
    function areaPath(fn, lo, hi) {
      var d = "M" + x(lo).toFixed(1) + "," + y(0).toFixed(1);
      for (var i = 0; i < lambdas.length; i++) {
        var nm = lambdas[i];
        if (nm < lo || nm > hi) continue;
        d += " L" + x(nm).toFixed(1) + "," + y(fn(i, nm)).toFixed(1);
      }
      d += " L" + x(hi).toFixed(1) + "," + y(0).toFixed(1) + " Z";
      return d;
    }
    var incidentPath = svg.querySelector("#sp-incident");
    var visPath = svg.querySelector("#sp-vis");
    var nirPath = svg.querySelector("#sp-nir");
    var uvPath = svg.querySelector("#sp-uv");
    incidentPath.setAttribute("d", areaPath(function (i) { return solar[i]; }, LMIN, LMAX));

    // --- Ray diagram ---------------------------------------------------------
    var rayGroups = {
      ir: root.querySelectorAll(".ray-ir"),
      vis1: root.querySelectorAll(".ray-vis1"),
      vis2: root.querySelectorAll(".ray-vis2")
    };
    var paneRect = root.querySelector("#rays-pane");

    // --- State + rendering ---------------------------------------------------
    var state = { dim: 0, blur: 0, filter: 0 };
    var flowTimer = null;

    function readInputs() {
      state.dim = inputs.dim.value / 100;
      state.blur = inputs.blur.value / 100;
      state.filter = inputs.filter.value / 100;
    }

    function setPct(input) {
      input.style.setProperty("--pct", input.value + "%");
    }

    function render() {
      var s = state;
      // Window layers
      view.style.filter = "blur(" + (s.blur * 18).toFixed(1) + "px) saturate(" + (1 - s.blur * 0.35).toFixed(2) + ")";
      frost.style.opacity = (s.blur * 0.62).toFixed(3);
      dimLayer.style.opacity = (s.dim * 0.82).toFixed(3);
      tint.style.opacity = (s.filter * 0.55).toFixed(3);

      var visT = integrate(380, 780, s);
      var nirT = integrate(780, 2500, s);
      var totalT = integrate(LMIN, LMAX, s);
      heat.style.opacity = Math.max(0, (nirT / T_CLEAR) * 0.85).toFixed(3);

      // Meters
      var visPct = Math.round(visT * 100);
      var heatPct = Math.round(totalT * 100);
      var viewPct = Math.round((1 - s.blur) * 100);
      meters.vis.querySelector("b").textContent = visPct;
      meters.vis.querySelector(".meter__bar span").style.width = visPct + "%";
      meters.heat.querySelector("b").textContent = heatPct;
      meters.heat.querySelector(".meter__bar span").style.width = heatPct + "%";
      meters.view.querySelector("b").textContent = viewPct;
      meters.view.querySelector(".meter__bar span").style.width = viewPct + "%";

      // Knob readouts
      outs.dim.textContent = Math.round(s.dim * 100) + "%";
      outs.blur.textContent = Math.round(s.blur * 100) + "%";
      outs.filter.textContent = Math.round(s.filter * 100) + "%";
      inputs.dim.setAttribute("aria-valuetext", Math.round(s.dim * 100) + "% dimmed, " + visPct + "% daylight transmitted");
      inputs.blur.setAttribute("aria-valuetext", Math.round(s.blur * 100) + "% diffused, view clarity " + viewPct + "%");
      inputs.filter.setAttribute("aria-valuetext", Math.round(s.filter * 100) + "% near-infrared blocked");

      // Spectrum
      function tr(i, nm) { return solar[i] * transmission(nm, s); }
      uvPath.setAttribute("d", areaPath(tr, LMIN, 380));
      visPath.setAttribute("d", areaPath(tr, 380, 780));
      nirPath.setAttribute("d", areaPath(tr, 780, LMAX));

      // Rays: opacity follows band transmission, spread follows blur
      var visOp = Math.max(0.08, visT / T_CLEAR);
      var nirOp = Math.max(0.06, nirT / T_CLEAR);
      function spreadRays(nodes, op) {
        Array.prototype.forEach.call(nodes, function (n) {
          var k = parseFloat(n.getAttribute("data-k"));
          var y0 = parseFloat(n.getAttribute("data-y"));
          var angle = (k * s.blur * 13 * Math.PI) / 180;
          var len = 160;
          n.setAttribute("x2", (188 + len * Math.cos(angle)).toFixed(1));
          n.setAttribute("y2", (y0 + len * Math.sin(angle)).toFixed(1));
          var fan = k === 0 ? 1 - s.blur * 0.5 : s.blur * 0.85;
          n.style.opacity = (op * fan).toFixed(3);
        });
      }
      spreadRays(rayGroups.vis1, visOp);
      spreadRays(rayGroups.vis2, visOp);
      spreadRays(rayGroups.ir, nirOp);
      var paneFill = "rgba(" + Math.round(212 - 150 * s.dim) + "," + Math.round(237 - 150 * s.dim) + "," + Math.round(160 - 90 * s.dim) + "," + (0.9).toFixed(2) + ")";
      paneRect.setAttribute("fill", paneFill);
      paneRect.setAttribute("stroke-dasharray", s.blur > 0.02 ? "2 3" : "none");

      if (live) {
        live.textContent = "Daylight in " + visPct + "%. Solar heat in " + heatPct + "%. View clarity " + viewPct + "%. Power to hold: 0 watts.";
      }
    }

    function flowPulse() {
      if (reduceMotion) return;
      flow.classList.remove("is-flowing");
      // force reflow so the animation restarts
      void flow.offsetWidth;
      flow.classList.add("is-flowing");
      statePill.classList.add("is-flowing");
      stateText.textContent = "Flowing";
      clearTimeout(flowTimer);
      flowTimer = setTimeout(function () {
        statePill.classList.remove("is-flowing");
        stateText.textContent = "Holding · 0 W";
      }, 1100);
    }

    function syncPresets() {
      presets.forEach(function (p) {
        var v = p.getAttribute("data-preset").split(",").map(Number);
        var match = Math.abs(v[0] - inputs.dim.value) < 1 && Math.abs(v[1] - inputs.blur.value) < 1 && Math.abs(v[2] - inputs.filter.value) < 1;
        p.setAttribute("aria-pressed", String(match));
      });
    }

    var lastFlow = 0;
    Object.keys(inputs).forEach(function (key) {
      var input = inputs[key];
      setPct(input);
      input.addEventListener("input", function () {
        setPct(input);
        readInputs();
        render();
        syncPresets();
        var now = Date.now();
        if (now - lastFlow > 900) { flowPulse(); lastFlow = now; }
      });
    });

    presets.forEach(function (p) {
      p.addEventListener("click", function () {
        var v = p.getAttribute("data-preset").split(",").map(Number);
        inputs.dim.value = v[0];
        inputs.blur.value = v[1];
        inputs.filter.value = v[2];
        Object.keys(inputs).forEach(function (k) { setPct(inputs[k]); });
        readInputs();
        render();
        syncPresets();
        flowPulse();
      });
    });

    readInputs();
    render();
    syncPresets();
  }

  /* ---------- Copy email ---------- */
  document.querySelectorAll(".copy-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var text = btn.getAttribute("data-copy");
      var done = function (label) {
        btn.textContent = label;
        setTimeout(function () { btn.textContent = "Copy email"; }, 2000);
      };
      var selectFallback = function () {
        var link = btn.parentNode.querySelector(".cta__mail");
        if (link && window.getSelection) {
          var range = document.createRange();
          range.selectNodeContents(link);
          var sel = window.getSelection();
          sel.removeAllRanges();
          sel.addRange(range);
        }
        done("Selected — press ⌘C / Ctrl+C");
      };
      try {
        navigator.clipboard.writeText(text).then(function () { done("Copied"); }, selectFallback);
      } catch (e) {
        selectFallback();
      }
    });
  });

  /* ---------- Footer year ---------- */
  var year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());
})();
