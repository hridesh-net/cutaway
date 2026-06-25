// Renders a post's `blocks[]` — the Medium-style body. A {type:'trace'} block
// renders the scroll-camera diagram in place (so prose can sit before/after it).
// Unknown block types are skipped.

import CameraTrace from './CameraTrace.jsx'

// Parse inline markdown links `[label](url)` into real anchors (external links
// open in a new tab). Lets article copy carry contextual, indexable backlinks.
function renderInline(text) {
  if (text == null) return null
  const str = String(text)
  const re = /\[([^\]]+)\]\(([^)]+)\)/g
  const out = []
  let last = 0, m, i = 0
  while ((m = re.exec(str))) {
    if (m.index > last) out.push(str.slice(last, m.index))
    const href = m[2], ext = /^https?:/i.test(href)
    out.push(
      <a key={i++} href={href} {...(ext ? { target: '_blank', rel: 'noopener' } : {})}
        style={{ color: 'var(--accent-text)', borderBottom: '1px solid var(--accent-text)', paddingBottom: 1 }}>{m[1]}</a>
    )
    last = m.index + m[0].length
  }
  if (last < str.length) out.push(str.slice(last))
  return out
}

function Paragraph({ block }) {
  return (
    <section style={{ maxWidth: 760, margin: '34px auto 0', padding: '0 30px' }}>
      <p style={{ margin: 0, fontSize: 'clamp(16px,1.7vw,18.5px)', lineHeight: 1.75, color: 'var(--ink)' }}>
        {block.dropcap && block.text ? (
          <>
            <span style={{ float: 'left', fontFamily: 'var(--h)', fontWeight: 800, fontSize: 62, lineHeight: .8, padding: '4px 12px 0 0', color: 'var(--accent-text)' }}>{block.text[0]}</span>
            {renderInline(block.text.slice(1))}
          </>
        ) : renderInline(block.text)}
      </p>
    </section>
  )
}

function Heading({ block }) {
  const lvl = block.level === 3 ? 3 : 2
  const Tag = `h${lvl}`
  return (
    <section style={{ maxWidth: 760, margin: '52px auto 0', padding: '0 30px' }}>
      <Tag style={{ margin: 0, fontFamily: 'var(--h)', fontWeight: 800, fontSize: lvl === 2 ? 'clamp(26px,3.4vw,40px)' : 'clamp(20px,2.4vw,27px)', lineHeight: 1.08, letterSpacing: '-.02em' }}>{block.text}</Tag>
    </section>
  )
}

function Quote({ block }) {
  return (
    <section style={{ maxWidth: 920, margin: '30px auto 0', padding: '0 30px' }}>
      <div style={{ position: 'relative', border: '2px solid var(--ink)', background: 'var(--panel)', padding: '46px 40px', boxShadow: '10px 10px 0 var(--accent)' }}>
        <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', opacity: .5, backgroundImage: 'radial-gradient(var(--halftone) 1.2px, transparent 1.2px)', backgroundSize: '12px 12px', WebkitMaskImage: 'linear-gradient(120deg, #000, transparent 60%)', maskImage: 'linear-gradient(120deg, #000, transparent 60%)' }} />
        {block.eyebrow && <div style={{ position: 'relative', fontFamily: 'var(--m)', fontSize: 11, letterSpacing: '.14em', color: 'var(--accent-text)', marginBottom: 16 }}>{block.eyebrow}</div>}
        <p style={{ position: 'relative', margin: 0, fontFamily: 'var(--h)', fontWeight: 700, fontSize: 'clamp(22px,3.2vw,34px)', lineHeight: 1.18, letterSpacing: '-.015em', textWrap: 'balance' }}>&ldquo;{block.text}&rdquo;</p>
        {block.cite && <div style={{ position: 'relative', marginTop: 18, fontFamily: 'var(--m)', fontSize: 11, letterSpacing: '.08em', color: 'var(--muted)' }}>— {block.cite}</div>}
      </div>
    </section>
  )
}

function Callout({ block }) {
  return (
    <section style={{ maxWidth: 760, margin: '54px auto 0', padding: '0 30px' }}>
      <div style={{ position: 'relative', border: '2px solid var(--ink)', background: 'var(--bg2)', padding: '26px 28px' }}>
        {block.eyebrow && <div style={{ fontFamily: 'var(--m)', fontSize: 11, letterSpacing: '.14em', color: 'var(--accent-text)', marginBottom: 12 }}>{block.eyebrow}</div>}
        <p style={{ margin: 0, fontSize: 'clamp(15px,1.6vw,17.5px)', lineHeight: 1.7, color: 'var(--ink)' }}>{renderInline(block.text)}</p>
      </div>
    </section>
  )
}

function DefList({ block }) {
  return (
    <section style={{ maxWidth: 760, margin: '60px auto 0', padding: '0 30px' }}>
      {(block.eyebrow || block.title) && (
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 14, marginBottom: 22 }}>
          {block.eyebrow && <span style={{ fontFamily: 'var(--m)', fontSize: 11, letterSpacing: '.16em', color: 'var(--accent-text)' }}>{block.eyebrow}</span>}
          {block.title && <h2 style={{ margin: 0, fontFamily: 'var(--h)', fontWeight: 800, fontSize: 'clamp(24px,3.4vw,38px)', lineHeight: 1.05, letterSpacing: '-.02em' }}>{block.title}</h2>}
        </div>
      )}
      <div style={{ borderTop: '1px solid var(--line)' }}>
        {block.items.map((it, i) => (
          <div key={i} style={{ display: 'flex', gap: 22, padding: '20px 0', borderBottom: '1px solid var(--line)', flexWrap: 'wrap' }}>
            <div style={{ flex: '1 1 200px', minWidth: 180, fontFamily: 'var(--h)', fontWeight: 700, fontSize: 16, letterSpacing: '-.01em', color: 'var(--ink)' }}>{it.term}</div>
            <div style={{ flex: '2 1 320px', minWidth: 260, fontSize: 14.5, lineHeight: 1.6, color: 'var(--muted)' }}>{renderInline(it.desc)}</div>
          </div>
        ))}
      </div>
    </section>
  )
}

function Stats({ block }) {
  return (
    <section style={{ maxWidth: 760, margin: '60px auto 0', padding: '0 30px' }}>
      <div style={{ display: 'flex', gap: 0, flexWrap: 'wrap', borderTop: '1px solid var(--line)' }}>
        {block.items.map((it, i) => (
          <div key={i} style={{ flex: '1 1 160px', padding: '22px 18px', borderBottom: '1px solid var(--line)', borderLeft: i ? '1px solid var(--line)' : 'none' }}>
            <div style={{ fontFamily: 'var(--h)', fontWeight: 900, fontSize: 'clamp(30px,4vw,46px)', color: 'var(--accent-text)', letterSpacing: '-.02em' }}>{it.value}</div>
            <div style={{ fontFamily: 'var(--m)', fontSize: 10.5, letterSpacing: '.08em', color: 'var(--muted)', marginTop: 8 }}>{it.label}</div>
          </div>
        ))}
      </div>
    </section>
  )
}

function ImageBlock({ block }) {
  return (
    <section style={{ maxWidth: 920, margin: '44px auto 0', padding: '0 30px' }}>
      <figure style={{ margin: 0 }}>
        <img src={block.src} alt={block.alt || ''} style={{ display: 'block', width: '100%', border: '2px solid var(--ink)', boxShadow: '10px 10px 0 var(--accent)' }} />
        {block.caption && <figcaption style={{ marginTop: 14, fontFamily: 'var(--m)', fontSize: 11, letterSpacing: '.06em', color: 'var(--faint)' }}>{block.caption}</figcaption>}
      </figure>
    </section>
  )
}

function Code({ block }) {
  return (
    <section style={{ maxWidth: 820, margin: '36px auto 0', padding: '0 30px' }}>
      <pre style={{ margin: 0, overflow: 'auto', border: '1px solid var(--line)', background: 'var(--bg2)', padding: '22px 24px', fontFamily: 'var(--m)', fontSize: 13, lineHeight: 1.7, color: 'var(--ink)' }}>
        {block.lang && <div style={{ fontSize: 10, letterSpacing: '.12em', color: 'var(--faint)', marginBottom: 12 }}>{block.lang.toUpperCase()}</div>}
        <code>{block.code}</code>
      </pre>
    </section>
  )
}

function Refs({ block }) {
  return (
    <section style={{ maxWidth: 760, margin: '54px auto 0', padding: '0 30px' }}>
      <div style={{ position: 'relative', border: '2px solid var(--ink)', background: 'var(--panel)', padding: '28px 32px', boxShadow: '10px 10px 0 var(--accent)' }}>
        {block.eyebrow && <div style={{ fontFamily: 'var(--m)', fontSize: 11, letterSpacing: '.14em', color: 'var(--accent-text)', marginBottom: 16 }}>{block.eyebrow}</div>}
        {block.items.map((it, i) => (
          <a key={i} href={it.href} target="_blank" rel="noopener" className="hov press" style={{ display: 'flex', alignItems: 'baseline', gap: 16, padding: '16px 0', borderTop: i ? '1px solid var(--line)' : 'none' }}>
            <span style={{ fontFamily: 'var(--h)', fontWeight: 800, fontSize: 'clamp(18px,2.2vw,24px)', letterSpacing: '-.01em', color: 'var(--ink)', whiteSpace: 'nowrap' }}>{it.label}</span>
            {it.desc && <span style={{ flex: 1, fontSize: 13.5, lineHeight: 1.5, color: 'var(--muted)' }}>{it.desc}</span>}
            <span style={{ fontFamily: 'var(--m)', fontSize: 13, color: 'var(--accent-text)', whiteSpace: 'nowrap' }}>↗</span>
          </a>
        ))}
      </div>
    </section>
  )
}

const REGISTRY = { paragraph: Paragraph, heading: Heading, quote: Quote, callout: Callout, deflist: DefList, stats: Stats, refs: Refs, image: ImageBlock, code: Code }

export default function Blocks({ blocks, trace }) {
  return (
    <>
      {(blocks || []).map((b, i) => {
        if (b.type === 'trace') return trace ? <CameraTrace key={i} trace={trace} /> : null
        const C = REGISTRY[b.type]
        return C ? <C key={i} block={b} /> : null
      })}
    </>
  )
}
