import { useEffect, useMemo, useRef } from 'react'
import anime from 'animejs'
import { nodeById, nodeCenter, wireEndpoints, wirePath, resolveCamera, subRects, PACKET_COLORS, SUB } from '../content/schema.js'

// Each step owns this much of the scrubbed timeline; beats within a step chain
// across its slot. Total duration = steps.length * STEP_MS.
const STEP_MS = 1000

const DEFAULT_METRIC = { label: 'P99', display: '900ms', from: 900, template: '{v}ms' }

/**
 * Renders the two-column scroll-camera section from a declarative `trace`:
 * left = prose steps, right = sticky scene. Builds the anime.js timeline and
 * camera keyframes dynamically from data — no per-post animation code.
 */
export default function CameraTrace({ trace }) {
  const { scene, steps } = trace
  const metric = trace.metric || DEFAULT_METRIC
  const rootRef = useRef(null)

  // stable packet instances flattened from every step's beats
  const packets = useMemo(() => {
    const out = []
    steps.forEach((s, si) => (s.beats || []).forEach((b, bi) => {
      if (b.fx === 'packet') out.push({ key: `pk-${si}-${bi}`, color: b.color || 'req', from: b.from, to: b.to })
    }))
    return out
  }, [steps])

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const sceneEl = root.querySelector('[data-scene]')
    const diagram = root.querySelector('[data-diagram]')
    const track = root // the root <section> IS the [data-cam-track] element
    const blocks = [...root.querySelectorAll('[data-step-block]')]
    const ticks = [...root.querySelectorAll('[data-tick]')]
    const activeLabel = root.querySelector('[data-active-label]')
    const metricEl = root.querySelector('[data-metric]')
    const q = (s) => root.querySelector(s)
    const cx = (id) => nodeCenter(nodeById(scene, id)).x
    const cy = (id) => nodeCenter(nodeById(scene, id)).y

    // ── camera keyframes (one per step, + optional wide finish) ──
    const N = steps.length
    const hasEnd = !!trace.cameraEnd
    const cam = steps.map((s, i) => {
      const c = resolveCamera(scene, s.camera || {})
      return { p: hasEnd ? i / N : (N > 1 ? i / (N - 1) : 0), x: c.x, y: c.y, s: c.s }
    })
    if (hasEnd) { const c = resolveCamera(scene, trace.cameraEnd); cam.push({ p: 1, x: c.x, y: c.y, s: c.s }) }

    const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)
    const camAt = (p) => {
      let a = cam[0], b = cam[cam.length - 1]
      for (let i = 0; i < cam.length - 1; i++) {
        if (p >= cam[i].p && p <= cam[i + 1].p) { a = cam[i]; b = cam[i + 1]; break }
      }
      const span = (b.p - a.p) || 1
      const t = ease(Math.min(1, Math.max(0, (p - a.p) / span)))
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, s: a.s + (b.s - a.s) * t }
    }

    // ── compile beats → anime.js timeline ──
    const fmt = (n) => (metric.template || '{v}').replace('{v}', Math.round(n))
    const metricObj = { v: metric.from ?? 0 }
    const tl = anime.timeline({ autoplay: false, easing: 'easeInOutSine' })

    steps.forEach((s, si) => {
      const beats = s.beats || []
      const slice = beats.length ? STEP_MS / beats.length : STEP_MS
      beats.forEach((b, bi) => {
        const at = si * STEP_MS + bi * slice
        const dur = slice * 0.9
        if (b.fx === 'wire') {
          const el = q(`[data-wire="${b.id}"]`)
          if (el) {
            // feedback wires keep their dashed look and just fade in (no draw-on)
            if (el.hasAttribute('data-feedback')) tl.add({ targets: el, opacity: [0, 1], strokeDashoffset: [26, 0], duration: dur }, at)
            else tl.add({ targets: el, strokeDashoffset: [anime.setDashoffset, 0], duration: dur }, at)
          }
        } else if (b.fx === 'pulse') {
          const el = q(`[data-node="${b.node}"]`)
          if (el) tl.add({ targets: el, scale: [1, 1.05], duration: dur * 0.5, direction: 'alternate' }, at)
        } else if (b.fx === 'highlight') {
          const el = q(`[data-sub="${b.sub}"]`)
          if (el) tl.add({ targets: el, backgroundColor: ['rgba(0,0,0,.06)', 'rgba(0,0,0,.24)'], scale: [1, 1.05], duration: dur * 0.55, direction: 'alternate' }, at)
        } else if (b.fx === 'chips') {
          const els = [...root.querySelectorAll('[data-chip]')]
          if (els.length) tl.add({ targets: els, translateY: [10, 0], opacity: [0.2, 1], duration: dur * 0.5, delay: anime.stagger(dur * 0.12) }, at)
        } else if (b.fx === 'fields') {
          const els = [...root.querySelectorAll('[data-field]')]
          if (els.length) tl.add({ targets: els, translateX: [-8, 0], opacity: [0, 1], duration: dur * 0.5, delay: anime.stagger(dur * 0.14) }, at)
        } else if (b.fx === 'label') {
          const el = q(`[data-label="${b.id}"]`)
          if (el) tl.add({ targets: el, opacity: b.show ? [0, 1] : [1, 0], translateY: b.show ? [8, 0] : [0, 0], duration: dur * 0.6 }, at)
        } else if (b.fx === 'metric') {
          tl.add({ targets: metricObj, v: [metricObj.v, b.to], duration: dur, round: 1, update: () => { if (metricEl) metricEl.textContent = fmt(metricObj.v) } }, at)
        } else if (b.fx === 'packet') {
          const el = q(`[data-packet="pk-${si}-${bi}"]`)
          if (!el) return
          const x0 = cx(b.from), x1 = cx(b.to), y0 = cy(b.from), y1 = cy(b.to)
          el.style.left = x0 + 'px'; el.style.top = y0 + 'px'
          tl.add({ targets: el, opacity: [0, 1], duration: dur * 0.18 }, at)
            .add({ targets: el, left: [x0, x1], top: [y0, y1], duration: dur * 0.7, easing: 'linear' }, at + dur * 0.18)
            .add({ targets: el, opacity: [1, 0], duration: dur * 0.18 }, at + dur * 0.82)
        }
      })
    })

    // ── scroll → camera + timeline.seek + active step ──
    let lastIdx = -1
    const onScroll = () => {
      const rect = track.getBoundingClientRect()
      const total = (track.offsetHeight - window.innerHeight) || 1
      const p = Math.min(1, Math.max(0, -rect.top / total))
      if (sceneEl && diagram) {
        const c = camAt(p)
        const ccx = diagram.clientWidth / 2, ccy = diagram.clientHeight / 2
        sceneEl.style.transform = 'translate(' + (ccx - c.x * c.s) + 'px,' + (ccy - c.y * c.s) + 'px) scale(' + c.s + ')'
      }
      tl.seek(p * tl.duration)

      const vh = window.innerHeight / 2
      let best = 0, bestD = Infinity
      blocks.forEach((bl, i) => {
        const r = bl.getBoundingClientRect()
        const d = Math.abs((r.top + r.height / 2) - vh)
        if (d < bestD) { bestD = d; best = i }
      })
      if (best !== lastIdx) {
        lastIdx = best
        blocks.forEach((bl, i) => { bl.style.opacity = i === best ? '1' : '.32' })
        ticks.forEach((t, i) => { t.style.background = i <= best ? 'var(--accent)' : 'var(--line)' })
        if (activeLabel) {
          activeLabel.style.opacity = '0'
          activeLabel.textContent = steps[best]?.activeLabel || steps[0]?.activeLabel || ''
          requestAnimationFrame(() => { activeLabel.style.opacity = '1' })
        }
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    onScroll()
    tl.seek(0)

    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      anime.remove(metricObj)
    }
  }, [trace, scene, steps, packets, metric])

  return (
    <section ref={rootRef} data-cam-track style={{ position: 'relative', maxWidth: 1280, margin: '0 auto', padding: '0 30px 40px' }}>
      <div style={{ display: 'flex', gap: 56, alignItems: 'flex-start' }}>

        {/* LEFT — prose steps */}
        <div style={{ flex: '1 1 440px', maxWidth: 520, minWidth: 300 }}>
          {steps.map((s, i) => (
            <div key={i} data-step-block style={{ minHeight: '82vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '26px 0', opacity: .32, transition: 'opacity .45s ease' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16, fontFamily: 'var(--m)', fontSize: 11, letterSpacing: '.14em' }}>
                <span style={{ color: 'var(--accent-text)' }}>{s.num}</span>
                <span style={{ width: 22, height: 1, background: 'var(--line)' }} />
                <span style={{ color: 'var(--faint)', whiteSpace: 'nowrap' }}>{s.node}</span>
              </div>
              <h2 style={{ margin: '0 0 16px', fontFamily: 'var(--h)', fontWeight: 800, fontSize: 'clamp(25px,3.2vw,40px)', lineHeight: 1.05, letterSpacing: '-.02em', textWrap: 'balance' }}>{s.title}</h2>
              <p style={{ margin: 0, fontSize: 'clamp(15px,1.6vw,17.5px)', lineHeight: 1.72, color: 'var(--ink)' }}>{s.detail}</p>
            </div>
          ))}
        </div>

        {/* RIGHT — sticky scene */}
        <div style={{ flex: '1 1 560px', minWidth: 300, position: 'sticky', top: '10vh', height: '80vh' }}>
          <div data-diagram style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', border: '2px solid var(--ink)', background: 'var(--bg2)', boxShadow: '10px 10px 0 var(--accent)' }}>
            <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', opacity: .5, backgroundImage: 'radial-gradient(var(--dot) 1px, transparent 1px)', backgroundSize: '22px 22px' }} />

            <div data-scene style={{ position: 'absolute', left: 0, top: 0, width: scene.width, height: scene.height, transformOrigin: '0 0', willChange: 'transform' }}>
              <svg viewBox={`0 0 ${scene.width} ${scene.height}`} style={{ position: 'absolute', left: 0, top: 0, width: scene.width, height: scene.height, overflow: 'visible' }}>
                <defs>
                  <marker id="ct-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                    <path d="M0 0 L10 5 L0 10 z" fill="var(--line)" />
                  </marker>
                </defs>
                {scene.wires.map(w => {
                  if (w.kind === 'feedback') {
                    const d = wirePath(scene, w)
                    return [
                      <path key={`fb-${w.id}`} d={d} fill="none" stroke="var(--line)" strokeWidth="2" strokeDasharray="7 6" markerEnd="url(#ct-arrow)" />,
                      <path key={`fba-${w.id}`} data-wire={w.id} data-feedback="" d={d} fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeDasharray="7 6" opacity="0" />,
                    ]
                  }
                  const e = wireEndpoints(scene, w)
                  return [
                    <line key={`base-${w.id}`} x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2} stroke="var(--line)" strokeWidth="2" markerEnd="url(#ct-arrow)" />,
                    <path key={`anim-${w.id}`} data-wire={w.id} d={`M${e.x1} ${e.y1} L${e.x2} ${e.y2}`} fill="none" stroke="var(--accent)" strokeWidth="3" />,
                  ]
                })}
              </svg>

              {scene.nodes.map(node => <NodeView key={node.id} node={node} />)}

              {(scene.labels || []).map(l => (
                <div key={l.id} data-label={l.id} style={{ position: 'absolute', left: l.x, top: l.y, opacity: 0, fontFamily: 'var(--h)', fontWeight: 900, fontSize: 22, letterSpacing: '.04em', color: l.color || 'var(--ink)', transform: `rotate(${l.rotate || 0}deg)` }}>{l.text}</div>
              ))}

              {scene.chips && scene.chipsBox && (
                <div style={{ position: 'absolute', left: scene.chipsBox.x, top: scene.chipsBox.y, width: scene.chipsBox.w, display: 'flex', gap: 7, flexWrap: 'wrap' }}>
                  {scene.chips.map((c, i) => <Chip key={i} chip={c} />)}
                </div>
              )}

              {packets.map(p => {
                const c = nodeCenter(nodeById(scene, p.from))
                return <div key={p.key} data-packet={p.key} style={{ position: 'absolute', left: c.x, top: c.y, width: 22, height: 22, margin: '-11px 0 0 -11px', opacity: 0, background: PACKET_COLORS[p.color] || PACKET_COLORS.req, border: '2px solid var(--bg)' }} />
              })}
            </div>

            {/* diagram chrome */}
            <div style={{ position: 'absolute', top: 16, left: 16, display: 'flex', alignItems: 'center', gap: 9, fontFamily: 'var(--m)', fontSize: 11, letterSpacing: '.12em', color: 'var(--ink)', background: 'var(--bg)', border: '1px solid var(--line)', padding: '7px 11px' }}>
              <span style={{ width: 7, height: 7, background: 'var(--accent)', display: 'inline-block' }} />
              <span data-active-label style={{ transition: 'opacity .18s var(--ease-out)' }}>{steps[0]?.activeLabel || ''}</span>
            </div>

            <div style={{ position: 'absolute', top: 16, right: 16, textAlign: 'right', fontFamily: 'var(--m)' }}>
              <div style={{ fontSize: 9, letterSpacing: '.14em', color: 'var(--faint)', marginBottom: 4 }}>{metric.label}</div>
              <div data-metric style={{ fontFamily: 'var(--h)', fontWeight: 900, fontSize: 'clamp(20px,2.8vw,32px)', lineHeight: .9, letterSpacing: '-.02em', color: 'var(--ink)' }}>{metric.display}</div>
            </div>

            <div style={{ position: 'absolute', bottom: 16, left: 16, display: 'flex', gap: 6 }}>
              {steps.map((_, i) => <span key={i} data-tick style={{ width: 18, height: 4, background: 'var(--line)', transition: 'background-color 220ms var(--ease-out)' }} />)}
            </div>
          </div>
        </div>

      </div>
    </section>
  )
}

// ── node renderers by kind ───────────────────────────────────────────────
function NodeView({ node }) {
  const base = { position: 'absolute', left: node.x, top: node.y, width: node.w, height: node.h }

  if (node.kind === 'accent-xl') {
    return (
      <div data-node={node.id} style={{ ...base, border: '3px solid var(--ink)', background: 'var(--accent)', boxShadow: '8px 8px 0 var(--ink)' }}>
        <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', opacity: .5, backgroundImage: 'radial-gradient(var(--accent-ink) 1.3px, transparent 1.3px)', backgroundSize: '11px 11px' }} />
        <div style={{ position: 'relative', padding: '14px 18px 0' }}>
          <div style={{ fontFamily: 'var(--m)', fontSize: 10, letterSpacing: '.1em', color: 'var(--accent-ink)' }}>{node.tag}</div>
          <div style={{ fontFamily: 'var(--h)', fontWeight: 900, fontSize: 26, lineHeight: 1, color: 'var(--accent-ink)', marginTop: 3 }}>{node.label}</div>
        </div>
        {(node.subs || []).map((s, i) => {
          const top = SUB.headerH + i * (SUB.h + SUB.gap)
          return (
            <div key={s.id} data-sub={s.id} style={{ position: 'absolute', left: SUB.padX, right: SUB.padX, top, height: SUB.h, border: '2px solid var(--accent-ink)', background: 'rgba(0,0,0,.06)', display: 'flex', alignItems: 'center', justifyContent: s.arrows ? 'space-between' : 'center', gap: 8, padding: '0 14px' }}>
              {s.arrows && <span style={{ fontFamily: 'var(--m)', fontSize: 18, color: 'var(--accent-ink)' }}>←</span>}
              <span style={{ fontFamily: 'var(--h)', fontWeight: 800, fontSize: 15, color: 'var(--accent-ink)', textAlign: 'center', lineHeight: 1.05 }}>
                {s.label}{s.note && <><br /><span style={{ fontFamily: 'var(--m)', fontWeight: 400, fontSize: 9, opacity: .8 }}>{s.note}</span></>}
              </span>
              {s.arrows && <span style={{ fontFamily: 'var(--m)', fontSize: 18, color: 'var(--accent-ink)' }}>→</span>}
            </div>
          )
        })}
      </div>
    )
  }

  if (node.kind === 'record') {
    return (
      <div data-node={node.id} style={{ ...base, border: '2px solid var(--ink)', background: 'var(--bg)', padding: '14px 16px' }}>
        <div style={{ fontFamily: 'var(--m)', fontSize: 10, letterSpacing: '.1em', color: 'var(--faint)' }}>{node.tag}</div>
        <div style={{ fontFamily: 'var(--h)', fontWeight: 800, fontSize: 18, lineHeight: 1.05, margin: '4px 0 10px' }}>{node.label}</div>
        {(node.fields || []).map((f, i) => {
          const [k, ...rest] = f.split(':')
          return (
            <div key={i} data-field style={{ fontFamily: 'var(--m)', fontSize: 10.5, color: 'var(--ink)', opacity: 0, marginBottom: 4 }}>
              <span style={{ color: 'var(--faint)' }}>{k}:</span>{rest.join(':')}
            </div>
          )
        })}
      </div>
    )
  }

  // input / plain / accent
  const accent = node.kind === 'accent'
  const border = node.kind === 'input' ? '2px dashed var(--muted)' : '2px solid var(--ink)'
  return (
    <div data-node={node.id} style={{ ...base, border, background: accent ? 'var(--accent)' : 'var(--bg)', color: accent ? 'var(--accent-ink)' : 'inherit', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 16px', boxShadow: accent ? '8px 8px 0 var(--ink)' : 'none' }}>
      {accent && <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', opacity: .5, backgroundImage: 'radial-gradient(var(--accent-ink) 1.3px, transparent 1.3px)', backgroundSize: '11px 11px' }} />}
      <div style={{ position: 'relative', fontFamily: 'var(--m)', fontSize: 10, letterSpacing: '.1em', color: accent ? 'inherit' : 'var(--faint)' }}>{node.tag}</div>
      <div style={{ position: 'relative', fontFamily: 'var(--h)', fontWeight: 800, fontSize: accent ? 34 : 20, lineHeight: accent ? .98 : 1.05, marginTop: 5 }}>
        {String(node.label).split('\n').map((ln, k) => <span key={k}>{k > 0 && <br />}{ln}</span>)}
      </div>
      {node.sub && <div style={{ position: 'relative', fontFamily: 'var(--m)', fontSize: 10, color: accent ? 'inherit' : 'var(--muted)', marginTop: 5 }}>{node.sub}</div>}
    </div>
  )
}

function Chip({ chip }) {
  const styles = {
    ink: { border: '2px solid var(--ink)', background: 'var(--bg)', color: 'var(--ink)' },
    accent: { border: '2px solid var(--ink)', background: 'var(--accent)', color: 'var(--accent-ink)' },
    'accent-text': { border: '2px solid var(--accent-text)', background: 'var(--bg)', color: 'var(--accent-text)' },
    dashed: { border: '2px dashed var(--muted)', background: 'var(--bg)', color: 'var(--muted)' },
  }
  return (
    <div data-chip style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, opacity: 0.2 }}>
      <span style={{ fontFamily: 'var(--m)', fontSize: 13, padding: '3px 8px', ...(styles[chip.kind] || styles.ink) }}>{chip.text}</span>
      <span style={{ fontFamily: 'var(--m)', fontSize: 8, color: 'var(--faint)' }}>{chip.tag}</span>
    </div>
  )
}
