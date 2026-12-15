/* "Cite this page": the page is laid out like a paper, so it can be cited
   like one. A button in the footer opens a dialog with an APA reference and
   a BibTeX entry, each with a copy button. The year and the date accessed
   are today's; the address is the page's canonical one. */
(function () {
  "use strict";

  if (!window.HTMLDialogElement) return;
  var data = window.PORTFOLIO || {};
  var name = data.name || "Haripal Deora";
  var role = data.role || "";
  var canonical = document.querySelector('link[rel="canonical"]');
  var url = (canonical && canonical.href) || location.origin + location.pathname;
  url = url.replace(/\/index\.html$/, "/").replace(/\/$/, "");

  var now = new Date();
  var year = now.getFullYear();
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var accessedLong = MONTHS[now.getMonth()] + " " + now.getDate() + ", " + year;
  var accessedIso = year + "-" + ("0" + (now.getMonth() + 1)).slice(-2) + "-" + ("0" + now.getDate()).slice(-2);

  var parts = name.trim().split(/\s+/);
  var family = parts.length > 1 ? parts[parts.length - 1] : parts[0];
  var given = parts.slice(0, -1);
  var initials = given.map(function (g) { return g.charAt(0).toUpperCase() + "."; }).join(" ");
  var title = name + (role ? ": " + role.charAt(0).toUpperCase() + role.slice(1) : "");

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  // APA 7, for a page that changes over time: with the date it was read.
  var apa = el("p", "cite-text");
  apa.appendChild(document.createTextNode(family + (initials ? ", " + initials : "") + " (" + year + "). "));
  apa.appendChild(el("i", "", title));
  apa.appendChild(document.createTextNode(". Retrieved " + accessedLong + ", from " + url));
  var apaPlain = apa.textContent;

  var key = family.toLowerCase().replace(/[^a-z]/g, "") + year + "portfolio";
  var bibtex = [
    "@misc{" + key + ",",
    "  author = {" + family + ", " + given.join(" ") + "},",
    "  title = {" + title + "},",
    "  year = {" + year + "},",
    "  howpublished = {\\url{" + url + "}},",
    "  note = {Accessed " + accessedIso + "}",
    "}",
  ].join("\n");

  var dialog = el("dialog", "keys cite");
  dialog.setAttribute("aria-labelledby", "cite-title");
  var head = el("div", "keys-head");
  var heading = el("h2", "keys-title", "Cite this page");
  heading.id = "cite-title";
  var close = el("button", "blast-close", "Esc");
  close.type = "button";
  close.setAttribute("aria-label", "Close");
  head.appendChild(heading);
  head.appendChild(close);
  dialog.appendChild(head);

  var body = el("div", "cite-body");
  var status = el("p", "cite-status");
  status.setAttribute("role", "status");

  function block(label, content, plain) {
    var wrap = el("div", "cite-block");
    var top = el("div", "cite-top");
    top.appendChild(el("h3", "cite-label", label));
    var copy = el("button", "cite-copy", "Copy");
    copy.type = "button";
    copy.setAttribute("aria-label", "Copy the " + label + " citation");
    top.appendChild(copy);
    wrap.appendChild(top);
    wrap.appendChild(content);
    copy.addEventListener("click", function () {
      var done = function () {
        copy.textContent = "Copied";
        status.textContent = label + " citation copied.";
        setTimeout(function () { copy.textContent = "Copy"; }, 1800);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(plain).then(done, function () { select(content); });
      } else {
        select(content);
      }
    });
    return wrap;
  }
  // Without clipboard access, select the text so it can be copied by hand.
  function select(node) {
    var range = document.createRange();
    range.selectNodeContents(node);
    var sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
    status.textContent = "Selected. Press Ctrl+C or Command+C to copy.";
  }

  var pre = el("pre", "cite-bib");
  pre.appendChild(el("code", "", bibtex));
  body.appendChild(block("APA", apa, apaPlain));
  body.appendChild(block("BibTeX", pre, bibtex));
  body.appendChild(status);
  dialog.appendChild(body);
  document.body.appendChild(dialog);

  close.addEventListener("click", function () { dialog.close(); });
  dialog.addEventListener("click", function (e) {
    if (e.target === dialog) dialog.close();
  });
  window.showCite = function () {
    status.textContent = "";
    if (!dialog.open) dialog.showModal();
  };

  // The button sits in the footer, before "Back to top".
  var back = document.querySelector('.site-footer a[href="#top"]');
  if (!back) return;
  var open = el("button", "cite-open", "Cite this page");
  open.type = "button";
  open.setAttribute("aria-haspopup", "dialog");
  back.parentNode.insertBefore(open, back);
  open.addEventListener("click", window.showCite);
})();
