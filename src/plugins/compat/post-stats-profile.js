(() => {
  'use strict';
  const row = document.querySelector('#viewprofile #pa-posts strong');
  const user = new URLSearchParams(location.search).get('id');
  if (!row || !/^\d+$/.test(user || '') || row.querySelector('.akposts-counter')) return;
  const count = [...row.childNodes].find(node => node.nodeType === Node.TEXT_NODE && /^\s*\d+\s*$/.test(node.data));
  if (!count) return;
  const api = 'https://akatski-forum-app.vercel.app/api/v1/post-stats';
  const number = value => Number.isSafeInteger(value) && value >= 0 ? value : 0;
  const monthName = new Intl.DateTimeFormat('ru', { month: 'long', timeZone: 'UTC' });
  const dateName = new Intl.DateTimeFormat('ru', { day: 'numeric', month: 'long', timeZone: 'UTC' });
  const date = value => new Date(`${value}T12:00:00Z`);

  function mount(stats) {
    if (!stats?.months?.[stats.current] || !/^\d{4}-\d{2}$/.test(stats.current)) return;
    const period = Object.keys(stats.months).filter(key => /^\d{4}-(0[1-9]|1[0-2])$/.test(key)).sort().reverse();
    const years = [...new Set(period.map(key => key.slice(0, 4)))];
    const wrap = document.createElement('span');
    wrap.className = 'akposts-count-wrap';
    wrap.innerHTML = `<button type="button" class="akposts-counter" aria-haspopup="dialog" aria-describedby="akposts-tip" aria-label="Статистика постов">${count.data.trim()}/${number(stats.total)}</button>
      <span class="akposts-tip" id="akposts-tip" role="tooltip"><span>Постов за неделю <b>${number(stats.week)}</b></span><span>Постов за месяц <b>${number(stats.months[stats.current]?.total)}</b></span></span>`;
    count.replaceWith(wrap);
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
    wrap.querySelector('button').addEventListener('click', () => {
      renderYear(stats.current.slice(0, 4));
      dialog.showModal();
    });
  }

  fetch(`${api}?user=${user}`, { credentials: 'omit', signal: AbortSignal.timeout(8000) })
    .then(response => response.ok ? response.json() : null).then(mount).catch(() => {});
})();
