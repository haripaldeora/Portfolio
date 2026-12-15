/* Keyboard shortcuts, for people who like them: / or Ctrl+K searches the
   page, T switches light and dark, C opens the citation, 1 to 6 jump to the
   sections, and ? lists them all. None of them fire while you're typing in a box. */
(function () {
  "use strict";

  if (!window.HTMLDialogElement) return;
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var links = Array.prototype.slice.call(document.querySelectorAll('.site-nav a[href^="#"]'));

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }
  function range(a, b) {
    var span = el("span", "keys-combo");
    span.appendChild(el("kbd", "", a));
    span.appendChild(document.createTextNode(" to "));
    span.appendChild(el("kbd", "", b));
    return span;
  }
  function keys() {
    var span = el("span", "keys-combo");
    Array.prototype.forEach.call(arguments, function (k, i) {
      if (i) span.appendChild(document.createTextNode(k === "+" ? "" : " or "));
      if (k !== "+") span.appendChild(el("kbd", "", k));
    });
    return span;
  }

  var dialog = el("dialog", "keys");
  dialog.setAttribute("aria-labelledby", "keys-title");
  var head = el("div", "keys-head");
  var title = el("h2", "keys-title", "Keyboard shortcuts");
  title.id = "keys-title";
  var close = el("button", "blast-close", "Esc");
  close.type = "button";
  close.setAttribute("aria-label", "Close");
  head.appendChild(title);
  head.appendChild(close);
  dialog.appendChild(head);
  var list = el("dl", "keys-list");
  function row(combo, what) {
    var dt = el("dt");
    dt.appendChild(combo);
    list.appendChild(dt);
    list.appendChild(el("dd", "", what));
  }
  row(keys("/", "Ctrl K"), "Search the page, BLAST-style");
  if (links.length) {
    row(range("1", String(Math.min(9, links.length))), "Go to a section: " + links.slice(0, 9).map(function (a, i) { return (i + 1) + " " + a.textContent; }).join(", "));
  }
  row(keys("T"), "Switch between light and dark");
  row(keys("C"), "Cite this page");
  row(keys("?"), "Show these shortcuts");
  row(keys("Esc"), "Close a dialog");
  dialog.appendChild(list);
  document.body.appendChild(dialog);
  close.addEventListener("click", function () { dialog.close(); });
  dialog.addEventListener("click", function (e) {
    if (e.target === dialog) dialog.close();
  });
  window.showShortcuts = function () {
    if (!dialog.open) dialog.showModal();
  };

  document.addEventListener("keydown", function (e) {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    var t = e.target;
    if (t && (t.isContentEditable || /^(input|textarea|select)$/i.test(t.tagName))) return;
    if (document.querySelector("dialog[open]")) return;
    if (e.key === "?") {
      e.preventDefault();
      dialog.showModal();
    } else if ((e.key === "c" || e.key === "C") && window.showCite) {
      e.preventDefault();
      window.showCite();
    } else if (e.key === "t" || e.key === "T") {
      if (window.switchTheme) {
        e.preventDefault();
        window.switchTheme();
      }
    } else if (/^[1-9]$/.test(e.key) && links[Number(e.key) - 1]) {
      e.preventDefault();
      var id = links[Number(e.key) - 1].getAttribute("href").slice(1);
      var target = document.getElementById(id);
      if (!target) return;
      target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
      if (history.replaceState) history.replaceState(null, "", "#" + id);
    }
  });
})();
