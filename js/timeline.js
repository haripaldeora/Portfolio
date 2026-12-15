/* Figure 4: where I've studied and worked, drawn like genome-browser tracks.
   Each school or lab is a track and each degree or role a feature on a time
   axis, the way genes sit on a chromosome. An arc like a splice junction
   marks a move to a new city, and a dashed line marks today. Pointing at a
   feature gives its details; clicking it scrolls to its card. Everything
   comes from `education` and `experience` in js/data.js. */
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
  var played = reduceMotion;
  var clipRect = null;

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
      text(ruler, X((a + b2) / 2), 14, label, "jr-year", "middle");
    }

    var body = s("g", { class: "jr-body" }, svg);
    if (!played) {
      var clip = s("clipPath", { id: "jr-sweep" }, defs);
      clipRect = s("rect", { x: 0, y: 0, width: 0, height: H }, clip);
      body.setAttribute("clip-path", "url(#jr-sweep)");
    }

    tracks.forEach(function (t, i) {
      var top = RULER + i * ROW;
      var barY = wide ? top + (ROW - BAR) / 2 : top + ROW - BAR - 12;
      var cy = barY + BAR / 2;
      t.cy = cy;
      t.barY = barY;
      var g = s("g", { class: "jr-track jr-" + t.kind, style: t.color ? "--t:" + t.color : null }, body);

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
        var solidEnd = Math.min(xb, Math.max(xa, xNow));
        s("rect", { x: f(xa), y: f(barY), width: f(Math.max(2, solidEnd - xa)), height: BAR, rx: 4, class: "jr-bar" }, fg);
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
            text(fg, xa + 8, cy + 4.2, feat.labels[c], "jr-label-in");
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

        // Invisible target, a little taller than the bar.
        var hit = s("rect", { x: f(xa - 2), y: f(barY - 8), width: f(Math.max(16, xb - xa + 4)), height: BAR + 16, class: "jr-hit" }, fg);
        var rec = { track: t, feat: feat, node: fg, x: (xa + Math.min(xb, x1)) / 2, y: barY };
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
      s("path", { d: "M" + f(xa) + " " + f(ya) + " C" + f(xa + dx) + " " + f(ya + 14) + " " + f(xb - dx) + " " + f(yb - 14) + " " + f(xb) + " " + f(yb), class: "jr-arc" }, g);
      s("circle", { cx: f(xa), cy: f(ya), r: 2.6, class: "jr-arc-end" }, g);
      s("circle", { cx: f(xb), cy: f(yb), r: 2.6, class: "jr-arc-end" }, g);
      text(g, xb - 10, mv.to.cy + 4.2, mv.from.city + " → " + mv.to.city, "jr-move-label", "end");
    });

    // Today.
    var xNowLine = X(NOW);
    var nowG = s("g", { class: "jr-now" }, body);
    s("line", { x1: f(xNowLine), y1: 26, x2: f(xNowLine), y2: f(H - 22), class: "jr-now-line" }, nowG);
    var nowLabel = Math.min(W - 16, Math.max(16, xNowLine));
    text(nowG, nowLabel, H - 8, "Now", "jr-now-label", "middle");

    if (!played && clipRect && fig.classList.contains("play")) sweep();
  }

  function show(rec) {
    fig.classList.add("is-active");
    features.forEach(function (r) { r.node.classList.toggle("on", r === rec); });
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
    features.forEach(function (r) { r.node.classList.remove("on"); });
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

  // The tracks draw in from left to right, once, like the years passing.
  function sweep() {
    if (played || !clipRect) return;
    played = true;
    var W = mapBox.clientWidth;
    var start = null;
    function frame(now) {
      if (start === null) start = now;
      var p = Math.min(1, (now - start) / 1500);
      var e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      clipRect.setAttribute("width", f(W * e));
      if (p < 1) requestAnimationFrame(frame);
      else {
        var body = svg.querySelector(".jr-body");
        if (body) body.removeAttribute("clip-path");
      }
    }
    requestAnimationFrame(frame);
  }

  if (caption) {
    var strong = document.createElement("strong");
    strong.textContent = "Figure 4.";
    caption.appendChild(strong);
    var words = " Where I've studied and worked, drawn like genome-browser tracks: each school or lab is a track, and each degree or role a feature along the years.";
    if (moves.length) {
      words += " The arc, like a splice junction, marks my move from " + moves[0].from.city + " to " + moves[0].to.city + ".";
    }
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

  if (!played && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      io.disconnect();
      fig.classList.add("play");
      sweep();
    }, { threshold: 0.4 });
    io.observe(fig);
  } else if (!played) {
    played = true;
    render();
  }
})();
