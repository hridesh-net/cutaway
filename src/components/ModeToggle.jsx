import { useTheme } from '../theme/ThemeProvider.jsx'

export default function ModeToggle({ style }) {
  const { dark, toggle } = useTheme()
  return (
    <button onClick={toggle} className="press" style={{
      display: 'flex', alignItems: 'center', gap: 7, fontFamily: 'var(--m)',
      fontSize: 10, letterSpacing: '.12em', whiteSpace: 'nowrap', padding: '7px 11px',
      cursor: 'pointer', background: 'transparent', border: '1px solid var(--line)', color: 'var(--muted)',
      ...style,
    }}>
      <span style={{
        width: 8, height: 8, borderRadius: '50%', border: '1.5px solid var(--muted)',
        background: dark ? 'var(--muted)' : 'transparent',
      }} />
      {dark ? 'DARK' : 'LIGHT'}
    </button>
  )
}
