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
    var article = el("article", { className: "xp" + (c.accent ? " has-accent" : "") }, [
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

  // Projects
  fill("project-list", (data.projects || []).map(function (project) {
    var l = project.links || {};
    var projectLinks = [
      l.code && external(l.code, "Code on GitHub", "text-link"),
      l.demo && external(l.demo, "Live demo", "text-link"),
      l.report && external(l.report, "Report", "text-link"),
    ].filter(Boolean);

    return el("article", { className: "project" }, [
      project.context ? el("p", { className: "meta" }, project.context) : null,
      el("h3", {}, [project.title, project.status ? el("span", { className: "status" }, project.status) : null]),
      points(project.points),
      project.tools && project.tools.length ? el("p", { className: "tools" }, project.tools.join(", ")) : null,
      projectLinks.length ? el("p", { className: "project-links" }, projectLinks) : null,
    ]);
  }));

  // Skills
  fill("skill-list", (data.skills || []).map(function (s) {
    return el("div", { className: "skill" }, [el("dt", {}, s.group), el("dd", {}, s.items.join(", "))]);
  }));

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
      return el("li", {}, [
        el("p", { className: "degree" }, d.degree),
        meta ? el("p", { className: "degree-meta" }, meta) : null,
      ]);
    }));
    return card({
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

  // Contact
  var contact = [];
  if (links.email) {
    contact.push(el("p", { className: "contact-note" }, "Email is the quickest way to reach me."));
    contact.push(el("p", { className: "contact-email-line" }, external("mailto:" + links.email, links.email, "contact-email")));
  }
  var others = [
    links.linkedin && external(links.linkedin, "LinkedIn", "text-link"),
    links.github && external(links.github, "GitHub", "text-link"),
    links.resume && external(links.resume, "Résumé (PDF)", "text-link"),
  ].filter(Boolean);
  if (others.length) contact.push(el("ul", { className: "contact-links" }, others.map(function (a) { return el("li", {}, a); })));
  if (data.location) contact.push(el("p", { className: "where" }, "Based in " + data.location + "."));
  fill("contact-body", contact);

  // Footer
  fill("footer-name", document.createTextNode("© " + new Date().getFullYear() + " " + data.name));
})();
