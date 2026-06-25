// Single source of truth for content.
//
// ── How to add or edit an article ──────────────────────────────────────────
// Drop a .json file in posts/ (copy an existing one as a template) — it is
// auto-discovered below, no code change needed. Editing a file updates the
// site (HMR in `npm run dev`; a rebuild for static deploy). Rich JSON articles
// override the sample `catalogue` stub that shares their id, and brand-new ids
// are appended to the journal.
//
// Later, to move to a DB/API, swap only this file's internals — pages keep
// importing `posts`, `getPost`, `cats` unchanged.

import { catalogue } from './catalogue.js'
import { CATEGORIES, validatePost } from './schema.js'

// Vite compiles this glob at build time → works in the static build.
const modules = import.meta.glob('./posts/*.json', { eager: true })
// order articles by dispatch number (001, 002, …), newest stays controllable
const rich = Object.values(modules).map(m => m.default)
  .sort((a, b) => String(a.dispatch || '').localeCompare(String(b.dispatch || '')))

// merge: catalogue stubs first, rich files override by id, new ids appended.
const byId = new Map(catalogue.map(p => [p.id, p]))
const order = catalogue.map(p => p.id)

for (const r of rich) {
  const base = byId.get(r.id) || {}
  const read = base.read || `${r.readingMins || 6} min`
  byId.set(r.id, {
    ...base,
    ...r,
    // legacy display aliases consumed by the Sphere cards / focus bar
    cat: r.category,
    excerpt: r.subtitle,
    body: r.subtitle,
    read,
    dispatch: r.dispatch || base.dispatch,
    num: r.dispatch || base.num || String(order.indexOf(r.id) + 1).padStart(3, '0'),
    meta: base.meta || `— ${(read || '').toUpperCase()} / JUN 2026`,
  })
  if (!order.includes(r.id)) order.push(r.id)
}

// give appended (rich-only) posts a stable display number from their position
order.forEach((id, i) => {
  const p = byId.get(id)
  if (!p.num) p.num = String(i + 1).padStart(3, '0')
  if (!p.meta) p.meta = `— ${(p.read || '').toUpperCase()} / JUN 2026`
})

export const posts = order.map(id => byId.get(id))
export const getPost = (id) => byId.get(id) || posts[0]

// only surface category filters that actually have published articles
export const cats = ['All', ...CATEGORIES.filter(c => posts.some(p => p.category === c))]

if (import.meta.env?.DEV) {
  posts.forEach(p => {
    const errs = validatePost(p)
    if (errs.length) console.warn(`[content] post ${p.id} "${p.title}":`, errs)
  })
}
