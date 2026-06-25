// ─────────────────────────────────────────────────────────────────────────
// CONTENT SCHEMA  —  the "fixed form" every blog post is filled into.
// Articles live as plain JSON data files in posts/ (auto-discovered by the
// loader). The React pages + the CameraTrace engine RENDER this data, so you
// edit an article's JSON and the site updates — no code is touched.
// ─────────────────────────────────────────────────────────────────────────

/**
 * POST
 *   id, status('draft'|'published'), title, subtitle, category, tags[],
 *   author:{ name, initials, role }, publishedAt, readingMins, coverImage?,
 *   nav?:{ prevId, nextId },
 *   blocks[]   — the body (see BLOCK)
 *   trace?     — the scroll-camera diagram (see TRACE); omit for a plain article
 *
 * BLOCK (by type)
 *   { type:'paragraph', text, dropcap? }
 *   { type:'heading', level:2|3, text }
 *   { type:'quote', text, eyebrow?, cite? }
 *   { type:'callout', eyebrow, text }                // bordered note panel
 *   { type:'deflist', eyebrow?, title?, items:[{ term, desc }] }  // "why it fits"
 *   { type:'stats', items:[{ value, label }] }
 *   { type:'image', src, alt, caption? }
 *   { type:'code', lang, code }
 *
 * TRACE
 *   metric:{ label, display, from, template }         // template uses "{v}"
 *   scene:{ width, height, nodes[], wires[], labels?[], chips?[], chipsBox? }
 *   cameraEnd?:{ focus|at, scale }                    // optional wide finish
 *   steps[]
 *
 * NODE (by kind)
 *   common: { id, kind, tag, label, sub?, x, y, w, h }
 *   kind 'input'    — dashed border input box
 *   kind 'plain'    — solid code/util box
 *   kind 'accent'   — filled accent box (2-line label via "\n")
 *   kind 'accent-xl'— big accent box with `subs:[{ id, label, note, arrows? }]`
 *                     stacked inside (camera can focus a sub via "sub:<id>")
 *   kind 'record'   — output box with `fields:[ "label: value", ... ]`
 *
 * WIRE   { id, from:nodeId, to:nodeId }               // drawn with an arrowhead
 * LABEL  { id, text, x, y, color?, rotate? }
 * CHIP   { text, tag, kind:'ink'|'accent'|'accent-text'|'dashed' }
 *
 * STEP   { num, node, title, detail,
 *          camera:{ focus, scale } | { at:{x,y}, scale },   // focus = nodeId | "sub:id" | "all"
 *          activeLabel?, beats?[] }
 *
 * BEAT (by fx)
 *   { fx:'wire', id }                                 // draw an accent wire
 *   { fx:'packet', from:nodeId, to:nodeId, color?:'req'|'res'|'hit' }
 *   { fx:'pulse', node:nodeId }
 *   { fx:'highlight', sub:subId }                     // light up a model sub-box
 *   { fx:'chips' }                                    // reveal the BIO chip cluster
 *   { fx:'fields' }                                   // reveal the record fields
 *   { fx:'label', id, show:boolean }
 *   { fx:'metric', to:number }
 */

export const CATEGORIES = ['Engineering', 'AI / ML', 'Systems', 'Business', 'Product', 'Security']
export const FILTERS = ['All', ...CATEGORIES]

// URL-safe slugs for category deep-links (e.g. /sphere?topic=ai-ml)
export const CATEGORY_SLUGS = {
  'Engineering': 'engineering', 'AI / ML': 'ai-ml', 'Systems': 'systems',
  'Business': 'business', 'Product': 'product', 'Security': 'security',
}
export const categoryForSlug = (slug) =>
  Object.keys(CATEGORY_SLUGS).find(c => CATEGORY_SLUGS[c] === slug) || null

export const defaultAuthor = { name: 'Chen Kora', initials: 'CK', role: 'Platform Engineering' }

export const PACKET_COLORS = { req: 'var(--ink)', res: 'var(--accent)', hit: 'var(--accent-text)' }

// model-internals layout (used by both rendering and camera focus)
export const SUB = { headerH: 78, padX: 24, h: 58, gap: 10 }

export const nodeById = (scene, id) => scene.nodes.find(n => n.id === id)
export const nodeCenter = (n) => ({ x: n.x + n.w / 2, y: n.y + n.h / 2 })

/** Geometry of each sub-box inside an `accent-xl` node, in scene coords. */
export function subRects(node) {
  const out = {}
  ;(node.subs || []).forEach((s, i) => {
    const top = node.y + SUB.headerH + i * (SUB.h + SUB.gap)
    out[s.id] = { x: node.x + SUB.padX, y: top, w: node.w - SUB.padX * 2, h: SUB.h }
  })
  return out
}

/** Resolve a step's camera spec to a scene-space focal point + scale. */
export function resolveCamera(scene, cam) {
  if (cam.at) return { x: cam.at.x, y: cam.at.y, s: cam.scale ?? 0.8 }
  const f = cam.focus
  if (!f || f === 'all') return { x: scene.width / 2, y: scene.height / 2, s: cam.scale ?? 0.8 }
  if (f.startsWith('sub:')) {
    const subId = f.slice(4)
    for (const n of scene.nodes) {
      const rects = subRects(n)
      if (rects[subId]) { const r = rects[subId]; return { x: r.x + r.w / 2, y: r.y + r.h / 2, s: cam.scale ?? 1.2 } }
    }
  }
  const n = nodeById(scene, f)
  const c = n ? nodeCenter(n) : { x: scene.width / 2, y: scene.height / 2 }
  return { x: c.x, y: c.y, s: cam.scale ?? 0.8 }
}

// endpoints for a wire path: right edge of `from` → left edge of `to`
export function wireEndpoints(scene, wire) {
  const a = nodeById(scene, wire.from), b = nodeById(scene, wire.to)
  return { x1: a.x + a.w, y1: a.y + a.h / 2, x2: b.x, y2: b.y + b.h / 2 }
}

// SVG path for a wire. kind 'feedback' routes along the bottom (a return loop),
// e.g. recruiter corrections flowing back to training; everything else is straight.
export function wirePath(scene, w) {
  const a = nodeById(scene, w.from), b = nodeById(scene, w.to)
  if (w.kind === 'feedback') {
    const ax = a.x + a.w / 2, ay = a.y + a.h, bx = b.x + b.w / 2, by = b.y + b.h
    const midY = Math.max(ay, by) + 76
    return `M ${ax} ${ay} L ${ax} ${midY} L ${bx} ${midY} L ${bx} ${by}`
  }
  const e = wireEndpoints(scene, w)
  return `M ${e.x1} ${e.y1} L ${e.x2} ${e.y2}`
}

/** Light dev-time validation — returns a list of human-readable problems. */
export function validatePost(p) {
  const errs = []
  ;['id', 'title', 'subtitle', 'category', 'author', 'blocks'].forEach(k => { if (p[k] == null) errs.push(`missing "${k}"`) })
  if (p.category && !CATEGORIES.includes(p.category)) errs.push(`unknown category "${p.category}"`)
  if (p.trace) {
    const ids = new Set((p.trace.scene?.nodes || []).map(n => n.id))
    ;(p.trace.scene?.wires || []).forEach(w => { if (!ids.has(w.from) || !ids.has(w.to)) errs.push(`wire ${w.id} references unknown node`) })
    ;(p.trace.steps || []).forEach((s, i) => {
      const f = s.camera?.focus
      if (f && f !== 'all' && !f.startsWith('sub:') && !ids.has(f)) errs.push(`step ${i} camera.focus "${f}" is not a node`)
    })
  }
  return errs
}
