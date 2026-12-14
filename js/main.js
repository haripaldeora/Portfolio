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

  // Experience: one card per role. The logo repeats the organization named in
  // the text, so it is hidden from screen readers.
  fill("experience-list", (data.experience || []).map(function (job, i) {
    var badge = job.logo
      ? el("img", { src: job.logo, alt: "", loading: "lazy", decoding: "async" })
      : el("span", { className: "xp-org-name" }, job.org);
    var tags = job.tags && job.tags.length
      ? el("ul", { className: "tags", "aria-label": "Skills" }, job.tags.map(function (t) { return el("li", {}, t); }))
      : null;
    var list = job.points && job.points.length
      ? el("ul", { className: "xp-points" }, job.points.map(function (p) { return el("li", {}, rich(p)); }))
      : null;

    return el("article", { className: "xp" }, [
      el("div", { className: "xp-side" }, [
        el("span", { className: "xp-num", "aria-hidden": "true" }, String(i + 1).padStart(2, "0")),
        el("div", { className: "xp-logo" + (job.logo ? "" : " is-text"), "aria-hidden": "true" }, badge),
        el("p", { className: "xp-dates" }, span(job.start, job.end)),
      ]),
      el("div", { className: "xp-main" }, [
        el("h3", {}, title(job.role)),
        el("p", { className: "org" }, [job.org, job.team, job.place].filter(Boolean).join(", ")),
        list,
        tags,
      ]),
    ]);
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

  // Education
  fill("education-list", (data.education || []).map(function (ed) {
    return el("article", { className: "entry" }, [
      el("p", { className: "meta" }, span(ed.start, ed.end)),
      el("h3", {}, ed.degree),
      el("p", { className: "org" }, [ed.school, ed.place].filter(Boolean).join(", ")),
      ed.gpa ? el("p", { className: "detail" }, "GPA " + ed.gpa) : null,
      ed.courses && ed.courses.length
        ? el("p", { className: "detail courses" }, [el("span", {}, "Courses: "), ed.courses.join(", ")])
        : null,
    ]);
  }));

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
