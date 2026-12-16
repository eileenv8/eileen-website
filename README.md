# eileen-website

Personal site for Eileen Margaret Vert Jubilee — plain HTML, CSS, and one p5.js
sketch. No framework, no build step, no CMS.

## Files

| File | What it is |
|---|---|
| `content/home.md` | All editable homepage copy and frontmatter metadata (synced from Obsidian). |
| `templates/index.html` | HTML page shell rendered with copy from `content/home.md`. |
| `scripts/build.mjs` | Zero-dependency Node script that builds `index.html` from `content/home.md`. |
| `index.html` | Generated landing page served on Vercel. |
| `styles.css` | All styling. Colors and spacing are CSS variables at the top, in `:root`. |
| `sketch.js` | The p5.js animation behind the hero: a mycelial network that grows, fuses into nodes, and pulses. |
| `vercel.json` | Tells Vercel this is a static site, not a Next.js app. |
| `clothesline/index.html` | Clothesline SF, the styling business with Ashley. Served at `/clothesline`. Self-contained: its CSS and JS live in the one file. |
| `timeline/index.html` | The interactive timeline at `/timeline`. To add or change an entry, edit the `ENTRIES` list near the bottom of the file (marked EDIT HERE). |
| `portraits/` | Ten illustrated portraits of Eileen and the code that draws them. See `portraits/README.md`. |

## Editing it

Edit homepage copy in Obsidian (`Projects/Personal Website/Eileen Website Copy.md`) and click **Publish to eileen.jubil.ee**, or edit `content/home.md` directly and run `node scripts/build.mjs` to regenerate `index.html`. To preview locally, run a small static server so relative paths behave:

```
python3 -m http.server 8000    # then visit http://localhost:8000
```

To change colors or spacing, edit the variables at the top of `styles.css`.

To change the About image, put your picture in the `images` folder, then in
`index.html` find the comment that says `ABOUT IMAGE` and change the `src` on
the line below it to your file's name (for example `images/my-picture.jpg`),
and set `width` and `height` to the picture's size in pixels.
Keep files under about 500KB so the page stays fast; a JPG around 1200px tall
is plenty.

To add a writing entry, uncomment the `<ul class="entries">` block in the
Writing section of `index.html` and duplicate one `<li>`.

## Deploying

Vercel builds from the `main` branch. Push to `main` and it redeploys.

## History

This repo previously held a Next.js 15 + Tailwind + Sanity CMS scaffold. That
code is still in git history (see commits before the static rewrite) if the
photostream and blog are ever revived.
