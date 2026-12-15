/* Figure 2b: every skill as a circular tree, drawn like a phylogeny made in
   iTOL (skills in js/data.js). Each area is a coloured clade, its branches
   group related tools, and each skill is a leaf with its name around the
   outside. Pointing at a leaf, a branch or a clade traces it back to the
   root, and the middle of the ring says what it is; the search box lights
   up matching leaves. On narrow screens the tree is drawn without names
   and the skills are listed under it (the list is also what screen readers
   read). js/metro.js lights up the skills that are stops on the line
   someone picks on the map: leaves and list items both have class "locus"
   and the skill's full name in data-skill. */
(function () {
  "use strict";

  var data = window.PORTFOLIO || {};
  var host = document.getElementById("skill-list");
  var areaData = (data.skills || []).filter(function (a) {
    return (a.branches && a.branches.length) || (a.items && a.items.length);
  });
  if (!host || !areaData.length) return;

  var NS = "http://www.w3.org/2000/svg";
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var touchFirst = window.matchMedia && window.matchMedia("(hover: none)").matches;

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }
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

  // Geometry, in viewBox units around the centre. From the middle out: the
  // root ring, the clades, their branches, the leaf tips, a colour strip,
  // then the names. Narrow screens draw only out to COMPACT_R.
  var C = 500, R0 = 142, R1 = 189, R2 = 236, RT = 283, RS0 = 290, RS1 = 297, RL = 305, ROUT = 496;
  var COMPACT_R = 310;
  var START = 90; // the tree opens at the bottom; leaves run clockwise from there
  var GAP_BRANCH = 0.55, GAP_AREA = 1.3, GAP_OPEN = 2.6; // in leaf widths
  var LEADING = 1.06; // names may sit this close at their inner end

  // ---------------------------------------------------------------- model
  var areas = [], branches = [], leaves = [];
  var pos = GAP_OPEN / 2;
  areaData.forEach(function (a) {
    var area = { kind: "area", name: a.group, color: a.color || "#5d5878", branches: [], leaves: [] };
    var list = a.branches && a.branches.length ? a.branches : [{ name: a.group, items: a.items }];
    if (areas.length) pos += GAP_AREA;
    list.forEach(function (b) {
      var items = (b.items || []).filter(Boolean);
      if (!items.length) return;
      if (area.branches.length) pos += GAP_BRANCH;
      var branch = { kind: "branch", name: b.name || a.group, area: area, leaves: [], parent: area };
      items.forEach(function (item) {
        var name = typeof item === "string" ? item : item.name;
        var label = (typeof item === "object" && item.short) || name;
        var leaf = { kind: "leaf", name: name, label: label, area: area, branch: branch, parent: branch, slot: pos + 0.5, i: leaves.length };
        pos += 1;
        branch.leaves.push(leaf);
        area.leaves.push(leaf);
        leaves.push(leaf);
      });
      area.branches.push(branch);
      branches.push(branch);
    });
    if (area.leaves.length) areas.push(area);
  });
  var SLOTS = pos + GAP_OPEN / 2;
  var total = leaves.length;

  function angleOf(slot) {
    return START + (slot / SLOTS) * 360;
  }
  leaves.forEach(function (l) {
    l.a = angleOf(l.slot);
    l.r = RT;
  });
  branches.forEach(function (b) {
    b.a = (b.leaves[0].a + b.leaves[b.leaves.length - 1].a) / 2;
    b.r = R2;
  });
  var root = { kind: "root", r: R0 };
  areas.forEach(function (a) {
    a.a = (a.branches[0].a + a.branches[a.branches.length - 1].a) / 2;
    a.r = R1;
    a.parent = root;
  });
  root.a = (areas[0].a + areas[areas.length - 1].a) / 2;

  function pt(r, a) {
    var t = (a * Math.PI) / 180;
    return [C + r * Math.cos(t), C + r * Math.sin(t)];
  }
  function P(r, a) {
    var p = pt(r, a);
    return f(p[0]) + " " + f(p[1]);
  }
  // A node's branch: from its parent along the parent's ring, then out.
  function edgePath(n) {
    var p = n.parent;
    var d = "M" + P(p.r, p.a);
    var turn = n.a - p.a;
    if (Math.abs(turn) > 0.01) {
      d += "A" + p.r + " " + p.r + " 0 " + (Math.abs(turn) > 180 ? 1 : 0) + " " + (turn > 0 ? 1 : 0) + " " + P(p.r, n.a);
    }
    return d + "L" + P(n.r, n.a);
  }
  function sector(r0, r1, a0, a1) {
    var large = a1 - a0 > 180 ? 1 : 0;
    return "M" + P(r1, a0) + "A" + r1 + " " + r1 + " 0 " + large + " 1 " + P(r1, a1) +
      "L" + P(r0, a1) + "A" + r0 + " " + r0 + " 0 " + large + " 0 " + P(r0, a0) + "Z";
  }

  // Which lines on the map (Figure 2a) have this skill as a stop.
  function words(str) {
    return String(str).toLowerCase().split(/[\s,()\/]+/).filter(Boolean);
  }
  function mapLines(name) {
    var w = words(name);
    return (data.skillMap || []).filter(function (line) {
      return (line.stops || []).some(function (st) {
        var sw = words(Array.isArray(st) ? st[0] : st.name);
        return sw.length && sw.every(function (x) { return w.indexOf(x) >= 0; });
      });
    }).map(function (line) { return line.name; });
  }
  function joinNames(list) {
    if (list.length < 2) return list[0] || "";
    return list.slice(0, -1).join(", ") + " and " + list[list.length - 1];
  }

  // ------------------------------------------------------------ the page
  var head = el("div", "skills-head");
  var titleBox = el("div", "skills-title");
  titleBox.appendChild(el("h3", "", "All skills"));
  titleBox.appendChild(el("p", "skills-count", total + " tools and methods across " + areas.length + " areas"));
  head.appendChild(titleBox);

  var searchBox = el("div", "skill-search");
  var searchLabel = el("label", "visually-hidden", "Search skills");
  searchLabel.setAttribute("for", "skill-search");
  var searchIcon = s("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", class: "skill-search-icon" });
  s("circle", { cx: 10.5, cy: 10.5, r: 6.5 }, searchIcon);
  s("path", { d: "M15.5 15.5l5 5" }, searchIcon);
  var input = el("input", "skill-search-input");
  input.type = "search";
  input.id = "skill-search";
  input.placeholder = "Search skills, e.g. Nextflow";
  input.autocomplete = "off";
  input.spellcheck = false;
  var clearBtn = el("button", "skill-search-clear", "×");
  clearBtn.type = "button";
  clearBtn.hidden = true;
  clearBtn.setAttribute("aria-label", "Clear search");
  var status = el("p", "skill-search-status");
  status.setAttribute("role", "status");
  [searchLabel, searchIcon, input, clearBtn, status].forEach(function (n) { searchBox.appendChild(n); });
  head.appendChild(searchBox);

  // The legend: one button per clade.
  var legend = el("ul", "tree-legend");
  legend.setAttribute("aria-label", "Areas");
  areas.forEach(function (a) {
    var btn = el("button", "tree-key");
    btn.type = "button";
    btn.style.setProperty("--g", a.color);
    btn.setAttribute("aria-pressed", "false");
    btn.appendChild(el("span", "key-swatch"));
    var text = el("span", "key-text");
    text.appendChild(el("span", "key-name", a.name));
    text.appendChild(el("span", "key-branches", a.branches.map(function (b) { return b.name; }).join(", ")));
    btn.appendChild(text);
    var count = el("span", "key-count", String(a.leaves.length));
    count.appendChild(el("span", "visually-hidden", " skills"));
    btn.appendChild(count);
    btn.addEventListener("pointerenter", function (e) {
      if (e.pointerType === "mouse") setHover({ node: a });
    });
    btn.addEventListener("pointerleave", function (e) {
      if (e.pointerType === "mouse") setHover(null);
    });
    btn.addEventListener("focus", function () {
      var keyboard = true;
      try { keyboard = btn.matches(":focus-visible"); } catch (err) {}
      if (keyboard) setHover({ node: a });
    });
    btn.addEventListener("blur", function () { setHover(null); });
    btn.addEventListener("click", function () {
      pinned = pinned && pinned.node === a ? null : { node: a };
      paint();
    });
    a.key = btn;
    var li = el("li");
    li.appendChild(btn);
    legend.appendChild(li);
  });

  // The tree, with a readout in the ring's hole.
  var stage = el("div", "tree-stage");
  stage.tabIndex = 0;
  stage.setAttribute("role", "group");
  stage.setAttribute("aria-label", "Skill tree, " + total + " skills. Use the arrow keys to step through them.");
  var svg = s("svg", { class: "tree-svg", "aria-hidden": "true", focusable: "false" }, stage);
  var readout = el("div", "tree-readout");
  readout.setAttribute("aria-live", "polite");
  stage.appendChild(readout);

  // The same tree as a list: read by screen readers, and shown on phones.
  var list = el("div", "tree-list");
  areas.forEach(function (a, ai) {
    var section = el("section", "tl-clade");
    section.style.setProperty("--g", a.color);
    var h4 = el("h4", "tl-name", a.name);
    h4.id = "tl-clade-" + (ai + 1);
    section.setAttribute("aria-labelledby", h4.id);
    var count = el("span", "tl-count", String(a.leaves.length));
    count.appendChild(el("span", "visually-hidden", " skills"));
    h4.appendChild(document.createTextNode(" "));
    h4.appendChild(count);
    section.appendChild(h4);
    var ul = el("ul", "tl-branches");
    a.branches.forEach(function (b) {
      var bli = el("li", "tl-branch");
      bli.appendChild(el("p", "tl-branch-name", b.name));
      var lv = el("ul", "tl-leaves");
      b.leaves.forEach(function (l) {
        var item = el("li", "locus", l.name);
        item.setAttribute("data-skill", l.name);
        l.li = item;
        lv.appendChild(item);
      });
      bli.appendChild(lv);
      ul.appendChild(bli);
    });
    section.appendChild(ul);
    a.section = section;
    list.appendChild(section);
  });

  var caption = el("figcaption", "tree-caption");
  caption.appendChild(el("strong", "", "Figure 2b."));
  caption.appendChild(document.createTextNode(
    " Every skill as a circular tree, drawn like a phylogeny: each colored clade is one area, its branches group related tools, and each leaf is one skill. Pick any leaf or branch to trace it back to the root; search lights up the matching leaves."
  ));

  host.textContent = "";
  host.classList.add("skilltree");
  [head, legend, stage, list, caption].forEach(function (n) { host.appendChild(n); });

  // ------------------------------------------------------------- drawing
  var mode = null;
  var gLeaves = null, rootG = null, body = null, clipCircle = null;
  var grow = reduceMotion || !("IntersectionObserver" in window) ? "done" : "waiting";
  var clipR = R0 - 6;

  function render() {
    var compact = mode === "compact";
    var outer = compact ? COMPACT_R : ROUT;
    var span = compact ? COMPACT_R + 8 : 500;
    svg.textContent = "";
    svg.setAttribute("viewBox", [C - span, C - span, 2 * span, 2 * span].join(" "));
    readout.style.width = f(((2 * R0 * 0.8) / (2 * span)) * 100) + "%";

    var defs = s("defs", {}, svg);
    body = s("g", {}, svg);
    clipCircle = null;
    if (grow !== "done") {
      var clip = s("clipPath", { id: "tree-grow" }, defs);
      clipCircle = s("circle", { cx: C, cy: C, r: f(clipR) }, clip);
      body.setAttribute("clip-path", "url(#tree-grow)");
    }
    var gWedges = s("g", { class: "tree-wedges" }, body);
    var gEdges = s("g", { class: "tree-edges" }, body);
    var gStrip = s("g", { class: "tree-strip" }, body);
    gLeaves = s("g", { class: "tree-leaves" }, body);

    areas.forEach(function (a) {
      var pad = GAP_AREA * 0.32;
      var a0 = angleOf(a.leaves[0].slot - 0.5 - pad);
      var a1 = angleOf(a.leaves[a.leaves.length - 1].slot + 0.5 + pad);
      a.wedge = s("path", { d: sector(R1 - 22, outer, a0, a1), class: "wedge", style: "--g:" + a.color }, gWedges);
      a.edge = s("path", { d: edgePath(a), class: "edge edge-area", style: "--g:" + a.color }, gEdges);
      a.branches.forEach(function (b, k) {
        b.edge = s("path", { d: edgePath(b), class: "edge", style: "--g:" + a.color }, gEdges);
        var b0 = angleOf(b.leaves[0].slot - 0.42);
        var b1 = angleOf(b.leaves[b.leaves.length - 1].slot + 0.42);
        b.strip = s("path", { d: sector(RS0, compact ? RS1 + 7 : RS1, b0, b1), class: "strip" + (k % 2 ? " alt" : ""), style: "--g:" + a.color }, gStrip);
      });
    });
    leaves.forEach(function (l) {
      l.edge = s("path", { d: edgePath(l), class: "edge edge-leaf", style: "--g:" + l.area.color }, gEdges);
      var g = s("g", { class: "leaf locus", "data-skill": l.name, style: "--g:" + l.area.color }, gLeaves);
      var tip = pt(RT, l.a);
      s("circle", { cx: f(tip[0]), cy: f(tip[1]), r: compact ? 5.2 : 3.4, class: "tip" }, g);
      l.text = null;
      if (!compact) {
        var turn = ((l.a % 360) + 360) % 360;
        var left = turn > 90 && turn < 270;
        var t = s("text", {
          transform: "translate(" + C + " " + C + ") rotate(" + f(l.a) + ") translate(" + RL + " 0)" + (left ? " rotate(180)" : ""),
          "text-anchor": left ? "end" : "start",
          dy: "0.34em",
        }, g);
        t.textContent = l.label;
        l.text = t;
      }
      l.g = g;
    });

    // The root: a short stem into the hole, where the readout sits.
    rootG = s("g", { class: "tree-root" }, body);
    var at = pt(R0, root.a), inner = pt(R0 - 18, root.a);
    s("line", { x1: f(at[0]), y1: f(at[1]), x2: f(inner[0]), y2: f(inner[1]) }, rootG);
    s("circle", { cx: f(at[0]), cy: f(at[1]), r: compact ? 5.5 : 4.2 }, rootG);

    paint();
    var evt;
    try {
      evt = new CustomEvent("skills:drawn");
    } catch (err) {
      evt = document.createEvent("Event");
      evt.initEvent("skills:drawn", false, false);
    }
    host.dispatchEvent(evt);
  }

  // Names are sized to read at about 13px, as long as the longest still
  // fits inside the circle and neighbours don't touch.
  var emMax = 0;
  function measure() {
    if (mode !== "full" || !gLeaves) return;
    gLeaves.style.fontSize = "16px";
    emMax = 0;
    leaves.forEach(function (l) {
      if (l.text) emMax = Math.max(emMax, l.text.getComputedTextLength() / 16);
    });
  }
  function sizeLabels() {
    if (mode !== "full" || !gLeaves) return;
    var w = svg.getBoundingClientRect().width;
    if (!w) return;
    var want = (13 * 1000) / w;
    var fit = emMax ? (ROUT - 2 - RL) / emMax : want;
    var room = (RL * ((360 / SLOTS) * Math.PI)) / 180 / LEADING;
    gLeaves.style.fontSize = f(Math.max(11, Math.min(want, fit, room))) + "px";
  }

  function layout() {
    var w = host.clientWidth;
    if (!w) return;
    var next = w < 680 ? "compact" : "full";
    host.classList.toggle("is-wide", w >= 1080);
    host.classList.toggle("is-compact", next === "compact");
    if (next !== mode) {
      mode = next;
      render();
      measure();
    }
    sizeLabels();
  }

  // The tree grows out from the root the first time it's on screen.
  function startGrow() {
    if (grow !== "waiting") return;
    grow = "running";
    var t0 = 0, from = clipR, to = 520;
    function frame(now) {
      if (grow !== "running") return;
      if (!t0) t0 = now;
      var k = Math.min(1, (now - t0) / 1300);
      clipR = from + (to - from) * (1 - Math.pow(1 - k, 3));
      if (clipCircle) clipCircle.setAttribute("r", f(clipR));
      if (k < 1) requestAnimationFrame(frame);
      else finishGrow();
    }
    requestAnimationFrame(frame);
  }
  function finishGrow() {
    grow = "done";
    if (body) body.removeAttribute("clip-path");
    clipCircle = null;
  }
  if (grow === "waiting") {
    new IntersectionObserver(function (entries, obs) {
      if (entries[0].isIntersecting) {
        obs.disconnect();
        startGrow();
      }
    }, { threshold: 0.3 }).observe(stage);
    window.addEventListener("beforeprint", finishGrow);
  }

  // ---------------------------------------------------------- highlights
  var hover = null, pinned = null, hits = null, mark = 0;

  function same(a, b) {
    return a === b || (!!a && !!b && a.node === b.node);
  }
  function climb(n, m) {
    while (n && n.kind !== "root") {
      n.mark = m;
      n = n.parent;
    }
  }
  function collect(sel, m) {
    if (sel.node.kind === "leaf") climb(sel.node, m);
    else sel.node.leaves.forEach(function (l) { climb(l, m); });
  }

  function paint() {
    var sel = hover || pinned;
    mark++;
    if (sel) collect(sel, mark);
    else if (hits) hits.forEach(function (l) { climb(l, mark); });
    var lit = !!sel || !!hits;
    svg.classList.toggle("dim", lit);
    if (rootG) rootG.classList.toggle("hl", lit);
    var selArea = sel ? (sel.node.kind === "area" ? sel.node : sel.node.area) : null;

    areas.forEach(function (a) {
      if (a.edge) a.edge.classList.toggle("hl", a.mark === mark);
      if (a.wedge) a.wedge.classList.toggle("hl", a === selArea);
      a.key.classList.toggle("on", a === selArea);
      a.key.setAttribute("aria-pressed", String(!!pinned && pinned.node === a));
      var anyHit = !hits || a.leaves.some(function (l) { return hits.indexOf(l) >= 0; });
      a.section.classList.toggle("dimmed", !anyHit);
    });
    branches.forEach(function (b) {
      if (b.edge) b.edge.classList.toggle("hl", b.mark === mark);
      if (b.strip) b.strip.classList.toggle("hl", b.mark === mark);
    });
    leaves.forEach(function (l) {
      var on = l.mark === mark;
      var hit = !!hits && hits.indexOf(l) >= 0;
      if (l.edge) l.edge.classList.toggle("hl", on);
      if (l.g) {
        l.g.classList.toggle("hl", on);
        l.g.classList.toggle("match", hit);
        l.g.classList.toggle("picked", !!sel && sel.node === l);
      }
      l.li.classList.toggle("match", hit);
      l.li.classList.toggle("dimmed", !!hits && !hit);
      l.li.classList.toggle("picked", !!sel && sel.node === l);
    });
    say(sel);
  }

  function say(sel) {
    readout.textContent = "";
    if (!sel) {
      var hint = hits && hits.length
        ? (hits.length === 1 ? "1 skill matches." : hits.length + " skills match.")
        : touchFirst ? "Tap a skill to trace it back to the root." : "Point at a skill to trace it back to the root.";
      readout.appendChild(el("p", "readout-hint", hint));
      return;
    }
    var n = sel.node;
    var area = n.kind === "area" ? n : n.area;
    readout.style.setProperty("--g", area.color);
    readout.appendChild(el("span", "readout-swatch"));
    readout.appendChild(el("p", "readout-name", n.name));
    var path = n.kind === "leaf"
      ? area.name + " › " + n.branch.name
      : n.kind === "branch"
        ? n.leaves.length + (n.leaves.length === 1 ? " skill in " : " skills in ") + area.name
        : n.leaves.length + " skills in " + n.branches.length + (n.branches.length === 1 ? " branch" : " branches");
    readout.appendChild(el("p", "readout-path", path));
    if (n.kind === "leaf") {
      var on = mapLines(n.name);
      if (on.length) {
        readout.appendChild(el("p", "readout-map", "A stop on the " + joinNames(on) + (on.length > 1 ? " lines" : " line") + " in Figure 2a"));
      }
    }
  }

  function setHover(sel) {
    if (same(sel, hover)) return;
    hover = sel;
    paint();
  }

  // Pointing: the ring a pointer is in says what it picks. Leaves and their
  // names on the outside, branches in the middle, clades near the root.
  function pick(e) {
    var m = svg.getScreenCTM();
    if (!m) return null;
    var p = svg.createSVGPoint();
    p.x = e.clientX;
    p.y = e.clientY;
    p = p.matrixTransform(m.inverse());
    var dx = p.x - C, dy = p.y - C;
    var r = Math.sqrt(dx * dx + dy * dy);
    var outer = mode === "compact" ? COMPACT_R + 8 : ROUT + 4;
    if (r < R0 - 12 || r > outer) return null;
    var a = (Math.atan2(dy, dx) * 180) / Math.PI;
    var slot = (((((a - START) % 360) + 360) % 360) / 360) * SLOTS;
    if (r >= R2 + 12) {
      var best = null, bestD = 0.8;
      leaves.forEach(function (l) {
        var d = Math.abs(l.slot - slot);
        if (d < bestD) {
          bestD = d;
          best = l;
        }
      });
      return best ? { node: best } : null;
    }
    var nodes = r >= R1 + 10 ? branches : areas;
    var pad = (nodes === branches ? GAP_BRANCH : GAP_AREA) / 2;
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (slot >= n.leaves[0].slot - 0.5 - pad && slot <= n.leaves[n.leaves.length - 1].slot + 0.5 + pad) return { node: n };
    }
    return null;
  }

  stage.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse") return;
    var sel = pick(e);
    stage.classList.toggle("pointing", !!sel);
    setHover(sel);
  });
  stage.addEventListener("pointerleave", function () {
    stage.classList.remove("pointing");
    setHover(null);
  });
  var down = null;
  stage.addEventListener("pointerdown", function (e) {
    down = { x: e.clientX, y: e.clientY };
  });
  stage.addEventListener("pointercancel", function () {
    down = null;
  });
  stage.addEventListener("pointerup", function (e) {
    if (!down || Math.abs(e.clientX - down.x) > 10 || Math.abs(e.clientY - down.y) > 10) {
      down = null;
      return;
    }
    down = null;
    var sel = pick(e);
    pinned = sel && !same(sel, pinned) ? sel : null;
    if (e.pointerType !== "mouse") hover = null;
    paint();
  });
  stage.addEventListener("keydown", function (e) {
    var cur = pinned && pinned.node.kind === "leaf" ? pinned.node.i : -1;
    var next;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = cur < 0 ? 0 : (cur + 1) % total;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = cur < 0 ? total - 1 : (cur - 1 + total) % total;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = total - 1;
    else if (e.key === "Escape" && pinned) {
      e.preventDefault();
      pinned = null;
      paint();
      return;
    } else return;
    e.preventDefault();
    hover = null;
    pinned = { node: leaves[next] };
    paint();
  });

  // ---------------------------------------------------------------- search
  function runSearch() {
    var raw = input.value.trim();
    var q = raw.toLowerCase();
    clearBtn.hidden = !q;
    hits = q
      ? leaves.filter(function (l) {
          return l.name.toLowerCase().indexOf(q) >= 0 || l.branch.name.toLowerCase().indexOf(q) >= 0;
        })
      : null;
    if (!q) status.textContent = "";
    else if (hits.length) status.textContent = hits.length === 1 ? "1 skill matches." : hits.length + " skills match.";
    else status.textContent = "No skills match “" + raw + "”. Try a tool name, like Scanpy or Nextflow.";
    paint();
  }
  input.addEventListener("input", runSearch);
  input.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && input.value) {
      input.value = "";
      runSearch();
    }
  });
  clearBtn.addEventListener("click", function () {
    input.value = "";
    runSearch();
    input.focus();
  });

  // ----------------------------------------------------------------- start
  layout();
  if (window.ResizeObserver) {
    var lastW = 0;
    new ResizeObserver(function () {
      var w = host.clientWidth;
      if (w === lastW) return;
      lastW = w;
      layout();
    }).observe(host);
  } else {
    window.addEventListener("resize", layout);
  }
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      measure();
      sizeLabels();
    });
  }
})();
