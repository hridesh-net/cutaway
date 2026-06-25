import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import { ThemeProvider } from './theme/ThemeProvider.jsx'
import { posts } from './content/index.js'
import './index.css'

// Authoritative route list for the prerender + sitemap (read by scripts/prerender.mjs)
const latest = posts.map(p => p.publishedAt).filter(Boolean).sort().pop() || '2026-06-01'
window.__SITE_ROUTES__ = [
  { path: '/', lastmod: latest },
  { path: '/sphere', lastmod: latest },
  ...posts.map(p => ({
    path: '/article/' + p.id,
    lastmod: p.publishedAt || latest,
    title: p.title,
    category: p.category,
    dispatch: p.dispatch || p.num,
  })),
]

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <App />
      </ThemeProvider>
    </BrowserRouter>
  </React.StrictMode>,
)
