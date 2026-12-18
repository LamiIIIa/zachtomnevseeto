import { createHash } from 'node:crypto'

// Related notification/voting/realtime modules and visibility guards are
// deliberately absent: their original tags and inline configuration stay put.
export const extraRules = {
  '67329': ['episode-generator', 'episode'],
  '74246': ['chronology-tabs', 'chronology'],
  '19286': ['application-generator', 'application'],
  '77306': ['quote-avatars', 'posts'],
  '45125': ['quote-avatars', 'posts'],
  '86722': ['html-code-editor', 'editor'],
  '26102': ['code-selection', 'content'],
  '29572': ['profile-fields', 'masks'],
  '89289': ['profile-masks', 'masks'],
  '58594': ['profile-fields-legacy', 'profile'],
  '53719': ['tooltips', 'all'],
  '31001': ['post-font-size', 'posts'],
  '24001': ['vote-spoiler', 'content'],
  '90542': ['post-preview', 'editor'],
  '72467': ['advent-calendar', 'advent'],
  '35234': ['profile-stats-tooltip', 'masks'],
  '18791': ['turn-vitals', 'posts'],
  '57022': ['banner-scroll', 'banners'],
  '84381': ['technique-builder', 'topic:71'],
  '61274': ['lottery', 'topic:361'],
  '36574': ['lottery-results', 'lottery-results'],
  '45580': ['orochimaru-quest', 'topic:537'],
  '81485': ['anbu-exam', 'topic:538'],
  '98830': ['mask-quest', 'topic:539'],
}

function criticalHints() {
  if (document.querySelector('link[data-forum-critical-hint]')) return
  var base = String(window.StaticURL || 'https://forumstatic.ru').replace(/\/$/, '')
  var hour = Math.floor(Number(window.RequestTime || Date.now() / 1000) / 3600)
  function hint(href, as) {
    var link = document.createElement('link')
    link.rel = 'preload'; link.as = as; link.href = href
    link.setAttribute('data-forum-critical-hint', '1')
    link.setAttribute('fetchpriority', 'high')
    document.head.appendChild(link)
  }
  ;['notifications.core', 'notifications.tgbot', 'notifications.mentions',
    'notifications.subscriptions', 'notifications.common', 'notifications.important',
    'reputation.core', 'realtime.core'].forEach(function (name) {
    hint(base + '/f/ru/bestbb/' + name + '.js?' + hour, 'script')
  })
  ;['notifications.tgbot', 'notifications.mentions'].forEach(function (name) {
    hint(base + '/f/ru/bestbb/' + name + '.css?' + hour, 'style')
  })
}

function installDeferredExtras() {
  if (window.forumDeferredExtras || /\/admin_[^/]*\.php$/i.test(location.pathname)) return
  var state = { ready: false, errors: [], onReady: onReady }
  var readyCallbacks = [], done = {}, running = false, started = false, scheduled = false
  var masksStarted = false, masksJob = Promise.resolve()
  window.forumDeferredExtras = state
  function onReady(callback) { if (state.ready) callback(); else readyCallbacks.push(callback) }
  function editor() {
    return !!document.querySelector('#pun-viewtopic textarea[name="req_message"],#pun-post textarea[name="req_message"],#pun-edit textarea[name="req_message"],#pun-messages textarea[name="req_message"],form[action*="post.php"] textarea[name="req_message"],form[action*="edit.php"] textarea[name="req_message"]')
  }
  function eligible(rule) {
    var posts = !!document.querySelector('.post,#messages')
    if (rule === 'all') return true
    if (rule === 'posts') return posts
    if (rule === 'content') return posts || editor()
    if (rule === 'editor') return editor()
    if (rule === 'profile') return !!document.querySelector('#pun-profile')
    if (rule === 'post-stats-profile') return Number(window.GroupID) === 1 || !!document.querySelector('#viewprofile #pa-posts, #pun-viewtopic .pa-posts')
    if (rule === 'post-stats-submit') return Number(window.UserID) > 1 && /\/(?:viewtopic|post)\.php$/i.test(location.pathname)
    if (rule === 'masks') return posts || editor() || !!document.querySelector('#pun-profile')
    if (rule === 'episode') return !!document.querySelector('[data-episode-generator]')
    if (rule === 'chronology') return !!document.querySelector('.bbchron')
    if (rule === 'application') return !!document.querySelector('[data-anketa-generator-v6]')
    if (rule === 'banners') return !!document.querySelector('.bannerc')
    if (rule === 'advent') return !!document.querySelector('#akatsuki-advent-calendar') || (document.querySelector('#pun-main')?.textContent || '').includes('[advent-calcendar-universal]') || new URLSearchParams(location.search).has('adventDate')
    if (rule === 'lottery-results') return !!document.querySelector('[data-lottery-result]') || /\[lottery-(?:result|results|calc)\]/.test(document.querySelector('#pun-main')?.textContent || '')
    if (rule.indexOf('topic:') === 0) return /\/viewtopic\.php$/i.test(location.pathname) && new URLSearchParams(location.search).get('id') === rule.slice(6)
    return false
  }
  function source(item) {
    if (item.id === 'pr-login') {
      return String(window.StaticURL || 'https://forumstatic.ru').replace(/\/$/, '') + '/files/0016/0b/c8/37000.js?' + Math.floor(Number(window.RequestTime || Date.now() / 1000) / 86400)
    }
    return item.src
  }
  function execute(item) {
    return new Promise(function (resolve, reject) {
      var script = document.createElement('script'), timer, runtimeError
      function onError(event) {
        if ((item.src && event.filename === script.src) || (!item.src && document.currentScript === script)) runtimeError = event.error || new Error(event.message)
      }
      function cleanup() { clearTimeout(timer); window.removeEventListener('error', onError) }
      window.addEventListener('error', onError)
      Object.keys(item.attributes || {}).forEach(function (name) { script.setAttribute(name, item.attributes[name]) })
      script.setAttribute('data-forum-extra-loaded', item.id)
      if (item.src) {
        script.async = true; script.src = source(item)
        script.onload = function () { cleanup(); if (runtimeError) reject(runtimeError); else resolve() }
        script.onerror = function () { cleanup(); script.remove(); reject(new Error('Extra failed: ' + item.id)) }
        timer = setTimeout(function () { cleanup(); script.remove(); reject(new Error('Extra timeout: ' + item.id)) }, 12000)
      } else script.textContent = item.code
      // Legacy plugins inspect script:last to validate their own URL.
      document.body.appendChild(script)
      if (!item.src) { cleanup(); if (runtimeError) reject(runtimeError); else resolve() }
    })
  }
  function items() {
    return Array.from(document.querySelectorAll('script[data-forum-extra]')).map(function (node) { return JSON.parse(node.textContent) })
  }
  async function run() {
    if (running) return
    running = true
    try {
      var pending = items().filter(function (item) { return !done[item.id] && eligible(item.rule) })
      // Download independent files together, execute in original dependency order.
      pending.forEach(function (item) {
        if (!item.src) return
        var hint = document.createElement('link')
        hint.rel = 'preload'; hint.as = 'script'; hint.href = source(item)
        hint.setAttribute('fetchpriority', 'low'); document.head.appendChild(hint)
      })
      for (var item of pending) {
        done[item.id] = true
        try { await execute(item) }
        catch (error) { state.errors.push({ id: item.id, message: error.message }); console.error(error) }
      }
      while (readyCallbacks.length) {
        try { readyCallbacks.shift()() } catch (error) { state.errors.push({ message: error.message }); console.error(error) }
      }
    } finally {
      state.ready = true; running = false
      document.dispatchEvent(new Event('forum-extras:ready'))
    }
  }
  function startMasks() {
    if (masksStarted || document.readyState === 'loading') return;
    masksStarted = true;
    var stats = items().find(function (item) { return item.id === 'post-stats-profile' && !done[item.id] && eligible(item.rule); });
    if (stats) {
      done[stats.id] = true;
      void execute(stats).catch(function (error) {
        delete done[stats.id];
        state.errors.push({id:stats.id,message:error.message});
      });
    }
    masksJob = (async function () {
      var pending = items().filter(function (item) {
        return !done[item.id] && eligible(item.rule) && (['profile-fields','profile-masks','quote-avatars','post-font-size'].includes(item.id) || item.code && /hvScriptSet\.addMask|setLinkAndAva\s*\(/.test(item.code));
      });
      for (var item of pending) {
        done[item.id] = true;
        try { await execute(item) }
        catch (error) { state.errors.push({id:item.id,message:error.message}); console.error(error) }
      }
    })();
  }
  document.addEventListener('DOMContentLoaded', startMasks);
  startMasks();
  function schedule() {
    if (scheduled || running || !items().some(function (item) { return !done[item.id] && eligible(item.rule) })) return
    scheduled = true
    var next = function () { scheduled = false; void run() }
    if (window.requestIdleCallback) requestIdleCallback(next, { timeout: 1200 })
    else setTimeout(next, 0)
  }
  function start() {
    if (started || document.readyState !== 'complete' || !document.querySelector('.punbb.forum-design--ready')) return
    started = true
    document.removeEventListener('forum-design:ready', start)
    document.removeEventListener('DOMContentLoaded', start)
    window.removeEventListener('load', start)
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      void masksJob.then(function () { return run() }).then(function () {
        new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true })
      })
    }) })
  }
  document.addEventListener('forum-design:ready', start)
  document.addEventListener('DOMContentLoaded', start)
  window.addEventListener('load', start)
  start()
}

const tokens = /<!--[\s\S]*?-->|<script\b([^>]*)>([\s\S]*?)<\/script>|<img\b[^>]*>/gi
function inlineRule(code) {
  if (/\bselect_text\b|\bsetLinkAndAva\s*\(/.test(code)) return 'content'
  if (/hvScriptSet\.addMask/.test(code)) return 'masks'
  if (/\bPPREV\b|\bParseContent\b|\bsetCookiePPrev\b/.test(code)) return 'editor'
  // Keep initial text transforms before applications mount. Rewriting their
  // innerHTML later would destroy already-attached application handlers.
  if (/button-float|\[float=|\.post-content.*\.html/s.test(code)) return null
  if (/oroPump|mybb-ghosts/.test(code)) return 'all'
  if (/akatsukiQuestPageLoader/.test(code)) return 'posts'
  return null
}
function patchLegacyFloat(source) {
  const legacy = /elm=document\.getElementsByTagName\("div"\)\s*for\(x in elm\) if\(elm\[x\]\.className=="post-content"\)[\s\S]*?\}\};(?=\s*\$\('#float'\)\.insertBefore)/g
  return source.replace(legacy, () => `document.querySelectorAll('.post-content').forEach(function (post) {
  const walker = document.createTreeWalker(post, NodeFilter.SHOW_TEXT);
  const pairs = [], openings = [];
  const tag = /\\[float=(left|right)\\]|\\[\\/float\\]/gi;
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (node.parentElement.closest('pre, code, .code-box, script, style')) continue;
    for (const match of node.data.matchAll(tag)) {
      const marker = { node: node, start: match.index, end: match.index + match[0].length };
      if (match[1]) openings.push({ ...marker, side: match[1].toLowerCase() });
      else if (openings.length) pairs.push([openings.pop(), marker]);
    }
  }
  // Process from the end so edits in a text node keep earlier offsets valid.
  for (const [opening, closing] of pairs.reverse()) {
    if (!post.contains(opening.node) || !post.contains(closing.node)) continue;
    const range = document.createRange();
    range.setStart(opening.node, opening.start);
    range.setEnd(closing.node, closing.end);
    const content = document.createRange();
    content.setStart(opening.node, opening.end);
    content.setEnd(closing.node, closing.start);
    const fragment = content.cloneContents();
    const wrapper = document.createElement('span');
    wrapper.className = 'forum-post-float';
    wrapper.style.cssText = 'float:' + opening.side + ';margin:15px;text-align:' + opening.side + ';max-width:calc(100% - 30px)';
    wrapper.append(fragment);
    const quote = opening.node.parentElement.closest('.quote-box:not(.spoiler-box) > blockquote');
    if (quote && quote.contains(closing.node)) quote.style.display = 'flow-root';
    range.deleteContents();
    range.insertNode(wrapper);
  }
});`)
}

function installImageFloatLayout() {
  const positionedQuotes = new WeakSet();
  const imageFloat = ':is(.forum-post-float, span[style*="float: right"], span[style*="float: left"], span[style*="float:right"], span[style*="float:left"]):has(img)';
  function layout() {
    const paragraphs = new Map();
    for (const float of document.querySelectorAll('.post-content p > ' + imageFloat)) {
      if (float.closest('.post-sig, .code-box') || float.textContent.trim()) continue;
      const paragraph = float.parentElement;
      if (!paragraphs.has(paragraph)) paragraphs.set(paragraph, []);
      paragraphs.get(paragraph).push(float);
    }
    // MyBB ends the paragraph before a block quote; the float is its sibling.
    const blockFloat = imageFloat + ':has(> .quote-box:not(.spoiler-box))';
    for (const float of document.querySelectorAll('.post-content > ' + blockFloat + ', .post-content blockquote > ' + blockFloat)) {
      const quote = float.querySelector(':scope > .quote-box:not(.spoiler-box)');
      const body = quote?.querySelector(':scope > blockquote');
      if (body && !quote.querySelector(':scope > cite') && !body.textContent.trim() && body.querySelectorAll('img').length === 1) {
        quote.classList.add('fd-float-image-quote');
      }
      if (positionedQuotes.has(float)) continue;
      const paragraph = float.previousElementSibling;
      if (paragraph?.matches('p') && paragraph.textContent.trim() && !paragraph.closest('.post-sig, .code-box')) {
        paragraph.before(float);
        positionedQuotes.add(float);
      }
    }
    for (const [paragraph, floats] of paragraphs) {
      for (const float of floats.reverse()) {
        if (paragraph.firstChild !== float) paragraph.prepend(float);
      }
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', layout, { once: true });
  else layout();
  document.addEventListener('forum-extras:ready', layout);
  window.jQuery?.(document).on('pun_post', layout);
}

function installPostPermalinks() {
  if (window.forumPostPermalinks) return;
  window.forumPostPermalinks = true;
  const selector = '.post h3 strong, .post h3 a.permalink';
  const desktop = window.matchMedia('(hover: hover) and (pointer: fine)');
  function prepare() {
    if (!desktop.matches) return;
    for (const element of document.querySelectorAll(selector)) {
      element.style.cursor = 'pointer';
      element.title = '\u0414\u0432\u043e\u0439\u043d\u043e\u0439 \u043a\u043b\u0438\u043a: \u0441\u043a\u043e\u043f\u0438\u0440\u043e\u0432\u0430\u0442\u044c \u043f\u0435\u0440\u043c\u0430\u043b\u0438\u043d\u043a';
    }
  }
  async function copy(url) {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const field = document.createElement('textarea');
      field.value = url;
      field.style.cssText = 'position:fixed;left:-9999px;top:0';
      document.body.appendChild(field);
      field.select();
      try { document.execCommand('copy'); } finally { field.remove(); }
    }
  }
  document.addEventListener('click', event => {
    if (!desktop.matches || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (event.target.closest?.('.post h3 a.permalink')) event.preventDefault();
  }, true);
  document.addEventListener('dblclick', event => {
    const element = event.target.closest?.(selector);
    if (!desktop.matches || !element || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const post = element.closest('.post');
    const pid = post.id.match(/^p(\d+)$/)?.[1] || post.querySelector('h3 a.permalink')?.hash.match(/^#p(\d+)$/)?.[1];
    if (!pid) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    copy(location.origin + '/viewtopic.php?pid=' + pid + '#p' + pid);
  }, true);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', prepare, { once: true });
  else prepare();
  document.addEventListener('forum-extras:ready', prepare);
}

export const bootstrapSource = () => `(${criticalHints.toString()})();
(${installDeferredExtras.toString()})();
(${installImageFloatLayout.toString()})();
(${installPostPermalinks.toString()})();`

export function patchExtras(source, section, urls = {}) {
  if (section === 'footer') source = patchLegacyFloat(source)
  source = source.replace(/https:\/\/akatski-forum-app\.vercel\.app\/quests\/snow-pet\.js\?v=[1-8]\b/g,
    'https://akatski-forum-app.vercel.app/quests/snow-pet.js?v=9')
    .replace('const hosts=[url,backup,pages,proxy].filter(Boolean);', "const hosts=(id==='snow-pet'?[url,proxy]:[url,backup,pages,proxy]).filter(Boolean);")
    .replace(/(id==='snow-pet'\?\[)[^\]]+(\]:\[url,backup,pages,proxy\])/g, '$1url,proxy$2')
    .replace(/script\.dataset\.questLoader=id;(?!\s*(?:\\n\s*)?let executionTimeout)/,
      "script.dataset.questLoader=id;let executionTimeout;if(id==='snow-pet')executionTimeout=setTimeout(()=>{preload?.remove();script.onload=script.onerror=null;script.remove();retry('Snow Pet script timeout');},started<hosts.length?4500:12000);")
    .replace(/(script\.dataset\.questLoader=id;let executionTimeout;[\s\S]{0,500}?script\.onload=\(\)=>\{)(?!clearTimeout)/, '$1clearTimeout(executionTimeout);')
    .replace(/(script\.dataset\.questLoader=id;let executionTimeout;[\s\S]{0,1000}?script\.onerror=\(\)=>\{)(?!clearTimeout)/, '$1clearTimeout(executionTimeout);')
  const clean = source.replace(/(?:\r?\n)?<!-- forum-extras-bootstrap:start -->[\s\S]*?<!-- forum-extras-bootstrap:end -->\s*/g, '')
  const externalBootstrap = urls['forum-extras-bootstrap']
  let patched = clean.replace(tokens, (whole, attrs, code) => {
    if (whole.startsWith('<!--')) return whole
    if (/^<img\b/i.test(whole)) {
      if (section !== 'footer') return whole
      let tag = whole
      for (const [name, value] of Object.entries({ loading: 'lazy', decoding: 'async', fetchpriority: 'low' })) {
        if (!new RegExp(`\\b${name}\\s*=`, 'i').test(tag)) tag = tag.replace(/\s*\/?>$/, ` ${name}="${value}">`)
      }
      return tag
    }
    const descriptor = attrs.match(/data-forum-extra=["']([^"']+)/)
    let item
    if (descriptor) {
      item = JSON.parse(code)
      // Restore PR loader and its private configuration to their original
      // parser-executed positions in HTML header, including prior deployments.
      if (item.id === 'pr-login') return `<script src="${item.src}"${item.attributes?.charset ? ` charset="${item.attributes.charset}"` : ''}></script>`
      if (item.code && /\bPR\.(?:nick|set|pass)/.test(item.code)) return `<script>${item.code}</script>`
    }
    else {
      const src = attrs.match(/\bsrc=["']([^"']+)["']/i)?.[1]
      if (src) {
        if (/\/10126\.js(?:[?#]|$)/i.test(src)) return ''
        const file = src.match(/\/files\/[\da-f/]+\/(\d+)\.js(?:[?#]|$)/i)?.[1]
        const rule = extraRules[file] || (/^https:\/\/akatski-forum-app\.vercel\.app\/lottery-results\.js(?:[?#]|$)/.test(src) ? ['lottery-results', 'lottery-results'] : null)
        if (!rule) return whole
        item = { id: rule[0], rule: rule[1], src, attributes: Object.fromEntries([...attrs.matchAll(/\b(charset|addComment|data-[\w-]+)=["']([^"']*)["']/gi)].map(m => [m[1], m[2]])) }
      } else {
        if (/data-forum-plugin|application\/json/.test(attrs)) return whole
        const rule = inlineRule(code)
        if (!rule) return whole
        item = { id: `${section}-inline-${createHash('sha256').update(code).digest('hex').slice(0, 16)}`, rule, code, attributes: {} }
      }
    }
    if (externalBootstrap && (item.id === 'quote-avatars' ||
      /\/(?:77306|45125)\.js(?:[?#]|$)/.test(item.src || '') ||
      /^\s*(?:window\.)?setLinkAndAva\(\s*\)\s*;?\s*$/.test(item.code || ''))) return ''
    // The managed preview owns the toggle and cookie for every editor context.
    // Retire the old wrapper that replaces ParseContent with a no-op function.
    if (item.code && /setCookiePPrev\s*=/.test(item.code) && /window\.togglePreview/.test(item.code)) {
      item.code = 'if(window.forumPostPreview)window.forumPostPreview.refresh();';
    }
    if (urls[item.id]) { item.src = urls[item.id]; item.attributes.charset = 'utf-8' }
    const json = JSON.stringify(item).replace(/[^\x00-\x7f]/g, char => `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`).replace(/</g, '\\u003c')
    return `<script type="application/json" data-forum-extra="${item.id}">${json}</script>`
  })
  if (section !== 'header') {
    const additions = ['post-stats-profile', 'post-stats-submit'].filter(id => urls[id] && !patched.includes(`data-forum-extra="${id}"`)).map(id => {
      const json = JSON.stringify({ id, rule: id, src: urls[id], attributes: { charset: 'utf-8' } }).replace(/</g, '\\u003c')
      return `<script type="application/json" data-forum-extra="${id}">${json}</script>`
    })
    return additions.length ? `${patched}\n${additions.join('\n')}` : patched
  }
  if (externalBootstrap && urls['quote-avatars']) {
    const quote = { id: 'quote-avatars', rule: 'posts', src: urls['quote-avatars'], attributes: { charset: 'utf-8' } }
    patched = patched.trimEnd() + `
<script type="application/json" data-forum-extra="quote-avatars">${JSON.stringify(quote)}</script>`
  }
  const bootstrap = externalBootstrap
    ? `<script charset="utf-8" src="${externalBootstrap}"></script>`
    : `<script>${bootstrapSource()}</script>`
  return `<!-- forum-extras-bootstrap:start -->
${bootstrap}
<!-- forum-extras-bootstrap:end -->
` + patched
}
