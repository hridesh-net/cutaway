import { useEffect, useRef } from 'react'
import { Link, useParams } from 'react-router-dom'
import ModeToggle from '../components/ModeToggle.jsx'
import Blocks from '../components/Blocks.jsx'
import Seo from '../components/Seo.jsx'
import { SITE, articleLd, breadcrumbLd, articleKeywords } from '../lib/seo.js'
import { getPost, posts } from '../content/index.js'

export default function Article() {
  const { id } = useParams()
  const post = getPost(id)
  const dispatch = post.dispatch || post.num
  const barRef = useRef(null)

  // page-level scroll progress bar (each trace owns its own scroll logic)
  useEffect(() => {
    window.scrollTo(0, 0)
    const onScroll = () => {
      const de = document.documentElement
      const max = (de.scrollHeight - de.clientHeight) || 1
      const y = de.scrollTop || window.scrollY || 0
      if (barRef.current) barRef.current.style.transform = 'scaleX(' + Math.min(1, y / max) + ')'
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [id])

  // nav — explicit prev/next via post.nav, else catalogue order
  const idx = posts.findIndex(p => p.id === post.id)
  const prev = post.nav?.prevId ? getPost(post.nav.prevId) : null
  const next = post.nav?.nextId ? getPost(post.nav.nextId) : posts[(idx + 1) % posts.length]
  const navPost = prev || next
  const navLabel = prev ? 'PREV DISPATCH ←' : 'NEXT DISPATCH →'

  const filedYear = (post.publishedAt || '2026').slice(0, 4)

  return (
    <div style={{ position: 'relative', minHeight: '100vh', background: 'var(--bg)' }}>
      <Seo
        title={`${post.title} — ${post.category} | ${SITE.short} Tech Blog`}
        description={post.subtitle}
        path={`/article/${post.id}`}
        type="article"
        image={`/og/${post.id}.png`}
        imageAlt={`${post.title} — ${post.category} · ${SITE.short} tech blog`}
        keywords={articleKeywords(post)}
        author={post.author.name}
        jsonLd={[articleLd(post), breadcrumbLd(post)]}
        extraMeta={[
          { property: 'article:published_time', content: post.publishedAt },
          { property: 'article:section', content: post.category },
          ...(post.tags || []).map(t => ({ property: 'article:tag', content: t })),
        ]}
      />

      <div ref={barRef} style={{ position: 'fixed', top: 0, left: 0, height: 2, width: '100%', transform: 'scaleX(0)', transformOrigin: '0 50%', background: 'var(--accent)', zIndex: 1000 }} />

      <header style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 900, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '15px 30px', background: 'var(--bg)', borderBottom: '1px solid var(--line)' }}>
        <Link to="/sphere" style={{ display: 'flex', alignItems: 'center', gap: 10, fontFamily: 'var(--m)', fontSize: 11, letterSpacing: '.1em', color: 'var(--muted)' }}>← THE SPHERE</Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <span style={{ width: 8, height: 8, background: 'var(--accent)', display: 'inline-block', animation: 'blink 2.4s steps(1) infinite' }} />
          <span style={{ fontFamily: 'var(--h)', fontWeight: 700, fontSize: 14, letterSpacing: '.02em' }}>CUTAWAY</span>
          <span style={{ fontFamily: 'var(--m)', fontSize: 9, letterSpacing: '.14em', color: 'var(--faint)', paddingLeft: 9, borderLeft: '1px solid var(--line)' }}>DISPATCH&nbsp;{dispatch}</span>
        </div>
        <ModeToggle />
      </header>

      {/* ── HERO ── */}
      <section style={{ position: 'relative', maxWidth: 1100, margin: '0 auto', padding: '150px 30px 56px', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: 96, right: -60, width: 360, height: 360, pointerEvents: 'none', opacity: .5, background: 'repeating-conic-gradient(from 200deg at 100% 0%, var(--ink) 0deg 0.5deg, transparent 0.5deg 5.2deg)', WebkitMaskImage: 'radial-gradient(circle at 100% 0%, #000, transparent 72%)', maskImage: 'radial-gradient(circle at 100% 0%, #000, transparent 72%)' }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 26, fontFamily: 'var(--m)', fontSize: 11, letterSpacing: '.14em', color: 'var(--faint)', animation: 'floatup .6s var(--ease-out) both' }}>
          <span style={{ padding: '5px 11px', border: '1px solid var(--accent-text)', color: 'var(--accent-text)', whiteSpace: 'nowrap', textTransform: 'uppercase' }}>{post.category}</span>
          <span style={{ width: 30, height: 1, background: 'var(--line)' }} />
          <span>FILED JUN {filedYear}</span>
          <span style={{ color: 'var(--line)' }}>/</span>
          <span>{post.readingMins} MIN READ</span>
        </div>
        <h1 style={{ margin: '0 0 24px', fontFamily: 'var(--h)', fontWeight: 800, fontSize: 'clamp(38px,6.6vw,82px)', lineHeight: .96, letterSpacing: '-.03em', maxWidth: '15ch', textWrap: 'balance', animation: 'floatup .6s var(--ease-out) both', animationDelay: '70ms' }}>{post.title}</h1>
        <p style={{ margin: '0 0 34px', maxWidth: 640, fontSize: 'clamp(17px,2vw,21px)', lineHeight: 1.5, color: 'var(--muted)', animation: 'floatup .6s var(--ease-out) both', animationDelay: '140ms' }}>
          {post.subtitle}{post.trace ? ' Scroll the pipeline on the right — the camera follows whatever you’re reading.' : ''}
        </p>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, paddingTop: 22, borderTop: '1px solid var(--line)', fontFamily: 'var(--m)', fontSize: 11, letterSpacing: '.06em', color: 'var(--muted)', animation: 'floatup .6s var(--ease-out) both', animationDelay: '210ms' }}>
          <span style={{ width: 34, height: 34, border: '1px solid var(--line)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: 'var(--ink)' }}>{post.author.initials}</span>
          <div style={{ lineHeight: 1.5 }}>
            <div style={{ color: 'var(--ink)', textTransform: 'uppercase' }}>{post.author.name}</div>
            <div style={{ color: 'var(--faint)', textTransform: 'uppercase' }}>{post.author.role}</div>
          </div>
        </div>
      </section>

      {/* ── BODY (prose + trace, in authored order) ── */}
      <Blocks blocks={post.blocks} trace={post.trace} />

      {/* ── FOOTER / NAV ── */}
      <footer style={{ borderTop: '1px solid var(--line)', marginTop: 90, padding: '60px 30px 50px' }}>
        <div style={{ maxWidth: 760, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 24, flexWrap: 'wrap' }}>
          <Link to={`/article/${navPost.id}`} style={{ display: 'block' }}>
            <div style={{ fontFamily: 'var(--m)', fontSize: 10, letterSpacing: '.14em', color: 'var(--faint)', marginBottom: 10 }}>{navLabel}</div>
            <div style={{ fontFamily: 'var(--h)', fontWeight: 800, fontSize: 'clamp(20px,2.6vw,28px)', lineHeight: 1.1, letterSpacing: '-.015em', maxWidth: '18ch' }}>{navPost.title}</div>
          </Link>
          <Link to="/sphere" className="press" style={{ fontFamily: 'var(--m)', fontSize: 11, fontWeight: 700, letterSpacing: '.1em', whiteSpace: 'nowrap', padding: '14px 22px', background: 'var(--accent)', color: 'var(--accent-ink)' }}>BACK TO THE SPHERE</Link>
        </div>
        <div style={{ maxWidth: 760, margin: '48px auto 0', paddingTop: 22, borderTop: '1px solid var(--line)', fontFamily: 'var(--m)', fontSize: 10, letterSpacing: '.08em', color: 'var(--faint)' }}>© 2026 WELFINEX — CUTAWAY DISPATCH {dispatch}</div>
      </footer>

    </div>
  )
}
