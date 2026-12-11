# Playbook Engine

A browser app for coaches and analysts. It builds football tactical phases step by step on a pitch with real dimensions and exports them as MP4 video (1920×1080) or PNG.
The owner wants to keep improving it and **sell it later**, so treat it as a product:
- correctness and polish first;
- nothing in it tied to one club or one analysis.

## Working with the owner

- The owner writes in Greek, often in Greeklish. Reply in Greek.
- They are a football scout / data analyst, not a programmer. Explain what changed in football terms, not code terms.
- They record and export videos themselves from the app: don't record videos unless asked.
- Keep their personal details (email, name) out of anything sent to outside services.
- Before changing behaviour that coaches already rely on (saved phases, the .json format, shortcuts), say what changes.

## Architecture

Vanilla JavaScript: no build step, no libraries, no npm.

- `index.html` holds the layout and all CSS, and loads the scripts in order: `js/i18n.js`, `js/engine.js`, `js/formations.js`, optional `scenes/*.js`, `js/app.js`, `js/pwa.js`.
- `js/i18n.js` (`window.I18N`) holds every UI text in Greek (`el`) and English (`en`): `I18N.t(key, vars)`, `I18N.set(lang)` (saves, then reloads the page), `I18N.apply()` for `data-i18n` / `data-i18n-title` / `data-i18n-ph` / `data-i18n-content` in index.html.
  - The choice is stored in `playbook-engine-v1:lang`. With none, the first of the browser's languages that the app has wins; otherwise English.
  - The engine draws the overlay words (step badge, arrow legend) from `render(..., {labels})`; app.js passes them in the chosen language, so videos and PNGs follow it.
- `js/engine.js` (`window.PB`) is the pure renderer: pitch, players, ball, arrows, zones, camera, captions and intro card on a 1920×1080 canvas.
  - The key functions are `resolve`, `timeline`, `computeFrame`, `frameAt` and `render`.
  - It must not touch the DOM beyond the canvas it is given.
- `js/app.js` is the UI:
  - play and edit modes, and pointer events (mouse, touch and pen share one code path);
  - undo history and the side panel (rebuilt as HTML strings by `playPanel()` / `editPanel()`);
  - the «Νέα φάση» dialog, and PNG / video (MediaRecorder) / JSON export.
- `js/formations.js`: the formations for the «Νέα φάση» dialog. In each line, the numbers go from the right flank (y≈68) to the left.
- `sw.js` + `js/pwa.js` + `manifest.webmanifest` + `icons/` make it an installable offline PWA.
  - The service worker fetches network-first and falls back to cache.
  - Cache names start with `pbengine-` and it deletes only its own caches, because another app lives on the same github.io origin.
- `tools/measure.html` + `tools/homog-core.js` measure positions from a match video. A least-squares homography with 8 unknowns turns clicked pixels into pitch metres.
  - A calibration entry is `[px, py, X|null, Y|null]`, where null means a line-only constraint.
  - `tools/homog.js` is the CLI version, and `tools/measure-server.js` serves a local video with range requests on port 5175.
- `serve.js` is a static server: `node serve.js`, port 5173 (or set `PORT`).

## Data model: a phase (the `.json` coaches exchange)

```
{ title, subtitle, brand, holdScale,
  teams: { home: {name, color, stroke, text}, away: {...} },
  card: { show, teams, duration, number, kicker, title, text },
  players: [{ id, team: 'home'|'away', label, name, highlight }],
  steps: [{ caption, camera, duration, hold, ball, ballTiming, ballLoft, positions: {id: [x,y]}, arrows: [...], zones: [...] }] }
```

**Coordinates**
- Units are metres: x runs 0..105 and the home team attacks to the right; y runs 0..68.
- y = 68 is the bottom (near) touchline, which is the home team's right flank.

**Steps**
- Steps are sparse: `positions`, `ball` and `camera` carry forward until a later step changes them.

**Arrows**
- An arrow is `{type: 'pass'|'run'|'dribble', from, to, curve, color}`. Its ends are player ids or `[x,y]` points.
- An arrow with `from === to === playerId` is that player's movement path in the step.

**Camera**
- `camera` is a preset key from `PB.CAMERAS` or a custom `{x,y,w,h}`.
- The frame is 16:9 and much wider than the pitch, so a camera only zooms in when its `h` is small.
- Presets marked `hidden: true` exist only so that old files still open. Keep them.

**Ball**
- `ball` is a player id (the ball sits at their feet) or an `[x,y]` point.

**Compatibility**
- Files that coaches already saved must keep opening.
- When the format changes, add migrations: don't break old files.

## Storage

- Phases live in `localStorage` under the prefix `playbook-engine-v1:`: an index (`:my-scenes`) plus one entry per phase.
  - Index entries carry `savedAt` (last edit) and `backedUpAt` (last .json download), in ms. They stay in the index, not in the phase file. The panel warns (and ☰ gets a gold dot) when a phase has no copy or has changes after the last one.
  - The app asks `navigator.storage.persist()` once per visit, on the first edit or new phase.
- Phases written in code (`scenes/*.js` pushing to `window.SCENES`) appear as «Παραδείγματα» / «Examples». Each one has a `version`; bumping it replaces the user's saved copy.
  - An example may have `lang` ('el' / 'en') and `family`: only the current language's examples are listed, and after a language change the open example switches to its twin of the same family. `example-allagi-plevras.js` (el) and `example-switch-of-play.js` (en) are one family.
  - `scenes/example-allagi-plevras.js` ships, so a first-time visitor lands on that example (with a welcome toast and panel text) instead of an empty app.
  - With no phase and no example at all, the app shows a welcome card and opens the «Νέα φάση» dialog (`isEmpty()` in app.js).
- «Αντίγραφο όλων» writes a backup file `{ app: 'playbook-engine', kind: 'backup', version: 1, exportedAt, scenes: [phase, ...] }`. «Άνοιγμα από αρχείο» accepts a single phase or a backup; a backup adds only phases not already present.

## Conventions

- UI text is bilingual: never hard-code a visible string in app.js or index.html. Add a key to both `el` and `en` in `js/i18n.js`. Code comments are in English or Greek; keep the file's existing style.
- `tools/measure.html` has its own small dictionary inline (the measure server serves only `tools/`), and reads the same `lang` setting. `tools/homog-core.js` has `LANDMARKS` (Greek) and `LANDMARKS_EN`.
- Formation groups in `js/formations.js` are keys (`11v11`, `youth`), translated as `form.<group>`.
- Phones and tablets are first-class. Check every UI change at desktop width and at the mobile preset (portrait and landscape). Under 1100 px the panel becomes a bottom sheet (a right-side drawer on landscape phones), and in edit mode `#quickTools` puts the drawing tools, undo and «＋ Βήμα» next to the pitch.
- The in-app browser pane may crop screenshots at the mobile preset: check layout with element sizes (`getBoundingClientRect`) as well.
- When you add a file the app loads, also add it to `PRECACHE` in `sw.js`. On every release, bump `CACHE` (`'pbengine-vN'`).
- Verify changes in the browser preview (config `playbook-engine` in `.claude/launch.json`, port 5190):
  - check the console for errors;
  - drive the real UI, not only `window.__pb`.
- Don't put real clubs' or players' names in shipped examples or placeholders.

## Publishing

- Git remote: `https://github.com/symeone97/Playbook-Engine.git`, branch `main`, served by GitHub Pages from the root at `https://symeone97.github.io/Playbook-Engine/`.
- The repo-local git identity is the owner's GitHub noreply address.
- `.gitignore` keeps out `exports/`, `.claude/`, videos and zips.
- Commit or push only when the owner asks.

## Known gaps (roadmap ideas, not commitments)

- No accounts or cloud sync: phases stay on one device. Sharing and moving devices is by `.json` only (one phase, or a backup of all).
- Only Greek and English. Another language = a new block in `js/i18n.js` (and in `tools/measure.html`), plus examples with that `lang`.
- The coach's own captions, titles and zone labels are not translated: a phase stays in the language it was written in.
- No licensing or payment yet. This is needed before selling.
- Measured positions from `tools/measure.html` are not imported into a phase automatically.
- No automated tests. The engine's pure functions (`resolve`, `timeline`, `frameAt`) are the natural place to start.
- Video export depends on MediaRecorder, which older iOS does not support.
