import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { motion, useScroll, useTransform, useReducedMotion, MotionConfig } from 'motion/react'
import ModeToggle from '../components/ModeToggle.jsx'
import HeroDiagram from '../components/HeroDiagram.jsx'
import Seo from '../components/Seo.jsx'
import { SITE, KEYWORDS, TOPICS, websiteLd, blogLd, orgLd } from '../lib/seo.js'
import { posts } from '../content/index.js'

const MotionLink = motion.create(Link)

// derived from the real published articles — no fabricated content
const articles = posts.map(p => ({
  id: p.id, num: p.dispatch || p.num, title: p.title, subtitle: p.subtitle,
  category: p.category, read: `${p.readingMins} MIN`,
}))
const liveTopics = TOPICS.filter(t => posts.some(p => p.category === t.cat))

// motion variants
const EASE = [0.16, 1, 0.3, 1]
const fadeUp = { hidden: { opacity: 0, y: 22 }, show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } } }
const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.09, delayChildren: 0.06 } } }
const inView = { initial: 'hidden', whileInView: 'show', viewport: { once: true, margin: '-80px 0px' } }

export default function Landing() {
  const { scrollYProgress } = useScroll()

  // scroll-linked hero parallax: drift up + fade as the hero scrolls out of view
  const heroRef = useRef(null)
  const reduce = useReducedMotion()
  const { scrollYProgress: heroProg } = useScroll({ target: heroRef, offset: ['start start', 'end start'] })
  const heroY = useTransform(heroProg, [0, 1], reduce ? [0, 0] : [0, -64])
  const heroFade = useTransform(heroProg, [0, 0.8], reduce ? [1, 1] : [1, 0])
  const diagY = useTransform(heroProg, [0, 1], reduce ? [0, 0] : [0, -46])

  return (
    <MotionConfig reducedMotion="user">
      <div style={{ position: 'relative', minHeight: '100vh', background: 'var(--bg)' }}>
        <Seo
          title="Cutaway — Tech Blog: AI, Engineering & System Design Solutions"
          description={SITE.description}
          path="/"
          keywords={KEYWORDS.global}
          jsonLd={[websiteLd(), blogLd(posts), orgLd()]}
        />

        <motion.div style={{ position: 'fixed', top: 0, left: 0, height: 2, width: '100%', background: 'var(--accent)', transformOrigin: '0 50%', scaleX: scrollYProgress, zIndex: 1000 }} />

        <header style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 900, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 34px', background: 'var(--nav)', backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)', borderBottom: '1px solid var(--hair)' }}>
          <a href="#top" style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
            <span style={{ width: 9, height: 9, background: 'var(--accent)', display: 'inline-block', animation: 'blink 2.4s steps(1) infinite' }} />
            <span style={{ fontFamily: 'var(--h)', fontWeight: 600, fontSize: 16, letterSpacing: '.02em' }}>CUTAWAY</span>
            <span style={{ fontFamily: 'var(--m)', fontSize: 9, letterSpacing: '.16em', color: 'var(--faint)', paddingLeft: 11, borderLeft: '1px solid var(--line)' }}>BY&nbsp;WELFINEX</span>
          </a>
          <nav style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
            <a href="#writing" style={{ fontFamily: 'var(--m)', fontSize: 11, letterSpacing: '.1em', color: 'var(--muted)' }}>WRITING</a>
            <a href="#topics" style={{ fontFamily: 'var(--m)', fontSize: 11, letterSpacing: '.1em', color: 'var(--muted)' }}>TOPICS</a>
            <ModeToggle />
            <MotionLink to="/sphere" whileTap={{ scale: 0.96 }} style={{ fontFamily: 'var(--m)', fontSize: 10.5, fontWeight: 700, letterSpacing: '.1em', whiteSpace: 'nowrap', padding: '9px 16px', background: 'var(--accent)', color: 'var(--accent-ink)' }}>ENTER THE SPHERE →</MotionLink>
          </nav>
        </header>

        {/* ── HERO ── */}
        <section ref={heroRef} id="top" style={{ position: 'relative', minHeight: '94vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '124px 34px 60px', overflow: 'hidden' }}>
          <motion.div variants={stagger} initial="hidden" animate="show" style={{ width: '100%', maxWidth: 1200, margin: '0 auto', y: heroY, opacity: heroFade }}>

            <motion.div variants={fadeUp} style={{ display: 'flex', alignItems: 'center', gap: 16, fontFamily: 'var(--m)', fontSize: 11, letterSpacing: '.16em', color: 'var(--faint)' }}>
              <span style={{ whiteSpace: 'nowrap' }}>// WELFINEX · ENGINEERING FIELD NOTES</span>
              <span style={{ flex: 1, height: 1, background: 'var(--line)' }} />
              <span style={{ whiteSpace: 'nowrap', color: 'var(--muted)' }}>{articles.length} DISPATCHES</span>
            </motion.div>

            <div style={{ display: 'flex', gap: 'clamp(28px,5vw,64px)', alignItems: 'center', flexWrap: 'wrap', marginTop: 44 }}>
              <div style={{ flex: '1 1 460px', minWidth: 300 }}>
                <motion.h1 variants={fadeUp} style={{ margin: '0 0 26px', fontFamily: 'var(--h)', fontWeight: 800, fontSize: 'clamp(40px,6.4vw,92px)', lineHeight: .94, letterSpacing: '-.03em' }}>
                  Engineering,<br /><span style={{ color: 'var(--accent-text)' }}>shown stage by stage.</span>
                </motion.h1>

                <motion.p variants={fadeUp} style={{ margin: '0 0 34px', maxWidth: 540, fontSize: 'clamp(16px,1.8vw,19px)', lineHeight: 1.6, color: 'var(--muted)' }}>
                  Cutaway is the Welfinex field journal — and every post is an <strong style={{ color: 'var(--ink)', fontWeight: 600 }}>interactive walkthrough</strong>. Scroll the diagram and see the system from the inside, stage by stage — from edge caching to the ML model behind <a href="https://skillbrew.ai" target="_blank" rel="noopener" style={{ color: 'var(--accent-text)', borderBottom: '1px solid var(--accent-text)' }}>skillbrew.ai</a>.
                </motion.p>

                <motion.div variants={fadeUp} style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                  <MotionLink to="/sphere" whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} transition={{ type: 'spring', stiffness: 400, damping: 22 }} style={{ display: 'flex', alignItems: 'center', gap: 12, fontFamily: 'var(--m)', fontSize: 12.5, fontWeight: 700, letterSpacing: '.12em', color: 'var(--accent-ink)', padding: '18px 32px', backgroundColor: 'var(--accent)', backgroundImage: 'repeating-linear-gradient(45deg, rgba(0,0,0,.17) 0 1px, transparent 1px 7px)' }}>ENTER THE SPHERE →</MotionLink>
                  <a href="#writing" className="press" style={{ display: 'flex', alignItems: 'center', fontFamily: 'var(--m)', fontSize: 12.5, fontWeight: 500, letterSpacing: '.1em', color: 'var(--ink)', padding: '18px 28px', border: '1px solid var(--line)' }}>READ THE WRITING ↓</a>
                </motion.div>
              </div>

              <motion.div variants={fadeUp} style={{ flex: '1 1 330px', minWidth: 280, display: 'flex', justifyContent: 'center' }}>
                <motion.div style={{ y: diagY, width: '100%', display: 'flex', justifyContent: 'center' }}>
                  <HeroDiagram />
                </motion.div>
              </motion.div>
            </div>
          </motion.div>
        </section>

        {/* ── WRITING (real articles) ── */}
        <section id="writing" style={{ borderTop: '1px solid var(--hair)', background: 'var(--bg2)' }}>
          <motion.div variants={stagger} {...inView} style={{ maxWidth: 1040, margin: '0 auto', padding: '110px 34px' }}>
            <motion.div variants={fadeUp} style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 20, marginBottom: 40, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 16, flexWrap: 'wrap' }}>
                <span style={{ fontFamily: 'var(--m)', fontSize: 11, letterSpacing: '.18em', color: 'var(--accent-text)' }}>WRITING</span>
                <h2 style={{ margin: 0, fontFamily: 'var(--h)', fontWeight: 700, fontSize: 'clamp(28px,4vw,52px)', lineHeight: 1.02, letterSpacing: '-.02em' }}>The dispatches</h2>
              </div>
              <Link to="/sphere" style={{ fontFamily: 'var(--m)', fontSize: 11.5, letterSpacing: '.06em', color: 'var(--accent-text)', whiteSpace: 'nowrap' }}>Browse in the sphere →</Link>
            </motion.div>

            {articles.map((p) => (
              <motion.div key={p.id} variants={fadeUp} whileHover={{ x: 6 }} whileTap={{ scale: 0.995 }} transition={{ type: 'spring', stiffness: 420, damping: 30 }} style={{ borderTop: '1px solid var(--line)' }}>
                <Link to={`/article/${p.id}`} style={{ display: 'flex', alignItems: 'center', gap: 24, padding: '26px 8px', cursor: 'pointer' }}>
                  <span style={{ fontFamily: 'var(--m)', fontSize: 12, color: 'var(--accent-text)', flex: 'none', width: 40 }}>{p.num}</span>
                  <div style={{ flex: '1 1 auto', minWidth: 200 }}>
                    <div style={{ fontFamily: 'var(--h)', fontWeight: 600, fontSize: 'clamp(18px,2.2vw,26px)', letterSpacing: '-.01em', lineHeight: 1.12 }}>{p.title}</div>
                    <div style={{ marginTop: 8, fontSize: 14, lineHeight: 1.5, color: 'var(--muted)', maxWidth: 560 }}>{p.subtitle}</div>
                  </div>
                  <span style={{ fontFamily: 'var(--m)', fontSize: 10, letterSpacing: '.12em', textTransform: 'uppercase', color: 'var(--muted)', flex: 'none', whiteSpace: 'nowrap' }}>{p.category}</span>
                  <span style={{ fontFamily: 'var(--m)', fontSize: 10, letterSpacing: '.08em', color: 'var(--faint)', flex: 'none', width: 56, textAlign: 'right', whiteSpace: 'nowrap' }}>{p.read}</span>
                </Link>
              </motion.div>
            ))}
            <div style={{ borderTop: '1px solid var(--line)' }} />
          </motion.div>
        </section>

        {/* ── TOPICS ── */}
        {liveTopics.length > 0 && (
          <section id="topics" style={{ borderTop: '1px solid var(--hair)' }}>
            <motion.div variants={stagger} {...inView} style={{ maxWidth: 1040, margin: '0 auto', padding: '110px 34px' }}>
              <motion.div variants={fadeUp} style={{ display: 'flex', alignItems: 'baseline', gap: 16, marginBottom: 42, flexWrap: 'wrap' }}>
                <span style={{ fontFamily: 'var(--m)', fontSize: 11, letterSpacing: '.18em', color: 'var(--accent-text)' }}>BROWSE BY TOPIC</span>
                <h2 style={{ margin: 0, fontFamily: 'var(--h)', fontWeight: 700, fontSize: 'clamp(28px,4vw,52px)', lineHeight: 1.02, letterSpacing: '-.02em' }}>Explore by topic</h2>
              </motion.div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: 18 }}>
                {liveTopics.map(t => (
                  <MotionLink key={t.slug} to={`/sphere?topic=${t.slug}`} variants={fadeUp} whileHover={{ y: -5 }} whileTap={{ scale: 0.985 }} transition={{ type: 'spring', stiffness: 380, damping: 24 }} className="svc-card" style={{ position: 'relative', padding: '28px 24px 26px', border: '1px solid var(--card-bd)', background: 'var(--card)', minHeight: 200, display: 'flex', flexDirection: 'column' }}>
                    <h3 style={{ margin: '0 0 12px', fontFamily: 'var(--h)', fontWeight: 600, fontSize: 21, lineHeight: 1.12, letterSpacing: '-.01em' }}>{t.label}</h3>
                    <p style={{ margin: '0 0 18px', fontSize: 13.5, lineHeight: 1.55, color: 'var(--muted)' }}>{t.blurb}</p>
                    <span style={{ marginTop: 'auto', fontFamily: 'var(--m)', fontSize: 11, letterSpacing: '.06em', color: 'var(--accent-text)' }}>{t.cta} →</span>
                  </MotionLink>
                ))}
              </div>
            </motion.div>
          </section>
        )}

        {/* ── FOOTER ── */}
        <footer style={{ borderTop: '1px solid var(--hair)', padding: '70px 34px 44px' }}>
          <div style={{ maxWidth: 1040, margin: '0 auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 40, flexWrap: 'wrap', paddingBottom: 48 }}>
              <div style={{ flex: '1 1 320px', minWidth: 280 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 11, marginBottom: 16 }}>
                  <span style={{ width: 9, height: 9, background: 'var(--accent)', display: 'inline-block' }} />
                  <span style={{ fontFamily: 'var(--h)', fontWeight: 600, fontSize: 20, letterSpacing: '.02em' }}>CUTAWAY</span>
                </div>
                <p style={{ margin: 0, maxWidth: 320, fontSize: 14, lineHeight: 1.55, color: 'var(--muted)' }}>The engineering field journal of the Welfinex team. Written when we have something real to share.</p>
              </div>
              <div style={{ display: 'flex', gap: 56, flexWrap: 'wrap' }}>
                <div>
                  <div style={{ fontFamily: 'var(--m)', fontSize: 10, letterSpacing: '.16em', color: 'var(--faint)', marginBottom: 16 }}>READ</div>
                  <Link to="/sphere" className="hov foot-link" style={{ display: 'block', fontSize: 14, color: 'var(--muted)', marginBottom: 11 }}>The Sphere</Link>
                  <a href="#writing" className="hov foot-link" style={{ display: 'block', fontSize: 14, color: 'var(--muted)', marginBottom: 11 }}>All dispatches</a>
                </div>
                <div>
                  <div style={{ fontFamily: 'var(--m)', fontSize: 10, letterSpacing: '.16em', color: 'var(--faint)', marginBottom: 16 }}>ELSEWHERE</div>
                  <a href="https://welfinex.com" target="_blank" rel="noopener" className="hov foot-link" style={{ display: 'block', fontSize: 14, color: 'var(--muted)', marginBottom: 11 }}>welfinex.com</a>
                  <a href="https://skillbrew.ai" target="_blank" rel="noopener" className="hov foot-link" style={{ display: 'block', fontSize: 14, color: 'var(--muted)', marginBottom: 11 }}>skillbrew.ai</a>
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, paddingTop: 24, borderTop: '1px solid var(--line)', flexWrap: 'wrap', fontFamily: 'var(--m)', fontSize: 10.5, letterSpacing: '.08em', color: 'var(--faint)' }}>
              <span>© 2026 WELFINEX — CUTAWAY FIELD JOURNAL</span>
              <Link to="/sphere" style={{ color: 'var(--accent-text)' }}>ENTER THE SPHERE →</Link>
            </div>
          </div>
        </footer>

      </div>
    </MotionConfig>
  )
}
