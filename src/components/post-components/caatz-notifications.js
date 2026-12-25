import { forumConfig } from '../../config/forum.js'
import { smilies as caatz, smileName } from './reaction-smilies.js'

const type = 'caatz_reaction'
const smileSelector = '.fd-caatz-notification-smile'
const registered = new WeakSet()
let previewObserver

function renderSmile(element) {
  const value = element.textContent.trim()
  if (!/^\d+$/.test(value) || !caatz[Number(value)]) return
  const image = document.createElement('img')
  image.src = caatz[Number(value)]
  image.alt = smileName(Number(value))
  image.width = 24
  image.height = 24
  image.loading = 'lazy'
  element.replaceChildren(image)
}

function register() {
  const service = window.notifications
  if (typeof service?.addTemplate !== 'function' || typeof service.add !== 'function') return null
  if (!registered.has(service)) {
    service.addTemplate(type, {
      title: 'Новая реакция Caatz',
      url: '/viewtopic.php?pid={ID}#p{ID}',
      html: '<span><a href="/profile.php?id={USER_ID}">{USERNAME}</a> отреагировал(а) на '
        + '<a href="/viewtopic.php?pid={ID}#p{ID}">ваше сообщение</a> '
        + '<span class="fd-caatz-notification-smile">{CAATZ_INDEX}</span></span>',
      description: 'Оповещать о новых реакциях Caatz на ваши сообщения.',
    })
    registered.add(service)
  }
  if (!previewObserver && document.body) {
    document.querySelectorAll(smileSelector).forEach(renderSmile)
    previewObserver = new MutationObserver(changes => {
      for (const change of changes) for (const node of change.addedNodes) {
        if (node.nodeType !== Node.ELEMENT_NODE) continue
        if (node.matches(smileSelector)) renderSmile(node)
        else node.querySelectorAll(smileSelector).forEach(renderSmile)
      }
    })
    previewObserver.observe(document.body, { childList: true, subtree: true })
  }
  return service
}

export function initCaatzNotifications() {
  if (location.origin !== forumConfig.primaryOrigin) return
  register()
  window.addEventListener('load', register, { once: true })
  document.addEventListener('forum-extras:ready', register)
}

export function reactionPostAuthor(post) {
  const author = post?.querySelector('.pa-author a[href*="profile.php?id="], .pl-profile a[href*="profile.php?id="]')
  return Number(post?.dataset.userId || author?.getAttribute('href')?.match(/[?&]id=(\d+)/)?.[1])
}

export async function notifyCaatzReaction(post, index) {
  if (location.origin !== forumConfig.primaryOrigin || !post || !caatz[index]) return
  const recipient = reactionPostAuthor(post)
  const sender = Number(window.UserID)
  if (!Number.isSafeInteger(recipient) || recipient <= 1 || !Number.isSafeInteger(sender) || sender <= 1 || recipient === sender) return
  const id = /^p([1-9]\d*)$/.exec(post.id)?.[1]
  if (!id) return
  const service = register()
  if (!service || service.subscription === false) return
  await service.add(recipient, type, {
    user_id: sender,
    username: String(window.UserLogin || ''),
    avatar: String(window.UserAvatar || ''),
    id: Number(id),
    caatz_index: String(index),
  })
}
