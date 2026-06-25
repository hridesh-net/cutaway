import { useEffect } from 'react'
import { SITE, abs } from '../lib/seo.js'

// Dependency-free per-route <head> manager. Imperatively writes title, meta,
// canonical, Open Graph, Twitter, and JSON-LD. Replaces any prior set so there
// are never duplicate tags. The prerender step captures the result into static
// HTML, so crawlers and (JS-blind) social scrapers see correct metadata.
const MANAGED = 'meta[name="description"],meta[name="keywords"],link[rel="canonical"],meta[property^="og:"],meta[name^="twitter:"],script[type="application/ld+json"],meta[name="robots"],meta[name="author"]'

export default function Seo({ title, description, path = '/', type = 'website', image, imageAlt, keywords, robots, author, jsonLd = [], extraMeta = [] }) {
  const key = JSON.stringify([title, description, path, type, image, imageAlt, keywords, robots, author, jsonLd, extraMeta])
  useEffect(() => {
    const fullTitle = title ? `${title}` : SITE.name
    const desc = description || SITE.description
    const url = abs(path)
    const img = abs(image || SITE.ogImage)
    document.title = fullTitle

    document.head.querySelectorAll(MANAGED).forEach(n => n.remove())
    const add = (tag, attrs, text) => {
      const el = document.createElement(tag)
      el.setAttribute('data-seo', '')
      for (const k in attrs) el.setAttribute(k, attrs[k])
      if (text != null) el.textContent = text
      document.head.appendChild(el)
    }

    const alt = imageAlt || fullTitle
    add('meta', { name: 'description', content: desc })
    if (keywords) add('meta', { name: 'keywords', content: Array.isArray(keywords) ? keywords.join(', ') : keywords })
    add('link', { rel: 'canonical', href: url })
    add('meta', { name: 'robots', content: robots || 'index,follow,max-image-preview:large' })
    if (author) add('meta', { name: 'author', content: author })

    add('meta', { property: 'og:type', content: type })
    add('meta', { property: 'og:site_name', content: SITE.name })
    add('meta', { property: 'og:title', content: fullTitle })
    add('meta', { property: 'og:description', content: desc })
    add('meta', { property: 'og:url', content: url })
    add('meta', { property: 'og:image', content: img })
    add('meta', { property: 'og:image:alt', content: alt })
    add('meta', { property: 'og:image:width', content: '1200' })
    add('meta', { property: 'og:image:height', content: '630' })
    add('meta', { property: 'og:locale', content: SITE.locale })

    add('meta', { name: 'twitter:card', content: 'summary_large_image' })
    if (SITE.twitter) add('meta', { name: 'twitter:site', content: SITE.twitter })
    add('meta', { name: 'twitter:title', content: fullTitle })
    add('meta', { name: 'twitter:description', content: desc })
    add('meta', { name: 'twitter:image', content: img })
    add('meta', { name: 'twitter:image:alt', content: alt })

    extraMeta.forEach(m => add('meta', m))
    jsonLd.forEach(obj => add('script', { type: 'application/ld+json' }, JSON.stringify(obj)))

    // signal for the prerender crawler that head is ready
    window.__SEO_READY__ = (window.__SEO_READY__ || 0) + 1
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps

  return null
}
