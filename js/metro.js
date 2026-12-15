/* Figure 2a: my skills as a transit map (skillMap in js/data.js), running
   live like a pipeline. Each line is one kind of data and each stop a tool
   it passes through, in order. Samples flow along every line; at each stop
   a sample waits while the tool "runs" (a spinning ring), and finished
   samples pulse at the end of the line. A log underneath reads like
   Nextflow's. It runs only while on screen, can be paused, and stays still
   for visitors who ask for reduced motion.
   Pointing at a line, tapping it or using the buttons above the map picks
   it: the other lines fade, its stops light up, and the caption says what
   the line is. Pointing at a stop says what that tool does. */
(function () {
  "use strict";

  var data = window.PORTFOLIO || {};
  var lines = data.skillMap || [];
  var fig = document.getElementById("metro");
  if (!fig) return;
  if (!lines.length) {
    fig.hidden = true;
    return;
  }

  var NS = "http://www.w3.org/2000/svg";
  var svg = document.getElementById("metro-svg");
  var mapBox = fig.querySelector(".metro-map");
  var keyList = document.getElementById("metro-key");
  var route = document.getElementById("metro-route");
  var caption = document.getElementById("metro-caption");
  var tip = document.createElement("span");
  tip.className = "metro-tip";
  tip.hidden = true;
  tip.setAttribute("aria-hidden", "true");
  mapBox.appendChild(tip);
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function s(tag, attrs, parent) {
    var node = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (attrs[k] !== undefined && attrs[k] !== null) node.setAttribute(k, attrs[k]);
    });
    if (parent) parent.appendChild(node);
    return node;
  }
  function h(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }
  function f(v) {
    return Math.round(v * 10) / 10;
  }

  // Layout, in viewBox units. Lines run left to right, one row each.
  var W = 1000, ROW = 80, TOP = 62, TRACK = 5;
  var X_FROM = 150, X0 = 214, X1 = 790, X_TO = 886;
  var H = TOP + (lines.length - 1) * ROW + 30;
  svg.setAttribute("viewBox", "0 0 " + W + " " + H);

  var cols = Math.max(2, Math.max.apply(null, lines.map(function (l) { return l.stops.length; })));
  function colX(c) {
    return X0 + (c * (X1 - X0)) / (cols - 1);
  }

  var L = lines.map(function (line, i) {
    return { line: line, i: i, y: TOP + i * ROW, color: line.color || "#5d5878", k: 0, fork: 0, merge: 0 };
  });

  // Neighbouring lines that start with the same stops run together until
  // they fork; neighbours with the same result meet again at the end.
  for (var i = 0; i < L.length - 1; i++) {
    var a = L[i], b = L[i + 1];
    if (a.fork || a.merge) continue;
    var k = 0;
    while (k < a.line.stops.length && k < b.line.stops.length && a.line.stops[k][0] === b.line.stops[k][0]) k++;
    var sameEnd = !!a.line.to && a.line.to === b.line.to;
    if (!k && !sameEnd) continue;
    var mid = (a.y + b.y) / 2;
    if (k) {
      a.k = b.k = k;
      a.fork = -1;
      b.fork = 1;
      a.mid = b.mid = mid;
    }
    if (sameEnd) {
      a.merge = -1;
      b.merge = 1;
      a.mid2 = b.mid2 = mid;
    }
  }

  // Where each line's stops sit and the corners its track turns.
  L.forEach(function (o) {
    var m = o.line.stops.length, k = o.k;
    o.stops = o.line.stops.map(function (st, j) {
      var c = j < k ? j : k + ((j - k) * (cols - 1 - k)) / Math.max(1, m - 1 - k);
      if (m === 1 && !k) c = (cols - 1) / 2;
      return {
        name: st[0],
        note: st[1] || "",
        x: colX(c),
        y: j < k ? o.mid + o.fork * TRACK : o.y,
        shared: j < k,
        lines: j < k ? [o.i, o.i + (o.fork < 0 ? 1 : -1)].sort(function (p, q) { return p - q; }) : [o.i],
      };
    });
    o.startY = o.fork ? o.mid + o.fork * TRACK : o.y;
    o.endY = o.merge ? o.mid2 + o.merge * TRACK : o.y;
    var pts = [[X_FROM, o.startY]];
    if (o.fork && k < m) {
      var xm = (o.stops[k - 1].x + o.stops[k].x) / 2;
      var d = Math.abs(o.y - o.startY);
      pts.push([xm - d / 2, o.startY], [xm + d / 2, o.y]);
    }
    if (o.merge) {
      var d2 = Math.abs(o.y - o.endY);
      var xs = X_TO - 14 - d2;
      pts.push([xs, o.y], [xs + d2, o.endY]);
    }
    pts.push([X_TO, o.endY]);
    o.d = rounded(pts, 14);
  });

  // A path through the points with rounded corners.
  function rounded(pts, r) {
    var d = "M" + f(pts[0][0]) + " " + f(pts[0][1]);
    for (var i = 1; i < pts.length - 1; i++) {
      var p0 = pts[i - 1], p1 = pts[i], p2 = pts[i + 1];
      var v1x = p1[0] - p0[0], v1y = p1[1] - p0[1], v2x = p2[0] - p1[0], v2y = p2[1] - p1[1];
      var l1 = Math.sqrt(v1x * v1x + v1y * v1y), l2 = Math.sqrt(v2x * v2x + v2y * v2y);
      var rr = Math.min(r, l1 / 2, l2 / 2);
      d += " L" + f(p1[0] - (v1x / l1) * rr) + " " + f(p1[1] - (v1y / l1) * rr);
      d += " Q" + f(p1[0]) + " " + f(p1[1]) + " " + f(p1[0] + (v2x / l2) * rr) + " " + f(p1[1] + (v2y / l2) * rr);
    }
    var last = pts[pts.length - 1];
    return d + " L" + f(last[0]) + " " + f(last[1]);
  }

  // Long labels go on two lines, split at the space nearest the middle.
  function wrap(str) {
    if (str.length <= 12 || str.indexOf(" ") < 0) return [str];
    var best = -1, half = str.length / 2;
    for (var i = 0; i < str.length; i++) {
      if (str[i] === " " && (best < 0 || Math.abs(i - half) < Math.abs(best - half))) best = i;
    }
    return [str.slice(0, best), str.slice(best + 1)];
  }

  var LH = 16;
  // `y` is the baseline of the last line, or the middle of the block if `middle`.
  function label(parent, str, x, y, anchor, cls, middle) {
    var parts = wrap(str);
    var first = middle ? y + 4.6 - ((parts.length - 1) * LH) / 2 : y - (parts.length - 1) * LH;
    var t = s("text", { x: f(x), y: f(first), "text-anchor": anchor, class: cls }, parent);
    parts.forEach(function (p, i) {
      var ts = s("tspan", { x: f(x), dy: i ? LH : 0 }, t);
      ts.textContent = p;
    });
    return t;
  }

  // Draw. Order matters: lines under stops, then running rings, samples and labels.
  var gEnds = s("g", { class: "metro-ends" }, svg);
  var gLines = s("g", { class: "metro-lines" }, svg);
  var gStops = s("g", { class: "metro-stops" }, svg);
  var gSpin = s("g", { class: "metro-spin", "aria-hidden": "true" }, svg);
  var gPackets = s("g", { class: "metro-packets", "aria-hidden": "true" }, svg);
  var gLabels = s("g", { class: "metro-labels", "aria-hidden": "true" }, svg);
  // Invisible, wider targets on top of everything, stops above lines.
  var gHits = s("g", { class: "metro-hits" }, svg);
  var gStopHits = s("g", { class: "metro-hits" }, svg);

  var stopRecords = [];
  var endRecords = [];

  L.forEach(function (o) {
    o.g = s("g", { class: "mline", style: "--c:" + o.color }, gLines);
    s("path", { d: o.d, class: "casing" }, o.g);
    o.path = s("path", { d: o.d, class: "track" }, o.g);
    s("path", { d: o.d, class: "line-hit", "data-line": o.i }, gHits);

    // Start: one bar for a pair that starts together, otherwise one per line.
    if (o.fork <= 0) {
      var y0 = o.fork ? o.mid - TRACK : o.y, y1 = o.fork ? o.mid + TRACK : o.y;
      var from = o.fork ? sharedName(o.line.from, L[o.i + 1].line.from) : o.line.from;
      endRecords.push(end(X_FROM, y0, y1, from, "end", o.fork ? [o.i, o.i + 1] : [o.i]));
    }
    if (o.merge <= 0) {
      var e0 = o.merge ? o.mid2 - TRACK : o.y, e1 = o.merge ? o.mid2 + TRACK : o.y;
      var finish = end(X_TO, e0, e1, o.line.to, "start", o.merge ? [o.i, o.i + 1] : [o.i]);
      endRecords.push(finish);
      o.finish = finish;
      if (o.merge) L[o.i + 1].finish = finish;
    }

    o.stops.forEach(function (st, j) {
      // A stop shared by two lines is drawn once, as an interchange.
      if (st.shared && o.fork > 0) {
        st.rec = L[o.i - 1].stops[j].rec;
        return;
      }
      var node, top;
      if (st.shared) {
        node = s("rect", { x: f(st.x - 8), y: f(o.mid - TRACK - 10), width: 16, height: 2 * TRACK + 20, rx: 8, class: "stop xchg" }, gStops);
        top = o.mid - TRACK - 10;
      } else {
        node = s("circle", { cx: f(st.x), cy: f(st.y), r: 6.5, class: "stop", style: "--c:" + o.color }, gStops);
        top = st.y - 6.5;
      }
      var cy = st.shared ? o.mid : st.y;
      var hit = s("circle", { cx: f(st.x), cy: f(cy), r: 16, class: "stop-hit", "data-stop": stopRecords.length }, gStopHits);
      var text = label(gLabels, st.name, st.x, top - 9, "middle", "mlabel");
      var spinR = st.shared ? 19 : 11.5;
      var spin = s("circle", { cx: f(st.x), cy: f(cy), r: spinR, class: "stop-spin", style: "--c:" + o.color }, gSpin);
      var rec = { name: st.name, note: st.note, x: st.x, y: cy, top: top, lines: st.lines, node: node, label: text, hit: hit, spin: spin, spinR: spinR, busy: 0 };
      stopRecords.push(rec);
      st.rec = rec;
    });
  });

  function sharedName(a, b) {
    return !b || a === b ? a : a + " / " + b;
  }

  function end(x, y0, y1, name, anchor, lineIdx) {
    var g = s("g", { class: "mend" }, gEnds);
    s("circle", { cx: f(x), cy: f((y0 + y1) / 2), r: 9, class: "pulse" }, g);
    s("rect", { x: f(x - 4), y: f(y0 - 10), width: 8, height: f(y1 - y0 + 20), rx: 4, class: "bar" }, g);
    var t = label(gLabels, name || "", anchor === "end" ? x - 14 : x + 14, (y0 + y1) / 2, anchor, "mlabel " + (anchor === "end" ? "from" : "to"), true);
    return { g: g, label: t, lines: lineIdx, start: anchor === "end" };
  }


  // How far along its track each stop sits, so samples know where to stop:
  // a coarse pass along the path, then a fine one near the closest point.
  L.forEach(function (o) {
    o.total = o.path.getTotalLength();
    var STEP = 12, n = Math.ceil(o.total / STEP), samples = [];
    for (var q = 0; q <= n; q++) {
      var len = Math.min(o.total, q * STEP), p = o.path.getPointAtLength(len);
      samples.push([p.x, p.y, len]);
    }
    o.stops.forEach(function (st) {
      var best = Infinity, at = 0;
      samples.forEach(function (sp) {
        var dx = sp[0] - st.x, dy = sp[1] - st.y, dd = dx * dx + dy * dy;
        if (dd < best) {
          best = dd;
          at = sp[2];
        }
      });
      for (var l = Math.max(0, at - STEP); l <= Math.min(o.total, at + STEP); l += 1) {
        var p = o.path.getPointAtLength(l), dx = p.x - st.x, dy = p.y - st.y, dd = dx * dx + dy * dy;
        if (dd < best) {
          best = dd;
          at = l;
        }
      }
      st.len = at;
    });
  });

  // Buttons above the map, one per line.
  var chips = L.map(function (o) {
    var btn = h("button", "line-chip");
    btn.type = "button";
    btn.style.setProperty("--c", o.color);
    btn.setAttribute("aria-pressed", "false");
    btn.appendChild(h("span", "swatch"));
    btn.appendChild(document.createTextNode(o.line.name));
    var li = h("li");
    li.appendChild(btn);
    keyList.appendChild(li);
    btn.addEventListener("pointerenter", function (e) {
      if (e.pointerType === "mouse") setHover(o.i);
    });
    btn.addEventListener("pointerleave", function (e) {
      if (e.pointerType === "mouse") setHover(null);
    });
    btn.addEventListener("focus", function () {
      var keyboard = true;
      try { keyboard = btn.matches(":focus-visible"); } catch (err) {}
      if (keyboard) setHover(o.i);
    });
    btn.addEventListener("blur", function () {
      setHover(null);
    });
    btn.addEventListener("click", function () {
      pinned = pinned === o.i ? null : o.i;
      update();
    });
    return btn;
  });

  // Skills in the network below the map (Figure 2b) that name a stop light
  // up with its line. They're looked up each time the line changes.
  function words(str) {
    return String(str).toLowerCase().split(/[\s,()\/]+/).filter(Boolean);
  }
  var linesOf = {};
  function skillLines(name) {
    if (linesOf[name]) return linesOf[name];
    var w = words(name);
    var on = [];
    L.forEach(function (o) {
      var hit = o.stops.some(function (st) {
        return words(st.name).every(function (x) { return w.indexOf(x) >= 0; });
      });
      if (hit) on.push(o.i);
    });
    return (linesOf[name] = on);
  }
  function lightSkills(o) {
    var found = document.querySelectorAll("#skill-list .locus");
    Array.prototype.forEach.call(found, function (node) {
      var on = !!o && skillLines(node.getAttribute("data-skill") || node.textContent).indexOf(o.i) >= 0;
      node.classList.toggle("on", on);
      if (on) node.style.setProperty("--c", o.color);
    });
  }
  var skillHost = document.getElementById("skill-list");
  if (skillHost) {
    skillHost.addEventListener("skills:drawn", function () {
      lightSkills(active === null ? null : L[active]);
    });
  }

  // State: the line under the pointer (or focused), and the one picked.
  var hover = null, pinned = null, active = null, raf = 0;
  // On narrow screens the map has no labels, so one line always rests
  // picked, with its stops listed under the map. Tapping elsewhere doesn't
  // clear it, so the list never folds away under someone's thumb.
  var resting = null;
  function narrow() {
    var cs = getComputedStyle(fig);
    var inner = fig.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    return inner > 0 && inner < 680;
  }

  // Leaving a line waits a moment, so passing over a gap (or moving from a
  // button to the map) doesn't flicker the highlight.
  var clearTimer = 0;
  function setHover(i) {
    clearTimeout(clearTimer);
    if (i === null) {
      if (hover === null) return;
      clearTimer = setTimeout(function () {
        hover = null;
        update();
      }, 160);
      return;
    }
    hover = i;
    update();
  }

  // For the page search (js/blast.js): bring the map into view with a line picked.
  window.metroMap = {
    pick: function (i) {
      if (!L[i]) return;
      fig.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
      pinned = i;
      update();
    },
  };

  function update() {
    var next = hover !== null ? hover : pinned !== null ? pinned : resting;
    chips.forEach(function (c, i) { c.setAttribute("aria-pressed", String(pinned === i)); });
    if (next === active) return;
    active = next;
    var o = active === null ? null : L[active];

    fig.classList.toggle("is-active", !!o);
    L.forEach(function (x) { x.g.classList.toggle("on", x === o); });
    chips.forEach(function (c, i) { c.classList.toggle("on", active === i); });
    stopRecords.forEach(function (r) {
      var on = !!o && r.lines.indexOf(active) >= 0;
      r.node.classList.toggle("on", on);
      r.label.classList.toggle("on", on);
      r.spin.classList.toggle("off", !!o && !on);
      r.node.classList.remove("lit");
      r.label.classList.remove("lit");
      if (on && r.node.classList.contains("xchg")) r.node.style.setProperty("--c", o.color);
    });
    endRecords.forEach(function (r) {
      var on = !!o && r.lines.indexOf(active) >= 0;
      r.g.classList.toggle("on", on);
      r.label.classList.toggle("on", on);
      r.g.classList.remove("arrived");
    });
    lightSkills(o);
    L.forEach(function (x) { x.pg.classList.toggle("on", x === o); });
    if (o) o.stops.forEach(function (st) { light(st.rec); });
    setCaption(o);
    setRoute(o);
  }

  function light(r) {
    r.node.classList.add("lit");
    r.label.classList.add("lit");
  }

  // ------------------------------------------------------------ live flow
  var SPEED = 0.085; // image units per ms
  var logBox = document.getElementById("metro-log");
  var liveBox = document.getElementById("metro-live");
  var liveText = document.getElementById("metro-live-text");
  var pauseBtn = document.getElementById("metro-pause");

  L.forEach(function (o, i) {
    o.pg = s("g", { class: "pline", style: "--c:" + o.color }, gPackets);
    o.packets = [];
    o.spawnIn = 400 + i * 380;
    var spec = o.line.samples || {};
    o.sampleName = spec.name || "sample";
    o.sampleCount = spec.count || 48;
  });

  function processName(name) {
    return String(name).toUpperCase().replace(/[^A-Z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  }
  function taskHash() {
    var h = ("0000000" + Math.floor(Math.random() * 0xffffffff).toString(16)).slice(-8);
    return h.slice(0, 2) + "/" + h.slice(2);
  }

  function place(o, p) {
    var at = o.path.getPointAtLength(p.s);
    var ahead = o.path.getPointAtLength(Math.min(o.total, p.s + 1));
    var back = o.path.getPointAtLength(Math.max(0, p.s - 1));
    var angle = (Math.atan2(ahead.y - back.y, ahead.x - back.x) * 180) / Math.PI;
    p.el.setAttribute("transform", "translate(" + f(at.x) + " " + f(at.y) + ") rotate(" + f(angle) + ")" + (ps > 1 ? " scale(" + ps.toFixed(2) + ")" : ""));
    p.el.style.opacity = Math.min(1, p.s / 18).toFixed(2);
  }

  function spawn(o, at) {
    var n = 1 + Math.floor(Math.random() * o.sampleCount);
    var digits = Math.max(2, String(o.sampleCount).length);
    var p = {
      el: s("rect", { x: -8, y: -4.75, width: 16, height: 9.5, rx: 4.75, class: "packet" }, o.pg),
      s: at || 0,
      k: 0,
      wait: 0,
      id: o.sampleName + "_" + ("000" + n).slice(-digits),
    };
    while (p.k < o.stops.length && o.stops[p.k].len <= p.s) p.k++;
    o.packets.push(p);
    place(o, p);
  }

  function busy(rec, o, change) {
    rec.busy = Math.max(0, rec.busy + change);
    if (change > 0) rec.spin.style.setProperty("--c", o.color);
    rec.spin.classList.toggle("on", rec.busy > 0);
    rec.node.classList.toggle("busy", rec.busy > 0);
    if (rec.routeItem) rec.routeItem.classList.toggle("busy", rec.busy > 0);
  }

  // The log shows the latest finished task about once a second.
  var pendingLog = null, logTimer = 0;
  function log(o, stopName, sample) {
    if (active !== null && L[active] !== o) return; // a picked line logs only its own tasks
    pendingLog = { o: o, name: stopName, id: sample };
    if (logTimer || !logBox) return;
    logTimer = setTimeout(function () {
      logTimer = 0;
      if (!pendingLog) return;
      var e = pendingLog;
      pendingLog = null;
      var row = h("p", "log-row");
      row.appendChild(h("span", "log-hash", "[" + taskHash() + "]"));
      var proc = h("span", "log-proc", processName(e.name));
      proc.style.setProperty("--c", e.o.color);
      row.appendChild(proc);
      row.appendChild(h("span", "log-sample", "(" + e.id + ")"));
      row.appendChild(h("span", "log-ok", "\u2714"));
      logBox.appendChild(row);
      while (logBox.children.length > 3) logBox.removeChild(logBox.firstChild);
    }, 900);
  }

  function arrive(o) {
    var g = o.finish && o.finish.g;
    if (!g) return;
    g.style.setProperty("--c", o.color);
    g.classList.remove("arrived");
    g.getBoundingClientRect();
    g.classList.add("arrived");
    var last = active !== null && L[active] === o && route.lastChild;
    if (last) {
      last.classList.remove("arrived");
      last.getBoundingClientRect();
      last.classList.add("arrived");
    }
  }

  function step(dt) {
    L.forEach(function (o) {
      o.spawnIn -= dt;
      if (o.spawnIn <= 0) {
        spawn(o, 0);
        o.spawnIn = 2300 + Math.random() * 1500;
      }
      for (var i = o.packets.length - 1; i >= 0; i--) {
        var p = o.packets[i];
        if (p.wait > 0) {
          p.wait -= dt;
          if (p.wait <= 0) {
            var done = o.stops[p.k];
            busy(done.rec, o, -1);
            log(o, done.name, p.id);
            p.k++;
          }
          continue;
        }
        p.s += SPEED * dt;
        var next = o.stops[p.k];
        if (next && p.s >= next.len) {
          p.s = next.len;
          p.wait = 420 + Math.random() * 480;
          busy(next.rec, o, 1);
        } else if (!next && p.s >= o.total) {
          o.pg.removeChild(p.el);
          o.packets.splice(i, 1);
          arrive(o);
          continue;
        }
        place(o, p);
      }
    });
  }

  // On phones the map is drawn small, so samples and running rings are
  // drawn larger to stay visible.
  var ps = 1;
  function fitScale() {
    var w = svg.getBoundingClientRect().width;
    if (!w) return;
    var next = Math.max(1, Math.min(2.2, (10 * W) / w / 16));
    if (Math.abs(next - ps) < 0.01) return;
    ps = next;
    var rs = 1 + (ps - 1) * 0.6;
    stopRecords.forEach(function (r) {
      r.spin.setAttribute("r", f(r.spinR * rs));
      r.spin.style.strokeWidth = (2.2 * rs).toFixed(2);
      r.spin.style.strokeDasharray = f(8 * rs) + " " + f(5 * rs);
    });
    L.forEach(function (o) {
      o.packets.forEach(function (p) { place(o, p); });
    });
  }
  fitScale();
  if ("ResizeObserver" in window) new ResizeObserver(fitScale).observe(svg);

  // Start with samples already part-way along, so it looks mid-run.
  var seeded = false;
  function seed() {
    if (seeded) return;
    seeded = true;
    L.forEach(function (o) {
      [0.12, 0.42, 0.72].forEach(function (share) {
        spawn(o, o.total * (share + Math.random() * 0.08));
      });
    });
  }

  var live = false, liveFrame = 0, liveLast = 0, onScreen = false, paused = false;
  function liveTick(now) {
    var dt = liveLast ? Math.min(50, now - liveLast) : 16;
    liveLast = now;
    step(dt);
    liveFrame = requestAnimationFrame(liveTick);
  }
  function liveUpdate() {
    var should = onScreen && !paused && !document.hidden && !reduceMotion;
    if (should === live) return;
    live = should;
    fig.classList.toggle("is-live", live);
    if (live) {
      seed();
      liveLast = 0;
      liveFrame = requestAnimationFrame(liveTick);
    } else {
      cancelAnimationFrame(liveFrame);
    }
  }
  function setPaused(p) {
    paused = p;
    if (pauseBtn) {
      pauseBtn.classList.toggle("is-paused", p);
      pauseBtn.querySelector(".label").textContent = p ? "Play" : "Pause";
      pauseBtn.setAttribute("aria-label", p ? "Play the pipeline" : "Pause the pipeline");
    }
    if (liveText) liveText.textContent = p ? "Paused" : "Running";
    if (liveBox) liveBox.classList.toggle("is-paused", p);
    liveUpdate();
  }
  if (reduceMotion) {
    if (liveBox) liveBox.hidden = true;
    if (logBox) logBox.hidden = true;
  } else {
    if (pauseBtn) pauseBtn.addEventListener("click", function () { setPaused(!paused); });
    document.addEventListener("visibilitychange", liveUpdate);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        onScreen = entries[0].isIntersecting;
        liveUpdate();
      }, { threshold: 0.15 }).observe(fig);
    } else {
      onScreen = true;
      liveUpdate();
    }
  }

  function setCaption(o) {
    caption.textContent = "";
    var strong = document.createElement("strong");
    if (!o) {
      strong.textContent = "Figure 2a.";
      caption.appendChild(strong);
      caption.appendChild(document.createTextNode(
        " How my tools fit together, drawn as a transit map that’s running: each line is one kind of data, and simulated samples flow through its tools in order, pausing at each while it runs. Pick a line to follow it."
      ));
      return;
    }
    strong.textContent = "Figure 2a.";
    caption.appendChild(strong);
    var name = h("span", "cap-line", o.line.name + ".");
    name.style.setProperty("--c", o.color);
    caption.appendChild(document.createTextNode(" "));
    caption.appendChild(name);
    caption.appendChild(document.createTextNode(" " + (o.line.note || "")));
  }

  // The same stops as a list: shown on narrow screens, read by screen readers everywhere.
  function setRoute(o) {
    route.textContent = "";
    route.hidden = !o;
    if (!o) {
      stopRecords.forEach(function (r) { r.routeItem = null; });
      return;
    }
    route.style.setProperty("--c", o.color);
    route.setAttribute("aria-label", o.line.name + ", stop by stop");
    function item(cls, name, note) {
      var li = h("li", cls);
      li.appendChild(h("span", "route-name", name));
      if (note) li.appendChild(h("span", "route-note", note));
      route.appendChild(li);
      return li;
    }
    stopRecords.forEach(function (r) { r.routeItem = null; });
    item("route-end", o.line.from);
    o.stops.forEach(function (st) {
      var li = item("", st.name, st.note);
      st.rec.routeItem = li;
      li.classList.toggle("busy", st.rec.busy > 0);
    });
    item("route-end", o.line.to);
  }

  // What a stop does, in a small tip above it.
  function showTip(r) {
    tip.textContent = "";
    tip.appendChild(h("strong", "", r.name));
    if (r.note) tip.appendChild(h("span", "", r.note));
    tip.hidden = false;
    var box = svg.getBoundingClientRect();
    var sx = box.width / W, sy = box.height / H;
    var x = r.x * sx;
    var below = r.top < 64;
    tip.classList.toggle("below", below);
    var tw = tip.offsetWidth;
    var left = Math.max(tw / 2 + 4, Math.min(box.width - tw / 2 - 4, x));
    tip.style.left = f(left) + "px";
    tip.style.top = f(below ? (r.y + 16) * sy : r.top * sy - 8) + "px";
    tip.style.setProperty("--ax", f(x - left) + "px");
  }

  function hideTip() {
    tip.hidden = true;
  }

  function target(e) {
    var t = e.target;
    if (!t || !t.closest) return null;
    var stop = t.closest(".stop-hit");
    if (stop) return { stop: stopRecords[+stop.getAttribute("data-stop")] };
    var line = t.closest(".line-hit");
    if (line) return { line: +line.getAttribute("data-line") };
    return null;
  }

  // For a stop on two lines, keep whichever of them is already showing.
  function lineFor(r) {
    if (active !== null && r.lines.indexOf(active) >= 0) return active;
    if (pinned !== null && r.lines.indexOf(pinned) >= 0) return pinned;
    return r.lines[0];
  }

  var lastPointer = "mouse";
  svg.addEventListener("pointerdown", function (e) {
    lastPointer = e.pointerType;
  });

  svg.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse") return;
    var t = target(e);
    if (t && t.stop) {
      showTip(t.stop);
      setHover(lineFor(t.stop));
    } else if (t) {
      hideTip();
      setHover(t.line);
    } else {
      hideTip();
      setHover(null);
    }
  });

  svg.addEventListener("pointerleave", function (e) {
    if (e.pointerType !== "mouse") return;
    hideTip();
    setHover(null);
  });

  svg.addEventListener("click", function (e) {
    var t = target(e);
    var touch = lastPointer !== "mouse";
    if (t && t.stop) {
      pinned = lineFor(t.stop);
      if (touch) showTip(t.stop);
    } else if (t) {
      if (touch) hideTip();
      pinned = pinned === t.line ? null : t.line;
    } else {
      hideTip();
      pinned = null;
    }
    if (touch) {
      clearTimeout(clearTimer);
      hover = null;
    }
    update();
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && (pinned !== null || hover !== null)) {
      clearTimeout(clearTimer);
      pinned = null;
      hover = null;
      hideTip();
      update();
    }
  });

  document.addEventListener("click", function (e) {
    if (pinned === null || fig.contains(e.target)) return;
    pinned = null;
    hideTip();
    update();
  });

  window.addEventListener("resize", hideTip);

  function settle() {
    var r = narrow() ? 0 : null;
    if (r === resting) return;
    resting = r;
    update();
  }
  setCaption(null);
  settle();
  window.addEventListener("resize", settle);
})();
