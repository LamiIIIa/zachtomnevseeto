const assets = [
  ['href', '/f/ru/bestbb/reputation.css', '<link rel="stylesheet" href="https://forumstatic.ru/f/ru/bestbb/reputation.css">'],
  ['src', '/f/ru/bestbb/reputation.js', '<script src="https://forumstatic.ru/f/ru/bestbb/reputation.js"></script>'],
  ['src', '/files/0012/d8/04/58219.js', '<script src="https://forumstatic.ru/files/0012/d8/04/58219.js" addComment="1"></script>'],
]

export function patchTestReputation(header) {
  const activeTags = /<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script>|<link\b[^>]*>/gi
  const existing = new Set()
  const updated = header.replace(activeTags, tag => {
    if (tag.startsWith('<!--')) return tag
    const attributes = tag.slice(0, tag.indexOf('>'))
    for (const [attribute, pathname] of assets) {
      const url = attributes.match(new RegExp('\\b' + attribute + '\\s*=\\s*["\']([^"\']+)["\']', 'i'))?.[1]
      if (!url || url.split(/[?#]/)[0].replace(/^https?:/, '') !== '//forumstatic.ru' + pathname) continue
      existing.add(pathname)
      if (!pathname.endsWith('/58219.js')) return tag
      return tag.replace(/^<script\b[^>]*>/i, opening => opening.replace(/\s+addComment(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?/i, '').replace(/>$/, ' addComment="1">'))
    }
    return tag
  })
  const missing = assets.filter(([, pathname]) => !existing.has(pathname)).map(([, , tag]) => tag)
  return missing.length ? updated.trimEnd() + '\n<!-- Оценки сообщений с комментарием и быстрые плюсы -->\n' + missing.join('\n') + '\n' : updated
}
