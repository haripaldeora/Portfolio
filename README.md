# Haripal Deora: portfolio

My personal site, covering my research, projects and skills in bioinformatics and computational immunology.

**Live site:** [haripal-deora.vercel.app](https://haripal-deora.vercel.app)

## Edit the content

Everything on the page comes from [`js/data.js`](js/data.js). Open it, change the text, save and commit. You don't need to touch the HTML.

The top of the page shows `name`, `role` (the line in italics) and `intro` from `data.js`, with Figure 1 beside them.

**Figure 1** is a small multiplexed-imaging viewer built from the `toolkit` groups: every tool becomes one cell, colored by its group, and `at` sets where each group sits in the picture (0 to 1 across, 0 to 1 down). It has three views (Stained, Fluorescence and Segmentation), reveals itself with a laser-style scan the first time it comes into view, and when a visitor points at or taps a group it draws that group's nearest-neighbor graph and lists its tools. The drawing code is in `js/toolkit.js`.

The **About** section shows `photo` and the paragraphs in `about`.

Each Experience card takes a `logo` (an image in `assets/logos/`), short `points` and skill `tags`. Leave `logo` as `""` to show the organization's name instead.

Education uses the same cards, one per university: degrees at the same school are grouped on a small timeline. A `logo` can also be a list of images, which take turns flipping in the box (Northeastern shows its N, seal and Husky), and `accent` is a brand color that tints the card.

### Add a project

Copy this block into the `projects` list in `js/data.js`, with the newest project at the top:

```js
{
  title: "Single-cell atlas of ...",
  status: "In progress",             // optional; delete the line when it's done
  context: "Personal project, 2026", // optional
  points: [
    "What you built.",
    "What you found, with numbers. Use **double asterisks** for bold.",
  ],
  tools: ["Python", "Scanpy", "Nextflow"],
  links: { code: "https://github.com/haripaldeora/your-repo", demo: "", report: "" },
},
```

Empty links are hidden automatically.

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

## Light and dark mode

The site opens in light mode. The round button in the top-right corner switches to dark mode, and the visitor's browser remembers the choice. Both sets of colors are at the top of `css/styles.css`: `:root` for light and `:root[data-theme="dark"]` for dark.

## What's in the repo

```
index.html        page structure and link-preview tags
css/styles.css    all styling, including the light and dark colors
js/data.js        all the content (edit this one)
js/main.js        builds the page from data.js and runs the light/dark button
js/toolkit.js     draws Figure 1, the toolkit as a tissue image viewer
assets/           photo, logos, fonts, favicon and link-preview image
```

## Credits

The fonts are [Archivo](https://github.com/Omnibus-Type/Archivo) and [Newsreader](https://github.com/productiontype/Newsreader), both released under the SIL Open Font License (see `assets/fonts/`).
