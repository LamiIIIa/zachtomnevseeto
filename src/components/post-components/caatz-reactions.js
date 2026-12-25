import caatz from './caatz.json'

const appId = '16777213'
const postId = /^p([1-9]\d*)$/

async function api(params) {
  const response = await fetch('/api.php', {
    method: 'POST',
    credentials: 'same-origin',
    cache: 'no-store',
    signal: AbortSignal.timeout(12000),
    body: new URLSearchParams({ format: 'json', charset: 'utf-8', ...params }),
  })
  const data = await response.json()
  if (params.method === 'storage.get' && String(data.error?.code) === '404') return {}
  if (!response.ok || !data.response) throw new Error('Хранилище реакций недоступно.')
  return data.response
}

function readEvents(raw) {
  const posts = new Map()
  for (const line of raw.split('\n')) {
    const match = /^([1-9]\d*):([2-9]|[1-9]\d+):(\d+):([01])$/.exec(line)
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
  if (location.hostname !== 'zachtomnewseeto.mybb.ru' || !main || main.dataset.caatzReady) return
  topicId ??= main.querySelector('[id^="topic_t"]')?.id.slice(7)
  if (!/^[1-9]\d*$/.test(String(topicId))) return
  main.dataset.caatzReady = 'true'
  const key = 'fd_caatz_reactions_v1_' + topicId
  const user = Number(window.UserID) > 1 ? String(window.UserID) : ''
  const mounted = new Map()
  let records = new Map()
  let pending = true

  function render(id, bar) {
    const emojis = records.get(id) || new Map()
    bar.replaceChildren()
    for (const [index, users] of emojis) {
      const { panel, title } = togglePanel('fd-caatz-chip', '')
      title.append(smile(index), String(users.size))
      title.setAttribute('aria-label', 'Кто поставил реакцию Caatz ' + (index + 1))
      if (users.has(user)) title.classList.add('fd-caatz-mine')
      const list = create('div', 'fd-caatz-popover fd-caatz-people', 'Загрузка…')
      panel.append(list)
      panel.addEventListener('toggle', () => { if (panel.open) void showUsers(list, users) }, { once: true })
      bar.append(panel)
    }
    if (!user) return
    const { panel, title } = togglePanel('fd-caatz-picker', '☺')
    title.setAttribute('aria-label', 'Добавить реакцию Caatz')
    const grid = create('div', 'fd-caatz-popover fd-caatz-grid')
    panel.append(grid)
    panel.addEventListener('toggle', () => {
      if (!panel.open || grid.children.length) return
      caatz.forEach((_, index) => {
        const choice = create('button')
        choice.type = 'button'
        choice.setAttribute('aria-label', 'Caatz ' + (index + 1))
        choice.setAttribute('aria-pressed', String(emojis.get(index)?.has(user) || false))
        choice.append(smile(index))
        choice.addEventListener('click', () => void save(id, index, bar))
        grid.append(choice)
      })
    })
    const status = create('span', 'fd-caatz-status')
    status.setAttribute('role', 'status')
    bar.append(panel, status)
  }

  async function refresh() {
    const { storage } = await api({ method: 'storage.get', app_id: appId, key })
    records = readEvents(storage?.data?.[key] || '')
    mounted.forEach((bar, id) => render(id, bar))
  }

  async function save(id, index, bar) {
    if (pending) return
    const status = bar.querySelector('.fd-caatz-status')
    const emojis = records.get(id) || new Map()
    const active = !emojis.get(index)?.has(user)
    if (active && [...emojis.values()].filter(users => users.has(user)).length >= 3) {
      status.textContent = 'До трёх реакций на сообщение.'
      return
    }
    if (!window.ForumAPITicket) {
      status.textContent = 'Обновите страницу, чтобы поставить реакцию.'
      return
    }
    pending = true
    status.textContent = 'Сохраняю…'
    try {
      await api({
        method: 'storage.set', app_id: appId, key, action: 'append', token: window.ForumAPITicket,
        value: '\n' + [id, user, index, Number(active)].join(':'),
      })
      await refresh()
    } catch {
      status.textContent = 'Не удалось подтвердить реакцию. Обновите страницу.'
    } finally {
      pending = false
    }
  }

  function mount() {
    for (const post of main.querySelectorAll('.post[id^="p"]')) {
      const id = postId.exec(post.id)?.[1]
      const target = post.querySelector('.post-vote') || post.querySelector('.post-rating')
      if (!id || !target || mounted.get(id)?.isConnected) continue
      const bar = create('div', 'fd-caatz-reactions')
      target.after(bar)
      mounted.set(id, bar)
      render(id, bar)
    }
  }

  main.addEventListener('toggle', event => {
    if (!event.target.open || !event.target.closest('.fd-caatz-reactions')) return
    main.querySelectorAll('.fd-caatz-reactions details[open]').forEach(panel => {
      if (panel !== event.target) panel.open = false
    })
  }, true)
  document.addEventListener('click', event => {
    if (!event.target.closest?.('.fd-caatz-reactions')) main.querySelectorAll('.fd-caatz-reactions details[open]').forEach(panel => { panel.open = false })
  })
  mount()
  void refresh().then(() => { pending = false }).catch(() => {
    mounted.forEach(bar => {
      const status = bar.querySelector('.fd-caatz-status')
      if (status) status.textContent = 'Реакции пока недоступны.'
    })
  })
  window.jQuery?.(document).on('pun_post', mount)
}
