// Central SEO config, keyword taxonomy, and structured-data builders for
// blogs.welfinex.com. Edit SITE / KEYWORDS / TOPICS here; every page, the
// JSON-LD, the OG cards, and the sitemap derive from it.

export const SITE = {
  url: 'https://blogs.welfinex.com',
  name: 'Cutaway — Tech Blog & Engineering Solutions',
  short: 'Cutaway',
  org: 'Welfinex',
  orgUrl: 'https://welfinex.com',
  locale: 'en_US',
  twitter: '@welfinex',
  ogImage: '/og.png',
  description:
    'Cutaway is a tech blog of engineering ideas and real solutions — deep, visual walkthroughs of AI/ML solutions, system design architecture, and software engineering, from the Welfinex team. See inside the machine, stage by stage.',
}

// Target keywords. `global` seeds every page; `byCategory` sharpens each topic.
export const KEYWORDS = {
  global: [
    'tech blog', 'tech solutions', 'engineering blog', 'engineering ideas',
    'engineering solutions', 'AI blog', 'AI solutions', 'system design blog',
    'system design architecture', 'software architecture', 'distributed systems',
  ],
  byCategory: {
    'Engineering': ['software engineering blog', 'engineering ideas', 'engineering solutions', 'performance optimization', 'tech blog'],
    'AI / ML': ['AI blog', 'AI solutions', 'machine learning solutions', 'applied AI', 'ML engineering', 'RAG', 'vector search'],
    'Systems': ['system design blog', 'system design architecture', 'distributed systems', 'scalability', 'software architecture'],
    'Business': ['tech solutions for business', 'engineering ROI', 'automation solutions', 'build vs buy'],
    'Product': ['product engineering', 'shipping fast', 'feature flags', 'activation metrics'],
    'Security': ['security solutions', 'zero-trust architecture', 'application security', 'secrets management'],
  },
}

// Keyword-rich topic cards for the landing "Explore by topic" section.
export const TOPICS = [
  { slug: 'ai-ml', cat: 'AI / ML', label: 'AI & ML Solutions', cta: 'Read the AI blog',
    blurb: 'Applied AI blogs and solutions — RAG that ships, vector search on a budget, fine-tuning vs prompting, and models wired into real products.' },
  { slug: 'systems', cat: 'Systems', label: 'System Design & Architecture', cta: 'Read system design blogs',
    blurb: 'System design blogs and architecture solutions — event-driven backbones, Postgres at scale, and zero-downtime deploys explained visually.' },
  { slug: 'engineering', cat: 'Engineering', label: 'Engineering Ideas', cta: 'Read engineering ideas',
    blurb: 'Software engineering ideas and solutions — cutting tail latency, type-safe APIs end to end, and rendering 10k nodes at 60fps.' },
  { slug: 'security', cat: 'Security', label: 'Security Solutions', cta: 'Read security solutions',
    blurb: 'Security blogs and solutions — zero-trust auth that engineers don’t route around, and secrets management for small teams.' },
]

export const abs = (p = '/') => SITE.url + (p.startsWith('/') ? p : '/' + p)

// Blog-specific terms first (post.keywords, then tags), then the category set,
// then one global anchor — so the JSON-LD `about`/`keywords` lead with what THIS
// article is actually about (its semantics), which is what search engines weight.
export const articleKeywords = (post) => {
  const explicit = post.keywords || []
  const cat = KEYWORDS.byCategory[post.category] || []
  const out = [...explicit, ...(post.tags || []), ...cat, 'tech blog']
  return [...new Set(out.map(k => String(k).trim()).filter(Boolean))].slice(0, 14)
}

const thing = (name) => ({ '@type': 'Thing', name })

export const websiteLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': SITE.url + '/#website',
  name: SITE.name,
  url: SITE.url,
  description: SITE.description,
  inLanguage: 'en',
  publisher: { '@type': 'Organization', name: SITE.org, url: SITE.orgUrl },
})

export const blogLd = (list = []) => ({
  '@context': 'https://schema.org',
  '@type': 'Blog',
  '@id': SITE.url + '/#blog',
  name: SITE.name,
  url: SITE.url,
  description: SITE.description,
  inLanguage: 'en',
  keywords: KEYWORDS.global.join(', '),
  about: KEYWORDS.global.slice(0, 9).map(thing),
  isPartOf: { '@id': SITE.url + '/#website' },
  publisher: { '@type': 'Organization', name: SITE.org, url: SITE.orgUrl },
  ...(list.length ? {
    blogPost: list.map(p => ({
      '@type': 'BlogPosting',
      headline: p.title,
      description: p.subtitle,
      url: abs('/article/' + p.id),
      datePublished: p.publishedAt,
      articleSection: p.category,
      keywords: articleKeywords(p).join(', '),
      author: { '@type': 'Person', name: p.author?.name || SITE.org },
    })),
  } : {}),
})

export const orgLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: SITE.org,
  url: SITE.orgUrl,
  logo: { '@type': 'ImageObject', url: abs('/icon-512.png') },
  sameAs: [SITE.orgUrl],
})

export const articleLd = (post) => {
  const kw = articleKeywords(post)
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.subtitle,
    datePublished: post.publishedAt,
    dateModified: post.publishedAt,
    inLanguage: 'en',
    author: { '@type': 'Person', name: post.author?.name || SITE.org },
    publisher: {
      '@type': 'Organization', name: SITE.org, url: SITE.orgUrl,
      logo: { '@type': 'ImageObject', url: abs('/icon-512.png') },
    },
    mainEntityOfPage: { '@type': 'WebPage', '@id': abs('/article/' + post.id) },
    isPartOf: { '@id': SITE.url + '/#blog' },
    image: [abs('/og/' + post.id + '.png')],
    articleSection: post.category,
    keywords: kw.join(', '),
    about: kw.slice(0, 6).map(thing),
    url: abs('/article/' + post.id),
    wordCount: estimateWords(post),
  }
}

export const breadcrumbLd = (post) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: SITE.short, item: abs('/') },
    { '@type': 'ListItem', position: 2, name: 'The Sphere', item: abs('/sphere') },
    { '@type': 'ListItem', position: 3, name: post.title, item: abs('/article/' + post.id) },
  ],
})

function estimateWords(post) {
  let n = (post.title + ' ' + (post.subtitle || '')).split(/\s+/).length
  for (const b of post.blocks || []) {
    if (b.text) n += b.text.split(/\s+/).length
    if (b.items) for (const it of b.items) n += String(it.desc || it.term || it.label || '').split(/\s+/).length
  }
  for (const s of post.trace?.steps || []) n += String(s.detail || '').split(/\s+/).length
  return n
}
