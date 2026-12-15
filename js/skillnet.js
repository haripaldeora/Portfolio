/* Figure 2b: every skill as a network, drawn like a protein interaction
   network in STRING (skills in js/data.js). Each area is a cluster with a
   soft membrane around it, and related tools sit together inside it. The
   pipelines from Figure 2a run through the clusters as coloured paths. On
   wide screens a row of badges between the clusters stands for the roles
   and projects on this page, with a thin line to every skill their text
   mentions (found the way STRING's text mining finds links).
   The network is alive: skills drift a little, can be dragged around (the
   membrane stretches and the pipeline pulls along), and spring back.
   Pointing at a skill says where it's used; the search box lights up
   matching skills. A list of the same skills is kept for screen readers
   and print. Skills have class "locus" and their full name in data-skill,
   so js/metro.js can light up the stops of the line picked on the map. */
(function () {
  "use strict";

  var data = window.PORTFOLIO || {};
  var host = document.getElementById("skill-list");
  var areaData = (data.skills || []).filter(function (a) {
    return (a.branches && a.branches.length) || (a.items && a.items.length);
  });
  if (!host || !areaData.length) return;

  var NS = "http://www.w3.org/2000/svg";
  function mq(q) {
    return !!(window.matchMedia && window.matchMedia(q).matches);
  }
  var reduceMotion = mq("(prefers-reduced-motion: reduce)");
  var canDrag = mq("(hover: hover) and (pointer: fine)");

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
  function words(str) {
    return String(str).toLowerCase().split(/[\s,()\/]+/).filter(Boolean);
  }
  function slug(text) {
    return String(text).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }
  function mix(hex, other, t) {
    var a = parseInt(hex.slice(1), 16), b = parseInt(other.slice(1), 16);
    var r = Math.round(((a >> 16) & 255) * (1 - t) + ((b >> 16) & 255) * t);
    var g = Math.round(((a >> 8) & 255) * (1 - t) + ((b >> 8) & 255) * t);
    var bl = Math.round((a & 255) * (1 - t) + (b & 255) * t);
    return "#" + ((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1);
  }
  function joinNames(list) {
    if (list.length < 2) return list[0] || "";
    return list.slice(0, -1).join(", ") + " and " + list[list.length - 1];
  }

  // ---------------------------------------------------------------- model
  var areas = [], skills = [];
  areaData.forEach(function (a) {
    var area = { name: a.group, color: a.color || "#5d5878", branches: [], skills: [] };
    var list = a.branches && a.branches.length ? a.branches : [{ name: a.group, items: a.items }];
    list.forEach(function (b) {
      var branch = { name: b.name || a.group, area: area, skills: [] };
      (b.items || []).filter(Boolean).forEach(function (item) {
        var name = typeof item === "string" ? item : item.name;
        var sk = {
          name: name,
          label: (typeof item === "object" && item.short) || name,
          area: area,
          branch: branch,
          i: skills.length,
          links: [],
          hubs: [],
          lines: [],
          x: 0, y: 0, vx: 0, vy: 0, rx: 0, ry: 0, lw: 60,
          // each skill drifts on its own slow orbit
          w1: 0.00042 + ((skills.length * 37) % 23) * 0.000021,
          w2: 0.00051 + ((skills.length * 53) % 19) * 0.000024,
          p1: (skills.length * 2.399) % 6.283,
          p2: (skills.length * 1.618) % 6.283,
        };
        branch.skills.push(sk);
        area.skills.push(sk);
        skills.push(sk);
      });
      if (branch.skills.length) area.branches.push(branch);
    });
    if (area.skills.length) areas.push(area);
  });
  var total = skills.length;

  // Pipelines: consecutive stops on a line of the map (Figure 2a).
  function stopSkill(stopName) {
    var w = words(stopName);
    for (var i = 0; i < skills.length; i++) {
      var sw = words(skills[i].name);
      if (w.length && w.every(function (x) { return sw.indexOf(x) >= 0; })) return skills[i];
    }
    return null;
  }
  var paths = [];
  (data.skillMap || []).forEach(function (line) {
    var prev = null;
    (line.stops || []).forEach(function (st) {
      var sk = stopSkill(Array.isArray(st) ? st[0] : st.name);
      if (!sk) return;
      if (sk.lines.indexOf(line.name) < 0) sk.lines.push(line.name);
      if (prev && prev !== sk && prev.links.indexOf(sk) < 0) {
        paths.push({ a: prev, b: sk, color: line.color || prev.area.color });
        prev.links.push(sk);
        sk.links.push(prev);
      }
      prev = sk;
    });
  });

  // Roles and projects, joined to the skills their text mentions.
  function namesOf(sk) {
    var out = [sk.name, sk.label];
    var m = /^(.*?)\s*\((.*)\)\s*$/.exec(sk.name);
    if (m) {
      out.push(m[1]);
      m[2].split(/,\s*/).forEach(function (x) { out.push(x); });
    }
    if (sk.name.indexOf("/") > 0) sk.name.split("/").forEach(function (x) { out.push(x); });
    return out.filter(function (x, i, list) {
      return x && (x.length > 1 || /^[A-Z]$/.test(x)) && list.indexOf(x) === i;
    });
  }
  function mentions(text, name) {
    var exact = name.length <= 4 && name === name.toUpperCase();
    var base = name.length > 4 && /s$/i.test(name) ? name.slice(0, -1) : name;
    var re = new RegExp("(^|[^A-Za-z0-9-])" + base.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "s?(?=$|[^A-Za-z0-9-])", exact ? "" : "i");
    return re.test(text);
  }
  var hubs = [];
  function addHub(hub, text) {
    text = String(text).replace(/\*\*/g, "");
    hub.skills = skills.filter(function (sk) {
      return namesOf(sk).some(function (n) { return mentions(text, n); });
    });
    if (!hub.skills.length) return;
    hub.skills.forEach(function (sk) { sk.hubs.push(hub); });
    hubs.push(hub);
  }
  (data.experience || []).forEach(function (job) {
    addHub(
      { kind: "role", name: job.org, label: job.short || job.org, logo: job.logo, target: "xp-" + slug(job.org) },
      [job.role, job.org, job.team].concat(job.points || [], job.tags || []).join(" \n ")
    );
  });
  (data.projects || []).forEach(function (p) {
    addHub(
      { kind: "project", name: p.title, label: p.short || p.title, fig: p.figureLabel || "", target: "pj-" + slug(p.title) },
      [p.title, p.context].concat(p.points || [], p.tools || []).join(" \n ")
    );
  });

  // Skills used in more places are drawn larger, as STRING does for hubs.
  skills.forEach(function (sk) {
    sk.r = 4.6 + Math.min(4, sk.links.length + sk.hubs.length) * 0.85;
  });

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

  var stage = el("div", "net-stage");
  stage.tabIndex = 0;
  stage.setAttribute("role", "group");
  stage.setAttribute("aria-label", "Skill network, " + total + " skills. Use the arrow keys to step through them.");
  var svg = s("svg", { class: "net-svg", "aria-hidden": "true", focusable: "false" }, stage);
  var tip = el("div", "net-tip");
  tip.hidden = true;
  var live = el("p", "visually-hidden");
  live.setAttribute("aria-live", "polite");
  stage.appendChild(tip);
  stage.appendChild(live);

  // The same skills as a list, for screen readers and print.
  var list = el("div", "tree-list");
  areas.forEach(function (a, ai) {
    var section = el("section", "tl-clade");
    section.style.setProperty("--g", a.color);
    var h4 = el("h4", "tl-name", a.name);
    h4.id = "tl-clade-" + (ai + 1);
    section.setAttribute("aria-labelledby", h4.id);
    var count = el("span", "tl-count", String(a.skills.length));
    count.appendChild(el("span", "visually-hidden", " skills"));
    h4.appendChild(document.createTextNode(" "));
    h4.appendChild(count);
    section.appendChild(h4);
    var ul = el("ul", "tl-branches");
    a.branches.forEach(function (b) {
      var bli = el("li", "tl-branch");
      bli.appendChild(el("p", "tl-branch-name", b.name));
      var lv = el("ul", "tl-leaves");
      b.skills.forEach(function (sk) {
        var item = el("li", "locus", sk.name);
        item.setAttribute("data-skill", sk.name);
        lv.appendChild(item);
      });
      bli.appendChild(lv);
      ul.appendChild(bli);
    });
    section.appendChild(ul);
    list.appendChild(section);
  });

  var caption = el("figcaption", "tree-caption");
  caption.appendChild(el("strong", "", "Figure 2b."));
  var captionText = document.createTextNode("");
  caption.appendChild(captionText);

  host.textContent = "";
  host.classList.add("skillnet");
  [head, stage, list, caption].forEach(function (n) { host.appendChild(n); });

  // ------------------------------------------------------------- drawing
  var defs = s("defs", {}, svg);
  areas.forEach(function (a, i) {
    a.grad = "net-ball-" + i;
    var gr = s("radialGradient", { id: a.grad, cx: "36%", cy: "32%", r: "70%" }, defs);
    s("stop", { offset: "0%", "stop-color": mix(a.color, "#ffffff", 0.62) }, gr);
    s("stop", { offset: "48%", "stop-color": a.color }, gr);
    s("stop", { offset: "100%", "stop-color": mix(a.color, "#000000", 0.28) }, gr);
  });
  var gBlobs = s("g", { class: "net-blobs" }, svg);
  var gTitles = s("g", { class: "net-titles" }, svg);
  var gSpokes = s("g", { class: "net-spokes" }, svg);
  var gPaths = s("g", { class: "net-paths" }, svg);
  var gNodes = s("g", { class: "net-nodes" }, svg);

  areas.forEach(function (a) {
    a.blob = s("path", { class: "blob", style: "--g:" + a.color }, gBlobs);
    a.blob.addEventListener("pointerenter", function (e) {
      if (e.pointerType === "mouse" && !drag) setHover({ area: a });
    });
    a.blob.addEventListener("pointerleave", function (e) {
      if (e.pointerType === "mouse" && hover && hover.area === a) setHover(null);
    });
    a.title = s("text", { class: "area-title", style: "--g:" + a.color }, gTitles);
    a.title.textContent = a.name + " ";
    var c = s("tspan", { class: "area-count" }, a.title);
    c.textContent = String(a.skills.length);
  });
  paths.forEach(function (p) {
    p.el = s("line", { class: "path", style: "--p:" + p.color }, gPaths);
  });
  skills.forEach(function (sk) {
    var g = s("g", { class: "node locus", "data-skill": sk.name, style: "--g:" + sk.area.color }, gNodes);
    sk.hit = s("rect", { class: "hit", x: -11, y: -14, height: 28, rx: 8 }, g);
    s("circle", { class: "dot", r: f(sk.r), fill: "url(#" + sk.area.grad + ")" }, g);
    sk.text = s("text", { class: "name", x: f(sk.r + 6), y: 4.6 }, g);
    sk.text.textContent = sk.label;
    sk.g = g;
    g.addEventListener("pointerenter", function (e) {
      if (e.pointerType === "mouse" && !drag) setHover({ skill: sk });
    });
    g.addEventListener("pointerleave", function (e) {
      if (e.pointerType === "mouse" && !drag && hover && hover.skill === sk) setHover(null);
    });
    g.addEventListener("pointerdown", function (e) { grab(e, sk); });
  });

  // Roles and projects: real links (to their cards), laid over the map.
  var spokes = [];
  var railLabel = el("p", "net-rail-label", "Where I used them");
  railLabel.setAttribute("aria-hidden", "true");
  stage.appendChild(railLabel);
  hubs.forEach(function (h) {
    var a = el("a", "net-hub" + (h.kind === "role" ? " is-role" : ""));
    a.href = "#" + h.target;
    if (h.kind === "role" && h.logo) {
      var img = el("img");
      img.src = h.logo;
      img.alt = h.name;
      img.width = 86;
      img.height = 22;
      img.loading = "lazy";
      img.decoding = "async";
      a.appendChild(img);
    } else {
      if (h.fig) {
        a.appendChild(el("span", "hub-fig", h.fig));
        a.appendChild(document.createTextNode(" "));
      }
      a.appendChild(el("span", "hub-name", h.label));
    }
    var visible = h.kind === "role" && h.logo ? h.name : (h.fig ? h.fig + " " : "") + h.label;
    a.setAttribute("aria-label", visible + ": uses " + h.skills.length + (h.skills.length === 1 ? " skill" : " skills") + " on this map. Go to its card.");
    a.addEventListener("pointerenter", function (e) {
      if (e.pointerType === "mouse" && !drag) setHover({ hub: h });
    });
    a.addEventListener("pointerleave", function (e) {
      if (e.pointerType === "mouse" && hover && hover.hub === h) setHover(null);
    });
    a.addEventListener("focus", function () { setHover({ hub: h }); });
    a.addEventListener("blur", function () { setHover(null); });
    a.addEventListener("click", function (e) {
      e.preventDefault();
      go(h.target);
    });
    h.el = a;
    stage.appendChild(a);
    h.skills.forEach(function (sk) {
      spokes.push({ hub: h, skill: sk, el: s("line", { class: "spoke" }, gSpokes) });
    });
  });

  // Scroll to a role or project card and make it glow for a moment.
  function go(id) {
    var card = document.getElementById(id);
    if (!card) return;
    card.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
    card.classList.remove("flash");
    void card.offsetWidth;
    card.classList.add("flash");
    setTimeout(function () { card.classList.remove("flash"); }, 2200);
  }

  // ------------------------------------------------------------- layout
  // Each area gets a box in a grid: three across on wide screens (with the
  // roles and projects in a rail between the rows), two on tablets, one on
  // phones. Inside its box, an area's skills start in rows and then settle
  // like a small physics simulation: tools on the same branch pull
  // together, pipeline steps pull into a path, and names never overlap.
  var PAD = 16, TITLE = 34, ROW = 30, SLACK = 1.2, GAP_X = 26, GAP_Y = 22, RAIL = 96, MARGIN = 6;
  var W = 0, H = 0, railY = -1, withHubs = false;

  function measure() {
    skills.forEach(function (sk) {
      sk.lw = sk.text.getComputedTextLength() || sk.label.length * 7;
      sk.hit.setAttribute("width", f(sk.lw + sk.r + 23));
    });
  }
  function box(sk) {
    return { x1: sk.x - sk.r - 2, x2: sk.x + sk.r + 8 + sk.lw, y1: sk.y - 12, y2: sk.y + 12 };
  }
  function need(a, w) {
    var inner = w - 2 * PAD, x = 0, rows = 1;
    a.skills.forEach(function (sk) {
      var bw = sk.lw + 22 + MARGIN * 2;
      if (x > 0 && x + bw > inner) {
        rows++;
        x = 0;
      }
      x += bw;
    });
    a.rows = rows;
    return TITLE + 14 + (rows - 1) * ROW * SLACK + 12 + PAD;
  }
  function collide(list, pinnedSk) {
    for (var i = 0; i < list.length; i++) {
      for (var j = i + 1; j < list.length; j++) {
        var a = list[i], b = list[j];
        var A = box(a), B = box(b);
        var ox = Math.min(A.x2, B.x2) - Math.max(A.x1, B.x1) + MARGIN;
        var oy = Math.min(A.y2, B.y2) - Math.max(A.y1, B.y1) + MARGIN;
        if (ox <= 0 || oy <= 0) continue;
        var share = a === pinnedSk ? 0 : b === pinnedSk ? 1 : 0.5;
        if (ox < oy) {
          var sx = A.x1 + A.x2 < B.x1 + B.x2 ? -1 : 1;
          a.x += sx * ox * share;
          b.x -= sx * ox * (1 - share);
        } else {
          var sy = a.y < b.y ? -1 : 1;
          a.y += sy * oy * share;
          b.y -= sy * oy * (1 - share);
        }
      }
    }
  }
  function contain(list, R) {
    list.forEach(function (sk) {
      var x1 = R.x + PAD + 8, x2 = R.x + R.w - PAD - 14 - sk.lw;
      var y1 = R.y + TITLE + 14, y2 = R.y + R.h - PAD - 12;
      sk.x = Math.max(x1, Math.min(x2, sk.x));
      sk.y = Math.max(y1, Math.min(y2, sk.y));
    });
  }
  function seeded(seed) {
    return function () {
      seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function settle(a) {
    var R = { x: a.region.x, y: a.region.y, w: a.region.w, h: a.need }, rnd = seeded(7919 + a.skills.length * 31);
    var x0 = R.x + PAD + 8, x = x0, y = R.y + TITLE + 14;
    var inner = R.x + R.w - PAD;
    a.skills.forEach(function (sk) {
      var bw = sk.lw + 22 + MARGIN * 2;
      if (x > x0 && x + bw - 8 > inner) {
        x = x0;
        y += ROW * SLACK;
      }
      sk.x = x + rnd() * 12;
      sk.y = y + (rnd() - 0.5) * 12;
      sk.vx = sk.vy = 0;
      x += bw;
    });
    var cx = R.x + R.w / 2, cy = R.y + TITLE + 14 + ((a.rows - 1) * ROW * SLACK) / 2;
    var STEPS = 240;
    for (var t = 0; t < STEPS; t++) {
      var k = 1 - t / STEPS;
      a.branches.forEach(function (b) {
        var bx = 0, by = 0;
        b.skills.forEach(function (sk) { bx += sk.x + sk.lw / 2; by += sk.y; });
        bx /= b.skills.length;
        by /= b.skills.length;
        b.skills.forEach(function (sk) {
          sk.vx += (bx - sk.x - sk.lw / 2) * 0.01 * k;
          sk.vy += (by - sk.y) * 0.016 * k;
        });
      });
      a.skills.forEach(function (sk) {
        sk.vx += (cx - sk.x - sk.lw / 2) * 0.004 * k;
        sk.vy += (cy - sk.y) * 0.007 * k;
        if (t < STEPS * 0.6) {
          sk.vx += (rnd() - 0.5) * 1.2 * k;
          sk.vy += (rnd() - 0.5) * 1.2 * k;
        }
      });
      paths.forEach(function (p) {
        if (p.a.area !== a || p.b.area !== a) return;
        var dx = p.b.x - p.a.x, dy = p.b.y - p.a.y;
        var d = Math.sqrt(dx * dx + dy * dy) || 1;
        var pull = ((d - 74) / d) * 0.02 * k;
        p.a.vx += dx * pull;
        p.a.vy += dy * pull;
        p.b.vx -= dx * pull;
        p.b.vy -= dy * pull;
      });
      a.skills.forEach(function (sk) {
        sk.vx *= 0.6;
        sk.vy *= 0.6;
        sk.x += sk.vx;
        sk.y += sk.vy;
      });
      for (var pass = 0; pass < 3; pass++) {
        collide(a.skills);
        contain(a.skills, R);
      }
    }
    a.skills.forEach(function (sk) {
      sk.rx = sk.x;
      sk.ry = sk.y;
      sk.vx = sk.vy = 0;
    });
  }

  function placeHubs() {
    hubs.forEach(function (h) {
      h.el.hidden = !withHubs;
      h.w = h.el.offsetWidth || 120;
    });
    railLabel.hidden = !withHubs;
    if (!withHubs) return;
    railLabel.style.top = f(railY - 36) + "px";
    var used = hubs.reduce(function (n, h) { return n + h.w; }, 0);
    var gap = Math.min(28, (W - used) / Math.max(1, hubs.length - 1));
    var x = (W - used - gap * (hubs.length - 1)) / 2;
    hubs.forEach(function (h) {
      h.x = x;
      x += h.w + gap;
      h.el.style.left = f(h.x) + "px";
      h.el.style.top = f(railY) + "px";
    });
  }

  function layout() {
    var width = stage.clientWidth;
    if (!width) return;
    W = width;
    var cols = W >= 900 ? 3 : W >= 560 ? 2 : 1;
    withHubs = cols === 3 && hubs.length > 0;
    host.classList.toggle("has-hubs", withHubs);
    var cw = (W - (cols - 1) * GAP_X) / cols;
    var rows = [];
    for (var i = 0; i < areas.length; i += cols) rows.push(areas.slice(i, i + cols));
    var railAfter = withHubs ? Math.ceil(rows.length / 2) - 1 : -1;
    if (!withHubs) railLabel.hidden = true;
    var y = 0;
    railY = -1;
    rows.forEach(function (row, r) {
      row.forEach(function (a) { a.need = need(a, cw); });
      var h = Math.max.apply(null, row.map(function (a) { return a.need; }));
      var offset = (W - (row.length * cw + (row.length - 1) * GAP_X)) / 2;
      row.forEach(function (a, c) {
        a.region = { x: offset + c * (cw + GAP_X), y: y, w: cw, h: h };
      });
      y += h + GAP_Y;
      if (r === railAfter) {
        railY = y - GAP_Y + RAIL / 2;
        y += RAIL - GAP_Y;
      }
    });
    H = y - GAP_Y;
    svg.setAttribute("viewBox", "0 0 " + f(W) + " " + f(H));
    svg.setAttribute("width", f(W));
    svg.setAttribute("height", f(H));
    areas.forEach(function (a) {
      settle(a);
      a.title.setAttribute("x", f(a.region.x + PAD - 2));
      a.title.setAttribute("y", f(a.region.y + 17));
    });
    captionText.textContent = " Every skill as a network, drawn like a protein interaction map. Each colored cluster is one area, and the colored paths are the pipelines from Figure 2a" +
      (withHubs ? "; the badges in the middle are the roles and projects above, linked to the skills they use. " : ". ") +
      (canDrag ? "Drag a skill to pull on it, or point at one to see where it’s used." : "Tap a skill to see where it’s used.");
    placeHubs();
    skills.forEach(function (sk) {
      sk.x = sk.rx;
      sk.y = sk.ry;
    });
    draw();
    paint();
  }

  // The membrane: a rounded outline around everything in an area.
  function hull(points) {
    points.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    function cross(o, a, b) {
      return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    }
    var lower = [], upper = [];
    points.forEach(function (p) {
      while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
      lower.push(p);
    });
    for (var i = points.length - 1; i >= 0; i--) {
      var p = points[i];
      while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
      upper.push(p);
    }
    upper.pop();
    lower.pop();
    return lower.concat(upper);
  }
  function blobPath(a) {
    var pts = [];
    a.skills.forEach(function (sk) {
      var B = box(sk);
      pts.push([B.x1 - 12, B.y1 - 9], [B.x2 + 10, B.y1 - 9], [B.x2 + 10, B.y2 + 9], [B.x1 - 12, B.y2 + 9]);
    });
    var hl = hull(pts), n = hl.length;
    if (n < 3) return "";
    var d = "";
    for (var i = 0; i < n; i++) {
      var p = hl[i], q = hl[(i + 1) % n], o = hl[(i + n - 1) % n];
      if (i === 0) d = "M" + f((o[0] + p[0]) / 2) + " " + f((o[1] + p[1]) / 2);
      d += "Q" + f(p[0]) + " " + f(p[1]) + " " + f((p[0] + q[0]) / 2) + " " + f((p[1] + q[1]) / 2);
    }
    return d + "Z";
  }

  function draw() {
    skills.forEach(function (sk) {
      sk.g.setAttribute("transform", "translate(" + f(sk.x) + " " + f(sk.y) + ")");
    });
    paths.forEach(function (p) {
      p.el.setAttribute("x1", f(p.a.x));
      p.el.setAttribute("y1", f(p.a.y));
      p.el.setAttribute("x2", f(p.b.x));
      p.el.setAttribute("y2", f(p.b.y));
    });
    spokes.forEach(function (sp) {
      var show = withHubs;
      sp.el.style.display = show ? "" : "none";
      if (!show) return;
      var h = sp.hub, above = sp.skill.y < railY;
      sp.el.setAttribute("x1", f(h.x + h.w / 2));
      sp.el.setAttribute("y1", f(railY + (above ? -15 : 15)));
      sp.el.setAttribute("x2", f(sp.skill.x));
      sp.el.setAttribute("y2", f(sp.skill.y));
    });
    areas.forEach(function (a) {
      a.blob.setAttribute("d", blobPath(a));
    });
  }

  // --------------------------------------------------------------- motion
  var drag = null, running = false, onScreen = false, frameId = 0, start = 0, bloomed = false;
  function bloom() {
    if (bloomed) return;
    bloomed = true;
    if (reduceMotion) return;
    var now = performance.now();
    areas.forEach(function (a, ai) {
      var cx = 0, cy = 0;
      a.skills.forEach(function (sk) { cx += sk.rx; cy += sk.ry; });
      cx /= a.skills.length;
      cy /= a.skills.length;
      a.skills.forEach(function (sk, k) {
        sk.x = cx + Math.cos(k * 2.4) * 6;
        sk.y = cy + Math.sin(k * 2.4) * 6;
        sk.vx = sk.vy = 0;
        sk.wake = now + ai * 110 + (k % 7) * 28;
      });
    });
    draw();
  }
  function frame(now) {
    if (!start) start = now;
    var t = now - start;
    var amp = reduceMotion ? 0 : 1;
    var dx = drag ? drag.x - drag.sk.rx : 0, dy = drag ? drag.y - drag.sk.ry : 0;
    var moving = !!drag;
    skills.forEach(function (sk) {
      if (drag && drag.sk === sk) {
        sk.x = drag.x;
        sk.y = drag.y;
        sk.vx = sk.vy = 0;
        return;
      }
      if (sk.wake && now < sk.wake) {
        moving = true;
        return;
      }
      var tx = sk.rx + amp * 2.2 * Math.sin(t * sk.w1 + sk.p1);
      var ty = sk.ry + amp * 1.6 * Math.cos(t * sk.w2 + sk.p2);
      if (drag && drag.sk.links.indexOf(sk) >= 0) {
        tx += dx * 0.32;
        ty += dy * 0.32;
      }
      sk.vx = (sk.vx + (tx - sk.x) * 0.09) * 0.76;
      sk.vy = (sk.vy + (ty - sk.y) * 0.09) * 0.76;
      sk.x += sk.vx;
      sk.y += sk.vy;
      if (Math.abs(sk.vx) + Math.abs(sk.vy) > 0.02) moving = true;
    });
    if (drag) collide(drag.sk.area.skills, drag.sk);
    draw();
    if (drag && hover) placeTip();
    if ((onScreen && !document.hidden && !reduceMotion) || moving) {
      frameId = requestAnimationFrame(frame);
    } else {
      running = false;
    }
  }
  function run() {
    if (running) return;
    running = true;
    frameId = requestAnimationFrame(frame);
  }

  // Dragging, with a mouse or pen. On touch screens a tap just picks.
  function point(e) {
    var r = svg.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  var press = null;
  function grab(e, sk) {
    if (e.button !== 0) return;
    press = { sk: sk, x: e.clientX, y: e.clientY, moved: false, id: e.pointerId, type: e.pointerType };
    if (!canDrag || e.pointerType === "touch") return;
    var p = point(e);
    drag = { sk: sk, x: p.x, y: p.y, ox: p.x - sk.x, oy: p.y - sk.y };
    drag.x = p.x - drag.ox;
    drag.y = p.y - drag.oy;
    try { svg.setPointerCapture(e.pointerId); } catch (err) {}
    stage.classList.add("dragging");
    hover = { skill: sk };
    paint();
    run();
    e.preventDefault();
  }
  svg.addEventListener("pointermove", function (e) {
    if (press && (Math.abs(e.clientX - press.x) > 4 || Math.abs(e.clientY - press.y) > 4)) press.moved = true;
    if (!drag) return;
    var p = point(e);
    drag.x = Math.max(0, Math.min(W, p.x - drag.ox));
    drag.y = Math.max(0, Math.min(H, p.y - drag.oy));
    run();
  });
  function release(e) {
    var was = press;
    press = null;
    if (drag) {
      drag = null;
      stage.classList.remove("dragging");
      run();
    }
    if (was && !was.moved && e.type === "pointerup") {
      pinned = pinned && pinned.skill === was.sk ? null : { skill: was.sk };
      if (was.type !== "mouse") hover = null;
    }
    paint();
  }
  svg.addEventListener("pointerup", release);
  svg.addEventListener("pointercancel", release);
  svg.addEventListener("pointerdown", function (e) {
    if (e.target === svg || e.target.classList.contains("blob")) {
      if (pinned) {
        pinned = null;
        paint();
      }
    }
  });

  // ------------------------------------------------------------ highlights
  var hover = null, pinned = null, hits = null, mark = 0;
  function setHover(sel) {
    var same = sel === hover || (sel && hover && sel.skill === hover.skill && sel.hub === hover.hub && sel.area === hover.area);
    if (same) return;
    hover = sel;
    paint();
  }

  function paint() {
    var sel = hover || pinned;
    mark++;
    if (sel && sel.skill) {
      sel.skill.m = mark;
      sel.skill.links.forEach(function (n) { n.m = mark; });
      sel.skill.hubs.forEach(function (h) { h.m = mark; });
    } else if (sel && sel.hub) {
      sel.hub.m = mark;
      sel.hub.skills.forEach(function (sk) { sk.m = mark; });
    } else if (sel && sel.area) {
      sel.area.skills.forEach(function (sk) { sk.m = mark; });
    } else if (hits) {
      hits.forEach(function (sk) { sk.m = mark; });
    }
    var lit = !!sel || !!hits;
    stage.classList.toggle("dim", lit);
    skills.forEach(function (sk) {
      sk.g.classList.toggle("hl", sk.m === mark);
      sk.g.classList.toggle("match", !!hits && hits.indexOf(sk) >= 0);
      sk.g.classList.toggle("picked", !!sel && sel.skill === sk);
    });
    paths.forEach(function (p) {
      var on = p.a.m === mark && p.b.m === mark && (!sel || !sel.skill || p.a === sel.skill || p.b === sel.skill);
      p.el.classList.toggle("hl", on);
    });
    spokes.forEach(function (sp) {
      sp.el.classList.toggle("hl", !!sel && (sel.skill === sp.skill || sel.hub === sp.hub));
    });
    hubs.forEach(function (h) {
      h.el.classList.toggle("hl", h.m === mark);
    });
    areas.forEach(function (a) {
      var on = !!sel && (sel.area === a || (sel.skill && sel.skill.area === a));
      a.blob.classList.toggle("hl", on);
      a.title.classList.toggle("hl", on || (!!hits && a.skills.some(function (sk) { return sk.m === mark; })));
    });
    say(sel);
  }

  function say(sel) {
    tip.textContent = "";
    if (!sel || sel.area) {
      tip.hidden = true;
      return;
    }
    var color, lines = [];
    if (sel.skill) {
      var sk = sel.skill;
      color = sk.area.color;
      tip.appendChild(el("p", "tip-name", sk.name));
      tip.appendChild(el("p", "tip-path", sk.area.name + " › " + sk.branch.name));
      var roles = sk.hubs.filter(function (h) { return h.kind === "role"; }).map(function (h) { return h.label; });
      var projects = sk.hubs.filter(function (h) { return h.kind === "project"; }).map(function (h) { return h.label + (h.fig ? " (Fig. " + h.fig + ")" : ""); });
      if (roles.length) lines.push("Used at " + joinNames(roles));
      if (projects.length) lines.push("Used in " + joinNames(projects));
      if (sk.lines.length) lines.push("A stop on the " + joinNames(sk.lines) + (sk.lines.length > 1 ? " lines" : " line") + " in Fig. 2a");
    } else {
      var h = sel.hub;
      color = h.kind === "role" ? "#5d5878" : "";
      tip.appendChild(el("p", "tip-name", h.name));
      lines.push(h.skills.length + (h.skills.length === 1 ? " skill" : " skills") + " on this map. Click to see the " + (h.kind === "role" ? "role." : "project."));
    }
    lines.forEach(function (line) { tip.appendChild(el("p", "tip-row", line)); });
    if (color) tip.style.setProperty("--g", color);
    else tip.style.removeProperty("--g");
    tip.hidden = false;
    live.textContent = Array.prototype.map.call(tip.childNodes, function (n) { return n.textContent; }).join(". ");
    placeTip();
  }

  function placeTip() {
    var sel = hover || pinned;
    if (!sel || tip.hidden) return;
    var x, y;
    if (sel.skill) {
      x = sel.skill.x + Math.min(60, sel.skill.lw / 2 + 6);
      y = sel.skill.y;
    } else if (sel.hub) {
      x = sel.hub.x + sel.hub.w / 2;
      y = railY - 16;
    } else return;
    var below = y < 130;
    tip.classList.toggle("below", below);
    var half = tip.offsetWidth / 2;
    x = Math.max(half + 4, Math.min(W - half - 4, x));
    tip.style.left = f(x) + "px";
    tip.style.top = f(y + (below ? 18 : -18)) + "px";
  }

  // Keyboard: arrow keys step through the skills.
  stage.addEventListener("keydown", function (e) {
    var cur = pinned && pinned.skill ? pinned.skill.i : -1;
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
    pinned = { skill: skills[next] };
    paint();
  });
  stage.addEventListener("pointerleave", function () {
    if (!drag && hover) setHover(null);
  });

  // ---------------------------------------------------------------- search
  function runSearch() {
    var raw = input.value.trim();
    var q = raw.toLowerCase();
    clearBtn.hidden = !q;
    hits = q
      ? skills.filter(function (sk) {
          return sk.name.toLowerCase().indexOf(q) >= 0 || sk.branch.name.toLowerCase().indexOf(q) >= 0;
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
  // The layout is worked out only when the network is about to scroll into
  // view, so it never slows down the first paint of the page.
  var ready = false;
  function init() {
    if (ready) return;
    ready = true;
    measure();
    layout();
    if (window.ResizeObserver) {
      var lastW = stage.clientWidth;
      new ResizeObserver(function () {
        var w = stage.clientWidth;
        if (Math.abs(w - lastW) < 1) return;
        lastW = w;
        layout();
      }).observe(stage);
    } else {
      window.addEventListener("resize", layout);
    }
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        measure();
        layout();
      });
    }
  }
  if ("IntersectionObserver" in window) {
    var near = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      near.disconnect();
      init();
    }, { rootMargin: "900px 0px" });
    near.observe(stage);
    new IntersectionObserver(function (entries) {
      onScreen = entries[0].isIntersecting;
      if (onScreen) init();
      if (onScreen && entries[0].intersectionRatio >= 0.2) bloom();
      if (onScreen) run();
    }, { threshold: [0.05, 0.2] }).observe(stage);
  } else {
    init();
  }
  window.addEventListener("beforeprint", init);
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden && onScreen) run();
  });
  // For the page search (js/blast.js): bring a skill into view and point at it.
  window.skillNet = {
    focus: function (name) {
      var sk = null;
      skills.forEach(function (x) { if (x.name === name) sk = x; });
      if (!sk) return;
      init();
      if (input.value) {
        input.value = "";
        runSearch();
      }
      stage.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
      hover = null;
      pinned = { skill: sk };
      paint();
      setTimeout(placeTip, 450);
    },
    focusArea: function (name) {
      var area = null;
      areas.forEach(function (a) { if (a.name === name) area = a; });
      if (!area) return;
      init();
      stage.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
      hover = null;
      pinned = { area: area };
      paint();
    },
  };

  var evt;
  try {
    evt = new CustomEvent("skills:drawn");
  } catch (err) {
    evt = document.createEvent("Event");
    evt.initEvent("skills:drawn", false, false);
  }
  host.dispatchEvent(evt);
})();
