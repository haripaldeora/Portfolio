/* Box 1 in the Dana-Farber card: a schematic CDR3β sequence logo.

   GLIPH2 groups T-cell receptors whose CDR3β sequences share a short motif,
   because such receptors often recognize the same antigen. This draws one
   made-up group the way a paper would: a few of its sequences aligned on
   top, and under them a sequence logo built from all eight, where each
   stack's height is the information at that position (in bits, with the
   usual small-sample correction) and each letter's share of the stack is how
   often it appears there. Letters are colored by chemistry.

   The card's side panel carries <figure class="xp-box" data-box="cdr3">
   (made by main.js when an experience entry in data.js has box: "cdr3"). */
(function () {
  "use strict";

  var box = document.querySelector('.xp-box[data-box="cdr3"]');
  if (!box) return;

  var NS = "http://www.w3.org/2000/svg";
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Eight schematic CDR3β sequences, all 14 residues, sharing GQG at 6 to 8.
  var SEQS = [
    "CASSLGQGNYEQYF",
    "CASSPGQGAYEQYF",
    "CASRLGQGNTEAFF",
    "CASSQGQGSYEQYF",
    "CASSLGQGTYEQYF",
    "CASTRGQGNYEQYF",
    "CASSLGQGAYEQFF",
    "CASSEGQGSYEQYF",
  ];
  var SHOWN = 3;            // sequences drawn above the logo
  var MOTIF = [5, 7];       // zero-based columns of the shared motif (GQG)

  // Chemistry colors, as in WebLogo: polar, amide, basic, acidic, hydrophobic.
  function chem(aa) {
    if ("GSTYC".indexOf(aa) >= 0) return "polar";
    if ("NQ".indexOf(aa) >= 0) return "amide";
    if ("KRH".indexOf(aa) >= 0) return "basic";
    if ("DE".indexOf(aa) >= 0) return "acidic";
    return "hydro";
  }

  // Information per column, with the small-sample correction for 20 letters.
  var n = SEQS.length, L = SEQS[0].length;
  var MAX_BITS = Math.log2(20) - 19 / (2 * Math.LN2 * n);
  var columns = [];
  for (var c = 0; c < L; c++) {
    var counts = {};
    SEQS.forEach(function (s) { counts[s[c]] = (counts[s[c]] || 0) + 1; });
    var entropy = 0;
    Object.keys(counts).forEach(function (aa) {
      var p = counts[aa] / n;
      entropy -= p * Math.log2(p);
    });
    var bits = Math.max(0, MAX_BITS - entropy);
    var letters = Object.keys(counts).map(function (aa) { return { aa: aa, count: counts[aa] }; });
    // Most common letter on top, so draw the rarest first (at the bottom).
    letters.sort(function (a, b) { return a.count - b.count || (a.aa < b.aa ? 1 : -1); });
    columns.push({ bits: bits, letters: letters, counts: counts });
  }

  // Layout, in viewBox units (the svg scales to the side panel's width).
  var W = 240, AXIS = 22, colW = (W - AXIS) / L;
  var ROW_H = 10, ROWS_TOP = 4;
  var rowsBottom = ROWS_TOP + SHOWN * ROW_H;
  var LOGO_TOP = rowsBottom + 12, LOGO_H = 56;
  var LOGO_BASE = LOGO_TOP + LOGO_H;
  var H = LOGO_BASE + 20;

  function svgEl(tag, attrs, text) {
    var node = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function colX(i) { return AXIS + i * colW; }

  var svg = svgEl("svg", {
    "class": "seqlogo",
    viewBox: "0 0 " + W + " " + H,
    role: "img",
    "aria-labelledby": "box1-title box1-caption",
  });
  svg.appendChild(svgEl("title", { id: "box1-title" },
    "Sequence logo of eight CDR3 beta sequences sharing the motif GQG at positions 6 to 8"));

  // The shared motif, as a band behind the rows and the logo.
  svg.appendChild(svgEl("rect", {
    "class": "sl-band",
    x: colX(MOTIF[0]) + 0.5, y: 0,
    width: (MOTIF[1] - MOTIF[0] + 1) * colW - 1, height: LOGO_BASE + 2, rx: 3,
  }));

  // y axis: bits.
  var axis = svgEl("g", { "class": "sl-axis", "aria-hidden": "true" });
  axis.appendChild(svgEl("line", { x1: AXIS - 4, x2: AXIS - 4, y1: LOGO_TOP, y2: LOGO_BASE }));
  for (var b = 0; b <= 2; b++) {
    var y = LOGO_BASE - (b / MAX_BITS) * LOGO_H;
    axis.appendChild(svgEl("line", { x1: AXIS - 7, x2: AXIS - 4, y1: y, y2: y }));
    axis.appendChild(svgEl("text", { x: AXIS - 9, y: y + 2.6, "text-anchor": "end" }, String(b)));
  }
  axis.appendChild(svgEl("text", {
    "class": "sl-unit",
    transform: "translate(5 " + (LOGO_TOP + LOGO_H / 2) + ") rotate(-90)",
    "text-anchor": "middle",
  }, "bits"));
  svg.appendChild(axis);

  // The motif bracket under the logo.
  var bracket = svgEl("g", { "class": "sl-bracket", "aria-hidden": "true" });
  var bx0 = colX(MOTIF[0]) + 2, bx1 = colX(MOTIF[1] + 1) - 2, by = LOGO_BASE + 4;
  bracket.appendChild(svgEl("path", { d: "M" + bx0 + " " + by + "v3h" + (bx1 - bx0) + "v-3" }));
  bracket.appendChild(svgEl("text", { x: (bx0 + bx1) / 2, y: by + 12, "text-anchor": "middle" }, "shared motif"));
  svg.appendChild(bracket);

  // One group per position: a hover target, the aligned residues and the stack.
  var stacks = [];
  columns.forEach(function (col, i) {
    var g = svgEl("g", { "class": "sl-col" });
    var share = Object.keys(col.counts).sort(function (a, b) { return col.counts[b] - col.counts[a]; })
      .map(function (aa) { return aa + " in " + col.counts[aa] + " of " + n; }).join(", ");
    g.appendChild(svgEl("title", {}, "Position " + (i + 1) + ": " + share));
    g.appendChild(svgEl("rect", { "class": "sl-hit", x: colX(i), y: 0, width: colW, height: LOGO_BASE + 2 }));
    for (var r = 0; r < SHOWN; r++) {
      var aa = SEQS[r][i];
      g.appendChild(svgEl("text", {
        "class": "sl-res c-" + chem(aa),
        x: colX(i) + colW / 2,
        y: ROWS_TOP + r * ROW_H + 7.6,
        "text-anchor": "middle",
      }, aa));
    }
    var stack = svgEl("g", { "class": "sl-stack" });
    stack.style.setProperty("--i", i);
    g.appendChild(stack);
    stacks.push({ node: stack, col: col, i: i });
    svg.appendChild(g);
  });

  box.appendChild(svg);
  var cap = document.createElement("figcaption");
  cap.id = "box1-caption";
  var strong = document.createElement("strong");
  strong.textContent = "Box 1.";
  cap.appendChild(strong);
  cap.appendChild(document.createTextNode(
    " Schematic. Eight CDR3β sequences from one GLIPH2 group (three shown) share the motif GQG, so these T cells likely recognize the same antigen."));
  box.appendChild(cap);

  // Letters are stretched to fill their slot exactly. Text boxes include
  // space above and below the glyph, so each letter's ink is measured on a
  // canvas first and the stretch is worked out from that.
  var FONT = "800 100px Archivo, Arial, sans-serif";
  var metrics = {};
  function measure(aa) {
    if (metrics[aa]) return metrics[aa];
    var ctx = measure.ctx || (measure.ctx = document.createElement("canvas").getContext("2d"));
    ctx.font = FONT;
    var m = ctx.measureText(aa);
    var box = {
      left: m.actualBoundingBoxLeft || 0,
      right: m.actualBoundingBoxRight || m.width,
      ascent: m.actualBoundingBoxAscent || 72,
      descent: m.actualBoundingBoxDescent || 0,
    };
    metrics[aa] = box;
    return box;
  }

  function drawStacks() {
    metrics = {};
    stacks.forEach(function (s) {
      while (s.node.firstChild) s.node.removeChild(s.node.firstChild);
      var height = (s.col.bits / MAX_BITS) * LOGO_H;
      var x0 = colX(s.i) + 1, w = colW - 2;
      var yTop = LOGO_BASE;
      s.col.letters.forEach(function (l) {
        var h = height * (l.count / n);
        yTop -= h;
        if (h < 0.6) return;
        var m = measure(l.aa);
        var sx = w / (m.left + m.right), sy = Math.max(h - 0.4, 0.2) / (m.ascent + m.descent);
        s.node.appendChild(svgEl("text", {
          "class": "sl-aa c-" + chem(l.aa),
          transform: "translate(" + (x0 + m.left * sx).toFixed(2) + " " + (yTop + m.ascent * sy + 0.2).toFixed(2) +
            ") scale(" + sx.toFixed(4) + " " + sy.toFixed(4) + ")",
        }, l.aa));
      });
    });
  }

  drawStacks();
  // Redraw once the webfont is in, since the measured shapes change with it.
  if (document.fonts && document.fonts.load) {
    document.fonts.load("800 100px Archivo").then(drawStacks, function () {});
  }

  // On first view the stacks rise from the baseline, left to right.
  if (reduceMotion || !("IntersectionObserver" in window)) {
    box.classList.add("is-on");
  } else {
    box.classList.add("is-pre");
    var io = new IntersectionObserver(function (entries) {
      if (!entries.some(function (e) { return e.isIntersecting; })) return;
      io.disconnect();
      requestAnimationFrame(function () {
        box.classList.remove("is-pre");
        box.classList.add("is-on");
      });
    }, { threshold: 0.4 });
    io.observe(box);
  }
})();
