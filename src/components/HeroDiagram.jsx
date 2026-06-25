import { motion, useReducedMotion } from 'motion/react'

// A small, self-contained diagram that loops forever: a packet enters at INPUT,
// flows through the MODEL, lands at OUTPUT; nodes pulse as it arrives; the wires
// flow continuously. It's a living miniature of what every article here does.
const D = 3.8 // master loop duration (s)

export default function HeroDiagram() {
  const reduce = useReducedMotion()

  // node centres in a 0–100 coordinate space (matches the % positions below)
  const N = {
    input: { x: 17, y: 26 },
    model: { x: 50, y: 52 },
    output: { x: 83, y: 78 },
  }

  const loop = (extra = {}) => (reduce ? {} : { repeat: Infinity, ease: 'easeInOut', duration: D, ...extra })
  const flow = reduce ? {} : { repeat: Infinity, ease: 'linear', duration: 0.95 }

  return (
    <div style={{ position: 'relative', width: '100%', maxWidth: 460, aspectRatio: '1 / 0.9', border: '2px solid var(--ink)', background: 'var(--bg2)', boxShadow: '10px 10px 0 var(--accent)', overflow: 'hidden' }}>
      {/* dot-grid texture */}
      <div style={{ position: 'absolute', inset: 0, opacity: .5, pointerEvents: 'none', backgroundImage: 'radial-gradient(var(--dot) 1px, transparent 1px)', backgroundSize: '20px 20px' }} />

      {/* wires */}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
        <line x1={N.input.x} y1={N.input.y} x2={N.model.x} y2={N.model.y} stroke="var(--line)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        <line x1={N.model.x} y1={N.model.y} x2={N.output.x} y2={N.output.y} stroke="var(--line)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        <motion.line x1={N.input.x} y1={N.input.y} x2={N.model.x} y2={N.model.y} stroke="var(--accent)" strokeWidth="2" strokeDasharray="4 5" vectorEffect="non-scaling-stroke" animate={reduce ? {} : { strokeDashoffset: [0, -18] }} transition={flow} />
        <motion.line x1={N.model.x} y1={N.model.y} x2={N.output.x} y2={N.output.y} stroke="var(--accent)" strokeWidth="2" strokeDasharray="4 5" vectorEffect="non-scaling-stroke" animate={reduce ? {} : { strokeDashoffset: [0, -18] }} transition={flow} />
      </svg>

      {/* top-left chip */}
      <div style={{ position: 'absolute', top: 12, left: 12, zIndex: 3, display: 'flex', alignItems: 'center', gap: 8, fontFamily: 'var(--m)', fontSize: 10, letterSpacing: '.14em', color: 'var(--ink)', background: 'var(--bg)', border: '1px solid var(--line)', padding: '5px 9px' }}>
        <span style={{ width: 6, height: 6, background: 'var(--accent)', display: 'inline-block' }} />
        PIPELINE
      </div>

      {/* nodes */}
      <Node x={N.input.x} y={N.input.y} label="INPUT" sub="resume" pulse={[0, 0.04, 0.10, 1]} pulseScale={[1, 1.06, 1, 1]} reduce={reduce} loop={loop} />
      <Node x={N.model.x} y={N.model.y} label="MODEL" sub="BiLSTM-CRF" accent pulse={[0, 0.34, 0.40, 0.46, 1]} pulseScale={[1, 1, 1.07, 1, 1]} reduce={reduce} loop={loop} />
      <Node x={N.output.x} y={N.output.y} label="OUTPUT" sub="record" pulse={[0, 0.70, 0.76, 0.82, 1]} pulseScale={[1, 1, 1.07, 1, 1]} reduce={reduce} loop={loop} />

      {/* travelling packet */}
      <motion.div
        aria-hidden
        style={{ position: 'absolute', zIndex: 1, width: 15, height: 15, marginTop: -7.5, marginLeft: -7.5, background: 'var(--accent)', border: '2px solid var(--ink)', boxShadow: '2px 2px 0 var(--ink)', left: `${N.input.x}%`, top: `${N.input.y}%` }}
        animate={reduce ? {} : {
          left: [`${N.input.x}%`, `${N.input.x}%`, `${N.model.x}%`, `${N.output.x}%`, `${N.output.x}%`, `${N.input.x}%`],
          top: [`${N.input.y}%`, `${N.input.y}%`, `${N.model.y}%`, `${N.output.y}%`, `${N.output.y}%`, `${N.input.y}%`],
          opacity: [0, 1, 1, 1, 0, 0],
        }}
        transition={loop({ times: [0, 0.06, 0.40, 0.74, 0.80, 1] })}
      />
    </div>
  )
}

function Node({ x, y, label, sub, accent, pulse, pulseScale, reduce, loop }) {
  return (
    <motion.div
      style={{ position: 'absolute', zIndex: 2, left: `${x}%`, top: `${y}%`, transform: 'translate(-50%,-50%)', minWidth: accent ? 96 : 76, padding: accent ? '12px 14px' : '9px 12px', border: accent ? '2px solid var(--ink)' : '2px solid var(--ink)', background: accent ? 'var(--accent)' : 'var(--bg)', color: accent ? 'var(--accent-ink)' : 'inherit', boxShadow: accent ? '5px 5px 0 var(--ink)' : 'none' }}
      animate={reduce ? {} : { scale: pulseScale }}
      transition={loop({ times: pulse })}
    >
      <div style={{ fontFamily: 'var(--h)', fontWeight: accent ? 900 : 800, fontSize: accent ? 16 : 13, lineHeight: 1, letterSpacing: '-.01em' }}>{label}</div>
      <div style={{ fontFamily: 'var(--m)', fontSize: 8.5, letterSpacing: '.04em', marginTop: 4, color: accent ? 'var(--accent-ink)' : 'var(--muted)' }}>{sub}</div>
    </motion.div>
  )
}
