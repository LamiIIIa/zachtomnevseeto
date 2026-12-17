/* Quote avatars, adapted from Alex_63's MyBB.ru V2.1.8. */
(function () {
  'use strict';

  const fallback = 'https://forum.mybb.ru/files/0000/14/1c/20038.jpg';
  const profiles = new Map();

  function imageUrl(value) {
    if (typeof value !== 'string' || !value.trim()) return '';
    try {
      const url = new URL(value, location.href);
      if (url.origin === location.origin && url.pathname.startsWith('/img/avatars/')) url.hostname = 'forumavatars.ru';
      if (url.protocol !== 'https:' && url.protocol !== 'http:') return '';
      if (location.protocol === 'https:') url.protocol = 'https:';
      return url.href;
    } catch (_) { return ''; }
  }

  function postAuthor(post) {
    const author = post?.querySelector('.pa-author');
    if (!author) return null;
    const nameNode = (author.querySelector('a') || author).cloneNode(true);
    nameNode.querySelectorAll('.acchide, br').forEach(node => node.remove());
    const profile = author.querySelector('a[href*="profile.php"]') || post.querySelector('.pl-email a[href*="profile.php"]');
    const user = post.dataset.userId || profile?.href.match(/[?&]id=(\d+)/)?.[1] || '';
    const image = post.querySelector('.pa-avatar img');
    const masked = !!author.closest('.hv-mask');
    const src = image?.getAttribute('src');
    const avatar = imageUrl(masked ? src : image?.dataset.original || image?.dataset.src || src);
    return { name: nameNode.textContent.trim(), user, avatar, masked };
  }

  window.forumQuoteAuthor = function (post) {
    const author = postAuthor(post);
    const id = post?.id.match(/^p(\d+)$/)?.[1];
    if (!id || !author?.name) return '';
    const name = author.name.replace(/["\[\]\r\n]/g, ' ').trim();
    if (!name) return '';
    const avatar = author.masked && author.avatar ? '|' + encodeURIComponent(author.avatar) : '';
    return name + ',#p' + id + (author.user ? ',' + author.user : '') + avatar;
  };

  function parseCitation(value) {
    const label = value.trim().replace(/\s+написал(?:\(а\)|а)?\s*:\s*$/i, '');
    const numeric = /^(\d+),(\d+)$/.exec(label);
    if (numeric) return { id: numeric[1], user: numeric[2], name: '' };
    const named = /^(.*),#p(\d+)(?:,(\d+))?(?:\|(.+))?$/.exec(label);
    if (named) {
      let avatar = '';
      try { avatar = imageUrl(decodeURIComponent(named[4] || '')); } catch (_) {}
      return { name: named[1], id: named[2], user: named[3], avatar };
    }
    const legacy = /^(?:#p(\d+),(.*?)|(.*?),(https?:\/\/[^|]+))(?:\|(.+))?$/.exec(label);
    if (legacy) {
      const avatar = legacy[5] ? imageUrl(/^https?:\/\//i.test(legacy[5]) ? legacy[5] : '/img/avatars/' + legacy[5]) : '';
      return { id: legacy[1], name: legacy[2] || legacy[3], href: imageUrl(legacy[4]), avatar };
    }
    return { name: /,undefined$/.test(label) ? 'Гость' : label };
  }

  function visibleAvatarByName(name) {
    const avatars = new Set();
    for (const post of document.querySelectorAll('.post[id^="p"]')) {
      const author = postAuthor(post);
      if (author?.name === name && author.avatar) avatars.add(author.avatar);
    }
    return avatars.size === 1 ? avatars.values().next().value : '';
  }

  function render(cite, quote, info, profile) {
    const post = info.id && document.getElementById('p' + info.id);
    const author = postAuthor(post);
    const name = (author?.masked ? author.name : '') || info.name || author?.name || profile?.username || 'Автор сообщения';
    const avatar = (author?.masked ? author.avatar : '') || info.avatar || author?.avatar || imageUrl(profile?.avatar) || (!info.id && info.name ? visibleAvatarByName(info.name) : '') || fallback;
    const signature = JSON.stringify([name, avatar, info.id, info.href, !!post]);
    if (cite.dataset.quoteAvatar === signature) return;
    cite.dataset.quoteAvatar = signature;
    const avatarBox = document.createElement('span');
    avatarBox.className = 'author-avatar';
    const image = document.createElement('img');
    image.src = avatar;
    image.alt = image.title = name;
    const alternative = imageUrl(profile?.avatar);
    image.addEventListener('error', function () {
      if (image.src === fallback) return;
      image.src = alternative && image.src !== alternative && image.src === avatar ? alternative : fallback;
    });
    avatarBox.append(image);
    const prefix = document.createElement('span');
    prefix.className = 'qcn';
    prefix.textContent = 'Сообщение от';
    const authorName = document.createElement('span');
    authorName.className = 'qc-uname';
    authorName.textContent = name;
    cite.replaceChildren(avatarBox, prefix, '\u00a0', authorName);
    const href = info.id ? (post ? '#p' + info.id : '/viewtopic.php?pid=' + info.id + '#p' + info.id) : info.href;
    if (href) {
      const link = document.createElement('a');
      link.className = 'qc-post-link';
      link.href = href;
      link.title = 'Перейти к сообщению';
      const iconUrl = imageUrl(window.QuoteImg);
      if (iconUrl) {
        const icon = document.createElement('img');
        icon.src = iconUrl;
        icon.alt = link.title;
        link.append(icon);
      } else link.textContent = '↗';
      const linkBox = document.createElement('span');
      linkBox.className = 'qc-post-link';
      linkBox.append(link);
      cite.append('\u00a0', linkBox);
    }
    quote.classList.add('with-avatar');
    if (document.getElementById('pun-messages') && !href) {
      quote.classList.remove('with-avatar');
      avatarBox.remove();
    }
  }

  window.setLinkAndAva = function (selector) {
    const unresolved = [];
    const scope = selector || (document.querySelector('#pun-post,#pun-edit') ? '#post-preview,.post' : document.getElementById('pun-delete') ? '.container .fs-box' : '.post');
    document.querySelectorAll(':is(' + scope + ') .quote-box > cite').forEach(cite => {
      const raw = cite.dataset.quoteSource || cite.textContent.trim();
      if (!raw || /^(?:HTML\+? написал|Скрытый\sтекст)/i.test(raw)) return;
      cite.dataset.quoteSource = raw;
      const info = parseCitation(raw);
      const quote = cite.parentElement;
      const author = info.id && postAuthor(document.getElementById('p' + info.id));
      const profile = profiles.get(info.user);
      if (info.user && !profile && (!(info.name || author?.name) || !(info.avatar || author?.avatar))) unresolved.push({ cite, quote, info });
      if (info.name || author?.name || profile || !info.user) render(cite, quote, info, profile);
    });
    const showCitations = () => document.getElementById('Hide_qCite')?.remove();
    if (!unresolved.length) { showCitations(); return; }
    const ids = [...new Set(unresolved.map(item => item.info.user))].join(',');
    $.get('/api.php', {method:'users.get',user_id:ids,fields:'user_id,username,avatar'}, function (data) {
      Object.values(data?.response?.users || {}).forEach(user => profiles.set(String(user.user_id), user));
    }, 'json').always(function () {
      unresolved.forEach(({cite, quote, info}) => render(cite, quote, info, profiles.get(info.user)));
      showCitations();
    });
  };

  function prepareQuoteButtons() {
    document.querySelectorAll('.post .pl-quote > a[href^="javascript:quote"]').forEach(link => {
      link.classList.add('with-ava');
    });
  }
  function initQuotes() {
    prepareQuoteButtons();
    window.setLinkAndAva();
  }
  if (window.forumDeferredExtras) window.forumDeferredExtras.onReady(initQuotes);
  else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initQuotes, {once:true});
  else initQuotes();
  window.jQuery?.(document).on('pun_post', prepareQuoteButtons);

  document.addEventListener('forum-profile-masks:ready', function () { window.setLinkAndAva(); });

  document.addEventListener('click', function (event) {
    const link = event.target.closest?.('.pl-quote > a[href^="javascript:quote"]');
    if (!link || event.defaultPrevented || typeof window.quote !== 'function') return;
    const post = link.closest('.post[id^="p"]');
    const author = window.forumQuoteAuthor(post);
    if (!author) return;
    event.preventDefault();
    window.quote(author, Number(post.id.slice(1)));
  });
})();
