/* Table 1, in About: my work in numbers, laid out like the General
   Statistics table at the top of a MultiQC report. Each row is a number
   from a role, project or degree on the page, with a bar behind it the way
   MultiQC shades its cells (counts on a log scale, percentages on a linear
   one). Columns sort by clicking their heads, and clicking a row goes to the
   card the number comes from. The numbers are `stats` in js/data.js. */
(function () {
  "use strict";

  var data = window.PORTFOLIO || {};
  var rows = (data.stats || []).filter(function (r) { return r && r.metric && r.value !== undefined; });
  var host = document.getElementById("about-text");
  if (!host || !rows.length) return;
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }
  function slug(text) {
    return String(text).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }

  // Each sample gets the colour of the card it comes from.
  function colorFor(id) {
    var c = "";
    (data.projects || []).forEach(function (p) { if ("pj-" + slug(p.title) === id) c = p.accent; });
    (data.education || []).forEach(function (e) { if ("edu-" + slug(e.school) === id) c = c || e.accent; });
    return c || "#1f7fc4";
  }
  var maxCount = 1;
  rows.forEach(function (r) {
    if (!r.unit && !r.max) maxCount = Math.max(maxCount, r.value);
  });
  rows.forEach(function (r, i) {
    r.i = i;
    r.color = colorFor(r.goto || "");
    r.share = r.unit === "%" ? r.value / 100 : r.max ? r.value / r.max : Math.log10(Math.max(1, r.value)) / Math.log10(maxCount);
    r.share = Math.max(0.04, Math.min(1, r.share));
  });

  var fig = el("figure", "mqc");
  fig.setAttribute("aria-labelledby", "mqc-caption");
  var head = el("div", "mqc-head");
  head.appendChild(el("h3", "mqc-title", "General statistics"));
  head.appendChild(el("p", "mqc-count", "Showing " + rows.length + "/" + rows.length + " rows and 3/3 columns."));
  fig.appendChild(head);

  var scroll = el("div", "mqc-scroll");
  var table = el("table", "mqc-table");
  var thead = el("thead");
  var tr = el("tr");
  var COLS = [
    { key: "sample", label: "Sample" },
    { key: "metric", label: "Metric" },
    { key: "share", label: "Value", num: true },
  ];
  var sortKey = null, sortDir = 1;
  var heads = COLS.map(function (col) {
    var th = el("th", col.num ? "num" : "");
    th.scope = "col";
    th.setAttribute("aria-sort", "none");
    var b = el("button", "mqc-sort", col.label);
    b.type = "button";
    b.appendChild(el("span", "mqc-arrow"));
    b.addEventListener("click", function () {
      if (sortKey === col.key) sortDir = -sortDir;
      else {
        sortKey = col.key;
        sortDir = col.num ? -1 : 1;
      }
      draw();
    });
    th.appendChild(b);
    tr.appendChild(th);
    return { th: th, col: col };
  });
  thead.appendChild(tr);
  table.appendChild(thead);
  var tbody = el("tbody");
  table.appendChild(tbody);
  scroll.appendChild(table);
  fig.appendChild(scroll);
  var cap = el("figcaption", "mqc-caption");
  cap.id = "mqc-caption";
  cap.appendChild(el("strong", "", "Table 1."));
  cap.appendChild(document.createTextNode(" My work in numbers, laid out like the General Statistics table of a MultiQC report. Each bar is shaded the way MultiQC shades its cells, and clicking a row goes to where the number comes from."));
  fig.appendChild(cap);
  host.appendChild(fig);

  function go(id) {
    var card = document.getElementById(id);
    if (!card) return;
    card.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
    card.classList.remove("flash");
    void card.offsetWidth;
    card.classList.add("flash");
    setTimeout(function () { card.classList.remove("flash"); }, 2200);
  }

  function draw() {
    var list = rows.slice();
    if (sortKey) {
      list.sort(function (a, b) {
        var x = a[sortKey], y = b[sortKey];
        var d = typeof x === "number" ? x - y : String(x).localeCompare(String(y));
        return d * sortDir || a.i - b.i;
      });
    }
    heads.forEach(function (h) {
      var on = h.col.key === sortKey;
      h.th.setAttribute("aria-sort", on ? (sortDir > 0 ? "ascending" : "descending") : "none");
    });
    tbody.textContent = "";
    list.forEach(function (r) {
      var row = el("tr");
      row.style.setProperty("--s", r.color);
      var sample = el("th", "mqc-sample");
      sample.scope = "row";
      sample.appendChild(el("span", "mqc-swatch"));
      sample.appendChild(document.createTextNode(r.sample));
      row.appendChild(sample);
      row.appendChild(el("td", "mqc-metric", r.metric));
      var val = el("td", "num mqc-value");
      var bar = el("span", "mqc-bar");
      bar.style.setProperty("--w", (r.share * 100).toFixed(1) + "%");
      val.appendChild(bar);
      val.appendChild(el("span", "mqc-num", r.shown || String(r.value)));
      row.appendChild(val);
      if (r.goto && document.getElementById(r.goto)) {
        row.tabIndex = 0;
        row.classList.add("is-link");
        row.setAttribute("aria-label", r.metric + ": " + (r.shown || r.value) + ", from " + r.sample + ". Go to its card.");
        row.addEventListener("click", function () { go(r.goto); });
        row.addEventListener("keydown", function (e) {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            go(r.goto);
          }
        });
      }
      tbody.appendChild(row);
    });
  }
  draw();

  // The bars grow in once, the first time the table is on screen.
  if (!reduceMotion && "IntersectionObserver" in window) {
    fig.classList.add("pre");
    var io = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      io.disconnect();
      requestAnimationFrame(function () { fig.classList.remove("pre"); });
    }, { threshold: 0.3 });
    io.observe(fig);
  }
})();
