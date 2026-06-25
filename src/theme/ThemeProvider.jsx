import { createContext, useContext, useEffect, useState, useCallback } from 'react'

const ThemeContext = createContext(null)
export const useTheme = () => useContext(ThemeContext)

const ACCENT = '#ffd84d'

function apply(dark, font) {
  const root = document.documentElement
  root.setAttribute('data-theme', dark ? 'dark' : 'light')
  root.style.setProperty('--accent', ACCENT)
  if (dark) root.style.setProperty('--accent-text', ACCENT)
  else root.style.removeProperty('--accent-text')
  if (font) root.style.setProperty('--font-display', font)
}

const FONTS = {
  mono: "'JetBrains Mono',monospace",
  geo: "'Clash Display',sans-serif",
  editorial: "'Instrument Serif',serif",
}

export function ThemeProvider({ children }) {
  const [dark, setDark] = useState(() => {
    try { const s = localStorage.getItem('sphere-theme'); return s ? s === 'dark' : true } catch { return true }
  })
  const [font, setFont] = useState('mono')

  useEffect(() => { apply(dark, FONTS[font]) }, [dark, font])

  const toggle = useCallback(() => {
    // open a short window where colours crossfade, then stop paying the cost
    const root = document.documentElement
    root.setAttribute('data-theming', '')
    clearTimeout(toggle._t)
    toggle._t = setTimeout(() => root.removeAttribute('data-theming'), 450)
    setDark(d => {
      const next = !d
      try { localStorage.setItem('sphere-theme', next ? 'dark' : 'light') } catch {}
      return next
    })
  }, [])

  const setFontKey = useCallback((k) => setFont(k), [])

  return (
    <ThemeContext.Provider value={{ dark, toggle, font, setFontKey, fonts: FONTS }}>
      {children}
    </ThemeContext.Provider>
  )
}
