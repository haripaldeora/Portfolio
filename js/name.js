/* The name at the top, translated. When the page opens, each letter first
   shows the codon that encodes it (the same DNA as the band under the top
   section: CAT for H, GCT for A, and so on) and then turns into the letter,
   left to right, as a ribosome reads a message. Pointing at the name shows
   every codon above its letter. The heading keeps its plain text for
   screen readers and search engines; with reduced motion it just appears. */
(function () {
  "use strict";

  var h1 = document.getElementById("hero-name");
  if (!h1 || !h1.children.length) return;
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // One codon per amino-acid letter (O is pyrrolysine, read from UAG; U is
  // selenocysteine, read from UGA). Letters that aren't amino acids get NNN.
  var CODON = {
    A: "GCT", C: "TGT", D: "GAT", E: "GAA", F: "TTT", G: "GGT", H: "CAT", I: "ATT", K: "AAA", L: "CTG",
    M: "ATG", N: "AAT", O: "TAG", P: "CCT", Q: "CAA", R: "CGT", S: "TCT", T: "ACT", U: "TGA", V: "GTT",
    W: "TGG", Y: "TAT",
  };

  // Affiliation superscripts (main.js) ride along after the last letter.
  var marks = h1.querySelector(".affil-marks");
  if (marks) marks.parentNode.removeChild(marks);
  var label = h1.textContent.replace(/\s+/g, " ").trim();
  h1.setAttribute("aria-label", label);
  var letters = [];
  Array.prototype.forEach.call(h1.children, function (word) {
    var text = word.textContent;
    word.textContent = "";
    word.setAttribute("aria-hidden", "true");
    Array.prototype.forEach.call(text, function (ch) {
      var aa = document.createElement("span");
      aa.className = "aa";
      var letter = document.createElement("span");
      letter.className = "aa-letter";
      letter.textContent = ch;
      var codon = document.createElement("span");
      codon.className = "aa-codon";
      (CODON[ch.toUpperCase()] || "NNN").split("").forEach(function (base) {
        var b = document.createElement("span");
        b.className = "nt nt-" + base.toLowerCase();
        b.textContent = base;
        codon.appendChild(b);
      });
      aa.appendChild(letter);
      aa.appendChild(codon);
      aa.style.setProperty("--i", letters.length);
      word.appendChild(aa);
      letters.push(aa);
    });
  });

  // Back in after the name, outside the letters (which screen readers skip,
  // since the heading carries its plain text as a label).
  if (marks) h1.appendChild(marks);

  // A note for anyone who opens the browser console: the name as DNA, one
  // colored codon per letter, then where to find the source and the author.
  try {
    var data = window.PORTFOLIO || {};
    var links = data.links || {};
    var BASE = { A: "#1f9d6a", T: "#d4582a", G: "#c98500", C: "#1f7fc4", N: "#8a86a6" };
    var fmt = "", styles = [];
    label.toUpperCase().split(" ").forEach(function (word, w) {
      if (w) fmt += "   ";
      word.split("").forEach(function (ch, i) {
        if (i) fmt += " ";
        (CODON[ch] || "NNN").split("").forEach(function (b) {
          fmt += "%c" + b;
          styles.push("font: 700 13px ui-monospace, Menlo, Consolas, monospace; color: " + BASE[b]);
        });
      });
    });
    var lines = ["", label + ", translated from those codons. Thanks for looking under the hood."];
    if (links.source) lines.push("The source is plain HTML, CSS and JavaScript: " + links.source);
    if (links.email) lines.push("Say hello: " + links.email);
    fmt += "%c" + lines.join("\n");
    styles.push("font: 13px/1.7 system-ui, sans-serif; color: inherit");
    console.log.apply(console, [fmt].concat(styles));
  } catch (err) {}

  if (reduceMotion) return;
  h1.classList.add("translating");
  // Start after the first paint, so the codons are seen before they turn.
  requestAnimationFrame(function () {
    requestAnimationFrame(function () {
      h1.classList.add("go");
      setTimeout(function () {
        h1.classList.remove("translating", "go");
      }, 260 + letters.length * 70 + 520);
    });
  });
})();
