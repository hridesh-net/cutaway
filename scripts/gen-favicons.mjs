import puppeteer from 'puppeteer-core'
import { copyFile } from 'node:fs/promises'
import path from 'node:path'
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
// full-bleed mark (page bg supplies the dark tile) for clean iOS/PWA masking
const SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M16 16 H40 L48 24 V48 H16 Z" fill="#ffd84d"/></svg>`
const sizes = [['favicon-32.png',32],['apple-touch-icon.png',180],['icon-192.png',192],['icon-512.png',512]]
const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox'] })
const p = await b.newPage()
for (const [file, s] of sizes) {
  await p.setViewport({ width: s, height: s, deviceScaleFactor: 1 })
  await p.setContent(`<!doctype html><html><head><style>*{margin:0;padding:0}html,body{width:${s}px;height:${s}px;background:#0b0b0d;overflow:hidden}svg{width:100%;height:100%;display:block}</style></head><body>${SVG}</body></html>`, { waitUntil: 'load' })
  await p.screenshot({ path: path.join('public', file), type: 'png' })
  console.log('wrote public/' + file, s + 'px')
}
await b.close()
// legacy /favicon.ico catch-all (browsers accept PNG bytes here)
await copyFile('public/favicon-32.png', 'public/favicon.ico')
console.log('wrote public/favicon.ico')
