const PAGE_ROOT_SELECTOR = [
  '#pun > .punbb[id^="pun-"]',
  '#pun .punbb[id^="pun-"]',
  '.punbb[id^="pun-"]',
  '#pun > .punbb',
  '#pun .punbb',
].join(', ')

export function getPageContext() {
  const root = document.querySelector(PAGE_ROOT_SELECTOR)
  if (!root) return null

  const main = root.querySelector('#pun-main')
  const page = root.id.replace(/^pun-/, '') || 'unknown'
  return {
    root,
    main,
    page,
    forumId: getNumericParam('id', /^\/viewforum\.php$/),
    topicId: page === 'viewtopic' ? getTopicId(main) : null,
    userId: getNumericParam('id', /^\/profile\.php$/),
  }
}

function getTopicId(main) {
  const topic = main?.querySelector('.topic[id^="topic_t"]')
  const domId = /^topic_t([1-9]\d*)$/.exec(topic?.id ?? '')?.[1]
  if (domId) return Number(domId)

  const explicitId = getNumericParam('id', /^\/viewtopic\.php$/)
  if (explicitId) return explicitId

  const links = [
    document.querySelector('link[rel="canonical"]')?.href,
    document.querySelector('meta[property="og:url"]')?.content,
    main?.querySelector('.post h3 a.permalink')?.href,
  ]
  for (const link of links) {
    if (!link) continue
    const url = new URL(link, location.href)
    if (url.origin !== location.origin || url.pathname !== '/viewtopic.php') continue
    const id = url.searchParams.get('id')
    if (/^[1-9]\d*$/.test(id ?? '')) return Number(id)
  }
  return null
}

function getNumericParam(name, pathnamePattern) {
  if (!pathnamePattern.test(window.location.pathname)) return null
  const value = Number.parseInt(new URLSearchParams(window.location.search).get(name), 10)
  return Number.isNaN(value) ? null : value
}
