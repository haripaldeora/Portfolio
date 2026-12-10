# Haripal Deora: portfolio

My personal site, covering my research, projects and skills in bioinformatics and computational immunology.

**Live site:** add the Vercel link here after deploying.

## Edit the content

Everything on the page comes from [`js/data.js`](js/data.js). Open it, change the text, save and commit. You don't need to touch the HTML.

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

To get a nicer address, such as `haripal-deora.vercel.app`, rename the project in Vercel's settings.

After deploying, open `index.html` and change `assets/og-image.png` in the `og:image` tag to the full address (for example `https://haripal-deora.vercel.app/assets/og-image.png`) so link previews on LinkedIn show the image.

## What's in the repo

```
index.html        page structure and link-preview tags
css/styles.css    all styling
js/data.js        all the content (edit this one)
js/main.js        builds the page from data.js
js/logo.js        draws the HARIPAL sequence logo
js/glyphs.js      letter outlines for the logo, generated from Archivo
assets/           fonts, favicon and link-preview image
```

## About the logo

The top of the page is a protein sequence logo. Each column's height is its information content in bits (log2(20) minus the Shannon entropy), and each letter's height is its frequency times the column height. Colors follow residue chemistry: basic residues are blue, polar residues green and hydrophobic residues light. The frequencies are illustrative. The consensus spells HARIPAL because every letter of the name is a one-letter amino-acid code. You can change the frequencies in the `logo` section of `js/data.js`.

## Credits

The fonts are [Archivo](https://github.com/Omnibus-Type/Archivo) and [Newsreader](https://github.com/productiontype/Newsreader), both released under the SIL Open Font License (see `assets/fonts/`).
