# Haripal Deora: portfolio

My personal site, covering my research, projects and skills in bioinformatics and computational immunology.

**Live site:** [haripal-deora.vercel.app](https://haripal-deora.vercel.app)

## Edit the content

Everything on the page comes from [`js/data.js`](js/data.js). Open it, change the text, save and commit. You don't need to touch the HTML.

The top of the page reads like the title block of a paper. It shows `status` (the short line above the name, which links to Contact), `name`, `role` (the line in italics), the numbered `affiliations` and `intro` from `data.js`, with Figure 1 beside them. Each affiliation becomes a superscript after the name and a numbered line under the italic one; `goto` is the id of the card it opens (pointing at either lights both). When the page opens, the name is translated from its codons: each letter first shows the DNA triplet that encodes it, then turns into the letter, left to right, as a ribosome reads (pointing at the name shows the codons again). The code is in `js/name.js`.

`afterGraduation` keeps the wording current: from its `from` month on, each pair in `replace` is swapped across the status line, the intro and About, so the page stops saying "graduating" once you have.

The menu is a **chromosome ideogram**, like the one at the top of the UCSC Genome Browser: each section is a band, the red box shows where you are, and clicking a band jumps there (`js/chromosome.js`).

**Figure 1** is a small multiplexed-imaging viewer built from the `toolkit` groups: every tool becomes one cell, colored by its group, and `at` sets where each group sits in the picture (0 to 1 across, 0 to 1 down). It has three views (Stained, Fluorescence and Segmentation), reveals itself with a laser-style scan the first time it comes into view, and when a visitor points at or taps a group it draws that group's nearest-neighbor graph and lists its tools.

Two ideas come from Harvard's tissue-imaging tools. A **lens**, like the ones in Scope2Screen, follows the mouse (or opens on a tapped cell) and shows the cells under it at 2× with each tool's name written on its cell. **Take the tour** works like a Minerva story: it zooms the image to each group in turn (the scale bar follows the zoom), names every tool in it, and shows that group's `story`. The tour visits groups in `stop` order; Previous, Next, the arrow keys and Escape all work. The drawing code is in `js/toolkit.js`.

Under the top of the page, a **DNA band** spells my name in the genetic code and expresses it live: RNA polymerase opens the helix and transcribes it, a ribosome reads the RNA one codon at a time, and the protein reads HARIPAL DEORA (the O is pyrrolysine, which some archaea encode with UAG). Then the RNA and protein decay and it starts again. It runs only while it's on screen, has a Pause button, and stays still for visitors who ask for reduced motion. Pointing at a codon shows what it codes for; clicking a base mutates it, the protein changes, and the change is written the way variant annotators write it (for example "c.4C>G, p.His2Asp: missense variant"). "Undo mutations" puts the sequence back. The code is in `js/helix.js`.

The **About** section shows `photo` and the paragraphs in `about`, then **Table 1**, my numbers laid out like the General Statistics table of a MultiQC report. Its rows come from `stats` in `data.js`; each has a `sample`, a `metric`, the `value` used for the bar, the text `shown`, and `goto`, the card a click on the row opens. Columns sort, and the bars are shaded the way MultiQC shades its cells (`js/stats.js`).

Each Experience card takes a `logo` (an image in `assets/logos/`), short `points` and skill `tags`. Leave `logo` as `""` to show the organization's name instead. The Dana-Farber card also has `box: "cdr3"`, which draws **Box 1** in its side panel: a schematic sequence logo of eight CDR3β sequences that share a motif, the kind of group GLIPH2 finds, drawn the way WebLogo draws one (`js/seqlogo.js`).

Education uses the same cards, one per university: degrees at the same school are grouped on a small timeline. A `logo` can also be a list of images, which take turns flipping in the box (Northeastern shows its N, seal and Husky), and `accent` is a brand color that tints the card. A degree that ends this month gets a "Graduating this month" badge (and "Expected …" before that); the badge goes away by itself afterwards.

**Figure 4**, above the Education cards, draws every school and lab as a track on a time axis, like genes in a genome browser: each degree or role is a bar, ongoing roles fade out past the dashed "Now" line, and an arc like a splice junction marks a move between cities (Anand → Boston). It's built from `education` and `experience` in `data.js`, so it updates when they do. It runs live: a small train sets off at the first degree and rides through everything in the order it happened, lighting each bar up as it passes, taking the arc for the move, and branching off to each lab when that role began (a spur joins the role to the degree it overlapped). At "Now" it waits a few seconds, then starts again. It runs only while on screen, has a Pause button, and stays still, fully lit, with reduced motion. Pointing at a bar shows its details; clicking it scrolls to its card. The code is in `js/timeline.js`.

### Add a project

Projects are cards, two per row on wide screens. Copy this block into the `projects` list in `js/data.js`, with the newest project at the top:

```js
{
  title: "Single-cell atlas of ...",
  status: "In progress",             // optional; delete the line when it's done
  context: "Personal project, 2026", // optional
  accent: "#1f7fc4",                 // tints the card
  figure: "",                        // optional schematic: "volcano", "plddt", "roc" or "variants"
  points: [
    "What you built.",
    "What you found, with numbers. Use **double asterisks** for bold.",
  ],
  tools: ["Python", "Scanpy", "Nextflow"],
  links: { code: "https://github.com/haripaldeora/your-repo", demo: "", report: "" },
},
```

Empty links are hidden automatically. The figures (Figure 3a, 3b and so on, numbered in order, after the skills map) are small schematics drawn in `js/figures.js`; their captions say they're schematics, not results. To show a real result instead, add a new kind of figure to that file.

### Skills: Figures 2a and 2b

**Figure 2a** draws my tools as a transit map, from `skillMap` in `data.js`. Each line is one kind of data and its `stops` are the tools that data passes through, in order, each with a few words on what it does:

```js
{
  name: "Bulk RNA-seq",
  color: "#1f9d6a",
  from: "Sequencing reads",   // the data, at the left end
  to: "Pathways",             // the result, at the right end
  note: "Shown under the map when this line is picked.",
  samples: { name: "HCT116", count: 12 }, // names the made-up samples that run on this line
  stops: [
    ["FastQC", "Checks read quality"],
    ["STAR", "Aligns reads to the genome"],
  ],
},
```

Two lines next to each other that start with the same stops share them (Bulk RNA-seq and Variant calling share FastQC and MultiQC), and two neighbors with the same `to` meet at the end (TCR repertoires and Tumor antigens). The map runs live, like a pipeline: samples flow along every line and wait at each stop while a ring spins (the tool "running"), finished samples pulse at the end of the line, and a log under the map lists the latest finished tasks the way Nextflow does, for example `[3f/9a21c0] GLIPH2 (patient_042) ✔`. The sample names come from `samples` and are made up for the animation. It runs only while the map is on screen, has a Pause button, and stays still for visitors who ask their device for reduced motion. Picking a line, by pointing at it, tapping it or using the buttons above the map, lights up its stops and fades the other lines; pointing at a stop says what that tool does. On phones, where the map is too small for labels, one line always rests picked and its stops are listed under the map, with the tool that's running spinning in the list too. Up to six stops per line fit comfortably. The code is in `js/metro.js`.

Under the map, **Figure 2b** shows every skill in `skills` as a network, drawn like a protein interaction map in STRING. Each area is a cluster in its `color` (the same as its line on the map) with a soft membrane around it, and its `branches` keep related tools next to each other:

```js
{
  group: "NGS and genomic data analysis",
  color: "#1f9d6a",
  branches: [
    { name: "Quality control", items: ["FastQC", "MultiQC"] },
    { name: "Expression", items: ["Bulk RNA-seq", { name: "Differential gene expression", short: "DGE analysis" }] },
  ],
},
```

A long name can have a `short` label for the network; the full name shows when someone points at it. Nothing else needs to be entered by hand:

- Skills that are stops on the map are joined in the order of the line, so the pipelines run through the clusters as colored paths.
- On wide screens, the roles in `experience` and the projects in `projects` sit as badges in a rail between the two rows of clusters (using their `short` names). Each one is linked to every skill its text mentions, the way STRING's text mining finds links. Pointing at a badge shows those links; clicking it scrolls to the card.
- Skills used in more places are drawn larger.

The network is alive: skills drift a little, and with a mouse you can drag one (the membrane stretches and the pipeline pulls along) and it springs back. The first time it's on screen it grows out of each cluster's center. Pointing at a skill (or tapping it on a phone) says where it's used. The arrow keys step through the skills, and searching lights up the matches. A skill whose name contains a stop's name (for example "Mesmer cell segmentation" and the stop "Mesmer") lights up in the line's color when that line is picked on the map. With reduced motion it stays still. Screen readers and print get the same skills as a list. The code is in `js/skillnet.js`.

## Preview on your computer

Open `index.html` in a browser. To serve it the way the real site does, run:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## Deploy on Vercel (free)

1. Go to [vercel.com](https://vercel.com) and sign in with GitHub.
2. Choose **Add New → Project** and import the `portfolio` repository.
3. Leave **Framework Preset** on **Other**, with no build command or output directory, and click **Deploy**.
4. From then on, every push to `main` redeploys the site automatically.

This site is deployed as the Vercel project `haripal-deora`. If the address ever changes, update the `canonical`, `og:url` and `og:image` tags in `index.html` so link previews on LinkedIn keep working.

## Header and contact

The header stays at the top while the page scrolls, shows my name once the big one has scrolled away, and underlines the section being read. On phones the section links scroll sideways.

The Contact card has **Copy email** and **Save contact** (a vCard with my name, email and links, never a phone number). On wider screens a QR code beside them opens the Contact section on a phone. It holds the site's address, so if the address changes, make a new one: `pip install segno`, then `python3 tools/make_qr.py assets/contact-qr.svg`.

## Search, shortcuts and citing

- **Search** (the button in the header, or `/` or Ctrl+K) works like BLAST: it aligns what you type against every skill, role, project, course and paragraph with Smith-Waterman, so typos still match, and shows each hit with its alignment (`js/blast.js`).
- **Keyboard shortcuts**: `/` searches, `1` to `6` jump to the sections, `T` switches light and dark, `C` opens the citation and `?` lists them (`js/keys.js`).
- **Cite this page**, in the footer, gives an APA reference and a BibTeX entry with copy buttons, dated the day it's opened (`js/cite.js`).
- **How this site is drawn**, also in the footer, lists which tool each part of the page borrows its look from.
- Opening the browser's console prints my name as colored codons, with a link to this repository.

## Search and sharing

`index.html` describes me to search engines (a schema.org `Person`, with no email or phone), and the repo has `robots.txt`, `sitemap.xml`, a home-screen icon for iPhones (`assets/apple-touch-icon.png`) and a `404.html` page that Vercel shows for addresses that don't exist. Printing the page gives a clean copy, like a CV: no figures or controls, each main section starting on a new page, and my email, site, GitHub and LinkedIn written out under my name, since links can't be clicked on paper.

## Speed, security and quality

Measured with Lighthouse: 100 for accessibility, best practices and SEO on desktop and phones, and 100 for desktop performance (mid 90s on Lighthouse's slow-phone test). What keeps it that way:

- **The intro paints right away, and nothing jumps.** `index.html` already contains the name, the affiliations, the intro, the buttons and the menu's ideogram, so they show before any script runs and the page doesn't shift as it loads. If you change `intro` in `data.js`, the page still shows your new text (it replaces the old one as the page loads); paste it into `index.html` too for the fastest load.
- **Scripts don't hold up the page.** They load with `defer`, and the heavy figures do their work only when they're about to scroll into view.
- **Small files.** The fonts are trimmed to the weights the site uses (about 245 KB for all three, down from 370 KB). The photo is also served as AVIF and WebP at the size it's shown (`assets/haripal-deora-440.avif` and friends); to change the photo, set `photo` in `data.js` and the page drops those copies.
- **Security headers** (`vercel.json`): a Content Security Policy that only allows this site's own files, plus protection against clickjacking and content sniffing. The policy lists the two small inline scripts by their hash, so **if you edit the inline `<script>` in `index.html` or `404.html`, update its hash in `vercel.json`** (or the browser will block it). Fonts are cached for a year.
- **Valid HTML**, checked with html-validate, and a web app manifest (`site.webmanifest`) with icons, so the site looks right when someone saves it to their phone's home screen.

## Light and dark mode

The site opens in light mode. The round button in the top-right corner switches to dark mode, and the visitor's browser remembers the choice. Both sets of colors are at the top of `css/styles.css`: `:root` for light and `:root[data-theme="dark"]` for dark.

## What's in the repo

```
index.html        page structure, link-preview tags and search-engine data
404.html          the "page not found" page
vercel.json       security headers and caching for Vercel
site.webmanifest  name, colors and icons for saving the site to a home screen
css/styles.css    all styling, including the light and dark colors
js/data.js        all the content (edit this one)
js/main.js        builds the page from data.js; header, light/dark button, contact
js/name.js        the name, translated from its codons as the page opens
js/chromosome.js  the menu's chromosome ideogram
js/toolkit.js     draws Figure 1, the toolkit as a tissue image viewer
js/helix.js       the DNA band: my name, expressed live; codons and mutations
js/stats.js       Table 1, my numbers as a MultiQC General Statistics table
js/seqlogo.js     Box 1, a schematic CDR3 sequence logo in the Dana-Farber card
js/figures.js     the project schematics (Figure 3)
js/metro.js       Figure 2a, the skills transit map, running live
js/skillnet.js    Figure 2b, every skill as a live network
js/timeline.js    Figure 4, education and research roles on a time axis
js/blast.js       the BLAST-style search
js/keys.js        keyboard shortcuts
js/cite.js        "Cite this page" (APA and BibTeX)
tools/make_qr.py  makes the contact QR code (assets/contact-qr.svg)
robots.txt        tells search engines they may index the site
sitemap.xml       the page's address, for search engines
assets/           photo, logos, fonts, icons and link-preview image
```

## Credits

The fonts are [Archivo](https://github.com/Omnibus-Type/Archivo) and [Newsreader](https://github.com/productiontype/Newsreader), both released under the SIL Open Font License (see `assets/fonts/`).
