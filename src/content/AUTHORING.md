# Writing & editing articles

Articles are **plain JSON data files** in `src/content/posts/`. Drop a file in or
edit one — it's auto-discovered (`import.meta.glob` in `index.js`). In `npm run dev`
changes hot-reload; for a deployed site run `npm run build` and redeploy. **You never
touch component code to add or change content.**

## Add a new article

1. Copy `posts/resume-model.json` (rich, with a diagram) or `posts/edge-caching.json`.
2. Change `id` (this is the URL: `/article/<id>`), `title`, `subtitle`, `category`,
   `author`, `dispatch`, `readingMins`.
3. Edit `blocks[]` — the body, top to bottom.
4. Optional: edit `trace` to define the animated pipeline diagram. Omit `trace`
   entirely for a plain text article (and drop the `{ "type": "trace" }` block).

## Block types (the body)

```jsonc
{ "type": "paragraph", "text": "…", "dropcap": true }   // dropcap optional
{ "type": "heading", "level": 2, "text": "…" }
{ "type": "quote", "eyebrow": "THE RULE", "text": "…" }
{ "type": "callout", "eyebrow": "NOTE", "text": "…" }
{ "type": "deflist", "eyebrow": "FIT", "title": "Why…", "items": [{ "term": "…", "desc": "…" }] }
{ "type": "stats", "items": [{ "value": "94%", "label": "HIT RATE" }] }
{ "type": "image", "src": "…", "alt": "…", "caption": "…" }
{ "type": "code", "lang": "py", "code": "…" }
{ "type": "trace" }     // renders the diagram here, in flow with the prose
```

## The diagram (`trace`) — diagram-as-data

You describe the picture and the story; the engine builds the anime.js animation.

- **scene.nodes** — the boxes. `kind`: `input` (dashed), `plain`, `accent` (filled),
  `accent-xl` (big box with `subs[]` you can zoom into), `record` (with `fields[]`).
  Each has `x, y, w, h` in scene coordinates.
- **scene.wires** — `{ from, to }` between node ids (drawn with an arrowhead).
- **scene.chips / chipsBox** — optional cluster of little tagged tokens.
- **steps[]** — one per left-column paragraph. Each has prose, a `camera`
  (`focus: <nodeId> | "sub:<id>" | "all"` or `at: {x,y}`, plus `scale`), an
  `activeLabel`, and `beats[]`.
- **beats** — what animates as that step scrolls into view:
  `packet` (a dot travels `from`→`to`), `wire`, `pulse`, `highlight` (a sub-box),
  `chips`, `fields`, `label`, `metric` (counts to a number).
- **metric** — the live readout, e.g. `{ "label": "FIELDS", "display": "0 / 4", "from": 0, "template": "{v} / 4" }`.
- **cameraEnd** — optional wide shot when you scroll past the diagram.

The whole thing is scrubbed by scroll, so it's deterministic — no playback timing to tune.
