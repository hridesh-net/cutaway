// Post-build SEO step. Serves dist/, crawls every route the app declares
// (window.__SITE_ROUTES__), and writes:
//   • dist/<route>/index.html  — fully-rendered HTML + per-page meta/JSON-LD
//   • dist/sitemap.xml
//   • dist/og.png + dist/og/<id>.png — social share cards
// Skips gracefully (exit 0) if no Chrome / puppeteer-core, so a plain SPA
// build still deploys.

import http from 'node:http'
import { readFile, writeFile, mkdir, stat } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import path from 'node:path'

const DIST = path.resolve('dist')
const ORIGIN = 'https://blogs.welfinex.com'

function findChrome() {
  const c = [
    process.env.PUPPETEER_EXECUTABLE_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  ].filter(Boolean)
  return c.find(p => { try { return existsSync(p) } catch { return false } })
}

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.txt': 'text/plain', '.xml': 'application/xml', '.woff2': 'font/woff2' }

function serveDist() {
  return new Promise(resolve => {
    const server = http.createServer(async (req, res) => {
      try {
        const p = decodeURIComponent((req.url || '/').split('?')[0])
        let fp = path.join(DIST, p)
        if (p.endsWith('/')) fp = path.join(fp, 'index.html')
        const ok = existsSync(fp) && (await stat(fp)).isFile()
        if (!ok) {
          if (path.extname(p)) { res.writeHead(404); res.end(); return }
          fp = path.join(DIST, 'index.html') // SPA fallback
        }
        const buf = await readFile(fp)
        res.writeHead(200, { 'content-type': MIME[path.extname(fp)] || 'application/octet-stream' })
        res.end(buf)
      } catch (e) { res.writeHead(500); res.end(String(e)) }
    })
    server.listen(0, () => resolve(server))
  })
}

const esc = (s = '') => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))

function ogHtml({ title, category, dispatch, footer }) {
  const len = (title || '').length
  const size = len > 64 ? 58 : len > 44 ? 70 : len > 28 ? 84 : 96
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    *{margin:0;box-sizing:border-box}
    body{width:1200px;height:630px;background:#0b0b0d;color:#f4f4f6;
      font-family:'Helvetica Neue',Arial,sans-serif;overflow:hidden}
    .wrap{position:relative;width:100%;height:100%;padding:84px;display:flex;flex-direction:column;justify-content:space-between}
    .ring{position:absolute;right:-120px;bottom:-160px;width:520px;height:520px;border:2px solid rgba(255,255,255,.07);border-radius:50%}
    .ring2{position:absolute;right:-40px;bottom:-80px;width:360px;height:360px;border:2px solid rgba(255,216,77,.12);border-radius:50%}
    .top{display:flex;align-items:center;gap:16px;z-index:1}
    .sq{width:20px;height:20px;background:#ffd84d}
    .brand{font-weight:800;letter-spacing:1px;font-size:28px}
    .disp{margin-left:6px;color:#7a7a82;font-size:18px;font-family:ui-monospace,Menlo,monospace}
    .title{font-weight:800;font-size:${size}px;line-height:1.02;letter-spacing:-2px;max-width:1000px;z-index:1}
    .bot{display:flex;align-items:center;gap:16px;z-index:1;font-family:ui-monospace,Menlo,monospace;font-size:22px;color:#9a9aa3}
    .cat{border:1px solid #ffd84d;color:#ffd84d;padding:8px 16px;text-transform:uppercase;letter-spacing:1px;font-size:18px}
  </style></head><body><div class="wrap">
    <div class="ring"></div><div class="ring2"></div>
    <div class="top"><div class="sq"></div><div class="brand">CUTAWAY</div>${dispatch ? `<div class="disp">DISPATCH ${esc(dispatch)}</div>` : ''}</div>
    <div class="title">${esc(title)}</div>
    <div class="bot">${category ? `<span class="cat">${esc(category)}</span>` : ''}<span>${esc(footer || 'blogs.welfinex.com')}</span></div>
  </div></body></html>`
}

// ── run ──
const exe = findChrome()
if (!exe) { console.warn('[prerender] No Chrome found — skipping prerender/sitemap/OG (SPA still works).'); process.exit(0) }
let puppeteer
try { puppeteer = (await import('puppeteer-core')).default } catch { console.warn('[prerender] puppeteer-core not installed — skipping.'); process.exit(0) }

const server = await serveDist()
const base = `http://localhost:${server.address().port}`
const browser = await puppeteer.launch({ executablePath: exe, headless: 'new', args: ['--no-sandbox'] })

try {
  const page = await browser.newPage()
  await page.goto(base + '/', { waitUntil: 'networkidle0' })
  const routes = await page.evaluate(() => window.__SITE_ROUTES__ || [{ path: '/' }])

  // 1) prerender each route (capture, write after so '/' isn't overwritten mid-crawl)
  const captured = []
  for (const r of routes) {
    await page.goto(base + r.path, { waitUntil: 'networkidle0' })
    await page.waitForFunction('window.__SEO_READY__ > 0', { timeout: 6000 }).catch(() => {})
    // scroll through so in-view (whileInView/IntersectionObserver) animations
    // fire and mount animations settle — otherwise sections snapshot hidden.
    const h = await page.evaluate(() => document.body.scrollHeight)
    for (let y = 0; y <= h; y += 600) { await page.evaluate(_y => window.scrollTo(0, _y), y); await new Promise(s => setTimeout(s, 45)) }
    await page.evaluate(() => window.scrollTo(0, 0))
    await new Promise(res => setTimeout(res, 280))
    captured.push({ path: r.path, html: await page.content() })
  }
  for (const { path: rp, html } of captured) {
    const dir = rp === '/' ? DIST : path.join(DIST, rp)
    await mkdir(dir, { recursive: true })
    await writeFile(path.join(dir, 'index.html'), html)
  }
  console.log(`[prerender] wrote ${captured.length} static pages`)

  // 2) sitemap (more important than OG — do it before the best-effort image step)
  const urls = routes.map(r =>
    `  <url><loc>${ORIGIN}${r.path}</loc>${r.lastmod ? `<lastmod>${r.lastmod}</lastmod>` : ''}<changefreq>weekly</changefreq><priority>${r.path === '/' ? '1.0' : '0.7'}</priority></url>`
  ).join('\n')
  await writeFile(path.join(DIST, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`)
  console.log(`[prerender] wrote sitemap.xml (${routes.length} urls)`)

  // 3) OG images — best-effort; never fail the build over a share card
  try {
    await mkdir(path.join(DIST, 'og'), { recursive: true })
    const og = await browser.newPage()
    await og.setViewport({ width: 1200, height: 630, deviceScaleFactor: 1 })
    const shot = async (html, file) => {
      await og.setContent(html, { waitUntil: 'load', timeout: 8000 })
      await new Promise(res => setTimeout(res, 60))
      await og.screenshot({ path: file, type: 'png' })
    }
    await shot(ogHtml({ title: 'Hard problems, quietly solved.', category: 'Field Journal' }), path.join(DIST, 'og.png'))
    let ogCount = 1
    for (const r of routes) {
      if (!r.title) continue
      const id = r.path.replace('/article/', '')
      await shot(ogHtml({ title: r.title, category: r.category, dispatch: r.dispatch }), path.join(DIST, 'og', `${id}.png`))
      ogCount++
    }
    await og.close()
    console.log(`[prerender] generated ${ogCount} OG images`)
  } catch (e) {
    console.warn('[prerender] OG image generation skipped:', e.message)
  }
} finally {
  await browser.close().catch(() => {})
  server.close()
}
