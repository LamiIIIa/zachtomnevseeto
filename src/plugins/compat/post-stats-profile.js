(() => {
  'use strict';
  if (window.AkatsukiPostProfile) return;
  const nativeField = 'form[fld5]';
  const ownId = Number(window.UserID);
  const renderers = new WeakMap();
  let tipId = 0;
  let ownSync;
  let ownSyncRequested = false;

  function validStats(data) {
    return !!data?.months?.[data.current] && /^\d{4}-\d{2}$/.test(data.current);
  }

  const fieldSelector = '.pa-fld5, #pa-fld5';
  const forumDate = new Intl.DateTimeFormat('en-CA', {timeZone:'Europe/Moscow', year:'numeric', month:'2-digit', day:'2-digit'});
  function weekOf(day) {
    const monday = new Date(day + 'T12:00:00Z');
    monday.setUTCDate(monday.getUTCDate() - (monday.getUTCDay() + 6) % 7);
    return monday.toISOString().slice(0, 10);
  }

  function unsynced(summary, local) {
    const now = Date.now();
    const counted = new Set(summary.recentPostIds);
    return Object.fromEntries(Object.entries(local || {}).filter(([id, at]) =>
      /^\d+$/.test(id) && Number.isSafeInteger(at) && at > 0 && at <= now + 60000 &&
      !counted.has(id) && at >= (summary.cutoffs?.[forumDate.format(new Date(at)).slice(0, 7)] || 0)));
  }

  function displayStats(value) {
    const today = forumDate.format(new Date());
    const current = today.slice(0, 7), monday = weekOf(today);
    let total = value.total, week = value.weekOf === monday ? value.week : 0;
    const months = {[current]:{total:0}, ...value.months};
    for (const at of Object.values(unsynced(value, value.localPosts))) {
      const day = forumDate.format(new Date(at)), month = day.slice(0, 7);
      months[month] = {...months[month], total:(months[month]?.total || 0) + 1};
      total++;
      if (weekOf(day) === monday) week++;
    }
    return {...value, current, week, total, months};
  }

  function fieldStats(root) {
    const text = root?.querySelector(fieldSelector)?.textContent || '';
    const start = text.indexOf('{'), end = text.lastIndexOf('}');
    if (start < 0 || end < start) return;
    try {
      const value = JSON.parse(text.slice(start, end + 1));
      if (value.v === 1 && validStats(value) && Number.isSafeInteger(value.total)) return displayStats(value);
    } catch { /* Empty or invalid fields do not provide statistics. */ }
  }

  async function readOwnForm(url) {
    const response = await fetch(url, { credentials: 'same-origin', cache: 'no-store', signal: AbortSignal.timeout(8000) });
    const charset = response.headers.get('content-type')?.match(/charset\s*=\s*["']?([\w-]+)/i)?.[1] || document.characterSet;
    const decoded = new TextDecoder(charset).decode(await response.arrayBuffer());
    const field = new DOMParser().parseFromString(decoded, 'text/html').querySelector(`textarea[name="${nativeField}"]`);
    const form = field?.form;
    if (!response.ok || !form?.querySelector('[name=form_sent]')) throw new Error('Профиль не открыл форму fld5.');
    const target = new URL(form.getAttribute('action') || url, location.origin);
    if (target.origin !== location.origin || target.pathname !== '/profile.php' || target.searchParams.get('section') !== 'fields' || Number(target.searchParams.get('id')) !== ownId) {
      throw new Error('Форма fld5 не относится к текущему профилю.');
    }
    return { field, form, target, charset };
  }

  function encodeForm(entries, charset) {
    if (/^utf-?8$/i.test(charset)) return new URLSearchParams(entries).toString();
    const decoder = new TextDecoder(charset);
    const bytes = new Map(Array.from({ length: 256 }, (_, byte) => [decoder.decode(Uint8Array.of(byte)), byte]));
    const encode = value => Array.from(value, char => {
      if (char === ' ') return '+';
      if (/^[A-Za-z\d*._-]$/.test(char)) return char;
      const byte = bytes.get(char);
      if (byte === undefined) throw new Error('Содержимое поля не поддерживается кодировкой форума.');
      return '%' + byte.toString(16).padStart(2, '0').toUpperCase();
    }).join('');
    return [...entries].map(([name, value]) => `${encode(name)}=${encode(value)}`).join('&');
  }

  async function updateOwnProfile(update) {
    const url = `/profile.php?section=fields&id=${ownId}`;
    const { field, form, target, charset } = await readOwnForm(url);
    let prior;
    if (field.value) {
      prior = JSON.parse(field.value);
      if (prior?.v !== 1 || !prior.months || !Number.isSafeInteger(prior.total)) throw new Error('В fld5 есть данные другого формата.');
    }
    const summary = update(prior);
    if (!summary) return;
    const value = JSON.stringify(summary);
    if (field.value === value) return summary;
    field.value = value;
    const entries = new FormData(form);
    entries.set('update', form.querySelector('[name=update]')?.value || '1');
    const response = await fetch(target, { method: 'POST', credentials: 'same-origin', cache: 'no-store', referrer: target.href, referrerPolicy: 'same-origin', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: encodeForm(entries, charset), signal: AbortSignal.timeout(12000) });
    if (!response.ok || (await readOwnForm(url)).field.value !== value) throw new Error('Форум не подтвердил запись в fld5.');
    return summary;
  }

  function syncOwn(update) {
    if (![1, 2].includes(Number(window.GroupID)) || !Number.isSafeInteger(ownId) || ownId < 2) return;
    const syncLatest = () => updateOwnProfile(update);
    ownSync = Promise.resolve(ownSync).then(() => navigator.locks ? navigator.locks.request('akposts-fld5-' + ownId, syncLatest) : syncLatest()).catch(error => {
      document.documentElement.dataset.akpostsOwnSync = 'error';
      console.warn('[Постосчиталка] Не удалось обновить своё поле fld5.', error.message);
    });
    return ownSync;
  }

  function renderOwn(stats) {
    for (const wrap of document.querySelectorAll(`.akposts-count-wrap[data-user="${ownId}"]`)) {
      renderers.get(wrap)?.(displayStats(stats));
    }
  }

  async function refreshOwn(stats, restoringHistory = false) {
    if (!validStats(stats) || !Number.isSafeInteger(ownId) || ownId < 2) return;
    if (!stats.profilePending && !restoringHistory) return;
    const {profilePending, ...summary} = stats;
    const saved = await syncOwn(prior => {
      if ((prior?.revision || 0) > summary.revision) return prior;
      const localPosts = unsynced(summary, prior?.localPosts);
      return Object.keys(localPosts).length ? {...summary, localPosts} : summary;
    });
    if (saved) renderOwn(saved);
    return saved;
  }

  function syncOwnFromServer(missingHistory = false) {
    if (Number(window.GroupID) !== 1 || !Number.isSafeInteger(ownId) || ownId < 2 || ownSyncRequested ||
        document.querySelector(`textarea[name="${nativeField}"]`)) return;
    const key = `akposts-own-sync-${ownId}`;
    try {
      if (!missingHistory && Date.now() - Number(sessionStorage.getItem(key)) < 600000) return;
    } catch { /* The check can still run without browser storage. */ }
    ownSyncRequested = true;
    const endpoint = `https://akatski-forum-app.vercel.app/api/v1/post-stats?user=${ownId}`;
    void (async () => {
      try {
        const response = await fetch(endpoint, { signal: AbortSignal.timeout(8000) });
        if (!response.ok) return;
        const summary = await response.json();
        if (summary.total > 0 && await refreshOwn(summary, true)) sessionStorage.setItem(key, String(Date.now()));
      } catch { /* The native field remains available while the server is unreachable. */ }
    })();
  }

  async function recordOwn(id, at) {
    const saved = await syncOwn(prior => {
      const current = forumDate.format(new Date()).slice(0, 7);
      const base = prior || {v:1,revision:0,current,total:0,week:0,months:{[current]:{total:0}}};
      const localPosts = unsynced(base, {...base.localPosts, [id]:at});
      return Object.keys(localPosts).length ? {...base, localPosts} : base;
    });
    if (saved) renderOwn(saved);
  }

  window.AkatsukiPostProfile = { refreshOwn, recordOwn };
  document.dispatchEvent(new Event('akposts:writer-ready'));

  const number = value => Number.isSafeInteger(value) && value >= 0 ? value : 0;
  const monthName = new Intl.DateTimeFormat('ru', { month: 'long', timeZone: 'UTC' });
  const dateName = new Intl.DateTimeFormat('ru', { day: 'numeric', month: 'long', timeZone: 'UTC' });
  const date = value => new Date(`${value}T12:00:00Z`);

  function mountCounter(row, count, user, stats) {
    const messages = count.data.trim();
    const id = `akposts-tip-${++tipId}`;
    const wrap = document.createElement('span');
    wrap.className = 'akposts-count-wrap';
    wrap.dataset.user = user;
    wrap.innerHTML = `<button type="button" class="akposts-counter" aria-haspopup="dialog" aria-describedby="${id}"></button>
      <span class="akposts-tip" id="${id}" role="tooltip"><span>Постов за неделю <b></b></span><span>Постов за месяц <b></b></span></span>`;
    const counter = wrap.querySelector('button');
    const [weekCount, monthCount] = wrap.querySelectorAll('b');
    let latest;
    function render(value, pending = false) {
      latest = value;
      const tip = wrap.querySelector('.akposts-tip');
      counter.disabled = !value;
      tip.hidden = !value;
      if (!value) {
        counter.textContent = `${messages}/${pending ? '…' : '—'}`;
        counter.setAttribute('aria-label', pending ? 'Загрузка статистики постов' : 'Статистика постов временно недоступна');
        return;
      }
      counter.textContent = `${messages}/${number(value.total)}`;
      counter.setAttribute('aria-label', `Сообщений ${messages}, постов ${number(value.total)}. Открыть статистику постов`);
      weekCount.textContent = number(value.week);
      monthCount.textContent = number(value.months[value.current]?.total);
    }
    renderers.set(wrap, render);
    render(stats, true);
    counter.addEventListener('click', () => { if (latest) showHistory(row, latest); });
    row.replaceChild(wrap, count);
    return render;
  }

  function showHistory(row, stats) {
    if (document.querySelector('.akposts-history[open]')) return;
    const period = Object.keys(stats.months).filter(key => /^\d{4}-(0[1-9]|1[0-2])$/.test(key)).sort().reverse();
    const years = [...new Set(period.map(key => key.slice(0, 4)))];
    const dialog = document.createElement('dialog');
    dialog.className = 'akposts-history';
    dialog.setAttribute('aria-labelledby', 'akposts-title');
    dialog.innerHTML = `<header><div><h2 id="akposts-title">Статистика постов</h2><span>Всего постов: ${number(stats.total)}</span></div><form method="dialog"><button aria-label="Закрыть" autofocus>×</button></form></header>
      <div class="akposts-body"><div class="akposts-years" role="tablist" aria-label="Год"></div><div id="akposts-year-panel" role="tabpanel"><label>Месяц <select></select></label><div class="akposts-breakdown" aria-live="polite"></div></div></div>`;
    (row.closest('.punbb') || document.body).append(dialog);
    const tabs = dialog.querySelector('.akposts-years');
    const panel = dialog.querySelector('#akposts-year-panel');
    const select = panel.querySelector('select');
    const breakdown = panel.querySelector('.akposts-breakdown');

    function renderMonth() {
      const month = select.value;
      const record = stats.months[month];
      const first = `${month}-01`;
      const last = new Date(Date.UTC(+month.slice(0, 4), +month.slice(5), 0)).toISOString().slice(0, 10);
      const weeks = Object.entries(record.weeks || {}).filter(([key]) => /^\d{4}-\d{2}-\d{2}$/.test(key) && Number.isFinite(+date(key)));
      const rows = weeks.sort(([a], [b]) => a.localeCompare(b)).map(([key, quantity]) => {
        const end = date(key);
        end.setUTCDate(end.getUTCDate() + 6);
        const from = dateName.format(date(key < first ? first : key));
        const to = dateName.format(end > date(last) ? date(last) : end);
        return `<div><dt>${from === to ? from : `${from} — ${to}`}</dt><dd>${number(quantity)}</dd></div>`;
      }).join('');
      const note = month === stats.current ? 'Текущий месяц' : 'Предварительный итог. Разбивка появится после обновления пользователей.';
      breakdown.innerHTML = `<div class="akposts-month-total">Постов за месяц <b>${number(record.total)}</b></div>${record.weeks && rows ? `<dl>${rows}</dl>` : `<p>${record.weeks ? 'В этом месяце нет зачтённых постов.' : note}</p>`}`;
    }

    function renderYear(year, focus = false) {
      tabs.innerHTML = years.map(value => `<button type="button" id="akposts-year-${value}" role="tab" data-year="${value}" aria-controls="akposts-year-panel" aria-selected="${value === year}" tabindex="${value === year ? 0 : -1}">${value}</button>`).join('');
      panel.setAttribute('aria-labelledby', `akposts-year-${year}`);
      select.replaceChildren(...period.filter(month => month.startsWith(year)).map(month => new Option(monthName.format(date(`${month}-01`)), month)));
      renderMonth();
      if (focus) tabs.querySelector('[aria-selected=true]').focus();
    }

    tabs.addEventListener('click', event => { if (event.target.dataset.year) renderYear(event.target.dataset.year, true); });
    tabs.addEventListener('keydown', event => {
      if (!['Home', 'End', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      const index = years.indexOf(event.target.dataset.year);
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? years.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + years.length) % years.length;
      renderYear(years[next], true);
    });
    select.addEventListener('change', renderMonth);
    dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    renderYear(stats.current.slice(0, 4));
    dialog.showModal();
  }

  function loadCounter(row, user, stats) {
    if (!row || !Number.isSafeInteger(user) || user < 2 || row.querySelector('.akposts-counter')) return;
    const count = [...row.childNodes].find(node => node.nodeType === Node.TEXT_NODE && /^\s*\d+\s*$/.test(node.data));
    if (count) {
      const render=mountCounter(row, count, user, stats);
      if (!stats) render(null);
      if (user === ownId && !Object.keys(stats?.months || {}).some(month => month < stats.current)) syncOwnFromServer(true);
    }
  }

  const profileUser = Number(new URLSearchParams(location.search).get('id'));
  function loadProfile() {
    const profile = document.querySelector('#viewprofile');
    loadCounter(profile?.querySelector('#pa-posts strong'), profileUser, fieldStats(profile));
  }
  loadProfile();
  document.addEventListener('forum-design:ready', loadProfile, { once: true });

  const topic = document.querySelector('#pun-viewtopic [id^="topic_t"]');
  if (!topic) {
    syncOwnFromServer();
    return;
  }
  const watchAuthor = row => {
    const author=row.closest('.post-author');
    loadCounter(row, Number(author?.closest('.post')?.dataset.userId), fieldStats(author));
  };
  topic.querySelectorAll('.post-author .pa-posts').forEach(watchAuthor);
  syncOwnFromServer();
  new MutationObserver(records => {
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (node.nodeType !== Node.ELEMENT_NODE) continue;
        if (node.matches('.post-author .pa-posts')) watchAuthor(node);
        node.querySelectorAll('.post-author .pa-posts').forEach(watchAuthor);
      }
    }
  }).observe(topic, { childList: true, subtree: true });
})();
