/* Figure 2a: my skills as a transit map (skillMap in js/data.js).
   Each line is one kind of data and each stop a tool it passes through, in
   order. Pointing at a line, tapping it or using the buttons above the map
   picks it: the other lines fade, a small train runs from the data to the
   result and lights each stop it passes, and the caption says what the line
   is. Pointing at a stop says what that tool does. */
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

  // Draw. Order matters: lines under stops, stops under labels, train on top.
  var gEnds = s("g", { class: "metro-ends" }, svg);
  var gLines = s("g", { class: "metro-lines" }, svg);
  var gStops = s("g", { class: "metro-stops" }, svg);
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
      endRecords.push(end(X_TO, e0, e1, o.line.to, "start", o.merge ? [o.i, o.i + 1] : [o.i]));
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
      var rec = { name: st.name, note: st.note, x: st.x, y: cy, top: top, lines: st.lines, node: node, label: text, hit: hit };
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

  var train = s("g", { class: "train", "aria-hidden": "true" });
  svg.insertBefore(train, gHits);
  s("rect", { x: -11, y: -6, width: 22, height: 12, rx: 6 }, train);

  // How far along its track each stop sits, so the train can light it.
  L.forEach(function (o) {
    o.total = o.path.getTotalLength();
    var samples = [], n = Math.ceil(o.total / 2);
    for (var q = 0; q <= n; q++) {
      var len = (q / n) * o.total, p = o.path.getPointAtLength(len);
      samples.push([p.x, p.y, len]);
    }
    o.stops.forEach(function (st) {
      var best = Infinity;
      samples.forEach(function (sp) {
        var dx = sp[0] - st.x, dy = sp[1] - st.y, dd = dx * dx + dy * dy;
        if (dd < best) {
          best = dd;
          st.len = sp[2];
        }
      });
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

  // Skill pills below the map that name a stop light up with its line.
  function words(str) {
    return String(str).toLowerCase().split(/[\s,()\/]+/).filter(Boolean);
  }
  var pills = Array.prototype.slice.call(document.querySelectorAll("#skill-list .locus")).map(function (li) {
    var w = words(li.textContent);
    var on = [];
    L.forEach(function (o) {
      var hit = o.stops.some(function (st) {
        return words(st.name).every(function (x) { return w.indexOf(x) >= 0; });
      });
      if (hit) on.push(o.i);
    });
    return { li: li, lines: on };
  });

  // State: the line under the pointer (or focused), and the one picked.
  var hover = null, pinned = null, active = null, raf = 0;

  // Leaving a line waits a moment, so passing over a gap (or moving from a
  // button to the map) doesn't restart the train.
  var clearTimer = 0;
  function setHover(i) {
    clearTimeout(clearTimer);
    if (i === null) {
      if (hover === null) return;
      clearTimer = setTimeout(function () {
        hover = null;
        update(true);
      }, 160);
      return;
    }
    hover = i;
    update(false);
  }

  // `back` is true when the pointer has just left a line: the picked line
  // comes back already lit, without another train.
  function update(back) {
    var next = hover !== null ? hover : pinned;
    chips.forEach(function (c, i) { c.setAttribute("aria-pressed", String(pinned === i)); });
    if (next === active) return;
    var returning = !!back && next !== null;
    active = next;
    var o = active === null ? null : L[active];

    fig.classList.toggle("is-active", !!o);
    L.forEach(function (x) { x.g.classList.toggle("on", x === o); });
    chips.forEach(function (c, i) { c.classList.toggle("on", active === i); });
    stopRecords.forEach(function (r) {
      var on = !!o && r.lines.indexOf(active) >= 0;
      r.node.classList.toggle("on", on);
      r.label.classList.toggle("on", on);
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
    pills.forEach(function (p) {
      var on = !!o && p.lines.indexOf(active) >= 0;
      p.li.classList.toggle("on", on);
      if (on) p.li.style.setProperty("--c", o.color);
    });
    setCaption(o);
    setRoute(o);
    run(o, returning);
  }

  function light(r) {
    r.node.classList.add("lit");
    r.label.classList.add("lit");
  }

  function arrive(o) {
    endRecords.forEach(function (r) {
      if (!r.start && r.lines.indexOf(o.i) >= 0) r.g.classList.add("arrived");
    });
  }

  // The train: from the data on the left to the result on the right.
  function run(o, instant) {
    cancelAnimationFrame(raf);
    train.classList.remove("running");
    if (!o) return;
    if (instant || reduceMotion) {
      o.stops.forEach(function (st) { light(st.rec); });
      return;
    }
    var total = o.total;
    var dur = Math.max(1500, Math.min(2400, total / 0.4));
    var t0 = null;
    train.style.setProperty("--c", o.color);
    function frame(now) {
      if (t0 === null) t0 = now;
      var p = Math.min(1, (now - t0) / dur);
      var e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      var len = e * total;
      var at = o.path.getPointAtLength(len);
      var ahead = o.path.getPointAtLength(Math.min(total, len + 1));
      var back = o.path.getPointAtLength(Math.max(0, len - 1));
      var angle = (Math.atan2(ahead.y - back.y, ahead.x - back.x) * 180) / Math.PI;
      train.setAttribute("transform", "translate(" + f(at.x) + " " + f(at.y) + ") rotate(" + f(angle) + ")");
      train.classList.add("running");
      o.stops.forEach(function (st) {
        if (len >= st.len - 3) light(st.rec);
      });
      if (p < 1) raf = requestAnimationFrame(frame);
      else {
        train.classList.remove("running");
        arrive(o);
      }
    }
    raf = requestAnimationFrame(frame);
  }

  function setCaption(o) {
    caption.textContent = "";
    var strong = document.createElement("strong");
    if (!o) {
      strong.textContent = "Figure 2a.";
      caption.appendChild(strong);
      caption.appendChild(document.createTextNode(
        " How my tools fit together, drawn as a transit map. Each line is one kind of data, and its stops are the tools it passes through, in order. Pick a line to send a sample down it."
      ));
      return;
    }
    strong.textContent = o.line.name + ".";
    caption.appendChild(strong);
    caption.appendChild(document.createTextNode(" " + (o.line.note || "")));
  }

  // The same stops as a list: shown on narrow screens, read by screen readers everywhere.
  function setRoute(o) {
    route.textContent = "";
    route.hidden = !o;
    if (!o) return;
    route.style.setProperty("--c", o.color);
    route.setAttribute("aria-label", o.line.name + ", stop by stop");
    function item(cls, name, note) {
      var li = h("li", cls);
      li.appendChild(h("span", "route-name", name));
      if (note) li.appendChild(h("span", "route-note", note));
      route.appendChild(li);
    }
    item("route-end", o.line.from);
    o.stops.forEach(function (st) { item("", st.name, st.note); });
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

  setCaption(null);
})();
