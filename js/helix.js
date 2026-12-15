/* The band under the hero: my name, written in DNA and expressed live.
   RNA polymerase opens the double helix and transcribes the coding strand,
   a ribosome reads the RNA one codon at a time, and the protein reads
   HARIPAL DEORA (the O is pyrrolysine, which some archaea encode with UAG).
   Then the RNA and protein decay and it starts again, while the band is on
   screen and until someone pauses it.

   Point at a codon to read it. Click a base to mutate it: the protein
   changes, and the change is described the way variant annotators write it
   (HGVS, with missense, synonymous, stop gained and so on). */
(function () {
  "use strict";

  var fig = document.getElementById("dogma");
  var canvas = document.getElementById("dogma-canvas");
  if (!fig || !canvas || !canvas.getContext) return;
  var ctx = canvas.getContext("2d");
  var tipEl = document.getElementById("dogma-tip");
  var playBtn = document.getElementById("dogma-play");
  var resetBtn = document.getElementById("dogma-reset");
  var variantEl = document.getElementById("dogma-variant");
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ------------------------------------------------------------ the sequence
  var ORIGINAL = "ATGCATGCTCGTATTCCTGCTCTGGATGAATAGCGTGCTTAA";
  var seq = ORIGINAL.split("");
  var N = seq.length;
  var PAIR = { A: "T", T: "A", G: "C", C: "G" };
  var NEXT = { A: "C", C: "G", G: "T", T: "A" };

  // The standard genetic code, with UAG read as pyrrolysine (as in the
  // archaea that use it), so the O in my name has a codon.
  var ORDER = "TCAG";
  var TABLE = "FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG";
  function aminoOf(codon) {
    if (codon === "TAG") return "O";
    return TABLE[ORDER.indexOf(codon[0]) * 16 + ORDER.indexOf(codon[1]) * 4 + ORDER.indexOf(codon[2])];
  }
  var THREE = {
    A: "Ala", R: "Arg", N: "Asn", D: "Asp", C: "Cys", Q: "Gln", E: "Glu", G: "Gly", H: "His", I: "Ile",
    L: "Leu", K: "Lys", M: "Met", F: "Phe", P: "Pro", S: "Ser", T: "Thr", W: "Trp", Y: "Tyr", V: "Val",
    O: "Pyl", "*": "Ter",
  };

  function codonAt(c, s) {
    s = s || seq;
    return s[c * 3] + s[c * 3 + 1] + s[c * 3 + 2];
  }
  var CODONS = Math.floor(N / 3);

  // Translation starts at the ATG and runs to the first stop codon.
  var tr = null;
  function translate() {
    var res = [];
    if (codonAt(0) !== "ATG") {
      tr = { res: res, stop: -1, startLost: true };
      return;
    }
    for (var c = 0; c < CODONS; c++) {
      var aa = aminoOf(codonAt(c));
      if (aa === "*") {
        tr = { res: res, stop: c, startLost: false };
        return;
      }
      res.push(aa);
    }
    tr = { res: res, stop: -1, startLost: false };
  }
  translate();
  var ORIGINAL_RES = tr.res.slice();

  // ------------------------------------------------------------------ colours
  var BASE = { A: "#1f9d6a", T: "#d4582a", G: "#c98500", C: "#1f7fc4", U: "#c2459e" };
  function aminoColor(a) {
    if ("AILMFWV".indexOf(a) >= 0) return "#1f7fc4";
    if ("KRH".indexOf(a) >= 0) return "#d4582a";
    if ("DE".indexOf(a) >= 0) return "#c2459e";
    if ("STNQCY".indexOf(a) >= 0) return "#1f9d6a";
    if (a === "P" || a === "G") return "#c98500";
    return "#7a7596";
  }
  var MUT = "#e5484d";

  var css = {};
  function readColors() {
    var cs = getComputedStyle(document.documentElement);
    ["--text", "--muted", "--bg", "--card", "--accent", "--rule"].forEach(function (k) {
      css[k] = cs.getPropertyValue(k).trim() || "#888";
    });
    css.dark = document.documentElement.getAttribute("data-theme") === "dark";
  }
  function rgba(color, alpha) {
    var m = /^#([0-9a-f]{6})$/i.exec(color);
    if (!m) return color;
    var n = parseInt(m[1], 16);
    return "rgba(" + (n >> 16) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + alpha + ")";
  }

  // ----------------------------------------------------------------- geometry
  var W = 0, H = 0, dpr = 1, x0 = 0, dx = 0;
  var CY = 50, AMP = 15, OPEN = 25, CYR = 104, CYP = 146;
  var END = N + 9;
  var pos = END, turn = 0, wiggle = 0;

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
    return (1 - away) * (yBot(i) + 14) + away * (CYR + 2.2 * Math.sin(i * 0.9 + wiggle));
  }

  function resize() {
    var r = canvas.getBoundingClientRect();
    W = r.width;
    H = r.height;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    x0 = Math.max(10, Math.min(30, W * 0.025));
    dx = (W - 2 * x0) / N;
    draw();
  }

  // --------------------------------------------------------------- the cycle
  // Times in ms within one cycle: transcription, translation trailing it,
  // a hold to read the name, then decay.
  var T_TX = 5400, R_START = 1500, R_STEP = 330, HOLD_UNTIL = 11500, FADE = 900;
  var CYCLE = HOLD_UNTIL + FADE;
  var STILL = 9000; // the moment shown when nothing moves
  var clock = reduceMotion ? STILL : 0;
  var born = [];

  function ease(p) {
    return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
  }
  function polymeraseAt(t) {
    return -9 + (END + 9) * ease(Math.min(1, t / T_TX));
  }
  function codonsToRead() {
    if (tr.startLost) return 0;
    return tr.stop >= 0 ? tr.stop + 1 : tr.res.length;
  }
  // How many codons the ribosome has read (fractional), never past the RNA.
  function ribosomeAt(t, p) {
    var read = (t - R_START) / R_STEP;
    var made = (p - 0.5 - 6) / 3;
    return Math.max(0, Math.min(read, made, codonsToRead()));
  }

  // ------------------------------------------------------------------ drawing
  var hoverCol = -1;
  var mutated = {};

  function line(xa, ya, xb, yb, color) {
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.moveTo(xa, ya);
    ctx.lineTo(xb, yb);
    ctx.stroke();
  }

  function strand(yf, front, width, alpha) {
    var sign = yf === yTop ? 1 : -1;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.strokeStyle = css["--muted"];
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    var drawing = false;
    for (var i = -0.5; i <= N - 0.5 + 1e-6; i += 0.2) {
      var facing = open(i) > 0.35 || Math.cos(phase(i)) * sign >= 0;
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

  function backOut(t) {
    var c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function draw(now) {
    if (!W) return;
    now = now || performance.now();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    var t = clock;
    pos = polymeraseAt(t);
    var ribo = ribosomeAt(t, pos);
    var need = codonsToRead();
    var doneAt = R_START + need * R_STEP;
    var decay = t > HOLD_UNTIL ? Math.max(0, 1 - (t - HOLD_UNTIL) / FADE) : 1;
    var riboAlpha = need === 0 || t < R_START ? 0 : ribo >= need ? Math.max(0, 1 - (t - doneAt) / 450) : 1;

    // The codon under the pointer, highlighted from the DNA down to the protein.
    if (hoverCol >= 0) {
      var hc = Math.floor(hoverCol / 3);
      roundRect(xAt(hc * 3) - dx / 2, 2, dx * 3, H - 4, 8);
      ctx.fillStyle = rgba(css["--accent"], css.dark ? 0.16 : 0.08);
      ctx.fill();
      ctx.strokeStyle = rgba(css["--accent"], 0.35);
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // RNA polymerase: a soft blob around the open bubble.
    if (pos > -6 && pos < N + 6) {
      var px = xAt(pos - 0.5);
      var g = ctx.createRadialGradient(px, CY + 6, 4, px, CY + 6, dx * 6 + 26);
      g.addColorStop(0, rgba(css["--accent"], css.dark ? 0.32 : 0.2));
      g.addColorStop(1, rgba(css["--accent"], 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(px, CY + 6, dx * 6 + 26, 46, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // The double helix: back halves, base pairs, front halves.
    strand(yTop, false, 1.4, 0.35);
    strand(yBot, false, 1.4, 0.35);
    ctx.lineCap = "round";
    var rung = Math.max(1.6, Math.min(3, dx * 0.16));
    for (var i = 0; i < N; i++) {
      var x = xAt(i), a = yTop(i), b = yBot(i);
      var base = seq[i], partner = PAIR[base];
      ctx.lineWidth = rung;
      ctx.globalAlpha = 0.9;
      if (open(i) <= 0.35) {
        var m = (a + b) / 2;
        line(x, a, x, m, BASE[base]);
        line(x, m, x, b, BASE[partner]);
      } else {
        line(x, a, x, a + 8, BASE[base]);
        line(x, b, x, b + 7, BASE[partner]);
      }
    }
    ctx.globalAlpha = 1;
    strand(yTop, true, 2.2, 0.9);
    strand(yBot, true, 2.2, 0.9);

    // Variants: a lollipop above each mutated base, as in a variant track.
    Object.keys(mutated).forEach(function (k) {
      var vx = xAt(Number(k));
      ctx.lineWidth = 1.4;
      line(vx, 12, vx, CY - AMP - 6, rgba(MUT, 0.7));
      ctx.fillStyle = MUT;
      ctx.beginPath();
      ctx.arc(vx, 10, 4, 0, Math.PI * 2);
      ctx.fill();
    });

    // RNA: everything the polymerase has passed.
    var made = Math.min(N, pos - 0.5);
    if (made > 0 && decay > 0) {
      ctx.globalAlpha = 0.95 * decay;
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = BASE.U;
      ctx.beginPath();
      for (var s = -0.5; s <= made - 0.5 + 1e-6; s += 0.2) {
        if (s === -0.5) ctx.moveTo(xAt(s), yRNA(s));
        else ctx.lineTo(xAt(s), yRNA(s));
      }
      ctx.stroke();
      var letters = dx >= 17;
      var reading = Math.floor(ribo);
      ctx.textAlign = "center";
      for (var j = 0; j < Math.floor(made); j++) {
        var rb = seq[j] === "T" ? "U" : seq[j];
        var ry = yRNA(j);
        ctx.globalAlpha = decay;
        ctx.lineWidth = rung;
        line(xAt(j), ry, xAt(j), ry - 7, BASE[rb]);
        if (letters && pos - 6.5 - j > 3) {
          var inCodon = riboAlpha > 0.2 && Math.floor(j / 3) === reading && reading < need;
          ctx.font = (inCodon ? "800 " : "600 ") + (dx >= 22 ? 11 : 10) + "px Archivo, system-ui, sans-serif";
          ctx.fillStyle = mutated[j] ? MUT : BASE[rb];
          ctx.fillText(rb, xAt(j), ry + 14);
        }
      }
      ctx.globalAlpha = 1;
    }

    // The ribosome: two subunits clamped on the RNA over the codon it reads.
    if (riboAlpha > 0 && decay > 0) {
      var rc = Math.min(ribo, need - 0.001);
      var whole = Math.floor(rc), part = rc - whole;
      // It steps codon to codon: quick moves, short pauses.
      var stepped = whole + smooth((part - 0.55) / 0.45);
      var rx = xAt(stepped * 3 + 1);
      ctx.globalAlpha = riboAlpha * decay;
      ctx.fillStyle = rgba(css["--muted"], css.dark ? 0.3 : 0.2);
      ctx.strokeStyle = rgba(css["--muted"], 0.55);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(rx, CYR - 8, dx * 2.1 + 8, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(rx, CYR + 15, dx * 1.6 + 6, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Protein: one bead per codon the ribosome has read.
    var shown = Math.min(Math.floor(ribo + 1e-6), tr.res.length);
    for (var c = 0; c < CODONS; c++) {
      var ready = c < shown;
      if (ready && !born[c]) born[c] = now;
      if (!ready) born[c] = 0;
    }
    var r = Math.max(8, Math.min(12, dx * 1.15));
    if (decay > 0) {
      if (shown > 1) {
        ctx.strokeStyle = css["--muted"];
        ctx.globalAlpha = 0.45 * decay;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (var k = 0; k < shown; k++) {
          var bx0 = xAt(k * 3 + 1);
          if (k === 0) ctx.moveTo(bx0, CYP);
          else ctx.lineTo(bx0, CYP);
        }
        ctx.stroke();
      }
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (var q = 0; q < shown; q++) {
        var bx = xAt(q * 3 + 1);
        var age = reduceMotion || !running ? 1 : Math.min(1, (now - born[q]) / 380);
        var sc = backOut(age);
        var aa = tr.res[q];
        var changed = aa !== ORIGINAL_RES[q];
        ctx.globalAlpha = decay;
        ctx.beginPath();
        ctx.arc(bx, CYP, r * sc, 0, Math.PI * 2);
        ctx.fillStyle = aa === "M" ? css["--card"] : aminoColor(aa);
        ctx.fill();
        ctx.lineWidth = changed ? 2.5 : 1.5;
        ctx.strokeStyle = changed ? MUT : aa === "M" ? css["--muted"] : aminoColor(aa);
        ctx.stroke();
        if (sc > 0.6) {
          ctx.fillStyle = aa === "M" ? css["--muted"] : "#ffffff";
          ctx.font = "700 " + Math.round(r * 1.05) + "px Archivo, system-ui, sans-serif";
          ctx.fillText(aa, bx, CYP + 0.5);
        }
      }
      // The stop codon ends the chain with a bar (red if a mutation made it).
      if (tr.stop >= 0 && ribo >= tr.stop + 1 - 1e-6) {
        var sx = xAt(tr.stop * 3 + 1);
        ctx.globalAlpha = decay;
        ctx.fillStyle = tr.stop !== CODONS - 1 ? MUT : css["--muted"];
        ctx.fillRect(sx - 1.5, CYP - r * 0.7, 3, r * 1.4);
      }
      ctx.textBaseline = "alphabetic";
      ctx.globalAlpha = 1;
    }
  }

  // --------------------------------------------------------------- animation
  var running = false, raf = 0, last = 0, visible = false, paused = false;

  function frame(now) {
    raf = 0;
    if (!running) return;
    var dt = last ? Math.min(50, now - last) : 16;
    last = now;
    clock += dt;
    if (clock >= CYCLE) {
      clock = 0;
      born = [];
    }
    turn += dt * 0.0007;
    wiggle += dt * 0.003;
    draw(now);
    raf = requestAnimationFrame(frame);
  }

  function update() {
    var should = visible && !paused && !document.hidden && !reduceMotion;
    if (should === running) return;
    running = should;
    if (running) {
      last = 0;
      raf = requestAnimationFrame(frame);
    } else {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  }

  function setPaused(p) {
    paused = p;
    if (playBtn) {
      playBtn.classList.toggle("is-paused", p);
      playBtn.querySelector(".label").textContent = p ? "Play" : "Pause";
      playBtn.setAttribute("aria-label", p ? "Play the animation" : "Pause the animation");
    }
    update();
    if (p) draw();
  }

  if (playBtn) {
    if (reduceMotion) playBtn.hidden = true;
    playBtn.addEventListener("click", function () { setPaused(!paused); });
  }
  document.addEventListener("visibilitychange", update);

  // ---------------------------------------------------------- codons and SNVs
  function colAt(e) {
    var r = canvas.getBoundingClientRect();
    var col = Math.floor((e.clientX - r.left - x0) / dx);
    return col >= 0 && col < N ? col : -1;
  }

  function aminoName(aa) {
    if (aa === "*") return "stop";
    return THREE[aa] + " (" + aa + ")" + (aa === "O" ? ", pyrrolysine" : "");
  }

  function showTip(col) {
    if (!tipEl) return;
    if (col < 0) {
      tipEl.hidden = true;
      return;
    }
    var c = Math.floor(col / 3);
    var rnaCodon = codonAt(c).replace(/T/g, "U");
    tipEl.textContent = "";
    var strong = document.createElement("strong");
    strong.textContent = "Codon " + (c + 1) + ": " + rnaCodon + " → " + aminoName(aminoOf(codonAt(c)));
    tipEl.appendChild(strong);
    var hint = document.createElement("span");
    hint.textContent = "Click a base to mutate it";
    tipEl.appendChild(hint);
    tipEl.hidden = false;
    var cx = xAt(c * 3 + 1);
    var tw = tipEl.offsetWidth;
    var left = Math.max(tw / 2, Math.min(W - tw / 2, cx));
    tipEl.style.left = left.toFixed(1) + "px";
    tipEl.style.setProperty("--ax", (cx - left).toFixed(1) + "px");
  }

  // The name part of the protein: residues 2-8 and 9 onwards (after the Met).
  function proteinText() {
    if (tr.startLost) return "";
    var first = tr.res.slice(1, 8).join(""), rest = tr.res.slice(8).join("");
    return (first + (rest ? " " + rest : "")).trim();
  }

  // One substitution, described as a variant annotator would.
  function describe(col, ref, alt, before) {
    var c = Math.floor(col / 3);
    var was = aminoOf(codonAt(c, before)), now = aminoOf(codonAt(c));
    var hgvs = "c." + (col + 1) + ref + ">" + alt;
    var p, effect;
    if (c === 0 && was === "M" && now !== "M") {
      p = "p.Met1?";
      effect = "start lost";
    } else if (was === now) {
      p = "p." + THREE[was] + (c + 1) + "=";
      effect = "synonymous variant";
    } else if (now === "*") {
      p = "p." + THREE[was] + (c + 1) + "Ter";
      effect = "stop gained";
    } else if (was === "*") {
      p = "p.Ter" + (c + 1) + THREE[now];
      effect = "stop lost";
    } else {
      p = "p." + THREE[was] + (c + 1) + THREE[now];
      effect = "missense variant";
    }
    return hgvs + ", " + p + ": " + effect;
  }

  function report(text) {
    if (!variantEl) return;
    var count = Object.keys(mutated).length;
    variantEl.textContent = "";
    if (!count) return;
    if (count > 1) variantEl.appendChild(document.createTextNode(count + " variants. Latest: "));
    var strong = document.createElement("strong");
    strong.textContent = text;
    variantEl.appendChild(strong);
    var protein = proteinText();
    variantEl.appendChild(document.createTextNode(
      tr.startLost ? ". No protein: the start codon is gone." :
      protein ? ". The protein now reads " + protein + "." : ". The protein is only its first methionine."
    ));
  }

  function mutate(col) {
    var before = seq.slice();
    var ref = seq[col];
    var alt = NEXT[ref];
    seq[col] = alt;
    if (seq[col] === ORIGINAL[col]) delete mutated[col];
    else mutated[col] = true;
    translate();
    if (resetBtn) resetBtn.hidden = !Object.keys(mutated).length;
    var count = Object.keys(mutated).length;
    if (count) report(describe(col, ref, alt, before));
    else if (variantEl) variantEl.textContent = "Back to the original sequence.";
    showTip(col);
    if (!running) draw();
  }

  canvas.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse") return;
    var col = colAt(e);
    if (col !== hoverCol) {
      hoverCol = col;
      showTip(col);
      if (!running) draw();
    }
  });
  canvas.addEventListener("pointerleave", function () {
    hoverCol = -1;
    showTip(-1);
    if (!running) draw();
  });
  var tipTimer = 0;
  var lastPointer = "mouse";
  canvas.addEventListener("pointerdown", function (e) { lastPointer = e.pointerType; });
  canvas.addEventListener("click", function (e) {
    var col = colAt(e);
    if (col < 0) return;
    if (lastPointer !== "mouse") {
      hoverCol = col;
      clearTimeout(tipTimer);
      tipTimer = setTimeout(function () {
        hoverCol = -1;
        showTip(-1);
        if (!running) draw();
      }, 2600);
    }
    mutate(col);
  });

  if (resetBtn) {
    resetBtn.addEventListener("click", function () {
      seq = ORIGINAL.split("");
      mutated = {};
      translate();
      resetBtn.hidden = true;
      if (variantEl) variantEl.textContent = "";
      if (!running) draw();
    });
  }

  // --------------------------------------------------------------- start up
  readColors();
  new MutationObserver(function () {
    readColors();
    if (!running) draw();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas);
  else window.addEventListener("resize", resize);
  resize();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { draw(); });

  if (reduceMotion || !("IntersectionObserver" in window)) {
    clock = STILL;
    visible = !reduceMotion;
    update();
    draw();
  } else {
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      update();
    }, { threshold: 0.25 }).observe(canvas);
  }
})();
