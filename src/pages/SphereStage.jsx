import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import anime from 'animejs'
import ModeToggle from '../components/ModeToggle.jsx'
import { useTheme } from '../theme/ThemeProvider.jsx'
import { prefersReducedMotion } from '../lib/motion.js'
import Seo from '../components/Seo.jsx'
import { KEYWORDS } from '../lib/seo.js'
import { posts, cats } from '../content/index.js'
import { categoryForSlug } from '../content/schema.js'

const R = 470

// Lay the filtered posts out into 4 latitude bands, spread evenly by longitude.
function layout(list) {
  const bands = [-32, -10, 13, 34]
  const buckets = [[], [], [], []]
  list.forEach((p, i) => buckets[i % 4].push(p))
  const cards = []
  buckets.forEach((arr, b) => {
    const n = arr.length, off = b * 27 + (b % 2 ? 18 : 0)
    arr.forEach((p, k) => {
      cards.push({ ...p, lon: +(off + (n ? k * (360 / n) : 0)).toFixed(2), lat: bands[b] })
    })
  })
  return cards
}

export default function SphereStage() {
  const navigate = useNavigate()
  const { font, setFontKey, fonts } = useTheme()
  const initialCat = (() => {
    try { return categoryForSlug(new URLSearchParams(window.location.search).get('topic')) || 'All' } catch { return 'All' }
  })()
  const [activeCat, setActiveCat] = useState(initialCat)
  const [focusedId, setFocusedId] = useState(null)

  const list = useMemo(() => (activeCat === 'All' ? posts : posts.filter(p => p.cat === activeCat)), [activeCat])
  const cards = useMemo(() => layout(list), [list])
  const focused = focusedId ? posts.find(p => p.id === focusedId) : null

  const sceneRef = useRef(null)
  const worldRef = useRef(null)
  const hudLonRef = useRef(null)
  const hudLatRef = useRef(null)
  const cacheRef = useRef([])
  const stateRef = useRef({ focusedId: null })
  stateRef.current.focusedId = focusedId

  // mutable animation state (never triggers re-render)
  const m = useRef({
    rotX: -4, rotY: 0, velX: 0, velY: 0, zoom: 0,
    dragging: false, moved: 0, downCard: null, autoRotate: !prefersReducedMotion(),
    lastX: 0, lastY: 0, t0: 0, idle: null, fa: null, raf: 0,
  }).current

  const buildCache = () => {
    const root = sceneRef.current
    if (!root) return
    const els = [...root.querySelectorAll('[data-card]')]
    cacheRef.current = els.map((el, i) => {
      const lon = (+el.dataset.lon) * Math.PI / 180, lat = (+el.dataset.lat) * Math.PI / 180
      return {
        el, id: el.dataset.id, delay: i * 42, lonDeg: +el.dataset.lon, latDeg: +el.dataset.lat,
        sLa: Math.sin(lat), cLa: Math.cos(lat), sLo: Math.sin(lon), cLo: Math.cos(lon),
      }
    })
  }

  const scheduleResume = () => {
    clearTimeout(m.idle)
    m.idle = setTimeout(() => {
      if (!m.dragging && !stateRef.current.focusedId) m.autoRotate = !prefersReducedMotion()
    }, 2600)
  }

  const focusCard = (id) => {
    const c = cacheRef.current.find(x => x.id === id)
    if (!c) return
    let ty = -c.lonDeg
    const k = Math.round((m.rotY - ty) / 360)
    ty += k * 360
    const tx = Math.max(-40, Math.min(40, -c.latDeg))
    m.autoRotate = false
    setFocusedId(id)
    if (m.fa) m.fa.pause()
    const pr = { ry: m.rotY, rx: m.rotX, z: m.zoom }
    m.fa = anime({
      targets: pr, ry: ty, rx: tx, z: 150, duration: 920, easing: 'easeInOutCubic',
      update: () => { m.rotY = pr.ry; m.rotX = pr.rx; m.zoom = pr.z },
    })
    // entrance handled by the CSS `barin` keyframe on [data-focusbar] — one animation, no conflict
  }

  const closeFocus = () => {
    setFocusedId(null)
    const pr = { z: m.zoom }
    anime({ targets: pr, z: 0, duration: 560, easing: 'easeOutCubic', update: () => { m.zoom = pr.z } })
    scheduleResume()
  }

  // ——— mount: pointer/wheel handlers + rAF loop ———
  useEffect(() => {
    const root = sceneRef.current
    if (!root) return
    m.t0 = performance.now()

    const onMove = (e) => {
      if (!m.dragging) return
      const dx = e.clientX - m.lastX, dy = e.clientY - m.lastY
      m.rotY += dx * 0.22
      m.rotX = Math.max(-55, Math.min(55, m.rotX - dy * 0.22))
      m.velY = dx * 0.12; m.velX = -dy * 0.12
      m.lastX = e.clientX; m.lastY = e.clientY
      m.moved += Math.abs(dx) + Math.abs(dy)
    }
    const onUp = () => {
      if (!m.dragging) return
      m.dragging = false; root.style.cursor = 'grab'
      if (m.moved < 6 && m.downCard) focusCard(m.downCard.dataset.id)
      else if (!stateRef.current.focusedId) scheduleResume()
      m.downCard = null
    }
    const onWheel = (e) => {
      e.preventDefault()
      m.autoRotate = false
      m.velY += (e.deltaY + e.deltaX) * 0.028
      m.velY = Math.max(-9, Math.min(9, m.velY))
      if (!stateRef.current.focusedId) scheduleResume()
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    root.addEventListener('wheel', onWheel, { passive: false })

    const loop = (now) => {
      const world = worldRef.current
      if (world) {
        if (!m.dragging) { m.velX *= 0.95; m.velY *= 0.95; m.rotX += m.velX; m.rotY += m.velY }
        if (m.autoRotate && !m.dragging && !stateRef.current.focusedId) m.rotY += 0.5 * 0.09
        m.rotX = Math.max(-55, Math.min(55, m.rotX))
        world.style.transform = `translateZ(${m.zoom}px) rotateX(${m.rotX}deg) rotateY(${m.rotY}deg)`
        if (hudLonRef.current) { const l = ((m.rotY % 360) + 360) % 360; hudLonRef.current.textContent = l.toFixed(1).padStart(5, '0') }
        if (hudLatRef.current) hudLatRef.current.textContent = (m.rotX >= 0 ? '+' : '') + m.rotX.toFixed(1)
        const rx = m.rotX * Math.PI / 180, ry = m.rotY * Math.PI / 180
        const cosrx = Math.cos(rx), sinrx = Math.sin(rx), cosry = Math.cos(ry), sinry = Math.sin(ry)
        const cache = cacheRef.current
        for (let i = 0; i < cache.length; i++) {
          const c = cache[i]
          const px = -R * c.cLa * c.sLo, py = R * c.sLa, pz = -R * c.cLa * c.cLo
          const x1 = px * cosry + pz * sinry
          const z1 = -px * sinry + pz * cosry
          const z2 = py * sinrx + z1 * cosrx
          const t01 = -z2 / R
          const rev = Math.max(0, Math.min(1, (now - m.t0 - c.delay) / 650))
          const re = 1 - Math.pow(1 - rev, 3)
          let dim = 1
          if (stateRef.current.focusedId) dim = c.id === stateRef.current.focusedId ? 1 : 0.08
          const op = t01 <= 0 ? 0 : Math.max(0, Math.min(1, (t01 - 0.04) / 0.6))
          const scale = (0.72 + 0.28 * re)
          c.el.style.transform = `rotateY(${c.lonDeg}deg) rotateX(${c.latDeg}deg) translateZ(-${R}px) scale(${scale}) translate(-50%,-50%)`
          c.el.style.opacity = (op * re * dim).toFixed(3)
          c.el.style.pointerEvents = (t01 > 0.18 && op > 0.25 && !stateRef.current.focusedId) ? 'auto' : 'none'
          c.el.style.zIndex = String(Math.round(t01 * 100) + 200)
        }
      }
      m.raf = requestAnimationFrame(loop)
    }
    m.raf = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(m.raf)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      root.removeEventListener('wheel', onWheel)
      clearTimeout(m.idle)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // rebuild card cache + ring-ping whenever the filtered set changes
  useEffect(() => {
    buildCache()
    m.t0 = performance.now()
    m.zoom = 0
    const root = sceneRef.current
    if (!root) return
    ;['[data-ping]', '[data-ping2]'].forEach((sel, i) => {
      const ping = root.querySelector(sel); if (!ping) return
      anime.remove(ping)
      ping.style.opacity = '0'; ping.style.transform = 'scale(0)'
      anime({ targets: ping, scale: [0.2, i ? 7 : 5], opacity: [i ? 0.5 : 0.8, 0], duration: i ? 1100 : 850, delay: i ? 90 : 0, easing: 'easeOutQuad' })
    })
    const pills = root.querySelectorAll('[data-pill]')
    if (pills.length) anime({ targets: pills, translateY: [6, 0], duration: 460, delay: anime.stagger(28), easing: 'easeOutQuad' })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cards])

  const onScenePointerDown = (e) => {
    if (e.target.closest('[data-ui]')) return
    m.dragging = true; m.autoRotate = false
    m.lastX = e.clientX; m.lastY = e.clientY
    m.moved = 0; m.velX = 0; m.velY = 0
    m.downCard = e.target.closest('[data-card]')
    sceneRef.current.style.cursor = 'grabbing'
  }

  const themeBtns = [
    { k: 'mono', f: fonts.mono },
    { k: 'geo', f: fonts.geo },
    { k: 'editorial', f: fonts.editorial },
  ]

  return (
    <div ref={sceneRef} data-scene onPointerDown={onScenePointerDown} style={{ position: 'fixed', inset: 0, overflow: 'hidden', perspective: '1150px', perspectiveOrigin: '50% 48%', cursor: 'grab', userSelect: 'none', WebkitUserSelect: 'none', touchAction: 'none', background: 'var(--bg)' }}>
      <Seo
        title="Browse Tech Blogs & Engineering Solutions — All Topics | Cutaway"
        description="Browse every tech blog and engineering solution in orbit — AI/ML solutions, system design architecture, security, and software engineering. Drag, filter by topic, open any dispatch."
        path="/sphere"
        keywords={KEYWORDS.global}
      />
      <h1 className="sr-only">Tech Blogs &amp; Engineering Solutions — AI/ML, System Design Architecture, Security &amp; Software Engineering</h1>

      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', backgroundImage: 'radial-gradient(var(--dot) 1px, transparent 1px)', backgroundSize: '34px 34px', WebkitMaskImage: 'radial-gradient(125% 105% at 50% 50%, #000 38%, transparent 86%)', maskImage: 'radial-gradient(125% 105% at 50% 50%, #000 38%, transparent 86%)' }} />
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: 'radial-gradient(58% 48% at 50% 55%, var(--spot), transparent 70%)' }} />
      <div style={{ position: 'absolute', left: '50%', top: '55%', width: 520, height: 520, transform: 'translate(-50%,-50%)', pointerEvents: 'none', background: 'radial-gradient(circle at 50% 50%, var(--aglow), transparent 62%)' }} />
      <div data-ping style={{ position: 'absolute', left: '50%', top: '55%', width: 140, height: 140, margin: '-70px 0 0 -70px', borderRadius: '50%', border: '2px solid var(--accent)', opacity: 0, transform: 'scale(0)', pointerEvents: 'none', zIndex: 300 }} />
      <div data-ping2 style={{ position: 'absolute', left: '50%', top: '55%', width: 140, height: 140, margin: '-70px 0 0 -70px', borderRadius: '50%', border: '1px solid var(--accent)', opacity: 0, transform: 'scale(0)', pointerEvents: 'none', zIndex: 300 }} />

      <div ref={worldRef} data-world style={{ position: 'absolute', left: '50%', top: '48%', width: 0, height: 0, transformStyle: 'preserve-3d', transform: 'translateZ(0) rotateX(-4deg) rotateY(0deg)' }}>
        {cards.map((card) => (
          <div key={card.id} data-card data-id={card.id} data-lon={card.lon} data-lat={card.lat} style={{ position: 'absolute', left: 0, top: 0, width: 244, opacity: 0, transformStyle: 'preserve-3d', willChange: 'transform,opacity', backfaceVisibility: 'hidden' }}>
            <div className="hov sphere-card" style={{ position: 'relative', padding: '17px 18px 15px', borderRadius: 4, cursor: 'pointer', background: 'var(--card-bg)', border: '1px solid var(--card-bd)', boxShadow: 'var(--card-sh)' }}>
              <span style={{ position: 'absolute', top: 6, right: 9, fontSize: 12, lineHeight: 1, color: 'var(--tick)' }}>+</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 12 }}>
                <span style={{ fontSize: 11, color: 'var(--accent-text)', letterSpacing: '.04em' }}>{card.num}</span>
                <span style={{ width: 14, height: 1, background: 'var(--hairline)' }} />
                <span style={{ fontSize: 9.5, letterSpacing: '.17em', textTransform: 'uppercase', color: 'var(--muted)', whiteSpace: 'nowrap' }}>{card.cat}</span>
              </div>
              <h3 style={{ margin: '0 0 9px', fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 18, lineHeight: 1.2, letterSpacing: '-.01em', color: 'var(--ink)', textWrap: 'balance' }}>{card.title}</h3>
              <p style={{ margin: '0 0 14px', fontSize: 11, lineHeight: 1.55, color: 'var(--muted)' }}>{card.excerpt}</p>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 10, borderTop: '1px solid var(--line)', fontSize: 10, letterSpacing: '.05em', color: 'var(--faint)' }}>
                <span>{card.meta}</span>
                <span style={{ color: 'var(--accent-text)' }}>READ →</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div style={{ position: 'absolute', inset: 18, border: '1px solid var(--frame)', pointerEvents: 'none', zIndex: 400 }} />
      {[['left', 'top'], ['right', 'top'], ['left', 'bottom'], ['right', 'bottom']].map(([x, y], i) => (
        <span key={i} style={{ position: 'absolute', [x]: 12, [y]: 12, fontSize: 13, color: 'var(--corner)', pointerEvents: 'none', zIndex: 400 }}>+</span>
      ))}

      <div data-ui style={{ position: 'absolute', top: 32, left: 36, display: 'flex', alignItems: 'center', gap: 12, zIndex: 500, animation: 'floatup .9s cubic-bezier(.16,1,.3,1) both' }}>
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 12, color: 'inherit' }}>
          <span style={{ width: 9, height: 9, background: 'var(--accent)', display: 'inline-block', animation: 'blink 2.4s steps(1) infinite' }} />
          <span style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 15, letterSpacing: '.04em', color: 'var(--ink)' }}>CUTAWAY</span>
        </Link>
        <span style={{ fontSize: 9.5, letterSpacing: '.16em', color: 'var(--faint)', paddingLeft: 10, borderLeft: '1px solid var(--line)' }}>FIELD JOURNAL / V4</span>
      </div>

      <div data-ui style={{ position: 'absolute', top: 32, right: 36, display: 'flex', alignItems: 'center', gap: 20, zIndex: 500, animation: 'floatup .9s .08s cubic-bezier(.16,1,.3,1) both' }}>
        <span style={{ fontSize: 11, letterSpacing: '.1em', color: 'var(--muted)', cursor: 'pointer' }}>WRITING</span>
        <span style={{ fontSize: 11, letterSpacing: '.1em', color: 'var(--muted)', cursor: 'pointer' }}>STUDIO</span>
        <span style={{ fontSize: 11, letterSpacing: '.1em', color: 'var(--muted)', cursor: 'pointer' }}>ABOUT</span>
        <ModeToggle />
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, padding: 4, border: '1px solid var(--line)' }}>
          {themeBtns.map(t => (
            <button key={t.k} onClick={() => setFontKey(t.k)} className="press" style={{ width: 32, height: 28, border: 'none', cursor: 'pointer', fontSize: 14, lineHeight: 1, fontFamily: t.f, background: font === t.k ? 'var(--accent)' : 'transparent', color: font === t.k ? 'var(--accent-ink)' : 'var(--muted)' }}>Aa</button>
          ))}
        </div>
      </div>

      <div style={{ position: 'absolute', top: 30, left: '50%', transform: 'translateX(-50%)', textAlign: 'center', zIndex: 480, pointerEvents: 'none', animation: 'riseC .9s .16s cubic-bezier(.16,1,.3,1) both' }}>
        <div style={{ fontSize: 10, letterSpacing: '.34em', color: 'var(--faint)' }}>[ ENGINEERING, IN ORBIT ]</div>
      </div>

      <div data-ui style={{ position: 'absolute', bottom: 34, left: 36, zIndex: 500, fontSize: 11, letterSpacing: '.06em', color: 'var(--faint)', animation: 'floatup .9s .2s cubic-bezier(.16,1,.3,1) both' }}>
        <span style={{ color: 'var(--faint)' }}>LON</span> <span ref={hudLonRef} style={{ color: 'var(--accent-text)' }}>000.0</span><span style={{ color: 'var(--faint)' }}>°</span>
        <span style={{ color: 'var(--faint)', paddingLeft: 12 }}>LAT</span> <span ref={hudLatRef} style={{ color: 'var(--lat-ink)' }}>+00.0</span><span style={{ color: 'var(--faint)' }}>°</span>
      </div>

      <div data-ui style={{ position: 'absolute', bottom: 32, left: '50%', transform: 'translateX(-50%)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 15, zIndex: 500, animation: 'riseC .9s .24s cubic-bezier(.16,1,.3,1) both' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 6, maxWidth: 780 }}>
          {cats.map(name => {
            const on = name === activeCat
            return (
              <button key={name} data-pill className="press" onClick={() => { setActiveCat(name); setFocusedId(null) }} style={{ fontSize: 10.5, letterSpacing: '.08em', textTransform: 'uppercase', whiteSpace: 'nowrap', padding: '7px 13px', cursor: 'pointer', border: `1px solid ${on ? 'var(--accent)' : 'var(--line)'}`, background: on ? 'var(--accent)' : 'transparent', color: on ? 'var(--accent-ink)' : 'var(--muted)' }}>{name}</button>
            )
          })}
        </div>
      </div>

      <div data-ui style={{ position: 'absolute', bottom: 34, right: 36, textAlign: 'right', zIndex: 500, fontSize: 10, letterSpacing: '.08em', color: 'var(--faint)', animation: 'floatup .9s .2s cubic-bezier(.16,1,.3,1) both' }}>
        <div style={{ color: 'var(--muted)' }}>N={String(list.length).padStart(2, '0')} ESSAYS</div>
        <div style={{ marginTop: 5, animation: 'hintpulse 4s ease-in-out infinite' }}>DRAG · SCROLL · CLICK</div>
      </div>

      {focused && (
        <div data-ui data-focusbar style={{ position: 'absolute', bottom: 120, left: '50%', transform: 'translate(-50%,0)', width: 'min(620px,86vw)', zIndex: 600, animation: 'barin .5s cubic-bezier(.16,1,.3,1) both' }}>
          <div style={{ position: 'relative', padding: '24px 26px', borderRadius: 6, background: 'var(--panel-bg)', border: '1px solid var(--panel-bd)', boxShadow: 'var(--panel-sh)', backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)' }}>
            <span style={{ position: 'absolute', top: 9, right: 12, fontSize: 13, color: 'var(--tick)' }}>+</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 11, marginBottom: 14, fontSize: 10.5, letterSpacing: '.1em' }}>
              <span style={{ color: 'var(--accent-text)' }}>{focused.num}</span>
              <span style={{ width: 16, height: 1, background: 'var(--hairline)' }} />
              <span style={{ textTransform: 'uppercase', color: 'var(--muted)' }}>{focused.cat}</span>
              <span style={{ color: 'var(--faint)' }}>{focused.meta}</span>
            </div>
            <h2 style={{ margin: '0 0 11px', fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 'clamp(21px,2.7vw,28px)', lineHeight: 1.16, letterSpacing: '-.015em', color: 'var(--ink)', textWrap: 'balance' }}>{focused.title}</h2>
            <p style={{ margin: '0 0 22px', fontSize: 13, lineHeight: 1.65, color: 'var(--muted)' }}>{focused.body}</p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <button onClick={() => navigate('/article/' + focused.id)} className="press" style={{ fontSize: 11, letterSpacing: '.08em', textTransform: 'uppercase', whiteSpace: 'nowrap', padding: '11px 20px', border: 'none', cursor: 'pointer', color: 'var(--accent-ink)', fontWeight: 700, background: 'var(--accent)' }}>Read article →</button>
              <button onClick={closeFocus} className="press" style={{ fontSize: 11, letterSpacing: '.08em', textTransform: 'uppercase', padding: '11px 18px', cursor: 'pointer', color: 'var(--muted)', background: 'transparent', border: '1px solid var(--line)' }}>Close</button>
            </div>
          </div>
        </div>
      )}

      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', boxShadow: 'var(--vignette)', zIndex: 5 }} />
    </div>
  )
}
