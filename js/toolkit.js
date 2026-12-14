/*
  Figure 1: the toolkit drawn as a segmented tissue section.

  The cells are a Voronoi tessellation of evenly spread points, computed here
  with no library. Each tool in data.js `toolkit` gets one cell near its
  group's position; the cells left over are unlabeled tissue. Point at or tap
  a cell (or a group's label) to highlight the group and list its tools in
  the caption. The layout uses a fixed random seed, so it is the same on
  every visit.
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
  var NS = "http://www.w3.org/2000/svg";
  var W = 600;
  var H = 440;

  function svgEl(tag, attrs) {
    var node = document.createElementNS(NS, tag);
    Object.keys(attrs).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    return node;
  }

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
      var a = sj[0] - si[0];
      var b = sj[1] - si[1];
      var c = (sj[0] * sj[0] + sj[1] * sj[1] - si[0] * si[0] - si[1] * si[1]) / 2;
      poly = clip(poly, a, b, c);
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
      var g = groups[gi];
      var at = g.at || [0.5, 0.5];
      var cx = at[0] * W;
      var cy = at[1] * H;
      var free = [];
      sites.forEach(function (s, i) {
        if (!owner[i]) free.push([Math.hypot(s[0] - cx, s[1] - cy) + rand() * 22, i]);
      });
      free.sort(function (a, b) { return a[0] - b[0]; });
      (g.tools || []).forEach(function (tool, t) {
        if (free[t]) owner[free[t][1]] = { g: gi, t: t };
      });
    });

  // 3. Draw: unlabeled tissue first, then one layer per group.
  function shrunkPath(poly, centre, k) {
    return "M" + poly.map(function (p) {
      return (centre[0] + (p[0] - centre[0]) * k).toFixed(1) + " " + (centre[1] + (p[1] - centre[1]) * k).toFixed(1);
    }).join("L") + "Z";
  }

  var tissue = svgEl("g", { "class": "tissue-bg" });
  var groupLayers = groups.map(function (g, gi) {
    return svgEl("g", { "class": "grp", "data-g": gi, fill: g.color, stroke: g.color });
  });
  var bounds = groups.map(function () { return { x0: W, y0: H, x1: 0, y1: 0, sx: 0, n: 0 }; });
  var toolCells = groups.map(function () { return []; });

  cells.forEach(function (poly, i) {
    if (poly.length < 3) return;
    var centre = centroid(poly);
    var own = owner[i];
    var cellG = svgEl("g", { "class": own ? "cell tool" : "cell" });
    cellG.appendChild(svgEl("path", { d: shrunkPath(poly, centre, own ? 0.8 : 0.86) }));
    cellG.appendChild(svgEl("circle", {
      "class": "nucleus",
      cx: (centre[0] + (rand() - 0.5) * 6).toFixed(1),
      cy: (centre[1] + (rand() - 0.5) * 6).toFixed(1),
      r: (3.2 + rand() * 1.6).toFixed(1),
    }));
    if (!own) {
      tissue.appendChild(cellG);
      return;
    }
    cellG.setAttribute("data-g", own.g);
    cellG.setAttribute("data-t", own.t);
    groupLayers[own.g].appendChild(cellG);
    toolCells[own.g][own.t] = cellG;
    var b = bounds[own.g];
    poly.forEach(function (p) {
      b.x0 = Math.min(b.x0, p[0]); b.x1 = Math.max(b.x1, p[0]);
      b.y0 = Math.min(b.y0, p[1]); b.y1 = Math.max(b.y1, p[1]);
    });
    b.sx += centre[0];
    b.n += 1;
  });

  svg.appendChild(tissue);
  groupLayers.forEach(function (layer) { svg.appendChild(layer); });

  // 4. Group labels over the picture (wide figures) and as chips below it (narrow ones).
  //    Each label goes above or below its group, whichever covers fewer cells
  //    of other groups and fewer labels already placed.
  var centres = [];
  owner.forEach(function (own, i) { if (own) centres.push({ g: own.g, p: centroid(cells[i]) }); });
  var placed = [];

  function labelBox(name, x, y, above) {
    var w = name.length * 8.4 + 12;
    var h = 20;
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

  var labels = [];
  var chips = [];
  groups.forEach(function (g, gi) {
    var b = bounds[gi];
    if (!b.n) return;
    var x = b.sx / b.n;
    var up = labelBox(g.name, x, b.y0 - 4, true);
    var down = labelBox(g.name, x, b.y1 + 2, false);
    var above = cost(up, gi) <= cost(down, gi);
    var box = above ? up : down;
    placed.push(box);
    var label = document.createElement("button");
    label.type = "button";
    label.className = "tissue-label" + (above ? "" : " below");
    label.textContent = g.name;
    label.style.setProperty("--c", g.color);
    label.style.left = (((box.x0 + box.x1) / 2) / W) * 100 + "%";
    label.style.top = ((above ? box.y1 : box.y0) / H) * 100 + "%";
    label.setAttribute("aria-pressed", "false");
    label.dataset.g = gi;
    labelLayer.appendChild(label);
    labels[gi] = label;

    var li = document.createElement("li");
    var chip = document.createElement("button");
    chip.type = "button";
    chip.className = "chip";
    chip.style.setProperty("--c", g.color);
    chip.setAttribute("aria-pressed", "false");
    chip.dataset.g = gi;
    var dot = document.createElement("span");
    dot.className = "dot";
    dot.setAttribute("aria-hidden", "true");
    chip.appendChild(dot);
    chip.appendChild(document.createTextNode(g.name));
    li.appendChild(chip);
    legend.appendChild(li);
    chips[gi] = chip;
  });

  // 5. Caption and highlighting.
  function defaultCaption() {
    caption.textContent = "";
    var strong = document.createElement("strong");
    strong.textContent = "Figure 1.";
    caption.appendChild(strong);
    caption.appendChild(document.createTextNode(
      " My toolkit drawn as a segmented tissue section, like the spatial proteomics images I analyze: " +
      "each cell is a tool or method I work with, grouped by domain. Hover or tap a cell type to list it."
    ));
  }

  function groupCaption(gi, ti) {
    var g = groups[gi];
    caption.textContent = "";
    var strong = document.createElement("strong");
    strong.textContent = g.name + ".";
    caption.appendChild(strong);
    caption.appendChild(document.createTextNode(" "));
    (g.tools || []).forEach(function (tool, t) {
      if (t) caption.appendChild(document.createTextNode(", "));
      if (t === ti) {
        var hit = document.createElement("span");
        hit.className = "hit-tool";
        hit.textContent = tool;
        caption.appendChild(hit);
      } else {
        caption.appendChild(document.createTextNode(tool));
      }
    });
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
    if (cur) groupCaption(cur.g, cur.t);
    else defaultCaption();
  }

  function toolAt(target) {
    var cellG = target && target.closest ? target.closest(".cell.tool") : null;
    return cellG ? { g: Number(cellG.getAttribute("data-g")), t: Number(cellG.getAttribute("data-t")) } : null;
  }

  var lastPointer = "mouse";
  svg.addEventListener("pointerdown", function (e) { lastPointer = e.pointerType; });
  svg.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse") return;
    hover = toolAt(e.target);
    render();
  });
  svg.addEventListener("pointerleave", function (e) {
    if (e.pointerType !== "mouse") return;
    hover = null;
    render();
  });
  // Mouse: a click keeps the group highlighted (or releases it).
  // Touch: a tap shows the group and names the tapped tool; tapping the same
  // cell again, or empty tissue, clears it.
  svg.addEventListener("click", function (e) {
    var hit = toolAt(e.target);
    var touch = lastPointer !== "mouse";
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
    btn.addEventListener("mouseenter", function () { hover = { g: gi, t: -1 }; render(); });
    btn.addEventListener("mouseleave", function () { hover = null; render(); });
    btn.addEventListener("focus", function () { hover = { g: gi, t: -1 }; render(); });
    btn.addEventListener("blur", function () { hover = null; render(); });
    btn.addEventListener("click", function () {
      pinned = pinned === gi ? null : gi;
      render();
    });
  }
  labels.forEach(function (btn) { if (btn) wireButton(btn); });
  chips.forEach(function (btn) { if (btn) wireButton(btn); });

  // Tapping elsewhere on the page, or pressing Escape, clears a pinned group.
  document.addEventListener("click", function (e) {
    if (pinned !== null && !figure.contains(e.target)) {
      pinned = null;
      hover = null;
      render();
    }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && pinned !== null) {
      pinned = null;
      render();
    }
  });

  defaultCaption();
})();
