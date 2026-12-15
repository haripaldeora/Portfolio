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

  // index.html already carries the hero buttons and links so the first paint
  // matches the finished page; this swaps in whatever data.js says now.
  function refill(id, nodes) {
    var target = document.getElementById(id);
    if (!target) return;
    target.textContent = "";
    fill(id, nodes);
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
  // Switching spreads the new theme out from the button in a circle, where
  // the browser can animate it (View Transitions); elsewhere it's instant.
  function switchTheme() {
    var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    var apply = function () {
      applyTheme(next);
      try { localStorage.setItem("theme", next); } catch (e) {}
    };
    var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!document.startViewTransition || still || !toggle) {
      apply();
      return;
    }
    var r = toggle.getBoundingClientRect();
    var x = r.left + r.width / 2, y = r.top + r.height / 2;
    var reach = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    var t = document.startViewTransition(apply);
    t.ready.then(function () {
      root.animate(
        { clipPath: ["circle(0px at " + x + "px " + y + "px)", "circle(" + reach + "px at " + x + "px " + y + "px)"] },
        { duration: 560, easing: "cubic-bezier(0.25, 0.8, 0.25, 1)", pseudoElement: "::view-transition-new(root)" }
      );
    }).catch(function () {});
  }
  window.switchTheme = switchTheme;
  if (toggle) toggle.addEventListener("click", switchTheme);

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
  var affils = (data.affiliations || []).filter(function (a) { return a && a.name; });
  if (nameNode && data.name) {
    var parts = String(data.name).trim().split(/\s+/);
    nameNode.textContent = "";
    var last = el("span", {}, parts.shift());
    nameNode.appendChild(last);
    if (parts.length) {
      nameNode.appendChild(document.createTextNode(" "));
      last = el("span", {}, parts.join(" "));
      nameNode.appendChild(last);
    }
    // Superscripts after the name, one per affiliation, as on a paper.
    if (affils.length) {
      var marks = el("sup", { className: "affil-marks", id: "affil-marks" });
      affils.forEach(function (a, i) {
        if (i) marks.appendChild(el("span", { "aria-hidden": "true" }, ","));
        marks.appendChild(el("a", {
          href: a.goto ? "#" + a.goto : "#affils",
          "data-affil": String(i + 1),
          "aria-label": "Affiliation " + (i + 1) + ": " + a.name,
        }, String(i + 1)));
      });
      last.appendChild(marks);
    }
  }
  setText("hero-role", data.role);

  // The affiliations, numbered, under the italic line. Pointing at one
  // lights its superscript and the other way round; clicking goes to its card.
  var affilList = document.getElementById("affils");
  if (affilList) {
    if (!affils.length) affilList.hidden = true;
    else {
      refill("affils", affils.map(function (a, i) {
        return el("li", {}, el("a", { href: a.goto ? "#" + a.goto : "#affils", "data-affil": String(i + 1) }, [
          el("sup", {}, String(i + 1)),
          [a.name, a.place].filter(Boolean).join(", "),
        ]));
      }));
      var heroText = affilList.parentNode;
      var lightAffil = function (n) {
        Array.prototype.forEach.call(heroText.querySelectorAll("[data-affil]"), function (node) {
          node.classList.toggle("is-lit", node.getAttribute("data-affil") === n);
        });
      };
      heroText.addEventListener("pointerover", function (e) {
        var hit = e.target.closest && e.target.closest("[data-affil]");
        lightAffil(hit ? hit.getAttribute("data-affil") : null);
      });
      heroText.addEventListener("focusin", function (e) {
        var hit = e.target.closest && e.target.closest("[data-affil]");
        lightAffil(hit ? hit.getAttribute("data-affil") : null);
      });
      heroText.addEventListener("focusout", function () { lightAffil(null); });
      heroText.addEventListener("click", function (e) {
        var hit = e.target.closest && e.target.closest("a[data-affil]");
        if (!hit) return;
        var target = document.getElementById(hit.getAttribute("href").slice(1));
        if (!target || !window.blastFlash) return;
        e.preventDefault();
        window.blastFlash(target);
        if (history.replaceState) history.replaceState(null, "", hit.getAttribute("href"));
      });
    }
  }

  // Once the degree is done, swap the "graduating" wording (see data.js).
  var after = data.afterGraduation;
  if (after && monthNumber(after.from) !== null && thisMonth >= monthNumber(after.from)) {
    var swap = function (text) {
      return (after.replace || []).reduce(function (t, pair) { return String(t).split(pair[0]).join(pair[1]); }, text);
    };
    if (data.status) data.status = swap(data.status);
    if (data.intro) data.intro = swap(data.intro);
    if (data.about) data.about = data.about.map(swap);
  }

  if (data.status !== undefined) {
    var statusLine = document.getElementById("hero-status");
    if (!data.status && statusLine) statusLine.hidden = true;
    else setText("hero-status-text", data.status);
  }
  // index.html already carries the intro, so it shows before any script
  // runs; if `intro` in data.js has changed, the new text replaces it.
  var introNode = document.getElementById("intro");
  if (introNode && data.intro !== undefined) {
    if (!data.intro) introNode.hidden = true;
    else if (introNode.textContent.trim() !== String(data.intro).replace(/\*\*/g, "").trim()) {
      introNode.textContent = "";
      introNode.appendChild(rich(data.intro));
    }
  }

  var actions = [];
  if ((data.projects || []).length) actions.push(el("a", { href: "#projects", className: "button" }, "See my projects"));
  if (links.email) actions.push(external("mailto:" + links.email, "Email me", "button button-outline"));
  if (links.resume) actions.push(external(links.resume, "Download résumé", "button button-outline"));
  refill("actions", actions);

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
  refill("hero-links", linkLine);

  // On paper the links can't be clicked, so print spells the addresses out.
  var heroLinksNode = document.getElementById("hero-links");
  if (heroLinksNode) {
    var bare = function (u) { return String(u).replace(/^(https?:\/\/)?(www\.)?/, "").replace(/\/$/, ""); };
    var canonicalLink = document.querySelector('link[rel="canonical"]');
    var printLine = [
      links.email,
      canonicalLink && bare(canonicalLink.href),
      links.github && bare(links.github),
      links.linkedin && bare(links.linkedin),
    ].filter(Boolean);
    if (printLine.length) {
      heroLinksNode.parentNode.insertBefore(
        el("p", { className: "print-contact", "aria-hidden": "true" }, printLine.map(function (t) { return el("span", {}, t); })),
        heroLinksNode.nextSibling
      );
    }
  }

  // About: photo beside a few paragraphs.
  var aboutPhoto = document.getElementById("about-photo");
  if (aboutPhoto && data.photo !== undefined) {
    if (!data.photo) aboutPhoto.hidden = true;
    else {
      if (aboutPhoto.getAttribute("src") !== data.photo) {
        // A different photo in data.js: drop the ready-made smaller copies of the old one.
        var pic = aboutPhoto.parentNode;
        if (pic && pic.tagName === "PICTURE") {
          Array.prototype.slice.call(pic.querySelectorAll("source")).forEach(function (src) { pic.removeChild(src); });
        }
        aboutPhoto.setAttribute("src", data.photo);
      }
      aboutPhoto.setAttribute("alt", data.name || "");
    }
  }
  fill("about-text", (data.about || []).map(function (p) { return el("p", {}, rich(p)); }));
  if (!(data.about || []).length) {
    var aboutSection = document.getElementById("about");
    if (aboutSection) aboutSection.hidden = true;
  }

  // One card in the Experience / Education style: logo and dates on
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
        el("div", {
          className: "xp-logo" + (logos.length ? "" : " is-text") + (logos.length > 1 ? " flipper" : ""),
          "aria-hidden": "true",
        }, badge),
        el("p", { className: "xp-dates" }, span(c.start, c.end)),
        // A small figure for the side panel, drawn by js/seqlogo.js.
        c.box ? el("figure", { className: "xp-box", "data-box": c.box }) : null,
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
      box: job.box,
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
      project.figureLabel = "3" + letter; // the skill network (js/skillnet.js) names projects by it
    }

    var article = el("article", { id: "pj-" + slug(project.title), className: "pj" + (project.accent ? " has-accent" : "") }, [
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

  // Skills: the full list under the map is drawn by js/skillnet.js (Figure 2b).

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
    // The address may wrap only before the "@", never in the middle of a word.
    var at = links.email.indexOf("@");
    var emailLabel = document.createDocumentFragment();
    emailLabel.appendChild(document.createTextNode(at > 0 ? links.email.slice(0, at) : links.email));
    if (at > 0) {
      emailLabel.appendChild(document.createElement("wbr"));
      emailLabel.appendChild(document.createTextNode(links.email.slice(at)));
    }
    contact.push(el("p", { className: "contact-email-line" }, external("mailto:" + links.email, emailLabel, "contact-email")));
    // "Save contact" downloads a vCard (name, email, links; never a phone
    // number) that phones and mail apps add to their contacts in one tap.
    var saveButton = el("button", { type: "button", className: "button button-outline save-contact" }, "Save contact");
    saveButton.addEventListener("click", function () {
      var parts = String(data.name || "").trim().split(/\s+/);
      var first = parts.shift() || "", last = parts.join(" ");
      var esc = function (v) { return String(v).replace(/([,;\\])/g, "\\$1"); };
      var lines = [
        "BEGIN:VCARD",
        "VERSION:3.0",
        "N:" + esc(last) + ";" + esc(first) + ";;;",
        "FN:" + esc(data.name || ""),
        data.role ? "TITLE:" + esc(data.role) : "",
        "EMAIL;TYPE=INTERNET:" + links.email,
        "URL:" + (document.querySelector('link[rel="canonical"]') || location).href,
        links.linkedin ? "URL:" + links.linkedin : "",
        links.github ? "URL:" + links.github : "",
        data.location ? "ADR;TYPE=WORK:;;;" + esc(data.location.split(",")[0].trim()) + ";" + esc((data.location.split(",")[1] || "").trim()) + ";;" : "",
        "END:VCARD",
      ].filter(Boolean);
      var blob = new Blob([lines.join("\r\n") + "\r\n"], { type: "text/vcard" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = String(data.name || "contact").replace(/\s+/g, "-") + ".vcf";
      document.body.appendChild(a);
      a.click();
      setTimeout(function () {
        URL.revokeObjectURL(a.href);
        a.remove();
      }, 1000);
    });
    contact.push(el("div", { className: "contact-actions" }, [
      copyButton,
      saveButton,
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
  // On wider screens, a QR code that opens this section on a phone, where
  // "Save contact" is one tap away (tools/make_qr.py makes it).
  var qr = data.contactQr
    ? el("figure", { className: "contact-qr" }, [
        el("img", {
          src: data.contactQr,
          width: "148",
          height: "148",
          alt: "QR code that opens this Contact section on a phone",
          loading: "lazy",
          decoding: "async",
        }),
        el("figcaption", {}, "Scan to open this on your phone."),
      ])
    : null;
  fill("contact-body", contact.length
    ? el("div", { className: "contact-card" + (qr ? " has-qr" : "") }, [el("div", { className: "contact-main" }, contact), qr])
    : null);

  // Footer
  fill("footer-name", document.createTextNode("© " + new Date().getFullYear() + " " + data.name));
  if (links.source) {
    fill("footer-built", [
      document.createTextNode("Plain HTML, CSS and JavaScript, no frameworks. "),
      external(links.source, "View the source", "footer-link"),
    ]);
  } else {
    var built = document.getElementById("footer-built");
    if (built) built.hidden = true;
  }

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
      // Back at the top: the nav (which scrolls sideways on phones) returns to its start.
      if (!id && navList && navList.scrollLeft > 0) navList.scrollTo({ left: 0, behavior: "smooth" });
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
