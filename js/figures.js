/* Small schematic figures for the project cards (Figure 3a–d).
   Each one shows the kind of result a project produces. They are drawn from
   seeded random numbers, so they look the same on every visit, and they are
   illustrations, not real results. Colours come from the card's --pc. */
(function () {
  "use strict";

  var NS = "http://www.w3.org/2000/svg";

  function rng(seed) {
    return function () {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function gauss(rand) {
    var u = 0, v = 0;
    while (!u) u = rand();
    while (!v) v = rand();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  function f(v) {
    return Math.round(v * 10) / 10;
  }

  function s(tag, attrs, parent) {
    var node = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) {
      node.setAttribute(k, attrs[k]);
    });
    if (parent) parent.appendChild(node);
    return node;
  }

  function text(parent, x, y, str, cls, anchor, rotate) {
    var t = s("text", { x: f(x), y: f(y), class: cls || "fig-text", "text-anchor": anchor || "start" }, parent);
    if (rotate) t.setAttribute("transform", "rotate(" + rotate + " " + f(x) + " " + f(y) + ")");
    t.textContent = str;
    return t;
  }

  function line(parent, x1, y1, x2, y2, cls) {
    return s("line", { x1: f(x1), y1: f(y1), x2: f(x2), y2: f(y2), class: cls }, parent);
  }

  // Left and bottom axes with a few ticks. `xt` and `yt` are [value, label] pairs.
  function axes(g, box, X, Y, xt, yt, xLabel, yLabel) {
    line(g, box.l, box.b, box.r, box.b, "fig-axis");
    line(g, box.l, box.t, box.l, box.b, "fig-axis");
    xt.forEach(function (t) {
      line(g, X(t[0]), box.b, X(t[0]), box.b + 4, "fig-axis");
      text(g, X(t[0]), box.b + 15, t[1], "fig-tick", "middle");
    });
    yt.forEach(function (t) {
      line(g, box.l - 4, Y(t[0]), box.l, Y(t[0]), "fig-axis");
      text(g, box.l - 7, Y(t[0]) + 3.5, t[1], "fig-tick", "end");
    });
    if (xLabel) text(g, (box.l + box.r) / 2, box.b + 30, xLabel, "fig-label", "middle");
    if (yLabel) text(g, 11, (box.t + box.b) / 2, yLabel, "fig-label", "middle", -90);
  }

  // Figure: genes by fold change and significance.
  function volcano(svg) {
    var rand = rng(11);
    var box = { l: 42, r: 390, t: 10, b: 176 };
    var xMin = -5, xMax = 5;
    var genes = [];
    for (var i = 0; i < 1100; i++) {
      var lfc = gauss(rand) * 0.85;
      if (rand() < 0.14) lfc *= 2.2;
      lfc = Math.max(xMin + 0.3, Math.min(xMax - 0.3, lfc));
      var signal = Math.max(0, Math.abs(lfc) - 0.45);
      var y = -Math.log(Math.max(1e-9, rand())) * 0.3 + signal * (1.2 + rand() * 1.9);
      genes.push([lfc, y]);
    }
    var yMax = Math.ceil(Math.max.apply(null, genes.map(function (g) { return g[1]; })) / 5) * 5;
    function X(v) { return box.l + ((v - xMin) / (xMax - xMin)) * (box.r - box.l); }
    function Y(v) { return box.b - (v / yMax) * (box.b - box.t); }

    var g = s("g", {}, svg);
    line(g, X(-1), box.t, X(-1), box.b, "fig-thresh");
    line(g, X(1), box.t, X(1), box.b, "fig-thresh");
    line(g, box.l, Y(1.3), box.r, Y(1.3), "fig-thresh");

    var dots = genes.map(function (gene) {
      var sig = Math.abs(gene[0]) > 1 && gene[1] > 1.3;
      return { x: X(gene[0]), y: Y(gene[1]), cls: sig ? (gene[0] > 0 ? "pt up" : "pt down") : "pt ns" };
    });
    dots.sort(function (a, b) { return (a.cls === "pt ns" ? 0 : 1) - (b.cls === "pt ns" ? 0 : 1); });
    var pts = s("g", {}, svg);
    dots.forEach(function (d) {
      s("circle", { cx: f(d.x), cy: f(d.y), r: 2.1, class: d.cls }, pts);
    });

    var yt = [];
    for (var t = 0; t <= yMax; t += 5) yt.push([t, String(t)]);
    axes(s("g", {}, svg), box, X, Y,
      [[-4, "−4"], [-2, "−2"], [0, "0"], [2, "2"], [4, "4"]],
      yt, "log₂ fold change", "−log₁₀ p");
    // The lower corners of a volcano plot are empty, so the key goes there.
    text(svg, X(-4.8), Y(1.3) - 7, "Down", "fig-key down", "start");
    text(svg, X(4.8), Y(1.3) - 7, "Up", "fig-key up", "end");
  }

  // Figure: AlphaFold confidence along the sequence, on the usual pLDDT bands.
  function plddt(svg) {
    var rand = rng(7);
    var box = { l: 42, r: 390, t: 10, b: 176 };
    var n = 320;
    var lo = 20;
    function X(i) { return box.l + (i / (n - 1)) * (box.r - box.l); }
    function Y(v) { return box.b - ((v - lo) / (100 - lo)) * (box.b - box.t); }

    var bands = s("g", {}, svg);
    [[90, 100, "band-vh"], [70, 90, "band-c"], [50, 70, "band-l"], [lo, 50, "band-vl"]].forEach(function (b) {
      s("rect", { x: box.l, y: f(Y(b[1])), width: box.r - box.l, height: f(Y(b[0]) - Y(b[1])), class: "band " + b[2] }, bands);
    });

    function base(i) {
      if (i < 20) return 38 + i * 2.6;
      if (i < 138) return 92;
      if (i < 174) return 92 - 36 * Math.sin((Math.PI * (i - 138)) / 36);
      if (i < 290) return 89;
      return 89 - (i - 290) * 1.6;
    }
    var raw = [], e = 0;
    for (var i = 0; i < n; i++) {
      e = 0.78 * e + gauss(rand) * 2.3;
      raw.push(base(i) + e);
    }
    var d = "";
    for (var j = 0; j < n; j++) {
      var sum = 0, c = 0;
      for (var w = -2; w <= 2; w++) {
        if (raw[j + w] !== undefined) { sum += raw[j + w]; c++; }
      }
      var v = Math.max(22, Math.min(98.6, sum / c));
      d += (j ? " L" : "M") + f(X(j)) + " " + f(Y(v));
    }
    s("path", { d: d, class: "fig-curve" }, svg);

    axes(s("g", {}, svg), box, X, Y,
      [[0, "1"], [99, "100"], [199, "200"], [299, "300"]],
      [[30, "30"], [50, "50"], [70, "70"], [90, "90"]],
      "Residue", "pLDDT");
  }

  // Figure: ROC curves for the four models (no scores, it's a schematic).
  function roc(svg) {
    var box = { l: 42, r: 208, t: 10, b: 176 };
    function X(v) { return box.l + v * (box.r - box.l); }
    function Y(v) { return box.b - v * (box.b - box.t); }

    line(svg, X(0), Y(0), X(1), Y(1), "fig-thresh");
    var models = [
      ["Ensemble", "m1", 7.2],
      ["Random forest", "m2", 5.6],
      ["Logistic regression", "m3", 3.8],
      ["Decision tree", "m4", 0],
    ];
    models.slice().reverse().forEach(function (m) {
      var d;
      if (m[2]) {
        d = "";
        for (var i = 0; i <= 60; i++) {
          var fpr = Math.pow(i / 60, 1.6);
          var tpr = 1 - Math.pow(1 - fpr, m[2]);
          d += (i ? " L" : "M") + f(X(fpr)) + " " + f(Y(tpr));
        }
      } else {
        d = "M" + X(0) + " " + Y(0) + " L" + f(X(0.17)) + " " + f(Y(0.7)) + " L" + X(1) + " " + Y(1);
      }
      s("path", { d: d, class: "fig-roc " + m[1] }, svg);
    });

    axes(s("g", {}, svg), box, X, Y,
      [[0, "0"], [0.5, "0.5"], [1, "1"]],
      [[0, "0"], [0.5, "0.5"], [1, "1"]],
      "False positive rate", "True positive rate");

    var key = s("g", {}, svg);
    models.forEach(function (m, i) {
      var y = 40 + i * 26;
      line(key, 238, y, 262, y, "fig-roc " + m[1]);
      text(key, 270, y + 4, m[0], "fig-legend");
    });
  }

  // Figure: read coverage over a gene, its exons, and variant allele frequencies.
  function variants(svg) {
    var rand = rng(23);
    var l = 26, r = 392;
    var exons = [[44, 74], [108, 130], [168, 216], [252, 274], [314, 364]];
    function onTarget(x) {
      var best = 0;
      exons.forEach(function (e) {
        var dist = x < e[0] ? e[0] - x : x > e[1] ? x - e[1] : 0;
        best = Math.max(best, Math.exp(-(dist * dist) / 90));
      });
      return best;
    }

    // Coverage track
    var top = 20, bottom = 78;
    text(svg, l, 12, "Coverage", "fig-label");
    var d = "M" + l + " " + bottom;
    var e = 0;
    for (var x = l; x <= r; x += 2) {
      e = 0.7 * e + gauss(rand) * 0.05;
      var depth = Math.max(0.04, Math.min(1, 0.08 + 0.84 * onTarget(x) + e));
      d += " L" + x + " " + f(bottom - depth * (bottom - top));
    }
    d += " L" + r + " " + bottom + " Z";
    s("path", { d: d, class: "fig-area" }, svg);
    line(svg, l, bottom, r, bottom, "fig-axis");

    // Gene model
    var gy = 104;
    line(svg, l + 8, gy, r - 8, gy, "fig-intron");
    for (var cx = 90; cx < r - 20; cx += 38) {
      s("path", { d: "M" + (cx - 3) + " " + (gy - 3.5) + " L" + (cx + 1) + " " + gy + " L" + (cx - 3) + " " + (gy + 3.5), class: "fig-intron" }, svg);
    }
    exons.forEach(function (ex) {
      s("rect", { x: ex[0], y: gy - 8, width: ex[1] - ex[0], height: 16, rx: 2, class: "fig-exon" }, svg);
    });

    // Variant allele frequency, 0–25%, with the 5% line
    var vb = 204, vt = 136, max = 25;
    function V(p) { return vb - (p / max) * (vb - vt); }
    text(svg, l, 128, "Variant allele frequency", "fig-label");
    line(svg, l, vb, r, vb, "fig-axis");
    line(svg, l, V(5), r, V(5), "fig-thresh");
    text(svg, r, V(5) - 5, "5%", "fig-tick", "end");
    [[56, 23], [118, 4], [178, 9], [196, 15], [206, 6.5], [262, 3.2], [330, 19], [348, 11]].forEach(function (v) {
      var called = v[1] >= 5;
      line(svg, v[0], vb, v[0], V(v[1]), "fig-stem");
      s("circle", { cx: v[0], cy: f(V(v[1])), r: 4, class: called ? "fig-var" : "fig-var missed" }, svg);
    });
  }

  var FIGURES = {
    volcano: {
      draw: volcano,
      label: "Schematic volcano plot: genes by fold change and significance, with genes that change significantly colored",
      caption: "Schematic volcano plot: each dot is a gene, colored when its change is significant.",
    },
    plddt: {
      draw: plddt,
      label: "Schematic AlphaFold confidence (pLDDT) along a protein sequence, over the usual confidence bands",
      caption: "Schematic AlphaFold confidence (pLDDT) along a protein, over the usual confidence bands.",
    },
    roc: {
      draw: roc,
      label: "Schematic ROC curves for an ensemble, a random forest, logistic regression and a decision tree",
      caption: "Schematic ROC curves for the four models compared.",
    },
    variants: {
      draw: variants,
      label: "Schematic read coverage over a gene's exons, and variant allele frequencies with a 5% line",
      caption: "Schematic read coverage over a gene's exons, and variants above and below the 5% allele-frequency line.",
    },
  };

  // Draws a figure into a new <svg> and returns it with its caption, or null.
  window.projectFigure = function (type) {
    var spec = FIGURES[type];
    if (!spec) return null;
    var svg = s("svg", { viewBox: "0 0 400 220", class: "pj-svg fig-" + type, role: "img", "aria-label": spec.label, focusable: "false" });
    spec.draw(svg);
    return { svg: svg, caption: spec.caption };
  };
})();
