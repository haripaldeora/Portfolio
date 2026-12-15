/* The band under the hero: my name, encoded in DNA.
   An RNA polymerase opens the double helix and transcribes it into RNA; each
   codon is then translated, and the protein reads HARIPAL DEORA (O is
   pyrrolysine, which some archaea encode with the amber codon UAG).
   It runs once when it scrolls into view. After that, pointing at the strand
   (or dragging along it) moves the polymerase, and leaving lets it finish. */
(function () {
  "use strict";

  var fig = document.getElementById("dogma");
  var canvas = document.getElementById("dogma-canvas");
  if (!fig || !canvas || !canvas.getContext) return;
  var ctx = canvas.getContext("2d");
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var CODONS = ["ATG", "CAT", "GCT", "CGT", "ATT", "CCT", "GCT", "CTG", "GAT", "GAA", "TAG", "CGT", "GCT", "TAA"];
  var AMINO = ["M", "H", "A", "R", "I", "P", "A", "L", "D", "E", "O", "R", "A", "*"];
  var SEQ = CODONS.join("");
  var N = SEQ.length;
  var PAIR = { A: "T", T: "A", G: "C", C: "G" };

  // Bases in the colours genome browsers use; RNA's U gets its own.
  var BASE = { A: "#1f9d6a", T: "#d4582a", G: "#c98500", C: "#1f7fc4", U: "#c2459e" };
  // Amino acids by chemistry, as in alignment viewers.
  function aminoColor(a) {
    if ("AILMFWV".indexOf(a) >= 0) return "#1f7fc4"; // hydrophobic
    if ("KRH".indexOf(a) >= 0) return "#d4582a"; // positive
    if ("DE".indexOf(a) >= 0) return "#c2459e"; // negative
    if (a === "P" || a === "G") return "#c98500";
    return "#7a7596"; // pyrrolysine and the rest
  }

  var css = {};
  function readColors() {
    var cs = getComputedStyle(document.documentElement);
    ["--text", "--muted", "--bg", "--card", "--accent", "--rule"].forEach(function (k) {
      css[k] = cs.getPropertyValue(k).trim() || "#888";
    });
    css.dark = document.documentElement.getAttribute("data-theme") === "dark";
  }

  // Geometry (CSS pixels), set on resize.
  var W = 0, H = 0, dpr = 1, x0 = 0, dx = 0;
  var CY = 40, AMP = 15, OPEN = 25, CYR = 92, CYP = 128;

  // State: polymerase position in base pairs, the helix's turn, and when
  // each amino acid appeared (for its pop-in).
  var pos = -9, goal = -9, turn = 0;
  var born = [];
  var tween = null; // the intro run
  var raf = 0, last = 0, pointerOver = false, wiggle = 0;

  function xAt(i) {
    return x0 + (i + 0.5) * dx;
  }
  function open(i) {
    var d = (i - pos + 0.5) / 4.3;
    return Math.exp(-d * d);
  }
  function phase(i) {
    return (2 * Math.PI * i) / 10.5 + turn;
  }
  // Coding strand on top, template strand below; the bubble pulls them apart.
  function yTop(i) {
    var b = open(i);
    return (1 - b) * (CY + AMP * Math.sin(phase(i))) + b * (CY - OPEN);
  }
  function yBot(i) {
    var b = open(i);
    return (1 - b) * (CY - AMP * Math.sin(phase(i))) + b * (CY + OPEN);
  }
  function smooth(t) {
    t = Math.max(0, Math.min(1, t));
    return t * t * (3 - 2 * t);
  }
  // RNA pairs with the template strand inside the bubble, then peels away.
  function yRNA(i) {
    var away = smooth((pos - 3.5 - i) / 3.5);
    var hybrid = yBot(i) + 14;
    var free = CYR + 2.2 * Math.sin(i * 0.9 + wiggle);
    return (1 - away) * hybrid + away * free;
  }

  function resize() {
    var r = canvas.getBoundingClientRect();
    W = r.width;
    H = r.height;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    var margin = Math.max(10, Math.min(30, W * 0.025));
    x0 = margin;
    dx = (W - 2 * margin) / N;
    draw();
  }

  function strand(yf, front, width, alpha) {
    // Draw the parts of one backbone that face us (front) or face away.
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.strokeStyle = css["--muted"];
    ctx.globalAlpha = alpha;
    var sign = yf === yTop ? 1 : -1;
    ctx.beginPath();
    var drawing = false;
    for (var i = -0.5; i <= N - 0.5 + 1e-6; i += 0.2) {
      var z = Math.cos(phase(i)) * sign;
      var facing = open(i) > 0.35 || z >= 0;
      var y = yf(i);
      if (facing === front) {
        if (!drawing) {
          ctx.moveTo(xAt(i), y);
          drawing = true;
        } else ctx.lineTo(xAt(i), y);
      } else if (drawing) {
        ctx.lineTo(xAt(i), y);
        drawing = false;
      }
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function draw(now) {
    if (!W) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    now = now || performance.now();

    // RNA polymerase: a soft blob around the open bubble.
    if (pos > -6 && pos < N + 6) {
      var px = xAt(pos - 0.5);
      var g = ctx.createRadialGradient(px, CY + 6, 4, px, CY + 6, dx * 6 + 26);
      g.addColorStop(0, hexA(css["--accent"], css.dark ? 0.32 : 0.2));
      g.addColorStop(1, hexA(css["--accent"], 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(px, CY + 6, dx * 6 + 26, 46, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Back halves of the backbones, then the base pairs, then the front halves.
    strand(yTop, false, 1.4, 0.35);
    strand(yBot, false, 1.4, 0.35);

    ctx.lineCap = "round";
    for (var i = 0; i < N; i++) {
      var x = xAt(i), a = yTop(i), b = yBot(i);
      var base = SEQ[i], partner = PAIR[base];
      var opened = open(i) > 0.35;
      ctx.lineWidth = Math.max(1.6, Math.min(3, dx * 0.16));
      ctx.globalAlpha = 0.9;
      if (!opened) {
        var m = (a + b) / 2;
        line(x, a, x, m, BASE[base]);
        line(x, m, x, b, BASE[partner]);
      } else {
        // Open: the coding strand's bases point into the bubble, the
        // template's point down at the RNA being built on them.
        line(x, a, x, a + 8, BASE[base]);
        line(x, b, x, b + 7, BASE[partner]);
      }
    }
    ctx.globalAlpha = 1;

    strand(yTop, true, 2.2, 0.9);
    strand(yBot, true, 2.2, 0.9);

    // RNA: everything the polymerase has passed.
    var made = Math.min(N, pos - 0.5);
    if (made > 0) {
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = BASE.U;
      ctx.globalAlpha = 0.95;
      ctx.beginPath();
      for (var t = -0.5; t <= made - 0.5 + 1e-6; t += 0.2) {
        if (t === -0.5) ctx.moveTo(xAt(t), yRNA(t));
        else ctx.lineTo(xAt(t), yRNA(t));
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
      var letters = dx >= 17;
      ctx.font = "600 " + (dx >= 22 ? 11 : 10) + "px Archivo, system-ui, sans-serif";
      ctx.textAlign = "center";
      for (var j = 0; j < Math.floor(made); j++) {
        var rb = SEQ[j] === "T" ? "U" : SEQ[j];
        var ry = yRNA(j);
        ctx.lineWidth = Math.max(1.6, Math.min(3, dx * 0.16));
        line(xAt(j), ry, xAt(j), ry - 7, BASE[rb]);
        if (letters && pos - 6.5 - j > 3) {
          ctx.fillStyle = BASE[rb];
          ctx.fillText(rb, xAt(j), ry + 13);
        }
      }
    }

    // Protein: a codon is translated once it has left the polymerase.
    var beads = [];
    for (var c = 0; c < CODONS.length; c++) {
      var ready = pos - 6.5 > c * 3 + 3;
      if (ready && !born[c]) born[c] = now;
      if (!ready) born[c] = 0;
      if (born[c]) beads.push(c);
    }
    var r = Math.max(8, Math.min(12, dx * 1.15));
    if (beads.length > 1) {
      ctx.strokeStyle = css["--muted"];
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      beads.forEach(function (c, k) {
        if (AMINO[c] === "*") return;
        var bx = xAt(c * 3 + 1);
        if (k === 0) ctx.moveTo(bx, CYP);
        else ctx.lineTo(bx, CYP);
      });
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    beads.forEach(function (c) {
      var bx = xAt(c * 3 + 1);
      var age = reduceMotion ? 1 : Math.min(1, (now - born[c]) / 380);
      var sc = backOut(age);
      var aa = AMINO[c];
      if (aa === "*") {
        ctx.fillStyle = css["--muted"];
        ctx.globalAlpha = age;
        ctx.fillRect(bx - 1.5, CYP - r * 0.7, 3, r * 1.4);
        ctx.globalAlpha = 1;
        return;
      }
      var col = aminoColor(aa);
      ctx.beginPath();
      ctx.arc(bx, CYP, r * sc, 0, Math.PI * 2);
      ctx.fillStyle = aa === "M" ? css["--card"] : col;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = aa === "M" ? css["--muted"] : col;
      ctx.stroke();
      if (sc > 0.6) {
        ctx.fillStyle = aa === "M" ? css["--muted"] : "#ffffff";
        ctx.font = "700 " + Math.round(r * 1.05) + "px Archivo, system-ui, sans-serif";
        ctx.fillText(aa, bx, CYP + 0.5);
      }
    });
    ctx.textBaseline = "alphabetic";
  }

  function line(xa, ya, xb, yb, color) {
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.moveTo(xa, ya);
    ctx.lineTo(xb, yb);
    ctx.stroke();
  }

  function backOut(t) {
    var c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

  function hexA(color, alpha) {
    var m = /^#([0-9a-f]{6})$/i.exec(color);
    if (!m) return color;
    var n = parseInt(m[1], 16);
    return "rgba(" + (n >> 16) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + alpha + ")";
  }

  // Animation loop: runs only while something is moving.
  function frame(now) {
    raf = 0;
    var dt = last ? Math.min(50, now - last) : 16;
    last = now;
    var moving = false;
    if (tween) {
      var p = Math.min(1, (now - tween.t0) / tween.dur);
      var e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      pos = tween.from + (tween.to - tween.from) * e;
      goal = pos;
      if (p >= 1) tween = null;
      moving = true;
    } else if (Math.abs(goal - pos) > 0.01) {
      var step = (goal - pos) * Math.min(1, dt / 90);
      pos += step;
      moving = true;
    } else {
      pos = goal;
    }
    if (moving || pointerOver) {
      turn += dt * 0.0012;
      wiggle += dt * 0.004;
    }
    var popping = born.some(function (t) { return t && now - t < 400; });
    draw(now);
    if (moving || popping || pointerOver) request();
    else last = 0;
  }

  function request() {
    if (!raf) raf = requestAnimationFrame(frame);
  }

  var END = N + 9;
  function finish() {
    goal = END;
    request();
  }

  function play() {
    if (reduceMotion) {
      pos = goal = END;
      born = [];
      draw();
      return;
    }
    tween = { from: -9, to: END, t0: performance.now(), dur: 4600 };
    request();
  }

  // Pointer: the polymerase follows it along the strand.
  function follow(e) {
    var r = canvas.getBoundingClientRect();
    tween = null;
    goal = Math.max(-9, Math.min(END, (e.clientX - r.left - x0) / dx));
    if (reduceMotion) pos = goal;
    request();
  }
  canvas.addEventListener("pointerenter", function (e) {
    if (e.pointerType === "mouse") pointerOver = true;
  });
  canvas.addEventListener("pointermove", function (e) {
    if (e.pointerType === "mouse" || e.buttons) follow(e);
  });
  canvas.addEventListener("pointerdown", function (e) {
    follow(e);
  });
  canvas.addEventListener("pointerleave", function () {
    pointerOver = false;
    finish();
  });
  canvas.addEventListener("pointerup", function (e) {
    if (e.pointerType !== "mouse") finish();
  });
  canvas.addEventListener("pointercancel", finish);

  readColors();
  new MutationObserver(function () {
    readColors();
    draw();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas);
  else window.addEventListener("resize", resize);
  resize();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { draw(); });

  if (reduceMotion || !("IntersectionObserver" in window)) {
    pos = goal = END;
    draw();
  } else {
    var seen = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) {
        seen.disconnect();
        play();
      }
    }, { threshold: 0.6 });
    seen.observe(canvas);
  }
})();
