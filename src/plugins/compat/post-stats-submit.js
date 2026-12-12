(() => {
  'use strict';
  const user = Number(window.UserID);
  if (user < 2 || !Number.isSafeInteger(user)) return;
  const api = 'https://akatski-forum-app.vercel.app/api/v1/post-stats';
  const key = 'akposts-pending-' + user;
  const allowed = new Set(['136', '137', '138', '141']);
  const section = new URL(document.querySelector('#pun-crumbs1 a[href*="viewforum.php"]')?.href || location.href).searchParams.get('id');
  let pending, observer, observationTimer;
  const reported = new Set();
  const topicRoot = document.querySelector('#pun-viewtopic [id^=topic_t]');
  try { pending = JSON.parse(sessionStorage.getItem(key)); } catch { return; }

  document.addEventListener('submit', event => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement) || !form.querySelector('textarea[name=req_message]') || event.submitter?.name === 'preview') return;
    const action = new URL(form.action, location.href);
    if (action.origin !== location.origin || action.pathname !== '/post.php' || !allowed.has(section)) return;
    const seen = [...(topicRoot?.querySelectorAll('.post[id^=p]') || [])].map(post => Number(post.id.slice(1))).filter(Number.isSafeInteger);
    pending = { since: Date.now(), topic: action.searchParams.get('tid'), after: Math.max(0, ...seen) };
    try { sessionStorage.setItem(key, JSON.stringify(pending)); } catch { /* Navigation still proceeds. */ }
    if (topicRoot) {
      observer?.disconnect();
      clearTimeout(observationTimer);
      observer = new MutationObserver(() => {
        for (const post of [...topicRoot.querySelectorAll('.post[id^=p]')].reverse()) if (report(post)) break;
      });
      observer.observe(topicRoot, { childList: true, subtree: true });
      observationTimer = setTimeout(() => observer.disconnect(), 120000);
    }
  }, true);

  const anchor = /^#p(\d+)$/.exec(location.hash);
  if (anchor) report(document.getElementById(`p${anchor[1]}`));

  function report(post) {
    if (!pending || Date.now() - pending.since > 86400000 || !post || !allowed.has(section)) return false;
    const id = /^p(\d+)$/.exec(post.id)?.[1];
    const query = new URLSearchParams(location.search);
    const topic = query.get('id') || /^topic_t(\d+)$/.exec(topicRoot?.id || '')?.[1];
    const activePage = document.querySelector('.pagelink strong,.pagination [aria-current=page]')?.textContent.trim();
    const page = query.get('p') || (/^\d+$/.test(activePage || '') ? activePage : '1');
    if (!id || !/^\d+$/.test(topic || '') || (pending.topic && topic !== pending.topic) || Number(post.dataset.userId) !== user) return false;
    const at = Number(post.dataset.posted) * 1000;
    if (!at || at < pending.since - 120000 || Number(id) <= pending.after || reported.has(id)) return false;
    reported.add(id);
    observer?.disconnect();
    clearTimeout(observationTimer);
    send({ topic, page, post: id }, pending.since);
    return true;
  }

  async function send(payload, started) {
    for (const delay of [0, 1500, 5000]) {
      if (delay) await new Promise(resolve => setTimeout(resolve, delay));
      try {
        const response = await fetch(api, { method: 'POST', body: new URLSearchParams({ action: 'post', ...payload }), keepalive: true, signal: AbortSignal.timeout(22000) });
        if (response.ok) {
          if (pending?.since === started) { pending = null; sessionStorage.removeItem(key); }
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
