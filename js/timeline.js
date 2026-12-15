/* Figure 4: where I've studied and worked, drawn like genome-browser tracks.
   Each school or lab is a track and each degree or role a feature on a time
   axis, the way genes sit on a chromosome. An arc like a splice junction
   marks a move to a new city, and a dashed line marks today.
   It runs live: a small train sets off at the first degree and rides through
   everything in the order it happened, lighting each degree up as it
   passes, taking the arc for the move, and branching off to each lab when
   that role began. At "Now" it waits, then starts again. It runs only while
   on screen, has a Pause button, and stays still (all lit) for visitors who
   ask for reduced motion. Pointing at a feature gives its details; clicking
   it scrolls to its card. Everything comes from `education` and
   `experience` in js/data.js. */
(function () {
  "use strict";

  var data = window.PORTFOLIO || {};
  var fig = document.getElementById("journey");
  if (!fig) return;
  var mapBox = fig.querySelector(".journey-map");
  var svg = document.getElementById("journey-svg");
  var caption = document.getElementById("journey-caption");
  var NS = "http://www.w3.org/2000/svg";
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var tip = document.createElement("div");
  tip.className = "journey-tip";
  tip.hidden = true;
  tip.setAttribute("aria-hidden", "true");
  mapBox.appendChild(tip);

  var MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  // "Sep 2024" -> 2024.67 (the start of the month, or its end if `end`).
  function when(text, end) {
    var m = /^([a-z]{3})[a-z]*\.?\s+(\d{4})$/i.exec(String(text || "").trim());
    if (!m) return null;
    var k = MONTHS.indexOf(m[1].toLowerCase());
    if (k < 0) return null;
    return Number(m[2]) + (k + (end ? 1 : 0)) / 12;
  }
  var today = new Date();
  var daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  var NOW = today.getFullYear() + (today.getMonth() + (today.getDate() - 0.5) / daysInMonth) / 12;

  function slug(text) {
    return String(text).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }
  function city(place) {
    return String(place || "").split(",")[0].trim();
  }
  function shortPlace(place) {
    return String(place || "").split(",").slice(0, 2).join(",").trim();
  }
  // "Bioinformatics Research Co-op" -> also "Research Co-op", "Co-op".
  function shorter(label) {
    var out = [label];
    if (/^Postgraduate\b/.test(label)) out.push(label.replace(/^Postgraduate\b/, "PG"));
    var words = label.split(" ");
    for (var i = 1; i < words.length; i++) out.push(words.slice(i).join(" "));
    return out;
  }

  // Tracks: one per school (its degrees grouped) and one per lab.
  var tracks = [];
  var bySchool = {};
  (data.education || []).forEach(function (ed) {
    var t = bySchool[ed.school];
    if (!t) {
      t = bySchool[ed.school] = {
        name: ed.school,
        place: shortPlace(ed.place),
        city: city(ed.place),
        color: ed.accent || "",
        kind: "edu",
        target: "edu-" + slug(ed.school),
        features: [],
      };
      tracks.push(t);
    }
    var degree = String(ed.degree || "").split(",")[0];
    t.features.push({
      labels: shorter(degree),
      title: ed.degree,
      sub: ed.school,
      meta: [[ed.start, ed.end].filter(Boolean).join(" – "), ed.gpa ? "GPA " + ed.gpa : ""].filter(Boolean).join(", "),
      start: when(ed.start),
      end: when(ed.end, true),
      ongoing: false,
    });
  });
  (data.experience || []).forEach(function (job) {
    var role = String(job.role || "");
    var inBrackets = /\(([^)]+)\)/.exec(role);
    var label = inBrackets ? inBrackets[1] : role.split(",")[0];
    var ongoing = /present|now/i.test(String(job.end || ""));
    tracks.push({
      name: String(job.org || "").split(" of ")[0],
      place: shortPlace(job.place),
      city: city(job.place),
      color: job.accent || "",
      kind: "work",
      target: "xp-" + slug(job.org),
      features: [{
        labels: shorter(label),
        title: role,
        sub: [job.org, job.team].filter(Boolean).join(", "),
        meta: [job.start, job.end].filter(Boolean).join(" – "),
        start: when(job.start),
        end: ongoing ? null : when(job.end, true),
        ongoing: ongoing,
      }],
    });
  });
  tracks = tracks.filter(function (t) {
    t.features = t.features.filter(function (f) { return f.start !== null; });
    t.features.sort(function (a, b) { return a.start - b.start; });
    return t.features.length;
  });
  if (!tracks.length) {
    fig.hidden = true;
    return;
  }
  tracks.sort(function (a, b) { return a.features[0].start - b.features[0].start; });

  function endOf(f) {
    return f.end === null ? NOW : f.end;
  }
  var t0 = Math.floor(Math.min.apply(null, tracks.map(function (t) { return t.features[0].start; })));
  var t1 = Math.max(NOW, Math.max.apply(null, tracks.map(function (t) {
    return Math.max.apply(null, t.features.map(endOf));
  }))) + 0.45;

  // Moves between cities: from the end of one school to the start of the next.
  var moves = [];
  for (var i = 1; i < tracks.length; i++) {
    var b = tracks[i];
    if (b.kind !== "edu") continue;
    for (var j = i - 1; j >= 0; j--) {
      var a = tracks[j];
      if (a.kind !== "edu") continue;
      if (a.city && b.city && a.city !== b.city) {
        moves.push({ from: a, to: b });
        b.moveTarget = true;
      }
      break;
    }
  }

  // The train's route: the degrees in order (the main line), the moves
  // between them, and a branch to each lab when its role began.
  var mainLine = [];
  tracks.forEach(function (t) {
    if (t.kind !== "edu") return;
    t.features.forEach(function (feat) { mainLine.push({ track: t, feat: feat }); });
  });
  mainLine.sort(function (a, b) { return a.feat.start - b.feat.start; });
  var START = mainLine.length ? mainLine[0].feat.start : t0;
  var events = [];
  for (var m = 1; m < mainLine.length; m++) {
    var prev = mainLine[m - 1], next = mainLine[m];
    if (prev.track === next.track) continue;
    var mv = null;
    moves.forEach(function (x) { if (x.from === prev.track && x.to === next.track) mv = x; });
    events.push({ type: mv ? "arc" : "hop", at: Math.min(endOf(prev.feat), next.feat.start), until: next.feat.start, from: prev.track, to: next.track, move: mv, dur: mv ? 0.55 : 0.35 });
  }
  var branchAt = {};
  tracks.forEach(function (t) {
    if (t.kind !== "work") return;
    var feat = t.features[0];
    if (feat.start < START || feat.start > NOW) return;
    var key = feat.start.toFixed(3);
    if (!branchAt[key]) {
      branchAt[key] = { type: "branch", at: feat.start, until: feat.start, targets: [], dur: 0.45 };
      events.push(branchAt[key]);
    }
    branchAt[key].targets.push(t);
  });
  events.sort(function (a, b) { return a.at - b.at; });
  function mainAt(T) {
    var cur = mainLine[0];
    mainLine.forEach(function (x) { if (x.feat.start <= T + 1e-6) cur = x; });
    return cur;
  }

  var measure = document.createElement("canvas").getContext("2d");
  function width(text, font) {
    measure.font = font;
    return measure.measureText(text).width;
  }

  function s(tag, attrs, parent) {
    var node = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (attrs[k] !== undefined && attrs[k] !== null) node.setAttribute(k, attrs[k]);
    });
    if (parent) parent.appendChild(node);
    return node;
  }
  function text(parent, x, y, str, cls, anchor) {
    var t = s("text", { x: f(x), y: f(y), class: cls, "text-anchor": anchor || "start" }, parent);
    t.textContent = str;
    return t;
  }
  function f(v) {
    return Math.round(v * 10) / 10;
  }

  var FONT_NAME = "600 13px Archivo, system-ui, sans-serif";
  var FONT_LABEL = "600 12px Archivo, system-ui, sans-serif";
  var features = [];
  var still = reduceMotion || !("IntersectionObserver" in window);
  var G = null; // geometry and elements of the current drawing, for the train

  function render() {
    var W = mapBox.clientWidth;
    if (!W) return;
    var wide = W >= 640;
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    features = [];

    var nameW = Math.max.apply(null, tracks.map(function (t) { return width(t.name, FONT_NAME); }));
    var left = wide ? Math.min(240, Math.ceil(nameW) + 28) : 0;
    var x0 = left + 2, x1 = W - (wide ? 16 : 8);
    var X = function (t) { return x0 + ((t - t0) / (t1 - t0)) * (x1 - x0); };
    var RULER = 36, ROW = wide ? 56 : 60, BAR = 18;
    var H = RULER + tracks.length * ROW + 30;
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.setAttribute("width", W);
    svg.setAttribute("height", H);

    // Gradient for roles that are still going: the bar fades out past today.
    var defs = s("defs", {}, svg);

    // Ruler: a tick at each new year, the year written in its middle.
    var ruler = s("g", { class: "jr-ruler" }, svg);
    s("line", { x1: f(x0), y1: 26, x2: f(x1), y2: 26, class: "jr-axis" }, ruler);
    var perYear = (x1 - x0) / (t1 - t0);
    for (var y = Math.ceil(t0); y <= t1; y++) {
      s("line", { x1: f(X(y)), y1: 21, x2: f(X(y)), y2: 31, class: "jr-axis" }, ruler);
    }
    for (var yr = Math.floor(t0); yr < t1; yr++) {
      var a = Math.max(t0, yr), b2 = Math.min(t1, yr + 1);
      if (b2 - a < 0.5) continue;
      var label = perYear < 34 ? "’" + String(yr).slice(2) : String(yr);
      text(ruler, X((a + b2) / 2), 14, label, "jr-year", "middle").setAttribute("data-year", yr);
    }

    var body = s("g", { class: "jr-body" }, svg);
    // What the train has passed is drawn again on top, cut off at the train.
    var clip = s("clipPath", { id: "jr-play" }, defs);
    var clipRect = s("rect", { x: 0, y: 0, width: W, height: H }, clip);
    var years = [];
    Array.prototype.forEach.call(ruler.querySelectorAll(".jr-year"), function (node) {
      years.push({ el: node, year: Number(node.getAttribute("data-year")) });
    });
    var lit = s("g", { class: "jr-lit", "clip-path": "url(#jr-play)" }, null);
    var hits = s("g", { class: "jr-hits" }, null);

    tracks.forEach(function (t, i) {
      var top = RULER + i * ROW;
      var barY = wide ? top + (ROW - BAR) / 2 : top + ROW - BAR - 12;
      var cy = barY + BAR / 2;
      t.cy = cy;
      t.barY = barY;
      var g = s("g", { class: "jr-track jr-" + t.kind, style: t.color ? "--t:" + t.color : null }, body);
      t.g = g;
      var lg = s("g", { class: "jr-track jr-" + t.kind, style: t.color ? "--t:" + t.color : null }, lit);

      // Track name: in a column on the left, or above the bar on phones.
      if (wide) {
        text(g, 0, cy - 1, t.name, "jr-name");
        if (t.place) text(g, 0, cy + 14, t.place, "jr-place");
      } else {
        text(g, x0, barY - 8, t.name, "jr-name");
      }

      // A thin "intron" joins features on the same track.
      if (t.features.length > 1) {
        s("line", { x1: f(X(t.features[0].start)), y1: f(cy), x2: f(X(endOf(t.features[t.features.length - 1]))), y2: f(cy), class: "jr-intron" }, g);
      }

      t.features.forEach(function (feat, k) {
        var xa = X(feat.start);
        var xNow = X(NOW);
        var xb = X(endOf(feat));
        var fg = s("g", { class: "jr-feature" }, g);
        var lf = s("g", { class: "jr-feature" }, lg);
        var solidEnd = Math.min(xb, Math.max(xa, xNow));
        s("rect", { x: f(xa), y: f(barY), width: f(Math.max(2, solidEnd - xa)), height: BAR, rx: 4, class: "jr-bar jr-ghost" }, fg);
        s("rect", { x: f(xa), y: f(barY), width: f(Math.max(2, solidEnd - xa)), height: BAR, rx: 4, class: "jr-bar" }, lf);
        if (!feat.ongoing && xb > xNow + 0.5) {
          // Still to come (e.g. a degree finishing this month): lighter.
          s("rect", { x: f(Math.max(xa, xNow)), y: f(barY), width: f(xb - Math.max(xa, xNow)), height: BAR, rx: 4, class: "jr-bar jr-future" }, fg);
        }
        if (feat.ongoing) {
          var id = "jr-fade-" + i + "-" + k;
          var grad = s("linearGradient", { id: id, x1: 0, x2: 1, y1: 0, y2: 0 }, defs);
          s("stop", { offset: 0, class: "jr-fade-a", style: t.color ? "--t:" + t.color : null }, grad);
          s("stop", { offset: 1, class: "jr-fade-b", style: t.color ? "--t:" + t.color : null }, grad);
          var ext = Math.max(0, Math.min(30, x1 - xNow + 6));
          if (ext > 2) s("rect", { x: f(xNow - 1), y: f(barY), width: f(ext), height: BAR, fill: "url(#" + id + ")", class: "jr-ext" }, fg);
        }

        // The longest label that fits: inside the bar, or else to its left.
        // (Left of a school someone moved to, the two cities are written instead.)
        var w = xb - xa;
        var prevEnd = k ? X(endOf(t.features[k - 1])) : x0;
        var roomLeft = k === 0 && t.moveTarget ? 0 : xa - 8 - (prevEnd + 6);
        var placed = false;
        for (var c = 0; c < feat.labels.length && !placed; c++) {
          var lw = width(feat.labels[c], FONT_LABEL);
          if (lw + 16 <= w) {
            text(fg, xa + 8, cy + 4.2, feat.labels[c], "jr-label-in jr-label-ghost");
            text(lf, xa + 8, cy + 4.2, feat.labels[c], "jr-label-in");
            placed = true;
          } else if (lw <= roomLeft) {
            text(fg, xa - 8, cy + 4.2, feat.labels[c], "jr-label-out", "end");
            placed = true;
          }
        }
        // Phones: above the bar, beside the track's name, if there's room.
        if (!placed && !wide) {
          var nameEnd = x0 + width(t.name, FONT_NAME) + 14;
          for (c = 0; c < feat.labels.length && !placed; c++) {
            if (xa >= nameEnd && xa + width(feat.labels[c], FONT_LABEL) <= x1) {
              text(fg, xa, barY - 8, feat.labels[c], "jr-label-out");
              placed = true;
            }
          }
        }

        // Invisible target, a little taller than the bar (above everything).
        var hit = s("rect", { x: f(xa - 2), y: f(barY - 8), width: f(Math.max(16, xb - xa + 4)), height: BAR + 16, class: "jr-hit" }, hits);
        var rec = { track: t, feat: feat, node: fg, litNode: lf, x: (xa + Math.min(xb, x1)) / 2, y: barY };
        feat.node = fg;
        hit.addEventListener("pointerenter", function (e) {
          if (e.pointerType === "mouse") show(rec);
        });
        hit.addEventListener("pointerleave", function (e) {
          if (e.pointerType === "mouse") hide();
        });
        hit.addEventListener("click", function () {
          go(t.target);
        });
        features.push(rec);
      });
    });

    // Moves: an arc like a splice junction, from the end of one school to the
    // start of the next, with the two cities written beside it.
    moves.forEach(function (mv) {
      var fromF = mv.from.features[mv.from.features.length - 1];
      var toF = mv.to.features[0];
      var xa = X(endOf(fromF)), xb = X(toF.start);
      var ya = mv.from.barY + BAR, yb = mv.to.barY;
      var dx = Math.max(16, (xb - xa) * 0.9);
      var g = s("g", { class: "jr-move" }, body);
      var d = "M" + f(xa) + " " + f(ya) + " C" + f(xa + dx) + " " + f(ya + 14) + " " + f(xb - dx) + " " + f(yb - 14) + " " + f(xb) + " " + f(yb);
      s("path", { d: d, class: "jr-arc" }, g);
      mv.litPath = s("path", { d: d, class: "jr-arc-lit", style: mv.to.color ? "--t:" + mv.to.color : null }, g);
      mv.len = mv.litPath.getTotalLength();
      mv.litPath.style.strokeDasharray = f(mv.len) + " " + f(mv.len + 10);
      s("circle", { cx: f(xa), cy: f(ya), r: 2.6, class: "jr-arc-end" }, g);
      s("circle", { cx: f(xb), cy: f(yb), r: 2.6, class: "jr-arc-end" }, g);
      text(g, xb - 10, mv.to.cy + 4.2, mv.from.city + " → " + mv.to.city, "jr-move-label", "end");
    });

    // Branches: when a role began during a degree, a spur joins the two.
    var gSpurs = s("g", { class: "jr-spurs" }, body);
    events.forEach(function (ev) {
      if (ev.type !== "branch") return;
      var src = mainAt(ev.at).track;
      ev.from = src;
      ev.spurs = ev.targets.map(function (t) {
        var x = X(ev.at);
        var ya = src.barY + (t.cy > src.cy ? BAR : 0), yb = t.barY + (t.cy > src.cy ? 0 : BAR);
        s("line", { x1: f(x), y1: f(ya), x2: f(x), y2: f(yb), class: "jr-spur" }, gSpurs);
        var litLine = s("line", { x1: f(x), y1: f(ya), x2: f(x), y2: f(yb), class: "jr-spur-lit" }, gSpurs);
        var len = Math.abs(yb - ya);
        litLine.style.strokeDasharray = f(len) + " " + f(len + 10);
        return { track: t, x: x, ya: ya, yb: yb, len: len, el: litLine };
      });
    });
    body.appendChild(lit);

    // Today.
    var xNowLine = X(NOW);
    var nowG = s("g", { class: "jr-now" }, body);
    s("line", { x1: f(xNowLine), y1: 26, x2: f(xNowLine), y2: f(H - 22), class: "jr-now-line" }, nowG);
    var nowLabel = Math.min(W - 16, Math.max(16, xNowLine));
    text(nowG, nowLabel, H - 8, "Now", "jr-now-label", "middle");

    // The trains: one on the degrees, and one more for each lab it branches to.
    var gTrains = s("g", { class: "jr-trains", "aria-hidden": "true" }, body);
    function train(color) {
      var tg = s("g", { class: "jr-train", style: color ? "--t:" + color : null }, gTrains);
      s("rect", { x: -10, y: -6.5, width: 20, height: 13, rx: 6.5, class: "jr-car" }, tg);
      s("circle", { cx: 5, cy: 0, r: 2.2, class: "jr-lamp" }, tg);
      return tg;
    }
    var mainTrain = train(mainLine.length ? mainLine[0].track.color : "");
    events.forEach(function (ev) {
      if (ev.type !== "branch") return;
      ev.spurs.forEach(function (sp) { sp.train = train(sp.track.color); });
    });
    body.appendChild(hits);

    mapBox.classList.toggle("is-narrow", !wide);
    G = { X: X, H: H, W: W, BAR: BAR, clipRect: clipRect, years: years, mainTrain: mainTrain, trains: gTrains, xNow: X(NOW) };
    update();
  }

  function show(rec) {
    fig.classList.add("is-active");
    features.forEach(function (r) {
      r.node.classList.toggle("on", r === rec);
      r.litNode.classList.toggle("on", r === rec);
    });
    tip.textContent = "";
    var strong = document.createElement("strong");
    strong.textContent = rec.feat.title;
    tip.appendChild(strong);
    [rec.feat.sub, rec.feat.meta].forEach(function (line) {
      if (!line) return;
      var span = document.createElement("span");
      span.textContent = line;
      tip.appendChild(span);
    });
    tip.hidden = false;
    var W = mapBox.clientWidth;
    var tw = tip.offsetWidth;
    var left = Math.max(tw / 2 + 4, Math.min(W - tw / 2 - 4, rec.x));
    var below = rec.y < 70;
    tip.classList.toggle("below", below);
    tip.style.left = f(left) + "px";
    tip.style.top = f(below ? rec.y + 18 + 12 : rec.y - 10) + "px";
    tip.style.setProperty("--ax", f(rec.x - left) + "px");
  }

  function hide() {
    fig.classList.remove("is-active");
    features.forEach(function (r) {
      r.node.classList.remove("on");
      r.litNode.classList.remove("on");
    });
    tip.hidden = true;
  }

  // Scroll to the card for a track and make it glow for a moment.
  function go(id) {
    var card = document.getElementById(id);
    if (!card) return;
    hide();
    card.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
    card.classList.remove("flash");
    void card.offsetWidth;
    card.classList.add("flash");
    setTimeout(function () { card.classList.remove("flash"); }, 2200);
  }

  // ------------------------------------------------------------ the journey
  var SPEED = 1.9; // years per second while the train rides
  var HOLD = 2.4, RESET = 0.5; // seconds at "Now", and to fade back
  var J = { T: still ? NOW : START, phase: still ? "still" : "ride", p: 0, left: 0, ev: 0, fade: 1 };

  function eased(p) {
    return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
  }
  // Where everything is at the journey's current moment.
  function update() {
    if (!G) return;
    var T = J.T, X = G.X;
    var allLit = J.phase === "still";
    var reached = allLit ? NOW : T;
    G.clipRect.setAttribute("width", f(allLit ? G.W : Math.max(0, X(reached))));
    var litLayer = svg.querySelector(".jr-lit");
    if (litLayer) litLayer.style.opacity = J.phase === "reset" ? String(1 - J.p) : "";

    // The main train: on the degree being studied, or riding an arc.
    var cur = mainAt(T);
    var pos = { x: X(Math.min(T, NOW)), y: cur ? cur.track.cy : 0 };
    var color = cur ? cur.track.color : "";
    events.forEach(function (ev, i) {
      var done = allLit || i < J.ev || (i === J.ev && J.phase === "ride" && T > ev.at + 1e-6);
      var active = !allLit && i === J.ev && J.phase === "event";
      var q = done ? 1 : active ? eased(J.p) : 0;
      if (J.phase === "reset" || J.phase === "hold") q = 1;
      if (ev.type === "arc" && ev.move && ev.move.litPath) {
        ev.move.litPath.style.strokeDashoffset = f(ev.move.len * (1 - q));
        if (active) {
          var pt = ev.move.litPath.getPointAtLength(ev.move.len * q);
          pos = { x: pt.x, y: pt.y };
          color = ev.to.color;
        }
      } else if (ev.type === "hop" && active) {
        pos = { x: X(ev.at), y: ev.from.cy + (ev.to.cy - ev.from.cy) * q };
      } else if (ev.type === "branch") {
        ev.spurs.forEach(function (sp) {
          sp.el.style.strokeDashoffset = f(sp.len * (1 - q));
          var on = q > 0 && !allLit;
          sp.train.style.display = on ? "" : "none";
          if (!on) return;
          var y = active ? ev.from.cy + (sp.track.cy - ev.from.cy) * q : sp.track.cy;
          var x = active ? sp.x : X(Math.min(T, NOW));
          sp.train.setAttribute("transform", "translate(" + f(x) + " " + f(y) + ")");
        });
      }
    });
    G.mainTrain.style.display = allLit ? "none" : "";
    if (color) G.mainTrain.style.setProperty("--t", color);
    else G.mainTrain.style.removeProperty("--t");
    G.trains.style.opacity = J.phase === "reset" ? String(1 - J.p) : "";
    G.mainTrain.setAttribute("transform", "translate(" + f(pos.x) + " " + f(pos.y) + ")");

    // Labels, track names and the year on the ruler follow the train.
    features.forEach(function (rec) {
      rec.node.classList.toggle("reached", allLit || reached >= rec.feat.start - 1e-6);
    });
    tracks.forEach(function (t) {
      var on = !allLit && t.features.some(function (feat) { return T >= feat.start - 1e-6 && T <= endOf(feat) + 1e-6; });
      t.g.classList.toggle("riding", on);
    });
    G.years.forEach(function (y) {
      y.el.classList.toggle("cur", !allLit && J.phase !== "reset" && Math.floor(Math.min(T, NOW - 1e-6)) === y.year);
    });
    fig.classList.toggle("arrived", allLit || J.phase === "hold");
  }

  function step(dt) {
    if (J.phase === "ride") {
      var next = events[J.ev];
      J.T += dt * SPEED;
      if (next && J.T >= next.at) {
        J.T = next.at;
        J.phase = "event";
        J.p = 0;
      } else if (J.T >= NOW) {
        J.T = NOW;
        J.phase = "hold";
        J.left = HOLD;
      }
    } else if (J.phase === "event") {
      var ev = events[J.ev];
      J.p += dt / ev.dur;
      if (J.p >= 1) {
        J.p = 1;
        J.T = Math.max(J.T, ev.until);
        J.ev++;
        J.phase = "ride";
      }
    } else if (J.phase === "hold") {
      J.left -= dt;
      if (J.left <= 0) {
        J.phase = "reset";
        J.p = 0;
      }
    } else if (J.phase === "reset") {
      J.p += dt / RESET;
      if (J.p >= 1) {
        J.T = START;
        J.ev = 0;
        J.p = 0;
        J.phase = "ride";
      }
    }
    update();
  }

  var running = false, onScreen = false, paused = false, frameId = 0, last = 0;
  function tick(now) {
    var dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
    last = now;
    step(dt);
    frameId = requestAnimationFrame(tick);
  }
  function liveUpdate() {
    var go = !still && onScreen && !paused && !document.hidden;
    if (go === running) return;
    running = go;
    if (go) {
      last = 0;
      frameId = requestAnimationFrame(tick);
    } else {
      cancelAnimationFrame(frameId);
    }
  }

  var playBtn = null;
  if (!still) {
    playBtn = document.createElement("button");
    playBtn.type = "button";
    playBtn.className = "dogma-btn journey-play";
    playBtn.setAttribute("aria-label", "Pause the timeline");
    playBtn.innerHTML = '<svg class="i-pause" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4.5 3h2.4v10H4.5zM9.1 3h2.4v10H9.1z"/></svg>' +
      '<svg class="i-play" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M5 3.2v9.6l7.4-4.8z"/></svg><span class="label">Pause</span>';
    playBtn.addEventListener("click", function () {
      paused = !paused;
      playBtn.classList.toggle("is-paused", paused);
      playBtn.querySelector(".label").textContent = paused ? "Play" : "Pause";
      playBtn.setAttribute("aria-label", paused ? "Play the timeline" : "Pause the timeline");
      liveUpdate();
    });
    mapBox.appendChild(playBtn);
    window.addEventListener("beforeprint", function () {
      J.phase = "still";
      J.T = NOW;
      update();
    });
  }

  if (caption) {
    var strong = document.createElement("strong");
    strong.textContent = "Figure 4.";
    caption.appendChild(strong);
    var words = " Where I’ve studied and worked, drawn like genome-browser tracks: each school or lab is a track, and each degree or role a feature along the years.";
    if (moves.length) {
      words += " The arc, like a splice junction, marks my move from " + moves[0].from.city + " to " + moves[0].to.city + ".";
    }
    if (!still) words += " A small train rides through them in the order they happened.";
    words += " Click a feature to go to its card.";
    caption.appendChild(document.createTextNode(words));
  }

  svg.addEventListener("pointerleave", hide);
  window.addEventListener("scroll", function () {
    if (!tip.hidden) hide();
  }, { passive: true });

  if (window.ResizeObserver) {
    var lastW = 0;
    new ResizeObserver(function () {
      var w = mapBox.clientWidth;
      if (w !== lastW) {
        lastW = w;
        render();
      }
    }).observe(mapBox);
  } else {
    window.addEventListener("resize", render);
  }
  render();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(render);

  if (!still) {
    new IntersectionObserver(function (entries) {
      onScreen = entries[0].isIntersecting;
      liveUpdate();
    }, { threshold: 0.35 }).observe(fig);
    document.addEventListener("visibilitychange", liveUpdate);
  }
})();
