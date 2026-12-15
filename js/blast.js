/* Search the whole page, the way BLAST searches a database. Press "/" (or
   the search button in the header), type anything, and every skill, role,
   project, degree and pipeline step on the page is aligned against it with
   a real local alignment (Smith-Waterman: +2 for a match, -1 for a
   mismatch, -2 for a gap), so a typo still finds its match. Hits are listed
   best first, each drawn as an alignment: Query over Sbjct, with a bar for
   every matching letter and the identities counted. Choosing one jumps to
   it on the page. Everything searched comes from js/data.js. */
(function () {
  "use strict";

  var data = window.PORTFOLIO || {};
  var openBtn = document.getElementById("search-open");
  if (!openBtn || !window.HTMLDialogElement) {
    if (openBtn) openBtn.hidden = true;
    return;
  }
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }
  function plain(text) {
    return String(text || "").replace(/\*\*/g, "");
  }
  // Letters are compared without case, and a hyphen counts as a space, so
  // "single cell" finds "single-cell".
  function norm(text) {
    return String(text).toLowerCase().replace(/[-_]/g, " ").replace(/[\u2018\u2019]/g, "'");
  }
  function slug(text) {
    return String(text).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }

  // ------------------------------------------------------------ the database
  var entries = [];
  function add(kind, title, text, where, go) {
    text = plain(text);
    if (!text) return;
    entries.push({ kind: kind, title: plain(title), text: text, lower: norm(text), where: where, go: go });
  }
  function card(id) {
    return function () { flash(document.getElementById(id)); };
  }

  (data.skills || []).forEach(function (area) {
    var branches = area.branches || [{ name: area.group, items: area.items || [] }];
    add("Skill", area.group, area.group + ": " + branches.map(function (b) { return b.name; }).join(", "), "Figure 2b, a cluster of the skill network", function () {
      if (window.skillNet && window.skillNet.focusArea) window.skillNet.focusArea(area.group);
      else flash(document.getElementById("skill-list"));
    });
    branches.forEach(function (b) {
      (b.items || []).forEach(function (item) {
        var name = typeof item === "string" ? item : item.name;
        add("Skill", name, name, area.group + " › " + b.name, function () {
          if (window.skillNet && window.skillNet.focus) window.skillNet.focus(name);
          else flash(document.getElementById("skill-list"));
        });
      });
    });
  });
  (data.skillMap || []).forEach(function (line, li) {
    add("Pipeline", line.name + " line", line.name + ": " + (line.note || ""), "Figure 2a, the skills map", function () {
      if (window.metroMap && window.metroMap.pick) window.metroMap.pick(li);
      else flash(document.getElementById("metro"));
    });
    (line.stops || []).forEach(function (st) {
      var name = Array.isArray(st) ? st[0] : st.name, note = Array.isArray(st) ? st[1] : st.note;
      add("Pipeline", name + " (" + line.name + ")", name + ": " + note, "Figure 2a, the " + line.name + " line", function () {
        if (window.metroMap && window.metroMap.pick) window.metroMap.pick(li);
        else flash(document.getElementById("metro"));
      });
    });
  });
  (data.experience || []).forEach(function (job) {
    var id = "xp-" + slug(job.org);
    var where = [job.org, job.start && job.end ? job.start + " – " + job.end : ""].filter(Boolean).join(", ");
    add("Experience", job.role, job.role + ", " + job.org + (job.team ? ", " + job.team : ""), where, card(id));
    (job.points || []).forEach(function (p) { add("Experience", job.role, p, where, card(id)); });
    (job.tags || []).forEach(function (t) { add("Experience", t, t, where, card(id)); });
  });
  (data.projects || []).forEach(function (p) {
    var id = "pj-" + slug(p.title);
    var where = "Project" + (p.figureLabel ? ", Figure " + p.figureLabel : "");
    add("Project", p.title, p.title, where, card(id));
    (p.points || []).forEach(function (pt) { add("Project", p.short || p.title, pt, where, card(id)); });
    (p.tools || []).forEach(function (t) { add("Project", t, t + ", in " + (p.short || p.title), where, card(id)); });
  });
  (data.education || []).forEach(function (ed) {
    var id = "edu-" + slug(ed.school);
    var where = ed.school + (ed.start ? ", " + ed.start + " – " + ed.end : "");
    add("Education", ed.degree, ed.degree + ", " + ed.school + (ed.gpa ? ", GPA " + ed.gpa : ""), where, card(id));
    (ed.courses || []).forEach(function (c) { add("Education", c, c, where, card(id)); });
  });
  (data.about || []).forEach(function (para) {
    add("About", "About", para, "About", function () { flash(document.getElementById("about-text") || document.getElementById("about")); });
  });

  // ----------------------------------------------------- Smith-Waterman
  var MATCH = 2, MISMATCH = -1, GAP = -2;
  var H = [], T = [];
  function align(q, s) {
    var m = q.length, n = s.length, best = 0, bi = 0, bj = 0;
    var w = n + 1;
    if (H.length < (m + 1) * w) {
      H = new Int16Array((m + 1) * w);
      T = new Uint8Array((m + 1) * w);
    } else {
      H.fill(0, 0, (m + 1) * w);
    }
    for (var i = 1; i <= m; i++) {
      var qc = q.charCodeAt(i - 1);
      for (var j = 1; j <= n; j++) {
        var d = H[(i - 1) * w + j - 1] + (qc === s.charCodeAt(j - 1) ? MATCH : MISMATCH);
        var u = H[(i - 1) * w + j] + GAP;
        var l = H[i * w + j - 1] + GAP;
        var v = 0, t = 0;
        if (d > v) { v = d; t = 1; }
        if (u > v) { v = u; t = 2; }
        if (l > v) { v = l; t = 3; }
        H[i * w + j] = v;
        T[i * w + j] = t;
        if (v > best) { best = v; bi = i; bj = j; }
      }
    }
    if (!best) return null;
    // trace back to the start of the local alignment
    var aq = "", as = "", mid = "", i2 = bi, j2 = bj, ident = 0, len = 0;
    while (i2 > 0 && j2 > 0 && H[i2 * w + j2] > 0) {
      var tt = T[i2 * w + j2];
      if (tt === 1) {
        var a = q.charAt(i2 - 1), b = s.charAt(j2 - 1);
        aq = a + aq;
        as = b + as;
        mid = (a === b ? "|" : " ") + mid;
        if (a === b) ident++;
        i2--;
        j2--;
      } else if (tt === 2) {
        aq = q.charAt(i2 - 1) + aq;
        as = "-" + as;
        mid = " " + mid;
        i2--;
      } else {
        aq = "-" + aq;
        as = s.charAt(j2 - 1) + as;
        mid = " " + mid;
        j2--;
      }
      len++;
    }
    return { score: best, qStart: i2 + 1, qEnd: bi, sStart: j2 + 1, sEnd: bj, q: aq, s: as, mid: mid, ident: ident, len: len };
  }

  function search(query) {
    var q = norm(query).replace(/\s+/g, " ").trim().slice(0, 60);
    if (!q) return [];
    var perfect = MATCH * q.length;
    var floor = q.length <= 3 ? perfect : Math.max(6, Math.ceil(perfect * 0.58));
    var hits = [];
    entries.forEach(function (e) {
      var r = align(q, e.lower);
      if (!r || r.score < floor) return;
      // the subject letters as written on the page, not lowercased
      var original = "", k = r.sStart - 1;
      for (var c = 0; c < r.s.length; c++) {
        if (r.s.charAt(c) === "-") original += "-";
        else original += e.text.charAt(k++);
      }
      r.sShown = original;
      hits.push({ e: e, r: r });
    });
    hits.sort(function (a, b) {
      return b.r.score - a.r.score || a.e.text.length - b.e.text.length;
    });
    // one hit per place on the page, best first
    var seen = {}, out = [];
    hits.forEach(function (h) {
      // roles, projects and degrees: one hit per card
      var key = h.e.kind + "|" + h.e.where;
      if (h.e.kind === "Skill" || h.e.kind === "Pipeline") key += "|" + h.e.text;
      if (seen[key]) return;
      seen[key] = true;
      out.push(h);
    });
    return out.slice(0, 12);
  }

  // ------------------------------------------------------------ the dialog
  var dialog = el("dialog", "blast");
  dialog.setAttribute("aria-label", "Search this page");
  var panel = el("div", "blast-panel");
  var head = el("div", "blast-head");
  var label = el("label", "blast-label");
  label.setAttribute("for", "blast-q");
  label.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5l5 5"/></svg><span class="visually-hidden">Search this page</span>';
  var input = el("input", "blast-input");
  input.id = "blast-q";
  input.type = "search";
  input.autocomplete = "off";
  input.spellcheck = false;
  input.placeholder = "Search, e.g. single-cell, Nextflow, GLIPH2";
  input.setAttribute("role", "combobox");
  input.setAttribute("aria-expanded", "false");
  input.setAttribute("aria-controls", "blast-hits");
  input.setAttribute("aria-autocomplete", "list");
  var close = el("button", "blast-close", "Esc");
  close.type = "button";
  close.setAttribute("aria-label", "Close search");
  head.appendChild(label);
  head.appendChild(input);
  head.appendChild(close);
  var meta = el("p", "blast-meta");
  var hitsBox = el("ol", "blast-hits");
  hitsBox.id = "blast-hits";
  hitsBox.setAttribute("role", "listbox");
  hitsBox.setAttribute("aria-label", "Results");
  var status = el("p", "visually-hidden");
  status.setAttribute("role", "status");
  var foot = el("p", "blast-foot");
  foot.innerHTML = "<kbd>↑</kbd><kbd>↓</kbd> to choose, <kbd>Enter</kbd> to go there, <kbd>Esc</kbd> to close";
  [head, meta, hitsBox, status, foot].forEach(function (n) { panel.appendChild(n); });
  dialog.appendChild(panel);
  document.body.appendChild(dialog);

  var SUGGEST = ["single-cell", "Nextflow", "GLIPH2", "spatial", "AlphaFold", "DESeq2"];
  var results = [], active = -1;

  function databaseLine() {
    meta.textContent = "";
    meta.appendChild(document.createTextNode("Database: this page, " + entries.length + " entries. Aligned with Smith-Waterman, so typos still match."));
  }

  function render() {
    var q = input.value;
    hitsBox.textContent = "";
    active = -1;
    if (!q.trim()) {
      databaseLine();
      var li = el("li", "blast-suggest");
      li.appendChild(el("span", "blast-try", "Try"));
      SUGGEST.forEach(function (word) {
        var b = el("button", "blast-chip", word);
        b.type = "button";
        b.addEventListener("click", function () {
          input.value = word;
          render();
          input.focus();
        });
        li.appendChild(b);
      });
      hitsBox.appendChild(li);
      input.setAttribute("aria-expanded", "false");
      status.textContent = "";
      return;
    }
    results = search(q);
    meta.textContent = results.length
      ? results.length + (results.length === 1 ? " hit" : " hits") + ", best first."
      : "";
    if (!results.length) {
      var none = el("li", "blast-none");
      none.appendChild(el("strong", "", "No significant similarity found."));
      none.appendChild(el("span", "", " That’s what BLAST says when nothing matches. Try a tool name, like Scanpy or Nextflow."));
      hitsBox.appendChild(none);
      input.setAttribute("aria-expanded", "false");
      status.textContent = "No results.";
      return;
    }
    results.forEach(function (h, i) {
      var r = h.r, e = h.e;
      var li = el("li", "blast-hit");
      li.id = "blast-hit-" + i;
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", "false");
      var top = el("div", "hit-top");
      top.appendChild(el("span", "hit-kind kind-" + e.kind.toLowerCase(), e.kind));
      top.appendChild(el("span", "hit-title", e.title));
      var pct = Math.round((r.ident / Math.max(1, r.len)) * 100);
      top.appendChild(el("span", "hit-score", "Score " + r.score + ", identities " + r.ident + "/" + r.len + " (" + pct + "%)"));
      li.appendChild(top);
      li.appendChild(el("p", "hit-where", e.where));
      var pre = el("pre", "hit-aln");
      pre.setAttribute("aria-hidden", "true");
      var w = String(Math.max(r.sEnd, r.qEnd)).length;
      function pad(n) {
        n = String(n);
        while (n.length < w) n = " " + n;
        return n;
      }
      var gap = "      " + new Array(w + 2).join(" ");
      pre.appendChild(document.createTextNode("Query  " + pad(r.qStart) + " "));
      pre.appendChild(el("b", "aln-q", r.q));
      pre.appendChild(document.createTextNode(" " + r.qEnd + "\n" + gap + " "));
      pre.appendChild(el("span", "aln-mid", r.mid));
      pre.appendChild(document.createTextNode("\nSbjct  " + pad(r.sStart) + " "));
      pre.appendChild(el("b", "aln-s", r.sShown));
      pre.appendChild(document.createTextNode(" " + r.sEnd));
      li.appendChild(pre);
      // the matched words in their sentence, for longer entries
      if (e.text !== e.title && e.text.length > r.sShown.length + 4) {
        var ctx = el("p", "hit-context");
        var a0 = Math.max(0, r.sStart - 1 - 48), b0 = Math.min(e.text.length, r.sEnd + 60);
        ctx.appendChild(document.createTextNode((a0 > 0 ? "…" : "") + e.text.slice(a0, r.sStart - 1)));
        ctx.appendChild(el("mark", "", e.text.slice(r.sStart - 1, r.sEnd)));
        ctx.appendChild(document.createTextNode(e.text.slice(r.sEnd, b0) + (b0 < e.text.length ? "…" : "")));
        li.appendChild(ctx);
      }
      li.addEventListener("click", function () { choose(i); });
      li.addEventListener("pointermove", function () { if (active !== i) setActive(i, false); });
      hitsBox.appendChild(li);
    });
    input.setAttribute("aria-expanded", "true");
    status.textContent = results.length + (results.length === 1 ? " result." : " results.");
    setActive(0, false);
  }

  function setActive(i, scroll) {
    var items = hitsBox.querySelectorAll(".blast-hit");
    if (!items.length) return;
    active = (i + items.length) % items.length;
    Array.prototype.forEach.call(items, function (li, k) {
      li.setAttribute("aria-selected", String(k === active));
      li.classList.toggle("active", k === active);
    });
    input.setAttribute("aria-activedescendant", "blast-hit-" + active);
    if (scroll !== false) items[active].scrollIntoView({ block: "nearest" });
  }

  function choose(i) {
    var h = results[i];
    if (!h) return;
    hide();
    setTimeout(function () { h.e.go(); }, 30);
  }

  var timer = 0;
  input.addEventListener("input", function () {
    clearTimeout(timer);
    timer = setTimeout(render, 60);
  });
  input.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      e.preventDefault();
      hide();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive(active + 1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive(active - 1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      clearTimeout(timer);
      if (input.value.trim() && !results.length) render();
      if (active >= 0) choose(active);
    }
  });
  close.addEventListener("click", hide);
  dialog.addEventListener("click", function (e) {
    if (e.target === dialog) hide();
  });

  var lastFocus = null;
  function show() {
    if (dialog.open) return;
    lastFocus = document.activeElement;
    dialog.showModal();
    document.documentElement.classList.add("blast-open");
    render();
    input.focus();
    input.select();
  }
  function hide() {
    if (!dialog.open) return;
    dialog.close();
  }
  dialog.addEventListener("close", function () {
    document.documentElement.classList.remove("blast-open");
    if (lastFocus && lastFocus.focus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
  });
  openBtn.addEventListener("click", show);
  document.addEventListener("keydown", function (e) {
    if (dialog.open) return;
    var t = e.target, typing = t && (t.isContentEditable || /^(input|textarea|select)$/i.test(t.tagName));
    if ((e.key === "/" && !typing) || ((e.metaKey || e.ctrlKey) && (e.key === "k" || e.key === "K"))) {
      e.preventDefault();
      show();
    }
  });

  // ------------------------------------------------------ going to a hit
  function flash(node) {
    if (!node) return;
    node.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
    node.classList.remove("flash");
    void node.offsetWidth;
    node.classList.add("flash");
    setTimeout(function () { node.classList.remove("flash"); }, 2200);
  }
  window.blastFlash = flash;
})();
