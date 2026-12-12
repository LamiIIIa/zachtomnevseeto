(() => {
  'use strict';
  const user = Number(window.UserID);
  if (user < 2 || !Number.isSafeInteger(user)) return;
  const api = 'https://akatski-forum-app.vercel.app/api/v1/post-stats';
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
    return !!anchor && report(document.getElementById(`p${anchor[1]}`));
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
    send({ topic, page, post: id }, matchesSubmission ? pending.since : null);
    return true;
  }

  async function send(payload, started) {
    for (const delay of [0, 1500, 5000]) {
      if (delay) await new Promise(resolve => setTimeout(resolve, delay));
      try {
        const response = await fetch(api, { method: 'POST', body: new URLSearchParams({ action: 'post', ...payload }), keepalive: true, signal: AbortSignal.timeout(22000) });
        if (response.ok) {
          if (pending?.since === started) {
            pending = null;
            try { sessionStorage.removeItem(key); } catch { /* The post was already confirmed. */ }
          }
          if (response.status === 200) {
            response.json().then(stats => window.AkatsukiPostProfile?.refreshOwn?.(stats)).catch(() => {});
          }
          return;
        }
        if (response.status < 500 && response.status !== 429) return;
      } catch { /* Try again while this tab is open. */ }
    }
  }
})();
