import puppeteer from 'puppeteer-core'

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const url = process.argv[2] || 'http://localhost:5173/article/p0'

const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox'] })
const page = await browser.newPage()
const logs = []
page.on('console', m => logs.push(`[console.${m.type()}] ${m.text()}`))
page.on('pageerror', e => logs.push(`[pageerror] ${e.message}\n${e.stack || ''}`))
page.on('requestfailed', r => logs.push(`[reqfail] ${r.url()} ${r.failure()?.errorText}`))

await page.goto(url, { waitUntil: 'networkidle0', timeout: 20000 }).catch(e => logs.push(`[goto] ${e.message}`))
await new Promise(r => setTimeout(r, 400))

// scroll through the page in steps to exercise scroll-driven timelines
const h = await page.evaluate(() => document.body.scrollHeight)
for (let y = 0; y <= h; y += 500) { await page.evaluate(_y => window.scrollTo(0, _y), y); await new Promise(r => setTimeout(r, 40)) }
await page.evaluate(() => window.scrollTo(0, 0))
await new Promise(r => setTimeout(r, 200))

const info = await page.evaluate(() => {
  const root = document.getElementById('root')
  return {
    rootChildren: root ? root.children.length : -1,
    bodyText: (document.body.innerText || '').slice(0, 200),
    h1: document.querySelector('h1')?.textContent || null,
  }
})

console.log('URL:', url)
console.log('rootChildren:', info.rootChildren)
console.log('h1:', info.h1)
console.log('bodyText:', JSON.stringify(info.bodyText))
console.log('--- logs ---')
console.log(logs.join('\n') || '(none)')
await browser.close()
