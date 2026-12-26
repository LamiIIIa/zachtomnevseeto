import { forumConfig } from '../../config/forum.js'
import { smilies as caatz, isNaruto, smileName } from './reaction-smilies.js'
import { notifyCaatzReaction, reactionPostAuthor } from './caatz-notifications.js'

const appId = '16777213'
const storageKeyLimit = 24
const postId = /^p([1-9]\d*)$/
const unavailableSmilies = new Set()

async function api(params, usePost = false) {
  const query = new URLSearchParams({ format: 'json', charset: 'utf-8', ...params })
  const get = params.method === 'storage.get' && !usePost
  if (get) query.set('_', String(Date.now()))
  const response = await fetch(get ? '/api.php?' + query : '/api.php', {
    method: get ? 'GET' : 'POST',
    credentials: get ? 'omit' : 'same-origin',
    referrerPolicy: get ? 'no-referrer' : undefined,
    cache: 'no-store',
    signal: AbortSignal.timeout(12000),
    body: get ? undefined : query,
  })
  const data = await response.json()
  if (params.method === 'storage.get' && String(data.error?.code) === '404') return {}
  if (!response.ok || data.error || !data.response) throw new Error('Хранилище реакций недоступно.')
  return data.response
}

function readEvents(raw) {
  const posts = new Map()
  for (const line of raw.split('\n')) {
    const match = /^([1-9]\d*):([2-9]|[1-9]\d+):(\d+):([01])(?::[a-f0-9-]+)?$/.exec(line.trim())
    if (!match || !caatz[Number(match[3])]) continue
    const [, post, user, index, active] = match
    if (!posts.has(post)) posts.set(post, new Map())
    const emojis = posts.get(post)
    const emoji = Number(index)
    if (!emojis.has(emoji)) emojis.set(emoji, new Set())
    const users = emojis.get(emoji)
    if (active === '1') users.add(user)
    else users.delete(user)
    if (!users.size) emojis.delete(emoji)
  }
  return posts
}

function create(tag, className, text) {
  const element = document.createElement(tag)
  if (className) element.className = className
  if (text) element.textContent = text
  return element
}

function smile(index) {
  const image = create('img')
  image.src = caatz[index]
  image.alt = ''
  image.loading = 'lazy'
  image.decoding = 'async'
  return image
}

function togglePanel(className, label) {
  const panel = create('details', className)
  const title = create('summary', '', label)
  panel.append(title)
  return { panel, title }
}

async function addForumPlus(post, id) {
  if (!post || post.matches('.mylike') || post.querySelector('.mylike, .post-rating [title="Моя оценка"]')) return
  const link = post.querySelector('.post-vote a[href*="relation.php"][href*="v=1"]')
  if (!link) return
  const url = new URL(link.href, location.href)
  if (url.origin !== location.origin || url.pathname !== '/relation.php' ||
      url.searchParams.get('id') !== id || url.searchParams.get('v') !== '1') return
  url.searchParams.set('format', 'json')
  const response = await fetch(url, { credentials: 'same-origin', cache: 'no-store', signal: AbortSignal.timeout(12000) })
  const result = await response.json()
  if (!response.ok || result.error || result.response == null || !Number.isFinite(Number(result.response))) throw Error('Плюс не подтверждён.')
  post.classList.add('mylike')
  const count = post.querySelector('.post-rating p > a')
  if (count) {
    count.textContent = String(result.response)
    count.title = 'Моя оценка'
    count.classList.toggle('noNull', Number(result.response) > 0)
  }
}

async function showUsers(body, users) {
  try {
    const identifiers = [...users]
    const profiles = new Map()
    for (let i = 0; i < identifiers.length; i += 30) {
      const result = await api({ method: 'users.get', user_id: identifiers.slice(i, i + 30).join(','), fields: 'user_id,username,avatar' })
      for (const profile of result.users || []) profiles.set(String(profile.user_id), profile)
    }
    body.replaceChildren(...identifiers.map(id => {
      const profile = profiles.get(id)
      const link = create('a', 'fd-caatz-person')
      link.href = '/profile.php?id=' + id
      if (profile?.avatar) {
        const avatar = create('img')
        const url = new URL(profile.avatar, location.href)
        if (url.protocol === 'https:') {
          avatar.src = url.href
          avatar.alt = ''
          avatar.loading = 'lazy'
          link.append(avatar)
        }
      }
      link.append(profile?.username || 'Профиль ' + id)
      return link
    }))
  } catch {
    body.textContent = 'Список участников недоступен.'
  }
}

export function initCaatzReactions(main, topicId) {
  if (location.origin !== forumConfig.primaryOrigin || !main || main.dataset.caatzReady) return
  if (!/^[1-9]\d*$/.test(String(topicId))) return
  main.dataset.caatzReady = 'true'
  const originalKey = 'fd_caatz_reactions_v1_' + topicId
  // Older clients sent long keys that the forum truncated on write.
  const legacyKey = originalKey.length > storageKeyLimit ? originalKey.slice(0, storageKeyLimit) : null
  const key = legacyKey ? 'fd_caatz_r2_' + topicId : originalKey
  const user = Number(window.UserID) > 1 ? String(window.UserID) : ''
  const recentKey = 'fd_caatz_recent_v1_' + user
  let recent = []
  try {
    const saved = JSON.parse(localStorage.getItem(recentKey) || '[]')
    if (Array.isArray(saved)) recent = [...new Set(saved)].filter(index => Number.isInteger(index) && caatz[index]).slice(0, 12)
  } catch {}
  const mounted = new Map()
  let records = new Map()
  const cacheKey = 'fd_caatz_snapshot_v1_' + topicId
  const acceptedKey = 'fd_caatz_accepted_v1_' + topicId + '_' + user
  let history = null
  let accepted = []
  try {
    history = sessionStorage.getItem(cacheKey)
    accepted = (sessionStorage.getItem(acceptedKey) ?? '').split('\n').filter(line => /^\d+:\d+:\d+:[01]:[a-f0-9-]+$/.test(line))
  } catch {}
  records = readEvents([history ?? '', ...accepted].join('\n'))
  let loaded = false
  let pending = false
  let reading = false

  function render(id, bar) {
    const emojis = records.get(id) || new Map()
    const canAdd = user && reactionPostAuthor(bar.closest('.post')) !== Number(user) && ownReactionCount(emojis) < 3
    bar.replaceChildren()
    const controls = bar.parentElement
    controls.querySelector(':scope > .fd-caatz-picker')?.remove()
    for (const [index, users] of emojis) {
      const own = users.has(user)
      const chip = create('div', 'fd-caatz-item' + (own ? ' fd-caatz-mine' : ''))
      const { panel, title } = togglePanel('fd-caatz-chip', '')
      if (own || canAdd) {
        const toggle = create('button', 'fd-caatz-toggle')
        toggle.type = 'button'
        toggle.title = (own ? 'Снять реакцию: ' : 'Добавить реакцию: ') + smileName(index)
        toggle.setAttribute('aria-label', toggle.title)
        toggle.append(smile(index))
        toggle.addEventListener('click', () => void save(id, index, bar))
        chip.append(toggle)
      } else title.append(smile(index))
      title.append(String(users.size))
      title.setAttribute('aria-label', 'Кто поставил реакцию «' + smileName(index) + '»')
      const list = create('div', 'fd-caatz-popover fd-caatz-people', 'Загрузка…')
      panel.append(list)
      let openedByHover = false
      let loadedProfiles = false
      panel.addEventListener('toggle', () => {
        if (!panel.open) {
          openedByHover = false
        } else if (!loadedProfiles) {
          loadedProfiles = true
          void showUsers(list, users)
        }
      })
      chip.addEventListener('pointerenter', event => {
        if (event.pointerType !== 'mouse' || panel.open) return
        openedByHover = true
        panel.open = true
      })
      chip.addEventListener('pointerleave', () => {
        if (openedByHover) panel.open = false
      })
      title.addEventListener('click', event => {
        if (!openedByHover || !panel.open) return
        event.preventDefault()
        openedByHover = false
      })
      chip.append(panel)
      bar.append(chip)
    }
    if (!user) return
    const status = create('span', 'fd-caatz-status')
    status.setAttribute('role', 'status')
    bar.append(status)
    if (!canAdd) return
    const { panel, title } = togglePanel('fd-caatz-picker', '')
    title.setAttribute('aria-label', 'Добавить реакцию')
    const popup = create('div', 'fd-caatz-popover fd-caatz-palette')
    const search = create('input', 'fd-caatz-search')
    search.type = 'search'
    search.placeholder = 'Поиск по названию'
    search.setAttribute('aria-label', search.placeholder)
    const results = create('div')
    popup.append(search, results)
    panel.append(popup)
    function fill() {
      const query = search.value.trim().toLocaleLowerCase('ru')
      const matches = caatz.map((_, index) => index).filter(index => {
        const category = isNaruto(index) ? 'Нарутосмайлы' : 'Caatz ' + (index + 1)
        const name = smileName(index) + ' ' + category + ' ' + caatz[index].split('/').pop()
        return !unavailableSmilies.has(index) && name.toLocaleLowerCase('ru').includes(query)
      })
      results.replaceChildren()
      function section(indices, label) {
        indices = indices.filter(index => !unavailableSmilies.has(index))
        if (!indices.length) return
        const heading = create('div', 'fd-caatz-section', label)
        results.append(heading)
        const grid = create('div', 'fd-caatz-grid')
        for (const index of indices) {
          const choice = create('button')
          choice.type = 'button'
          choice.title = smileName(index)
          choice.setAttribute('aria-label', choice.title)
          choice.setAttribute('aria-pressed', String(emojis.get(index)?.has(user) || false))
          const image = smile(index)
          image.addEventListener('error', () => {
            unavailableSmilies.add(index)
            results.querySelectorAll('[data-smile-index="' + index + '"]').forEach(button => {
              const sectionGrid = button.parentElement
              button.remove()
              if (!sectionGrid.childElementCount) {
                sectionGrid.previousElementSibling.remove()
                sectionGrid.remove()
              }
            })
          }, { once: true })
          choice.dataset.smileIndex = index
          choice.append(image)
          choice.addEventListener('click', () => void save(id, index, bar))
          grid.append(choice)
        }
        results.append(grid)
      }
      if (!query) section(recent, 'Недавно использованные')
      section(matches.filter(isNaruto), 'Нарутосмайлы')
      section(matches.filter(index => !isNaruto(index)), 'Caatz')
      if (!matches.length) results.append(create('p', '', 'Смайлики не найдены.'))
    }
    search.addEventListener('input', fill)
    panel.addEventListener('toggle', () => {
      if (panel.open) fill()
    })
    controls.insertBefore(panel, bar)
  }

  function ownReactionCount(emojis) {
    return [...emojis.values()].filter(users => users.has(user)).length
  }

  async function readHistory(storageKey, usePost = false) {
    const { storage } = await api({ method: 'storage.get', app_id: appId, key: storageKey }, usePost)
    const value = storage?.data?.[storageKey]
    if (value === undefined) return null
    if (typeof value !== 'string') throw Error('Неизвестный формат реакций.')
    return value
  }

  async function readSharedHistory(storageKey) {
    const [get, post] = await Promise.allSettled([
      readHistory(storageKey), readHistory(storageKey, true),
    ])
    const values = [get.value, post.value].filter(value => typeof value === 'string')
    if (values.length) return values.sort((a, b) => b.length - a.length)[0]
    if (get.status === 'rejected' && post.status === 'rejected') throw get.reason
    return null
  }

  async function refresh() {
    if (pending || reading) return
    reading = true
    try {
      const [previous, current] = await Promise.all([
        legacyKey ? readSharedHistory(legacyKey) : null,
        readSharedHistory(key),
      ])
      if (pending) return
      const saved = previous === null ? current : [previous, current ?? ''].join('\n')
      if (saved === null && history) throw Error('Хранилище реакций временно не вернуло запись.')
      const next = saved ?? ''
      loaded = true
      if (next === history) return
      history = next
      if (accepted.length) {
        const lines = new Set(history.split('\n').map(line => line.trim()))
        accepted = accepted.filter(line => !lines.has(line))
      }
      try {
        sessionStorage.setItem(cacheKey, history)
        sessionStorage.setItem(acceptedKey, accepted.join('\n'))
      } catch {}
      records = readEvents([history, ...accepted].join('\n'))
      mounted.forEach((bar, id) => render(id, bar))
    } catch {
      if (history !== null) return
      mounted.forEach(bar => {
        const status = bar.querySelector('.fd-caatz-status')
        if (status) status.textContent = 'Реакции пока недоступны.'
      })
    } finally {
      reading = false
    }
  }

  async function save(id, index, bar) {
    if (pending || !loaded) return
    const status = bar.querySelector('.fd-caatz-status')
    const emojis = records.get(id) || new Map()
    const active = !emojis.get(index)?.has(user)
    if (active && (reactionPostAuthor(bar.closest('.post')) === Number(user) || ownReactionCount(emojis) >= 3)) return
    if (!window.ForumAPITicket) {
      status.textContent = 'Обновите страницу, чтобы поставить реакцию.'
      return
    }
    pending = true
    status.textContent = 'Сохраняю…'
    try {
      const event = [id, user, index, Number(active), crypto.randomUUID()].join(':')
      await api({
        method: 'storage.set', app_id: appId, key, token: window.ForumAPITicket,
        action: 'append', value: '\n' + event,
      })
      const prefix = [id, user, index, ''].join(':')
      accepted = [...accepted.filter(line => !line.startsWith(prefix)), event]
      try { sessionStorage.setItem(acceptedKey, accepted.join('\n')) } catch {}
      records = readEvents([history ?? '', ...accepted].join('\n'))
      if (active) {
        recent = [index, ...recent.filter(saved => saved !== index)].slice(0, 12)
        try { localStorage.setItem(recentKey, JSON.stringify(recent)) } catch {}
        void notifyCaatzReaction(bar.closest('.post'), index).catch(console.warn)
      }
      mounted.forEach((mountedBar, post) => render(post, mountedBar))
      if (active) {
        try { await addForumPlus(bar.closest('.post'), id) } catch {
          bar.querySelector('.fd-caatz-status').textContent = 'Смайлик сохранён. Плюс не подтверждён.'
        }
      }
    } catch {
      status.textContent = 'Форум пока не подтвердил реакцию. Попробуйте ещё раз.'
    } finally {
      pending = false
      void refresh()
    }
  }

  function mount() {
    for (const post of main.querySelectorAll('.post[id^="p"]')) {
      const id = postId.exec(post.id)?.[1]
      const existing = mounted.get(id)
      if (existing && post.contains(existing)) {
        const controls = existing.parentElement
        const vote = post.querySelector('.post-vote')
        const rating = post.querySelector('.post-rating')
        if (vote?.parentElement === controls.parentElement) controls.append(vote)
        if (rating?.parentElement === controls.parentElement) controls.append(rating)
        continue
      }
      const target = post.querySelector('.post-vote') || post.querySelector('.post-rating')
      if (!id || !target) continue
      const bar = create('div', 'fd-caatz-reactions')
      const controls = create('div', 'fd-caatz-controls')
      const rating = post.querySelector('.post-rating')
      const vote = post.querySelector('.post-vote')
      const anchor = rating || vote
      anchor.before(controls)
      controls.append(anchor, bar)
      if (vote && vote.parentElement === controls.parentElement) controls.append(vote)
      mounted.set(id, bar)
      render(id, bar)
    }
  }

  main.addEventListener('toggle', event => {
    if (!event.target.open || !event.target.closest('.fd-caatz-controls')) return
    main.querySelectorAll('.fd-caatz-controls details[open]').forEach(panel => {
      if (panel !== event.target) panel.open = false
    })
  }, true)
  document.addEventListener('click', event => {
    if (!event.target.closest?.('.fd-caatz-controls')) main.querySelectorAll('.fd-caatz-controls details[open]').forEach(panel => { panel.open = false })
  })
  mount()
  const ratingSelector = '.post-vote, .post-rating'
  new MutationObserver(changes => {
    if (changes.some(change => [...change.addedNodes].some(node =>
      node.nodeType === Node.ELEMENT_NODE && (node.matches(ratingSelector) || node.querySelector(ratingSelector))
    ))) mount()
  }).observe(main, { childList: true, subtree: true })
  void refresh()
  window.addEventListener('focus', refresh)
  window.setInterval(() => {
    if (!document.hidden && document.hasFocus() && !main.querySelector('.fd-caatz-controls details[open]')) void refresh()
  }, 30000)
  window.jQuery?.(document).on('pun_post', () => {
    mount()
    void refresh()
  })
}
