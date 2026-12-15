/* Builds the page from window.PORTFOLIO (js/data.js). */
(function () {
  "use strict";

  var data = window.PORTFOLIO;
  if (!data) return;

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (attrs[k] === undefined || attrs[k] === null || attrs[k] === false) return;
      if (k === "className") node.className = attrs[k];
      else node.setAttribute(k, attrs[k]);
    });
    [].concat(children || []).forEach(function (child) {
      if (child === null || child === undefined || child === "") return;
      node.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
    });
    return node;
  }

  // Turns "**bold**" into <strong>bold</strong>; everything else stays plain text.
  function rich(text) {
    var frag = document.createDocumentFragment();
    String(text).split(/(\*\*[^*]+\*\*)/g).forEach(function (part) {
      if (!part) return;
      if (/^\*\*[^*]+\*\*$/.test(part)) frag.appendChild(el("strong", {}, part.slice(2, -2)));
      else frag.appendChild(document.createTextNode(part));
    });
    return frag;
  }

  // Keeps hyphenated words such as "Co-op" on one line in titles.
  function title(text) {
    var frag = document.createDocumentFragment();
    String(text).split(/(\S+-\S+)/g).forEach(function (part) {
      if (!part) return;
      if (/^\S+-\S+$/.test(part)) frag.appendChild(el("span", { className: "nobr" }, part));
      else frag.appendChild(document.createTextNode(part));
    });
    return frag;
  }

  function span(start, end) {
    return [start, end].filter(Boolean).join(" – ");
  }

  // "Dana-Farber Cancer Institute" -> "dana-farber-cancer-institute", for ids.
  function slug(text) {
    return String(text).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }

  // "Dec 2026" -> a month number we can compare; null if it isn't a date.
  var MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  function monthNumber(text) {
    var m = /^([a-z]{3})[a-z]*\.?\s+(\d{4})$/i.exec(String(text || "").trim());
    if (!m || MONTHS.indexOf(m[1].toLowerCase()) < 0) return null;
    return Number(m[2]) * 12 + MONTHS.indexOf(m[1].toLowerCase());
  }
  var today = new Date();
  var thisMonth = today.getFullYear() * 12 + today.getMonth();

  function points(list) {
    if (!list || !list.length) return null;
    return el("ul", { className: "points" }, list.map(function (p) { return el("li", {}, rich(p)); }));
  }

  function external(href, label, className) {
    var isMail = href.indexOf("mailto:") === 0;
    var isLocal = !/^https?:/.test(href);
    return el("a", {
      href: href,
      className: className,
      target: isMail || isLocal ? null : "_blank",
      rel: isMail || isLocal ? null : "noopener",
    }, label);
  }

  function fill(id, nodes) {
    var target = document.getElementById(id);
    if (!target) return;
    [].concat(nodes).forEach(function (n) { if (n) target.appendChild(n); });
  }

  var links = data.links || {};

  // Light / dark mode. The saved choice is applied in index.html before the
  // page draws; this keeps the button, its label and the browser bar in step.
  var root = document.documentElement;
  var toggle = document.getElementById("theme-toggle");
  var themeColor = document.querySelector('meta[name="theme-color"]');

  function applyTheme(theme) {
    var dark = theme === "dark";
    if (dark) root.setAttribute("data-theme", "dark");
    else root.removeAttribute("data-theme");
    var label = dark ? "Switch to light mode" : "Switch to dark mode";
    if (toggle) {
      toggle.setAttribute("aria-label", label);
      toggle.setAttribute("title", label);
    }
    if (themeColor) themeColor.setAttribute("content", dark ? "#16132b" : "#f6f6fa");
  }

  applyTheme(root.getAttribute("data-theme") === "dark" ? "dark" : "light");
  if (toggle) {
    toggle.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(next);
      try { localStorage.setItem("theme", next); } catch (e) {}
    });
  }

  // Hero
  // A line left as "" in data.js is hidden.
  function setText(id, text) {
    var node = document.getElementById(id);
    if (!node || text === undefined) return;
    if (text) node.textContent = text;
    else node.hidden = true;
  }

  // The name is set on two lines: first name, then the rest.
  var nameNode = document.getElementById("hero-name");
  if (nameNode && data.name) {
    var parts = String(data.name).trim().split(/\s+/);
    nameNode.textContent = "";
    nameNode.appendChild(el("span", {}, parts.shift()));
    if (parts.length) {
      nameNode.appendChild(document.createTextNode(" "));
      nameNode.appendChild(el("span", {}, parts.join(" ")));
    }
  }
  setText("hero-role", data.role);
  fill("intro", rich(data.intro));

  var actions = [];
  if ((data.projects || []).length) actions.push(el("a", { href: "#projects", className: "button" }, "See my projects"));
  if (links.email) actions.push(external("mailto:" + links.email, "Email me", "button button-outline"));
  if (links.resume) actions.push(external(links.resume, "Download résumé", "button button-outline"));
  fill("actions", actions);

  // "Boston, MA. GitHub, LinkedIn" under the buttons.
  var heroLinks = [
    links.github && external(links.github, "GitHub", "inline-link"),
    links.linkedin && external(links.linkedin, "LinkedIn", "inline-link"),
  ].filter(Boolean);
  var linkLine = [];
  if (data.location) linkLine.push(document.createTextNode(data.location + ". "));
  heroLinks.forEach(function (a, i) {
    if (i) linkLine.push(document.createTextNode(", "));
    linkLine.push(a);
  });
  fill("hero-links", linkLine);

  // About: photo beside a few paragraphs.
  var aboutPhoto = document.getElementById("about-photo");
  if (aboutPhoto && data.photo !== undefined) {
    if (!data.photo) aboutPhoto.hidden = true;
    else {
      if (aboutPhoto.getAttribute("src") !== data.photo) aboutPhoto.setAttribute("src", data.photo);
      aboutPhoto.setAttribute("alt", data.name || "");
    }
  }
  fill("about-text", (data.about || []).map(function (p) { return el("p", {}, rich(p)); }));
  if (!(data.about || []).length) {
    var aboutSection = document.getElementById("about");
    if (aboutSection) aboutSection.hidden = true;
  }

  // One card in the Experience / Education style: number, logo and dates on
  // the side; title, organization, details and tags beside them. The logo
  // repeats the organization named in the text, so it is hidden from screen readers.
  function card(c, i) {
    var logos = (Array.isArray(c.logo) ? c.logo : [c.logo]).filter(Boolean);
    var badge;
    if (logos.length > 1) {
      // Several logos: stacked faces that flip in turn (see setupFlips below).
      badge = el("div", { className: "logo-flip" }, logos.map(function (src, k) {
        return el("img", { src: src, alt: "", loading: "lazy", decoding: "async", className: "face" + (k ? "" : " is-front") });
      }).concat([el("span", { className: "flip-dots" }, logos.map(function (_, k) {
        return el("span", { className: k ? "" : "on" });
      }))]));
    } else if (logos.length) {
      badge = el("img", { src: logos[0], alt: "", loading: "lazy", decoding: "async" });
    } else {
      badge = el("span", { className: "xp-org-name" }, c.org);
    }
    var hasTags = c.tags && c.tags.length;
    var article = el("article", { id: c.id, className: "xp" + (c.accent ? " has-accent" : "") }, [
      el("div", { className: "xp-side" }, [
        el("span", { className: "xp-num", "aria-hidden": "true" }, String(i + 1).padStart(2, "0")),
        el("div", {
          className: "xp-logo" + (logos.length ? "" : " is-text") + (logos.length > 1 ? " flipper" : ""),
          "aria-hidden": "true",
        }, badge),
        el("p", { className: "xp-dates" }, span(c.start, c.end)),
      ]),
      el("div", { className: "xp-main" }, [
        el("h3", {}, title(c.title)),
        el("p", { className: "org" }, c.orgLine),
        c.detail ? el("p", { className: "xp-detail" }, c.detail) : null,
        c.extra || null,
        c.points && c.points.length
          ? el("ul", { className: "xp-points" }, c.points.map(function (p) { return el("li", {}, rich(p)); }))
          : null,
        hasTags && c.tagsHeading ? el("p", { className: "xp-subhead" }, c.tagsHeading) : null,
        hasTags
          ? el("ul", { className: "tags", "aria-label": c.tagsHeading || "Skills" }, c.tags.map(function (t) { return el("li", {}, t); }))
          : null,
      ]),
    ]);
    if (c.accent) article.style.setProperty("--brand", c.accent);
    return article;
  }

  // Logo boxes with several logos flip to the next one while the pointer is on
  // the card (and back to the first when it leaves); a tap on the box flips
  // it on touch screens.
  function setupFlips(root) {
    root.querySelectorAll(".xp-logo.flipper").forEach(function (box) {
      var faces = box.querySelectorAll(".face");
      var dots = box.querySelectorAll(".flip-dots span");
      var cardEl = box.closest(".xp");
      var idx = 0;
      var timer = null;
      var lastPointer = "mouse";

      function show(next) {
        if (next === idx) return;
        var leaving = faces[idx];
        leaving.classList.remove("is-front");
        leaving.classList.add("is-leaving");
        setTimeout(function () { leaving.classList.remove("is-leaving"); }, 520);
        faces[next].classList.add("is-front");
        dots[idx].classList.remove("on");
        dots[next].classList.add("on");
        idx = next;
      }
      function advance() { show((idx + 1) % faces.length); }

      cardEl.addEventListener("pointerdown", function (e) { lastPointer = e.pointerType; });
      cardEl.addEventListener("pointerenter", function (e) {
        if (e.pointerType !== "mouse" || timer) return;
        advance();
        timer = setInterval(advance, 1700);
      });
      cardEl.addEventListener("pointerleave", function (e) {
        if (e.pointerType !== "mouse") return;
        clearInterval(timer);
        timer = null;
        show(0);
      });
      box.addEventListener("click", function () {
        if (lastPointer !== "mouse") advance();
      });
    });
  }

  // Experience
  fill("experience-list", (data.experience || []).map(function (job, i) {
    return card({
      id: "xp-" + slug(job.org),
      logo: job.logo,
      accent: job.accent,
      org: job.org,
      start: job.start,
      end: job.end,
      title: job.role,
      orgLine: [job.org, job.team, job.place].filter(Boolean).join(", "),
      points: job.points,
      tags: job.tags,
    }, i);
  }));

  // Projects: cards with a small schematic figure on top (js/figures.js),
  // numbered after the skills map (Figure 2) as Figure 3a, 3b and so on.
  var figureCount = 0;
  fill("project-list", (data.projects || []).map(function (project) {
    var l = project.links || {};
    var projectLinks = [
      l.code && external(l.code, "Code on GitHub", "text-link"),
      l.demo && external(l.demo, "Live demo", "text-link"),
      l.report && external(l.report, "Report", "text-link"),
    ].filter(Boolean);

    var figure = null;
    var made = project.figure && window.projectFigure ? window.projectFigure(project.figure) : null;
    if (made) {
      var letter = "abcdefghijklmnopqrstuvwxyz".charAt(figureCount++);
      figure = el("figure", { className: "pj-fig" }, [
        made.svg,
        el("figcaption", {}, [el("strong", {}, "Figure 3" + letter + "."), " " + made.caption]),
      ]);
    }

    var article = el("article", { className: "pj" + (project.accent ? " has-accent" : "") }, [
      figure,
      el("div", { className: "pj-body" }, [
        project.context ? el("p", { className: "meta" }, project.context) : null,
        el("h3", {}, [title(project.title), project.status ? el("span", { className: "status" }, project.status) : null]),
        project.points && project.points.length
          ? el("ul", { className: "xp-points" }, project.points.map(function (p) { return el("li", {}, rich(p)); }))
          : null,
        project.tools && project.tools.length
          ? el("ul", { className: "tags", "aria-label": "Tools" }, project.tools.map(function (t) { return el("li", {}, t); }))
          : null,
        projectLinks.length ? el("p", { className: "project-links" }, projectLinks) : null,
      ]),
    ]);
    if (project.accent) article.style.setProperty("--pc", project.accent);
    return article;
  }));

  // Skills: every skill under the map, as colour-coded tiles (the colours
  // match the map's lines), with a search box. js/metro.js lights up the
  // skills that are stops on the line someone picks.
  var NS = "http://www.w3.org/2000/svg";
  var ICONS = {
    code: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 4.5l-3 15"/>',
    cell: '<circle cx="11" cy="13" r="7"/><circle cx="9.8" cy="12.6" r="2.6"/><path d="M16 8l2.2-2.2M18.2 5.8V3.6M18.2 5.8h2.2"/>',
    target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.6"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3"/>',
    helix: '<path d="M7 3c0 5 10 4 10 9s-10 4-10 9M17 3c0 5-10 4-10 9s10 4 10 9"/><path d="M8.7 5.6h6.6M8 12h8M8.7 18.4h6.6"/>',
    tissue: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M3 11.5l5-1.5 4 3 4-2.5 5 1M8 10L7 3M12 13l1 8M16 10.5L18 3"/>',
    pipeline: '<circle cx="5.5" cy="6" r="2.5"/><circle cx="5.5" cy="18" r="2.5"/><circle cx="18.5" cy="12" r="2.5"/><path d="M8 7.2l8 3.6M8 16.8l8-3.6"/>',
  };

  var skillGroups = (data.skills || []).filter(function (g) { return g.items && g.items.length; });
  var skillList = document.getElementById("skill-list");
  if (skillList && skillGroups.length) {
    var total = skillGroups.reduce(function (n, g) { return n + g.items.length; }, 0);

    var searchInput = el("input", {
      type: "search",
      id: "skill-search",
      className: "skill-search-input",
      placeholder: "Search skills, e.g. Nextflow",
      autocomplete: "off",
      spellcheck: "false",
    });
    var clearButton = el("button", { type: "button", className: "skill-search-clear", "aria-label": "Clear search", hidden: "hidden" }, "×");
    var searchIcon = document.createElementNS(NS, "svg");
    searchIcon.setAttribute("viewBox", "0 0 24 24");
    searchIcon.setAttribute("aria-hidden", "true");
    searchIcon.setAttribute("class", "skill-search-icon");
    searchIcon.innerHTML = '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5l5 5"/>';
    var searchStatus = el("p", { className: "skill-search-status", role: "status" });

    var tiles = skillGroups.map(function (group, i) {
      var titleId = "skill-group-" + (i + 1);
      var icon = document.createElementNS(NS, "svg");
      icon.setAttribute("viewBox", "0 0 24 24");
      icon.setAttribute("aria-hidden", "true");
      icon.innerHTML = ICONS[group.icon] || ICONS.code;
      var pills = group.items.map(function (item) { return el("li", {}, item); });
      var node = el("section", { className: "skill-tile", "aria-labelledby": titleId }, [
        el("div", { className: "skill-tile-head" }, [
          el("span", { className: "skill-icon" }, icon),
          el("h4", { id: titleId }, group.group),
          el("span", { className: "skill-n", title: group.items.length + " skills" }, String(group.items.length)),
        ]),
        el("ul", { className: "tags" }, pills),
      ]);
      if (group.color) node.style.setProperty("--g", group.color);
      return { node: node, pills: pills };
    });
    // On wide screens two tiles share a row of three columns: one takes two.
    // In each pair the group whose skills would need more lines in a narrow
    // tile gets the wide one, and the wide tile swaps sides row by row.
    var linesAt = function (items, room) {
      var lines = 1, used = 0;
      items.forEach(function (item) {
        var w = item.length * 7 + 31;
        if (used && used + w > room) {
          lines++;
          used = 0;
        }
        used += w;
      });
      return lines;
    };
    var ordered = [];
    for (var p = 0; p < tiles.length; p += 2) {
      var one = tiles[p], two = tiles[p + 1];
      if (!two) {
        one.node.classList.add("is-full");
        ordered.push(one);
        break;
      }
      var g1 = skillGroups[p].items, g2 = skillGroups[p + 1].items;
      var oneWide = Math.abs(linesAt(g1, 720) - linesAt(g2, 330)) <= Math.abs(linesAt(g2, 720) - linesAt(g1, 330));
      var wideTile = oneWide ? one : two, narrowTile = oneWide ? two : one;
      wideTile.node.classList.add("is-wide");
      narrowTile.node.classList.remove("is-wide");
      ordered.push.apply(ordered, (p / 2) % 2 === 0 ? [wideTile, narrowTile] : [narrowTile, wideTile]);
    }
    var grid = el("div", { className: "skill-grid" }, ordered.map(function (t) { return t.node; }));

    var runSearch = function () {
      var raw = searchInput.value.trim();
      var q = raw.toLowerCase();
      var hits = 0;
      clearButton.hidden = !q;
      tiles.forEach(function (t) {
        var any = false;
        t.pills.forEach(function (li) {
          var match = !!q && li.textContent.toLowerCase().indexOf(q) >= 0;
          li.classList.toggle("match", match);
          li.classList.toggle("dim", !!q && !match);
          if (match) {
            any = true;
            hits++;
          }
        });
        t.node.classList.toggle("no-match", !!q && !any);
      });
      grid.classList.toggle("is-searching", !!q);
      if (!q) searchStatus.textContent = "";
      else if (hits) searchStatus.textContent = hits === 1 ? "1 skill matches." : hits + " skills match.";
      else searchStatus.textContent = "No skills match \u201c" + raw + "\u201d. Try a tool name, like Scanpy or Nextflow.";
    };
    searchInput.addEventListener("input", runSearch);
    searchInput.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && searchInput.value) {
        searchInput.value = "";
        runSearch();
      }
    });
    clearButton.addEventListener("click", function () {
      searchInput.value = "";
      runSearch();
      searchInput.focus();
    });

    fill("skill-list", [
      el("div", { className: "skills-head" }, [
        el("div", { className: "skills-title" }, [
          el("h3", {}, "All skills"),
          el("p", { className: "skills-count" }, total + " tools and methods across " + skillGroups.length + " areas"),
        ]),
        el("div", { className: "skill-search" }, [
          el("label", { className: "visually-hidden", for: "skill-search" }, "Search skills"),
          searchIcon,
          searchInput,
          clearButton,
          searchStatus,
        ]),
      ]),
      grid,
    ]);
  }

  // Education: one card per university (like LinkedIn), with each degree on
  // a small timeline. Consecutive entries with the same school are grouped.
  var schools = [];
  (data.education || []).forEach(function (ed) {
    var last = schools[schools.length - 1];
    if (last && last.school === ed.school) last.degrees.push(ed);
    else schools.push({ school: ed.school, place: ed.place, degrees: [ed] });
  });

  fill("education-list", schools.map(function (sc, i) {
    var first = sc.degrees[sc.degrees.length - 1];
    var latest = sc.degrees[0];
    var logo = "";
    var accent = "";
    var courses = [];
    sc.degrees.forEach(function (d) {
      if (!logo && d.logo && (!Array.isArray(d.logo) || d.logo.length)) logo = d.logo;
      if (!accent && d.accent) accent = d.accent;
      courses = courses.concat(d.courses || []);
    });
    var degreeList = el("ul", { className: "degrees" }, sc.degrees.map(function (d) {
      var meta = [span(d.start, d.end), d.gpa ? "GPA " + d.gpa : ""].filter(Boolean).join(", ");
      // A degree that ends this month or later gets a small badge.
      var ends = monthNumber(d.end);
      var badge = null;
      if (ends !== null && ends >= thisMonth) {
        badge = el("span", { className: "degree-badge" }, ends === thisMonth ? "Graduating this month" : "Expected " + d.end);
      }
      return el("li", { className: badge ? "is-current" : null }, [
        el("p", { className: "degree" }, [d.degree, badge]),
        meta ? el("p", { className: "degree-meta" }, meta) : null,
      ]);
    }));
    return card({
      id: "edu-" + slug(sc.school),
      logo: logo,
      accent: accent,
      org: sc.school,
      start: first.start,
      end: latest.end,
      title: sc.school,
      orgLine: sc.place,
      extra: degreeList,
      tags: courses,
      tagsHeading: "Courses",
    }, i);
  }));

  setupFlips(document);

  // Contact: the address large, a button that copies it, and the other links.
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(area);
      if (ok) resolve();
      else reject();
    });
  }

  var contact = [];
  if (links.email) {
    var copyButton = el("button", { type: "button", className: "button copy-email" }, "Copy email");
    var copyStatus = el("p", { className: "copy-status", role: "status" });
    var resetTimer = null;
    copyButton.addEventListener("click", function () {
      copyText(links.email).then(function () {
        copyButton.textContent = "Copied";
        copyButton.classList.add("is-done");
        copyStatus.textContent = "Email address copied.";
      }, function () {
        copyStatus.textContent = "This browser blocked copying. Select the address above to copy it.";
        copyStatus.classList.add("is-error");
      }).then(function () {
        clearTimeout(resetTimer);
        resetTimer = setTimeout(function () {
          copyButton.textContent = "Copy email";
          copyButton.classList.remove("is-done");
          copyStatus.textContent = "";
          copyStatus.classList.remove("is-error");
        }, 4000);
      });
    });
    contact.push(el("p", { className: "contact-note" }, "Email is the quickest way to reach me."));
    contact.push(el("p", { className: "contact-email-line" }, external("mailto:" + links.email, links.email, "contact-email")));
    contact.push(el("div", { className: "contact-actions" }, [
      copyButton,
      links.linkedin && external(links.linkedin, "LinkedIn", "button button-outline"),
      links.github && external(links.github, "GitHub", "button button-outline"),
      links.resume && external(links.resume, "Résumé (PDF)", "button button-outline"),
    ]));
    contact.push(copyStatus);
  } else {
    var others = [
      links.linkedin && external(links.linkedin, "LinkedIn", "button button-outline"),
      links.github && external(links.github, "GitHub", "button button-outline"),
    ].filter(Boolean);
    if (others.length) contact.push(el("div", { className: "contact-actions" }, others));
  }
  if (data.location) contact.push(el("p", { className: "where" }, "Based in " + data.location + "."));
  fill("contact-body", contact.length ? el("div", { className: "contact-card" }, contact) : null);

  // Footer
  fill("footer-name", document.createTextNode("© " + new Date().getFullYear() + " " + data.name));

  // Header: stays at the top, gets a rule once the page moves, shows the name
  // once the big one has scrolled away, and marks the section being read.
  var header = document.getElementById("site-header");
  var headerName = document.getElementById("header-name");
  if (headerName && data.name) headerName.textContent = data.name;
  if (header) {
    var navList = header.querySelector("nav ul");
    var navLinks = Array.prototype.slice.call(header.querySelectorAll('nav a[href^="#"]'));
    var sectionIds = navLinks.map(function (a) { return a.getAttribute("href").slice(1); });
    var current = null;

    var setCurrent = function (id) {
      if (id === current) return;
      current = id;
      navLinks.forEach(function (a) {
        if (a.getAttribute("href") === "#" + id) {
          a.setAttribute("aria-current", "true");
          // On phones the nav scrolls sideways; keep the current link in view.
          if (navList && navList.scrollWidth > navList.clientWidth) {
            var left = a.offsetLeft - navList.offsetLeft;
            var right = left + a.offsetWidth;
            if (left < navList.scrollLeft || right > navList.scrollLeft + navList.clientWidth) {
              navList.scrollTo({ left: Math.max(0, left - 16), behavior: "smooth" });
            }
          }
        } else {
          a.removeAttribute("aria-current");
        }
      });
    };

    var ticking = false;
    var onScroll = function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        ticking = false;
        header.classList.toggle("scrolled", window.scrollY > 4);
        var doc = document.documentElement;
        if (window.innerHeight + window.scrollY >= doc.scrollHeight - 4) setCurrent(sectionIds[sectionIds.length - 1]);
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    if ("IntersectionObserver" in window) {
      var heroName = document.getElementById("hero-name");
      if (heroName) {
        new IntersectionObserver(function (entries) {
          header.classList.toggle("show-name", !entries[0].isIntersecting);
        }, { rootMargin: "-72px 0px 0px 0px" }).observe(heroName);
      }
      // A thin band 40–45% down the screen: the section crossing it is current.
      var spy = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          setCurrent(entry.target.id === "top" ? null : entry.target.id);
        });
      }, { rootMargin: "-40% 0px -55% 0px" });
      ["top"].concat(sectionIds).forEach(function (id) {
        var section = document.getElementById(id);
        if (section) spy.observe(section);
      });
    }
  }
})();
