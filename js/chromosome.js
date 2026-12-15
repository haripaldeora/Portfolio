/* The menu at the top, drawn as a chromosome ideogram like the one at the
   top of the UCSC Genome Browser. Each section of the page is a band under
   its name (with G-band stripes, and the centromere between Experience and
   Skills); the top of the page and the footer are the two ends. A red box
   marks the part of the page on screen and slides along as you scroll.
   Pointing at the chromosome names the band; clicking it jumps to that
   point of the page, as clicking an ideogram jumps to a locus. The section
   names stay ordinary links. On phones the chromosome is a thin strip along
   the bottom of the header, with bands as long as the sections. */
(function () {
  "use strict";

  var header = document.getElementById("site-header");
  var nav = header && header.querySelector(".site-nav");
  if (!nav) return;
  var list = nav.querySelector("ul");
  var links = Array.prototype.slice.call(nav.querySelectorAll('a[href^="#"]'));
  var sections = links.map(function (a) { return document.getElementById(a.getAttribute("href").slice(1)); });
  if (!list || !links.length || sections.some(function (s) { return !s; })) return;
  var hero = document.getElementById("top");
  var NS = "http://www.w3.org/2000/svg";
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Band names, as on a real ideogram: the short arm (p) above the
  // centromere, the long arm (q) below it.
  var CENTROMERE_AFTER = Math.min(links.length - 1, Math.max(0, links.findIndex(function (a) { return a.getAttribute("href") === "#experience"; })));
  function bandName(i) {
    if (i < 0) return "p" + (CENTROMERE_AFTER + 2);
    if (i <= CENTROMERE_AFTER) return "p" + (CENTROMERE_AFTER - i + 1);
    return "q" + (i - CENTROMERE_AFTER);
  }
  // G-band stains in each section band, darkest last; a fixed pattern so it
  // looks like a real chromosome rather than stripes.
  var STAINS = ["gneg", "gpos50", "gneg", "gpos75", "gneg", "gpos25", "gneg", "gpos100", "gneg", "gpos50", "gneg", "gpos25"];

  function s(tag, attrs, parent) {
    var node = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (attrs[k] !== undefined && attrs[k] !== null) node.setAttribute(k, attrs[k]);
    });
    if (parent) parent.appendChild(node);
    return node;
  }
  function f(v) {
    return Math.round(v * 10) / 10;
  }

  // The page reserves the chromosome's room in the header (so nothing moves
  // when it's drawn); make one if it doesn't.
  var box = nav.querySelector(".ideogram");
  if (!box) {
    box = document.createElement("div");
    box.className = "ideogram";
    box.setAttribute("aria-hidden", "true");
    nav.appendChild(box);
  }
  var svg = s("svg", { class: "ideogram-svg", focusable: "false" }, box);
  var tip = document.createElement("span");
  tip.className = "ideogram-tip";
  tip.hidden = true;
  box.appendChild(tip);

  var strip = document.createElement("div");
  strip.className = "ideogram-strip";
  strip.setAttribute("aria-hidden", "true");
  var stripSvg = s("svg", { class: "ideogram-svg", focusable: "false", preserveAspectRatio: "none" }, strip);
  header.appendChild(strip);

  // Where each section starts and ends on the page, and on the chromosome.
  var knots = []; // [{ y, x }] ascending
  var view = null, viewStrip = null, mode = "", W = 0, H = 12, Wstrip = 0;
  var tops = [];

  function pageTops() {
    var sy = window.scrollY;
    tops = sections.map(function (sec) { return sec.getBoundingClientRect().top + sy; });
  }

  function draw() {
    var wide = list.scrollWidth <= list.clientWidth + 1 && window.innerWidth > 760;
    mode = wide ? "wide" : "strip";
    box.hidden = !wide;
    strip.hidden = wide;
    pageTops();
    var docEnd = document.documentElement.scrollHeight;
    if (wide) drawWide(docEnd);
    else drawStrip(docEnd);
    place();
  }

  function stainBands(g, x0, x1, y, h, seed, clip) {
    var w = x1 - x0;
    var n = Math.max(2, Math.min(5, Math.round(w / 22)));
    var cuts = [x0];
    for (var k = 1; k < n; k++) {
      // uneven widths, the same every time for the same band
      var t = (k + 0.18 * Math.sin((seed + 1) * 12.9898 + k * 78.233)) / n;
      cuts.push(x0 + w * t);
    }
    cuts.push(x1);
    for (var j = 0; j < n; j++) {
      s("rect", { x: f(cuts[j]), y: f(y), width: f(cuts[j + 1] - cuts[j] + 0.4), height: f(h), class: "band " + STAINS[(seed * 3 + j) % STAINS.length], "clip-path": clip }, g);
    }
  }

  function drawWide(docEnd) {
    svg.textContent = "";
    var navBox = nav.getBoundingClientRect();
    var rects = links.map(function (a) {
      var r = a.getBoundingClientRect();
      return { l: r.left - navBox.left, r: r.right - navBox.left };
    });
    // Not laid out yet (fonts still loading, or hidden): try again later.
    if (!navBox.width || rects.some(function (rc, i) { return rc.r <= rc.l || (i && rc.l < rects[i - 1].r); })) {
      knots = [];
      return;
    }
    var gap = rects.length > 1 ? rects[1].l - rects[0].r : 24;
    var starts = rects.map(function (r, i) { return i === 0 ? r.l - gap / 2 : (rects[i - 1].r + r.l) / 2; });
    var ends = rects.map(function (r, i) { return i === rects.length - 1 ? r.r + gap / 2 : (r.r + rects[i + 1].l) / 2; });
    var pTip = 22, qTip = 12;
    var x0 = starts[0] - pTip, x1 = ends[ends.length - 1] + qTip;
    if (x0 < 0) {
      // shift everything right so the short arm's tip fits
      var shift = -x0;
      x0 = 0;
      x1 += shift;
      starts = starts.map(function (v) { return v + shift; });
      ends = ends.map(function (v) { return v + shift; });
      box.style.marginLeft = f(-shift) + "px";
    } else {
      box.style.marginLeft = "";
    }
    W = Math.ceil(x1 + 2);
    svg.setAttribute("viewBox", "0 0 " + W + " " + (H + 8));
    svg.setAttribute("width", W);
    svg.setAttribute("height", H + 8);
    var y = 4, cen = ends[CENTROMERE_AFTER];
    var r = H / 2;
    var defs = s("defs", {}, svg);
    var cp = s("clipPath", { id: "ideo-clip" }, defs);
    // The two arms, pinched at the centromere.
    s("rect", { x: f(x0), y: y, width: f(cen - 3 - x0), height: H, rx: r }, cp);
    s("rect", { x: f(cen + 3), y: y, width: f(x1 - cen - 3), height: H, rx: r }, cp);
    var g = s("g", {}, svg);
    stainBands(g, x0, starts[0], y, H, 0, "url(#ideo-clip)");
    rects.forEach(function (rc, i) { stainBands(g, starts[i], ends[i], y, H, i + 1, "url(#ideo-clip)"); });
    stainBands(g, ends[ends.length - 1], x1, y, H, rects.length + 1, "url(#ideo-clip)");
    // the centromere: two small triangles meeting at the waist
    s("path", { d: "M" + f(cen - 5) + " " + y + "L" + f(cen) + " " + f(y + H / 2) + "L" + f(cen - 5) + " " + f(y + H) + "Z", class: "cen" }, svg);
    s("path", { d: "M" + f(cen + 5) + " " + y + "L" + f(cen) + " " + f(y + H / 2) + "L" + f(cen + 5) + " " + f(y + H) + "Z", class: "cen" }, svg);
    s("rect", { x: f(x0), y: y, width: f(cen - 3 - x0), height: H, rx: r, class: "outline" }, svg);
    s("rect", { x: f(cen + 3), y: y, width: f(x1 - cen - 3), height: H, rx: r, class: "outline" }, svg);
    view = s("rect", { y: f(y - 3), height: H + 6, rx: 2.5, class: "view" }, svg);

    // page position -> x on the chromosome, section by section
    knots = [{ y: 0, x: x0 }];
    tops.forEach(function (t, i) { knots.push({ y: t, x: starts[i] }); });
    knots.push({ y: docEnd, x: x1 });
    // the hero runs from the top of the page to the first section
    if (hero) knots[0].y = 0;
    for (var k = 1; k < knots.length; k++) knots[k].y = Math.max(knots[k].y, knots[k - 1].y + 1);
  }

  function drawStrip(docEnd) {
    stripSvg.textContent = "";
    Wstrip = 1000;
    var h = 4;
    stripSvg.setAttribute("viewBox", "0 0 " + Wstrip + " " + h);
    var g = s("g", {}, stripSvg);
    var scale = function (yy) { return (yy / docEnd) * Wstrip; };
    var edges = [0].concat(tops, [docEnd]);
    for (var i = 0; i + 1 < edges.length; i++) {
      s("rect", { x: f(scale(edges[i])), y: 0, width: f(scale(edges[i + 1]) - scale(edges[i]) + 0.5), height: h, class: "band " + (i % 2 ? "gpos50" : "gneg") }, g);
    }
    viewStrip = s("rect", { y: 0, height: h, class: "view" }, stripSvg);
    knots = edges.map(function (yy) { return { y: yy, x: scale(yy) }; });
  }

  function xAt(y) {
    if (!knots.length) return 0;
    if (y <= knots[0].y) return knots[0].x;
    for (var i = 1; i < knots.length; i++) {
      if (y <= knots[i].y) {
        var a = knots[i - 1], b = knots[i];
        return a.x + ((y - a.y) / (b.y - a.y)) * (b.x - a.x);
      }
    }
    return knots[knots.length - 1].x;
  }
  function yAt(x) {
    if (x <= knots[0].x) return knots[0].y;
    for (var i = 1; i < knots.length; i++) {
      if (x <= knots[i].x) {
        var a = knots[i - 1], b = knots[i];
        return a.y + ((x - a.x) / Math.max(1e-6, b.x - a.x)) * (b.y - a.y);
      }
    }
    return knots[knots.length - 1].y;
  }

  // The red box: the stretch of page between the header and the bottom of
  // the window.
  function place() {
    if (!knots.length) return;
    var top = window.scrollY + header.offsetHeight;
    var bottom = window.scrollY + window.innerHeight;
    var a = xAt(top), b = xAt(bottom);
    var rect = mode === "wide" ? view : viewStrip;
    if (!rect) return;
    var min = mode === "wide" ? 7 : 8;
    var w = Math.max(min, b - a);
    var x = Math.max(knots[0].x, Math.min(knots[knots.length - 1].x - w, a));
    rect.setAttribute("x", f(x));
    rect.setAttribute("width", f(w));
  }

  var ticking = false;
  window.addEventListener("scroll", function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      place();
    });
  }, { passive: true });

  // Pointing names the band; clicking jumps there.
  function bandAt(x) {
    var y = yAt(x);
    var i = -1;
    tops.forEach(function (t, k) { if (y >= t - 1) i = k; });
    return i;
  }
  svg.addEventListener("pointermove", function (e) {
    if (mode !== "wide") return;
    var r = svg.getBoundingClientRect();
    var x = e.clientX - r.left;
    var i = bandAt(x);
    tip.textContent = (i < 0 ? "Top" : links[i].textContent) + ", band " + bandName(i);
    tip.hidden = false;
    tip.style.left = f(x) + "px";
  });
  svg.addEventListener("pointerleave", function () {
    tip.hidden = true;
  });
  svg.addEventListener("click", function (e) {
    var r = svg.getBoundingClientRect();
    var y = yAt(e.clientX - r.left) - header.offsetHeight - 8;
    window.scrollTo({ top: Math.max(0, y), behavior: reduceMotion ? "auto" : "smooth" });
  });

  // Redraw when anything changes the layout: the window, the fonts, or a
  // figure that draws itself later and changes the page's length.
  var pending = 0;
  function later() {
    cancelAnimationFrame(pending);
    pending = requestAnimationFrame(draw);
  }
  window.addEventListener("resize", later);
  if (window.ResizeObserver) {
    var lastH = 0;
    new ResizeObserver(function () {
      var h = document.documentElement.scrollHeight;
      if (Math.abs(h - lastH) < 2) return;
      lastH = h;
      later();
    }).observe(document.body);
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(later);
  draw();
})();
