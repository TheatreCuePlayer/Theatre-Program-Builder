# Theatre Program Builder

A single-page web app for building printable theatre programs (playbills). Enter your
show info, cast, crew, musical numbers, and bios; preview the pages live; and print a
real fold-and-staple booklet.

**Live app:** <https://theatrecueplayer.github.io/Theatre-Program-Builder/>

## Run it

The hosted link above needs no setup. To run it locally, note that ES modules must be
served over HTTP (opening `index.html` directly via `file://` won't load the JS). From
this folder:

```bash
python -m http.server 8770
```

Then open <http://localhost:8770/index.html>.

## Features

- **Sidebar form** — Show Info, Director's Note, Cast List (no photos), Musical
  Numbers / Songs, Who's Who (photo + bio for everyone, reorderable ▲▼), Creative Team,
  Management, Production Crew (one category → many names), QR Codes, Production Notes,
  Acknowledgments, Back Page. Every field autosaves to `localStorage`.
- **Photos** can be uploaded (embedded in the JSON) or linked by URL. Each has a
  fixed print box so pagination height is deterministic even before the image loads.
- **QR codes** render as crisp inline **SVG** (vector — sharp at any print DPI), each
  with a label, link, and optional caption.
- **Import / Export JSON** — save and reload a whole program as one `.json` file.
- **Live preview** — strict 5.5×8.5 half-sheet cards, toggle to 8.5×11 full page.
- **Smart pagination** — content is flowed into pages by *measuring* real rendered
  height, so text never clips mid-line. Headings never orphan at a page foot.
- **Assembly Board** — flip to a manual mode and drag whole section cards across page
  slots to arrange the booklet by hand. "Reset from sections" reseeds the auto layout.
- **Booklet printing** — `Print / PDF` imposes the reading-order pages into
  fold-and-staple order (e.g. 8·1, 2·7, 6·3, 4·5), 2-up on landscape 8.5×11, padded to
  a multiple of 4. Full-page mode prints one 8.5×11 sheet per page instead.
- **Section cards** — each section is an independent card with **Download SVG** and
  **Copy PNG (300 DPI)** buttons.

## Layout / files

| File | Role |
|------|------|
| `index.html` | shell: sidebar, preview, board, cards rail |
| `css/app.css` | on-screen chrome + page/card typography |
| `css/print.css` | `@page`, imposition sheets, print-only rules |
| `js/state.js` | data model, autosave, JSON import/export |
| `js/render.js` | doc → section cards + flow blocks |
| `js/pagination.js` | measurement-based auto page breaks |
| `js/board.js` | drag-drop Assembly Board |
| `js/booklet.js` | reading-order → saddle-stitch imposition |
| `js/export.js` | `html-to-image` SVG / 300-DPI PNG |
| `js/main.js` | wiring |

## Offline use

Serve this directory as static files, including the service worker. No package install or build
is required. On HTTPS or localhost, visit while connected and wait for **Editor ready offline**.
Then reopen the same URL in the same browser. The local editor, fonts, QR generation, printing
and card export can work without a connection. Upload photos to embed them and save a JSON
copy before leaving. Site data can be cleared or evicted by the browser.

The worker tries the network first. Only the listed editor files are available as a fallback
on a network failure. It never adds project files, linked images or query results to the cache.
Hosted shows and linked images still need a connection. A device can retain the static editor
after signing out, so omit sw.js on deployments that must restrict offline use.

### Maintaining static assets

- The small layout stylesheet in css/utilities.css replaces Tailwind Play CDN.
- css/fonts.css uses local Latin WOFF2 faces for all 19 families. Other scripts fall back
  to installed fonts. Run `python3 scripts/refresh-fonts.py` to reproduce the files and notices.
- `node scripts/refresh-js.mjs` rebuilds the two browser libraries from pinned sources
  and checks input and output digests. These refresh commands need network access.
- After changing app assets run `node scripts/shell.mjs` and commit the updated sw.js.
  Verify with `node scripts/shell.mjs --check` and `node --test tests/offline.test.mjs` (Node 20+).
  To check offline behavior, load the site in a new browser profile, wait for readiness,
  go offline, reload, edit a title and switch fonts. Check an uploaded photo, a QR card,
  the assembly board and print preview. Return online to check hosted shows.

## Notes & caveats

- **PNG/SVG export** uses `html-to-image` (SVG `<foreignObject>`). The first export after
  load pays a one-time font-embedding cost (a "Rendering…" toast shows meanwhile); later
  exports are ~1–2s. `foreignObject`→PNG can drop fonts/images in Safari.
- **Linked photos + card export:** photos are loaded without `crossorigin` so they always
  display on screen and in print, regardless of the host's CORS headers. The cost is that
  exporting a card that contains cross-origin photos (i.e. the Who's Who card) taints the
  canvas and the PNG/SVG export will fail for photo hosts that don't send CORS headers.
  Printing is unaffected. Host photos on a CORS-enabled URL if you need that card exported.
- **QR codes** are generated with `qrcode-generator` (local bundle).
- **Copy PNG** uses the async clipboard when available and falls back to a file download.

## License

[MIT](LICENSE) © Theatre Cue Player. The local browser libraries are MIT licensed.
See [html-to-image](vendor/LICENSE.html-to-image.txt), [qrcode-generator](vendor/LICENSE.qrcode.txt)
and the [font notices and SIL Open Font License](fonts/LICENSES.txt).
