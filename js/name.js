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
