/* Akatsuki Good: HP and chakra from the "Техчасть" spoiler. */
(function () {
  'use strict';

  var SCRIPT_ID = 'akatsuki-turn-vitals-v7';
  var personalFileCache = Object.create(null);
  if (window[SCRIPT_ID]) return;
  window[SCRIPT_ID] = true;

  function normalizeText(value) {
    return String(value || '')
      .replace(/\u00a0/g, ' ')
      .replace(/[\u2212\u2013\u2014]/g, '-')
      .replace(/\[\/?(?:b|strong)\]/gi, '')
      .replace(/\r/g, '')
      .replace(/[ \t]+/g, ' ')
      .trim();
  }

  function number(value) {
    var result = Number(String(value).replace(',', '.'));
    return Number.isFinite(result) ? result : null;
  }

  function parseTechnicalText(value) {
    var text = normalizeText(value);
    var numeric = '(-?\\d+(?:[.,]\\d+)?)';
    var positive = '(\\d+(?:[.,]\\d+)?)';
    var hp = text.match(new RegExp('HP\\s+на\\s+конец\\s+хода\\s*:\\s*' + numeric + '\\s*\\/\\s*' + positive, 'i'));
    var chakraEnd = text.match(new RegExp('Чакра\\s+на\\s+конец\\s+хода\\s*:\\s*общая\\s+' + numeric + '(?:\\s*\\/\\s*' + positive + ')?\\s*;\\s*концентрированная\\s+' + numeric + '\\s*\\/\\s*' + positive, 'i'));
    if (!hp || !chakraEnd) return null;

    var hpCurrent = number(hp[1]);
    var hpMax = number(hp[2]);
    var chakraCurrent = number(chakraEnd[1]);
    var chakraMax = number(chakraEnd[2]);
    var focusedCurrent = number(chakraEnd[3]);
    var focusedMax = number(chakraEnd[4]);

    if (hpCurrent === null || hpMax === null || hpMax <= 0) return null;
    if (chakraCurrent === null || chakraCurrent < 0 || (chakraMax !== null && chakraMax <= 0)) return null;
    if (focusedCurrent === null || focusedCurrent < 0 || focusedMax === null || focusedMax <= 0) return null;

    return {
      hp: { current: hpCurrent, max: hpMax, death: hpCurrent < 0 },
      chakra: { current: chakraCurrent, max: chakraMax },
      focused: { current: focusedCurrent, max: focusedMax }
    };
  }

  function technicalCharacterName(spoiler, title) {
    // innerText omits collapsed spoiler bodies. Preserve their line boundaries explicitly.
    var copy = spoiler.cloneNode(true);
    copy.querySelectorAll('br').forEach(function (node) { node.replaceWith('\n'); });
    copy.querySelectorAll('p,div,li,summary,h2,h3,h4').forEach(function (node) {
      node.appendChild(document.createTextNode('\n'));
    });
    var text = normalizeText(copy.textContent);
    var field = text.match(/(?:^|\n|\s)персонаж\s*:\s*([^\n;:]+?)(?=\n|\s*(?:HP\s+на|Чакра\s+на|Расход\s*:)|$)/i);
    if (field && normalizeText(field[1])) return normalizeText(field[1]).slice(0, 80);
    var name = normalizeText(title && title.textContent).replace(/^техчасть\s*[:—–-]?\s*/i, '');
    if (name && !/^(?:персонаж|имя|шиноби)\s*:?$/i.test(name)) return name.slice(0, 80);
    var heading = spoiler.querySelector('h2,h3,h4,strong,b');
    var label = normalizeText(heading && heading.textContent);
    return /HP|чакра|хода|техчасть|персонаж|^имя\s*:|^шиноби\s*:/i.test(label) ? '' : label.slice(0, 80);
  }

  function personalFileUrl(profile) {
    var link = profile.querySelector('.pa-fld2 a[href]');
    if (!link) return '';
    try {
      var url = new URL(link.href, location.href);
      if (url.origin !== location.origin || !/\/viewtopic\.php$/i.test(url.pathname) || !url.searchParams.get('id')) return '';
      url.searchParams.delete('p');
      url.hash = '';
      return url.href;
    } catch (error) {
      return '';
    }
  }

  function positiveNumberFrom(value) {
    var match = normalizeText(value).match(/\d+(?:[.,]\d+)?/);
    var result = match ? number(match[0]) : null;
    return result !== null && result > 0 ? result : null;
  }

  function parsePersonalFileChakra(documentNode) {
    var posts = documentNode.querySelectorAll('.post-content');
    var content = posts.length > 1 ? posts[1] : null;
    if (!content) return null;

    var rows = content.querySelectorAll('.akcm-row, .custom_tag_akcmrow');
    for (var i = 0; i < rows.length; i += 1) {
      var nameNode = rows[i].querySelector('.akcm-name, .custom_tag_akcmname');
      if (!nameNode || !/^запас\s+чакры$/i.test(normalizeText(nameNode.textContent))) continue;
      var values = rows[i].querySelectorAll('.akcm-value, .custom_tag_akcmvalue');
      for (var j = 0; j < values.length; j += 1) {
        var customValue = positiveNumberFrom(values[j].textContent);
        if (customValue !== null) return customValue;
      }
    }

    var tableRows = content.querySelectorAll('tr');
    for (var k = 0; k < tableRows.length; k += 1) {
      var cells = tableRows[k].querySelectorAll('th, td');
      if (!cells.length || !/^запас\s+чакры$/i.test(normalizeText(cells[0].textContent))) continue;
      for (var l = 1; l < cells.length; l += 1) {
        var tableValue = positiveNumberFrom(cells[l].textContent);
        if (tableValue !== null) return tableValue;
      }
    }
    return null;
  }

  function decodeForumHtml(buffer, contentType) {
    var label = /charset\s*=\s*["']?([^;\s"']+)/i.exec(contentType || '');
    var encoding = label ? label[1].toLowerCase() : 'windows-1251';
    if (encoding === 'windows-1251' || encoding === 'windows1251' || encoding === 'cp1251') {
      encoding = 'windows-1251';
    } else {
      encoding = 'utf-8';
    }
    try {
      return new TextDecoder(encoding).decode(buffer);
    } catch (error) {
      return new TextDecoder('windows-1251').decode(buffer);
    }
  }

  function loadPersonalFileChakra(url) {
    if (!personalFileCache[url]) {
      personalFileCache[url] = fetch(url, { credentials: 'same-origin' })
        .then(function (response) {
          if (!response.ok) throw new Error('Personal file request failed');
          return Promise.all([
            response.arrayBuffer(),
            response.headers.get('content-type') || 'windows-1251'
          ]);
        })
        .then(function (result) {
          var html = decodeForumHtml(result[0], result[1]);
          return parsePersonalFileChakra(new DOMParser().parseFromString(html, 'text/html'));
        })
        .catch(function () { return null; });
    }
    return personalFileCache[url];
  }

  function findTechnicalSpoiler(content) {
    var boxes = content.querySelectorAll('.spoiler-box, details');
    var found = [];
    for (var i = 0; i < boxes.length; i += 1) {
      var title = boxes[i].matches('details')
        ? boxes[i].querySelector('summary')
        : boxes[i].querySelector(':scope > div:first-child');
      if (title && /^\s*техчасть(?:\s+.*|\s*[:—–-].*)?\s*$/i.test(normalizeText(title.textContent))) found.push(boxes[i]);
    }
    return found;
  }

  function percent(current, max) {
    return Math.max(0, Math.min(100, Math.round(current / max * 100)));
  }

  function resourceMarkup(kind, label, current, max) {
    var fill = max ? percent(current, max) : 0;
    return '<div class="aktv-resource aktv-resource--' + kind + '">' +
      '<div class="aktv-line"><span>' + label + '</span><strong>' + current + (max ? '/' + max : '') + '</strong></div>' +
      '<div class="aktv-track" aria-hidden="true"><i style="width:' + fill + '%"></i></div>' +
      '</div>';
  }

  function render(data) {
    if (data.hp.death) {
      return '<div class="aktv-resource aktv-resource--hp aktv-resource--death">' +
        '<div class="aktv-line"><span>Здоровье</span><strong>на грани смерти</strong></div>' +
        '<div class="aktv-track" aria-hidden="true"><i style="width:100%"></i></div>' +
        '</div>' +
        resourceMarkup('chakra', 'Чакра', data.chakra.current, data.chakra.max) +
        resourceMarkup('focused', 'Конц. чакра', data.focused.current, data.focused.max);
    }
    return resourceMarkup('hp', 'Здоровье', data.hp.current, data.hp.max) +
      resourceMarkup('chakra', 'Чакра', data.chakra.current, data.chakra.max) +
      resourceMarkup('focused', 'Конц. чакра', data.focused.current, data.focused.max);
  }

  function addStyles() {
    if (document.getElementById('ak-turn-vitals-style')) return;
    var style = document.createElement('style');
    style.id = 'ak-turn-vitals-style';
    style.textContent =
      '.ak-turn-vitals{display:block!important;margin:10px 0 12px!important;padding:11px 12px!important;border:1px solid var(--color-sub-border,var(--color-link,#8f3030))!important;border-radius:5px 16px 5px 5px;background:var(--color-forum,#f5f1f1)!important;background:color-mix(in srgb,var(--color-forum,#f5f1f1) 91%,var(--color-link,#8f3030))!important;box-sizing:border-box;color:var(--color-txt1,#302b2b);font-family:inherit;position:relative!important;inset:auto!important;float:none!important;clear:both!important;width:auto!important;max-width:100%!important;min-width:0!important;transform:none!important}' +
      '@media(min-width:768px){.post .post-author .ak-turn-vitals{width:100%!important;max-width:100%!important;align-self:stretch!important;justify-self:stretch!important;grid-column:1/-1!important;box-sizing:border-box!important}}' +
      '@media(max-width:767px){.post .ak-turn-vitals{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:12px 0!important;padding:12px!important}.post .aktv-resource+.aktv-resource{margin-top:0}.post .aktv-line{display:flex;flex-direction:column;align-items:flex-start;gap:4px;font-size:10px;letter-spacing:0}.post .aktv-line strong{font-size:12px;text-align:left;white-space:normal;overflow-wrap:anywhere}.post .aktv-line span{white-space:normal}.post .aktv-track{width:100%}}' +
      '.aktv-resource+.aktv-resource{margin-top:9px}' +
      '.aktv-line{display:flex;align-items:baseline;justify-content:space-between;gap:8px;font-size:11px;line-height:1.25;text-transform:uppercase;letter-spacing:.08em}' +
      '.aktv-line span{opacity:.72}' +
      '.aktv-line strong{color:var(--color-link,#8f3030);font-size:12px;letter-spacing:.02em;text-align:right}' +
      '.aktv-track{height:5px;margin-top:5px;overflow:hidden;border-radius:99px;background:rgba(70,50,50,.16);box-shadow:inset 0 1px 2px rgba(0,0,0,.12)}' +
      '.aktv-track i{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,var(--color-link,#8f3030),var(--color-hover,#bd5555));transition:width .25s ease}' +
      '.aktv-resource--chakra .aktv-track i{background:linear-gradient(90deg,var(--color-link2,#506d83),var(--color-link,#8f3030))}' +
      '.aktv-resource--focused .aktv-track i{background:linear-gradient(90deg,var(--color-link2,#506d83),#8f7aa8)}' +
      '.aktv-resource--death .aktv-line strong{font-size:10px;color:var(--color-link,#8f3030)}' +
      '.aktv-resource--death .aktv-track i{background:repeating-linear-gradient(135deg,var(--color-link,#8f3030) 0 7px,var(--color-hover,#bd5555) 7px 14px)}';
    style.textContent += '.aktv-nav{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px}.aktv-nav strong{min-width:0;text-align:center;overflow-wrap:anywhere;font-size:12px}.aktv-nav button{flex:0 0 28px;width:28px;height:28px;padding:0;border:1px solid currentColor;border-radius:50%;background:transparent;color:inherit;cursor:pointer;font:20px/1 Arial}.aktv-nav button:focus-visible{outline:2px solid currentColor;outline-offset:2px}@media(max-width:767px){.post .ak-turn-vitals{display:block!important}.aktv-resources{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}}';
    document.head.appendChild(style);
  }

  function processPost(post) {
    var content = post.querySelector('.post-content');
    var author = post.querySelector('.post-author');
    var profile = author && (author.querySelector('ul, .pa-info') || author);
    if (!content || !profile) return;

    var spoilers = findTechnicalSpoiler(content);
    var old = post.querySelector('.ak-turn-vitals');
    var cards = spoilers.map(function (spoiler) {
      var data = parseTechnicalText(spoiler.textContent);
      if (!data) return null;
      var title = spoiler.querySelector('summary, :scope > div:first-child');
      data.name = technicalCharacterName(spoiler, title);
      return data;
    }).filter(Boolean);
    if (!cards.length) {
      post.dataset.aktvRequest = '';
      if (old) old.remove();
      return;
    }
    var requestSignature = JSON.stringify(cards);
    post.dataset.aktvRequest = requestSignature;
    function display() { placeBlock(profile, cards); }
    if (cards.some(function (data) { return data.chakra.max === null; })) {
      var url = personalFileUrl(profile);
      if (url) loadPersonalFileChakra(url).then(function (maximum) {
        if (!post.isConnected || post.dataset.aktvRequest !== requestSignature) return;
        // The author's file cannot supply another character's maximum.
        if (cards.length === 1 && maximum !== null) cards[0].chakra.max = maximum;
        display();
      });
      else display();
    } else display();
  }

  function placeBlock(profile, data) {
    var old = profile.closest('.post').querySelector('.ak-turn-vitals');
    var signature = JSON.stringify(data);
    var block = old || document.createElement('div');
    if (block.dataset.aktvSignature !== signature) {
      block.className = 'ak-turn-vitals';
      block.dataset.aktvSignature = signature;
      var index = Math.min(Number(block.dataset.aktvIndex) || 0, data.length - 1);
      function show() {
        block.dataset.aktvIndex = index;
        block.replaceChildren();
        if (data.length > 1) {
          var nav = document.createElement('div');
          nav.className = 'aktv-nav';
          var previous = document.createElement('button');
          previous.type = 'button';
          previous.textContent = '\u2039';
          previous.setAttribute('aria-label', 'Предыдущий персонаж');
          var label = document.createElement('strong');
          label.textContent = (data[index].name || 'Персонаж ' + (index + 1)) + ' · ' + (index + 1) + '/' + data.length;
          label.setAttribute('aria-live', 'polite');
          var next = document.createElement('button');
          next.type = 'button';
          next.textContent = '\u203a';
          next.setAttribute('aria-label', 'Следующий персонаж');
          previous.onclick = function () { index = (index + data.length - 1) % data.length; show(); };
          next.onclick = function () { index = (index + 1) % data.length; show(); };
          nav.append(previous, label, next);
          block.append(nav);
        }
        var resources = document.createElement('div');
        resources.className = 'aktv-resources';
        resources.innerHTML = render(data[index]);
        block.append(resources);
      }
      show();
    }

    var post=profile.closest('.post'),content=post&&post.querySelector('.post-content');
    if(window.matchMedia('(max-width: 767px)').matches && content){
      if(content.previousElementSibling!==block)content.insertAdjacentElement('beforebegin',block);
      return;
    }
    var counters = profile.querySelector('.pa-respect, .pa-posts');
    var rank = profile.querySelector('.pa-fld2');
    if (counters) {
      if (counters.previousElementSibling !== block) counters.insertAdjacentElement('beforebegin', block);
    } else if (rank) {
      if (rank.nextElementSibling !== block) rank.insertAdjacentElement('afterend', block);
    } else if (block.parentElement!==profile) {
      profile.appendChild(block);
    }
  }

  function run(root) {
    addStyles();
    var scope = root && root.querySelectorAll ? root : document;
    if (scope.matches && scope.matches('.post')) processPost(scope);
    scope.querySelectorAll('.post').forEach(processPost);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { run(document); });
  else run(document);
  var resizeTimer;window.addEventListener('resize',function(){clearTimeout(resizeTimer);resizeTimer=setTimeout(function(){run(document);},120);});
  document.addEventListener('pun_post', function (event) { run(event.target || document); });
  document.addEventListener('pun_edit', function (event) { run(event.target || document); });
  new MutationObserver(function (mutations) {
    for (var i = 0; i < mutations.length; i += 1) {
      for (var j = 0; j < mutations[i].addedNodes.length; j += 1) {
        var node = mutations[i].addedNodes[j];
        if (node.nodeType !== 1) continue;
        var post = node.matches('.post') ? node : node.closest('.post');
        if (post) processPost(post);
        else if (node.querySelector('.post')) run(node);
      }
    }
  }).observe(document.documentElement, { childList: true, subtree: true });

  window.AkatsukiTurnVitals = {
    parseTechnicalText: parseTechnicalText,
    parsePersonalFileChakra: parsePersonalFileChakra,
    decodeForumHtml: decodeForumHtml
  };
}());
