(() => {
  'use strict';
  const user = Number(window.UserID);
  if (user < 2 || !Number.isSafeInteger(user)) return;
  const group = Number(window.GroupID);
  const api = 'https://akatski-forum-app.vercel.app/api/v1/post-stats';
  const proxy = 'https://itinessity.alwaysdata.net/permanent-puzzles/api/post-stats';
  const key = 'akposts-pending-' + user;
  const allowed = new Set(['136', '137', '138', '141']);
  const section = new URL(document.querySelector('#pun-crumbs1 a[href*="viewforum.php"], #pun-crumbs2 a[href*="viewforum.php"]')?.href || location.href).searchParams.get('id');
  if (!allowed.has(section)) return;
  let pending;
  const reported = new Set();
  const topicRoot = document.querySelector('#pun-viewtopic [id^=topic_t]');
  try { pending = JSON.parse(sessionStorage.getItem(key)); } catch { /* Published posts can still be detected. */ }

  document.addEventListener('submit', event => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement) || !form.querySelector('textarea[name=req_message]') || event.submitter?.name === 'preview') return;
    const action = new URL(form.action, location.href);
    if (action.origin !== location.origin || action.pathname !== '/post.php') return;
    const seen = [...(topicRoot?.querySelectorAll('.post[id^=p]') || [])].map(post => Number(post.id.slice(1))).filter(Number.isSafeInteger);
    pending = { since: Date.now(), topic: action.searchParams.get('tid'), after: Math.max(0, ...seen) };
    try { sessionStorage.setItem(key, JSON.stringify(pending)); } catch { /* Navigation still proceeds. */ }
  }, true);

  if (!topicRoot) return;
  function reportAnchor() {
    const anchor = /^#p(\d+)$/.exec(location.hash);
    const post = anchor && document.getElementById(`p${anchor[1]}`);
    if (report(post)) return true;
    if (group === 1 && post && topicRoot.contains(post) && Number(post.dataset.userId) === user && !reported.has(anchor[1])) {
      reported.add(anchor[1]);
      void recoverOwn();
    }
    return false;
  }
  if (!reportAnchor()) {
    for (const post of [...topicRoot.querySelectorAll('.post[id^=p]')].reverse()) if (report(post)) break;
  }
  window.addEventListener('hashchange', reportAnchor);
  new MutationObserver(records => {
    for (const record of records) for (const node of record.addedNodes) {
      if (node.nodeType !== Node.ELEMENT_NODE) continue;
      if (node.matches('.post[id^=p]')) report(node);
      node.querySelectorAll('.post[id^=p]').forEach(report);
    }
  }).observe(topicRoot, { childList: true, subtree: true });

  function report(post) {
    if (!post || !topicRoot.contains(post)) return false;
    const id = /^p(\d+)$/.exec(post.id)?.[1];
    const query = new URLSearchParams(location.search);
    const topic = query.get('id') || /^topic_t(\d+)$/.exec(topicRoot?.id || '')?.[1];
    const activePage = document.querySelector('.pagelink strong,.pagination [aria-current=page]')?.textContent.trim();
    const page = query.get('p') || (/^\d+$/.test(activePage || '') ? activePage : '1');
    if (!id || !/^\d+$/.test(topic || '') || Number(post.dataset.userId) !== user || reported.has(id)) return false;
    const at = Number(post.dataset.posted) * 1000;
    const now = Date.now();
    const matchesSubmission = pending && now - pending.since < 86400000 && (!pending.topic || topic === pending.topic) && at >= pending.since - 120000 && Number(id) > pending.after;
    // AJAX replies can be rendered without a native submit event or a redirect.
    if (!at || (!matchesSubmission && (at < now - 600000 || at > now + 60000))) return false;
    reported.add(id);
    send({ topic, page, post: id }, matchesSubmission ? pending.since : null, post, at);
    return true;
  }

  function isGameReply(post) {
    const number = Number(post.querySelector('h3 strong')?.textContent);
    const content = post.querySelector('.post-content')?.cloneNode(true);
    if (!Number.isInteger(number) || number <= 1 || !content) return false;
    content.querySelectorAll('script,style,.signature,.post-sig').forEach(node => node.remove());
    content.querySelectorAll('br').forEach(node => node.replaceWith(' '));
    content.querySelectorAll('p,div,li,tr,blockquote').forEach(node => node.append(' '));
    return Array.from(content.textContent.replace(/\s+/g, ' ').trim()).length >= 500;
  }

  function withWriter(update) {
    if (window.AkatsukiPostProfile) return update(window.AkatsukiPostProfile);
    document.addEventListener('akposts:writer-ready', () => update(window.AkatsukiPostProfile), { once: true });
  }

  async function recoverOwn() {
    try {
      const response = await fetch(`${api}?user=${user}`, { signal: AbortSignal.timeout(6000) });
      if (!response.ok) return;
      const stats = await response.json();
      withWriter(writer => writer.refreshOwn(stats));
    } catch { /* A later visit can apply the confirmed server revision. */ }
  }

  async function send(payload, started, post, at) {
    if ([1, 2].includes(group) && isGameReply(post)) {
      await withWriter(writer => writer.recordOwn(payload.post, at));
    }
    for (const [endpoint, timeout] of [[api, 4500], [proxy, 12000]]) {
      try {
        const response = await fetch(endpoint, { method: 'POST', body: new URLSearchParams({ action: 'post', ...payload }), keepalive: true, signal: AbortSignal.timeout(timeout) });
        if (response.ok) {
          if (pending?.since === started) {
            pending = null;
            try { sessionStorage.removeItem(key); } catch { /* The post was already confirmed. */ }
          }
          if (response.status === 200) {
            response.json().then(stats => withWriter(writer => writer.refreshOwn(stats))).catch(() => {});
          }
          return;
        }
      } catch { /* Continue to the proxy or leave the post for server reconciliation. */ }
    }
  }
})();
