# Okashi: a web of snacks

The digital companion to the thesis booklet *Thoughts on Thesis*: a 3D web of 26 Japanese snacks (A–Z). Tap a snack to open its lexicon page.

Built with Vite + vanilla JS + Three.js.

## Where your files go

| What | Where |
| --- | --- |
| Gemini font | `public/fonts/Gemini-Regular.otf` |
| Kaisei Decol font | `public/fonts/KaiseiDecol-Medium-subset.woff2` (cut down to just the Japanese characters the site uses: 94 KB instead of 4.2 MB; re-run `pyftsubset` if you add snacks) |
| Lexicon pages | `public/pages/a.webp` … `public/pages/z.webp` (7.75 × 10 in, portrait) |

Until a page image exists, the viewer shows a simple placeholder page for that letter. Until the fonts exist, the site uses fallback fonts.

### Making the page images from the PDF

```
pip install pymupdf pillow
python3 scripts/pdf-to-webp.py path/to/thoughtsonthesis.pdf
```

It reads PDF pages 12–37, crops each to the trim box (removing crop marks), and saves `public/pages/a.webp`–`z.webp` at 110 dpi (853 × 1100 px). Options: `--first 12`, `--dpi 110`, `--trim 7.75x10`.

## Running it on your computer

You need [Node.js](https://nodejs.org) (the LTS version) installed once.

```
npm install      # first time only
npm run dev      # opens a local preview at http://localhost:5173
npm run build    # makes the finished site in the dist/ folder
```

Snack names, qualities and colors live in `src/data.js`.

Note: Zaku zaku's only quality is "crunchy", which has no color, so its sphere uses a soft neutral (`NEUTRAL` in `src/web.js`).
