/*
  Draws the sequence logo at the top of the page.

  Column height = information content (log2(20) minus Shannon entropy, in bits).
  Letter height = residue frequency x column height. Letters are coloured by
  side-chain chemistry, the way WebLogo's "chemistry" scheme does it.
*/
(function () {
  "use strict";

  var NS = "http://www.w3.org/2000/svg";
  var MAX_BITS = Math.log2(20);
  var COL_W = 100;
  var PLOT_H = 300;
  var INSET = 6;
  var STACK_GAP = 2.5;

  var CHEMISTRY = {
    K: "basic", R: "basic", H: "basic",
    D: "acidic", E: "acidic",
    S: "polar", T: "polar", Y: "polar", C: "polar", N: "polar", Q: "polar", G: "polar",
    A: "hydrophobic", V: "hydrophobic", L: "hydrophobic", I: "hydrophobic",
    P: "hydrophobic", W: "hydrophobic", F: "hydrophobic", M: "hydrophobic",
  };

  var NAMES = {
    A: "alanine", C: "cysteine", D: "aspartate", E: "glutamate", F: "phenylalanine",
    G: "glycine", H: "histidine", I: "isoleucine", K: "lysine", L: "leucine",
    M: "methionine", N: "asparagine", P: "proline", Q: "glutamine", R: "arginine",
    S: "serine", T: "threonine", V: "valine", W: "tryptophan", Y: "tyrosine",
  };

  function columnInfo(freqs) {
    var residues = Object.keys(freqs)
      .map(function (aa) { return [aa.toUpperCase(), Number(freqs[aa])]; })
      .filter(function (r) { return r[1] > 0 && window.LOGO_GLYPHS[r[0]]; });
    var total = residues.reduce(function (s, r) { return s + r[1]; }, 0) || 1;
    residues = residues.map(function (r) { return [r[0], r[1] / total]; });
    var entropy = -residues.reduce(function (s, r) { return s + r[1] * Math.log2(r[1]); }, 0);
    residues.sort(function (a, b) { return b[1] - a[1]; });
    return { residues: residues, bits: Math.max(0, MAX_BITS - entropy) };
  }

  function svgEl(tag, attrs) {
    var node = document.createElementNS(NS, tag);
    Object.keys(attrs).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    return node;
  }

  function describe(info, index) {
    var parts = info.residues.map(function (r) {
      return NAMES[r[0]] + " (" + r[0] + ") " + Math.round(r[1] * 100) + "%";
    });
    return "Position " + (index + 1) + ": " + parts.join(", ") + ". " + info.bits.toFixed(1) + " bits.";
  }

  window.renderLogo = function (figure, columns) {
    if (!figure || !columns || !columns.length || !window.LOGO_GLYPHS) return;

    var svg = figure.querySelector(".logo-svg");
    var axis = figure.querySelector(".logo-axis");
    var positions = figure.querySelector(".logo-positions");
    var caption = figure.querySelector(".logo-caption");
    var readout = figure.querySelector(".logo-readout");
    var infos = columns.map(columnInfo);
    var consensus = infos.map(function (info) { return info.residues[0][0]; }).join("");

    svg.setAttribute("viewBox", "0 0 " + columns.length * COL_W + " " + PLOT_H);
    svg.setAttribute("role", "img");
    var title = svgEl("title", { id: "logo-title" });
    title.textContent = "Sequence logo whose consensus spells " + consensus;
    svg.appendChild(title);
    svg.setAttribute("aria-labelledby", "logo-title");

    infos.forEach(function (info, i) {
      var g = svgEl("g", { "class": "logo-col", "data-i": i });
      g.style.setProperty("--i", i);
      g.appendChild(svgEl("rect", { "class": "logo-hit", x: i * COL_W, y: 0, width: COL_W, height: PLOT_H }));

      var baseline = PLOT_H;
      info.residues.slice().reverse().forEach(function (r) {
        var aa = r[0];
        var h = (r[1] * info.bits / MAX_BITS) * PLOT_H;
        if (h < 0.75) return;
        var glyph = window.LOGO_GLYPHS[aa];
        var fullW = COL_W - INSET * 2;
        var w = fullW;
        // A full-width "I" turns into a block, so it keeps a bar-like width.
        if (aa === "I") w = Math.min(fullW, Math.max(fullW * 0.3, glyph.aspect * h * 1.35));
        var pad = h > 14 ? STACK_GAP : 0;
        var x = i * COL_W + (COL_W - w) / 2;
        var y = baseline - h + pad / 2;
        g.appendChild(svgEl("path", {
          d: glyph.d,
          "class": "res res-" + (CHEMISTRY[aa] || "hydrophobic"),
          transform: "translate(" + x.toFixed(2) + " " + y.toFixed(2) + ") scale(" +
            (w / 1000).toFixed(5) + " " + ((h - pad) / 1000).toFixed(5) + ")",
        }));
        baseline -= h;
      });
      svg.appendChild(g);
    });

    // Y axis (bits) and position numbers live in HTML so they stay legible on phones.
    for (var b = 0; b <= Math.floor(MAX_BITS); b++) {
      var tick = document.createElement("span");
      tick.className = "logo-tick";
      tick.style.bottom = (b / MAX_BITS) * 100 + "%";
      tick.textContent = b;
      axis.appendChild(tick);
    }
    var unit = document.createElement("span");
    unit.className = "logo-unit";
    unit.textContent = "bits";
    axis.appendChild(unit);

    positions.style.gridTemplateColumns = "repeat(" + columns.length + ", 1fr)";
    infos.forEach(function (_, i) {
      var li = document.createElement("li");
      li.textContent = i + 1;
      positions.appendChild(li);
    });

    // Point at (or tap) a column to read its residues.
    var active = null;
    var lastPointer = "mouse";
    var cols = svg.querySelectorAll(".logo-col");

    function setActive(i) {
      if (i === active) return;
      active = i;
      figure.classList.toggle("is-inspecting", i !== null);
      cols.forEach(function (c) { c.classList.toggle("is-active", Number(c.getAttribute("data-i")) === i); });
      if (i === null) {
        readout.hidden = true;
        caption.hidden = false;
      } else {
        readout.textContent = describe(infos[i], i);
        readout.hidden = false;
        caption.hidden = true;
      }
    }

    function colIndex(target) {
      var col = target.closest ? target.closest(".logo-col") : null;
      return col ? Number(col.getAttribute("data-i")) : null;
    }

    svg.addEventListener("pointerdown", function (e) { lastPointer = e.pointerType; });
    svg.addEventListener("pointermove", function (e) {
      if (e.pointerType === "mouse") setActive(colIndex(e.target));
    });
    svg.addEventListener("pointerleave", function (e) {
      if (e.pointerType === "mouse") setActive(null);
    });
    svg.addEventListener("click", function (e) {
      if (lastPointer === "mouse") return;
      var i = colIndex(e.target);
      setActive(i === active ? null : i);
    });
    document.addEventListener("click", function (e) {
      if (lastPointer !== "mouse" && !svg.contains(e.target)) setActive(null);
    });
  };
})();
