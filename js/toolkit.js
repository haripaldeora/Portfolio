/*
  Figure 1: the toolkit as a small multiplexed-imaging viewer.

  The tissue is a Voronoi tessellation of evenly spread points, computed here
  with no library and a fixed random seed (the same picture on every visit).
  Each tool in data.js `toolkit` becomes one cell near its group's position;
  the cells left over are unlabeled tissue.

  Three views, like an imaging viewer: Stained (a stained slide),
  Fluorescence (glowing channels on black) and Segmentation (whole-cell and
  nuclear outlines, the way Mesmer output is usually shown). The view
  follows the site's light/dark theme until a visitor picks one.

  On first view the image is "acquired" by a laser line scanning down the
  tissue, as in imaging mass cytometry. Pointing at or tapping a group lifts
  it, fades the rest, draws its nearest-neighbor graph (the kind PhenoGraph
  builds before clustering) and lists its tools in the caption.

  "Take the tour" works like a Minerva story (Harvard's tissue-imaging
  storytelling tool): it zooms the image to each group in turn, names every
  tool in it, and says where I use them; the scale bar follows the zoom.
*/
(function () {
  "use strict";

  var data = window.PORTFOLIO;
  var groups = data && data.toolkit;
  var figure = document.getElementById("toolkit");
  if (!figure) return;
  if (!groups || !groups.length) {
    figure.hidden = true;
    return;
  }

  var svg = document.getElementById("tissue-svg");
  var labelLayer = document.getElementById("tissue-labels");
  var legend = document.getElementById("toolkit-legend");
  var caption = document.getElementById("toolkit-caption");
  var modeButtons = figure.querySelectorAll(".mode-switch button");
  var NS = "http://www.w3.org/2000/svg";
  var W = 600;
  var H = 440;
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function svgEl(tag, attrs) {
    var node = document.createElementNS(NS, tag);
    Object.keys(attrs).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    return node;
  }

  function fmt(p) { return p[0].toFixed(1) + " " + p[1].toFixed(1); }

  // Seeded random numbers (mulberry32).
  function seeded(seed) {
    return function () {
      seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  var rand = seeded(20261214);

  // ---------------------------------------------------------------- geometry

  // Keep the part of a polygon where a*x + b*y <= c.
  function clip(poly, a, b, c) {
    var out = [];
    for (var k = 0; k < poly.length; k++) {
      var p = poly[k];
      var q = poly[(k + 1) % poly.length];
      var pIn = a * p[0] + b * p[1] <= c;
      var qIn = a * q[0] + b * q[1] <= c;
      if (pIn) out.push(p);
      if (pIn !== qIn) {
        var t = (c - a * p[0] - b * p[1]) / (a * (q[0] - p[0]) + b * (q[1] - p[1]));
        out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
      }
    }
    return out;
  }

  // The Voronoi cell of site i: the frame, cut by the halfway line to every other site.
  function voronoiCell(sites, i) {
    var poly = [[0, 0], [W, 0], [W, H], [0, H]];
    var si = sites[i];
    for (var j = 0; j < sites.length && poly.length > 2; j++) {
      if (j === i) continue;
      var sj = sites[j];
      poly = clip(poly, sj[0] - si[0], sj[1] - si[1],
        (sj[0] * sj[0] + sj[1] * sj[1] - si[0] * si[0] - si[1] * si[1]) / 2);
    }
    return poly;
  }

  function centroid(poly) {
    var area = 0, cx = 0, cy = 0;
    for (var k = 0; k < poly.length; k++) {
      var p = poly[k];
      var q = poly[(k + 1) % poly.length];
      var cross = p[0] * q[1] - q[0] * p[1];
      area += cross;
      cx += (p[0] + q[0]) * cross;
      cy += (p[1] + q[1]) * cross;
    }
    area /= 2;
    if (Math.abs(area) < 1e-9) return poly[0] || [0, 0];
    return [cx / (6 * area), cy / (6 * area)];
  }

  // Shrink a cell toward its centre (the gaps are the membranes), wobble the
  // corners a little and round them off, so the cells look organic.
  function cellPath(poly, centre, k, radius) {
    var pts = poly.map(function (p) {
      return [
        centre[0] + (p[0] - centre[0]) * k + (rand() - 0.5) * 2.2,
        centre[1] + (p[1] - centre[1]) * k + (rand() - 0.5) * 2.2,
      ];
    });
    var n = pts.length;
    var d = "";
    for (var i = 0; i < n; i++) {
      var prev = pts[(i - 1 + n) % n];
      var cur = pts[i];
      var next = pts[(i + 1) % n];
      var v1 = [prev[0] - cur[0], prev[1] - cur[1]];
      var v2 = [next[0] - cur[0], next[1] - cur[1]];
      var l1 = Math.hypot(v1[0], v1[1]) || 1;
      var l2 = Math.hypot(v2[0], v2[1]) || 1;
      var r = Math.min(radius, l1 * 0.45, l2 * 0.45);
      var a = [cur[0] + (v1[0] / l1) * r, cur[1] + (v1[1] / l1) * r];
      var b = [cur[0] + (v2[0] / l2) * r, cur[1] + (v2[1] / l2) * r];
      d += (i ? "L" : "M") + fmt(a) + "Q" + fmt(cur) + " " + fmt(b);
    }
    return d + "Z";
  }

  // 1. Spread points evenly: random start, then a few rounds of Lloyd relaxation.
  var toolCount = groups.reduce(function (n, g) { return n + (g.tools || []).length; }, 0);
  var siteCount = Math.max(toolCount + 90, Math.round(toolCount * 3));
  var sites = [];
  for (var n = 0; n < siteCount; n++) sites.push([rand() * W, rand() * H]);
  var cells = [];
  for (var round = 0; round < 4; round++) {
    cells = sites.map(function (_, i) { return voronoiCell(sites, i); });
    if (round < 3) sites = cells.map(centroid);
  }

  // 2. Each group takes the free cells nearest its position (biggest groups
  //    first); a little jitter keeps the clusters from looking like circles.
  var owner = sites.map(function () { return null; });
  groups
    .map(function (g, gi) { return gi; })
    .sort(function (a, b) { return (groups[b].tools || []).length - (groups[a].tools || []).length; })
    .forEach(function (gi) {
      var at = groups[gi].at || [0.5, 0.5];
      var free = [];
      sites.forEach(function (s, i) {
        if (!owner[i]) free.push([Math.hypot(s[0] - at[0] * W, s[1] - at[1] * H) + rand() * 22, i]);
      });
      free.sort(function (a, b) { return a[0] - b[0]; });
      (groups[gi].tools || []).forEach(function (tool, t) {
        if (free[t]) owner[free[t][1]] = { g: gi, t: t };
      });
    });

  // ------------------------------------------------------------- definitions

  var defs = svgEl("defs", {});
  function shade(id, colour) {
    var grad = svgEl("radialGradient", { id: id, cx: "0.4", cy: "0.36", r: "0.78" });
    if (colour) grad.setAttribute("style", "--c:" + colour);
    grad.appendChild(svgEl("stop", { offset: "0", "class": colour ? "shade-in" : "bg-in" }));
    grad.appendChild(svgEl("stop", { offset: "1", "class": colour ? "shade-out" : "bg-out" }));
    defs.appendChild(grad);
  }
  shade("tk-bg", null);
  groups.forEach(function (g, gi) { shade("tk-g" + gi, g.color); });

  var glow = svgEl("filter", { id: "tk-glow", x: "-25%", y: "-25%", width: "150%", height: "150%" });
  glow.appendChild(svgEl("feGaussianBlur", { stdDeviation: "3.2", result: "blur" }));
  var merge = svgEl("feMerge", {});
  merge.appendChild(svgEl("feMergeNode", { "in": "blur" }));
  merge.appendChild(svgEl("feMergeNode", { "in": "SourceGraphic" }));
  glow.appendChild(merge);
  defs.appendChild(glow);

  var vignette = svgEl("radialGradient", { id: "tk-vignette", cx: "0.5", cy: "0.48", r: "0.72" });
  vignette.appendChild(svgEl("stop", { offset: "0.55", "class": "vig-in" }));
  vignette.appendChild(svgEl("stop", { offset: "1", "class": "vig-out" }));
  defs.appendChild(vignette);

  // The scan reveal: everything is clipped to a rectangle that grows downward.
  var scanClip = svgEl("clipPath", { id: "tk-scan" });
  var scanRect = svgEl("rect", { x: 0, y: 0, width: W, height: reduceMotion ? H : 0 });
  scanClip.appendChild(scanRect);
  defs.appendChild(scanClip);

  var beam = svgEl("linearGradient", { id: "tk-beam", x1: "0", y1: "0", x2: "0", y2: "1" });
  beam.appendChild(svgEl("stop", { offset: "0", "class": "beam-0" }));
  beam.appendChild(svgEl("stop", { offset: "1", "class": "beam-1" }));
  defs.appendChild(beam);
  svg.appendChild(defs);

  // ------------------------------------------------------------------- tissue

  var content = svgEl("g", { "class": "tissue-content" });
  if (!reduceMotion) content.setAttribute("clip-path", "url(#tk-scan)");
  svg.appendChild(content);

  content.appendChild(svgEl("rect", { "class": "tissue-ground", x: 0, y: 0, width: W, height: H }));

  // Faint extracellular fibres running between the cells.
  var fibres = svgEl("g", { "class": "fibres" });
  for (var f = 0; f < 16; f++) {
    var x0 = rand() * W, y0 = rand() * H;
    var ang = rand() * Math.PI;
    var len = 160 + rand() * 260;
    var bend = (rand() - 0.5) * 120;
    var cosA = Math.cos(ang), sinA = Math.sin(ang);
    fibres.appendChild(svgEl("path", {
      d: "M" + fmt([x0, y0]) +
        "C" + fmt([x0 + cosA * len * 0.33 - sinA * bend, y0 + sinA * len * 0.33 + cosA * bend]) +
        " " + fmt([x0 + cosA * len * 0.66 + sinA * bend, y0 + sinA * len * 0.66 - cosA * bend]) +
        " " + fmt([x0 + cosA * len, y0 + sinA * len]),
    }));
  }
  content.appendChild(fibres);

  var tissue = svgEl("g", { "class": "tissue-bg" });
  var groupLayers = groups.map(function (g, gi) {
    var layer = svgEl("g", { "class": "grp", "data-g": gi });
    layer.setAttribute("style", "--c:" + g.color);
    return layer;
  });
  var bounds = groups.map(function () { return { x0: W, y0: H, x1: 0, y1: 0, sx: 0, n: 0 }; });
  var toolCells = groups.map(function () { return []; });
  var toolCentres = groups.map(function () { return []; });
  var toolNuclei = groups.map(function () { return []; });
  var SCAN_MS = 1400;

  // When (0 to 1) the eased scan line reaches a given height (0 to 1).
  function scanTimeAt(p) {
    return p < 0.5 ? Math.sqrt(p / 2) : 1 - Math.sqrt((1 - p) / 2);
  }

  cells.forEach(function (poly, i) {
    if (poly.length < 3) return;
    var centre = centroid(poly);
    var own = owner[i];
    var cellG = svgEl("g", { "class": own ? "cell tool" : "cell" });
    // Tool cells pop in as the scan line passes them; plain cells get a hue
    // for the instance colors in the Segmentation view.
    var style = own
      ? "--d:" + Math.max(0, Math.round(scanTimeAt(centre[1] / H) * SCAN_MS) - 40) + "ms"
      : "--h:" + Math.round(rand() * 360);
    cellG.setAttribute("style", style);
    cellG.appendChild(svgEl("path", {
      "class": "membrane",
      d: cellPath(poly, centre, own ? 0.84 : 0.88, own ? 9 : 7),
      fill: own ? "url(#tk-g" + own.g + ")" : "url(#tk-bg)",
    }));
    var nx = centre[0] + (rand() - 0.5) * 5;
    var ny = centre[1] + (rand() - 0.5) * 5;
    var rx = own ? 4.6 + rand() * 1.6 : 3.6 + rand() * 1.4;
    var ry = rx * (0.7 + rand() * 0.2);
    cellG.appendChild(svgEl("ellipse", {
      "class": "nucleus",
      cx: nx.toFixed(1), cy: ny.toFixed(1), rx: rx.toFixed(1), ry: ry.toFixed(1),
      transform: "rotate(" + Math.round(rand() * 180) + " " + nx.toFixed(1) + " " + ny.toFixed(1) + ")",
    }));
    if (!own) {
      tissue.appendChild(cellG);
      return;
    }
    cellG.appendChild(svgEl("circle", {
      "class": "nucleolus",
      cx: (nx + (rand() - 0.5) * 2.4).toFixed(1), cy: (ny + (rand() - 0.5) * 2).toFixed(1), r: "1.15",
    }));
    cellG.setAttribute("data-g", own.g);
    cellG.setAttribute("data-t", own.t);
    groupLayers[own.g].appendChild(cellG);
    toolCells[own.g][own.t] = cellG;
    toolCentres[own.g][own.t] = centre;
    toolNuclei[own.g][own.t] = [nx, ny];
    var b = bounds[own.g];
    poly.forEach(function (p) {
      b.x0 = Math.min(b.x0, p[0]); b.x1 = Math.max(b.x1, p[0]);
      b.y0 = Math.min(b.y0, p[1]); b.y1 = Math.max(b.y1, p[1]);
    });
    b.sx += centre[0];
    b.n += 1;
  });

  content.appendChild(tissue);
  groupLayers.forEach(function (layer) { content.appendChild(layer); });

  // Nearest-neighbor graph per group: each cell joins its 3 closest cells
  // in the same group (duplicates removed). Drawn when the group is active.
  var knnLayers = toolNuclei.map(function (nuclei, gi) {
    var layer = svgEl("g", { "class": "knn", "data-g": gi });
    layer.setAttribute("style", "--c:" + groups[gi].color);
    var seen = {};
    nuclei.forEach(function (p, a) {
      if (!p) return;
      nuclei
        .map(function (q, b) { return q && b !== a ? [Math.hypot(q[0] - p[0], q[1] - p[1]), b] : null; })
        .filter(Boolean)
        .sort(function (u, v) { return u[0] - v[0]; })
        .slice(0, 3)
        .forEach(function (e) {
          var key = Math.min(a, e[1]) + "-" + Math.max(a, e[1]);
          if (seen[key]) return;
          seen[key] = true;
          var q = nuclei[e[1]];
          layer.appendChild(svgEl("line", {
            x1: p[0].toFixed(1), y1: p[1].toFixed(1), x2: q[0].toFixed(1), y2: q[1].toFixed(1), pathLength: "1",
          }));
        });
    });
    nuclei.forEach(function (p) {
      if (p) layer.appendChild(svgEl("circle", { "class": "node", cx: p[0].toFixed(1), cy: p[1].toFixed(1), r: "2.6" }));
    });
    content.appendChild(layer);
    return layer;
  });

  content.appendChild(svgEl("rect", { "class": "vignette", x: 0, y: 0, width: W, height: H, fill: "url(#tk-vignette)" }));

  // The laser line: a bright edge with a soft glow trailing above it.
  var scanLine = svgEl("g", { "class": "scan-line" });
  scanLine.appendChild(svgEl("rect", { x: 0, y: -22, width: W, height: 22, fill: "url(#tk-beam)" }));
  scanLine.appendChild(svgEl("rect", { "class": "scan-edge", x: 0, y: -1.5, width: W, height: 1.5 }));
  if (!reduceMotion) svg.appendChild(scanLine);

  // A tag that names the tool under the pointer (or the tapped cell).
  var tip = document.createElement("span");
  tip.className = "tissue-tip";
  tip.setAttribute("aria-hidden", "true");
  tip.hidden = true;
  labelLayer.parentNode.appendChild(tip);

  // ------------------------------------------------------------------ labels
  // Each label goes above or below its group, whichever covers fewer cells of
  // other groups and fewer labels already placed (and never the scale bar).
  var centres = [];
  owner.forEach(function (own, i) { if (own) centres.push({ g: own.g, p: centroid(cells[i]) }); });
  var placed = [{ x0: 0, x1: 100, y0: H - 48, y1: H }];

  function labelBox(name, x, y, above) {
    var w = name.length * 8.2 + 34;
    var h = 26;
    var left = Math.min(Math.max(x - w / 2, 2), W - w - 2);
    return { x0: left, x1: left + w, y0: above ? y - h : y, y1: above ? y : y + h };
  }

  function cost(box, gi) {
    var c = 0;
    if (box.y0 < 0 || box.y1 > H) c += 100;
    centres.forEach(function (cc) {
      if (cc.g !== gi && cc.p[0] > box.x0 - 8 && cc.p[0] < box.x1 + 8 && cc.p[1] > box.y0 - 8 && cc.p[1] < box.y1 + 8) c += 3;
    });
    placed.forEach(function (o) {
      if (box.x0 < o.x1 && box.x1 > o.x0 && box.y0 < o.y1 && box.y1 > o.y0) c += 50;
    });
    return c;
  }

  function dotEl() {
    var dot = document.createElement("span");
    dot.className = "dot";
    dot.setAttribute("aria-hidden", "true");
    return dot;
  }

  var labels = [];
  var labelBoxes = [];
  var chips = [];
  groups.forEach(function (g, gi) {
    var b = bounds[gi];
    if (!b.n) return;
    var x = b.sx / b.n;
    var up = labelBox(g.name, x, b.y0 - 4, true);
    var down = labelBox(g.name, x, b.y1 + 2, false);
    var above = cost(up, gi) <= cost(down, gi) + 4;
    var box = above ? up : down;
    placed.push(box);

    var label = document.createElement("button");
    label.type = "button";
    label.className = "tissue-label" + (above ? "" : " below");
    label.appendChild(dotEl());
    label.appendChild(document.createTextNode(g.name));
    label.style.setProperty("--c", g.color);
    label.style.left = (((box.x0 + box.x1) / 2) / W) * 100 + "%";
    label.style.top = ((above ? box.y1 : box.y0) / H) * 100 + "%";
    label.setAttribute("aria-pressed", "false");
    label.dataset.g = gi;
    labelLayer.appendChild(label);
    labels[gi] = label;
    labelBoxes[gi] = box;

    var li = document.createElement("li");
    var chip = document.createElement("button");
    chip.type = "button";
    chip.className = "chip";
    chip.style.setProperty("--c", g.color);
    chip.setAttribute("aria-pressed", "false");
    chip.dataset.g = gi;
    chip.appendChild(dotEl());
    chip.appendChild(document.createTextNode(g.name));
    li.appendChild(chip);
    legend.appendChild(li);
    chips[gi] = chip;
  });

  // ------------------------------------------------------------------ zooming
  // The tour zooms the whole image to a group by animating the viewBox, then
  // writes every tool's name on its cell. The scale bar follows the zoom.
  // Long names go on two lines, split at the space nearest the middle.
  function wrapName(name) {
    if (name.length <= 11 || name.indexOf(" ") < 0) return [name];
    var best = -1, mid = name.length / 2;
    for (var i = 0; i < name.length; i++) {
      if (name[i] === " " && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i;
    }
    return [name.slice(0, best), name.slice(best + 1)];
  }

  var box = [0, 0, W, H];
  var zoomFrame = 0;
  var zoomNames = svgEl("g", { "class": "zoom-names", "aria-hidden": "true" });
  svg.appendChild(zoomNames);
  var zoomLabels = [];
  toolCentres.forEach(function (list, gi) {
    list.forEach(function (c, ti) {
      if (!c) return;
      var lines = wrapName(groups[gi].tools[ti]);
      var text = svgEl("text", { "class": "zoom-name" });
      lines.forEach(function (line, k) {
        var span = svgEl("tspan", { x: c[0].toFixed(1), dy: k ? "1.12em" : (lines.length > 1 ? "-0.2em" : "0.36em") });
        span.textContent = line;
        text.appendChild(span);
      });
      text.setAttribute("y", c[1].toFixed(1));
      zoomNames.appendChild(text);
      var longest = Math.max.apply(null, lines.map(function (l) { return l.length; }));
      zoomLabels.push({ g: gi, el: text, c: c, w: longest * 0.6 + 0.3, h: lines.length * 1.12 });
    });
  });

  var scaleBar = figure.querySelector(".scale-bar");
  var scaleLine = scaleBar && scaleBar.querySelector("span");
  var scaleText = scaleBar && scaleBar.lastChild;
  var scaleBase = 0;
  function updateScaleBar(z) {
    if (!scaleLine || !scaleText) return;
    if (z < 1.01) {
      scaleLine.style.width = "";
      scaleText.nodeValue = "50 \u00b5m";
      scaleBase = 0;
      return;
    }
    if (!scaleBase) scaleBase = scaleLine.getBoundingClientRect().width || 56;
    var value = 50;
    [50, 20, 10, 5].some(function (v) {
      value = v;
      return scaleBase * z * (v / 50) <= scaleBase * 1.9;
    });
    scaleLine.style.width = (scaleBase * z * (value / 50)).toFixed(1) + "px";
    scaleText.nodeValue = value + " \u00b5m";
  }

  function setBox(b) {
    box = b;
    svg.setAttribute("viewBox", b.map(function (v) { return v.toFixed(2); }).join(" "));
    var z = W / b[2];
    figure.style.setProperty("--z", z.toFixed(3));
    updateScaleBar(z);
  }

  function zoomTo(target, done) {
    cancelAnimationFrame(zoomFrame);
    if (reduceMotion) {
      setBox(target);
      if (done) done();
      return;
    }
    var from = box.slice();
    var start = null;
    function step(now) {
      if (start === null) start = now;
      var t = Math.min(1, (now - start) / 750);
      var e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      // Interpolate the zoom on a log scale so it feels even.
      var w = Math.exp(Math.log(from[2]) + (Math.log(target[2]) - Math.log(from[2])) * e);
      var h = w * (H / W);
      var cx = from[0] + from[2] / 2 + (target[0] + target[2] / 2 - from[0] - from[2] / 2) * e;
      var cy = from[1] + from[3] / 2 + (target[1] + target[3] / 2 - from[1] - from[3] / 2) * e;
      setBox([cx - w / 2, cy - h / 2, w, h]);
      if (t < 1) zoomFrame = requestAnimationFrame(step);
      else if (done) done();
    }
    zoomFrame = requestAnimationFrame(step);
  }

  // The group's cells plus a margin, widened to the image's shape and kept inside it.
  function boxFor(gi) {
    var b = bounds[gi], m = 26;
    var x0 = b.x0 - m, y0 = b.y0 - m, w = b.x1 - b.x0 + 2 * m, h = b.y1 - b.y0 + 2 * m;
    if (w / h > W / H) {
      y0 -= (w * (H / W) - h) / 2;
      h = w * (H / W);
    } else {
      x0 -= (h * (W / H) - w) / 2;
      w = h * (W / H);
    }
    if (w > W) return [0, 0, W, H];
    return [Math.max(0, Math.min(W - w, x0)), Math.max(0, Math.min(H - h, y0)), w, h];
  }

  // Names on the zoomed group's cells, at about 12.5 px on screen, any that
  // would overlap another left out.
  function showNames(gi) {
    var u = ((svg.getBoundingClientRect().width || W) / W) * (W / box[2]);
    var f = 12.5 / u, pad = 2 / u;
    zoomNames.setAttribute("font-size", f.toFixed(2));
    zoomNames.setAttribute("stroke-width", (3.4 / u).toFixed(2));
    var taken = [];
    zoomLabels.forEach(function (lab) {
      var show = lab.g === gi;
      if (show) {
        var hw = (lab.w * f) / 2, hh = (lab.h * f) / 2;
        var b = [lab.c[0] - hw, lab.c[1] - hh, lab.c[0] + hw, lab.c[1] + hh];
        show = taken.every(function (t) {
          return b[2] + pad < t[0] || b[0] - pad > t[2] || b[3] + pad < t[1] || b[1] - pad > t[3];
        });
        if (show) taken.push(b);
      }
      lab.el.style.display = show ? "" : "none";
    });
    figure.classList.add("names-on");
  }

  function hideNames() {
    figure.classList.remove("names-on");
  }

  // If the figure changes size during the tour, place the names again.
  if (window.ResizeObserver) {
    new ResizeObserver(function () {
      if (touring && figure.classList.contains("names-on")) showNames(tourOrder[stop]);
    }).observe(svg);
  }

  // ------------------------------------------------------------------- views

  var VIEWS = ["stained", "fluor", "mask"];
  var chosenView = null; // set once a visitor picks a view

  function themeView() {
    return document.documentElement.getAttribute("data-theme") === "dark" ? "fluor" : "stained";
  }

  function setView(view, animate) {
    if (VIEWS.indexOf(view) < 0) view = "stained";
    var apply = function () {
      figure.setAttribute("data-mode", view);
      modeButtons.forEach(function (btn) {
        btn.setAttribute("aria-pressed", btn.getAttribute("data-mode") === view ? "true" : "false");
      });
    };
    if (!animate || reduceMotion) {
      apply();
      return;
    }
    figure.classList.add("switching");
    setTimeout(function () {
      apply();
      figure.classList.remove("switching");
    }, 160);
  }

  modeButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      chosenView = btn.getAttribute("data-mode");
      setView(chosenView, true);
    });
  });

  // Follow the site theme until the visitor picks a view.
  setView(themeView(), false);
  new MutationObserver(function () {
    if (!chosenView) setView(themeView(), true);
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  // --------------------------------------------------- caption and highlight

  // Both write into the caption, or into another element given as `el`.
  function defaultCaption(el) {
    el = el || caption;
    el.textContent = "";
    var strong = document.createElement("strong");
    strong.textContent = "Figure 1.";
    el.appendChild(strong);
    el.appendChild(document.createTextNode(
      " My toolkit as a multiplexed tissue image, like the spatial proteomics data I analyze: " +
      "each cell is a tool or method I work with, grouped by domain. Point at or tap a cell to see which tool it is, or take the tour."
    ));
  }

  function groupCaption(gi, ti, el) {
    var g = groups[gi];
    el = el || caption;
    el.textContent = "";
    var strong = document.createElement("strong");
    strong.textContent = g.name + ".";
    el.appendChild(strong);
    el.appendChild(document.createTextNode(" "));
    (g.tools || []).forEach(function (tool, t) {
      if (t) el.appendChild(document.createTextNode(", "));
      if (t === ti) {
        var hit = document.createElement("span");
        hit.className = "hit-tool";
        hit.textContent = tool;
        el.appendChild(hit);
      } else {
        el.appendChild(document.createTextNode(tool));
      }
    });
  }

  // The tour: which group each stop shows, and the caption for a stop.
  var tourOrder = groups
    .map(function (g, gi) { return gi; })
    .filter(function (gi) { return groups[gi].story && toolCentres[gi].some(Boolean); })
    .sort(function (a, b) { return (groups[a].stop || 99) - (groups[b].stop || 99) || a - b; });
  var touring = false;
  var stop = 0;

  function tourCaption() {
    var g = groups[tourOrder[stop]];
    caption.textContent = "";
    var count = document.createElement("span");
    count.className = "tour-count";
    count.textContent = "Stop " + (stop + 1) + " of " + tourOrder.length;
    caption.appendChild(count);
    var strong = document.createElement("strong");
    strong.textContent = g.name + ".";
    caption.appendChild(strong);
    caption.appendChild(document.createTextNode(" " + g.story));
  }

  var pinned = null; // a group kept highlighted by a click or tap
  var hover = null;  // { g, t } under the mouse or keyboard focus
  var shown = "";

  function render() {
    var cur = hover || (pinned !== null ? { g: pinned, t: -1 } : null);
    var key = (cur ? cur.g + ":" + cur.t : "") + "|" + pinned;
    if (key === shown) return;
    shown = key;
    figure.classList.toggle("is-active", !!cur);
    groupLayers.forEach(function (layer, gi) { layer.classList.toggle("on", !!cur && cur.g === gi); });
    knnLayers.forEach(function (layer, gi) { layer.classList.toggle("on", !!cur && cur.g === gi); });
    [labels, chips].forEach(function (list) {
      list.forEach(function (btn, gi) {
        if (!btn) return;
        btn.classList.toggle("on", !!cur && cur.g === gi);
        btn.setAttribute("aria-pressed", pinned === gi ? "true" : "false");
      });
    });
    toolCells.forEach(function (list, gi) {
      list.forEach(function (cellG, ti) {
        if (cellG) cellG.classList.toggle("hit", !!cur && cur.g === gi && cur.t === ti);
      });
    });
    if (touring) tourCaption();
    else if (cur) groupCaption(cur.g, cur.t);
    else defaultCaption();

    var centreOfTool = cur && cur.t >= 0 ? toolCentres[cur.g][cur.t] : null;
    if (centreOfTool) {
      tip.textContent = groups[cur.g].tools[cur.t];
      tip.style.left = (centreOfTool[0] / W) * 100 + "%";
      tip.style.top = (centreOfTool[1] / H) * 100 + "%";
      tip.classList.toggle("flip", centreOfTool[1] < 60);
      tip.hidden = false;
    } else {
      tip.hidden = true;
    }
  }

  function toolAt(target) {
    var cellG = target && target.closest ? target.closest(".cell.tool") : null;
    return cellG ? { g: Number(cellG.getAttribute("data-g")), t: Number(cellG.getAttribute("data-t")) } : null;
  }

  var lastPointer = "mouse";
  svg.addEventListener("pointerdown", function (e) { lastPointer = e.pointerType; });
  svg.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse" || touring || figure.classList.contains("zoomed")) return;
    hover = toolAt(e.target);
    render();
  });
  svg.addEventListener("pointerleave", function (e) {
    if (e.pointerType !== "mouse" || touring) return;
    hover = null;
    render();
  });
  // Mouse: a click keeps the group highlighted (or releases it).
  // Touch: a tap shows the group and names the tapped tool; tapping the same
  // cell again, or empty tissue, clears it.
  svg.addEventListener("click", function (e) {
    var hit = toolAt(e.target);
    var touch = lastPointer !== "mouse";
    if (touring) {
      // During the tour, clicking a group jumps to its stop.
      if (hit && tourOrder.indexOf(hit.g) >= 0) goToStop(tourOrder.indexOf(hit.g));
      return;
    }
    if (!hit) {
      pinned = null;
      if (touch) hover = null;
    } else if (!touch) {
      pinned = pinned === hit.g ? null : hit.g;
    } else if (pinned === hit.g && hover && hover.t === hit.t) {
      pinned = null;
      hover = null;
    } else {
      pinned = hit.g;
      hover = { g: hit.g, t: hit.t };
    }
    render();
  });

  function wireButton(btn) {
    var gi = Number(btn.dataset.g);
    var preview = function (on) {
      if (touring) return;
      hover = on ? { g: gi, t: -1 } : null;
      render();
    };
    btn.addEventListener("mouseenter", function () { preview(true); });
    btn.addEventListener("mouseleave", function () { preview(false); });
    btn.addEventListener("focus", function () { preview(true); });
    btn.addEventListener("blur", function () { preview(false); });
    btn.addEventListener("click", function () {
      if (touring) {
        if (tourOrder.indexOf(gi) >= 0) goToStop(tourOrder.indexOf(gi));
        return;
      }
      pinned = pinned === gi ? null : gi;
      render();
    });
  }
  labels.forEach(function (btn) { if (btn) wireButton(btn); });
  chips.forEach(function (btn) { if (btn) wireButton(btn); });

  // Tapping elsewhere on the page, or pressing Escape, clears a pinned group.
  document.addEventListener("click", function (e) {
    if (figure.contains(e.target)) return;
    if (touring) {
      endTour(false);
    } else if (pinned !== null) {
      pinned = null;
      hover = null;
      render();
    }
  });
  document.addEventListener("keydown", function (e) {
    if (touring) {
      if (e.key === "Escape") endTour(true);
      else if (figure.contains(document.activeElement) && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
        e.preventDefault();
        goToStop(stop + (e.key === "ArrowRight" ? 1 : -1));
      }
      return;
    }
    if (e.key === "Escape" && pinned !== null) {
      pinned = null;
      render();
    }
  });

  // ------------------------------------------------------------------ the tour
  var tourStart = document.getElementById("tour-start");
  var tourControls = document.getElementById("tour-controls");
  var tourPrev = document.getElementById("tour-prev");
  var tourNext = document.getElementById("tour-next");
  var tourEnd = document.getElementById("tour-end");

  function goToStop(i) {
    stop = Math.max(0, Math.min(tourOrder.length - 1, i));
    pinned = tourOrder[stop];
    hover = null;
    shown = "";
    render();
    tourPrev.disabled = stop === 0;
    tourNext.textContent = stop === tourOrder.length - 1 ? "Finish" : "Next";
    var gi = tourOrder[stop];
    hideNames();
    zoomTo(boxFor(gi), function () { showNames(gi); });
  }

  function startTour() {
    if (!tourOrder.length) return;
    if (!figure.classList.contains("settled")) finishScan(true);
    touring = true;
    figure.classList.add("touring", "zoomed");
    tourControls.hidden = false;
    goToStop(0);
    tourNext.focus();
  }

  function endTour(refocus) {
    if (!touring) return;
    touring = false;
    figure.classList.remove("touring");
    tourControls.hidden = true;
    pinned = null;
    hover = null;
    hideNames();
    zoomTo([0, 0, W, H], function () {
      if (!touring) figure.classList.remove("zoomed");
    });
    shown = "";
    render();
    if (refocus) tourStart.focus();
  }

  if (tourStart && tourControls) {
    if (!tourOrder.length) tourStart.hidden = true;
    tourStart.addEventListener("click", startTour);
    tourPrev.addEventListener("click", function () { goToStop(stop - 1); });
    tourNext.addEventListener("click", function () {
      if (stop >= tourOrder.length - 1) endTour(true);
      else goToStop(stop + 1);
    });
    tourEnd.addEventListener("click", function () { endTour(true); });
  }

  defaultCaption();

  // ------------------------------------------------ a caption that holds still
  // The figure sits centered beside the text, so a caption that gained or lost
  // a line while you point at the tissue would move the picture under the
  // pointer: the pointer lands on another cell, the caption changes back, and
  // the picture shakes. So the caption box stays as tall as the tallest
  // caption that pointing or tapping can show, measured at the current width
  // (all of them at once, in hidden copies, so it costs one layout).
  var captionFloor = parseFloat(getComputedStyle(caption).minHeight) || 0;
  var captionWidth = -1;
  function holdCaptionHeight() {
    var width = caption.clientWidth;
    if (!width) return;
    captionWidth = width;
    var copies = document.createElement("div");
    copies.setAttribute("aria-hidden", "true");
    copies.style.cssText = "position:absolute;left:0;top:0;visibility:hidden;pointer-events:none;width:" + width + "px";
    var copy = function (fill) {
      var p = document.createElement("p");
      p.className = "toolkit-caption";
      p.style.cssText = "margin:0;min-height:0";
      fill(p);
      copies.appendChild(p);
    };
    copy(function (p) { defaultCaption(p); });
    groups.forEach(function (g, gi) {
      copy(function (p) { groupCaption(gi, -1, p); });
      (g.tools || []).forEach(function (tool, ti) {
        copy(function (p) { groupCaption(gi, ti, p); });
      });
    });
    figure.appendChild(copies);
    var tallest = captionFloor;
    Array.prototype.forEach.call(copies.children, function (p) {
      tallest = Math.max(tallest, p.getBoundingClientRect().height);
    });
    figure.removeChild(copies);
    caption.style.minHeight = tallest.toFixed(2) + "px";
  }
  holdCaptionHeight();
  // Measure again once the web fonts are in, and whenever the width changes.
  if (document.fonts) {
    if (document.fonts.ready) document.fonts.ready.then(function () { holdCaptionHeight(); });
    if (document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", function () { holdCaptionHeight(); });
  }
  if (window.ResizeObserver) {
    new ResizeObserver(function () {
      if (caption.clientWidth !== captionWidth) holdCaptionHeight();
    }).observe(caption);
  }

  // --------------------------------------------------------- the scan reveal

  var statusText = figure.querySelector(".status-text");
  function setStatus(text) { if (statusText) statusText.textContent = text; }

  var scanning = 0;
  function finishScan(now) {
    cancelAnimationFrame(scanning);
    setStatus("ROI 01");
    scanRect.setAttribute("height", H);
    content.removeAttribute("clip-path");
    if (scanLine.parentNode) scanLine.parentNode.removeChild(scanLine);
    figure.classList.add("play", "scanned");
    // Once the cells have popped in, their animation is switched off so it
    // never replays.
    if (now || reduceMotion) figure.classList.add("settled");
    else setTimeout(function () { figure.classList.add("settled"); }, 700);
  }

  function play() {
    if (figure.classList.contains("play")) return;
    figure.classList.add("play");
    if (reduceMotion) {
      finishScan();
      return;
    }
    setStatus("Scanning ROI 01");
    var start = null;
    function step(now) {
      if (start === null) start = now;
      var t = Math.min(1, (now - start) / SCAN_MS);
      var eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      var y = eased * H;
      scanRect.setAttribute("height", y.toFixed(1));
      scanLine.setAttribute("transform", "translate(0 " + y.toFixed(1) + ")");
      if (t < 1) scanning = requestAnimationFrame(step);
      else finishScan();
    }
    scanning = requestAnimationFrame(step);
  }

  if (reduceMotion) {
    finishScan();
  } else if ("IntersectionObserver" in window) {
    var seen = new IntersectionObserver(function (entries) {
      if (entries.some(function (e) { return e.isIntersecting; })) {
        play();
        seen.disconnect();
      }
    }, { threshold: 0.3 });
    seen.observe(figure);
  } else {
    play();
  }
})();
