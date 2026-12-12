(() => {
  'use strict';
  if (window.AkatsukiPostProfile) return;
  const api = 'https://akatski-forum-app.vercel.app/api/v1/post-stats';
  const nativeField = 'form[fld5]';
  const ownId = Number(window.UserID);
  const requests = new Map();
  const renderers = new WeakMap();
  const scheduled = new WeakSet();
  let tipId = 0;
  let ownSync;

  function validStats(data) {
    return !!data?.months?.[data.current] && /^\d{4}-\d{2}$/.test(data.current);
  }

  async function readStats(user) {
    const response = await fetch(`${api}?user=${user}`, { credentials: 'omit', cache: 'no-store', headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    if (!validStats(data)) throw new Error('Некорректная статистика профиля.');
    return data;
  }

  function statsFor(user) {
    let request = requests.get(user);
    if (!request) {
      request = readStats(user).catch(error => {
        if (requests.get(user) === request) requests.delete(user);
        throw error;
      });
      requests.set(user, request);
    }
    return request.then(stats => requests.get(user) === request ? stats : statsFor(user));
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

  async function writeOwnProfile(stats) {
    if (!stats?.profilePending || stats.v !== 1 || !stats.months || !Number.isSafeInteger(stats.total)) return;
    const { profilePending, ...summary } = stats;
    const url = `/profile.php?section=fields&id=${ownId}`;
    const { field, form, target, charset } = await readOwnForm(url);
    const value = JSON.stringify(summary);
    if (field.value === value) return;
    if (field.value) {
      const prior = JSON.parse(field.value);
      if (prior?.v !== 1 || !prior.months || !Number.isSafeInteger(prior.total)) throw new Error('В fld5 есть данные другого формата.');
      if ((prior.revision || 0) > summary.revision) return;
    }
    field.value = value;
    const entries = new FormData(form);
    entries.set('update', form.querySelector('[name=update]')?.value || '1');
    const response = await fetch(target, { method: 'POST', credentials: 'same-origin', cache: 'no-store', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: encodeForm(entries, charset), signal: AbortSignal.timeout(12000) });
    if (!response.ok || (await readOwnForm(url)).field.value !== value) throw new Error('Форум не подтвердил запись в fld5.');
  }

  function syncOwn(stats) {
    if (Number(window.GroupID) !== 1 || !Number.isSafeInteger(ownId) || ownId < 2) return;
    if (stats && !stats.profilePending) return;
    const syncLatest = () => readStats(ownId).then(writeOwnProfile);
    ownSync ||= (navigator.locks ? navigator.locks.request('akposts-fld5-' + ownId, syncLatest) : syncLatest()).catch(error => {
      document.documentElement.dataset.akpostsOwnSync = 'error';
      console.warn('[Постосчиталка] Не удалось обновить своё поле fld5.', error.message);
    }).finally(() => { ownSync = null; });
    return ownSync;
  }

  function refreshOwn(stats) {
    if (!validStats(stats) || !Number.isSafeInteger(ownId) || ownId < 2) return;
    requests.set(ownId, Promise.resolve(stats));
    for (const wrap of document.querySelectorAll(`.akposts-count-wrap[data-user="${ownId}"]`)) {
      renderers.get(wrap)?.(stats);
    }
    syncOwn(stats);
  }

  window.AkatsukiPostProfile = { refreshOwn, syncOwn: () => syncOwn() };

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
    function render(value) {
      latest = value;
      counter.textContent = `${messages}/${number(value.total)}`;
      counter.setAttribute('aria-label', `Сообщений ${messages}, постов ${number(value.total)}. Открыть статистику постов`);
      weekCount.textContent = number(value.week);
      monthCount.textContent = number(value.months[value.current]?.total);
    }
    renderers.set(wrap, render);
    render(stats);
    counter.addEventListener('click', () => showHistory(row, latest));
    row.replaceChild(wrap, count);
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

  function loadCounter(row, user, ownProfile = false) {
    if (!row || !Number.isSafeInteger(user) || user < 2 || scheduled.has(row) || row.querySelector('.akposts-counter')) return;
    const count = [...row.childNodes].find(node => node.nodeType === Node.TEXT_NODE && /^\s*\d+\s*$/.test(node.data));
    if (!count) return;
    scheduled.add(row);
    statsFor(user).then(stats => {
      if (ownProfile) syncOwn(stats);
      if (row.isConnected && count.parentNode === row) mountCounter(row, count, user, stats);
    }).catch(error => {
      scheduled.delete(row);
      row.dataset.akpostsError = error.message;
      console.warn('[Постосчиталка] Не удалось показать статистику профиля.', error.message);
    });
  }

  const profileRow = document.querySelector('#viewprofile #pa-posts strong');
  const profileUser = Number(new URLSearchParams(location.search).get('id'));
  loadCounter(profileRow, profileUser, profileUser === ownId);

  const topic = document.querySelector('#pun-viewtopic [id^="topic_t"]');
  if (!topic) return;
  const loadAuthor = row => loadCounter(row, Number(row.closest('.post')?.dataset.userId));
  const visible = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      visible.unobserve(entry.target);
      loadAuthor(entry.target);
    }
  }, { rootMargin: '360px 0px' }) : null;
  const watchAuthor = row => visible ? visible.observe(row) : loadAuthor(row);
  topic.querySelectorAll('.post-author .pa-posts').forEach(watchAuthor);
  new MutationObserver(records => {
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (node.nodeType !== Node.ELEMENT_NODE) continue;
        if (node.matches('.post-author .pa-posts')) watchAuthor(node);
        node.querySelectorAll('.post-author .pa-posts').forEach(watchAuthor);
      }
      if (visible) for (const node of record.removedNodes) {
        if (node.nodeType !== Node.ELEMENT_NODE || node.isConnected) continue;
        if (node.matches('.pa-posts')) visible.unobserve(node);
        node.querySelectorAll('.pa-posts').forEach(row => visible.unobserve(row));
      }
    }
  }).observe(topic, { childList: true, subtree: true });
})();
