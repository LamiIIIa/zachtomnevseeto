// character-manager ver 105
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { root.AkatsukiCharacterManager = api; if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', api.boot); else api.boot(); }
})(typeof window === 'undefined' ? globalThis : window, function () {
  'use strict';

/* CHARACTER_TEMPLATE_START */
/* Shared personal-case template adapter. No network calls. */
function akcmLegacyCode(raw) {
  if (!/\[akcm\]/i.test(raw)) return raw;
  var text = String(raw), row = function (name, value) { return '[tr][td]' + name + '[/td][td]' + value + '[/td][/tr]'; };
  text = text.replace(/\[akcmhead\]([\s\S]*?)\[\/akcmhead\]/gi, function (_, body) {
    var level = body.match(/\[akcmtitle\]\s*\u0423\u0440\u043e\u0432\u0435\u043d\u044c\s+(\d+)\s*\[\/akcmtitle\]/i), sum = body.match(/\[akcmvalue\]([\s\S]*?)\[\/akcmvalue\]/i);
    return level ? '[table]' + row('\u0423\u0440\u043e\u0432\u0435\u043d\u044c', level[1]) + (sum ? row('\u041e\u0431\u0449\u0430\u044f \u0441\u0443\u043c\u043c\u0430', sum[1]) : '') + '[/table]' : '';
  });
  text = text.replace(/\[akcmskill\]([\s\S]*?)\[\/akcmskill\]/gi, function (_, body) {
    return row((body.match(/\[akcmname\]([\s\S]*?)\[\/akcmname\]/i) || [,''])[1], (body.match(/\[akcmvalue\]([\s\S]*?)\[\/akcmvalue\]/i) || [,''])[1]);
  });
  text = text.replace(/\[akcmrow\]([\s\S]*?)\[\/akcmrow\]/gi, function (_, body) {
    var name = (body.match(/\[akcmname\]([\s\S]*?)\[\/akcmname\]/i) || [,''])[1].replace('\u0410\u0442\u0430\u043a\u0430: \u0431\u043b\u0438\u0436\u043d\u0438\u0439', '\u0410\u0442\u0430\u043a\u0430 \u0431\u043b\u0438\u0436\u043d\u0438\u0439');
    var values = Array.from(body.matchAll(/\[akcmval\]([\s\S]*?)\[\/akcmval\]/gi)).map(function (m) { return (m[1].match(/\[akcmvalue\]([\s\S]*?)\[\/akcmvalue\]/i) || [,''])[1]; });
    if (!values.length) values = [(body.match(/\[akcmvalues?\]([\s\S]*?)\[\/akcmvalues?\]/i) || [,''])[1]];
    return '[tr][td]' + name + '[/td]' + values.map(function (v) { return '[td]' + v + '[/td]'; }).join('') + '[/tr]';
  });
  text = text.replace(/\[akcmrank\]([\s\S]*?)\[\/akcmrank\]/gi, function (_, body) { return row('\u0420\u0430\u043d\u0433: ' + (body.match(/\[akcmrankname\]([\s\S]*?)\[\/akcmrankname\]/i) || [,''])[1], (body.match(/\[akcmlist\]([\s\S]*?)\[\/akcmlist\]/i) || [,''])[1]); });
  text = text.replace(/\[akcmabilities\]([\s\S]*?)\[\/akcmabilities\]/gi, function (_, body) { return '[table]' + row('\u0421\u043f\u043e\u0441\u043e\u0431\u043d\u043e\u0441\u0442\u0438', body) + '[/table]'; });
  text = text.replace(/\[akcmequipment\]([\s\S]*?)\[\/akcmequipment\]/gi, function (_, body) { return '[table][tr][td]' + body.replace(/\[akcmsection\]([\s\S]*?)\[\/akcmsection\]/gi, '[b]$1[/b]\n').replace(/\[akcmequiprow\]([\s\S]*?)\[\/akcmequiprow\]/gi, function (_, entry) { return '\u2022 ' + entry.replace(/\[\/akcmvalue\]\s*\[akcm(?:name|small)\]/gi, ': ') + '\n'; }) + '[/td][/tr][/table]'; });
  return text.replace(/\[\/?(?:akcmskills|akcmcombat|akcmtechniques)\]/gi, function (tag) { return tag.indexOf('[/') === 0 ? '[/table]' : '[table]'; }).replace(/\[akcmsection\][\s\S]*?\[\/akcmsection\]/gi, '').replace(/\[\/akcmitem\]/gi, '\n').replace(/\[\/?akcm\w*\]/gi, '').replace(/\[\/?widepost\]/gi, '');
}
function akcmTemplateCode(raw) {
  raw = String(raw).replace(/\[\/?widepost\]/gi, '').trim();
  if (/\[akcm\]/i.test(raw)) return '[widepost]\n' + raw;
  var plain = function (s) { return s.replace(/\[[^\]]*\]/g, '').trim(); }, skills = [], combat = [], ranks = [], ability = '', level = '', sum = '', remaining = raw;
  var skillNames = /^(\u0427\u0430\u043a\u0440\u0430|\u0421\u0438\u043b\u0430|\u0421\u043a\u043e\u0440\u043e\u0441\u0442\u044c|\u0422\u0430\u043a\u0442\u0438\u043a\u0430|\u041d\u0438\u043d\u0434\u0437\u044e\u0446\u0443|\u0422\u0430\u0439\u0434\u0437\u044e\u0446\u0443|\u0413\u0435\u043d\u0434\u0437\u044e\u0446\u0443|\u0424\u0443\u0438\u043d\u0434\u0437\u044e\u0446\u0443|\u0417\u0434\u043e\u0440\u043e\u0432\u044c\u0435|\u0417\u043d\u0430\u043d\u0438\u044f)$/i;
  remaining = remaining.replace(/\[table[^\]]*\]([\s\S]*?)\[\/table\]/gi, function (table, body) {
    var handled = false, previous = '', unknown = [];
    body.replace(/\[tr[^\]]*\]([\s\S]*?)\[\/tr\]/gi, function (row, content) {
      var cells = Array.from(content.matchAll(/\[td[^\]]*\]([\s\S]*?)\[\/td\]/gi)).map(function (m) { return m[1]; });
      var label = plain(cells[0] || ''), value = cells.slice(1).join('\n');
      if (/^\u0423\u0440\u043e\u0432\u0435\u043d\u044c\s*:?$/i.test(label)) { level = plain(value); handled = true; }
      else if (skillNames.test(label)) { skills.push('[akcmskill][akcmname]' + label + '[/akcmname][akcmvalue]' + value + '[/akcmvalue][/akcmskill]'); handled = true; }
      else if (/^\u041e\u0431\u0449\u0430\u044f \u0441\u0443\u043c\u043c\u0430$/i.test(label)) { sum = value; handled = true; }
      else if (/^\u041e\u0431\u0449\u0430\u044f \u0441\u0443\u043c\u043c\u0430$/i.test(previous) && cells.length === 1) { sum = cells[0]; handled = true; }
      else if (/^\u0420\u0430\u043d\u0433\s*:/i.test(label)) { ranks.push('[akcmrank][akcmrankname]' + label.replace(/^\u0420\u0430\u043d\u0433\s*:\s*/i, '') + '[/akcmrankname][akcmlist]\n' + value.split(/\n+/).filter(function (s) { return s.trim(); }).map(function (s) { return '[akcmitem]' + s + '[/akcmitem]'; }).join('\n') + '\n[/akcmlist][/akcmrank]'); handled = true; }
      else if (/^\u0421\u043f\u043e\u0441\u043e\u0431\u043d\u043e\u0441\u0442\u0438$/i.test(label)) { ability = value; handled = true; }
      else if (/^(\u0411\u043e\u0435\u0441\u043f\u043e\u0441\u043e\u0431\u043d\u043e\u0441\u0442\u044c|\u0417\u0430\u043f\u0430\u0441\s+\u0427\u0430\u043a\u0440\u044b|\u0423\u0440\u043e\u043d|\u0417\u0430\u0449\u0438\u0442\u0430|\u041a\u043e\u043b\u0438\u0447\u0435\u0441\u0442\u0432\u043e \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u0439|\u0410\u0442\u0430\u043a\u0430|\u0423\u043a\u043b\u043e\u043d\u0435\u043d\u0438\u0435|\u0411\u0430\u0437\u043e\u0432\u044b\u0439 \u043a\u0440\u0438\u0442)/i.test(label) && cells.length >= 2) {
        var labels = /^\u0417\u0430\u043f\u0430\u0441/i.test(label) ? ['\u041e\u0431\u0449\u0438\u0439', '\u0421\u043a\u043e\u043d\u0446\u0435\u043d\u0442\u0440\u0438\u0440\u043e\u0432\u0430\u043d\u043d\u043e\u0439'] : ['\u041e\u0431\u044b\u0447\u043d\u044b\u0445', '\u0422\u0435\u0445\u043d\u0438\u043a\u0438'];
        value = cells.length === 3 ? '[akcmvalues]' + cells.slice(1).map(function (v, i) { return '[akcmval][akcmsmall]' + labels[i] + '[/akcmsmall][akcmvalue]' + v + '[/akcmvalue][/akcmval]'; }).join('') + '[/akcmvalues]' : '[akcmvalue]' + value + '[/akcmvalue]';
        combat.push('[akcmrow][akcmname]' + label + '[/akcmname]' + value + '[/akcmrow]'); handled = true;
      } else if (label && !/^(\u0421\u043a\u0438\u043b\u043b\u044b \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0430|\u0422\u0435\u0445\u043d\u0438\u043a\u0438 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0430)$/i.test(label)) unknown.push(row);
      previous = label;
    });
    return handled ? (unknown.length ? '[table]' + unknown.join('\n') + '[/table]' : '') : table;
  });
  if (!level || skills.length !== 10) throw new Error('\u041d\u0435 \u043d\u0430\u0439\u0434\u0435\u043d\u044b \u0443\u0440\u043e\u0432\u0435\u043d\u044c \u0438 \u0434\u0435\u0441\u044f\u0442\u044c \u0441\u043a\u0438\u043b\u043b\u043e\u0432. \u0418\u0441\u0445\u043e\u0434\u043d\u044b\u0439 \u043f\u043e\u0441\u0442 \u043e\u0441\u0442\u0430\u0432\u043b\u0435\u043d \u0431\u0435\u0437 \u0438\u0437\u043c\u0435\u043d\u0435\u043d\u0438\u0439.');
  remaining = remaining.replace(/\[table[^\]]*\]([\s\S]*?)\[\/table\]/gi, function (table, body) {
    if (!/\u042d\u041a\u0418\u041f\u0418\u0420\u041e\u0412\u041a\u0410 \u041f\u0415\u0420\u0421\u041e\u041d\u0410\u0416\u0410/i.test(plain(body))) return table;
    var parts = Array.from(body.matchAll(/\[td[^\]]*\]([\s\S]*?)\[\/td\]/gi)).map(function (m) { return m[1]; });
    return '[akcmequipment][akcmhead][akcmheadpart][akcmcaption]\u041b\u0438\u0447\u043d\u043e\u0435 \u0434\u0435\u043b\u043e \u00b7 \u0441\u043d\u0430\u0440\u044f\u0436\u0435\u043d\u0438\u0435[/akcmcaption][akcmtitle]\u042d\u043a\u0438\u043f\u0438\u0440\u043e\u0432\u043a\u0430[/akcmtitle][/akcmheadpart][/akcmhead]\n' + parts.slice(1).map(function (part) {
      var lines = part.split(/\n+/), title = plain(lines.shift()).replace(/^[\u25c8\u2694]\s*/, '');
      return '[akcmsection]' + title + '[/akcmsection][akcmequiplist]' + lines.filter(function (line) { return line.trim(); }).map(function (line) { var match = line.replace(/^\u2022\s*/, '').split(/\s+\u2014\s+|:\s+/); return '[akcmequiprow][akcmvalue]' + match.shift() + '[/akcmvalue][akcmname]' + match.join(' \u2014 ') + '[/akcmname][/akcmequiprow]'; }).join('\n') + '[/akcmequiplist]';
    }).join('\n') + '[/akcmequipment]';
  });
  return '[widepost]\n[akcm]\n[akcmhead][akcmheadpart][akcmcaption]\u041b\u0438\u0447\u043d\u043e\u0435 \u0434\u0435\u043b\u043e \u00b7 \u0445\u0430\u0440\u0430\u043a\u0442\u0435\u0440\u0438\u0441\u0442\u0438\u043a\u0438[/akcmcaption][akcmtitle]\u0423\u0440\u043e\u0432\u0435\u043d\u044c ' + level + '[/akcmtitle][/akcmheadpart][akcmheadpart][akcmsmall]\u041e\u0431\u0449\u0430\u044f \u0441\u0443\u043c\u043c\u0430[/akcmsmall][akcmvalue]' + sum + '[/akcmvalue][/akcmheadpart][/akcmhead]\n[akcmsection]\u0421\u043a\u0438\u043b\u043b\u044b \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0430[/akcmsection][akcmskills]\n' + skills.join('\n') + '\n[/akcmskills]\n[akcmsection]\u0411\u043e\u0435\u0432\u044b\u0435 \u043f\u0430\u0440\u0430\u043c\u0435\u0442\u0440\u044b[/akcmsection][akcmcombat]\n' + combat.join('\n') + '\n[/akcmcombat]\n[akcmsection]\u0422\u0435\u0445\u043d\u0438\u043a\u0438 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0430[/akcmsection][akcmtechniques]\n' + ranks.join('\n') + '\n[/akcmtechniques]\n[akcmsection]\u0421\u043f\u043e\u0441\u043e\u0431\u043d\u043e\u0441\u0442\u0438[/akcmsection][akcmabilities]' + ability + '[/akcmabilities]\n[/akcm]\n' + remaining.trim();
}
function akcmNormalizePost(post) {
  if (!post) return post;
  var clone = post.cloneNode(true), select = function (tag, scope) { return (scope || clone).querySelectorAll('.' + tag + ',.custom_tag_' + tag + ',.akcm-' + tag.slice(4) + ',.akcm__' + tag.slice(4) + ',[data-bbcode="' + tag + '"]'); };
  var skills = select('akcmskill');
  if (!skills.length) return post;
  var doc = post.ownerDocument, table = doc.createElement('table');
  function row(name, values) { var tr = table.insertRow(); tr.insertCell().textContent = name; values.forEach(function (value) { tr.insertCell().innerHTML = value; }); }
  var title = Array.from(select('akcmtitle')).find(function (n) { return /\u0423\u0440\u043e\u0432\u0435\u043d\u044c\s*\d+/i.test(n.textContent); });
  if (title) row('\u0423\u0440\u043e\u0432\u0435\u043d\u044c', [title.textContent.match(/\d+/)[0]]);
  var head = select('akcmhead')[0];
  if (head) { var sum = select('akcmvalue', head)[0]; if (sum) row('\u041e\u0431\u0449\u0430\u044f \u0441\u0443\u043c\u043c\u0430', [sum.innerHTML]); }
  Array.from(skills).concat(Array.from(select('akcmrow'))).forEach(function (node) {
    var name = select('akcmname', node)[0], vals = select('akcmval', node), values;
    if (!name) return;
    if (vals.length) values = Array.from(vals).map(function (v) { var value = select('akcmvalue', v)[0]; return value ? value.innerHTML : ''; });
    else { var value = select('akcmvalues', node)[0] || select('akcmvalue', node)[0]; values = [value ? value.innerHTML : '']; }
    var label = name.textContent.replace('\u0410\u0442\u0430\u043a\u0430: \u0431\u043b\u0438\u0436\u043d\u0438\u0439','\u0410\u0442\u0430\u043a\u0430 \u0431\u043b\u0438\u0436\u043d\u0438\u0439');
    if (/^\u0417\u0430\u0449\u0438\u0442\u0430 \u043e\u0442 \u044f\u0434\u043e\u0432/i.test(label)) label = '\u0417\u0430\u0449\u0438\u0442\u0430 \u043e\u0442 \u044f\u0434\u043e\u0432 \u0438 \u0431\u043e\u043b\u0435\u0437\u043d\u0435\u0439';
    row(label, values);
  });
  Array.from(select('akcmrank')).forEach(function (node) { var rank = select('akcmrankname', node)[0], list = select('akcmlist', node)[0]; if (rank && list) row('\u0420\u0430\u043d\u0433: ' + rank.textContent, [list.innerHTML]); });
  Array.from(select('akcmabilities')).forEach(function (node) { row('\u0421\u043f\u043e\u0441\u043e\u0431\u043d\u043e\u0441\u0442\u0438', [node.innerHTML]); });
  var equipment = select('akcmequipment')[0];
  var scopedInventory = typeof akcmThirdSection === 'function' ? akcmThirdSection(clone, '\u0418\u043d\u0432\u0435\u043d\u0442\u0430\u0440\u044c') : clone;
  var inventory = scopedInventory && scopedInventory !== clone ? scopedInventory : Array.from(clone.querySelectorAll('.spoiler-box,details')).find(function (node) { var title=node.querySelector(':scope > div:first-child,:scope > summary');return title&&/^\u0438\u043d\u0432\u0435\u043d\u0442\u0430\u0440\u044c$/i.test(title.textContent.trim()); });
  var free = clone.textContent.match(/-?\s*\u0441\u0432\u043e\u0431\u043e\u0434\u043d\u044b\u0439 \u0441\u043b\u043e\u0442 \u0442\u0435\u0445\u043d\u0438\u043a\u0438 \u043b\u044e\u0431\u043e\u0433\u043e \u0440\u0430\u043d\u0433\u0430/gi) || [];
  clone.innerHTML = ''; clone.appendChild(table);
  free.forEach(function (text) { var p=doc.createElement('p');p.textContent=text;clone.appendChild(p); });
  if (equipment) {
    Array.from(select('akcmequiprow', equipment)).forEach(function (entry) { var value=select('akcmvalue',entry)[0], name=select('akcmname',entry)[0]||select('akcmsmall',entry)[0];entry.textContent='\u2022 '+(value?value.textContent:'')+(name?' \u2014 '+name.textContent:''); });
    clone.appendChild(equipment);
  }
  if (inventory) clone.appendChild(inventory);
  return clone;
}

// Scope third-post readers to the requested shopcard section; legacy cards remain supported.
function akcmThirdSection(post, title) {
  if (!post) return post;
  var sections = post.querySelectorAll('.shopsection,.custom_tag_shopsection,.shop-section,.shop__section,[data-bbcode="shopsection"]');
  for (var i = 0; i < sections.length; i++) {
    var heading = sections[i].querySelector('.shoptitle,.custom_tag_shoptitle,.shop-title,.shop__title,[data-bbcode="shoptitle"]');
    if (heading && heading.textContent.trim().toLowerCase().replace(/\u0451/g,'\u0435') === title.toLowerCase().replace(/\u0451/g,'\u0435')) return sections[i];
  }
  return post;
}
/* Native MyBB second-post editor. One explicit save, no automatic retry. */
function akcmPostTarget(doc) {
  var content = doc.querySelectorAll('.post-content')[1], post = content && content.closest('.post');
  var id = post && (post.id.match(/^p(\d+)$/) || [])[1];
  var authorLink = post && post.querySelector('.pa-author a[href*="profile.php"]');
  var author = authorLink ? new URL(authorLink.getAttribute('href'), location.href).searchParams.get('id') : '';
  return id ? {id: id, author: author || ''} : null;
}
function akcmPostTargetById(doc, postId) {
  var content = doc.getElementById('p' + postId + '-content') || doc.querySelector('#p' + postId + ' .post-content');
  var post = content && content.closest('.post');
  if (!content) return null;
  var authorLink = post && post.querySelector('.pa-author a[href*="profile.php"]');
  var author = authorLink ? new URL(authorLink.getAttribute('href'), location.href).searchParams.get('id') : '';
  return {id: String(postId), author: author || ''};
}
function akcmCanEdit(target) {
  return !!target && [1, 2, 5].indexOf(Number(window.GroupID)) !== -1;
}
async function akcmReadTechnical(topicId) {
  if (!/^\d+$/.test(String(topicId))) throw new Error('\u041d\u0435 \u0432\u044b\u0431\u0440\u0430\u043d\u043e \u043b\u0438\u0447\u043d\u043e\u0435 \u0434\u0435\u043b\u043e.');
  var doc = await akatsukiNetwork().document('/viewtopic.php?id=' + topicId, true), target = akcmPostTarget(doc);
  if (!akcmCanEdit(target)) throw new Error('\u041e\u0431\u043d\u043e\u0432\u0438\u0442\u044c \u043f\u043e\u0441\u0442 \u043c\u043e\u0436\u0435\u0442 \u0442\u043e\u043b\u044c\u043a\u043e \u0430\u0434\u043c\u0438\u043d\u0438\u0441\u0442\u0440\u0430\u0442\u043e\u0440 \u0438\u043b\u0438 \u043c\u043e\u0434\u0435\u0440\u0430\u0442\u043e\u0440.');
  var edit = await akatsukiNetwork().document('/edit.php?id=' + target.id, true), field = edit.querySelector('textarea[name="req_message"]');
  if (!field || !field.form) throw new Error('\u0424\u043e\u0440\u043c\u0430 \u0440\u0435\u0434\u0430\u043a\u0442\u0438\u0440\u043e\u0432\u0430\u043d\u0438\u044f \u0432\u0442\u043e\u0440\u043e\u0433\u043e \u043f\u043e\u0441\u0442\u0430 \u043d\u0435\u0434\u043e\u0441\u0442\u0443\u043f\u043d\u0430.');
  return {target: target, raw: field.value, topicId: String(topicId)};
}
async function akcmReadPost(topicId, postId) {
  if (!/^\d+$/.test(String(topicId)) || !/^\d+$/.test(String(postId))) throw new Error('\u041d\u0435 \u0432\u044b\u0431\u0440\u0430\u043d \u043f\u043e\u0441\u0442 \u0434\u043b\u044f \u043e\u0431\u043d\u043e\u0432\u043b\u0435\u043d\u0438\u044f.');
  var target = {id: String(postId), author: ''};
  var edit = await akatsukiNetwork().document('/edit.php?id=' + target.id, true), field = edit.querySelector('textarea[name="req_message"]');
  if (!field || !field.form) throw new Error('\u0424\u043e\u0440\u043c\u0430 \u0440\u0435\u0434\u0430\u043a\u0442\u0438\u0440\u043e\u0432\u0430\u043d\u0438\u044f \u043f\u043e\u0441\u0442\u0430 \u043d\u0435\u0434\u043e\u0441\u0442\u0443\u043f\u043d\u0430 \u0434\u043b\u044f \u0442\u0435\u043a\u0443\u0449\u0435\u0433\u043e \u0430\u043a\u043a\u0430\u0443\u043d\u0442\u0430.');
  return {target: target, raw: field.value, topicId: String(topicId), postId: String(postId)};
}
async function akcmSavePost(snapshot, text) {
  if (!snapshot || !snapshot.target) throw new Error('\u0421\u043d\u0430\u0447\u0430\u043b\u0430 \u0437\u0430\u043d\u043e\u0432\u043e \u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u0435 \u043f\u043e\u0441\u0442 \u041d\u041f\u0421.');
  var fresh = await akcmReadPost(snapshot.topicId, snapshot.postId);
  if (fresh.target.id !== snapshot.target.id || fresh.raw !== snapshot.raw) throw new Error('\u041f\u043e\u0441\u0442 \u0438\u0437\u043c\u0435\u043d\u0438\u043b\u0441\u044f \u043f\u043e\u0441\u043b\u0435 \u0437\u0430\u0433\u0440\u0443\u0437\u043a\u0438. \u0417\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u0435 \u0435\u0433\u043e \u0437\u0430\u043d\u043e\u0432\u043e \u043f\u0435\u0440\u0435\u0434 \u0441\u043e\u0445\u0440\u0430\u043d\u0435\u043d\u0438\u0435\u043c.');
  var frame = document.createElement('iframe'); frame.hidden = true; frame.title = '\u0421\u043e\u0445\u0440\u0430\u043d\u0435\u043d\u0438\u0435 \u043f\u043e\u0441\u0442\u0430 \u041d\u041f\u0421';
  function navigate(start) { return new Promise(function (resolve, reject) {
    var timer = setTimeout(function () { frame.onload = null; reject(new Error('\u041d\u0435\u0442 \u043f\u043e\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043d\u0438\u044f \u0441\u043e\u0445\u0440\u0430\u043d\u0435\u043d\u0438\u044f. \u041f\u0440\u043e\u0432\u0435\u0440\u044c\u0442\u0435 \u043f\u043e\u0441\u0442 \u043f\u0435\u0440\u0435\u0434 \u043f\u043e\u0432\u0442\u043e\u0440\u043d\u043e\u0439 \u043f\u043e\u043f\u044b\u0442\u043a\u043e\u0439.')); }, 30000);
    frame.onload = function () { clearTimeout(timer); frame.onload = null; resolve(frame.contentDocument); };
    try { start(); } catch (e) { clearTimeout(timer); reject(e); }
  }); }
  try {
    var doc = await navigate(function () { frame.src = '/edit.php?id=' + fresh.target.id; document.body.appendChild(frame); });
    var field = doc.querySelector('textarea[name="req_message"]'), form = field && field.form;
    if (!form) throw new Error('\u0424\u043e\u0440\u043c\u0430 \u0441\u043e\u0445\u0440\u0430\u043d\u0435\u043d\u0438\u044f \u043d\u0435\u0434\u043e\u0441\u0442\u0443\u043f\u043d\u0430.');
    var action = new URL(form.getAttribute('action') || frame.src, location.href);
    if (action.origin !== location.origin || action.pathname !== '/edit.php' || action.searchParams.get('id') !== fresh.target.id) throw new Error('\u041d\u0435\u043a\u043e\u0440\u0440\u0435\u043a\u0442\u043d\u0430\u044f \u0444\u043e\u0440\u043c\u0430 \u0441\u043e\u0445\u0440\u0430\u043d\u0435\u043d\u0438\u044f.');
    if (field.value !== snapshot.raw) throw new Error('\u041f\u043e\u0441\u0442 \u0443\u0436\u0435 \u0438\u0437\u043c\u0435\u043d\u0451\u043d. \u0417\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u0435 \u0435\u0433\u043e \u0437\u0430\u043d\u043e\u0432\u043e.');
    var win = frame.contentWindow;
    Object.getOwnPropertyDescriptor(win.HTMLTextAreaElement.prototype, 'value').set.call(field, text);
    field.dispatchEvent(new win.Event('input', {bubbles:true})); field.dispatchEvent(new win.Event('change', {bubbles:true}));
    form.addEventListener('formdata', function (event) { event.formData.set('req_message', text); });
    var button = form.querySelector('[type="submit"][name="update"],[type="submit"][name="submit"]');
    if (!button) throw new Error('\u041a\u043d\u043e\u043f\u043a\u0430 \u0441\u043e\u0445\u0440\u0430\u043d\u0435\u043d\u0438\u044f \u0444\u043e\u0440\u043c\u044b \u043d\u0435 \u043d\u0430\u0439\u0434\u0435\u043d\u0430.');
    await navigate(function () { button.click(); });
    var verified = await akcmReadPost(snapshot.topicId, snapshot.postId);
    if (verified.raw.replace(/\r\n/g,'\n').trim() !== text.replace(/\r\n/g,'\n').trim()) throw new Error('\u0424\u043e\u0440\u0443\u043c \u043d\u0435 \u043f\u043e\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u043b \u043d\u043e\u0432\u044b\u0439 \u0442\u0435\u043a\u0441\u0442. \u041f\u0440\u043e\u0432\u0435\u0440\u044c\u0442\u0435 \u043f\u043e\u0441\u0442.');
    return verified;
  } finally { frame.remove(); }
}
async function akcmSaveTechnical(snapshot, text) {
  if (!snapshot || !akcmCanEdit(snapshot.target)) throw new Error('\u041d\u0435\u0442 \u043f\u0440\u0430\u0432 \u043d\u0430 \u043e\u0431\u043d\u043e\u0432\u043b\u0435\u043d\u0438\u0435 \u043f\u043e\u0441\u0442\u0430.');
  var fresh = await akcmReadTechnical(snapshot.topicId);
  if (fresh.target.id !== snapshot.target.id || fresh.raw !== snapshot.raw) throw new Error('\u0412\u0442\u043e\u0440\u043e\u0439 \u043f\u043e\u0441\u0442 \u0438\u0437\u043c\u0435\u043d\u0438\u043b\u0441\u044f \u043f\u043e\u0441\u043b\u0435 \u0437\u0430\u0433\u0440\u0443\u0437\u043a\u0438. \u0417\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u0435 \u0435\u0433\u043e \u0437\u0430\u043d\u043e\u0432\u043e \u043f\u0435\u0440\u0435\u0434 \u0441\u043e\u0445\u0440\u0430\u043d\u0435\u043d\u0438\u0435\u043c.');
  var frame = document.createElement('iframe'); frame.hidden = true; frame.title = '\u0421\u043e\u0445\u0440\u0430\u043d\u0435\u043d\u0438\u0435 \u043b\u0438\u0447\u043d\u043e\u0433\u043e \u0434\u0435\u043b\u0430';
  function navigate(start) { return new Promise(function (resolve, reject) {
    var timer = setTimeout(function () { frame.onload = null; reject(new Error('\u041d\u0435\u0442 \u043f\u043e\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043d\u0438\u044f \u0441\u043e\u0445\u0440\u0430\u043d\u0435\u043d\u0438\u044f. \u041f\u0440\u043e\u0432\u0435\u0440\u044c\u0442\u0435 \u043f\u043e\u0441\u0442 \u043f\u0435\u0440\u0435\u0434 \u043f\u043e\u0432\u0442\u043e\u0440\u043d\u043e\u0439 \u043f\u043e\u043f\u044b\u0442\u043a\u043e\u0439.')); }, 30000);
    frame.onload = function () { clearTimeout(timer); frame.onload = null; resolve(frame.contentDocument); };
    try { start(); } catch (e) { clearTimeout(timer); reject(e); }
  }); }
  try {
    var doc = await navigate(function () { frame.src = '/edit.php?id=' + fresh.target.id; document.body.appendChild(frame); });
    var field = doc.querySelector('textarea[name="req_message"]'), form = field && field.form;
    if (!form) throw new Error('\u0424\u043e\u0440\u043c\u0430 \u0441\u043e\u0445\u0440\u0430\u043d\u0435\u043d\u0438\u044f \u043d\u0435\u0434\u043e\u0441\u0442\u0443\u043f\u043d\u0430.');
    var action = new URL(form.getAttribute('action') || frame.src, location.href);
    if (action.origin !== location.origin || action.pathname !== '/edit.php' || action.searchParams.get('id') !== fresh.target.id) throw new Error('\u041d\u0435\u043a\u043e\u0440\u0440\u0435\u043a\u0442\u043d\u0430\u044f \u0444\u043e\u0440\u043c\u0430 \u0441\u043e\u0445\u0440\u0430\u043d\u0435\u043d\u0438\u044f.');
    if (field.value !== snapshot.raw) throw new Error('\u0412\u0442\u043e\u0440\u043e\u0439 \u043f\u043e\u0441\u0442 \u0443\u0436\u0435 \u0438\u0437\u043c\u0435\u043d\u0451\u043d. \u0417\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u0435 \u0435\u0433\u043e \u0437\u0430\u043d\u043e\u0432\u043e.');
    var win = frame.contentWindow;
    Object.getOwnPropertyDescriptor(win.HTMLTextAreaElement.prototype, 'value').set.call(field, text);
    field.dispatchEvent(new win.Event('input', {bubbles:true})); field.dispatchEvent(new win.Event('change', {bubbles:true}));
    form.addEventListener('formdata', function (event) { event.formData.set('req_message', text); });
    var button = form.querySelector('[type="submit"][name="update"],[type="submit"][name="submit"]');
    if (!button) throw new Error('\u041a\u043d\u043e\u043f\u043a\u0430 \u0441\u043e\u0445\u0440\u0430\u043d\u0435\u043d\u0438\u044f \u0444\u043e\u0440\u043c\u044b \u043d\u0435 \u043d\u0430\u0439\u0434\u0435\u043d\u0430.');
    await navigate(function () { button.click(); });
    var verified = await akcmReadTechnical(snapshot.topicId);
    if (verified.raw.replace(/\r\n/g,'\n').trim() !== text.replace(/\r\n/g,'\n').trim()) throw new Error('\u0424\u043e\u0440\u0443\u043c \u043d\u0435 \u043f\u043e\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u043b \u043d\u043e\u0432\u044b\u0439 \u0442\u0435\u043a\u0441\u0442. \u041f\u0440\u043e\u0432\u0435\u0440\u044c\u0442\u0435 \u0432\u0442\u043e\u0440\u043e\u0439 \u043f\u043e\u0441\u0442.');
    return verified;
  } finally { frame.remove(); }
}
/* CHARACTER_TEMPLATE_END */

/* NETWORK_HELPER_START */
/* Akatsuki request scheduler v2. No global fetch/XHR patching. */
function akatsukiNetwork() {
  var host = window;
  try { if (window.parent && window.parent.location.origin === window.location.origin) host = window.parent; } catch (_) {}
  if (host.AkatsukiNetworkV2) return host.AkatsukiNetworkV2;
  var queue = [], pending = new Map(), cache = new Map(), active = 0, timer = null, nextStart = 0, blockedUntil = 0;
  try { blockedUntil = Number(host.localStorage.getItem('akatsuki-network-pause')) || 0; } catch (_) {}
  var GAP = 200, CONCURRENCY = 3, MAX_QUEUE = 80, MAX_CACHE = 96;
  function pause(ms) { return new Promise(function (resolve) { setTimeout(resolve, ms); }); }
  function unavailable() { return new Error('\u0420\u2014\u0420\u00b0\u0420\u0456\u0421\u0402\u0421\u0453\u0420\u00b7\u0420\u0454\u0420\u00b0 \u0420\u0457\u0421\u0402\u0420\u0451\u0420\u0455\u0421\u0403\u0421\u201a\u0420\u00b0\u0420\u0405\u0420\u0455\u0420\u0406\u0420\u00bb\u0420\u00b5\u0420\u0405\u0420\u00b0 \u0420\u0457\u0420\u0455\u0421\u0403\u0420\u00bb\u0420\u00b5 \u0420\u0455\u0421\u20ac\u0420\u0451\u0420\u00b1\u0420\u0454\u0420\u0451 \u0421\u201e\u0420\u0455\u0421\u0402\u0421\u0453\u0420\u0458\u0420\u00b0. \u0420\u045f\u0420\u0455\u0420\u0406\u0421\u201a\u0420\u0455\u0421\u0402\u0420\u0451\u0421\u201a\u0420\u00b5 \u0420\u0406\u0421\u0402\u0421\u0453\u0421\u2021\u0420\u0405\u0421\u0453\u0421\u040b \u0420\u0457\u0420\u0455\u0420\u00b7\u0420\u00b6\u0420\u00b5.'); }
  function canonical(value) {
    var url = new URL(value, window.location.href);
    if (!/^https?:$/.test(url.protocol)) throw new Error('\u0420\u045c\u0420\u00b5\u0420\u0491\u0420\u0455\u0420\u0457\u0421\u0453\u0421\u0403\u0421\u201a\u0420\u0451\u0420\u0458\u0421\u2039\u0420\u2116 \u0420\u00b0\u0420\u0491\u0421\u0402\u0420\u00b5\u0421\u0403 \u0420\u00b7\u0420\u00b0\u0420\u0456\u0421\u0402\u0421\u0453\u0420\u00b7\u0420\u0454\u0420\u0451');
    url.hash = ''; url.searchParams.delete('_'); url.searchParams.delete('_akcm');
    url.searchParams.sort();
    return url.href;
  }
  function stop(error) {
    var retry = error && error.retryAfter;
    var wait = retry ? Math.max(60000, retry) : /^(403|429|503)$/.test(String(error && error.status)) ? 300000 : 60000;
    blockedUntil = Math.max(blockedUntil, Date.now() + wait);
    // Notify same-origin tabs only on failure; no storage polling on page load.
    try { if (host.localStorage) host.localStorage.setItem('akatsuki-network-pause', String(blockedUntil)); } catch (_) {}
  }
  if (host.addEventListener) host.addEventListener('storage', function (event) {
    if (event.key === 'akatsuki-network-pause') blockedUntil = Math.max(blockedUntil, Number(event.newValue) || 0);
  });
  async function launch(job) {
    try {
      var locks = host.navigator && host.navigator.locks;
      // Coordinate start rate across tabs, never hold a lock for the response.
      if (locks) await locks.request('akatsuki-forum-network-v2-start', function () { return pause(GAP); });
      if (Date.now() < blockedUntil) throw unavailable();
      var value;
      try { value = await job.task(); }
      catch (error) { stop(error); throw error; }
      if (job.ttl) {
        cache.set(job.key, { value: value, expires: Date.now() + job.ttl });
        while (cache.size > MAX_CACHE) cache.delete(cache.keys().next().value);
      }
      job.resolve(value);
    } catch (error) { job.reject(error); }
    finally { pending.delete(job.key); active -= 1; drain(); }
  }
  function drain() {
    if (timer !== null || !queue.length || active >= CONCURRENCY) return;
    if (Date.now() < blockedUntil) {
      while (queue.length) { var stopped = queue.shift(); pending.delete(stopped.key); stopped.reject(unavailable()); }
      return;
    }
    var wait = nextStart - Date.now();
    if (wait > 0) { timer = setTimeout(function () { timer = null; drain(); }, wait); return; }
    var job = queue.shift();
    active += 1;
    nextStart = Date.now() + GAP;
    launch(job);
    drain();
  }
  function request(key, task, ttl) {
    if (pending.has(key)) return pending.get(key);
    var saved = cache.get(key);
    if (saved && saved.expires > Date.now()) return Promise.resolve(saved.value);
    cache.delete(key);
    if (Date.now() < blockedUntil) return Promise.reject(unavailable());
    if (queue.length >= MAX_QUEUE) return Promise.reject(new Error('\u0420\u040e\u0420\u00bb\u0420\u0451\u0421\u20ac\u0420\u0454\u0420\u0455\u0420\u0458 \u0420\u0458\u0420\u0405\u0420\u0455\u0420\u0456\u0420\u0455 \u0421\u0403\u0421\u201a\u0421\u0402\u0420\u00b0\u0420\u0405\u0420\u0451\u0421\u2020 \u0420\u0491\u0420\u00bb\u0421\u040f \u0420\u0455\u0420\u0491\u0420\u0405\u0420\u0455\u0420\u2116 \u0420\u00b7\u0420\u00b0\u0420\u0456\u0421\u0402\u0421\u0453\u0420\u00b7\u0420\u0454\u0420\u0451. \u0420\u0408\u0421\u201a\u0420\u0455\u0421\u2021\u0420\u0405\u0420\u0451\u0421\u201a\u0420\u00b5 \u0420\u0406\u0421\u2039\u0420\u00b1\u0420\u0455\u0421\u0402.'));
    var promise = new Promise(function (resolve, reject) { queue.push({ key: key, task: task, ttl: ttl || 0, resolve: resolve, reject: reject }); });
    pending.set(key, promise); drain(); return promise;
  }
  function documentRequest(value, fresh) {
    var url;
    try { url = canonical(value); } catch (error) { return Promise.reject(error); }
    var key = 'document:' + url;
    if (fresh) cache.delete(key);
    return request(key, function () {
      return new Promise(function (resolve, reject) {
        var xhr = new XMLHttpRequest();
        xhr.open('GET', url, true); xhr.responseType = 'document'; xhr.timeout = 30000;
        xhr.withCredentials = new URL(url).origin === window.location.origin;
        xhr.onload = function () {
          if (xhr.status < 200 || xhr.status >= 400) {
            var error = new Error('HTTP ' + xhr.status); error.status = xhr.status;
            var retry = xhr.getResponseHeader('Retry-After');
            error.retryAfter = /^\d+$/.test(retry || '') ? Number(retry) * 1000 : Math.max(0, Date.parse(retry) - Date.now()) || 0;
            reject(error); return;
          }
          var doc = xhr.responseXML || xhr.response;
          if (!doc || !doc.querySelector) { reject(new Error('\u0420\u045f\u0421\u0453\u0421\u0403\u0421\u201a\u0420\u0455\u0420\u2116 HTML-\u0420\u0491\u0420\u0455\u0420\u0454\u0421\u0453\u0420\u0458\u0420\u00b5\u0420\u0405\u0421\u201a')); return; }
          resolve(doc);
        };
        xhr.onerror = xhr.ontimeout = xhr.onabort = function () { reject(new Error('\u0420\u045b\u0421\u20ac\u0420\u0451\u0420\u00b1\u0420\u0454\u0420\u00b0 \u0421\u0403\u0420\u00b5\u0421\u201a\u0420\u0451 \u0420\u0451\u0420\u00bb\u0420\u0451 \u0421\u201a\u0420\u00b0\u0420\u2116\u0420\u0458-\u0420\u00b0\u0421\u0453\u0421\u201a \u0420\u00b7\u0420\u00b0\u0420\u0456\u0421\u0402\u0421\u0453\u0420\u00b7\u0420\u0454\u0420\u0451')); };
        xhr.send();
      });
    }, fresh ? 0 : (/^\/viewtopic\.php$/.test(new URL(url).pathname) && /^(73|74|75|76|77|78|79|82|83)$/.test(new URL(url).searchParams.get('id') || '') ? 600000 : 60000));
  }
  host.AkatsukiNetworkV2 = { request: request, document: documentRequest, canonical: canonical };
  return host.AkatsukiNetworkV2;
}

/* NETWORK_HELPER_END */
  const RANKS = ['E','D','C','B','A','S','ANY'];
  const SLOT_PRICES = {E:8,D:16,C:30,B:60,A:120,S:240};
  const LEVEL_SLOTS = [null,[5,2,1,0,0,0,0],[5,3,1,0,0,0,0],[5,4,1,0,0,0,0],[5,4,2,0,0,0,0],[5,5,2,1,0,0,0],[5,5,3,1,0,0,0],[5,5,4,1,0,0,0],[5,5,4,2,0,0,0],[5,5,4,3,1,0,0],[5,5,5,3,1,0,0],[5,5,5,4,1,0,0],[5,5,5,4,2,0,0],[5,5,5,4,3,1,0],[5,5,5,5,3,1,0],[5,5,5,5,4,1,0],[5,5,5,5,4,2,0],[5,5,5,5,5,3,0],[5,5,5,5,5,3,1],[5,5,5,5,5,3,2],[5,5,5,5,5,3,3]];
  const DEFAULT_KITS = [
    {id:'shinobi',title:'\u0421\u0442\u0430\u043d\u0434\u0430\u0440\u0442\u043d\u044b\u0439 \u043d\u0430\u0431\u043e\u0440 \u0448\u0438\u043d\u043e\u0431\u0438',category:'\u041d\u0430\u0431\u043e\u0440 \u0448\u0438\u043d\u043e\u0431\u0438',description:'',items:[['\u041a\u0443\u043d\u0430\u0439',10,'\u0448\u0442.'],['\u0421\u044e\u0440\u0438\u043a\u0435\u043d',15,'\u0448\u0442.'],['\u0421\u0435\u043d\u0431\u043e\u043d',30,'\u0448\u0442.'],['\u0414\u044b\u043c\u043e\u0432\u0430\u044f \u0431\u043e\u043c\u0431\u0430',3,'\u0448\u0442.'],['\u0412\u0437\u0440\u044b\u0432\u043d\u0430\u044f \u043f\u0435\u0447\u0430\u0442\u044c',5,'\u0448\u0442.'],['\u0421\u0432\u0435\u0442\u043e\u0432\u0430\u044f \u0431\u043e\u043c\u0431\u0430',2,'\u0448\u0442.'],['\u041b\u0435\u0441\u043a\u0430',10,'\u043c'],['\u0421\u0432\u0438\u0442\u043e\u043a \u0434\u043b\u044f \u0445\u0440\u0430\u043d\u0435\u043d\u0438\u044f',8,'\u0448\u0442.'],['\u041c\u0435\u0434\u0438\u0446\u0438\u043d\u0441\u043a\u0438\u0439 \u043d\u0430\u0431\u043e\u0440',1,'\u0448\u0442.'],['\u041f\u0440\u043e\u0434\u043e\u0432\u043e\u043b\u044c\u0441\u0442\u0432\u0435\u043d\u043d\u0430\u044f \u043f\u0438\u043b\u044e\u043b\u044f',3,'\u0448\u0442.']]},
    {id:'medical',title:'\u041c\u0435\u0434\u0438\u0446\u0438\u043d\u0441\u043a\u0438\u0439 \u043d\u0430\u0431\u043e\u0440',category:'\u041c\u0435\u0434\u0438\u0446\u0438\u043d\u0441\u043a\u0438\u0439 \u043d\u0430\u0431\u043e\u0440',description:'',items:[['\u041a\u043e\u043c\u043f\u043b\u0435\u043a\u0442 \u0434\u043b\u044f \u043f\u0435\u0440\u0435\u0432\u044f\u0437\u043e\u043a',2,'\u0448\u0442.'],['\u0416\u0433\u0443\u0442 \u043a\u0440\u043e\u0432\u043e\u043e\u0441\u0442\u0430\u043d\u0430\u0432\u043b\u0438\u0432\u0430\u044e\u0449\u0438\u0439',4,'\u0448\u0442.'],['\u041e\u0431\u0435\u0437\u0437\u0430\u0440\u0430\u0436\u0438\u0432\u0430\u044e\u0449\u0438\u0439 \u0440\u0430\u0441\u0442\u0432\u043e\u0440',1,'\u0448\u0442.'],['\u041c\u0430\u0437\u044c \u0437\u0430\u0436\u0438\u0432\u043b\u044f\u044e\u0449\u0430\u044f',1,'\u0448\u0442.'],['\u041f\u0438\u043b\u044e\u043b\u044f, \u0432\u043e\u0441\u0441\u0442\u0430\u043d\u0430\u0432\u043b\u0438\u0432\u0430\u044e\u0449\u0430\u044f \u0447\u0430\u043a\u0440\u0443 \u043d\u0430 10%',5,'\u0448\u0442.'],['\u0418\u043d\u044a\u0435\u043a\u0446\u0438\u043e\u043d\u043d\u0430\u044f \u0430\u043c\u043f\u0443\u043b\u0430 \u043f\u0443\u0441\u0442\u0430\u044f',5,'\u0448\u0442.'],['\u0418\u043d\u044a\u0435\u043a\u0446\u0438\u043e\u043d\u043d\u0430\u044f \u0430\u043c\u043f\u0443\u043b\u0430 \u0441 \u0430\u0434\u0440\u0435\u043d\u0430\u043b\u0438\u043d\u043e\u043c',2,'\u0448\u0442.'],['\u0418\u043d\u044a\u0435\u043a\u0446\u0438\u043e\u043d\u043d\u0430\u044f \u0430\u043c\u043f\u0443\u043b\u0430 \u0441\u043e \u0441\u0440\u0435\u0434\u0441\u0442\u0432\u043e\u043c, \u0441\u0442\u0438\u043c\u0443\u043b\u0438\u0440\u0443\u044e\u0449\u0438\u043c \u043a\u0440\u043e\u0432\u0435\u0442\u0432\u043e\u0440\u0435\u043d\u0438\u0435',2,'\u0448\u0442.'],['\u0418\u043d\u044a\u0435\u043a\u0446\u0438\u043e\u043d\u043d\u0430\u044f \u0430\u043c\u043f\u0443\u043b\u0430 \u0441 \u043e\u0431\u0435\u0437\u0431\u043e\u043b\u0438\u0432\u0430\u044e\u0449\u0438\u043c',3,'\u0448\u0442.']]},
    {id:'cosmetic',title:'\u041a\u043e\u0441\u043c\u0435\u0442\u0438\u0447\u0435\u0441\u043a\u0438\u0439 \u043d\u0430\u0431\u043e\u0440 \u043a\u0443\u043d\u043e\u0438\u0447\u0438',category:'\u041a\u043e\u0441\u043c\u0435\u0442\u0438\u0447\u0435\u0441\u043a\u0438\u0439 \u043d\u0430\u0431\u043e\u0440 \u043a\u0443\u043d\u043e\u0438\u0447\u0438',description:'\u0418\u0441\u043f\u043e\u043b\u044c\u0437\u0443\u044f \u043a\u0430\u0436\u0434\u044b\u0439 \u0438\u0437 \u043f\u0440\u0435\u0434\u043c\u0435\u0442\u043e\u0432 \u0432 \u043d\u0430\u0431\u043e\u0440\u0435 \u043f\u043e \u043d\u0430\u0437\u043d\u0430\u0447\u0435\u043d\u0438\u044e, \u043a\u0443\u043d\u043e\u0438\u0447\u0438 \u0442\u0440\u0430\u0442\u0438\u0442 \u043d\u0430 \u044d\u0442\u043e 1 \u043e\u0431\u0449\u0435\u0435 \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u0435. \u0415\u0441\u043b\u0438 \u0431\u0443\u0434\u0443\u0442 \u0438\u0441\u043f\u043e\u043b\u044c\u0437\u043e\u0432\u0430\u043d\u044b \u0432\u0441\u0435 \u043f\u0440\u0435\u0434\u043c\u0435\u0442\u044b \u0438\u0437 \u043d\u0430\u0431\u043e\u0440\u0430 \u043f\u043e\u0434\u0440\u044f\u0434, \u0432\u0430\u0448\u0430 [b]\u0442\u0430\u043a\u0442\u0438\u043a\u0430[/b] \u0443\u0432\u0435\u043b\u0438\u0447\u0438\u0442\u0441\u044f \u043d\u0430 [b]+1[/b], \u0441 \u043c\u0430\u0441\u043e\u0447\u043a\u043e\u0439 \u0434\u043b\u044f \u043b\u0438\u0446\u0430 [b]+2[/b], \u0434\u043e \u043a\u043e\u043d\u0446\u0430 \u0441\u044e\u0436\u0435\u0442\u043d\u043e\u0433\u043e \u0434\u043d\u044f.',items:[['\u0414\u0443\u0445\u0438',1,'\u0444\u043b\u0430\u043a\u043e\u043d (10 \u043f\u0440\u0438\u043c\u0435\u043d\u0435\u043d\u0438\u0439)'],['\u041c\u0430\u0441\u043e\u0447\u043a\u0430 \u0434\u043b\u044f \u043b\u0438\u0446\u0430',5,'\u0448\u0442.'],['\u041a\u0440\u0435\u043c \u0443\u0432\u043b\u0430\u0436\u043d\u044f\u044e\u0449\u0438\u0439',1,'\u0448\u0442. (10 \u043f\u0440\u0438\u043c\u0435\u043d\u0435\u043d\u0438\u0439)'],['\u0422\u0435\u043d\u0438',1,'\u043f\u0430\u043b\u0435\u0442\u043a\u0430 (10 \u043f\u0440\u0438\u043c\u0435\u043d\u0435\u043d\u0438\u0439)'],['\u041b\u0430\u043a \u0434\u043b\u044f \u043d\u043e\u0433\u0442\u0435\u0439',1,'\u0444\u043b\u0430\u043a\u043e\u043d (10 \u043f\u0440\u0438\u043c\u0435\u043d\u0435\u043d\u0438\u0439)'],['\u0422\u043e\u043d\u0430\u043b\u044c\u043d\u044b\u0439 \u043a\u0440\u0435\u043c',1,'\u0448\u0442. (10 \u043f\u0440\u0438\u043c\u0435\u043d\u0435\u043d\u0438\u0439)'],['\u0420\u0443\u043c\u044f\u043d\u0430',1,'\u0448\u0442. (10 \u043f\u0440\u0438\u043c\u0435\u043d\u0435\u043d\u0438\u0439)'],['\u0411\u043b\u0435\u0441\u043a \u0434\u043b\u044f \u0433\u0443\u0431',1,'\u0448\u0442. (10 \u043f\u0440\u0438\u043c\u0435\u043d\u0435\u043d\u0438\u0439)'],['\u041f\u043e\u043c\u0430\u0434\u0430',1,'\u0448\u0442. (10 \u043f\u0440\u0438\u043c\u0435\u043d\u0435\u043d\u0438\u0439)'],['\u0422\u0443\u0448\u044c \u0434\u043b\u044f \u0440\u0435\u0441\u043d\u0438\u0446',1,'\u0448\u0442. (10 \u043f\u0440\u0438\u043c\u0435\u043d\u0435\u043d\u0438\u0439)'],['\u041c\u0430\u0441\u0441\u0430\u0436\u0435\u0440 \u0434\u043b\u044f \u043b\u0438\u0446\u0430',1,'\u0448\u0442. (\u043c\u043d\u043e\u0433\u043e\u0440\u0430\u0437\u043e\u0432\u044b\u0439)']]},
    {id:'akatsuki',title:'\u0421\u0442\u0430\u043d\u0434\u0430\u0440\u0442\u043d\u044b\u0439 \u043d\u0430\u0431\u043e\u0440 \u0410\u043a\u0430\u0446\u0443\u043a\u0438',category:'\u041d\u0430\u0431\u043e\u0440 \u0410\u043a\u0430\u0446\u0443\u043a\u0438',description:'',items:[['\u041a\u0443\u043d\u0430\u0438',30,'\u0448\u0442.'],['\u0421\u044e\u0440\u0438\u043a\u0435\u043d\u044b',30,'\u0448\u0442.'],['\u0421\u0435\u043d\u0431\u043e\u043d\u044b',50,'\u0448\u0442.'],['\u0414\u044b\u043c\u043e\u0432\u044b\u0435 \u0431\u043e\u043c\u0431\u044b',10,'\u0448\u0442.'],['\u0412\u0437\u0440\u044b\u0432\u043d\u044b\u0435 \u043f\u0435\u0447\u0430\u0442\u0438',10,'\u0448\u0442.'],['\u0421\u0432\u0435\u0442\u043e\u0432\u044b\u0435 \u0431\u043e\u043c\u0431\u044b',10,'\u0448\u0442.'],['\u041b\u0435\u0441\u043a\u0430',30,'\u043c'],['\u041a\u043e\u043c\u043f\u043b\u0435\u043a\u0442 \u043d\u0430\u0442\u0435\u043b\u044c\u043d\u043e\u0439 \u0444\u043e\u0440\u043c\u044b \u0410\u043a\u0430\u0446\u0443\u043a\u0438 - \u0434\u0438\u0437\u0430\u0439\u043d \u043f\u043e \u0432\u044b\u0431\u043e\u0440\u0443',1,'\u0448\u0442.'],['\u041a\u043e\u043c\u043f\u043b\u0435\u043a\u0442 \u043e\u0431\u043c\u043e\u0442\u043e\u043a',10,'\u0448\u0442.'],['\u0421\u043e\u043b\u043e\u043c\u0435\u043d\u043d\u044b\u0435 \u0448\u043b\u044f\u043f\u044b',2,'\u0448\u0442.'],['\u0417\u0438\u043c\u043d\u0438\u0439 \u043f\u043b\u0430\u0449 \u0410\u043a\u0430\u0446\u0443\u043a\u0438',1,'\u0448\u0442.'],['\u0421\u0442\u0430\u043d\u0434\u0430\u0440\u0442\u043d\u044b\u0439 \u043f\u043b\u0430\u0449 \u0410\u043a\u0430\u0446\u0443\u043a\u0438 - \u0434\u0438\u0437\u0430\u0439\u043d \u043f\u043e \u0432\u044b\u0431\u043e\u0440\u0443',2,'\u0448\u0442.'],['\u0424\u043b\u0430\u043a\u043e\u043d \u043b\u0430\u043a\u0430 - \u0446\u0432\u0435\u0442 \u043f\u043e \u0432\u044b\u0431\u043e\u0440\u0443',1,'\u0448\u0442.'],['\u0427\u0438\u0441\u0442\u044b\u0435 \u0441\u0432\u0438\u0442\u043a\u0438 \u0434\u043b\u044f \u0445\u0440\u0430\u043d\u0435\u043d\u0438\u044f',10,'\u0448\u0442.'],['\u041a\u0430\u0440\u0442\u0430 \u0447\u0435\u0440\u043d\u044b\u0445 \u0440\u044b\u043d\u043a\u043e\u0432',1,'\u0448\u0442.'],['\u041a\u0430\u0440\u0442\u044b \u0431\u0435\u0437 \u043f\u043e\u043c\u0435\u0442\u043e\u043a, \u0447\u0438\u0441\u0442\u044b\u0435',5,'\u0448\u0442.'],['\u0421\u0442\u0430\u043d\u0434\u0430\u0440\u0442\u043d\u044b\u0439 \u043a\u043e\u043c\u043f\u043b\u0435\u043a\u0442 \u043f\u043e\u0434\u0434\u0435\u043b\u044c\u043d\u044b\u0445 \u0434\u043e\u043a\u0443\u043c\u0435\u043d\u0442\u043e\u0432',1,'\u0448\u0442.'],['\u041f\u0440\u043e\u0434\u043e\u0432\u043e\u043b\u044c\u0441\u0442\u0432\u0435\u043d\u043d\u044b\u0435 \u043f\u0438\u043b\u044e\u043b\u0438',30,'\u0448\u0442.'],['\u0411\u043e\u0435\u0432\u044b\u0435 \u043f\u0438\u043b\u044e\u043b\u0438',5,'\u0448\u0442.'],['\u041f\u0430\u0440\u0430\u043b\u0438\u0442\u0438\u0447\u0435\u0441\u043a\u0438\u0439 \u044f\u0434 \u0440\u0430\u043d\u0433\u0430 C (\u0444\u043b\u0430\u043a\u043e\u043d)',1,'\u0448\u0442.'],['\u041b\u0435\u0442\u0430\u043b\u044c\u043d\u044b\u0439 \u044f\u0434 \u0440\u0430\u043d\u0433\u0430 B (\u0444\u043b\u0430\u043a\u043e\u043d)',1,'\u0448\u0442.'],['\u0422\u0440\u0430\u0432\u044f\u043d\u043e\u0439 \u043f\u0440\u043e\u0442\u0438\u0432\u043e\u0441\u043f\u0430\u043b\u0438\u0442\u0435\u043b\u044c\u043d\u044b\u0439 \u0447\u0430\u0439 (\u043f\u0430\u043a\u0435\u0442)',1,'\u0448\u0442.'],['\u0421\u043d\u043e\u0442\u0432\u043e\u0440\u043d\u043e\u0435 \u0432 \u043f\u043e\u0440\u043e\u0448\u043a\u0435 (\u0444\u043b\u0430\u043a\u043e\u043d)',2,'\u0448\u0442.'],['\u0423\u0441\u043f\u043e\u043a\u043e\u0438\u0442\u0435\u043b\u044c\u043d\u043e\u0435 \u0432 \u043a\u0430\u043f\u0441\u0443\u043b\u0430\u0445',10,'\u0448\u0442.'],['\u041a\u043e\u043c\u043f\u043b\u0435\u043a\u0442 \u0434\u043b\u044f \u043f\u0435\u0440\u0435\u0432\u044f\u0437\u043e\u043a',5,'\u0448\u0442.'],['\u0416\u0433\u0443\u0442 \u043a\u0440\u043e\u0432\u043e\u043e\u0441\u0442\u0430\u043d\u0430\u0432\u043b\u0438\u0432\u0430\u044e\u0449\u0438\u0439',4,'\u0448\u0442.'],['\u041e\u0431\u0435\u0437\u0431\u043e\u043b\u0438\u0432\u0430\u044e\u0449\u0435\u0435 \u0432 \u043a\u0430\u043f\u0441\u0443\u043b\u0430\u0445',20,'\u0448\u0442.'],['\u041e\u0431\u0435\u0437\u0437\u0430\u0440\u0430\u0436\u0438\u0432\u0430\u044e\u0449\u0438\u0439 \u0440\u0430\u0441\u0442\u0432\u043e\u0440',5,'\u0448\u0442.'],['\u041c\u0430\u0437\u044c \u0437\u0430\u0436\u0438\u0432\u043b\u044f\u044e\u0449\u0430\u044f',5,'\u0448\u0442.'],['\u041f\u0438\u043b\u044e\u043b\u0438, \u0432\u043e\u0441\u0441\u0442\u0430\u043d\u0430\u0432\u043b\u0438\u0432\u0430\u044e\u0449\u0438\u0435 \u0447\u0430\u043a\u0440\u0443 \u043d\u0430 10%',10,'\u0448\u0442.'],['\u0418\u043d\u044a\u0435\u043a\u0446\u0438\u043e\u043d\u043d\u0430\u044f \u0430\u043c\u043f\u0443\u043b\u0430 \u043f\u0443\u0441\u0442\u0430\u044f',5,'\u0448\u0442.'],['\u0418\u043d\u044a\u0435\u043a\u0446\u0438\u043e\u043d\u043d\u0430\u044f \u0430\u043c\u043f\u0443\u043b\u0430 \u0441 \u0430\u0434\u0440\u0435\u043d\u0430\u043b\u0438\u043d\u043e\u043c',5,'\u0448\u0442.'],['\u0418\u043d\u044a\u0435\u043a\u0446\u0438\u043e\u043d\u043d\u0430\u044f \u0430\u043c\u043f\u0443\u043b\u0430 \u0441\u043e \u0441\u0440\u0435\u0434\u0441\u0442\u0432\u043e\u043c, \u0441\u0442\u0438\u043c\u0443\u043b\u0438\u0440\u0443\u044e\u0449\u0438\u043c \u043a\u0440\u043e\u0432\u0435\u0442\u0432\u043e\u0440\u0435\u043d\u0438\u0435',5,'\u0448\u0442.'],['\u0418\u043d\u044a\u0435\u043a\u0446\u0438\u043e\u043d\u043d\u0430\u044f \u0430\u043c\u043f\u0443\u043b\u0430 \u0441 \u043e\u0431\u0435\u0437\u0431\u043e\u043b\u0438\u0432\u0430\u044e\u0449\u0438\u043c',10,'\u0448\u0442.'],['\u0418\u043d\u044a\u0435\u043a\u0446\u0438\u043e\u043d\u043d\u0430\u044f \u0430\u043c\u043f\u0443\u043b\u0430 \u0441 \u0443\u043d\u0438\u0432\u0435\u0440\u0441\u0430\u043b\u044c\u043d\u044b\u043c \u043f\u0440\u043e\u0442\u0438\u0432\u043e\u044f\u0434\u0438\u0435\u043c',6,'\u0448\u0442.'],['\u0418\u043d\u044a\u0435\u043a\u0446\u0438\u043e\u043d\u043d\u0430\u044f \u0430\u043c\u043f\u0443\u043b\u0430 \u0441\u043e \u0441\u0440\u0435\u0434\u0441\u0442\u0432\u043e\u043c, \u0441\u043d\u0438\u043c\u0430\u044e\u0449\u0438\u043c \u0438\u043d\u0442\u043e\u043a\u0441\u0438\u043a\u0430\u0446\u0438\u044e',5,'\u0448\u0442.']]}
  ];
  const clone = x => JSON.parse(JSON.stringify(x));
  const stable = x => JSON.stringify(x&&typeof x==='object'&&!Array.isArray(x)?Object.keys(x).sort().reduce((a,k)=>(a[k]=stableValue(x[k]),a),{}):stableValue(x));
  const stableValue = x => Array.isArray(x)?x.map(stableValue):x&&typeof x==='object'?Object.keys(x).sort().reduce((a,k)=>(a[k]=stableValue(x[k]),a),{}):x;
  const num = (x, name, min = 0, max = Number.MAX_SAFE_INTEGER) => {
    if (x === '' || x === null || typeof x === 'boolean' || !Number.isSafeInteger(Number(x)) || Number(x) < min || Number(x) > max) throw Error('\u041d\u0435\u043a\u043e\u0440\u0440\u0435\u043a\u0442\u043d\u043e\u0435 \u0437\u043d\u0430\u0447\u0435\u043d\u0438\u0435: ' + name);
    return Number(x);
  };
  const plain = s => String(s || '').replace(/\[[^\]]*\]/g, '').trim();
  const bb = s => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\[/g,'&#91;').replace(/\]/g,'&#93;');
  const bbInline = s => bb(s).replace(/&#91;(\/?(?:b|i))&#93;/gi,'[$1]').replace(/&#91;color=([#\w\u0430-\u044f\u0410-\u042f -]+)&#93;/gi,(m,c)=>/^(#[0-9a-f]{3,6}|[a-z\u0430-\u044f -]+)$/i.test(c.trim())?'[color='+c.trim()+']':m).replace(/&#91;\/color&#93;/gi,'[/color]');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const linkHtml = (url,text) => url?'<a href="'+esc(url)+'" target="_blank" rel="noopener">'+esc(text)+'</a>':esc(text);
  const actorText = actor => typeof actor==='object'&&actor?actor.name||'':String(actor||'');
  const actorUrl = actor => typeof actor==='object'&&actor?actor.url||'':'';
  const actorBb = actor => actorUrl(actor)?'[url='+cleanUrl(actorUrl(actor))+']'+bb(actorText(actor))+'[/url]':bb(actorText(actor));
  const reasonBb = entry => entry.url?'[url='+cleanUrl(entry.url)+']'+bb(entry.reason)+'[/url]':bb(entry.reason);
  const fmt = n => Number(n).toLocaleString('ru-RU');
  const cleanUrl = s => {
    const value=String(s||'').trim(); if(!value)return '';
    let u;try{u=new URL(value, typeof location==='object'?location.href:'https://akatsukigood.forum.cool/');}catch(_){throw Error('\u041d\u0435\u043a\u043e\u0440\u0440\u0435\u043a\u0442\u043d\u0430\u044f \u0441\u0441\u044b\u043b\u043a\u0430: '+value);}
    if(!['http:','https:'].includes(u.protocol))throw Error('\u0421\u0441\u044b\u043b\u043a\u0430 \u0434\u043e\u043b\u0436\u043d\u0430 \u043d\u0430\u0447\u0438\u043d\u0430\u0442\u044c\u0441\u044f \u0441 http:// \u0438\u043b\u0438 https://');
    return u.href;
  };
  const itemTitle = i => {
    const name=bbInline(i.name);
    return i.url?'[url='+cleanUrl(i.url)+']'+name+'[/url]':'[b]'+name+'[/b]';
  };
  function fresh(name = '') { return {schema:1,revision:0,name,level:1,age:null,currentPlayerId:'',topicId:'',post1:'',post2:'',post3:'',opening:{money:0,xp:0},job:{title:'',rank:'E',salary:0},elements:[],specializations:[],specializationTechniques:[],inventory:[],property:[],missions:[],quests:[],details:'',privateNotes:'',history:[],legacy:'',pending:null}; }
  function artifactLink(value) {
    const m=String(value).trim().match(/^\[url=([^\]]+)\]([\s\S]*?)\[\/url\]$/i);
    return m?{url:cleanUrl(m[1]),name:m[2]}:{url:cleanUrl(value)};
  }
  function normalizeItemLink(item) {
    if(/^\s*\[url=/i.test(item.name||'')) {
      const link=artifactLink(item.name);
      if(!link.name)throw Error('\u041f\u0440\u043e\u0432\u0435\u0440\u044c\u0442\u0435 BBCode-\u0441\u0441\u044b\u043b\u043a\u0443 \u043f\u0440\u0435\u0434\u043c\u0435\u0442\u0430: [url=\u0441\u0441\u044b\u043b\u043a\u0430]\u041d\u0430\u0437\u0432\u0430\u043d\u0438\u0435[/url].');
      item.name=link.name;item.url=link.url;
    }
    if(item.url) {
      const link=artifactLink(item.url);
      item.url=link.url;
      if(link.name)item.name=link.name;
    }
    return item;
  }
  function firstPostDesign(raw) {
    raw=String(raw).replace(/\[widepost\]\s*/gi,'').trim();
    const imageIn=value=>(value.match(/\[img(?:=[^\]]*)?\]([\s\S]*?)\[\/img\]/i)||[])[0]||'';
    const cleanLegacyValue=value=>String(value)
      .replace(/\[\/?font(?:=[^\]]*)?\]/gi,'')
      .replace(/\[\/?(?:table|tr|td|align)\b[^\]]*\]/gi,'')
      .replace(/^(?:\s*\[\/?quote(?:=[^\]]*)?\]\s*)+/i,'')
      .replace(/(?:\s*\[\/?quote(?:=[^\]]*)?\]\s*)+$/i,'')
      .trim();
    const frame=(heading,text)=>'[anketaframe][anketainner][anketaheading]'+heading+'[/anketaheading][anketaprose]'+text+'[/anketaprose][/anketainner][/anketaframe]';
    const normalizeProse=prose=>{
      const descriptions=prose.filter(([key])=>/^(?:\u041e\u043f\u0438\u0441\u0430\u043d\u0438\u0435 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0430|\u0412\u043d\u0435\u0448\u043d\u043e\u0441\u0442\u044c|\u0425\u0430\u0440\u0430\u043a\u0442\u0435\u0440)$/i.test(key)).map(([,value])=>value.trim()).filter(Boolean);
      const result=[];if(descriptions.length)result.push(['\u041e\u043f\u0438\u0441\u0430\u043d\u0438\u0435 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0430',descriptions.join('\n\n')]);
      prose.forEach(item=>{if(!/^(?:\u041e\u043f\u0438\u0441\u0430\u043d\u0438\u0435 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0430|\u0412\u043d\u0435\u0448\u043d\u043e\u0441\u0442\u044c|\u0425\u0430\u0440\u0430\u043a\u0442\u0435\u0440)$/i.test(item[0])&&item[1].trim())result.push([item[0],item[1].trim()]);});
      return result;
    };
    const compose=(cover,portrait,title,fields,prose,contacts)=>'[widepost][anketacard]\n[anketacover][anketacoverimg]'+cover+'[/anketacoverimg][anketacovertext][anketakicker]\u0410\u043d\u043a\u0435\u0442\u0430 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0430[/anketakicker][anketaname]'+title+'[/anketaname][/anketacovertext][/anketacover]\n[anketabody][anketaidentity][anketainner][anketaheading]\u041b\u0438\u0447\u043d\u043e\u0435 \u0434\u0435\u043b\u043e[/anketaheading][anketagrid][anketaportraitframe][anketaportrait]'+portrait+'[/anketaportrait][anketacaption]\u041f\u043e\u0440\u0442\u0440\u0435\u0442 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0430[/anketacaption][/anketaportraitframe][anketadetails]'+fields.map(([key,value])=>'[anketarow][anketalabel]'+key+':[/anketalabel][anketaanswer]'+value+'[/anketaanswer][/anketarow]').join('\n')+'[/anketadetails][/anketagrid][/anketainner][/anketaidentity]\n'+normalizeProse(prose).map(([key,value])=>frame(key,value)).join('\n')+'\n[/anketabody][/anketacard]'+(contacts.length?'\n\n'+contacts.join('\n'):'');
    const portraitBlock=(raw.match(/\[anketaportrait\]([\s\S]*?)\[\/anketaportrait\]/i)||[])[1];
    const image=imageIn(portraitBlock||raw);
    if(!image)throw Error('\u0412 \u043f\u0435\u0440\u0432\u043e\u043c \u043f\u043e\u0441\u0442\u0435 \u043d\u0435 \u043d\u0430\u0439\u0434\u0435\u043d\u0430 \u043e\u0441\u043d\u043e\u0432\u043d\u0430\u044f \u043a\u0430\u0440\u0442\u0438\u043d\u043a\u0430 [img]. \u0414\u043e\u0431\u0430\u0432\u044c\u0442\u0435 \u0435\u0451 \u043f\u0435\u0440\u0435\u0434 \u043f\u0440\u0435\u043e\u0431\u0440\u0430\u0437\u043e\u0432\u0430\u043d\u0438\u0435\u043c.');
    if(/\[anketacard\]/i.test(raw)) {
      const cardBlock=(raw.match(/\[anketacard\]([\s\S]*?)\[\/anketacard\]/i)||[])[1];
      if(cardBlock===undefined)throw Error('\u0412 \u0430\u043d\u043a\u0435\u0442\u0435 \u043d\u0435 \u0437\u0430\u043a\u0440\u044b\u0442 \u0442\u0435\u0433 [anketacard].');
      const cover=imageIn((cardBlock.match(/\[anketacoverimg\]([\s\S]*?)\[\/anketacoverimg\]/i)||[])[1]||'')||image;
      const portrait=imageIn((cardBlock.match(/\[anketaportrait\]([\s\S]*?)\[\/anketaportrait\]/i)||[])[1]||'')||image;
      const fields=[],prose=[];
      for(const match of cardBlock.matchAll(/\[anketarow\]([\s\S]*?)\[\/anketarow\]/gi)){
        const label=(match[1].match(/\[anketalabel\]([\s\S]*?)\[\/anketalabel\]/i)||[])[1];
        const answer=(match[1].match(/\[anketaanswer\]([\s\S]*?)\[\/anketaanswer\]/i)||[])[1];
        if(label!==undefined&&answer!==undefined)fields.push([plain(label).trim().replace(/:$/,''),answer.trim()]);
      }
      for(const match of cardBlock.matchAll(/\[anketaframe\]([\s\S]*?)\[\/anketaframe\]/gi)){
        const heading=(match[1].match(/\[anketaheading\]([\s\S]*?)\[\/anketaheading\]/i)||[])[1];
        const text=(match[1].match(/\[anketaprose\]([\s\S]*?)\[\/anketaprose\]/i)||[])[1];
        if(heading!==undefined&&text!==undefined)prose.push([plain(heading).trim(),text.trim()]);
      }
      const titleBlock=(cardBlock.match(/\[anketaname\]([\s\S]*?)\[\/anketaname\]/i)||[])[1];
      const name=fields.find(([key])=>/^\u0418\u043c\u044f$/i.test(key));
      const title=(titleBlock&&titleBlock.trim())||(name?bb(plain(name[1])):'\u0410\u043d\u043a\u0435\u0442\u0430 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0430');
      const tail=raw.slice(raw.search(/\[\/anketacard\]/i)+'[/anketacard]'.length).trim();
      const contacts=tail?[tail]:[];
      return compose(cover,portrait,title,fields,prose,contacts);
    }
    let body=raw.replace(image,'');
    const contacts=[];
    body=body.replace(/\[quote(?:=[^\]]*)?\]([\s\S]*?)\[\/quote\]/gi,(block,text)=>{if(/\u0421\u0432\u044f\u0437\u044c\s*:/i.test(plain(text))){contacts.push(block.replace(/\[\/?font(?:=[^\]]*)?\]/gi,'').trim());return '';}return block;});
    const fields=[],prose=[],known=/^(?:\u0418\u043c\u044f|\u0412\u043e\u0437\u0440\u0430\u0441\u0442|\u041f\u043e\u043b|\u041c\u0435\u0441\u0442\u043e \u0436\u0438\u0442\u0435\u043b\u044c\u0441\u0442\u0432\u0430|\u0421\u0442\u0438\u0445\u0438\u0438 \u0447\u0430\u043a\u0440\u044b|\u0418\u043d\u0432\u0435\u043d\u0442\u0430\u0440\u044c|\u041e\u043f\u0438\u0441\u0430\u043d\u0438\u0435 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0430|\u0412\u043d\u0435\u0448\u043d\u043e\u0441\u0442\u044c|\u0425\u0430\u0440\u0430\u043a\u0442\u0435\u0440|\u0411\u0438\u043e\u0433\u0440\u0430\u0444\u0438\u044f|\u041f\u0440\u043e\u0431\u043d\u044b\u0439 \u043f\u043e\u0441\u0442)\s*:?$/i;
    const add=(label,value)=>{label=plain(label).trim().replace(/:$/,'');value=cleanLegacyValue(value);if(!value)return;if(/^(\u041e\u043f\u0438\u0441\u0430\u043d\u0438\u0435 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0430|\u0412\u043d\u0435\u0448\u043d\u043e\u0441\u0442\u044c|\u0425\u0430\u0440\u0430\u043a\u0442\u0435\u0440|\u0411\u0438\u043e\u0433\u0440\u0430\u0444\u0438\u044f|\u041f\u0440\u043e\u0431\u043d\u044b\u0439 \u043f\u043e\u0441\u0442)$/i.test(label))prose.push([label,value]);else fields.push([label,value]);};
    // Extract only complete two-cell rows, leaving all unrecognised content intact.
    body=body.replace(/\[tr\]((?:(?!\[tr\])[\s\S])*?)\[\/tr\]/gi,(block,inside)=>{const cells=[...inside.matchAll(/\[td(?:[^\]]*)\]([\s\S]*?)\[\/td\]/gi)];if(cells.length!==2||!known.test(plain(cells[0][1]).trim()))return block;add(cells[0][1],cells[1][1]);return '';});
    body=body.replace(/\[table[^\]]*\]\s*\[\/table\]/gi,'');
    // Standard bold questionnaire headings. Preserve BBCode inside each answer.
    const headings=[...body.matchAll(/\[b\]((?:(?!\[\/b\])[\s\S])*?)\[\/b\]/gi)].filter(m=>known.test(plain(m[1]).trim()));
    if(headings.length){const prefix=body.slice(0,headings[0].index);headings.forEach((m,i)=>add(m[1],body.slice(m.index+m[0].length,i+1<headings.length?headings[i+1].index:body.length)));body=prefix;}
    body=cleanLegacyValue(body);if(plain(body).trim())prose.unshift(['\u0414\u043e\u043f\u043e\u043b\u043d\u0438\u0442\u0435\u043b\u044c\u043d\u044b\u0435 \u0441\u0432\u0435\u0434\u0435\u043d\u0438\u044f',body]);
    const name=fields.find(([key])=>/^\u0418\u043c\u044f$/i.test(key));
    const title=name?bb(plain(name[1])):'\u0410\u043d\u043a\u0435\u0442\u0430 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0430';
    return compose(image,image,title,fields,prose,contacts);
  }
  function ageMatch(raw) {
    return /((?:\[b\])?\u0412\u043e\u0437\u0440\u0430\u0441\u0442(?:\s|&nbsp;|&#(?:160|x0*a0);|\[[^\]]*\]|<[^>]*>|[*:\u2014\u2013-])*)(\d{1,3})(?=\D|$)/i.exec(raw);
  }
  function readAge(raw) { const m=ageMatch(raw);return m?num(m[2],'\u0432\u043e\u0437\u0440\u0430\u0441\u0442',0,300):null; }
  function patchAge(raw,age) {const m=ageMatch(raw);if(!m)throw Error('\u0412 \u043f\u0435\u0440\u0432\u043e\u043c \u043f\u043e\u0441\u0442\u0435 \u043d\u0435 \u043d\u0430\u0439\u0434\u0435\u043d \u0432\u043e\u0437\u0440\u0430\u0441\u0442. \u0423\u043a\u0430\u0436\u0438\u0442\u0435 \u0435\u0433\u043e \u0432 \u0441\u0442\u0440\u043e\u043a\u0435 \u00ab\u0412\u043e\u0437\u0440\u0430\u0441\u0442: \u0447\u0438\u0441\u043b\u043e\u00bb.');age=num(age,'\u0432\u043e\u0437\u0440\u0430\u0441\u0442',0,300);const tail=raw.slice(m.index+m[0].length).replace(/^(\s*)(\u043b\u0435\u0442|\u0433\u043e\u0434\u0430|\u0433\u043e\u0434)(?=\s|\[|[.,;)]|$)/,(_,space)=>space+(age%100>=11&&age%100<=14?'\u043b\u0435\u0442':age%10===1?'\u0433\u043e\u0434':age%10>=2&&age%10<=4?'\u0433\u043e\u0434\u0430':'\u043b\u0435\u0442'));return raw.slice(0,m.index)+m[1]+age+tail;}
  function artifactTitle(raw) {
    const usable=value=>{const name=plain(value).replace(/&nbsp;|&#160;/g,' ').trim();return name&&name.length<150&&!/^(?:\u043f\u0440\u0438\u043c\u0435\u0447\u0430\u043d\u0438\u0435|\u043e\u043f\u0438\u0441\u0430\u043d\u0438\u0435|\u0440\u0430\u043d\u0433|\u0431\u0430\u0437\u043e\u0432\u044b\u0439 \u0442\u0438\u043f|\u0442\u0438\u043f \u0443\u0440\u043e\u043d\u0430|\u043c\u0430\u0442\u0435\u0440\u0438\u0430\u043b|\u0440\u0430\u0437\u043c\u0435\u0440|\u0443\u0440\u043e\u043d|\u0432\u0430\u0436\u043d\u043e)(?:\s|:|$)/i.test(name)&&!name.endsWith(':');};
    const groups=[...String(raw).matchAll(/\[align=center\]([\s\S]*?)\[\/align\]/gi)].map(m=>m[1]);
    groups.push(...[...String(raw).matchAll(/\[size=\d+\]([\s\S]*?)\[\/size\]/gi)].map(m=>m[1]));
    for(const block of [...groups,String(raw)]){const titles=[...block.matchAll(/\[color=(#[0-9a-f]{3,8}|[a-z]+)\]([\s\S]*?)\[\/color\]/gi)].filter(m=>usable(m[2]));if(titles.length===1)return '[color='+titles[0][1]+']'+plain(titles[0][2])+'[/color]';if(groups.includes(block)&&usable(block))return plain(block);}
    throw Error('\u041d\u0435 \u043d\u0430\u0439\u0434\u0435\u043d \u043e\u0434\u043d\u043e\u0437\u043d\u0430\u0447\u043d\u044b\u0439 \u0437\u0430\u0433\u043e\u043b\u043e\u0432\u043e\u043a \u0430\u0440\u0442\u0435\u0444\u0430\u043a\u0442\u0430. \u0412\u0441\u0442\u0430\u0432\u044c\u0442\u0435 BBCode-\u0441\u0441\u044b\u043b\u043a\u0443 \u0441 \u043d\u0430\u0437\u0432\u0430\u043d\u0438\u0435\u043c \u0438 \u0446\u0432\u0435\u0442\u043e\u043c.');
  }
  const jobsOf=s=>Array.isArray(s.jobs)?s.jobs:(s.job?.title?[{...s.job,id:'legacy',rank:s.job.rank||s.job.title.match(/\u0420\u0430\u043d\u0433\s+([EDCBAS])/i)?.[1]||'E'}]:[]);
  function livingRate(age) {age=num(age,'\u0432\u043e\u0437\u0440\u0430\u0441\u0442',0,300);return age<12?7000:age<18?10000:age<36?12000:age<60?15000:10000;}
  function purchaseReceipt(raw) {
    const rows=[...String(raw).matchAll(/(\d+)\s*[\u00d7x\u0445]\s*\[url=([^\]]+)\]([\s\S]*?)\[\/url\]\s*[\u2014\u2013-]\s*([\d\s\u00a0]+)\s*[\u00d7x\u0445]\s*(\d+)\s*=\s*([\d\s\u00a0]+)\s*\u0440[\u0451\u0435]/gi)];
    const number=s=>num(String(s).replace(/\s/g,''),'\u0441\u0443\u043c\u043c\u0430 \u043f\u043e\u043a\u0443\u043f\u043a\u0438');
    if(!rows.length)throw Error('\u0412 \u0447\u0435\u043a\u0435 \u043d\u0435 \u043d\u0430\u0439\u0434\u0435\u043d\u044b \u043f\u043e\u043a\u0443\u043f\u043a\u0438. \u0412\u0441\u0442\u0430\u0432\u044c\u0442\u0435 \u0438\u0441\u0445\u043e\u0434\u043d\u044b\u0439 BBCode \u043c\u0430\u0433\u0430\u0437\u0438\u043d\u0430.');
    if((String(raw).match(/\d+\s*[\u00d7x\u0445]\s*\[url=/gi)||[]).length!==rows.length)throw Error('\u041d\u0435 \u0432\u0441\u0435 \u0441\u0442\u0440\u043e\u043a\u0438 \u0447\u0435\u043a\u0430 \u0440\u0430\u0441\u043f\u043e\u0437\u043d\u0430\u043d\u044b. \u041f\u0440\u043e\u0432\u0435\u0440\u044c\u0442\u0435 \u043a\u043e\u043b\u0438\u0447\u0435\u0441\u0442\u0432\u043e, \u0446\u0435\u043d\u0443 \u0438 \u0441\u0443\u043c\u043c\u0443 \u043a\u0430\u0436\u0434\u043e\u0439 \u043f\u043e\u0437\u0438\u0446\u0438\u0438.');
    const items=rows.map(m=>{const quantity=number(m[1]),price=number(m[4]),sum=number(m[6]);if(!quantity||quantity!==number(m[5])||quantity*price!==sum)throw Error('\u041e\u0448\u0438\u0431\u043a\u0430 \u043a\u043e\u043b\u0438\u0447\u0435\u0441\u0442\u0432\u0430 \u0438\u043b\u0438 \u0441\u0443\u043c\u043c\u044b: '+plain(m[3]));const measure=shopItemMeasure(m[3],quantity);return {name:shopItemName(m[3]),url:cleanUrl(m[2]),quantity,price,sum,inventoryQuantity:measure.quantity,inventoryUnit:measure.unit};});
    const total=plain(raw).match(/(?:^|\n)\s*\u0418\u0442\u043e\u0433\u043e:\s*([\d\s\u00a0]+)\s*\u0440[\u0451\u0435]/i);
    if(!total)throw Error('\u0412 \u0447\u0435\u043a\u0435 \u043e\u0442\u0441\u0443\u0442\u0441\u0442\u0432\u0443\u0435\u0442 \u0441\u0442\u0440\u043e\u043a\u0430 \u00ab\u0418\u0442\u043e\u0433\u043e\u00bb.');
    const amount=number(total[1]),subtotal=items.reduce((a,i)=>a+i.sum,0);
    const receiptText=plain(raw);
    const tax=receiptText.match(/^\s*\u041d\u0430\u043b\u043e\u0433 \u043d\u0430 \u043f\u0440\u043e\u0434\u0430\u0436\u0443:\s*(\d+)%\s*\(\+([\d \u00a0]+)\s*\u0440[\u0451\u0435]\)\s*$/im);
    if(tax){
      const discount=receiptText.match(/^\s*\u0421\u043a\u0438\u0434\u043a\u0430 \u0437\u0430 \u043a\u043e\u043b\u0438\u0447\u0435\u0441\u0442\u0432\u043e:\s*(\d+)%\s*\([\u2212-]([\d \u00a0]+)\s*\u0440[\u0451\u0435]\)\s*$/im);
      const discountAmount=discount?number(discount[2]):0,taxPercent=number(tax[1]),taxAmount=number(tax[2]);
      if(taxPercent<5||taxPercent>10||discountAmount>subtotal||taxAmount>Math.ceil((subtotal-discountAmount)*taxPercent/100)||amount!==subtotal-discountAmount+taxAmount)throw Error('\u041d\u0435\u0432\u0435\u0440\u043d\u044b\u0439 \u043d\u0430\u043b\u043e\u0433 \u0438\u043b\u0438 \u0438\u0442\u043e\u0433 \u0447\u0435\u043a\u0430.');
    }else if(amount>subtotal)throw Error('\u0418\u0442\u043e\u0433 \u0447\u0435\u043a\u0430 \u043f\u0440\u0435\u0432\u044b\u0448\u0430\u0435\u0442 \u0441\u0443\u043c\u043c\u0443 \u043f\u043e\u0437\u0438\u0446\u0438\u0439.');
    return {items,amount};
  }
  const shopItemName=name=>String(name).replace(/\s*\([^)]*\d[^)]*\)/g,'').replace(/\s+/g,' ').trim();
  const shopItemMeasure=(name,purchased)=>{const meters=String(name).match(/\(\s*(\d+)\s*(?:\u043c|\u043c\u0435\u0442\u0440(?:\u0430|\u043e\u0432)?)\.?\s*\)/i);return meters?{quantity:num(Number(meters[1])*purchased,'\u043a\u043e\u043b\u0438\u0447\u0435\u0441\u0442\u0432\u043e \u043c\u0435\u0442\u0440\u043e\u0432'),unit:'\u043c'}:{quantity:purchased,unit:'\u0448\u0442.'};};
  const itemKey=name=>plain(shopItemName(name)).toLocaleLowerCase('ru').replace(/\u0451/g,'\u0435').replace(/\s+/g,' ').trim();
  const KIT_ITEM_NAMES={'\u041a\u0443\u043d\u0430\u0438':'\u041a\u0443\u043d\u0430\u0439','\u0421\u044e\u0440\u0438\u043a\u0435\u043d\u044b':'\u0421\u044e\u0440\u0438\u043a\u0435\u043d','\u0421\u0435\u043d\u0431\u043e\u043d\u044b':'\u0421\u0435\u043d\u0431\u043e\u043d','\u0414\u044b\u043c\u043e\u0432\u044b\u0435 \u0431\u043e\u043c\u0431\u044b':'\u0414\u044b\u043c\u043e\u0432\u0430\u044f \u0431\u043e\u043c\u0431\u0430','\u0412\u0437\u0440\u044b\u0432\u043d\u044b\u0435 \u043f\u0435\u0447\u0430\u0442\u0438':'\u0412\u0437\u0440\u044b\u0432\u043d\u0430\u044f \u043f\u0435\u0447\u0430\u0442\u044c','\u0421\u0432\u0435\u0442\u043e\u0432\u044b\u0435 \u0431\u043e\u043c\u0431\u044b':'\u0421\u0432\u0435\u0442\u043e\u0432\u0430\u044f \u0431\u043e\u043c\u0431\u0430','\u0421\u0432\u0438\u0442\u043a\u0438 \u0434\u043b\u044f \u0445\u0440\u0430\u043d\u0435\u043d\u0438\u044f':'\u0421\u0432\u0438\u0442\u043e\u043a \u0434\u043b\u044f \u0445\u0440\u0430\u043d\u0435\u043d\u0438\u044f','\u0427\u0438\u0441\u0442\u044b\u0435 \u0441\u0432\u0438\u0442\u043a\u0438 \u0434\u043b\u044f \u0445\u0440\u0430\u043d\u0435\u043d\u0438\u044f':'\u0421\u0432\u0438\u0442\u043e\u043a \u0434\u043b\u044f \u0445\u0440\u0430\u043d\u0435\u043d\u0438\u044f','\u041f\u0440\u043e\u0434\u043e\u0432\u043e\u043b\u044c\u0441\u0442\u0432\u0435\u043d\u043d\u044b\u0435 \u043f\u0438\u043b\u044e\u043b\u0438':'\u041f\u0440\u043e\u0434\u043e\u0432\u043e\u043b\u044c\u0441\u0442\u0432\u0435\u043d\u043d\u0430\u044f \u043f\u0438\u043b\u044e\u043b\u044f','\u0411\u043e\u0435\u0432\u044b\u0435 \u043f\u0438\u043b\u044e\u043b\u0438':'\u0411\u043e\u0435\u0432\u0430\u044f \u043f\u0438\u043b\u044e\u043b\u044f','\u041f\u0438\u043b\u044e\u043b\u0438, \u0432\u043e\u0441\u0441\u0442\u0430\u043d\u0430\u0432\u043b\u0438\u0432\u0430\u044e\u0449\u0438\u0435 \u0447\u0430\u043a\u0440\u0443 \u043d\u0430 10%':'\u041f\u0438\u043b\u044e\u043b\u044f, \u0432\u043e\u0441\u0441\u0442\u0430\u043d\u0430\u0432\u043b\u0438\u0432\u0430\u044e\u0449\u0430\u044f \u0447\u0430\u043a\u0440\u0443 \u043d\u0430 10%','\u0421\u043e\u043b\u043e\u043c\u0435\u043d\u043d\u044b\u0435 \u0448\u043b\u044f\u043f\u044b':'\u0421\u043e\u043b\u043e\u043c\u0435\u043d\u043d\u0430\u044f \u0448\u043b\u044f\u043f\u0430','\u041a\u0430\u0440\u0442\u044b \u0431\u0435\u0437 \u043f\u043e\u043c\u0435\u0442\u043e\u043a, \u0447\u0438\u0441\u0442\u044b\u0435':'\u041a\u0430\u0440\u0442\u0430 \u0431\u0435\u0437 \u043f\u043e\u043c\u0435\u0442\u043e\u043a, \u0447\u0438\u0441\u0442\u0430\u044f'};
  const normalizeKitNames=kits=>kits.map(kit=>({...kit,items:(kit.items||[]).map(row=>Array.isArray(row)?[KIT_ITEM_NAMES[row[0]]||row[0],...row.slice(1)]:{...row,name:KIT_ITEM_NAMES[row.name]||row.name})}));
  const kitDescription=category=>(DEFAULT_KITS.find(k=>k.category===category||k.title===category)?.description||'');
  function totals(s) { return s.history.reduce((a,e) => ({money:num(a.money + num(e.money,'\u0438\u0441\u0442\u043e\u0440\u0438\u044f \u0434\u0435\u043d\u0435\u0433',-Number.MAX_SAFE_INTEGER),'\u043e\u0441\u0442\u0430\u0442\u043e\u043a \u0434\u0435\u043d\u0435\u0433'),xp:num(a.xp + num(e.xp,'\u0438\u0441\u0442\u043e\u0440\u0438\u044f \u043e\u043f\u044b\u0442\u0430',-Number.MAX_SAFE_INTEGER),'\u043e\u0441\u0442\u0430\u0442\u043e\u043a \u043e\u043f\u044b\u0442\u0430')}),{money:num(s.opening.money,'\u043d\u0430\u0447\u0430\u043b\u044c\u043d\u044b\u0435 \u0434\u0435\u043d\u044c\u0433\u0438'),xp:num(s.opening.xp,'\u043d\u0430\u0447\u0430\u043b\u044c\u043d\u044b\u0439 \u043e\u043f\u044b\u0442')}); }
  function validate(s) {
    if (!s || s.schema !== 1 || !s.name?.trim()) throw Error('\u0423\u043a\u0430\u0436\u0438\u0442\u0435 \u0438\u043c\u044f \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0430; \u0442\u0440\u0435\u0431\u0443\u0435\u0442\u0441\u044f \u0444\u043e\u0440\u043c\u0430\u0442 \u0434\u0430\u043d\u043d\u044b\u0445 \u0432\u0435\u0440\u0441\u0438\u0438 1.');
    s.currentPlayerId=playerId(s.currentPlayerId);
    num(s.revision,'\u0432\u0435\u0440\u0441\u0438\u044f'); num(s.level,'\u0443\u0440\u043e\u0432\u0435\u043d\u044c',1,20); num(s.job.salary,'\u0437\u0430\u0440\u043f\u043b\u0430\u0442\u0430');if(s.jobs){const ids=new Set();for(const job of s.jobs){if(!job.title?.trim()||!job.id||ids.has(job.id))throw Error('\u041d\u0435\u043a\u043e\u0440\u0440\u0435\u043a\u0442\u043d\u0430\u044f \u0434\u043e\u043b\u0436\u043d\u043e\u0441\u0442\u044c.');ids.add(job.id);num(job.salary,'\u0441\u0442\u0430\u0432\u043a\u0430');if(!RANKS.slice(0,6).includes(job.rank))throw Error('\u041d\u0435\u043a\u043e\u0440\u0440\u0435\u043a\u0442\u043d\u044b\u0439 \u0440\u0430\u043d\u0433 \u0440\u0430\u0431\u043e\u0442\u044b.');}}
    for (const k of ['topicId','post2','post3']) if (s[k] && !/^\d+$/.test(String(s[k]))) throw Error('\u041d\u0435\u0432\u0435\u0440\u043d\u044b\u0439 ID: '+k);
    s.elements=[...new Set((Array.isArray(s.elements)?s.elements:[]).map(x=>String(x).trim()).filter(Boolean))];if(!Array.isArray(s.specializations))s.specializations=[];s.specializations=s.specializations.map(x=>String(x).trim()).filter(Boolean).slice(0,3);
    if(!Array.isArray(s.specializationTechniques))s.specializationTechniques=s.specializationTechnique?[typeof s.specializationTechnique==='string'?{name:s.specializationTechnique,url:''}:s.specializationTechnique]:[];delete s.specializationTechnique;s.specializationTechniques=s.specializationTechniques.filter(item=>item&&item.name?.trim()).slice(0,Math.max(0,3-s.specializations.length)).map(item=>({name:String(item.name).trim(),url:item.url?cleanUrl(item.url):''}));
    for (const k of ['inventory','property','missions','quests','history']) if (!Array.isArray(s[k])) throw Error('\u041d\u0435\u0432\u0435\u0440\u043d\u044b\u0439 \u0441\u043f\u0438\u0441\u043e\u043a: '+k);
    s.inventory.forEach(i => { normalizeItemLink(i); if (!i.name?.trim()) throw Error('\u0423 \u043f\u0440\u0435\u0434\u043c\u0435\u0442\u0430 \u043d\u0435\u0442 \u043d\u0430\u0437\u0432\u0430\u043d\u0438\u044f.'); i.category=inventoryCategory(i.category,i.name); num(i.quantity,'\u043a\u043e\u043b\u0438\u0447\u0435\u0441\u0442\u0432\u043e \u043f\u0440\u0435\u0434\u043c\u0435\u0442\u0430'); if(i.url)i.url=cleanUrl(i.url); });
    totals(s); return s;
  }
  function compactHistoryEntry(entry) {
    const out={id:String(entry.id||''),date:String(entry.date||''),reason:String(entry.reason||''),money:num(entry.money||0,'\u0438\u0441\u0442\u043e\u0440\u0438\u044f \u0434\u0435\u043d\u0435\u0433',-Number.MAX_SAFE_INTEGER),xp:num(entry.xp||0,'\u0438\u0441\u0442\u043e\u0440\u0438\u044f \u043e\u043f\u044b\u0442\u0430',-Number.MAX_SAFE_INTEGER)};
    if(entry.url)out.url=cleanUrl(entry.url);
    return out;
  }
  function compactPlan(plan) {
    const out={id:String(plan.id||''),kind:String(plan.kind||'')};
    if(plan.from!==undefined)out.from=num(plan.from,'\u0443\u0440\u043e\u0432\u0435\u043d\u044c \u0434\u043e',1,20);
    if(plan.to!==undefined)out.to=num(plan.to,'\u0443\u0440\u043e\u0432\u0435\u043d\u044c \u043f\u043e\u0441\u043b\u0435',1,20);
    if(plan.age!==undefined&&plan.age!==null)out.age=num(plan.age,'\u0432\u043e\u0437\u0440\u0430\u0441\u0442',0,300);
    if(Array.isArray(plan.slots))out.slots=RANKS.map((_,i)=>num(plan.slots[i]||0,'\u044f\u0447\u0435\u0439\u043a\u0438 '+RANKS[i],0,100));
    for(const key of ['beforeHash','afterHash'])if(/^[a-f0-9]{64}$/.test(plan[key]||''))out[key]=plan[key];
    return out;
  }
  function compactData(s,archive=false) {
    const wire=clone(s);
    delete wire.lastBackup;delete wire._akcmWire;wire.legacy='';
    if(wire.pending?.plans?.length) {
      wire.pending={id:String(wire.pending.id||''),plans:wire.pending.plans.map(compactPlan).filter(plan=>plan.id)};
      if(!wire.pending.plans.length)wire.pending=null;
    } else wire.pending=null;
    wire.history=(wire.history||[]).map(entry=>archive?{...entry,...compactHistoryEntry(entry)}:compactHistoryEntry(entry));
    if(archive)wire._akcmArchive=1;
    return wire;
  }
  function parse(raw,preserveHistory=false) {
    raw = String(raw || '');
    if(archivePointer(raw))throw Error('\u042d\u0442\u0430 \u0437\u0430\u043f\u0438\u0441\u044c \u0445\u0440\u0430\u043d\u0438\u0442\u0441\u044f \u0432 \u0431\u0430\u0437\u0435. \u041f\u043e\u0434\u043a\u043b\u044e\u0447\u0438\u0442\u0435 \u0430\u0440\u0445\u0438\u0432 \u0448\u0438\u043d\u043e\u0431\u0438.');
    let m = raw.match(/AKCM_DATA_V1\s*([\s\S]*?)\s*AKCM_END_V1/);
    if (!m) m = decodeNumericEntities(raw).match(/AKCM_DATA_V1\s*([\s\S]*?)\s*AKCM_END_V1/);
    if (!m) return null;
    const data=JSON.parse(m[1]);
    if(data._akcmWire===1)delete data._akcmWire;
    delete data.lastBackup;data.legacy='';
    if(data.pending?.plans?.length)data.pending={id:String(data.pending.id||''),plans:data.pending.plans.map(compactPlan).filter(plan=>plan.id)};else data.pending=null;
    const archive=preserveHistory||data._akcmArchive===1;delete data._akcmArchive;
    data.history=(data.history||[]).map(entry=>archive?{...entry,...compactHistoryEntry(entry)}:compactHistoryEntry(entry));
    return validate(data);
  }
  function inventoryCategory(category,name){
    if(category!=='\u041a\u043d\u0438\u0433\u0438 \u0438 \u043e\u0431\u0443\u0447\u0435\u043d\u0438\u0435')return category;
    const title=plain(name);
    if(/\u043a\u043d\u0438\u0433|\u043f\u043e\u0441\u043e\u0431\u0438|\u0443\u0447\u0435\u0431\u043d\u0438\u043a|\u0430\u0442\u043b\u0430\u0441/i.test(title))return '\u041a\u043d\u0438\u0433\u0438';
    return /\u043e\u0431\u0443\u0447\u0435\u043d\u0438|\u0442\u0440\u0435\u043d\u0438\u0440\u043e\u0432|\u0437\u0430\u043d\u044f\u0442\u0438|\u0443\u0440\u043e\u043a|\u043a\u0443\u0440\u0441|\u043d\u0430\u0441\u0442\u0430\u0432\u043d\u0438\u0447/i.test(title)?'\u041e\u0431\u0443\u0447\u0435\u043d\u0438\u0435':'\u041a\u043d\u0438\u0433\u0438';
  }
  function postLabelFromContent(post) {
    if(post.archiveSummary?.name)return post.archiveSummary.name;
    const text=decodeNumericEntities(post?.content?.innerText||post?.content?.textContent||'').replace(/\s+/g,' ').trim();
    const bold=text.match(/^\[b\]\s*([^\[]+?)\s*\[\/b\]/i);
    if(bold)return bold[1].trim();
    const beforeLevel=text.match(/^(.{1,80}?)(?:\u0423\u0440\u043e\u0432\u0435\u043d\u044c:|\u041e\u043f\u044b\u0442:|\u041a\u043e\u0448\u0435\u043b[\u0435\u0451]\u043a:|\u0412\u0435\u0440\u0441\u0438\u044f:|\u0414\u0430\u043d\u043d\u044b\u0435 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0430)/i);
    if(beforeLevel)return beforeLevel[1].trim();
    return (text.slice(0,80).trim()||'\u041f\u043e\u0441\u0442 '+post.id);
  }
  function decodeNumericEntities(text) {
    return String(text||'').replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(Number(n))).replace(/&#x([0-9a-f]+);/gi,(_,n)=>String.fromCodePoint(parseInt(n,16)));
  }
  function equivalentPost(expected,actual) {
    const norm=x=>decodeNumericEntities(x).replace(/\r\n/g,'\n').trim();
    if(norm(expected)===norm(actual))return true;
    try{const a=parse(expected),b=parse(actual);if(a&&b)return stable(a)===stable(b);if(a&&norm(actual).includes('AKCM_DATA_V1')&&norm(actual).includes('"revision": '+a.revision)&&a.history.at(-1)?.id&&norm(actual).includes(a.history.at(-1).id))return true;}catch(_){}
    return false;
  }
  function serialize(s,archive=false) {
    validate(s);
    const wire=compactData(s,archive);
    const json = JSON.stringify(wire).replace(/"(?:\\.|[^"\\])*"/g,token=>token.replace(/[<>&\[\]]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0')));
    const t = totals(s);
    return '[b]'+bb(s.name)+'[/b]\n\u0423\u0440\u043e\u0432\u0435\u043d\u044c: '+s.level+' | \u041e\u043f\u044b\u0442: '+fmt(t.xp)+' | \u041a\u043e\u0448\u0435\u043b\u0451\u043a: '+fmt(t.money)+' \u0440\u0451\n\u0412\u0435\u0440\u0441\u0438\u044f: '+s.revision+(s.pending?' \u2014 \u0442\u0440\u0435\u0431\u0443\u0435\u0442\u0441\u044f \u0441\u0438\u043d\u0445\u0440\u043e\u043d\u0438\u0437\u0430\u0446\u0438\u044f':'')+'\n[spoiler="\u0414\u0430\u043d\u043d\u044b\u0435 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0430 \u2014 \u0440\u0435\u0434\u0430\u043a\u0442\u0438\u0440\u043e\u0432\u0430\u0442\u044c \u0447\u0435\u0440\u0435\u0437 \u043f\u0430\u043d\u0435\u043b\u044c"]\n[code]AKCM_DATA_V1\n'+json+'\nAKCM_END_V1[/code]\n[/spoiler]';
  }
  function transition(old, draft, op) {
    if (old.pending) throw Error('\u0421\u043d\u0430\u0447\u0430\u043b\u0430 \u0437\u0430\u0432\u0435\u0440\u0448\u0438\u0442\u0435 \u043f\u0440\u0435\u0434\u044b\u0434\u0443\u0449\u0443\u044e \u0441\u0438\u043d\u0445\u0440\u043e\u043d\u0438\u0437\u0430\u0446\u0438\u044e.');
    if (old.history.some(e=>e.id===op.id)) return clone(old);
    if (!op.reason?.trim()) throw Error('\u0423\u043a\u0430\u0436\u0438\u0442\u0435 \u043e\u0441\u043d\u043e\u0432\u0430\u043d\u0438\u0435 \u0438\u0437\u043c\u0435\u043d\u0435\u043d\u0438\u044f.');
    const s = clone(draft); s.schema=1; s.revision=old.revision+1; s.history=clone(old.history); s.pending=null; s.legacy=old.legacy;
    const edits=[];
    for(const edit of op.historyEdits||[]) {const entry=s.history.find(e=>e.id===edit.id);if(!entry)throw Error('\u0417\u0430\u043f\u0438\u0441\u044c \u0438\u0441\u0442\u043e\u0440\u0438\u0438 \u043d\u0435 \u043d\u0430\u0439\u0434\u0435\u043d\u0430.');const before=clone(entry);for(const k of ['money','xp'])entry[k]=num(edit[k],k,-Number.MAX_SAFE_INTEGER);entry.reason=String(edit.reason).trim();if(!entry.reason)throw Error('\u0423\u043a\u0430\u0436\u0438\u0442\u0435 \u043e\u0441\u043d\u043e\u0432\u0430\u043d\u0438\u0435 \u043e\u043f\u0435\u0440\u0430\u0446\u0438\u0438.');entry.url=cleanUrl(edit.url||'');if(entry.salary&&entry.money<0)throw Error('\u0417\u0430\u0440\u043f\u043b\u0430\u0442\u0430 \u043d\u0435 \u043c\u043e\u0436\u0435\u0442 \u0431\u044b\u0442\u044c \u043e\u0442\u0440\u0438\u0446\u0430\u0442\u0435\u043b\u044c\u043d\u043e\u0439.');edits.push({field:'history',before,after:clone(entry)});}
    if (old.revision) s.opening=clone(old.opening);
    validate(s);
    if (s.level < old.level) throw Error('\u041f\u043e\u043d\u0438\u0436\u0435\u043d\u0438\u0435 \u0443\u0440\u043e\u0432\u043d\u044f \u043d\u0435 \u043f\u043e\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u0442\u0441\u044f.');
    const payJob=jobsOf(s).find(j=>j.id===op.jobId)||(!op.jobId?s.job:null);if(!payJob)throw Error('\u0412\u044b\u0431\u0435\u0440\u0438\u0442\u0435 \u0434\u043e\u043b\u0436\u043d\u043e\u0441\u0442\u044c \u0434\u043b\u044f \u0437\u0430\u0440\u043f\u043b\u0430\u0442\u044b.');
    const months = num(op.months || 0,'\u0447\u0438\u0441\u043b\u043e \u043c\u0435\u0441\u044f\u0446\u0435\u0432',0,120);
    if (months && (!payJob.title.trim() || !payJob.salary || !op.period?.trim())) throw Error('\u0414\u043b\u044f \u0437\u0430\u0440\u043f\u043b\u0430\u0442\u044b \u0443\u043a\u0430\u0436\u0438\u0442\u0435 \u0440\u0430\u0431\u043e\u0442\u0443, \u0441\u0442\u0430\u0432\u043a\u0443 \u0438 \u043f\u0435\u0440\u0438\u043e\u0434 \u043d\u0430\u0447\u0438\u0441\u043b\u0435\u043d\u0438\u044f.');
    if (months && s.history.some(e=>e.salary && (e.salary.jobId||'legacy')===(payJob.id||'legacy') && e.salary.period.trim().toLowerCase()===op.period.trim().toLowerCase())) throw Error('\u0417\u0430\u0440\u043f\u043b\u0430\u0442\u0430 \u0437\u0430 \u044d\u0442\u043e\u0442 \u043f\u0435\u0440\u0438\u043e\u0434 \u0443\u0436\u0435 \u043d\u0430\u0447\u0438\u0441\u043b\u0435\u043d\u0430.');
    const signed = x => num(x,'\u0438\u0437\u043c\u0435\u043d\u0435\u043d\u0438\u0435',-Number.MAX_SAFE_INTEGER);
    let money=signed(op.money||0), xp=signed(op.xp||0);
    money+=months*payJob.salary;
    const changes=edits;
    for (const key of ['name','level','age','elements','currentPlayerId','topicId','post1','post2','post3','job','jobs','specializations','specializationTechniques','inventory','property','missions','quests','details']) if (stable(old[key])!==stable(s[key])) changes.push({field:key,before:clone(old[key]??null),after:clone(s[key]??null)});
    if(op.purchase) {const receipt=op.purchase;money-=num(receipt.amount,'\u0441\u0443\u043c\u043c\u0430 \u043f\u043e\u043a\u0443\u043f\u043a\u0438');changes.push({field:'purchase',after:clone(receipt)});}
    if(op.living) {const months=num(op.living.months,'\u043c\u0435\u0441\u044f\u0446\u044b \u0431\u044b\u0442\u043e\u0432\u044b\u0445 \u0440\u0430\u0441\u0445\u043e\u0434\u043e\u0432',1,120),period=String(op.living.period||'').trim();if(!period)throw Error('\u0423\u043a\u0430\u0436\u0438\u0442\u0435 \u043f\u0435\u0440\u0438\u043e\u0434 \u0431\u044b\u0442\u043e\u0432\u044b\u0445 \u0440\u0430\u0441\u0445\u043e\u0434\u043e\u0432.');if(s.history.some(e=>e.living?.period.toLowerCase()===period.toLowerCase()))throw Error('\u0411\u044b\u0442\u043e\u0432\u044b\u0435 \u0440\u0430\u0441\u0445\u043e\u0434\u044b \u0437\u0430 \u044d\u0442\u043e\u0442 \u043f\u0435\u0440\u0438\u043e\u0434 \u0443\u0436\u0435 \u0441\u043f\u0438\u0441\u0430\u043d\u044b.');op.living={months,period,rate:livingRate(s.age)};money-=months*op.living.rate;}
    if (old.privateNotes!==s.privateNotes) changes.push({field:'privateNotes'});
    const slots=RANKS.map((r,i)=>num((op.slots||[])[i]||0,'\u044f\u0447\u0435\u0439\u043a\u0438 '+r,0,100));
    if(op.levelSlots) slots.forEach((_,i)=>slots[i]+=LEVEL_SLOTS[s.level][i]-LEVEL_SLOTS[old.level][i]);
    s.history.push({id:op.id,date:op.date||new Date().toISOString(),actor:typeof op.actor==='object'?{name:String(op.actor.name||'').trim(),url:cleanUrl(op.actor.url||'')}:String(op.actor||'').trim(),reason:op.reason.trim(),money,xp,levelFrom:old.level,levelTo:s.level,slots,salary:months?{months,rate:payJob.salary,period:op.period.trim(),jobId:payJob.id||'legacy',title:payJob.title}:null,changes});
    Object.assign(s.history.at(-1),{url:cleanUrl(op.url||''),living:op.living||null,purchase:op.purchase||null});
    validate(s); return s;
  }
  function transitionBatch(old,draft,operations) {
    if(!Array.isArray(operations)||!operations.length){const same=compactData(draft);same.revision=old.revision;validate(same);return same;}
    let current=old;
    operations.forEach((op,index)=>{current=transition(current,index?current:draft,op);});
    current.revision=old.revision+1;
    validate(current);return current;
  }
  function adminHistory(s) {
    const row=(a,b,c)=>'[tr][td]'+a+'[/td][td]'+b+'[/td][td]'+c+'[/td][/tr]',table=body=>'[table width=100%]'+body+'[/table]';
    const date=value=>{const parts=String(value).slice(0,10).split('-');return parts.length===3?parts.reverse().join('.'):value;};
    const ledger=(key,title,unit)=>{
      let balance=s.opening[key];const rows=[];
      s.history.forEach(e=>{balance+=e[key];if(!e[key])return;rows.push(row('[b]'+bb(date(e.date))+'[/b]\n'+(actorText(e.actor)?'\u0410\u0434\u043c\u0438\u043d\u0438\u0441\u0442\u0440\u0430\u0442\u043e\u0440: '+actorBb(e.actor)+'\n':'')+reasonBb(e),(e[key]>0?'+':'\u2212')+fmt(Math.abs(e[key]))+' '+unit,fmt(balance)+' '+unit));});
      return '[spoiler="'+title+' \u00b7 \u0438\u0441\u0442\u043e\u0440\u0438\u044f \u043e\u043f\u0435\u0440\u0430\u0446\u0438\u0439"]\n'+table(row('[b]\u0414\u0430\u0442\u0430 \u0438 \u043e\u0441\u043d\u043e\u0432\u0430\u043d\u0438\u0435[/b]','[b]\u0418\u0437\u043c\u0435\u043d\u0435\u043d\u0438\u0435[/b]','[b]\u0418\u0442\u043e\u0433[/b]')+row('\u041d\u0430\u0447\u0430\u043b\u044c\u043d\u044b\u0439 \u043e\u0441\u0442\u0430\u0442\u043e\u043a','',fmt(s.opening[key])+' '+unit)+rows.reverse().join(''))+'\n[/spoiler]';
    };
    return ledger('money','\u041a\u043e\u0448\u0435\u043b\u0451\u043a','\u0440\u0451')+'\n'+ledger('xp','\u041e\u043f\u044b\u0442','\u0435\u0434.');
  }
  function patchSecond(raw, from, to, slots) {
    const modern = /\[akcm\]/i.test(raw);
    if(modern){
      let count=0;
      let changed=raw.replace(/\[akcmtitle\]\s*\u0423\u0440\u043e\u0432\u0435\u043d\u044c\s+(\d+)\s*\[\/akcmtitle\]/gi,(_,level)=>{count++;if(Number(level)!==Number(from))throw Error('\u0423\u0440\u043e\u0432\u0435\u043d\u044c \u0432\u043e \u0432\u0442\u043e\u0440\u043e\u043c \u043f\u043e\u0441\u0442\u0435 \u043e\u0442\u043b\u0438\u0447\u0430\u0435\u0442\u0441\u044f \u043e\u0442 \u0445\u0440\u0430\u043d\u0438\u043b\u0438\u0449\u0430.');return '[akcmtitle]\u0423\u0440\u043e\u0432\u0435\u043d\u044c '+to+'[/akcmtitle]';});
      if(count!==1)throw Error('\u041d\u0435 \u043d\u0430\u0439\u0434\u0435\u043d \u0435\u0434\u0438\u043d\u0441\u0442\u0432\u0435\u043d\u043d\u044b\u0439 \u0443\u0440\u043e\u0432\u0435\u043d\u044c \u0432\u043e \u0432\u0442\u043e\u0440\u043e\u043c \u043f\u043e\u0441\u0442\u0435.');
      const seen=new Set();
      changed=changed.replace(/\[akcmrank\]([\s\S]*?)\[\/akcmrank\]/gi,(block,body)=>{
        const match=body.match(/\[akcmrankname\]\s*([EDCBAS\u0415\u0414\u0421\u0412\u0410])\s*\[\/akcmrankname\]/i);if(!match)return block;
        const key=({'\u0415':'E','\u0414':'D','\u0421':'C','\u0412':'B','\u0410':'A'})[match[1].toUpperCase()]||match[1].toUpperCase(),i=RANKS.indexOf(key);
        if(!slots[i])return block;if(seen.has(key))throw Error('\u041f\u043e\u0432\u0442\u043e\u0440\u044f\u0435\u0442\u0441\u044f \u0440\u0430\u043d\u0433 '+key);seen.add(key);
        return block.replace(/\[\/akcmlist\]/i,Array(slots[i]).fill('[akcmitem][\u0441\u043b\u043e\u0442][/akcmitem]').join('\n')+'\n[/akcmlist]');
      });
      RANKS.slice(0,6).forEach((rank,i)=>{if(slots[i]&&!seen.has(rank))throw Error('\u041d\u0435 \u043d\u0430\u0439\u0434\u0435\u043d \u0440\u0430\u043d\u0433 '+rank);});
      if(slots[6])changed+='\n'+Array(slots[6]).fill('- \u0441\u0432\u043e\u0431\u043e\u0434\u043d\u044b\u0439 \u0441\u043b\u043e\u0442 \u0442\u0435\u0445\u043d\u0438\u043a\u0438 \u043b\u044e\u0431\u043e\u0433\u043e \u0440\u0430\u043d\u0433\u0430').join('\n');
      return akcmTemplateCode(changed);
    }
    let foundLevel=0;
    let output=raw.replace(/\[tr(?:[^\]]*)\][\s\S]*?\[\/tr\]/gi, row=>{
      const cells=[...row.matchAll(/\[td(?:[^\]]*)\]([\s\S]*?)\[\/td\]/gi)];
      if(cells.length!==2)return row;
      const label=plain(cells[0][1]);
      const replaceCell = value => row.slice(0,cells[1].index)+cells[1][0].replace(cells[1][1],()=>value)+row.slice(cells[1].index+cells[1][0].length);
      if(/^\u0423\u0440\u043e\u0432\u0435\u043d\u044c\s*:?$/i.test(label)) {
        foundLevel++;
        if(plain(cells[1][1])!==String(from))throw Error('\u0423\u0440\u043e\u0432\u0435\u043d\u044c \u0432\u043e \u0432\u0442\u043e\u0440\u043e\u043c \u043f\u043e\u0441\u0442\u0435 \u043e\u0442\u043b\u0438\u0447\u0430\u0435\u0442\u0441\u044f \u043e\u0442 \u0445\u0440\u0430\u043d\u0438\u043b\u0438\u0449\u0430. \u0421\u043d\u0430\u0447\u0430\u043b\u0430 \u0441\u043e\u0433\u043b\u0430\u0441\u0443\u0439\u0442\u0435 \u0438\u0441\u0445\u043e\u0434\u043d\u044b\u0435 \u0434\u0430\u043d\u043d\u044b\u0435.');
        return replaceCell(cells[1][1].replace(/\d+/,String(to)));
      }
      return row;
    });
    if(foundLevel!==1)throw Error('\u041d\u0435 \u043d\u0430\u0439\u0434\u0435\u043d\u0430 \u0435\u0434\u0438\u043d\u0441\u0442\u0432\u0435\u043d\u043d\u0430\u044f \u0441\u0442\u0440\u043e\u043a\u0430 \u00ab\u0423\u0440\u043e\u0432\u0435\u043d\u044c\u00bb \u0432\u043e \u0432\u0442\u043e\u0440\u043e\u043c \u043f\u043e\u0441\u0442\u0435.');
    const seen=new Set();
    output=output.replace(/\[tr(?:[^\]]*)\][\s\S]*?\[\/tr\]/gi,row=>{
      const cells=[...row.matchAll(/\[td(?:[^\]]*)\]([\s\S]*?)\[\/td\]/gi)];
      if(cells.length!==2)return row;
      const m=plain(cells[0][1]).match(/^\u0420\u0430\u043d\u0433\s*:?\s*([EDCBAS\u0415\u0414\u0421\u0412\u0410])$/i); if(!m)return row;
      const rank=({'\u0415':'E','\u0414':'D','\u0421':'C','\u0412':'B','\u0410':'A'})[m[1].toUpperCase()]||m[1].toUpperCase(),i=RANKS.indexOf(rank);
      if(!slots[i])return row;
      if(seen.has(rank))throw Error('\u041d\u0435\u043e\u0434\u043d\u043e\u0437\u043d\u0430\u0447\u043d\u0430\u044f \u0441\u0442\u0440\u043e\u043a\u0430 \u0440\u0430\u043d\u0433\u0430 '+rank); seen.add(rank);
      const insert='\n'+Array(slots[i]).fill('[\u0441\u043b\u043e\u0442]').join('\n');
      return row.slice(0,cells[1].index)+cells[1][0].replace(/\[\/td\]$/i,insert+'[/td]')+row.slice(cells[1].index+cells[1][0].length);
    });
    RANKS.slice(0,6).forEach((r,i)=>{if(slots[i]&&!seen.has(r))throw Error('\u041d\u0435 \u043d\u0430\u0439\u0434\u0435\u043d\u0430 \u0441\u0442\u0440\u043e\u043a\u0430 \u0442\u0435\u0445\u043d\u0438\u043a \u0440\u0430\u043d\u0433\u0430 '+r);});
    if(slots[6])output+='\n'+Array(slots[6]).fill('- \u0441\u0432\u043e\u0431\u043e\u0434\u043d\u044b\u0439 \u0441\u043b\u043e\u0442 \u0442\u0435\u0445\u043d\u0438\u043a\u0438 \u043b\u044e\u0431\u043e\u0433\u043e \u0440\u0430\u043d\u0433\u0430').join('\n');
    return output;
  }
  function topicIdFromLink(value, base='https://akatsukigood.forum.cool') {
    if(!value.trim())return '';
    let u;try{u=new URL(value);}catch(_){throw Error('\u0423\u043a\u0430\u0436\u0438\u0442\u0435 \u043f\u043e\u043b\u043d\u0443\u044e \u0441\u0441\u044b\u043b\u043a\u0443 \u043d\u0430 \u0442\u0435\u043c\u0443 \u043b\u0438\u0447\u043d\u043e\u0433\u043e \u0434\u0435\u043b\u0430.');}
    if(!['https:','http:'].includes(u.protocol)||u.origin!==new URL(base).origin||u.pathname!=='/viewtopic.php'||!/^\d+$/.test(u.searchParams.get('id')||''))throw Error('\u041d\u0443\u0436\u043d\u0430 \u0441\u0441\u044b\u043b\u043a\u0430 \u043d\u0430 \u0442\u0435\u043c\u0443 \u043b\u0438\u0447\u043d\u043e\u0433\u043e \u0434\u0435\u043b\u0430 \u044d\u0442\u043e\u0433\u043e \u0444\u043e\u0440\u0443\u043c\u0430: /viewtopic.php?id=\u2026');
    num(u.searchParams.get('id'),'ID \u0442\u0435\u043c\u044b',1);return u.searchParams.get('id');
  }
  function card(s) {
    const t=totals(s),row=(a,b)=>'[tr][td]'+a+'[/td][td]'+b+'[/td][/tr]',table=body=>'[table width=100%]'+body+'[/table]',section=(title,body)=>'\n[shopsection]\n[shoptitle][align=center][size=18][b]'+title+'[/b][/size][/align][/shoptitle]\n[shopcontent]\n'+body+'\n[/shopcontent]\n[/shopsection]\n';
    const date=value=>{const parts=String(value).slice(0,10).split('-');return parts.length===3?parts.reverse().join('.'):value;};
    function ledger(key,title,unit) {
      let balance=s.opening[key];const entries=[];
      s.history.forEach(e=>{balance+=e[key];if(!e[key])return;
        const extra=key==='money'&&e.salary?'\n[i]\u0417\u0430\u0440\u043f\u043b\u0430\u0442\u0430'+(e.salary.title?' \u2014 '+bb(e.salary.title):'')+': '+e.salary.months+' \u043c\u0435\u0441. \u00d7 '+fmt(e.salary.rate)+' \u0440\u0451 \u00b7 '+bb(e.salary.period)+'[/i]':'';
        entries.push(row('[b]'+bb(date(e.date))+'[/b]\n'+reasonBb(e)+extra+'\n'+actorBb(e.actor),'[b][color='+(e[key]>0?'#28705a':'#a34c3f')+']'+(e[key]>0?'+':'\u2212')+fmt(Math.abs(e[key]))+' '+unit+'[/color][/b]\n[i]\u041e\u0441\u0442\u0430\u0442\u043e\u043a: '+fmt(balance)+' '+unit+'[/i]'));
      });
      return section(title,table('[tr][td][align=center][size=22][b]'+fmt(t[key])+' '+unit+'[/b][/size][/align][/td][/tr]')+'\n[spoiler="\u0418\u0441\u0442\u043e\u0440\u0438\u044f '+(key==='money'?'\u043a\u043e\u0448\u0435\u043b\u044c\u043a\u0430':'\u043e\u043f\u044b\u0442\u0430')+' \u00b7 '+entries.length+' \u043e\u043f\u0435\u0440\u0430\u0446\u0438\u0439"]\n'+table(row('[b]\u041d\u0430\u0447\u0430\u043b\u044c\u043d\u044b\u0439 \u043e\u0441\u0442\u0430\u0442\u043e\u043a[/b]',fmt(s.opening[key])+' '+unit)+entries.reverse().join(''))+'\n[/spoiler]\n');
    }
    let out='[widepost]\n[size=8]AKCM_CARD_V1[/size]\n[shopcard]\n';
    out+=ledger('money','\u041a\u043e\u0448\u0435\u043b\u0451\u043a','\u0440\u0451')+ledger('xp','\u041e\u043f\u044b\u0442','\u0435\u0434.');
    if(s.details)out+=section('\u0421\u0432\u0435\u0434\u0435\u043d\u0438\u044f',bb(s.details));
    if((s.specializations||[]).length||(s.specializationTechniques||[]).length){
      const specializationItems=(s.specializations||[]).map(name=>'\u25c8 [b]'+bb(name)+'[/b]').concat((s.specializationTechniques||[]).map(item=>'\u2726 [i][b]'+(item.url?'[url='+cleanUrl(item.url)+']'+bb(item.name)+'[/url]':bb(item.name))+'[/b][/i]'));
      const specializationRows=[];for(let i=0;i<specializationItems.length;i+=3)specializationRows.push('[tr]'+specializationItems.slice(i,i+3).map(item=>'[td][align=center][size=14]'+item+'[/size][/align][/td]').join('')+'[/tr]');
      out+=section('\u0421\u043f\u0435\u0446\u0438\u0430\u043b\u0438\u0437\u0430\u0446\u0438\u044f','[table width=93%]'+specializationRows.join('')+'[/table]');
    }
    out+=section('\u0421\u0442\u0438\u0445\u0438\u0438',(s.elements||[]).length?s.elements.map(x=>bb(x)).join(' \u00b7 '):'\u041d\u0435 \u0443\u043a\u0430\u0437\u0430\u043d\u044b');
    if(jobsOf(s).length)out+=section('\u0420\u0430\u0431\u043e\u0442\u0430',jobsOf(s).map(j=>bb(j.title.replace(/\s*\u0420\u0430\u043d\u0433\s+[EDCBAS]\.?/gi,''))+' \u00b7 \u0440\u0430\u043d\u0433 '+bb(j.rank||'E')+' \u00b7 '+fmt(j.salary)+' \u0440\u0451 / \u043c\u0435\u0441\u044f\u0446').join('\n'));
    const groups=new Map();s.inventory.forEach(i=>{const key=i.category||'\u041b\u0438\u0447\u043d\u044b\u0435 \u0432\u0435\u0449\u0438';if(!groups.has(key))groups.set(key,[]);groups.get(key).push(i);});
    out+=section('\u0418\u043d\u0432\u0435\u043d\u0442\u0430\u0440\u044c',s.inventory.length?Array.from(groups,([category,items])=>{
      const artifact=/\u0430\u0440\u0442\u0435\u0444\u0430\u043a\u0442/i.test(category);
      const description=kitDescription(category);
      return '[spoiler="'+bb(category).replace(/"/g,'&quot;')+(artifact?'':' \u00b7 '+items.length+' \u0435\u0434.')+'"]\n'+(description?bbInline(description)+'\n\n':'')+(artifact?items.map(itemTitle).join('\n\n'):table(row('[b]\u041f\u0440\u0435\u0434\u043c\u0435\u0442[/b]','[b]\u041a\u043e\u043b-\u0432\u043e / \u0434\u0435\u0442\u0430\u043b\u0438[/b]')+items.map(i=>row(itemTitle(i),fmt(i.quantity)+' '+bb(i.unit||'\u0448\u0442.')+(i.note?'\n'+bb(i.note):''))).join('')))+'\n[/spoiler]';
    }).join('\n'):'\u041f\u043e\u043a\u0430 \u043f\u0443\u0441\u0442\u043e.');
    out+=section('\u041b\u0438\u0447\u043d\u043e\u0435 \u0438\u043c\u0443\u0449\u0435\u0441\u0442\u0432\u043e',s.property.map(i=>'\u2022 '+itemTitle(i)+(i.note?' \u2014 '+bb(i.note):'')).join('\n')||'\u041d\u0435 \u0443\u043a\u0430\u0437\u0430\u043d\u043e.');
    for(const [key,title]of [['missions','\u0412\u044b\u043f\u043e\u043b\u043d\u0435\u043d\u043d\u044b\u0435 \u043c\u0438\u0441\u0441\u0438\u0438'],['quests','\u0412\u044b\u043f\u043e\u043b\u043d\u0435\u043d\u043d\u044b\u0435 \u043a\u0432\u0435\u0441\u0442\u044b']]) {
      const rankColors={E:'#bd783d',D:'#008000',C:'#9370db',B:'#1e90ff',A:'#808080',S:'#ff0000'};
      const displayRanks=['D','C','B','A','S'];
      if(s[key].some(i=>i.rank==='E'))displayRanks.unshift('E');
      const counts=displayRanks.map(r=>'[color='+rankColors[r]+']\u0440\u0430\u043d\u0433 '+r+' - '+s[key].filter(i=>i.rank===r).length+'[/color]').join('  \u2016  ');
      out+=section(title,(key==='missions'?'[align=center][b][i]'+counts+'[/i][/b][/align]\n':s[key].length?'[align=center][i]\u0417\u0430\u0432\u0435\u0440\u0448\u0435\u043d\u043e: '+s[key].length+'[/i][/align]\n':'')+(s[key].map(i=>{
        const rank='[b][i][color='+(rankColors[i.rank]||'#657675')+']'+(i.rank?'\u0440\u0430\u043d\u0433 '+bb(i.rank):'\u041a\u0432\u0435\u0441\u0442')+'[/color][/i][/b]';
        return key==='missions'
          ?table(row('[size=16][b]'+bb(i.name)+'[/b][/size]\n'+rank,i.note?bb(i.note):'\u041d\u0430\u0433\u0440\u0430\u0434\u0430 \u043d\u0435 \u0443\u043a\u0430\u0437\u0430\u043d\u0430.'))
          :table(row('[size=16][b]'+bb(i.name)+'[/b][/size]'+(i.note?'\n'+bb(i.note):''),rank));
      }).join('\n')||'\u041f\u043e\u043a\u0430 \u043d\u0435\u0442.'));
    }
    return out+'[/shopcard]';
  }
  // The adapter reads the actual edit form, including its hidden tokens. No guessed CSRF fields.
  function forumAdapter(base = location.origin) {
    const origin=new URL(base).origin;
    if(origin!==location.origin)throw Error('\u041f\u0430\u043d\u0435\u043b\u044c \u0434\u043e\u043b\u0436\u043d\u0430 \u0440\u0430\u0431\u043e\u0442\u0430\u0442\u044c \u043d\u0430 \u043e\u0441\u043d\u043e\u0432\u043d\u043e\u043c \u0434\u043e\u043c\u0435\u043d\u0435 \u0444\u043e\u0440\u0443\u043c\u0430.');
    const url=path=>{const u=new URL(path,base); if(u.origin!==origin)throw Error('\u0427\u0443\u0436\u043e\u0439 \u0434\u043e\u043c\u0435\u043d \u0437\u0430\u043f\u0440\u0435\u0449\u0451\u043d.');return u.href;};
    async function page(path,init) {
      return akatsukiNetwork().request('manager:'+url(path),async()=>{
        const response=await fetch(url(path),{credentials:'same-origin',cache:'no-store',...init,signal:AbortSignal.timeout(30000)});
        if(!response.ok){const error=Error('\u041e\u0448\u0438\u0431\u043a\u0430 \u0444\u043e\u0440\u0443\u043c\u0430: HTTP '+response.status);error.status=response.status;const retry=response.headers.get('retry-after');error.retryAfter=/^\d+$/.test(retry||'')?Number(retry)*1000:Math.max(0,Date.parse(retry)-Date.now())||0;throw error;}
        if(new URL(response.url).origin!==origin)throw Error('\u041d\u0435\u043e\u0436\u0438\u0434\u0430\u043d\u043d\u044b\u0439 \u0430\u0434\u0440\u0435\u0441 \u043e\u0442\u0432\u0435\u0442\u0430.');
        const buffer=await response.arrayBuffer();
        const ascii=new TextDecoder('windows-1251').decode(buffer);
        const encoding=response.headers.get('content-type')?.match(/charset=([^;\s]+)/i)?.[1]||ascii.match(/charset\s*=\s*["']?([\w-]+)/i)?.[1]||'utf-8';
        const doc=new DOMParser().parseFromString(new TextDecoder(encoding).decode(buffer),'text/html');doc.akcmEncoding=encoding;doc.akcmUrl=response.url;return doc;
      },0);
    }

    async function edit(id) {
      num(id,'ID \u043f\u043e\u0441\u0442\u0430',1); const path='/edit.php?id='+id,doc=await page(path);
      const field=doc.querySelector('textarea[name="req_message"]');
      if(!field?.form)throw Error('\u041d\u0435\u0442 \u0444\u043e\u0440\u043c\u044b \u0440\u0435\u0434\u0430\u043a\u0442\u0438\u0440\u043e\u0432\u0430\u043d\u0438\u044f \u043f\u043e\u0441\u0442\u0430 '+id+'. \u041f\u0440\u043e\u0432\u0435\u0440\u044c\u0442\u0435 \u0432\u0445\u043e\u0434 \u0438 \u043f\u0440\u0430\u0432\u0430 \u0430\u0434\u043c\u0438\u043d\u0438\u0441\u0442\u0440\u0430\u0442\u043e\u0440\u0430.');
      const action=url(field.form.getAttribute('action')||path);
      if(new URL(action).pathname!=='/edit.php'||new URL(action).searchParams.get('id')!==String(id))throw Error('\u041d\u0435\u043e\u0436\u0438\u0434\u0430\u043d\u043d\u0430\u044f \u0444\u043e\u0440\u043c\u0430 \u0440\u0435\u0434\u0430\u043a\u0442\u0438\u0440\u043e\u0432\u0430\u043d\u0438\u044f.');
      return {id:String(id),raw:field.value,form:field.form,action,encoding:field.form.acceptCharset||doc.akcmEncoding};
    }
    async function prepareEdit(id,after) {
      const frame=document.createElement('iframe');
      frame.hidden=true;frame.setAttribute('aria-hidden','true');
      try {
        await new Promise((resolve,reject)=>{
          const timer=setTimeout(()=>reject(Error('\u041d\u0435 \u0437\u0430\u0433\u0440\u0443\u0437\u0438\u043b\u0430\u0441\u044c \u0444\u043e\u0440\u043c\u0430 \u0440\u0435\u0434\u0430\u043a\u0442\u0438\u0440\u043e\u0432\u0430\u043d\u0438\u044f \u043f\u043e\u0441\u0442\u0430 '+id)),30000);
          frame.onload=()=>{clearTimeout(timer);resolve();};
          frame.onerror=()=>{clearTimeout(timer);reject(Error('\u041e\u0448\u0438\u0431\u043a\u0430 \u0437\u0430\u0433\u0440\u0443\u0437\u043a\u0438 \u0440\u0435\u0434\u0430\u043a\u0442\u043e\u0440\u0430 '+id));};
          frame.src=url('/edit.php?id='+id+'&_akcm='+Date.now());document.body.appendChild(frame);
        });
        const doc=frame.contentDocument,field=doc?.querySelector('textarea[name="req_message"]'),form=field?.form;
        if(!form)throw Error('\u0424\u043e\u0440\u043c\u0430 \u0440\u0435\u0434\u0430\u043a\u0442\u0438\u0440\u043e\u0432\u0430\u043d\u0438\u044f \u043f\u043e\u0441\u0442\u0430 '+id+' \u043d\u0435\u0434\u043e\u0441\u0442\u0443\u043f\u043d\u0430.');
        const action=url(form.getAttribute('action'));
        if(new URL(action).pathname!=='/edit.php'||new URL(action).searchParams.get('id')!==String(id))throw Error('\u041d\u0435\u043e\u0436\u0438\u0434\u0430\u043d\u043d\u0430\u044f \u0444\u043e\u0440\u043c\u0430 \u0440\u0435\u0434\u0430\u043a\u0442\u0438\u0440\u043e\u0432\u0430\u043d\u0438\u044f.');
        const raw=field.value;field.value=after;
        // MyBB creates per-form protection fields in its native submit handler.
        // Run it in the original document; never evaluate downloaded script text.
        return {raw,form,field,frame,action,encoding:form.acceptCharset||doc.characterSet,dispose:()=>frame.remove()};
      } catch(error){frame.remove();throw error;}
    }
    async function write(id,before,after,onWarn,strict=false) {
      const current=await edit(id);
      if(equivalentPost(after,current.raw))return {confirmed:true};
      if(strict&&!equivalentPost(before,current.raw))throw Error("\u041f\u043e\u0441\u0442 \u0438\u0437\u043c\u0435\u043d\u0438\u043b\u0441\u044f \u043f\u043e\u0441\u043b\u0435 \u0437\u0430\u0433\u0440\u0443\u0437\u043a\u0438. \u0417\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u0435 \u0435\u0433\u043e \u0437\u0430\u043d\u043e\u0432\u043e.");
      const e=await prepareEdit(id,after);
      try {
      if(e.raw===after)return {confirmed:true};
      if(strict&&!equivalentPost(before,e.raw))throw Error("\u041f\u043e\u0441\u0442 \u0438\u0437\u043c\u0435\u043d\u0438\u043b\u0441\u044f \u043f\u043e\u0441\u043b\u0435 \u0437\u0430\u0433\u0440\u0443\u0437\u043a\u0438. \u0417\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u0435 \u0435\u0433\u043e \u0437\u0430\u043d\u043e\u0432\u043e.");
      const submit=e.form.querySelector('input[type="submit"][name="update"],button[type="submit"][name="update"],input[type="submit"][name="submit"],button[type="submit"][name="submit"]');
      if(!submit)throw Error('\u0412 \u0444\u043e\u0440\u043c\u0435 \u043f\u043e\u0441\u0442\u0430 '+id+' \u043d\u0435 \u043d\u0430\u0439\u0434\u0435\u043d\u0430 \u043a\u043d\u043e\u043f\u043a\u0430 \u0441\u043e\u0445\u0440\u0430\u043d\u0435\u043d\u0438\u044f update/submit. \u041f\u043e\u0441\u0442 \u043d\u0435 \u043e\u0442\u043f\u0440\u0430\u0432\u043b\u0435\u043d.');
      // Keep the editor's mirrored state in sync, then use the actual button's click handlers.
      const win=e.frame.contentWindow;
      Object.getOwnPropertyDescriptor(win.HTMLTextAreaElement.prototype,'value').set.call(e.field,after);
      e.field.dispatchEvent(new win.Event('input',{bubbles:true}));
      e.field.dispatchEvent(new win.Event('change',{bubbles:true}));
      let submittedText=null;const scriptErrors=[];win.addEventListener('error',event=>{if(event.message)scriptErrors.push(String(event.message).slice(0,180));});
      const formDataHandler=event=>{event.formData.set('req_message',after);submittedText=event.formData.get('req_message');};
      e.form.addEventListener('formdata',formDataHandler);
      // Native navigation preserves the editor's Referer, encoding and submit hooks.
      const result=await new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>{e.frame.onload=null;reject(Error('\u041d\u0435\u0442 \u043f\u043e\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043d\u0438\u044f \u043e\u0442\u043f\u0440\u0430\u0432\u043a\u0438 \u043f\u043e\u0441\u0442\u0430 '+id+'. '+(scriptErrors.length?'\u041e\u0448\u0438\u0431\u043a\u0430 \u0441\u043a\u0440\u0438\u043f\u0442\u0430 \u0440\u0435\u0434\u0430\u043a\u0442\u043e\u0440\u0430: '+scriptErrors.join('; '):'\u0424\u043e\u0440\u043c\u0430 \u043d\u0435 \u0437\u0430\u0432\u0435\u0440\u0448\u0438\u043b\u0430 \u043f\u0435\u0440\u0435\u0445\u043e\u0434. \u041f\u043e\u0432\u0442\u043e\u0440\u043d\u043e \u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u0435 \u0434\u0430\u043d\u043d\u044b\u0435 \u043f\u0435\u0440\u0435\u0434 \u043d\u043e\u0432\u043e\u0439 \u043f\u043e\u043f\u044b\u0442\u043a\u043e\u0439.')));},30000);
        e.frame.onload=()=>{clearTimeout(timer);e.frame.onload=null;resolve(e.frame.contentDocument);};
        try {submit.click();}catch(error){clearTimeout(timer);reject(error);}
      });
      const redirect=result.querySelector('#pun-redirect');
      const acknowledged=redirect&&/\u0421\u043e\u043e\u0431\u0449\u0435\u043d\u0438\u0435\s+\u043e\u0442\u0440\u0435\u0434\u0430\u043a\u0442\u0438\u0440\u043e\u0432\u0430\u043d\u043e/i.test(redirect.textContent)&&Array.from(redirect.querySelectorAll('a[href]')).some(a=>{
        const target=new URL(a.getAttribute('href'),e.action);
        return target.origin===origin&&target.pathname==='/viewtopic.php'&&target.searchParams.get('pid')===String(id)&&target.hash==='#p'+id;
      });
      if(acknowledged)return {confirmed:true,confirmation:'forum-redirect'};
      const check=await edit(id);
      if(!equivalentPost(after,check.raw)) {
        const forumError=Array.from(result.querySelectorAll('#pun-main .info,#pun-main .error,#pun-main .message,.form-error,.warntext,.error,.notice')).map(x=>(x.textContent||'').replace(/\s+/g,' ').trim()).find(Boolean);
        const unchanged=equivalentPost(current.raw,check.raw);const feedback=forumError||result.querySelector('#pun-main h1')?.textContent?.trim()||result.title||'\u043d\u0435\u0442 \u0441\u043e\u043e\u0431\u0449\u0435\u043d\u0438\u044f';throw Error('\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u043f\u043e\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u044c \u0441\u043e\u0445\u0440\u0430\u043d\u0435\u043d\u0438\u0435 \u043f\u043e\u0441\u0442\u0430 '+id+'. '+(unchanged?'\u041f\u043e\u0441\u043b\u0435 \u0437\u0430\u043f\u0440\u043e\u0441\u0430 \u043e\u0441\u0442\u0430\u043b\u0441\u044f \u043f\u0440\u0435\u0436\u043d\u0438\u0439 \u0442\u0435\u043a\u0441\u0442. ':'\u041f\u043e\u0441\u043b\u0435 \u0437\u0430\u043f\u0440\u043e\u0441\u0430 \u043f\u0440\u043e\u0447\u0438\u0442\u0430\u043d \u0434\u0440\u0443\u0433\u043e\u0439 \u0442\u0435\u043a\u0441\u0442. ')+'\u041e\u0442\u0432\u0435\u0442 \u0444\u043e\u0440\u0443\u043c\u0430: '+feedback.slice(0,700)+'. '+(submittedText===after?'\u0424\u043e\u0440\u043c\u0430 \u043f\u0435\u0440\u0435\u0434\u0430\u043b\u0430 \u043d\u043e\u0432\u044b\u0439 \u0442\u0435\u043a\u0441\u0442 ('+after.length+' \u0441\u0438\u043c\u0432\u043e\u043b\u043e\u0432).':'\u041e\u0442\u043f\u0440\u0430\u0432\u043a\u0430 \u0447\u0435\u0440\u0435\u0437 \u0441\u0442\u0430\u043d\u0434\u0430\u0440\u0442\u043d\u0443\u044e \u0444\u043e\u0440\u043c\u0443 \u043d\u0435 \u0437\u0430\u0440\u0435\u0433\u0438\u0441\u0442\u0440\u0438\u0440\u043e\u0432\u0430\u043d\u0430; \u0432\u043e\u0437\u043c\u043e\u0436\u043d\u043e, \u0435\u0451 \u043f\u0435\u0440\u0435\u0445\u0432\u0430\u0442\u0438\u043b \u0441\u043a\u0440\u0438\u043f\u0442 \u0444\u043e\u0440\u0443\u043c\u0430.'));
      }
      return {confirmed:true};
      } finally {e.dispose();}
    }
    async function posts(topicId, firstPageOnly=false) {
      num(topicId,'ID \u0442\u0435\u043c\u044b',1);const result=new Map(),queue=['/viewtopic.php?id='+topicId],visited=new Set();
      while(queue.length) {
        const path=queue.shift();if(visited.has(path))continue;visited.add(path);
        if(visited.size>200)throw Error('\u0412 \u0442\u0435\u043c\u0435 \u0431\u043e\u043b\u044c\u0448\u0435 200 \u0441\u0442\u0440\u0430\u043d\u0438\u0446.');
        const doc=firstPageOnly ? await akatsukiNetwork().document(url(path)) : await page(path);
        for(const content of doc.querySelectorAll('.post-content')) {
          const post=content.closest('.post'), id=post?.id?.match(/^p(\d+)$/)?.[1];
          if(id&&!result.has(id)){const record={id,content,topicId:String(topicId)};result.set(id,record);servicePostCache.set(id,record);}
        }
        if(firstPageOnly)break;
        for(const a of doc.querySelectorAll('.pagelink a[href],.pagination a[href]')) {
          const u=new URL(a.getAttribute('href'),base);u.hash='';
          if(u.origin===origin&&u.pathname==='/viewtopic.php'&&u.searchParams.get('id')===String(topicId))queue.push(u.pathname+u.search);
        }
      }
      if(!result.size)throw Error('\u0421\u043e\u043e\u0431\u0449\u0435\u043d\u0438\u044f \u0442\u0435\u043c\u044b \u043d\u0435\u0434\u043e\u0441\u0442\u0443\u043f\u043d\u044b. \u041f\u0440\u043e\u0432\u0435\u0440\u044c\u0442\u0435 \u0430\u0434\u0440\u0435\u0441 \u0438 \u043f\u0440\u0430\u0432\u0430.');
      return [...result.values()].sort((a,b)=>Number(a.id)-Number(b.id));
    }
    const servicePostCache=new Map();
    async function serviceApi(method,key,value){
      const params={method,format:'json',charset:'utf-8',app_id:'16777215',key};
      if(method==='storage.set'){if(!window.ForumAPITicket)throw Error('\u041d\u0435\u0442 \u0442\u043e\u043a\u0435\u043d\u0430 \u0434\u043b\u044f \u0441\u043e\u0445\u0440\u0430\u043d\u0435\u043d\u0438\u044f \u0436\u0443\u0440\u043d\u0430\u043b\u0430.');params.token=window.ForumAPITicket;params.value=JSON.stringify(value);if(new TextEncoder().encode(params.value).length>60000)throw Error('\u0421\u0435\u0440\u0432\u0435\u0440\u043d\u044b\u0439 \u0436\u0443\u0440\u043d\u0430\u043b \u0441\u043b\u0438\u0448\u043a\u043e\u043c \u0431\u043e\u043b\u044c\u0448\u043e\u0439.');}
      return akatsukiNetwork().request('service-api:'+method+':'+key+(method==='storage.set'?':'+crypto.randomUUID():''),async()=>{
        const response=await fetch(url('/api.php'),{method:'POST',credentials:'same-origin',cache:'no-store',body:new URLSearchParams(params),signal:AbortSignal.timeout(30000)});
        if(!response.ok)throw Error('\u041e\u0448\u0438\u0431\u043a\u0430 \u0441\u0435\u0440\u0432\u0435\u0440\u0430 \u0436\u0443\u0440\u043d\u0430\u043b\u0430: HTTP '+response.status);
        const data=await response.json();if(data.error){if(method==='storage.get'&&String(data.error.code)==='404')return null;throw Error('\u041e\u0448\u0438\u0431\u043a\u0430 \u0436\u0443\u0440\u043d\u0430\u043b\u0430: '+(data.error.message||data.error.code));}if(!data.response)throw Error('\u041d\u0435\u0438\u0437\u0432\u0435\u0441\u0442\u043d\u044b\u0439 \u043e\u0442\u0432\u0435\u0442 \u0441\u0435\u0440\u0432\u0435\u0440\u0430 \u0436\u0443\u0440\u043d\u0430\u043b\u0430');
        const raw=data.response.storage?.data?.[key];return method==='storage.get'?(typeof raw==='string'?JSON.parse(raw):raw||null):data.response;
      },0);
    }
    const serviceGet=key=>serviceApi('storage.get',key);
    async function serviceSet(key,data){await serviceApi('storage.set',key,data);const actual=await serviceGet(key);if(stable(actual)!==stable(data))throw Error('\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u043f\u043e\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u044c \u0441\u043e\u0445\u0440\u0430\u043d\u0435\u043d\u0438\u0435 \u0436\u0443\u0440\u043d\u0430\u043b\u0430.');}
    function servicePage(doc,topic){
      const topicNode=doc.querySelector('[id^="topic_t"]');if(topicNode&&topicNode.id!=='topic_t'+topic)throw Error('\u0421\u043e\u043e\u0431\u0449\u0435\u043d\u0438\u0435 \u043d\u0430\u0445\u043e\u0434\u0438\u0442\u0441\u044f \u0432 \u0434\u0440\u0443\u0433\u043e\u0439 \u0442\u0435\u043c\u0435.');
      const resolved=new URL(doc.akcmUrl||('/viewtopic.php?id='+topic),base);if(resolved.searchParams.has('id')&&resolved.searchParams.get('id')!==String(topic))throw Error('\u0421\u043e\u043e\u0431\u0449\u0435\u043d\u0438\u0435 \u043d\u0430\u0445\u043e\u0434\u0438\u0442\u0441\u044f \u0432 \u0434\u0440\u0443\u0433\u043e\u0439 \u0442\u0435\u043c\u0435.');
      let number=Number(resolved.searchParams.get('p'));
      if(!number)for(const strong of doc.querySelectorAll('.pagelink strong,.pagination .current,.pagelink .current'))if(/^\d+$/.test(strong.textContent.trim()))number=Number(strong.textContent.trim());
      return number||1;
    }
    function cacheServicePosts(doc,topic){const found=[];for(const content of doc.querySelectorAll('.post-content')){const id=content.closest('.post')?.id?.match(/^p(\d+)$/)?.[1];if(id){const record={id,content,topicId:String(topic)};servicePostCache.set(id,record);found.push(record);}}return found;}
    async function postById(id,fresh=false){
      if(!fresh&&servicePostCache.get(String(id))?.topicId==='550')return servicePostCache.get(String(id));
      const doc=await page('/viewtopic.php?pid='+num(id,'ID \u0441\u043b\u0443\u0436\u0435\u0431\u043d\u043e\u0433\u043e \u043f\u043e\u0441\u0442\u0430',1));servicePage(doc,550);const found=cacheServicePosts(doc,550).find(record=>record.id===String(id));if(!found){const error=Error('\u0421\u043b\u0443\u0436\u0435\u0431\u043d\u044b\u0439 \u043f\u043e\u0441\u0442 p'+id+' \u043d\u0435 \u043d\u0430\u0439\u0434\u0435\u043d.');const info=doc.querySelector('#pun-message #pun-main .info')?.textContent.trim()||'';if(doc.querySelector('#topic_t550 .post-content')||/\u0421\u0441\u044b\u043b\u043a\u0430, \u043f\u043e \u043a\u043e\u0442\u043e\u0440\u043e\u0439 \u0412\u044b \u043f\u0440\u0438\u0448\u043b\u0438, \u043d\u0435\u0432\u0435\u0440\u043d\u0430\u044f \u0438\u043b\u0438 \u0443\u0441\u0442\u0430\u0440\u0435\u0432\u0448\u0430\u044f\.?$/i.test(info))error.status=404;throw error;}return found;
    }
    async function postsFrom(topic,after='0'){
      servicePostCache.clear();if(!Number(after))return posts(topic);
      let doc;try{doc=await page('/viewtopic.php?pid='+num(after,'\u041f\u043e\u0441\u043b\u0435\u0434\u043d\u0438\u0439 \u043e\u0431\u0440\u0430\u0431\u043e\u0442\u0430\u043d\u043d\u044b\u0439 \u043f\u043e\u0441\u0442',1));servicePage(doc,topic);}catch(error){if(error.status===404)return posts(topic);throw error;}
      if(!doc.getElementById('p'+after))return posts(topic);
      const first=servicePage(doc,topic),queue=[{number:first,doc}],visited=new Set(),found=new Map();
      while(queue.length){const item=queue.shift();if(visited.has(item.number))continue;visited.add(item.number);if(visited.size>200)throw Error('\u0421\u043b\u0438\u0448\u043a\u043e\u043c \u043c\u043d\u043e\u0433\u043e \u043d\u043e\u0432\u044b\u0445 \u0441\u0442\u0440\u0430\u043d\u0438\u0446 \u0441\u043b\u0443\u0436\u0435\u0431\u043d\u043e\u0439 \u0442\u0435\u043c\u044b.');
        const current=item.doc||await page('/viewtopic.php?id='+topic+'&p='+item.number);servicePage(current,topic);
        const rows=cacheServicePosts(current,topic);if(!rows.length)throw Error('\u0421\u0442\u0440\u0430\u043d\u0438\u0446\u0430 \u0441\u043b\u0443\u0436\u0435\u0431\u043d\u043e\u0439 \u0442\u0435\u043c\u044b \u043d\u0435\u0434\u043e\u0441\u0442\u0443\u043f\u043d\u0430.');rows.filter(record=>Number(record.id)>=Number(after)).forEach(record=>found.set(record.id,record));
        for(const a of current.querySelectorAll('.pagelink a[href],.pagination a[href]')){const u=new URL(a.getAttribute('href'),base),number=Number(u.searchParams.get('p')||1);if(u.origin===origin&&u.pathname==='/viewtopic.php'&&u.searchParams.get('id')===String(topic)&&number>first&&!visited.has(number)&&!queue.some(item=>item.number===number))queue.push({number});}
        queue.sort((a,b)=>a.number-b.number);
      }
      return [...found.values()].sort((a,b)=>Number(a.id)-Number(b.id));
    }
    const adapter={edit,write,posts,postById,postsFrom,serviceGet,serviceSet,profile:id=>page('/profile.php?id='+playerId(id))};
    adapter.serviceRegistryPosts=async()=>{const records=await posts(adapter.storageTopicId||492);return records.slice(1);};return adapter;
  }
  function archivePointer(raw) {
    const match=String(raw||'').match(/AKCM_DB_V1\s+([a-f0-9]{64})\s+(\d+)\s+([01])\b/);
    return match ? {version:match[1],topicId:match[2]==='0'?'':match[2],pending:match[3]==='1'} : null;
  }
  const ARCHIVE_API='https://akatski-forum-app.vercel.app/api/v1/characters';
  async function sharedArchiveKey() {
    if(Number(window.GroupID)!==1)throw Error('\u0410\u0440\u0445\u0438\u0432 \u0434\u043e\u0441\u0442\u0443\u043f\u0435\u043d \u0430\u0434\u043c\u0438\u043d\u0438\u0441\u0442\u0440\u0430\u0442\u043e\u0440\u0443 \u0444\u043e\u0440\u0443\u043c\u0430.');
    const configured=window.LOTTERY_RESULTS_CONFIG?.adminToken||window.BINGO_BOOK_CONFIG?.adminToken||window.MISSION_BOARD_CONFIG?.adminToken;
    if(typeof configured==='string'&&configured.trim().length>=32)return configured.trim();
    if(window.LotteryAdminKeys){
      const key=await window.LotteryAdminKeys.load();
      if(typeof key==='string'&&key.trim().length>=32)return key.trim();
    }
    const user=Number(window.UserID||window.uid||0);
    if(user<=1||!window.ForumAPITicket)throw Error('\u0412\u043e\u0439\u0434\u0438\u0442\u0435 \u043d\u0430 \u0444\u043e\u0440\u0443\u043c \u0441 \u043f\u0440\u0430\u0432\u0430\u043c\u0438 \u0430\u0434\u043c\u0438\u043d\u0438\u0441\u0442\u0440\u0430\u0442\u043e\u0440\u0430.');
    const body=new URLSearchParams({method:'storage.get',user_id:String(user),key:'akatsuki_lottery_admin_key_v1',token:window.ForumAPITicket,format:'json',charset:'utf-8'});
    const response=await fetch('/api.php',{method:'POST',body,credentials:'same-origin',signal:AbortSignal.timeout(12000)});
    if(!response.ok)throw Error('\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u043f\u0440\u043e\u0447\u0438\u0442\u0430\u0442\u044c \u043e\u0431\u0449\u0438\u0439 \u043a\u043b\u044e\u0447 \u0430\u0434\u043c\u0438\u043d\u0438\u0441\u0442\u0440\u0430\u0442\u043e\u0440\u0430.');
    const data=await response.json(),key=data.response?.storage?.data?.akatsuki_lottery_admin_key_v1;
    if(typeof key!=='string'||key.trim().length<32)throw Error('\u041e\u0431\u0449\u0438\u0439 \u043a\u043b\u044e\u0447 \u041a\u043d\u0438\u0433\u0438 \u0431\u0438\u043d\u0433\u043e \u0438 \u0414\u043e\u0441\u043a\u0438 \u043c\u0438\u0441\u0441\u0438\u0439 \u043d\u0435\u0434\u043e\u0441\u0442\u0443\u043f\u0435\u043d \u0434\u043b\u044f \u044d\u0442\u043e\u0433\u043e \u043f\u0440\u043e\u0444\u0438\u043b\u044f.');
    return key.trim();
  }
  function archiveAdapter(adapter,endpoint,token) {
    const url=new URL(endpoint,location.href), registry=new Map();
    if(url.protocol!=='https:'&&url.origin!==location.origin)throw Error('\u0414\u043b\u044f \u0430\u0440\u0445\u0438\u0432\u0430 \u043d\u0443\u0436\u0435\u043d \u0437\u0430\u0449\u0438\u0449\u0451\u043d\u043d\u044b\u0439 \u0430\u0434\u0440\u0435\u0441.');
    async function request(action,id,body={}) {
      const key=(await token()).trim();
      if(!key)throw Error('\u0412\u0432\u0435\u0434\u0438\u0442\u0435 \u043a\u043b\u044e\u0447 \u0430\u0440\u0445\u0438\u0432\u0430 \u0448\u0438\u043d\u043e\u0431\u0438.');
      const response=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},body:JSON.stringify({...body,id:String(id),action}),redirect:'error',signal:AbortSignal.timeout(30000)});
      const result=await response.json().catch(()=>({}));
      if(!response.ok)throw Error(result.error||'\u0410\u0440\u0445\u0438\u0432 \u043d\u0435\u0434\u043e\u0441\u0442\u0443\u043f\u0435\u043d (HTTP '+response.status+').');
      return result;
    }
    async function posts(topic,...options) {
      const records=await adapter.posts(topic,...options);
      if(String(topic)!==String(adapter.storageTopicId))return records;
      const entries=records.slice(1), ids=entries.map(record=>String(record.id)), summaries=new Map();
      const key=ids.length?await Promise.resolve().then(token).catch(()=>''):'';
      if(key.trim())for(let start=0;start<ids.length;start+=500){
        const batch=ids.slice(start,start+500);
        const result=await request('primary-index',batch[0],{ids:batch});
        for(const summary of result.records)summaries.set(String(summary.id),summary);
      }
      for(const record of entries){
        record.archiveSummary=summaries.get(String(record.id));
        registry.set(String(record.id),record);
      }
      return records;
    }
    function usePrimary(id,result) {
      const record=registry.get(String(id));
      if(record)record.archiveSummary={id:String(id),name:result.state.name,topicId:result.state.topicId,pending:!!result.state.pending};
      return {raw:serialize(result.state,true),primary:result.version};
    }
    async function edit(id) {
      if(registry.has(String(id))){
        const primary=await request('primary-read',id);
        if(primary.state)return usePrimary(id,primary);
      }
      const post=await adapter.edit(id),pointer=archivePointer(post.raw);
      if(!pointer)return post;
      const result=await request('read',id,pointer);
      if(!result.confirmed)await request('confirm',id,pointer);
      return {...post,raw:serialize(result.state,true),pointer,forumRaw:post.raw};
    }
    async function write(id,before,after,onStep,strict=false) {
      if(!registry.has(String(id)))return adapter.write(id,before,after,onStep,strict);
      const actual=await edit(id);
      if(!equivalentPost(actual.raw,before))throw Error('\u0417\u0430\u043f\u0438\u0441\u044c \u0440\u0435\u0435\u0441\u0442\u0440\u0430 \u0438\u0437\u043c\u0435\u043d\u0438\u043b\u0430\u0441\u044c. \u0417\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u0435 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0430 \u0437\u0430\u043d\u043e\u0432\u043e.');
      if(actual.pointer)throw Error('\u0421\u043d\u0430\u0447\u0430\u043b\u0430 \u043d\u0430\u0436\u043c\u0438\u0442\u0435 \u00ab\u041c\u0438\u0433\u0440\u0438\u0440\u043e\u0432\u0430\u0442\u044c \u0432 \u0411\u0414\u00bb \u0434\u043b\u044f \u044d\u0442\u043e\u0439 \u0437\u0430\u043f\u0438\u0441\u0438.');
      if(!actual.primary)return adapter.write(id,before,after,onStep,true);
      const state=parse(after,true);
      if(!state)throw Error('\u0414\u043b\u044f \u0437\u0430\u043f\u0438\u0441\u0438 \u0432 \u0431\u0430\u0437\u0443 \u043d\u0443\u0436\u043d\u0430 \u0432\u0435\u0440\u0441\u0438\u044f \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0430.');
      return usePrimary(id,await request('primary-write',id,{base:actual.primary,state}));
    }
    async function migrateRecord(id) {
      if(!registry.has(String(id)))throw Error('\u0417\u0430\u043f\u0438\u0441\u044c \u043e\u0442\u0441\u0443\u0442\u0441\u0442\u0432\u0443\u0435\u0442 \u0432 \u0441\u043b\u0443\u0436\u0435\u0431\u043d\u043e\u0439 \u0442\u0435\u043c\u0435.');
      const post=await edit(id);
      if(post.primary)return {...post,migrated:false};
      const state=parse(post.raw,true);
      if(!state)throw Error('\u0421\u043d\u0430\u0447\u0430\u043b\u0430 \u043f\u0435\u0440\u0435\u043d\u0435\u0441\u0438\u0442\u0435 \u0441\u0442\u0430\u0440\u0443\u044e \u0437\u0430\u043f\u0438\u0441\u044c \u0432 \u0441\u0442\u0440\u0443\u043a\u0442\u0443\u0440\u0438\u0440\u043e\u0432\u0430\u043d\u043d\u044b\u0439 \u0444\u043e\u0440\u043c\u0430\u0442 \u041c\u0435\u043d\u0435\u0434\u0436\u0435\u0440\u0430 \u0438 \u0441\u0432\u0435\u0440\u044c\u0442\u0435 \u043d\u0430\u0447\u0430\u043b\u044c\u043d\u044b\u0435 \u043e\u0441\u0442\u0430\u0442\u043a\u0438.');
      if(state.pending)throw Error('\u0421\u043d\u0430\u0447\u0430\u043b\u0430 \u0437\u0430\u0432\u0435\u0440\u0448\u0438\u0442\u0435 \u043d\u0435\u0437\u0430\u0432\u0435\u0440\u0448\u0451\u043d\u043d\u0443\u044e \u043e\u043f\u0435\u0440\u0430\u0446\u0438\u044e.');
      const sources=[{part:0,id:String(id),raw:post.forumRaw??post.raw}];
      if(state.topicId){
        const personal=(await adapter.posts(state.topicId,true)).slice(0,3);
        if(personal.length!==3||new Set([String(id),...personal.map(record=>String(record.id))]).size!==4)throw Error('\u041d\u0443\u0436\u043d\u044b \u0442\u0440\u0438 \u043e\u0442\u0434\u0435\u043b\u044c\u043d\u044b\u0445 \u043f\u043e\u0441\u0442\u0430 \u043b\u0438\u0447\u043d\u043e\u0433\u043e \u0434\u0435\u043b\u0430.');
        for(const [index,record] of personal.entries()){
          const part=index+1,key='post'+part,date=new Date().toISOString();
          if(state[key]&&String(state[key])!==String(record.id))throw Error('ID \u043f\u043e\u0441\u0442\u0430 '+part+' \u043d\u0435 \u0441\u043e\u043e\u0442\u0432\u0435\u0442\u0441\u0442\u0432\u0443\u0435\u0442 \u0441\u0432\u044f\u0437\u0430\u043d\u043d\u043e\u043c\u0443 \u043b\u0438\u0447\u043d\u043e\u043c\u0443 \u0434\u0435\u043b\u0443.');
          state[key]=String(record.id);
          sources.push({part,id:state[key],raw:(await adapter.edit(record.id)).raw,date});
        }
        state.age=readAge(sources[1].raw)??state.age;
        state.level=readLevel(sources[2].raw);
      }
      const verified=await adapter.edit(id);
      if(sources[0].raw!==verified.raw)throw Error('\u0418\u0441\u0445\u043e\u0434\u043d\u044b\u0439 \u043f\u043e\u0441\u0442 \u0438\u0437\u043c\u0435\u043d\u0438\u043b\u0441\u044f \u0432\u043e \u0432\u0440\u0435\u043c\u044f \u0447\u0442\u0435\u043d\u0438\u044f. \u041f\u043e\u0432\u0442\u043e\u0440\u0438\u0442\u0435 \u043c\u0438\u0433\u0440\u0430\u0446\u0438\u044e.');
      const result=await request('primary-migrate',id,{state,sources,fromVersion:post.pointer?.version??null});
      return {...usePrimary(id,result),migrated:result.migrated};
    }
    return {...adapter,posts,edit,write,migrateRecord,archive:request,
      serviceRegistryPosts:async()=>(await posts(adapter.storageTopicId)).slice(1),
      archiveCapture:(id,state,postId,raw,source,date)=>request('capture',id,{topicId:state.topicId,postId,raw,source,date}),
      archiveEnabled:true};
  }
  async function archiveCaptureCurrent(adapter,id,state,source='manual') {
    if(!state.topicId)throw Error('\u0421\u043d\u0430\u0447\u0430\u043b\u0430 \u043f\u0440\u0438\u0432\u044f\u0436\u0438\u0442\u0435 \u043b\u0438\u0447\u043d\u043e\u0435 \u0434\u0435\u043b\u043e.');
    const post=(await adapter.posts(state.topicId,true))[1];
    if(!post||String(post.id)===String(id)||(state.post2&&String(state.post2)!==String(post.id)))throw Error('\u0412\u0442\u043e\u0440\u043e\u0439 \u043f\u043e\u0441\u0442 \u043d\u0435 \u0441\u043e\u043e\u0442\u0432\u0435\u0442\u0441\u0442\u0432\u0443\u0435\u0442 \u043b\u0438\u0447\u043d\u043e\u043c\u0443 \u0434\u0435\u043b\u0443.');
    const date=new Date().toISOString(), current=await adapter.edit(post.id);
    return adapter.archiveCapture(id,state,post.id,current.raw,source,date);
  }
  async function technicalHash(raw) {
    const value=new TextEncoder().encode(decodeNumericEntities(raw).replace(/\r\n/g,'\n').trim());
    return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',value)),byte=>byte.toString(16).padStart(2,'0')).join('');
  }
  function archiveTimeline(data) {
    const technical=data.technical.filter(entry=>!entry.initial&&entry.changes.length).map(entry=>({...entry,kind:'technical'}));
    const movements=new Map();
    for(const item of data.inventory.filter(item=>!item.initial)){
      const key=item.date+':'+item.revision;
      if(!movements.has(key))movements.set(key,{date:item.date,initial:item.initial,kind:'inventory',items:[]});
      movements.get(key).items.push(item);
    }
    const chapters=[...technical,...movements.values()].sort((a,b)=>new Date(b.date)-new Date(a.date));
    const date=value=>new Intl.DateTimeFormat('ru',{dateStyle:'long',timeStyle:'short'}).format(new Date(value));
    const titles={manual:'\u0421\u043d\u0438\u043c\u043e\u043a \u043b\u0438\u0447\u043d\u043e\u0433\u043e \u0434\u0435\u043b\u0430',archive:'\u0417\u0430\u043f\u0438\u0441\u044c \u0438\u0437 \u0430\u0440\u0445\u0438\u0432\u0430',daily:'\u0414\u043e\u0437\u043e\u0440 Game Master',forum:'\u041e\u0431\u043d\u043e\u0432\u043b\u0435\u043d\u0438\u0435 \u043b\u0438\u0447\u043d\u043e\u0433\u043e \u0434\u0435\u043b\u0430'};
    const badges={level:'\u0423\u0440\u043e\u0432\u0435\u043d\u044c',skill:'\u041d\u0430\u0432\u044b\u043a',stat:'\u041f\u0430\u0440\u0430\u043c\u0435\u0442\u0440',slot:'\u042f\u0447\u0435\u0439\u043a\u0438',free:'\u0421\u0432\u043e\u0431\u043e\u0434\u043d\u044b\u0435 \u044f\u0447\u0435\u0439\u043a\u0438',technique:'\u0422\u0435\u0445\u043d\u0438\u043a\u0430',ability:'\u0421\u043f\u043e\u0441\u043e\u0431\u043d\u043e\u0441\u0442\u044c',equipment:'\u042d\u043a\u0438\u043f\u0438\u0440\u043e\u0432\u043a\u0430',other:'\u041f\u0440\u043e\u0447\u0435\u0435'};
    const techChange=change=>{
      const value=change.before===null?'\uff0b '+change.after:change.after===null?'\u2212 '+change.before:change.before+' \u2192 '+change.after;
      const title=change.section==='technique'?(change.before===null?'\u041e\u0441\u0432\u043e\u0435\u043d\u0430 \u0442\u0435\u0445\u043d\u0438\u043a\u0430':change.after===null?'\u0422\u0435\u0445\u043d\u0438\u043a\u0430 \u0443\u0431\u0440\u0430\u043d\u0430':'\u0418\u0437\u043c\u0435\u043d\u0435\u043d\u0430 \u0442\u0435\u0445\u043d\u0438\u043a\u0430'):badges[change.section];
      return '<li><small>'+esc(title)+'</small><strong>'+esc(change.label)+'</strong><span>'+esc(value)+'</span></li>';
    };
    const itemChange=move=>{
      const item=move.item||move.old_item, delta=Number(move.delta);
      return '<li><small>'+esc(delta>0?'\u041f\u043e\u043b\u0443\u0447\u0435\u043d\u043e':delta<0?'\u0421\u043f\u0438\u0441\u0430\u043d\u043e':'\u0418\u0437\u043c\u0435\u043d\u0435\u043d\u0430 \u0437\u0430\u043f\u0438\u0441\u044c')+'</small><strong>'+esc(plain(item.name))+'</strong><span>'+esc((delta?(delta>0?'+':'\u2212')+fmt(Math.abs(delta))+' '+(item.unit||'\u0448\u0442.')+' \u00b7 ':'')+'\u041e\u0441\u0442\u0430\u0442\u043e\u043a '+fmt(Number(move.after)))+'</span></li>';
    };
    const balanceLedgers=['money','xp'].map(currency=>{
      const title=currency==='money'?'\u0418\u0441\u0442\u043e\u0440\u0438\u044f \u043a\u043e\u0448\u0435\u043b\u044c\u043a\u0430':'\u0418\u0441\u0442\u043e\u0440\u0438\u044f \u043e\u043f\u044b\u0442\u0430',unit=currency==='money'?' \u0440\u0451':' \u043e\u043f\u044b\u0442\u0430';
      const entries=(data.balances||[]).filter(entry=>entry.currency===currency).reverse();
      if(!entries.length)return '';
      return '<details class="akcm-balance-history"><summary>'+title+' \u00b7 '+entries.length+'</summary><ul>'+entries.map(entry=>{
        const amount=Number(entry.amount),reason=entry.reason||'\u041e\u043f\u0435\u0440\u0430\u0446\u0438\u044f';
        return '<li><small>'+esc((entry.date||'').slice(0,10))+'</small><strong>'+esc(reason)+'</strong><span>'+esc((amount>0?'+':'\u2212')+fmt(Math.abs(amount))+unit+' \u00b7 \u041e\u0441\u0442\u0430\u0442\u043e\u043a '+fmt(Number(entry.balance)))+'</span></li>';
      }).join('')+'</ul></details>';
    }).join('');
    return (balanceLedgers+chapters.map(entry=>{
      const heading=entry.kind==='inventory'?(entry.initial?'\u041d\u0430\u0447\u0430\u043b\u044c\u043d\u044b\u0439 \u0438\u043d\u0432\u0435\u043d\u0442\u0430\u0440\u044c':'\u0414\u0432\u0438\u0436\u0435\u043d\u0438\u0435 \u0438\u043d\u0432\u0435\u043d\u0442\u0430\u0440\u044f'):entry.initial?'\u041f\u0435\u0440\u0432\u0430\u044f \u0437\u0430\u043f\u0438\u0441\u044c \u043b\u0438\u0447\u043d\u043e\u0433\u043e \u0434\u0435\u043b\u0430':titles[entry.source];
      const priority=entry.kind==='technical'?[
        ...entry.changes.filter(change=>change.section==='level'),
        ...entry.changes.filter(change=>change.section==='skill')
      ]:[];
      const other=entry.kind==='inventory'?entry.items.map(itemChange):
        entry.changes.filter(change=>change.section!=='level'&&change.section!=='skill').map(techChange);
      const collapse=priority.length+other.length>3&&other.length>0;
      const list=rows=>rows.length?'<ul>'+rows.join('')+'</ul>':'';
      const rows=list([...priority.map(techChange),...(collapse?[]:other)]);
      const details=collapse?'<details><summary>\u041f\u043e\u0434\u0440\u043e\u0431\u043d\u043e\u0441\u0442\u0438 \u00b7 '+other.length+'</summary>'+list(other)+'</details>':'';
      return '<article><header><time datetime="'+esc(entry.date)+'">'+esc(date(entry.date))+'</time><h4>'+esc(heading)+'</h4></header>'+rows+details+'</article>';
    }).join(''))||'<p>\u0418\u0437\u043c\u0435\u043d\u0435\u043d\u0438\u0439 \u043f\u043e\u0441\u043b\u0435 \u0438\u0441\u0445\u043e\u0434\u043d\u043e\u0439 \u0437\u0430\u043f\u0438\u0441\u0438 \u043f\u043e\u043a\u0430 \u043d\u0435\u0442.</p>';
  }
  function readElements(raw) {
    const text=decodeNumericEntities(String(raw||''))
      .replace(/\[quote(?:=[^\]]*)?\][\s\S]*?\[\/quote\]/gi,'')
      .replace(/\[url(?:=[^\]]*)?\]([\s\S]*?)\[\/url\]/gi,(_,label)=>/\u0422\u0435\u0445\u043d\u0438\u043a[\u0430\u0438]\s+[\u042d\u044d]\u043b\u0435\u043c\u0435\u043d\u0442\u0430/i.test(label)?'\n'+label+'\n':label)
      .replace(/\[spoiler(?:=(["']?)([^\]\n]*?)\1)?\]/gi,(_,q,title)=>'\n'+(title||'')+'\n')
      .replace(/\[\/(?:td|tr|akcmsection|akcmrankname)\]|<\/(?:h[1-6]|td|div|p)>/gi,'\n')
      .replace(/\[[^\]]*\]|<[^>]*>/g,'');
    const aliases={\u043e\u0433\u043d\u044f:'\u041e\u0433\u043e\u043d\u044c',\u0432\u043e\u0434\u044b:'\u0412\u043e\u0434\u0430',\u0437\u0435\u043c\u043b\u0438:'\u0417\u0435\u043c\u043b\u044f',\u0432\u0435\u0442\u0440\u0430:'\u0412\u0435\u0442\u0435\u0440',\u043c\u043e\u043b\u043d\u0438\u0438:'\u041c\u043e\u043b\u043d\u0438\u044f',\u043b\u044c\u0434\u0430:'\u041b\u0451\u0434',\u0434\u0435\u0440\u0435\u0432\u0430:'\u0414\u0435\u0440\u0435\u0432\u043e',\u043b\u0430\u0432\u044b:'\u041b\u0430\u0432\u0430',\u043f\u044b\u043b\u0438:'\u041f\u044b\u043b\u044c',\u043a\u0438\u043f\u0435\u043d\u0438\u044f:'\u041a\u0438\u043f\u0435\u043d\u0438\u0435',\u043c\u0430\u0433\u043d\u0435\u0442\u0438\u0437\u043c\u0430:'\u041c\u0430\u0433\u043d\u0435\u0442\u0438\u0437\u043c',\u0448\u0442\u043e\u0440\u043c\u0430:'\u0428\u0442\u043e\u0440\u043c',\u0432\u0437\u0440\u044b\u0432\u0430:'\u0412\u0437\u0440\u044b\u0432',\u043a\u0440\u0438\u0441\u0442\u0430\u043b\u043b\u0430:'\u041a\u0440\u0438\u0441\u0442\u0430\u043b\u043b'};
    const found=[],seen=new Set();
    for(const line of text.split(/\r?\n/)){
      const match=/^\s*(?:[-\u2022*]\s*)?\u0422\u0435\u0445\u043d\u0438\u043a[\u0430\u0438]\s+[\u042d\u044d]\u043b\u0435\u043c\u0435\u043d\u0442\u0430\s*:?\s+(.+?)\s*[:\uff1a]?\s*$/i.exec(line);
      if(!match)continue;
      let value=match[1].replace(/\s*[:\uff1a]\s*$/,'').replace(/\s+/g,' ').trim();
      if(!value||value.length>100)throw Error('\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u043f\u0440\u043e\u0447\u0438\u0442\u0430\u0442\u044c \u043d\u0430\u0437\u0432\u0430\u043d\u0438\u0435 \u0441\u0442\u0438\u0445\u0438\u0438 \u0432\u043e \u0432\u0442\u043e\u0440\u043e\u043c \u043f\u043e\u0441\u0442\u0435.');
      value=aliases[value.toLocaleLowerCase('ru')]||value;
      const key=value.toLocaleLowerCase('ru').replace(/\u0451/g,'\u0435');if(!seen.has(key)){seen.add(key);found.push(value);}
    }
    return found;
  }
  async function sourceElements(adapter,state) {
    if(!state.topicId)throw Error('\u0423\u043a\u0430\u0436\u0438\u0442\u0435 \u0442\u0435\u043c\u0443 \u043b\u0438\u0447\u043d\u043e\u0433\u043e \u0434\u0435\u043b\u0430 \u0434\u043b\u044f \u043e\u0431\u043d\u043e\u0432\u043b\u0435\u043d\u0438\u044f \u0441\u0442\u0438\u0445\u0438\u0439.');
    const posts=await adapter.posts(state.topicId,true);
    if(posts.length<3)throw Error('\u0412 \u043b\u0438\u0447\u043d\u043e\u043c \u0434\u0435\u043b\u0435 \u043c\u0435\u043d\u0435\u0435 \u0442\u0440\u0451\u0445 \u043f\u043e\u0441\u0442\u043e\u0432.');
    if(state.post2&&String(state.post2)!==String(posts[1].id))throw Error('\u0412\u0442\u043e\u0440\u043e\u0439 \u043f\u043e\u0441\u0442 \u043d\u0435 \u0441\u043e\u043e\u0442\u0432\u0435\u0442\u0441\u0442\u0432\u0443\u0435\u0442 \u043b\u0438\u0447\u043d\u043e\u043c\u0443 \u0434\u0435\u043b\u0443.');
    if(state.post3&&String(state.post3)!==String(posts[2].id))throw Error('\u0422\u0440\u0435\u0442\u0438\u0439 \u043f\u043e\u0441\u0442 \u043d\u0435 \u0441\u043e\u043e\u0442\u0432\u0435\u0442\u0441\u0442\u0432\u0443\u0435\u0442 \u043b\u0438\u0447\u043d\u043e\u043c\u0443 \u0434\u0435\u043b\u0443.');
    const second=await adapter.edit(posts[1].id);readLevel(second.raw);
    return readElements(second.raw);
  }
  async function updateElements(adapter,id,actor,onStep) {
    const current=await adapter.edit(id),old=parse(current.raw);
    if(!old)throw Error('\u0421\u043d\u0430\u0447\u0430\u043b\u0430 \u043f\u0435\u0440\u0435\u043d\u0435\u0441\u0438\u0442\u0435 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0430 \u0432 \u0430\u043a\u0442\u0443\u0430\u043b\u044c\u043d\u044b\u0439 \u0444\u043e\u0440\u043c\u0430\u0442 \u043c\u0435\u043d\u0435\u0434\u0436\u0435\u0440\u0430.');
    if(old.pending){
      if(!old.pending.id.startsWith('elements:'))throw Error('\u0421\u043d\u0430\u0447\u0430\u043b\u0430 \u0437\u0430\u0432\u0435\u0440\u0448\u0438\u0442\u0435 \u043f\u0440\u0435\u0434\u044b\u0434\u0443\u0449\u0443\u044e \u0441\u0438\u043d\u0445\u0440\u043e\u043d\u0438\u0437\u0430\u0446\u0438\u044e \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0430.');
      const result=await synchronize(adapter,id,current.raw,old,onStep);return {id:String(id),name:old.name,elements:old.elements,state:result.state,raw:result.raw,resumed:true};
    }
    const elements=await sourceElements(adapter,old),draft={...clone(old),elements};
    const next=transition(old,draft,{id:'elements:'+crypto.randomUUID(),actor,money:0,xp:0,reason:'\u041e\u0431\u043d\u043e\u0432\u043b\u0435\u043d\u0438\u0435 \u0441\u0442\u0438\u0445\u0438\u0439 \u0438\u0437 \u0432\u0442\u043e\u0440\u043e\u0433\u043e \u043f\u043e\u0441\u0442\u0430 \u041b\u0414',slots:RANKS.map(()=>0),levelSlots:false});
    let firstWrite=true;
    const guarded={...adapter,write:async function(postId,before,after,...args){if(String(postId)===String(id)&&firstWrite){const latest=await adapter.edit(id);if(!equivalentPost(current.raw,latest.raw))throw Error('\u0414\u0430\u043d\u043d\u044b\u0435 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0430 \u0438\u0437\u043c\u0435\u043d\u0438\u043b\u0438\u0441\u044c. \u041f\u043e\u0432\u0442\u043e\u0440\u0438\u0442\u0435 \u043e\u0431\u043d\u043e\u0432\u043b\u0435\u043d\u0438\u0435.');firstWrite=false;}return adapter.write(postId,before,after,...args);}};
    const result=await commit(guarded,id,current.raw,old,next,onStep);
    return {id:String(id),name:old.name,elements,state:result.state,raw:result.raw};
  }
  function playerId(value) {
    const id=String(value??'').trim();
    if(!id)return '';
    if(!/^[1-9]\d*$/.test(id)||!Number.isSafeInteger(Number(id)))throw Error('\u0422\u0435\u043a\u0443\u0449\u0438\u0439 \u0438\u0433\u0440\u043e\u043a: \u0443\u043a\u0430\u0436\u0438\u0442\u0435 \u043f\u043e\u043b\u043e\u0436\u0438\u0442\u0435\u043b\u044c\u043d\u044b\u0439 ID \u043f\u0440\u043e\u0444\u0438\u043b\u044f.');
    return id;
  }
  function serviceRequests(record,base='https://akatsukigood.forum.cool') {
    const content=record.content.cloneNode(true);
    content.querySelectorAll('.post-sig,.signature,.post-signature,blockquote,.quote-box,script,style,pre,code').forEach(n=>n.remove());
    content.querySelectorAll('br').forEach(n=>n.replaceWith('\n'));
    content.querySelectorAll('p,div').forEach(n=>n.appendChild(content.ownerDocument.createTextNode('\n')));
    const text=content.textContent.replace(/\u00a0/g,' ').trim();
    const blocks=text.split(/(?=^[ \t]*\u0412\u044b\u0447\u0435\u0441\u0442\u044c[ \t]*:)/im).filter(block=>/^[ \t]*\u0412\u044b\u0447\u0435\u0441\u0442\u044c[ \t]*:/i.test(block));
    if(!blocks.length)return [];
    const pid=String(record.id).replace(/^p/,'');if(!/^[1-9]\d*$/.test(pid))throw Error('\u041d\u0435 \u043d\u0430\u0439\u0434\u0435\u043d ID \u0441\u043e\u043e\u0431\u0449\u0435\u043d\u0438\u044f.');
    const post=record.content.closest('.post');
    let uid=post?.getAttribute('data-user-id')||'';
    if(!uid)for(const a of post?.querySelectorAll('.pa-author a[href],.post-author a[href],.pl-profile a[href],.post-links a[href]')||[]){const u=new URL(a.getAttribute('href'),base);if(u.origin===new URL(base).origin&&u.pathname==='/profile.php'&&u.searchParams.get('id')){uid=u.searchParams.get('id');break;}}
    if(!uid)throw Error('\u041d\u0435 \u043d\u0430\u0439\u0434\u0435\u043d \u043f\u0440\u043e\u0444\u0438\u043b\u044c \u0430\u0432\u0442\u043e\u0440\u0430 p'+pid+'.');
    const seen=new Set();
    return blocks.map((block,index)=>{
      const entry=block.trim().replace(/\n[ \t]*\u0414\u043e\u0431\u0430\u0432\u043b\u0435\u043d\u043e[ \t]+(?:\u0441\u043f\u0443\u0441\u0442\u044f|\u0447\u0435\u0440\u0435\u0437)[^\n]+:\s*$/i,'');
      const match=/^[ \t]*\u0412\u044b\u0447\u0435\u0441\u0442\u044c:[ \t]*([\d ]+)\s*\n\s*\u041f\u043e\u043b\u0435:[ \t]*([^\n]+)\s*\n\s*\u041a\u043e\u043c\u043c\u0435\u043d\u0442\u0430\u0440\u0438\u0439:[ \t]*([^\n]+)(?:\n\s*LOTTERY-DEBIT:([a-f\d-]{36}))?\s*$/i.exec(entry);
      if(!match)throw Error('\u041d\u0435\u0432\u0435\u0440\u043d\u044b\u0439 \u0444\u043e\u0440\u043c\u0430\u0442 \u0437\u0430\u044f\u0432\u043a\u0438 p'+pid+', \u0437\u0430\u043f\u0438\u0441\u044c '+(index+1)+'.');
      if(!/^\u043a\u043e\u0448\u0435\u043b[\u0435\u0451]\u043a$/i.test(match[2].trim()))throw Error('\u041f\u043e\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u0442\u0441\u044f \u0442\u043e\u043b\u044c\u043a\u043e \u043f\u043e\u043b\u0435 \u00ab\u041a\u043e\u0448\u0435\u043b\u0435\u043a\u00bb.');
      const amount=Number(match[1].replace(/ /g,''));
      if(!Number.isSafeInteger(amount)||amount<=0)throw Error('\u041d\u0435\u0432\u0435\u0440\u043d\u0430\u044f \u0441\u0443\u043c\u043c\u0430 \u0441\u043f\u0438\u0441\u0430\u043d\u0438\u044f.');
      const comment=match[3].trim().replace(/\s+p\d+$/i,'');
      const part=match[4]|| (index?String(index+1):'');
      if(seen.has(part))throw Error('\u041f\u043e\u0432\u0442\u043e\u0440\u044f\u0435\u0442\u0441\u044f \u0438\u0434\u0435\u043d\u0442\u0438\u0444\u0438\u043a\u0430\u0442\u043e\u0440 \u0437\u0430\u043f\u0438\u0441\u0438 \u0432 p'+pid+'.');
      seen.add(part);
      const key='p'+pid+(part?':'+part:'');
      return {pid,userId:playerId(uid),amount,comment,reason:comment+' '+key,operationId:'service:550:'+key,url:new URL('/viewtopic.php?pid='+pid+'#p'+pid,base).href,record};
    });
  }
  function serviceRequest(record,base) {return serviceRequests(record,base)[0]||null;}
  async function serviceRegistry(adapter,records) {
    const rows=[];
    for(const record of records){let current={raw:null},state=null;try{if(record.content&&!record.archiveSummary)state=parse(record.content.textContent);}catch(_){}if(!state){current=await adapter.edit(record.id);state=parse(current.raw);}if(!state)throw Error('\u0421\u043d\u0430\u0447\u0430\u043b\u0430 \u043f\u0435\u0440\u0435\u043d\u0435\u0441\u0438\u0442\u0435 \u0437\u0430\u043f\u0438\u0441\u044c p'+record.id+' \u0432 \u0430\u043a\u0442\u0443\u0430\u043b\u044c\u043d\u044b\u0439 \u0444\u043e\u0440\u043c\u0430\u0442 \u043c\u0435\u043d\u0435\u0434\u0436\u0435\u0440\u0430.');rows.push({id:String(record.id),state,raw:current.raw});}
    return rows;
  }
  async function serviceCharacter(adapter,request,registry,base='https://akatsukigood.forum.cool') {
    const explicit=registry.filter(r=>r.state.currentPlayerId===request.userId);
    if(explicit.length>1)throw Error('\u041f\u0440\u043e\u0444\u0438\u043b\u044c '+request.userId+' \u0443\u043a\u0430\u0437\u0430\u043d \u0443 \u043d\u0435\u0441\u043a\u043e\u043b\u044c\u043a\u0438\u0445 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0435\u0439.');
    if(explicit.length===1)return explicit[0];
    const authorField=request.record?.content.closest('.post')?.querySelector('.pa-fld2');
    const doc=authorField||await adapter.profile(request.userId);
    const scope=authorField||doc.querySelector('#profile')||doc.querySelector('#pun-main');
    if(!scope)throw Error('\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u043f\u0440\u043e\u0447\u0438\u0442\u0430\u0442\u044c \u0441\u0441\u044b\u043b\u043a\u0443 \u043d\u0430 \u043b\u0438\u0447\u043d\u043e\u0435 \u0434\u0435\u043b\u043e \u0432 \u043f\u0440\u043e\u0444\u0438\u043b\u0435.');
    const topicIds=new Set();
    for(const a of scope.querySelectorAll('a[href]')){const u=new URL(a.getAttribute('href'),base);if(u.origin===new URL(base).origin&&u.pathname==='/viewtopic.php'&&u.searchParams.get('id'))topicIds.add(u.searchParams.get('id'));}
    const linked=registry.filter(r=>topicIds.has(String(r.state.topicId)));
    if(linked.length!==1)throw Error('\u041f\u043e \u0441\u0441\u044b\u043b\u043a\u0435 \u043d\u0430 \u043b\u0438\u0447\u043d\u043e\u0435 \u0434\u0435\u043b\u043e \u043d\u0435 \u043d\u0430\u0439\u0434\u0435\u043d \u0435\u0434\u0438\u043d\u0441\u0442\u0432\u0435\u043d\u043d\u044b\u0439 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436. \u0423\u043a\u0430\u0436\u0438\u0442\u0435 \u00ab\u0422\u0435\u043a\u0443\u0449\u0438\u0439 \u0438\u0433\u0440\u043e\u043a\u00bb \u0432 \u0435\u0433\u043e \u0437\u0430\u043f\u0438\u0441\u0438.');
    if(linked[0].state.currentPlayerId&&linked[0].state.currentPlayerId!==request.userId)throw Error('\u0423 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0430 \u0443\u043a\u0430\u0437\u0430\u043d \u0434\u0440\u0443\u0433\u043e\u0439 \u0442\u0435\u043a\u0443\u0449\u0438\u0439 \u0438\u0433\u0440\u043e\u043a.');
    return linked[0];
  }
  function serviceExisting(registry,request) {
    const found=registry.flatMap(row=>row.state.history.filter(e=>e.id===request.operationId||e.reason===request.reason).map(event=>({row,event})));
    if(found.length>1)throw Error('\u041e\u0431\u043d\u0430\u0440\u0443\u0436\u0435\u043d\u044b \u043d\u0435\u0441\u043a\u043e\u043b\u044c\u043a\u043e \u0441\u043f\u0438\u0441\u0430\u043d\u0438\u0439 \u0434\u043b\u044f p'+request.pid+'.');
    if(found[0]&&(found[0].event.money!==-request.amount||found[0].event.reason!==request.reason))throw Error('\u0417\u0430\u044f\u0432\u043a\u0430 \u0438\u0437\u043c\u0435\u043d\u0435\u043d\u0430 \u043f\u043e\u0441\u043b\u0435 \u0441\u043f\u0438\u0441\u0430\u043d\u0438\u044f. \u0422\u0440\u0435\u0431\u0443\u0435\u0442\u0441\u044f \u0440\u0443\u0447\u043d\u0430\u044f \u043f\u0440\u043e\u0432\u0435\u0440\u043a\u0430 p'+request.pid+'.');
    return found[0]||null;
  }
  const SERVICE_CURSOR_KEY='akcmService550v1';
  async function serviceCursor(adapter){
    if(!adapter.serviceGet||!adapter.serviceSet)return null;
    const data=await adapter.serviceGet(SERVICE_CURSOR_KEY)||{v:1,lastProcessedPid:'0',scannedThrough:'0',pending:[]};
    if(data.v!==1||!/^\d+$/.test(data.lastProcessedPid)||!/^\d+$/.test(data.scannedThrough)||!Array.isArray(data.pending)||data.pending.some(id=>!/^\d+$/.test(id)))throw Error('\u041d\u0435\u0432\u0435\u0440\u043d\u044b\u0439 \u0444\u043e\u0440\u043c\u0430\u0442 \u0441\u0435\u0440\u0432\u0435\u0440\u043d\u043e\u0433\u043e \u0436\u0443\u0440\u043d\u0430\u043b\u0430 \u0441\u043b\u0443\u0436\u0435\u0431\u043d\u043e\u0439 \u0442\u0435\u043c\u044b.');
    return data;
  }
  function sameServiceReceipt(receipt,request){if(receipt.pid!==request.pid||receipt.userId!==request.userId||receipt.amount!==request.amount||receipt.reason!==request.reason)throw Error('\u0417\u0430\u044f\u0432\u043a\u0430 p'+request.pid+' \u0438\u0437\u043c\u0435\u043d\u0435\u043d\u0430 \u043f\u043e\u0441\u043b\u0435 \u0441\u043f\u0438\u0441\u0430\u043d\u0438\u044f. \u0422\u0440\u0435\u0431\u0443\u0435\u0442\u0441\u044f \u0440\u0443\u0447\u043d\u0430\u044f \u043f\u0440\u043e\u0432\u0435\u0440\u043a\u0430.');return receipt;}
  const serviceReceiptKey=request=>'akcmS550'+request.operationId.slice('service:550:'.length).replace(':','_');
  async function serviceReceipt(adapter,request){if(!adapter.serviceGet)return null;const receipt=await adapter.serviceGet(serviceReceiptKey(request));if(receipt)sameServiceReceipt(receipt,request);return receipt;}
  async function serviceDone(adapter,request,target,updateCursor=true){
    if(!adapter.serviceSet)return;
    const receipt={v:1,pid:request.pid,userId:request.userId,amount:request.amount,reason:request.reason,operationId:request.operationId,targetId:String(target.id),name:target.name,completedAt:new Date().toISOString()};
    await adapter.serviceSet(serviceReceiptKey(request),receipt);
    if(updateCursor){const cursor=await serviceCursor(adapter);if(!cursor)return;const complete=(await Promise.all(serviceRequests(request.record).map(item=>serviceReceipt(adapter,item)))).every(Boolean);if(!complete)return;cursor.pending=cursor.pending.filter(id=>id!==request.pid);if(Number(cursor.scannedThrough)>=Number(request.pid))cursor.lastProcessedPid=String(Math.max(Number(cursor.lastProcessedPid),Number(request.pid)));await adapter.serviceSet(SERVICE_CURSOR_KEY,cursor);}
  }
  async function servicePreview(adapter,records,base,full=false) {
    const cursor=await serviceCursor(adapter),posts=new Map(),result=[],pending=new Set(),done=new Set();let registry,registryRequest;
    const recent=cursor&&adapter.postsFrom?await adapter.postsFrom(550,full?'0':cursor.lastProcessedPid):await adapter.posts(550);
    recent.forEach(record=>posts.set(String(record.id),record));
    if(cursor&&adapter.postById)for(const id of cursor.pending){if(!posts.has(id))try{posts.set(id,await adapter.postById(id));}catch(error){if(error.status===404||error.status===410){done.add(id);continue;}pending.add(id);result.push({pid:id,error:error.message});}}
    for(const record of [...posts.values()].sort((a,b)=>Number(a.id)-Number(b.id))){
      let requests;
      try{requests=serviceRequests(record,base);}catch(error){pending.add(String(record.id));result.push({pid:record.id,error:error.message});continue;}
      for(const request of requests)try{
        const receipt=await serviceReceipt(adapter,request);
        if(receipt){done.add(request.pid);result.push({request,targetId:receipt.targetId,name:receipt.name,repeated:true});continue;}
        if(!registry)registry=await (registryRequest||(registryRequest=serviceRegistry(adapter,records)));
        const existing=serviceExisting(registry,request),target=existing?.row||await serviceCharacter(adapter,request,registry,base);
        const repeated=!!existing&&!target.state.pending;
        result.push({request,targetId:target.id,name:target.state.name,repeated,resume:!!existing&&!!target.state.pending});
        if(repeated){await serviceDone(adapter,request,{id:target.id,name:target.state.name},false);done.add(request.pid);}else pending.add(request.pid);
      }catch(error){pending.add(String(record.id));result.push({request,pid:record.id,error:error.message});}
      if(pending.has(String(record.id)))done.delete(String(record.id));
    }
    if(cursor){const latest=await serviceCursor(adapter);latest.pending=[...new Set([...latest.pending,...pending])].filter(id=>!done.has(id));latest.scannedThrough=String(Math.max(Number(latest.scannedThrough),...recent.map(row=>Number(row.id)),0));latest.lastProcessedPid=String(Math.max(Number(latest.lastProcessedPid),...Array.from(done,Number),0));await adapter.serviceSet(SERVICE_CURSOR_KEY,latest);result.cursor=latest.lastProcessedPid;result.pendingCount=latest.pending.length;}
    return result;
  }
  async function serviceDebit(adapter,records,request,actor,base,expectedTargetId) {
    // Reread source and persistent history before every write, including retries.
    const source=adapter.postById?await adapter.postById(request.pid,true):(await adapter.posts(550)).find(p=>String(p.id)===request.pid);
    if(!source)throw Error('\u0418\u0441\u0445\u043e\u0434\u043d\u043e\u0435 \u0441\u043e\u043e\u0431\u0449\u0435\u043d\u0438\u0435 \u0443\u0434\u0430\u043b\u0435\u043d\u043e.');
    const latest=serviceRequests(source,base).find(item=>item.operationId===request.operationId);
    if(!latest||latest.userId!==request.userId||latest.amount!==request.amount||latest.reason!==request.reason)throw Error('\u0417\u0430\u044f\u0432\u043a\u0430 \u0438\u0437\u043c\u0435\u043d\u0438\u043b\u0430\u0441\u044c. \u0412\u044b\u043f\u043e\u043b\u043d\u0438\u0442\u0435 \u0440\u0430\u0437\u0431\u043e\u0440 \u0437\u0430\u043d\u043e\u0432\u043e.');
    request=latest;
    const receipt=await serviceReceipt(adapter,request);if(receipt){await serviceDone(adapter,request,{id:receipt.targetId,name:receipt.name});return {repeated:true,name:receipt.name};}
    const freshRecords=adapter.serviceRegistryPosts?await adapter.serviceRegistryPosts():records;
    const registry=await serviceRegistry(adapter,freshRecords),existing=serviceExisting(registry,request);
    if(existing){const current=await adapter.edit(existing.row.id),state=parse(current.raw);if(!state||!serviceExisting([{id:existing.row.id,state}],request))throw Error('\u0417\u0430\u043f\u0438\u0441\u044c \u0438\u0441\u0442\u043e\u0440\u0438\u0438 \u0438\u0437\u043c\u0435\u043d\u0438\u043b\u0430\u0441\u044c. \u041f\u043e\u0432\u0442\u043e\u0440\u0438\u0442\u0435 \u0440\u0430\u0437\u0431\u043e\u0440.');if(state.pending){if(state.pending.id!==request.operationId)throw Error('\u0415\u0441\u0442\u044c \u0434\u0440\u0443\u0433\u0430\u044f \u043d\u0435\u0437\u0430\u0432\u0435\u0440\u0448\u0451\u043d\u043d\u0430\u044f \u043e\u043f\u0435\u0440\u0430\u0446\u0438\u044f.');await synchronize(adapter,existing.row.id,current.raw,state);}await serviceDone(adapter,request,{id:existing.row.id,name:state.name});return {repeated:true,name:state.name};}
    const target=await serviceCharacter(adapter,latest,registry,base),current=await adapter.edit(target.id),old=parse(current.raw);if(!old)throw Error('\u0414\u0430\u043d\u043d\u044b\u0435 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0430 \u043d\u0435\u0434\u043e\u0441\u0442\u0443\u043f\u043d\u044b.');target.raw=current.raw;if(old.currentPlayerId&&old.currentPlayerId!==request.userId)throw Error('\u041f\u0440\u0438\u0432\u044f\u0437\u043a\u0430 \u0438\u0433\u0440\u043e\u043a\u0430 \u0438\u0437\u043c\u0435\u043d\u0438\u043b\u0430\u0441\u044c. \u041f\u043e\u0432\u0442\u043e\u0440\u0438\u0442\u0435 \u0440\u0430\u0437\u0431\u043e\u0440.');
    if(expectedTargetId&&target.id!==String(expectedTargetId))throw Error('\u041f\u0440\u0438\u0432\u044f\u0437\u043a\u0430 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0430 \u0438\u0437\u043c\u0435\u043d\u0438\u043b\u0430\u0441\u044c. \u0412\u044b\u043f\u043e\u043b\u043d\u0438\u0442\u0435 \u0440\u0430\u0437\u0431\u043e\u0440 \u0437\u0430\u043d\u043e\u0432\u043e.');
    if(old.pending)throw Error('\u0421\u043d\u0430\u0447\u0430\u043b\u0430 \u0437\u0430\u0432\u0435\u0440\u0448\u0438\u0442\u0435 \u0441\u0438\u043d\u0445\u0440\u043e\u043d\u0438\u0437\u0430\u0446\u0438\u044e \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0430.');
    const next=transition(old,old,{id:request.operationId,actor,reason:request.reason,url:request.url,money:-request.amount,xp:0,slots:RANKS.map(()=>0),levelSlots:false});
    let firstWrite=true;
    const guarded={...adapter,write:async function(id,before,after,...args){if(String(id)===target.id&&firstWrite){const current=await adapter.edit(id);if(!equivalentPost(current.raw,target.raw))throw Error('\u0417\u0430\u043f\u0438\u0441\u044c \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0430 \u0438\u0437\u043c\u0435\u043d\u0438\u043b\u0430\u0441\u044c. \u041f\u043e\u0432\u0442\u043e\u0440\u0438\u0442\u0435 \u0440\u0430\u0437\u0431\u043e\u0440.');firstWrite=false;}return adapter.write(id,before,after,...args);}};
    await commit(guarded,target.id,target.raw,old,next);
    await serviceDone(adapter,request,{id:target.id,name:old.name});
    return {repeated:false,name:old.name};
  }

  function readLevel(raw) {const text=String(raw||'').replace(/\[[^\]]*\]|<[^>]*>/g,' ').replace(/&nbsp;|&#160;/gi,' '),match=/\u0423\u0440\u043e\u0432\u0435\u043d\u044c\s*:?\s*(\d+)/i.exec(text);if(!match)throw Error('\u0412\u043e \u0432\u0442\u043e\u0440\u043e\u043c \u043f\u043e\u0441\u0442\u0435 \u041b\u0414 \u043d\u0435 \u043d\u0430\u0439\u0434\u0435\u043d \u0443\u0440\u043e\u0432\u0435\u043d\u044c.');return num(match[1],'\u0443\u0440\u043e\u0432\u0435\u043d\u044c \u0438\u0437 \u0432\u0442\u043e\u0440\u043e\u0433\u043e \u043f\u043e\u0441\u0442\u0430 \u041b\u0414',1,20);}
  async function activePersonalTopics(loadDoc,base){const queue=['/viewforum.php?id=144'],seen=new Set(),topics=new Set();while(queue.length){const path=queue.shift();if(seen.has(path))continue;seen.add(path);if(seen.size>100)throw Error('\u0412 \u0440\u0430\u0437\u0434\u0435\u043b\u0435 \u0430\u043a\u0442\u0438\u0432\u043d\u044b\u0445 \u041b\u0414 \u0431\u043e\u043b\u044c\u0448\u0435 100 \u0441\u0442\u0440\u0430\u043d\u0438\u0446.');const doc=await loadDoc(path);if(!doc.querySelector('#pun-main,.main')||!doc.querySelector('.tclcon,.tcl,.forum-empty,.info'))throw Error('\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u043f\u0440\u043e\u0447\u0438\u0442\u0430\u0442\u044c \u0440\u0430\u0437\u0434\u0435\u043b \u0430\u043a\u0442\u0438\u0432\u043d\u044b\u0445 \u043b\u0438\u0447\u043d\u044b\u0445 \u0434\u0435\u043b.');for(const a of doc.querySelectorAll('#pun-main .tcl a[href],.main .tcl a[href]')){if(a.closest('.imoved,.moved,.is-moved'))continue;const u=new URL(a.getAttribute('href'),base);if(u.origin===new URL(base).origin&&u.pathname==='/viewtopic.php'&&/^\d+$/.test(u.searchParams.get('id')||''))topics.add(u.searchParams.get('id'));}for(const a of doc.querySelectorAll('.pagelink a[href],.pagination a[href]')){const u=new URL(a.getAttribute('href'),base);if(u.origin===new URL(base).origin&&u.pathname==='/viewforum.php'&&u.searchParams.get('id')==='144'&&!seen.has(u.pathname+u.search))queue.push(u.pathname+u.search);}}return topics;}
  async function sourceLevel(adapter,state){if(!state.topicId)return null;const posts=await adapter.posts(state.topicId,true);if(posts.length<3)throw Error('\u0412 \u043b\u0438\u0447\u043d\u043e\u043c \u0434\u0435\u043b\u0435 \u043c\u0435\u043d\u0435\u0435 \u0442\u0440\u0451\u0445 \u0441\u043e\u043e\u0431\u0449\u0435\u043d\u0438\u0439.');if(state.post2&&String(state.post2)!==String(posts[1].id))throw Error('\u0412\u0442\u043e\u0440\u043e\u0439 \u043f\u043e\u0441\u0442 \u041b\u0414 \u043d\u0435 \u0441\u043e\u043e\u0442\u0432\u0435\u0442\u0441\u0442\u0432\u0443\u0435\u0442 \u0437\u0430\u043f\u0438\u0441\u0438 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0430.');return readLevel((await adapter.edit(posts[1].id)).raw);}
  async function bulkExperience(adapter,ids,amount,comment,actor,batchId,onProgress,sourceRecords=[]){amount=num(amount,'\u0441\u0443\u043c\u043c\u0430 \u043e\u043f\u044b\u0442\u0430',1,Number.MAX_SAFE_INTEGER);if(!Number.isSafeInteger(amount))throw Error('\u041e\u043f\u044b\u0442 \u0434\u043e\u043b\u0436\u0435\u043d \u0431\u044b\u0442\u044c \u0446\u0435\u043b\u044b\u043c \u043f\u043e\u043b\u043e\u0436\u0438\u0442\u0435\u043b\u044c\u043d\u044b\u043c \u0447\u0438\u0441\u043b\u043e\u043c.');comment=String(comment||'').trim();if(!comment)throw Error('\u0423\u043a\u0430\u0436\u0438\u0442\u0435 \u043e\u0431\u0449\u0438\u0439 \u043a\u043e\u043c\u043c\u0435\u043d\u0442\u0430\u0440\u0438\u0439.');if(!batchId||!ids.length)throw Error('\u0412\u044b\u0431\u0435\u0440\u0438\u0442\u0435 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0435\u0439.');const results=[];for(const id of [...new Set(ids.map(String))]){let name='\u041f\u043e\u0441\u0442 '+id;try{const current=await adapter.edit(id);let old=parse(current.raw);if(!old){const record=sourceRecords.find(p=>String(p.id)===id);if(!record?.content)throw Error('\u0421\u043d\u0430\u0447\u0430\u043b\u0430 \u043f\u0435\u0440\u0435\u043d\u0435\u0441\u0438\u0442\u0435 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0430 \u0432 \u0430\u043a\u0442\u0443\u0430\u043b\u044c\u043d\u044b\u0439 \u0444\u043e\u0440\u043c\u0430\u0442 \u0440\u0435\u0435\u0441\u0442\u0440\u0430.');old=migrate(record.content,current.raw);}validate(old);name=old.name;const operationId='bulk:'+batchId+':'+id,existing=old.history.find(h=>h.id===operationId);if(existing){if(existing.xp!==amount||existing.reason!==comment)throw Error('\u0421\u043e\u0441\u0442\u0430\u0432 \u043e\u043f\u0435\u0440\u0430\u0446\u0438\u0438 \u0438\u0437\u043c\u0435\u043d\u0451\u043d. \u041d\u0430\u0447\u043d\u0438\u0442\u0435 \u043d\u043e\u0432\u0443\u044e \u043c\u0430\u0441\u0441\u043e\u0432\u0443\u044e \u043e\u043f\u0435\u0440\u0430\u0446\u0438\u044e.');if(old.pending){if(old.pending.id!==operationId)throw Error('\u0415\u0441\u0442\u044c \u0434\u0440\u0443\u0433\u0430\u044f \u043d\u0435\u0437\u0430\u0432\u0435\u0440\u0448\u0451\u043d\u043d\u0430\u044f \u043e\u043f\u0435\u0440\u0430\u0446\u0438\u044f.');await synchronize(adapter,id,current.raw,old);}results.push({id,name,ok:true,repeated:true});}else{if(old.pending)throw Error('\u0421\u043d\u0430\u0447\u0430\u043b\u0430 \u0437\u0430\u0432\u0435\u0440\u0448\u0438\u0442\u0435 \u0441\u0438\u043d\u0445\u0440\u043e\u043d\u0438\u0437\u0430\u0446\u0438\u044e \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0430.');const level=await sourceLevel(adapter,old);if(level!==null)old={...old,level};const op={id:operationId,actor,money:0,xp:amount,reason:comment,slots:RANKS.map(()=>0),levelSlots:false};const next=transition(old,old,op);let firstWrite=true;const guarded={...adapter,write:async function(postId,before,after,step,...rest){if(String(postId)===id&&firstWrite){const latest=await adapter.edit(id);if(!equivalentPost(latest.raw,current.raw))throw Error('\u0417\u0430\u043f\u0438\u0441\u044c \u0438\u0437\u043c\u0435\u043d\u0438\u043b\u0430\u0441\u044c \u0432\u043e \u0432\u0440\u0435\u043c\u044f \u043d\u0430\u0447\u0438\u0441\u043b\u0435\u043d\u0438\u044f. \u041f\u043e\u0432\u0442\u043e\u0440\u0438\u0442\u0435 \u043e\u043f\u0435\u0440\u0430\u0446\u0438\u044e.');firstWrite=false;}return adapter.write(postId,before,after,step,...rest);}};await commit(guarded,id,current.raw,old,next);results.push({id,name,ok:true,repeated:false});}}catch(error){results.push({id,name,ok:false,error:error.message});}if(onProgress)onProgress(results.slice());}return results;}
  async function refreshCard(adapter,id,raw,state,onStep,refreshElements=false) {
    if(refreshElements)return updateElements(adapter,id,'',onStep);
    if(state.pending)throw Error('\u0421\u043d\u0430\u0447\u0430\u043b\u0430 \u0437\u0430\u0432\u0435\u0440\u0448\u0438\u0442\u0435 \u0441\u0438\u043d\u0445\u0440\u043e\u043d\u0438\u0437\u0430\u0446\u0438\u044e \u043e\u043f\u0435\u0440\u0430\u0446\u0438\u0438.');
    if(!state.topicId)throw Error('\u0421\u043d\u0430\u0447\u0430\u043b\u0430 \u0441\u043e\u0445\u0440\u0430\u043d\u0438\u0442\u0435 \u0441\u0441\u044b\u043b\u043a\u0443 \u043d\u0430 \u043b\u0438\u0447\u043d\u043e\u0435 \u0434\u0435\u043b\u043e.');
    const current=await adapter.edit(id);
    if(!equivalentPost(raw,current.raw))throw Error('\u0414\u0430\u043d\u043d\u044b\u0435 \u043c\u0435\u043d\u0435\u0434\u0436\u0435\u0440\u0430 \u0438\u0437\u043c\u0435\u043d\u0438\u043b\u0438\u0441\u044c. \u0417\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u0435 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0430 \u0437\u0430\u043d\u043e\u0432\u043e.');
    const posts=await adapter.posts(state.topicId,true),third=posts[2];
    if(!third||String(third.id)===String(id)||(state.post3&&String(state.post3)!==String(third.id)))throw Error('\u0422\u0440\u0435\u0442\u0438\u0439 \u043f\u043e\u0441\u0442 \u043d\u0435 \u0441\u043e\u043e\u0442\u0432\u0435\u0442\u0441\u0442\u0432\u0443\u0435\u0442 \u043b\u0438\u0447\u043d\u043e\u043c\u0443 \u0434\u0435\u043b\u0443.');
    const existing=await adapter.edit(third.id);
    if(current.primary)return adapter.write(third.id,existing.raw,card(parse(current.raw)),onStep,true);
    const actualLevel=await sourceLevel(adapter,state);await adapter.write(third.id,existing.raw,card(actualLevel===null?state:{...state,level:actualLevel}),onStep);
  }
  async function synchronize(adapter,id,raw,state,onStep) {
    if(!state.pending)return {raw,state};
    if(state.topicId){const posts=await adapter.posts(state.topicId),allowed=new Set(posts.slice(0,3).map(p=>String(p.id)));if(state.pending.plans.some(p=>!allowed.has(String(p.id))||String(p.id)===String(id)))throw Error('\u041f\u043b\u0430\u043d \u0441\u0438\u043d\u0445\u0440\u043e\u043d\u0438\u0437\u0430\u0446\u0438\u0438 \u043d\u0435 \u0441\u043e\u043e\u0442\u0432\u0435\u0442\u0441\u0442\u0432\u0443\u0435\u0442 \u043b\u0438\u0447\u043d\u043e\u043c\u0443 \u0434\u0435\u043b\u0443. \u041f\u0440\u043e\u0432\u0435\u0440\u044c\u0442\u0435 \u0441\u0441\u044b\u043b\u043a\u0443 \u0438 \u0432\u043e\u0441\u0441\u0442\u0430\u043d\u043e\u0432\u0438\u0442\u0435 \u0447\u0435\u0440\u043d\u043e\u0432\u0438\u043a \u0438\u0437 \u0440\u0435\u0437\u0435\u0440\u0432\u043d\u043e\u0439 \u043a\u043e\u043f\u0438\u0438.');}
    for(const plan of state.pending.plans){
      if(onStep)onStep('\u0417\u0430\u043f\u0438\u0441\u044b\u0432\u0430\u044e \u043f\u043e\u0441\u0442 '+plan.id+'\u2026');
      const current=await adapter.edit(plan.id);
      let after=plan.after;
      const second=plan.kind==='second'||String(plan.id)===String(state.post2);
      if(second&&plan.beforeHash&&plan.afterHash){
        const actualHash=await technicalHash(current.raw);
        if(actualHash===plan.afterHash)after=current.raw;
        else if(actualHash===plan.beforeHash){
          after=patchSecond(current.raw,plan.from??state.level,plan.to??state.level,plan.slots||RANKS.map(()=>0));
          if(await technicalHash(after)!==plan.afterHash)throw Error('\u041f\u043b\u0430\u043d \u043f\u043e\u043a\u0443\u043f\u043a\u0438 \u044f\u0447\u0435\u0435\u043a \u043d\u0435 \u0441\u043e\u0432\u043f\u0430\u0434\u0430\u0435\u0442 \u0441 \u0441\u043e\u0445\u0440\u0430\u043d\u0451\u043d\u043d\u043e\u0439 \u0432\u0435\u0440\u0441\u0438\u0435\u0439.');
        }else throw Error('\u0412\u0442\u043e\u0440\u043e\u0439 \u043f\u043e\u0441\u0442 \u0438\u0437\u043c\u0435\u043d\u0438\u043b\u0441\u044f \u043f\u043e\u0441\u043b\u0435 \u043f\u043e\u0434\u0433\u043e\u0442\u043e\u0432\u043a\u0438 \u043e\u043f\u0435\u0440\u0430\u0446\u0438\u0438. \u0421\u0432\u0435\u0440\u044c\u0442\u0435 \u044f\u0447\u0435\u0439\u043a\u0438 \u0438 \u0432\u043e\u0441\u0441\u0442\u0430\u043d\u043e\u0432\u0438\u0442\u0435 \u0438\u0441\u0445\u043e\u0434\u043d\u0443\u044e \u0438\u043b\u0438 \u0446\u0435\u043b\u0435\u0432\u0443\u044e \u0432\u0435\u0440\u0441\u0438\u044e \u043f\u0435\u0440\u0435\u0434 \u043f\u043e\u0432\u0442\u043e\u0440\u043e\u043c.');
      }
      if(after===undefined) {
        if(plan.kind==='third'||String(plan.id)===String(state.post3))after=card(state);
        else if(plan.kind==='second'||String(plan.id)===String(state.post2)){
          try { patchSecond(current.raw,plan.to??state.level,plan.to??state.level,RANKS.map(()=>0)); after=current.raw; }
          catch(_) { after=patchSecond(current.raw,plan.from??state.level,plan.to??state.level,plan.slots||RANKS.map(()=>0)); }
        }
        else if(plan.kind==='age'||String(plan.id)===String(state.post1))after=patchAge(current.raw,plan.age??state.age);
        else throw Error('\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u0432\u043e\u0441\u0441\u0442\u0430\u043d\u043e\u0432\u0438\u0442\u044c \u043a\u043e\u043c\u043f\u0430\u043a\u0442\u043d\u044b\u0439 \u043f\u043b\u0430\u043d \u0441\u0438\u043d\u0445\u0440\u043e\u043d\u0438\u0437\u0430\u0446\u0438\u0438 \u0434\u043b\u044f \u043f\u043e\u0441\u0442\u0430 '+plan.id+'.');
      }
      if(second&&plan.beforeHash)await adapter.write(plan.id,current.raw,after,onStep,true);
      else await adapter.write(plan.id,current.raw,after,onStep);
      if(second&&adapter.archiveCapture){
        const date=new Date().toISOString(), verified=await adapter.edit(plan.id);
        if(!equivalentPost(after,verified.raw))throw Error('\u0424\u043e\u0440\u0443\u043c \u043d\u0435 \u043f\u043e\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u043b \u0432\u0435\u0440\u0441\u0438\u044e \u0432\u0442\u043e\u0440\u043e\u0433\u043e \u043f\u043e\u0441\u0442\u0430.');
        await adapter.archiveCapture(id,state,plan.id,verified.raw,'forum',date);
      }
    }
    const done=clone(state);done.pending=null;delete done.lastBackup;
    const after=serialize(done,/"_akcmArchive"\s*:\s*1/.test(raw));if(onStep)onStep('\u041f\u043e\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0430\u044e \u0432\u0435\u0440\u0441\u0438\u044e \u0432 \u0445\u0440\u0430\u043d\u0438\u043b\u0438\u0449\u0435\u2026');
    const result=await adapter.write(id,raw,after,onStep);
    return result?.primary?{raw:result.raw,state:parse(result.raw)}:{raw:after,state:done};
  }
  async function commit(adapter,id,raw,old,next,onStep) {
    if(onStep)onStep('\u041f\u0440\u043e\u0432\u0435\u0440\u044f\u044e \u043f\u043e\u0441\u0442 \u0445\u0440\u0430\u043d\u0438\u043b\u0438\u0449\u0430 '+id+'\u2026');
    const current=await adapter.edit(id);
    let storageRaw=current.raw;
    if(current.primary&&!equivalentPost(raw,storageRaw))throw Error('\u0417\u0430\u043f\u0438\u0441\u044c \u0432 \u0431\u0430\u0437\u0435 \u0438\u0437\u043c\u0435\u043d\u0438\u043b\u0430\u0441\u044c. \u0417\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u0435 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0430 \u0437\u0430\u043d\u043e\u0432\u043e.');
    const plans=[];
    if(next.topicId) {
      if(onStep)onStep('\u0418\u0449\u0443 \u043f\u043e\u0441\u0442\u044b \u0442\u0435\u043c\u044b \u043b\u0438\u0447\u043d\u043e\u0433\u043e \u0434\u0435\u043b\u0430 '+next.topicId+'\u2026');
      const posts=await adapter.posts(next.topicId);
      if(posts.length<3)throw Error('\u0412 \u043b\u0438\u0447\u043d\u043e\u043c \u0434\u0435\u043b\u0435 \u0434\u043e\u043b\u0436\u043d\u043e \u0431\u044b\u0442\u044c \u043d\u0435 \u043c\u0435\u043d\u044c\u0448\u0435 \u0442\u0440\u0451\u0445 \u043f\u043e\u0441\u0442\u043e\u0432.');
      next.post1=posts[0].id;
      if(!next.post2)next.post2=posts[1].id;if(!next.post3)next.post3=posts[2].id;
      if(next.post2!==posts[1].id||next.post3!==posts[2].id)throw Error('ID \u043d\u0435 \u0441\u043e\u043e\u0442\u0432\u0435\u0442\u0441\u0442\u0432\u0443\u044e\u0442 \u0432\u0442\u043e\u0440\u043e\u043c\u0443 \u0438 \u0442\u0440\u0435\u0442\u044c\u0435\u043c\u0443 \u043f\u043e\u0441\u0442\u0430\u043c \u0432\u044b\u0431\u0440\u0430\u043d\u043d\u043e\u0433\u043e \u043b\u0438\u0447\u043d\u043e\u0433\u043e \u0434\u0435\u043b\u0430.');
      if(new Set([String(id),next.post2,next.post3]).size!==3)throw Error('\u041d\u0435\u043b\u044c\u0437\u044f \u0438\u0441\u043f\u043e\u043b\u044c\u0437\u043e\u0432\u0430\u0442\u044c \u043e\u0434\u0438\u043d \u043f\u043e\u0441\u0442 \u0434\u043b\u044f \u0440\u0430\u0437\u043d\u044b\u0445 \u043d\u0430\u0437\u043d\u0430\u0447\u0435\u043d\u0438\u0439.');
      const sourceSecond=await adapter.edit(next.post2),actualLevel=readLevel(sourceSecond.raw);next.level=actualLevel;
      const events=next.history.slice(old.history.length);events.forEach(event=>{event.levelFrom=actualLevel;event.levelTo=actualLevel;event.changes=(event.changes||[]).filter(change=>change.field!=='level');});
      const slots=RANKS.map((_,i)=>events.reduce((sum,event)=>sum+(event.slots?.[i]||0),0)),event=events.at(-1),needsSecond=slots.some(Boolean);
      if(next.age!==null&&next.age!==undefined&&next.age!==old.age){const first=await adapter.edit(next.post1),after=patchAge(first.raw,next.age);if(after!==first.raw)plans.push({id:next.post1,kind:'age',age:next.age,before:first.raw,after});}
      if(onStep)onStep('\u0413\u043e\u0442\u043e\u0432\u043b\u044e \u0438\u0437\u043c\u0435\u043d\u0435\u043d\u0438\u044f \u043f\u043e\u0441\u0442\u0430 '+next.post3+(needsSecond?' \u0438 \u043f\u043e\u0441\u0442\u0430 '+next.post2:'')+'\u2026');
      if(needsSecond) {
        const second=sourceSecond;
        const after=patchSecond(second.raw,actualLevel,actualLevel,slots);
        if(after!==second.raw){
          const plan={id:next.post2,kind:'second',from:actualLevel,to:actualLevel,slots,before:second.raw,after};
          if(adapter.archiveCapture){
            const date=new Date().toISOString();
            plan.beforeHash=await technicalHash(second.raw);
            plan.afterHash=await technicalHash(after);
            await adapter.archiveCapture(id,next,next.post2,second.raw,'forum',date);
          }
          plans.push(plan);
        }
      }
      const third=await adapter.edit(next.post3);
      plans.push({id:next.post3,kind:'third',before:third.raw,after:card(next)});
    }
    delete next.lastBackup;
    next.pending=plans.length?{id:next.history.at(-1)?.id||('resave-'+Date.now()),plans}:null;
    const after=serialize(next,!!current.primary);if(onStep)onStep(current.primary?'\u0417\u0430\u043f\u0438\u0441\u044b\u0432\u0430\u044e \u043d\u043e\u0432\u0443\u044e \u0432\u0435\u0440\u0441\u0438\u044e \u0432 \u0431\u0430\u0437\u0443\u2026':'\u0417\u0430\u043f\u0438\u0441\u044b\u0432\u0430\u044e \u043d\u043e\u0432\u0443\u044e \u0432\u0435\u0440\u0441\u0438\u044e \u0445\u0440\u0430\u043d\u0438\u043b\u0438\u0449\u0430: '+fmt(after.length)+' \u0441\u0438\u043c\u0432\u043e\u043b\u043e\u0432\u2026');
    const result=await adapter.write(id,storageRaw,after,onStep);
    return result?.primary?synchronize(adapter,id,result.raw,parse(result.raw),onStep):synchronize(adapter,id,after,next,onStep);
  }
  function migrate(content,raw) {
    const text=content.innerText||content.textContent,s=fresh(text.split('\n').map(x=>x.trim()).find(Boolean)||'');s.legacy='\u0421\u0442\u0430\u0440\u044b\u0439 \u043f\u043e\u0441\u0442 \u0440\u0430\u0441\u043f\u043e\u0437\u043d\u0430\u043d \u043f\u0440\u0438 \u043f\u0435\u0440\u0435\u043d\u043e\u0441\u0435; \u043f\u043e\u043b\u043d\u044b\u0439 \u0430\u0440\u0445\u0438\u0432 \u043d\u0435 \u0445\u0440\u0430\u043d\u0438\u0442\u0441\u044f, \u0447\u0442\u043e\u0431\u044b \u043d\u0435 \u0440\u0430\u0437\u0434\u0443\u0432\u0430\u0442\u044c \u0445\u0440\u0430\u043d\u0438\u043b\u0438\u0449\u0435.';
    const amount=re=>Number((text.match(re)?.[1]||'0').replace(/\s/g,''));
    s.level=amount(/\u0423\u0440\u043e\u0432\u0435\u043d\u044c\s*:?\s*(\d+)/i)||1;
    s.opening.money=amount(/\u041d\u0430 \u0434\u0430\u043d\u043d\u044b\u0439 \u043c\u043e\u043c\u0435\u043d\u0442 \u0432 \u043a\u043e\u0448\u0435\u043b\u044c\u043a\u0435\s*([\d\s]+)/i);
    s.opening.xp=amount(/\u041d\u0430 \u0434\u0430\u043d\u043d\u044b\u0439 \u043c\u043e\u043c\u0435\u043d\u0442 \u0443 \u0438\u0433\u0440\u043e\u043a\u0430\s*([\d\s]+)/i);
    s.job.salary=amount(/\u0417\u0430\u0440\u043f\u043b\u0430\u0442\u0430[^\n]*?-\s*([\d\s]+)\s*\u0440\u0451/i);
    s.job.title=text.match(/\u0420\u0430\u0431\u043e\u0442\u0430:\s*([^\n]+)/i)?.[1]||'';
    const link=Array.from(content.querySelectorAll('a[href]')).find(a=>/\u043b\u0438\u0447\u043d\u043e\u0435 \u0434\u0435\u043b\u043e/i.test(a.textContent));
    if(link)s.topicId=new URL(link.getAttribute('href'),location.href).searchParams.get('id')||'';
    return s;
  }
  const themeFallbacks = {
    shinobi:{accent:'#de7444',hover:'#b66f4f',surface:'#fbf2e5',panel:'#fce6c8',soft:'#f7ebda',text:'#282627',muted:'#a29180',border:'#de7444',onAccent:'#fbf2e5'},
    oto:{accent:'#947faa',hover:'#a397b6',surface:'#e9e9e9',panel:'#fdfaf5',soft:'#e0dede',text:'#3c3b36',muted:'#565b68',border:'#e9e9e9',onAccent:'#e9e9e9'},
    akatsuki:{accent:'#863030',hover:'#b03b3b',surface:'#f5f1f1',panel:'#fbf8f8',soft:'#e8e3e3',text:'#282627',muted:'#6a5f5f',border:'#5b4c4c',onAccent:'#f5f1f1'},
    green:{accent:'#c86617',hover:'#ea7d00',surface:'#fcf4ed',panel:'#fbf8f8',soft:'#f9f0e1',text:'#282627',muted:'#6a5f5f',border:'#c86617',onAccent:'#fcf4ed'},
    kakashi:{accent:'#4ab9fe',hover:'#ace3fa',surface:'#363636',panel:'#474747',soft:'#414141',text:'#f1f4f4',muted:'#ace3fa',border:'#4ab9fe',onAccent:'#effdfd'}
  };
  function themeContext() {
    try {
      if(window.frameElement?.ownerDocument)return {win:window.frameElement.ownerDocument.defaultView||window.parent,doc:window.frameElement.ownerDocument};
      if(window.parent&&window.parent!==window&&window.parent.document)return {win:window.parent,doc:window.parent.document};
    } catch(_) {}
    return {win:window,doc:document};
  }
  function themeName(doc) {
    const names=Object.keys(themeFallbacks),html=doc.documentElement,body=doc.body,checked=doc.querySelector('input[name="switcher"]:checked');
    if(checked&&(checked.id||checked.value))return checked.id||checked.value;
    return names.find(n=>(html&&html.classList.contains(n))||(body&&body.classList.contains(n)))||'akatsuki';
  }
  function themeColor(ctx,property,fallback) {
    const mount=ctx.doc.body||ctx.doc.documentElement;if(!mount)return fallback;
    try{const direct=ctx.win.getComputedStyle(ctx.doc.documentElement).getPropertyValue(property).trim();if(direct&&!direct.includes('var('))return direct;}catch(_){}
    const probe=ctx.doc.createElement('span');probe.setAttribute('aria-hidden','true');probe.style.cssText='position:fixed;left:-9999px;top:-9999px;visibility:hidden;pointer-events:none;color:var('+property+','+fallback+')';mount.appendChild(probe);
    let value=fallback;try{value=ctx.win.getComputedStyle(probe).color||fallback;}catch(_){}probe.remove();return value;
  }
  function themeFont(ctx,property,fallback) {
    try{const value=ctx.win.getComputedStyle(ctx.doc.documentElement).getPropertyValue(property).trim();return value&&!value.includes('var(')?value:fallback;}catch(_){return fallback;}
  }
  function syncTheme(root) {
    if(!root||typeof window==='undefined')return;
    const ctx=themeContext(),name=themeName(ctx.doc),fallback=themeFallbacks[name]||themeFallbacks.akatsuki;
    const values={
      '--akcm-accent':themeColor(ctx,'--color-link',fallback.accent),
      '--akcm-hover':themeColor(ctx,'--color-hover',fallback.hover),
      '--akcm-surface':themeColor(ctx,'--color-forum',fallback.surface),
      '--akcm-panel':themeColor(ctx,'--color-qv',fallback.panel),
      '--akcm-soft':themeColor(ctx,'--color-lnthoverbg',fallback.soft),
      '--akcm-text':themeColor(ctx,'--color-txt1',fallback.text),
      '--akcm-muted':themeColor(ctx,'--color-txt2',fallback.muted),
      '--akcm-border':themeColor(ctx,'--color-sub-border',fallback.border),
      '--akcm-on-accent':themeColor(ctx,'--color-txt3',fallback.onAccent),
      '--akcm-shadow':themeColor(ctx,'--shedow1','rgba(0, 0, 0, .18)'),
      '--akcm-font-body':themeFont(ctx,'--font-g','Nunito Sans')+', Arial, sans-serif',
      '--akcm-font-heading':themeFont(ctx,'--font','Oswald')+', Arial, sans-serif'
    };
    Object.keys(values).forEach(k=>root.style.setProperty(k,values[k]));root.setAttribute('data-theme',name);
  }
  function watchTheme(root) {
    syncTheme(root);
    try{const ctx=themeContext(),observer=new MutationObserver(()=>syncTheme(root));observer.observe(ctx.doc.documentElement,{attributes:true,attributeFilter:['class','style']});if(ctx.doc.body)observer.observe(ctx.doc.body,{attributes:true,attributeFilter:['class','style']});}catch(_){}
  }
  function boot() {
    if(document.querySelector('#akcm-style'))return;
    const style=document.createElement('style');style.id='akcm-style';style.textContent=CSS;document.head.append(style);
    for(const content of document.querySelectorAll('.post-content')){
      const markers=Array.from(content.querySelectorAll('span')).filter(n=>n.textContent.trim()==='AKCM_CARD_V1'&&!n.closest('pre,code'));
      markers.forEach(marker=>marker.remove());
    }
    const config=window.AKATSUKI_CHARACTER_MANAGER||{};
    const current=new URL(location.href).searchParams.get('id');
    if(current!==String(config.storageTopicId||492))return;
    const mount=document.querySelector(config.mountSelector||'.post .post-content');if(!mount)return;
    const root=document.createElement('div');root.className='akcm';mount.replaceChildren(root);
    watchTheme(root);
    const historyApiUrl=config.historyApiUrl??(location.origin==='https://akatsukigood.forum.cool'&&Number(window.GroupID)===1?ARCHIVE_API:'');
    panel(root,{...config,historyApiUrl});
  }
  function panel(root,config,providedAdapter) {
    const forumBase=config.baseUrl||'https://akatsukigood.forum.cool';
    const categories=config.inventoryCategories||['\u041b\u0438\u0447\u043d\u044b\u0435 \u0432\u0435\u0449\u0438','\u041d\u0430\u0431\u043e\u0440 \u0448\u0438\u043d\u043e\u0431\u0438','\u041c\u0435\u0434\u0438\u0446\u0438\u043d\u0441\u043a\u0438\u0439 \u043d\u0430\u0431\u043e\u0440','\u041a\u043e\u0441\u043c\u0435\u0442\u0438\u0447\u0435\u0441\u043a\u0438\u0439 \u043d\u0430\u0431\u043e\u0440 \u043a\u0443\u043d\u043e\u0438\u0447\u0438','\u041d\u0430\u0431\u043e\u0440 \u0410\u043a\u0430\u0446\u0443\u043a\u0438','\u0410\u0440\u0442\u0435\u0444\u0430\u043a\u0442\u044b','\u0411\u0440\u043e\u043d\u044f \u0438 \u0437\u0430\u0449\u0438\u0442\u0430','\u041e\u0440\u0443\u0436\u0438\u0435','\u041c\u0435\u0442\u0430\u0442\u0435\u043b\u044c\u043d\u043e\u0435','\u0420\u0430\u0441\u0445\u043e\u0434\u043d\u0438\u043a\u0438'];
    const originalAdapter=providedAdapter||forumAdapter();
    let archiveKey;
    const trustedArchive=config.historyApiUrl===ARCHIVE_API;
    const getArchiveKey=async()=>{
      const manual=q('#akcm-archive-key').value.trim();
      if(manual||!trustedArchive)return manual;
      archiveKey??=sharedArchiveKey().catch(error=>{archiveKey=null;throw error;});
      return archiveKey;
    };
    const adapter=config.historyApiUrl?archiveAdapter(originalAdapter,config.historyApiUrl,getArchiveKey):originalAdapter;let selected=null,raw='',state=null,databaseRecord=false,busy=false,records=[],draftOp=null,lists={},historyEdits=[],purchase=null,firstAge=null,jobs=[],artifactReads=new Map(),operationQueue=[],serviceRows=[],kits=normalizeKitNames(clone(config.inventoryKits||DEFAULT_KITS)),shopCatalog={items:[],loaded:false,promise:null},specializationCatalog={types:[],allTechniques:[],techniques:[],mastersLoaded:false,loaded:false};
    adapter.storageTopicId=config.storageTopicId||492;
    originalAdapter.storageTopicId=adapter.storageTopicId;
    root.innerHTML='<header><small>\u0410\u0414\u041c\u0418\u041d\u0418\u0421\u0422\u0420\u0410\u0422\u041e\u0420\u0421\u041a\u0410\u042f \u00b7 \u0420\u0415\u0415\u0421\u0422\u0420 \u041f\u0415\u0420\u0421\u041e\u041d\u0410\u0416\u0415\u0419</small><h2>\u0423\u043f\u0440\u0430\u0432\u043b\u0435\u043d\u0438\u0435 \u043b\u0438\u0447\u043d\u044b\u043c\u0438 \u0434\u0435\u043b\u0430\u043c\u0438</h2><p>\u0412\u0441\u0435 \u0438\u0437\u043c\u0435\u043d\u0435\u043d\u0438\u044f \u0441\u043e\u0445\u0440\u0430\u043d\u044f\u044e\u0442\u0441\u044f \u043f\u043e \u043a\u043d\u043e\u043f\u043a\u0435 \u00ab\u041f\u0440\u0438\u043c\u0435\u043d\u0438\u0442\u044c\u00bb.</p></header><div class="akcm-toolbar" role="tablist"><button type="button" role="tab" aria-selected="false" data-action="bulk-tab">\u041c\u0430\u0441\u0441\u043e\u0432\u044b\u0435 \u043e\u043f\u0435\u0440\u0430\u0446\u0438\u0438</button><button type="button" role="tab" aria-selected="true" data-action="registry-tab">\u0420\u0435\u0435\u0441\u0442\u0440 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0435\u0439</button><button type="button" role="tab" aria-selected="false" data-action="events-tab">\u0418\u0432\u0435\u043d\u0442\u044b \u0438 \u0432\u043d\u0438\u043c\u0430\u043d\u0438\u0435</button><button type="button" role="tab" aria-selected="false" data-action="updates-tab">\u041e\u0431\u043d\u043e\u0432\u043b\u0435\u043d\u0438\u0435 \u043b\u0438\u0447\u043d\u044b\u0445 \u0434\u0435\u043b</button><button type="button" role="tab" aria-selected="false" data-action="service-tab">\u041c\u0435\u043d\u0435\u0434\u0436\u0435\u0440 \u0441\u043b\u0443\u0436\u0435\u0431\u043d\u043e\u0439 \u0442\u0435\u043c\u044b</button><button type="button" role="tab" aria-selected="false" data-action="postcount-tab">\u041f\u043e\u0434\u0441\u0447\u0451\u0442 \u043f\u043e\u0441\u0442\u043e\u0432</button></div><div id="akcm-registry-view"><div class="akcm-registry-controls"><div class="akcm-registry-filters"><label class="akcm-registry-search-label">\u041f\u043e\u0438\u0441\u043a \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0430<input type="search" id="akcm-registry-search" placeholder="\u0412\u0432\u0435\u0434\u0438\u0442\u0435 \u0438\u043c\u044f \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0430" autocomplete="off"></label><label class="akcm-registry-active"><input type="checkbox" id="akcm-active-only" checked><span>\u0422\u043e\u043b\u044c\u043a\u043e \u0430\u043a\u0442\u0438\u0432\u043d\u044b\u0435</span></label><button class="akcm-registry-refresh" type="button" data-action="list">\u041e\u0431\u043d\u043e\u0432\u0438\u0442\u044c \u0441\u043f\u0438\u0441\u043e\u043a</button></div><div class="akcm-registry-picker"><label>\u041f\u0435\u0440\u0441\u043e\u043d\u0430\u0436<select aria-label="\u041f\u0435\u0440\u0441\u043e\u043d\u0430\u0436" id="akcm-character"><option value="">\u0412\u044b\u0431\u0435\u0440\u0438\u0442\u0435 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0430</option></select></label><button class="akcm-primary" type="button" data-action="load">\u0417\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u044c \u0434\u0430\u043d\u043d\u044b\u0435</button></div></div><p role="status" id="akcm-status">\u041e\u0434\u0438\u043d \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436 \u2014 \u043e\u0434\u0438\u043d \u043f\u043e\u0441\u0442 \u0432 \u0442\u0435\u043c\u0435 \u0445\u0440\u0430\u043d\u0438\u043b\u0438\u0449\u0430.</p><p id="akcm-registry-filter-status" role="status"></p><div id="akcm-editor"></div></div><div id="akcm-bulk-view" hidden><h3>\u041d\u0430\u0447\u0438\u0441\u043b\u0438\u0442\u044c \u043e\u043f\u044b\u0442</h3><p>\u041e\u0434\u043d\u0430 \u0441\u0443\u043c\u043c\u0430 \u0438 \u043e\u0434\u0438\u043d \u043a\u043e\u043c\u043c\u0435\u043d\u0442\u0430\u0440\u0438\u0439 \u0431\u0443\u0434\u0443\u0442 \u0437\u0430\u043f\u0438\u0441\u0430\u043d\u044b \u043a\u0430\u0436\u0434\u043e\u043c\u0443 \u0432\u044b\u0431\u0440\u0430\u043d\u043d\u043e\u043c\u0443 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0443.</p><label class="akcm-bulk-search">\u041f\u043e\u0438\u0441\u043a \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0430<input id="akcm-bulk-search" type="search" placeholder="\u041d\u0430\u0447\u043d\u0438\u0442\u0435 \u0432\u0432\u043e\u0434\u0438\u0442\u044c \u0438\u043c\u044f" autocomplete="off"></label><p id="akcm-bulk-selection" role="status" aria-live="polite"></p><div id="akcm-bulk-characters"></div><p id="akcm-bulk-empty" hidden>\u041f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0438 \u043d\u0435 \u043d\u0430\u0439\u0434\u0435\u043d\u044b.</p><label>\u0421\u0443\u043c\u043c\u0430 \u043e\u043f\u044b\u0442\u0430<input id="akcm-bulk-amount" type="number" min="1" step="1"></label><label>\u041a\u043e\u043c\u043c\u0435\u043d\u0442\u0430\u0440\u0438\u0439<textarea id="akcm-bulk-comment"></textarea></label><div class="akcm-toolbar"><button type="button" data-action="bulk-apply">\u041d\u0430\u0447\u0438\u0441\u043b\u0438\u0442\u044c \u043e\u043f\u044b\u0442 \u0432\u044b\u0431\u0440\u0430\u043d\u043d\u044b\u043c</button><button type="button" data-action="bulk-new">\u041d\u043e\u0432\u0430\u044f \u043c\u0430\u0441\u0441\u043e\u0432\u0430\u044f \u043e\u043f\u0435\u0440\u0430\u0446\u0438\u044f</button></div><p id="akcm-bulk-status" role="status"></p><div id="akcm-bulk-results"></div></div><div id="akcm-events-view" hidden><div data-ak-events-admin></div></div><div id="akcm-postcount-view" hidden></div>';
    root.insertAdjacentHTML('beforeend','<div id="akcm-service-view" hidden><h3>\u041c\u0435\u043d\u0435\u0434\u0436\u0435\u0440 \u0441\u043b\u0443\u0436\u0435\u0431\u043d\u043e\u0439 \u0442\u0435\u043c\u044b \u2116550</h3><p>\u0420\u0430\u0437\u0431\u0435\u0440\u0438\u0442\u0435 \u0441\u043e\u043e\u0431\u0449\u0435\u043d\u0438\u044f, \u043f\u0440\u043e\u0432\u0435\u0440\u044c\u0442\u0435 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0435\u0439 \u0438 \u0432\u044b\u0431\u0435\u0440\u0438\u0442\u0435 \u0441\u043f\u0438\u0441\u0430\u043d\u0438\u044f. \u0423\u0436\u0435 \u0437\u0430\u043f\u0438\u0441\u0430\u043d\u043d\u044b\u0435 \u043e\u043f\u0435\u0440\u0430\u0446\u0438\u0438 \u0431\u0443\u0434\u0443\u0442 \u043f\u0440\u043e\u043f\u0443\u0449\u0435\u043d\u044b.</p><button type="button" data-action="service-scan">\u0420\u0430\u0437\u043e\u0431\u0440\u0430\u0442\u044c \u043d\u043e\u0432\u044b\u0435 \u0437\u0430\u044f\u0432\u043a\u0438</button><button type="button" data-action="service-scan-all">\u041f\u0440\u043e\u0441\u043c\u043e\u0442\u0440\u0435\u0442\u044c \u0432\u0441\u044e \u0442\u0435\u043c\u0443</button><div id="akcm-service-rows"></div><button type="button" data-action="service-apply">\u041f\u0440\u0438\u043c\u0435\u043d\u0438\u0442\u044c \u0432\u044b\u0431\u0440\u0430\u043d\u043d\u044b\u0435 \u0441\u043f\u0438\u0441\u0430\u043d\u0438\u044f</button><p id="akcm-service-status" role="status"></p></div>');
    root.insertAdjacentHTML('beforeend','<div id="akcm-updates-view" hidden><h3>\u041e\u0431\u043d\u043e\u0432\u043b\u0435\u043d\u0438\u0435 \u043b\u0438\u0447\u043d\u044b\u0445 \u0434\u0435\u043b</h3><h4>\u041e\u0431\u043d\u043e\u0432\u0438\u0442\u044c \u0441\u0442\u0438\u0445\u0438\u0438</h4><p>\u0421\u0442\u0438\u0445\u0438\u0438 \u0447\u0438\u0442\u0430\u044e\u0442\u0441\u044f \u0438\u0437 \u0441\u0441\u044b\u043b\u043e\u043a \u0438 \u0437\u0430\u0433\u043e\u043b\u043e\u0432\u043a\u043e\u0432 \u00ab\u0422\u0435\u0445\u043d\u0438\u043a\u0430/\u0422\u0435\u0445\u043d\u0438\u043a\u0438 \u042d\u043b\u0435\u043c\u0435\u043d\u0442\u0430 \u2026\u00bb \u0432\u0442\u043e\u0440\u043e\u0433\u043e \u043f\u043e\u0441\u0442\u0430 \u041b\u0414. \u041e\u0431\u043d\u043e\u0432\u043b\u044f\u0435\u0442\u0441\u044f \u0437\u0430\u043f\u0438\u0441\u044c \u043c\u0435\u043d\u0435\u0434\u0436\u0435\u0440\u0430 \u0438 \u0431\u043b\u043e\u043a \u00ab\u0421\u0442\u0438\u0445\u0438\u0438\u00bb \u043f\u043e\u0441\u043b\u0435 \u0441\u043f\u0435\u0446\u0438\u0430\u043b\u0438\u0437\u0430\u0446\u0438\u0439 \u0432 \u0442\u0440\u0435\u0442\u044c\u0435\u043c \u043f\u043e\u0441\u0442\u0435.</p><button type="button" data-action="updates-list">\u041e\u0431\u043d\u043e\u0432\u0438\u0442\u044c \u0441\u043f\u0438\u0441\u043e\u043a</button><button type="button" data-action="updates-all">\u0412\u044b\u0431\u0440\u0430\u0442\u044c \u0432\u0441\u0435\u0445 \u0434\u043e\u0441\u0442\u0443\u043f\u043d\u044b\u0445</button><div id="akcm-updates-characters"></div><button type="button" data-action="updates-elements">\u041e\u0431\u043d\u043e\u0432\u0438\u0442\u044c \u0441\u0442\u0438\u0445\u0438\u0438 \u0432\u044b\u0431\u0440\u0430\u043d\u043d\u044b\u0445 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0435\u0439</button><p id="akcm-updates-status" role="status"></p><div id="akcm-updates-results"></div></div>');
    const q=sel=>root.querySelector(sel), val=id=>q('#akcm-'+id)?.value||'', message=(text,error=false)=>{q('#akcm-status').textContent=text;q('#akcm-status').classList.toggle('error',error);const local=q('#akcm-action-status');if(local){local.textContent=text;local.classList.toggle('error',error);}};
    if(adapter.archiveEnabled)root.querySelector('[role=tablist]').insertAdjacentHTML('beforebegin','<details class="akcm-archive-access"><summary>\u0414\u043e\u0441\u0442\u0443\u043f \u043a \u0430\u0440\u0445\u0438\u0432\u0443 \u0448\u0438\u043d\u043e\u0431\u0438</summary><label>\u041a\u043b\u044e\u0447 \u0430\u0440\u0445\u0438\u0432\u0430<input id="akcm-archive-key" type="password" autocomplete="off" spellcheck="false"></label><button type="button" data-action="archive-all">\u0421\u043d\u044f\u0442\u044c \u0442\u0435\u0445\u043d\u0438\u0447\u0435\u0441\u043a\u0443\u044e \u0447\u0430\u0441\u0442\u044c \u043f\u043e \u0440\u0435\u0435\u0441\u0442\u0440\u0443</button> <button type="button" data-action="archive-migrate-all">\u041c\u0438\u0433\u0440\u0438\u0440\u043e\u0432\u0430\u0442\u044c \u0432\u0435\u0441\u044c \u0440\u0435\u0435\u0441\u0442\u0440 \u0432 \u0411\u0414</button><p id="akcm-archive-batch" aria-live="polite"></p></details>');
    let technicalSnapshot=null,firstSnapshot=null,levelLoaded=false,bulkBatch=null,activeTopics=null,activeRequest=null;const bulkCacheKey='akcm-bulk-xp:'+String(window.UserID||'');try{bulkBatch=JSON.parse(localStorage.getItem(bulkCacheKey)||'null');}catch(_){}
    const field=(id,label,value='',type='text')=>'<label>'+esc(label)+'<input id="akcm-'+id+'" type="'+type+'" value="'+esc(value)+'"></label>';
    const area=(id,label,value='')=>'<label>'+esc(label)+'<textarea id="akcm-'+id+'">'+esc(value)+'</textarea></label>';
    const widths={inventory:['250px','170px','120px','90px','240px','240px','42px'],property:['340px','520px','42px'],missions:['360px','90px','520px','42px'],quests:['360px','90px','520px','42px']};
    const table=(key,title,columns)=>'<section><h3>'+title+'</h3>'+(key==='inventory'?'<div class="akcm-shop-picker"><h4>\u0414\u043e\u0431\u0430\u0432\u0438\u0442\u044c \u0438\u0437 \u043c\u0430\u0433\u0430\u0437\u0438\u043d\u0430</h4><div class="akcm-grid">'+field('shopSearch','\u041f\u043e\u0438\u0441\u043a \u0442\u043e\u0432\u0430\u0440\u0430')+'<label>\u041a\u0430\u0442\u0435\u0433\u043e\u0440\u0438\u044f \u043c\u0430\u0433\u0430\u0437\u0438\u043d\u0430<select id="akcm-shopCategory"><option value="">\u0412\u0441\u0435 \u043a\u0430\u0442\u0435\u0433\u043e\u0440\u0438\u0438</option></select></label><label>\u041f\u0440\u0435\u0434\u043c\u0435\u0442<select id="akcm-shopItem"><option value="">\u0417\u0430\u0433\u0440\u0443\u0437\u043a\u0430 \u043a\u0430\u0442\u0430\u043b\u043e\u0433\u0430\u2026</option></select></label>'+field('shopQuantity','\u041a\u043e\u043b\u0438\u0447\u0435\u0441\u0442\u0432\u043e',1,'number')+'</div><button type="button" data-add-shop-item>\uff0b \u0414\u043e\u0431\u0430\u0432\u0438\u0442\u044c \u0442\u043e\u0432\u0430\u0440 \u0432 \u0438\u043d\u0432\u0435\u043d\u0442\u0430\u0440\u044c</button><p id="akcm-shopStatus">\u0417\u0430\u0433\u0440\u0443\u0437\u043a\u0430 \u043a\u0430\u0442\u0430\u043b\u043e\u0433\u0430 \u043c\u0430\u0433\u0430\u0437\u0438\u043d\u0430\u2026</p></div><div class="akcm-grid">'+field('search','\u041f\u043e\u0438\u0441\u043a \u043f\u043e \u0438\u043c\u0435\u043d\u0438')+'<label>\u041a\u0430\u0442\u0435\u0433\u043e\u0440\u0438\u044f<select id="akcm-filter"><option value="">\u0412\u0441\u0435 \u043a\u0430\u0442\u0435\u0433\u043e\u0440\u0438\u0438</option>'+inventoryCategories().map(c=>'<option>'+esc(c)+'</option>').join('')+'</select></label></div><div class="akcm-kitbar"><label>\u0414\u043e\u0431\u0430\u0432\u0438\u0442\u044c \u043d\u0430\u0431\u043e\u0440<select id="akcm-kit">'+kits.map(k=>'<option value="'+esc(k.id)+'">'+esc(k.title)+'</option>').join('')+'</select></label><button type="button" data-add-kit>\uff0b \u0414\u043e\u0431\u0430\u0432\u0438\u0442\u044c \u0441\u0442\u0430\u043d\u0434\u0430\u0440\u0442\u043d\u044b\u0439 \u043d\u0430\u0431\u043e\u0440</button><p id="akcm-kit-description" class="akcm-kit-description"></p></div>':'')+'<div class="akcm-records" data-list="'+key+'"></div><button type="button" data-add="'+key+'">\uff0b \u0414\u043e\u0431\u0430\u0432\u0438\u0442\u044c \u0432\u0440\u0443\u0447\u043d\u0443\u044e</button><div data-form="'+key+'"></div>'+(key==='inventory'?'<details class="akcm-kit-editor"><summary>\u0420\u0435\u0434\u0430\u043a\u0442\u0438\u0440\u043e\u0432\u0430\u0442\u044c \u043d\u0430\u0431\u043e\u0440\u044b</summary>'+area('kitsJson','\u041d\u0430\u0431\u043e\u0440\u044b JSON',JSON.stringify(kits,null,2))+'<button type="button" data-save-kits>\u0421\u043e\u0445\u0440\u0430\u043d\u0438\u0442\u044c \u043d\u0430\u0431\u043e\u0440\u044b \u0432 \u043f\u0430\u043d\u0435\u043b\u0438</button></details>':'')+'</section>';
    const columns={inventory:[['name','\u041f\u0440\u0435\u0434\u043c\u0435\u0442'],['category','\u041a\u0430\u0442\u0435\u0433\u043e\u0440\u0438\u044f'],['quantity','\u041a\u043e\u043b\u0438\u0447\u0435\u0441\u0442\u0432\u043e'],['unit','\u0415\u0434.'],['note','\u041f\u0440\u0438\u043c\u0435\u0447\u0430\u043d\u0438\u0435'],['url','\u0421\u0441\u044b\u043b\u043a\u0430']],property:[['name','\u041e\u0431\u044a\u0435\u043a\u0442'],['note','\u041e\u043f\u0438\u0441\u0430\u043d\u0438\u0435'],['url','\u0421\u0441\u044b\u043b\u043a\u0430']],missions:[['name','\u041c\u0438\u0441\u0441\u0438\u044f'],['rank','\u0420\u0430\u043d\u0433'],['note','\u0420\u0435\u0437\u0443\u043b\u044c\u0442\u0430\u0442 / \u043d\u0430\u0433\u0440\u0430\u0434\u0430']],quests:[['name','\u041a\u0432\u0435\u0441\u0442'],['rank','\u0420\u0430\u043d\u0433'],['note','\u0420\u0435\u0437\u0443\u043b\u044c\u0442\u0430\u0442 / \u043d\u0430\u0433\u0440\u0430\u0434\u0430']]};
    function specializationEditor(){
      const values=(state.specializations||[]).slice(0,3),techniques=(state.specializationTechniques||[]).slice(0,3);
      const allTypes=[...new Set(specializationCatalog.types.concat(values))];
      const allTechniques=specializationCatalog.techniques.concat(techniques.filter(saved=>!specializationCatalog.techniques.some(item=>item.url===saved.url)).map(saved=>({name:saved.name,url:saved.url,rank:''})));
      const typeList=allTypes.map(item=>'<label class="akcm-choice" data-specialization-search="'+esc(item.toLocaleLowerCase('ru'))+'"><input type="checkbox" class="akcm-specialization-check" value="'+esc(item)+'"'+(values.includes(item)?' checked':'')+'><span>'+esc(item)+'</span></label>').join('')||'<p>\u0422\u0438\u043f\u044b \u0435\u0449\u0451 \u0437\u0430\u0433\u0440\u0443\u0436\u0430\u044e\u0442\u0441\u044f\u2026</p>';
      const techniqueList=allTechniques.map(item=>'<label class="akcm-choice" data-technique-search="'+esc(item.name.toLocaleLowerCase('ru'))+'"><input type="checkbox" class="akcm-specialization-technique-check" value="'+esc(item.url)+'" data-name="'+esc(item.name)+'"'+(techniques.some(saved=>saved.url===item.url)?' checked':'')+'><span>'+(item.rank?'<small>'+esc(item.rank)+'</small> ':'')+esc(item.name)+'</span></label>').join('')||'<p>\u0412 \u043b\u0438\u0447\u043d\u043e\u043c \u0434\u0435\u043b\u0435 \u043d\u0435 \u043d\u0430\u0439\u0434\u0435\u043d\u044b \u0442\u0435\u0445\u043d\u0438\u043a\u0438.</p>';
      return '<details id="akcm-specialization"><summary>\u0421\u043f\u0435\u0446\u0438\u0430\u043b\u0438\u0437\u0430\u0446\u0438\u044f</summary><p><b>\u0414\u043e \u0442\u0440\u0451\u0445 \u0441\u043f\u0435\u0446\u0438\u0430\u043b\u0438\u0437\u0430\u0446\u0438\u0439 \u0432\u0441\u0435\u0433\u043e, \u0432\u043a\u043b\u044e\u0447\u0430\u044f \u043a\u043e\u043d\u043a\u0440\u0435\u0442\u043d\u044b\u0435 \u0442\u0435\u0445\u043d\u0438\u043a\u0438.</b> \u041d\u0438\u043d\u0434\u0437\u044e\u0446\u0443, \u0422\u0430\u0439\u0434\u0437\u044e\u0446\u0443, \u0421\u0435\u043d\u0434\u0437\u044e\u0446\u0443 \u0438 \u0422\u0435\u0445\u043d\u0438\u043a\u0438 \u0416\u0438\u0432\u043e\u0442\u043d\u044b\u0445 \u0438\u0441\u043a\u043b\u044e\u0447\u0435\u043d\u044b.</p><label>\u041f\u043e\u0438\u0441\u043a \u0441\u043f\u0435\u0446\u0438\u0430\u043b\u0438\u0437\u0430\u0446\u0438\u0438<input id="akcm-specializationSearch" placeholder="\u041d\u0430\u0447\u043d\u0438\u0442\u0435 \u0432\u0432\u043e\u0434\u0438\u0442\u044c \u043d\u0430\u0437\u0432\u0430\u043d\u0438\u0435"></label><div class="akcm-choice-list" id="akcm-specializationList">'+typeList+'</div><h4>\u0421\u043f\u0435\u0446\u0438\u0430\u043b\u0438\u0437\u0430\u0446\u0438\u044f \u043d\u0430 \u043e\u043f\u0440\u0435\u0434\u0435\u043b\u0451\u043d\u043d\u044b\u0445 \u0442\u0435\u0445\u043d\u0438\u043a\u0430\u0445</h4><label>\u041f\u043e\u0438\u0441\u043a \u0442\u0435\u0445\u043d\u0438\u043a\u0438 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0430<input id="akcm-specializationTechniqueSearch" placeholder="\u041d\u0430\u0447\u043d\u0438\u0442\u0435 \u0432\u0432\u043e\u0434\u0438\u0442\u044c \u043d\u0430\u0437\u0432\u0430\u043d\u0438\u0435"></label><div class="akcm-choice-list" id="akcm-specializationTechniqueList">'+techniqueList+'</div><p id="akcm-specializationStatus">'+(specializationCatalog.loaded?'\u041a\u0430\u0442\u0430\u043b\u043e\u0433\u0438 \u0437\u0430\u0433\u0440\u0443\u0436\u0435\u043d\u044b.':'\u041a\u0430\u0442\u0430\u043b\u043e\u0433 \u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u0441\u044f \u043f\u0440\u0438 \u043e\u0442\u043a\u0440\u044b\u0442\u0438\u0438 \u0431\u043b\u043e\u043a\u0430.')+'</p></details>';
    }
    async function preloadSpecializationCatalog(){
      if(specializationCatalog.mastersLoaded)return;
      const topics=await Promise.all([74,75,76,77,78,79].map(id=>adapter.posts(id,true)));
      const techniques=[];
      topics.forEach((posts,index)=>{const rank=RANKS[index];const master=posts[0]?.content;if(!master)return;for(const row of master.querySelectorAll('table tr')){const cells=row.querySelectorAll('td,th');if(cells.length<2)continue;const type=plain(cells[0].textContent).replace(/\u0434\u0437\u044e\u0442\u0441\u0443/gi,'\u0434\u0437\u044e\u0446\u0443').trim();if(!type)continue;for(const link of cells[1].querySelectorAll('a[href*="#p"]')){const postId=(link.getAttribute('href')||'').match(/#p(\d+)/)?.[1];const name=plain(link.textContent);if(postId&&name)techniques.push({postId,name,type,rank,url:new URL(link.getAttribute('href'),forumBase).href});}}});
      const blocked=/^(?:\u043d\u0438\u043d(?:\u0434\u0437\u044e|\u0434\u0436\u0443)\u0446\u0443|\u0442\u0430\u0439(?:\u0434\u0437\u044e|\u0434\u0436\u0443)\u0446\u0443|\u0441\u0435\u043d(?:\u0434\u0437\u044e|\u0434\u0436\u0443)\u0446\u0443|\u0442\u0435\u0445\u043d\u0438\u043a\u0438\s+\u0436\u0438\u0432\u043e\u0442\u043d\u044b\u0445)$/i;
      specializationCatalog.types=[...new Set(techniques.map(item=>item.type).filter(type=>!blocked.test(type)))].sort((a,b)=>a.localeCompare(b,'ru'));
      specializationCatalog.allTechniques=techniques;
      specializationCatalog.mastersLoaded=true;
    }
    async function loadSpecializationCatalog(){
      const target=state,container=q('#akcm-specialization');
      await preloadSpecializationCatalog();
      if(state!==target||q('#akcm-specialization')!==container)return;
      specializationCatalog.techniques=[];
      if(target.topicId){const posts=await adapter.posts(target.topicId);if(state!==target||q('#akcm-specialization')!==container)return;const second=posts[1]?.content,owned=new Set();if(second)for(const link of second.querySelectorAll('a[href*="#p"]')){const id=(link.getAttribute('href')||'').match(/#p(\d+)/)?.[1];if(id)owned.add(id);}specializationCatalog.techniques=specializationCatalog.allTechniques.filter(item=>owned.has(item.postId));}
      specializationCatalog.loaded=true;
      const oldValues=Array.from(root.querySelectorAll('.akcm-specialization-check:checked')).map(input=>input.value),oldTechniques=Array.from(root.querySelectorAll('.akcm-specialization-technique-check:checked')).map(input=>input.value);
      if(q('#akcm-specialization')){const opened=q('#akcm-specialization').open;q('#akcm-specialization').outerHTML=specializationEditor();q('#akcm-specialization').open=opened;root.querySelectorAll('.akcm-specialization-check').forEach(input=>{if(oldValues.includes(input.value))input.checked=true;});root.querySelectorAll('.akcm-specialization-technique-check').forEach(input=>{if(oldTechniques.includes(input.value))input.checked=true;});updateSpecializationChecks();}
    }
    function updateSpecializationChecks(){const inputs=Array.from(root.querySelectorAll('.akcm-specialization-check,.akcm-specialization-technique-check')),count=inputs.filter(input=>input.checked).length;inputs.forEach(input=>input.disabled=!input.checked&&count>=3);}
    function currentAdmin() {
      if(config.actor&&typeof config.actor==='object')return config.actor;
      const bad=/^(\u043f\u0440\u043e\u0444\u0438\u043b\u044c|profile|\u043b\u0438\u0447\u043d\u044b\u0435 \u0441\u043e\u043e\u0431\u0449\u0435\u043d\u0438\u044f|\u0441\u043e\u043e\u0431\u0449\u0435\u043d\u0438\u044f|\u0432\u044b\u0445\u043e\u0434|\u0432\u044b\u0439\u0442\u0438|logout|login|\u0432\u043e\u0439\u0442\u0438|\u0440\u0435\u0433\u0438\u0441\u0442\u0440\u0430\u0446\u0438\u044f|register)$/i;
      const selectors=['#pun-status a[href*="profile.php?id="]','#pun-status a[href*="/profile.php?id="]','.punbb a[href*="profile.php?id="]','a[href*="/profile.php?id="]'];
      const generic=Array.from(document.querySelectorAll(selectors.join(','))).find(node=>bad.test(node.textContent.trim()));
      const globals=[window.UserLogin,window.username,window.UserName,window.GroupUserName].map(x=>String(x||'').trim()).find(x=>x&&!bad.test(x));
      if(globals)return {name:globals,url:generic?new URL(generic.getAttribute('href')||'',location.href).href:(window.UserID?new URL('/profile.php?id='+window.UserID,location.href).href:'')};
      for(const sel of selectors)for(const node of document.querySelectorAll(sel)){
        const text=node.textContent.trim(),href=node.getAttribute('href')||'';
        if(text&&!bad.test(text))return {name:text,url:new URL(href,location.href).href};
      }
      const status=document.querySelector('#pun-status')?.textContent?.replace(/\s+/g,' ').trim()||'';
      const named=status.match(/(?:\u043a\u0430\u043a|as)\s+([^.,;]+)/i)?.[1]?.trim();
      if(named&&!bad.test(named))return {name:named,url:generic?new URL(generic.getAttribute('href')||'',location.href).href:''};
      return typeof config.actor==='string'?{name:config.actor,url:''}:{name:'',url:''};
    }
    function listDiff(title,before,after,format=x=>x.name) {
      const oldMap=new Map(before.map(x=>[stable(x),x])),newMap=new Map(after.map(x=>[stable(x),x]));
      const added=after.filter(x=>!oldMap.has(stable(x))),removed=before.filter(x=>!newMap.has(stable(x)));
      if(!added.length&&!removed.length)return '';
      return '<details open><summary>'+esc(title)+'</summary>'+(added.length?'<h4>\u0414\u043e\u0431\u0430\u0432\u043b\u0435\u043d\u043e</h4><ul>'+added.map(x=>'<li>'+titleHtml(x)+esc(format(x).slice(String(x.name||'').length))+'</li>').join('')+'</ul>':'')+(removed.length?'<h4>\u0423\u0434\u0430\u043b\u0435\u043d\u043e</h4><ul>'+removed.map(x=>'<li>'+titleHtml(x)+esc(format(x).slice(String(x.name||'').length))+'</li>').join('')+'</ul>':'')+'</details>';
    }
    function diffLayout(html){return html.replace(/<table>/g,'<div class="akcm-diff-table" role="table">').replace(/<\/table>/g,'</div>').replace(/<\/?(?:thead|tbody)>/g,'').replace(/<tr>/g,'<div class="akcm-diff-row" role="row">').replace(/<\/tr>/g,'</div>').replace(/<th>/g,'<div class="akcm-diff-cell akcm-diff-heading" role="columnheader">').replace(/<td>/g,'<div class="akcm-diff-cell" role="cell">').replace(/<\/(?:th|td)>/g,'</div>');}
    function previewDiff(old,next) {
      const events=next.history.slice(old.history.length),event=events.at(-1),parts=[],totalOld=totals(old),totalNext=totals(next);
      const push=(label,before,after)=>{if(JSON.stringify(before)!==JSON.stringify(after))parts.push('<tr><td>'+esc(label)+'</td><td>'+esc(before)+'</td><td>'+esc(after)+'</td></tr>');};
      push('\u0421\u0442\u0438\u0445\u0438\u0438',(old.elements||[]).join(', '),(next.elements||[]).join(', '));push('\u0422\u0435\u043a\u0443\u0449\u0438\u0439 \u0438\u0433\u0440\u043e\u043a',old.currentPlayerId||'\u043d\u0435 \u0443\u043a\u0430\u0437\u0430\u043d',next.currentPlayerId||'\u043d\u0435 \u0443\u043a\u0430\u0437\u0430\u043d');push('\u0412\u0435\u0440\u0441\u0438\u044f',old.revision,next.revision);push('\u0423\u0440\u043e\u0432\u0435\u043d\u044c',old.level,next.level);push('\u041a\u043e\u0448\u0435\u043b\u0451\u043a',fmt(totalOld.money)+' \u0440\u0451',fmt(totalNext.money)+' \u0440\u0451');push('\u041e\u043f\u044b\u0442',fmt(totalOld.xp)+' \u0435\u0434.',fmt(totalNext.xp)+' \u0435\u0434.');push('\u0422\u0435\u043c\u0430 \u043b\u0438\u0447\u043d\u043e\u0433\u043e \u0434\u0435\u043b\u0430',old.topicId?forumBase+'/viewtopic.php?id='+old.topicId:'\u043d\u0435 \u0443\u043a\u0430\u0437\u0430\u043d\u0430',next.topicId?forumBase+'/viewtopic.php?id='+next.topicId:'\u043d\u0435 \u0443\u043a\u0430\u0437\u0430\u043d\u0430');
      const allSlots=RANKS.map((_,i)=>events.reduce((sum,item)=>sum+(item.slots?.[i]||0),0));if(allSlots.some(Boolean))parts.push('<tr><td>\u042f\u0447\u0435\u0439\u043a\u0438 \u0442\u0435\u0445\u043d\u0438\u043a</td><td></td><td>'+esc(allSlots.map((n,i)=>n?RANKS[i]+' +'+n:'').filter(Boolean).join(', '))+'</td></tr>');
      push('\u0412\u043e\u0437\u0440\u0430\u0441\u0442',old.age??'\u043d\u0435 \u0443\u043a\u0430\u0437\u0430\u043d',next.age??'\u043d\u0435 \u0443\u043a\u0430\u0437\u0430\u043d');const jobText=j=>j.title?j.title+' \u00b7 \u0440\u0430\u043d\u0433 '+(j.rank||j.title.match(/\u0420\u0430\u043d\u0433\s+([EDCBAS])/i)?.[1]||'E')+' \u00b7 '+fmt(j.salary)+' \u0440\u0451 / \u043c\u0435\u0441\u044f\u0446':'\u041d\u0435 \u0443\u043a\u0430\u0437\u0430\u043d\u0430';push('\u0420\u0430\u0431\u043e\u0442\u044b',jobsOf(old).map(jobText).join('\n'),jobsOf(next).map(jobText).join('\n'));
      for(const change of events.flatMap(e=>e.changes||[]).filter(c=>c.field==='history'))push('\u0418\u0441\u043f\u0440\u0430\u0432\u043b\u0435\u043d\u0438\u0435 \u0438\u0441\u0442\u043e\u0440\u0438\u0438',change.before.reason+' \u00b7 '+fmt(change.before.money)+' \u0440\u0451 \u00b7 '+fmt(change.before.xp)+' \u043e\u043f\u044b\u0442\u0430',change.after.reason+' \u00b7 '+fmt(change.after.money)+' \u0440\u0451 \u00b7 '+fmt(change.after.xp)+' \u043e\u043f\u044b\u0442\u0430');
      const tables=listDiff('\u0418\u043d\u0432\u0435\u043d\u0442\u0430\u0440\u044c',old.inventory,next.inventory,x=>x.name+' \u00b7 '+(x.category||'\u041b\u0438\u0447\u043d\u044b\u0435 \u0432\u0435\u0449\u0438')+' \u00b7 '+fmt(x.quantity||0)+' '+(x.unit||'\u0448\u0442.'))+listDiff('\u041b\u0438\u0447\u043d\u043e\u0435 \u0438\u043c\u0443\u0449\u0435\u0441\u0442\u0432\u043e',old.property,next.property,x=>x.name)+listDiff('\u041c\u0438\u0441\u0441\u0438\u0438',old.missions,next.missions,x=>x.name+' \u00b7 \u0440\u0430\u043d\u0433 '+(x.rank||''))+listDiff('\u041a\u0432\u0435\u0441\u0442\u044b',old.quests,next.quests,x=>x.name+' \u00b7 '+(x.rank||''));
      const actor=event?.actor||currentAdmin();
      return '<div class="akcm-diff"><h3>\u041f\u0440\u0435\u0434\u043f\u0440\u043e\u0441\u043c\u043e\u0442\u0440 \u0438\u0437\u043c\u0435\u043d\u0435\u043d\u0438\u0439</h3><p>\u041e\u043f\u0435\u0440\u0430\u0446\u0438\u044e \u0432\u043d\u0435\u0441\u0451\u0442: <b>'+linkHtml(actorUrl(actor),actorText(actor)||'\u043d\u0435 \u043e\u043f\u0440\u0435\u0434\u0435\u043b\u0451\u043d')+'</b></p>'+(parts.length?'<table><thead><tr><th>\u041f\u043e\u043b\u0435</th><th>\u0411\u044b\u043b\u043e</th><th>\u0421\u0442\u0430\u043d\u0435\u0442</th></tr></thead><tbody>'+parts.join('')+'</tbody></table>':'<p>\u0421\u043f\u0438\u0441\u043a\u0438 \u0438 \u043e\u0441\u043d\u043e\u0432\u043d\u044b\u0435 \u043f\u043e\u043b\u044f \u043d\u0435 \u0438\u0437\u043c\u0435\u043d\u044f\u0442\u0441\u044f, \u043d\u043e \u043e\u043f\u0435\u0440\u0430\u0446\u0438\u044f \u0432\u0441\u0451 \u0440\u0430\u0432\u043d\u043e \u0434\u043e\u0431\u0430\u0432\u0438\u0442 \u0437\u0430\u043f\u0438\u0441\u044c \u0432 \u0438\u0441\u0442\u043e\u0440\u0438\u044e \u0438 \u0443\u0432\u0435\u043b\u0438\u0447\u0438\u0442 \u0432\u0435\u0440\u0441\u0438\u044e.</p>')+tables+'<details><summary>ID \u0438 \u043f\u043b\u0430\u043d \u0437\u0430\u043f\u0438\u0441\u0438</summary><ul><li>\u041f\u043e\u0441\u0442 \u0445\u0440\u0430\u043d\u0438\u043b\u0438\u0449\u0430: '+esc(selected)+' \u2014 \u0431\u0443\u0434\u0435\u0442 \u043f\u0435\u0440\u0435\u0437\u0430\u043f\u0438\u0441\u0430\u043d \u0432\u0441\u0435\u0433\u0434\u0430</li>'+(next.topicId?(next.age!==old.age?'<li>\u041f\u043e\u0441\u0442 1: '+esc(next.post1||'\u043e\u043f\u0440\u0435\u0434\u0435\u043b\u044f\u0435\u0442\u0441\u044f')+' \u2014 \u043e\u0431\u043d\u043e\u0432\u0438\u0442\u0441\u044f \u0432\u043e\u0437\u0440\u0430\u0441\u0442</li>':'')+'<li>\u041f\u043e\u0441\u0442 2: '+esc(next.post2||'\u0431\u0443\u0434\u0435\u0442 \u043e\u043f\u0440\u0435\u0434\u0435\u043b\u0451\u043d \u043f\u0440\u0438 \u043f\u0440\u0438\u043c\u0435\u043d\u0435\u043d\u0438\u0438')+' \u2014 \u0438\u0437\u043c\u0435\u043d\u0438\u0442\u0441\u044f \u043f\u0440\u0438 \u0443\u0440\u043e\u0432\u043d\u0435 \u0438\u043b\u0438 \u044f\u0447\u0435\u0439\u043a\u0430\u0445</li><li>\u041f\u043e\u0441\u0442 3: '+esc(next.post3||'\u0431\u0443\u0434\u0435\u0442 \u043e\u043f\u0440\u0435\u0434\u0435\u043b\u0451\u043d \u043f\u0440\u0438 \u043f\u0440\u0438\u043c\u0435\u043d\u0435\u043d\u0438\u0438')+' \u2014 \u0431\u0443\u0434\u0435\u0442 \u0437\u0430\u043c\u0435\u043d\u0451\u043d \u043f\u0443\u0431\u043b\u0438\u0447\u043d\u043e\u0439 \u043a\u0430\u0440\u0442\u043e\u0447\u043a\u043e\u0439</li>':'<li>\u041b\u0438\u0447\u043d\u043e\u0435 \u0434\u0435\u043b\u043e \u043d\u0435 \u0443\u043a\u0430\u0437\u0430\u043d\u043e: \u043e\u0431\u043d\u043e\u0432\u0438\u0442\u0441\u044f \u0442\u043e\u043b\u044c\u043a\u043e \u0445\u0440\u0430\u043d\u0438\u043b\u0438\u0449\u0435.</li>')+'</ul></details><details><summary>\u041f\u0443\u0431\u043b\u0438\u0447\u043d\u0430\u044f \u043a\u0430\u0440\u0442\u043e\u0447\u043a\u0430 (BBCode)</summary><pre>'+esc(card(next))+'</pre></details></div>';
    }
    function adminHistoryView(s) {
      const t=totals(s),money=s.history.filter(e=>e.money),xp=s.history.filter(e=>e.xp),date=v=>String(v||'').slice(0,10).split('-').reverse().join('.');
      const rows=list=>list.slice().reverse().map(e=>'<tr><td>'+esc(date(e.date))+'</td><td>'+linkHtml(actorUrl(e.actor),actorText(e.actor))+'</td><td>'+esc(e.reason)+'</td><td>'+esc((e.money||e.xp)>0?'+':'\u2212')+fmt(Math.abs(e.money||e.xp))+'</td></tr>').join('');
      return '<section class="akcm-admin-history"><h3>\u0418\u0441\u0442\u043e\u0440\u0438\u044f \u0438\u0437\u043c\u0435\u043d\u0435\u043d\u0438\u0439</h3><div class="akcm-grid"><div><b>\u041a\u043e\u0448\u0435\u043b\u0451\u043a:</b> '+fmt(t.money)+' \u0440\u0451</div><div><b>\u041e\u043f\u044b\u0442:</b> '+fmt(t.xp)+' \u0435\u0434.</div><div><b>\u0412\u0435\u0440\u0441\u0438\u044f:</b> '+fmt(s.revision)+'</div></div><details><summary>\u0418\u0441\u0442\u043e\u0440\u0438\u044f \u043a\u043e\u0448\u0435\u043b\u044c\u043a\u0430 \u00b7 '+money.length+' \u043e\u043f\u0435\u0440\u0430\u0446\u0438\u0439</summary><table><thead><tr><th>\u0414\u0430\u0442\u0430</th><th>\u0410\u0434\u043c\u0438\u043d</th><th>\u041e\u0441\u043d\u043e\u0432\u0430\u043d\u0438\u0435</th><th>\u0421\u0443\u043c\u043c\u0430</th></tr></thead><tbody>'+rows(money)+'</tbody></table></details><details><summary>\u0418\u0441\u0442\u043e\u0440\u0438\u044f \u043e\u043f\u044b\u0442\u0430 \u00b7 '+xp.length+' \u043e\u043f\u0435\u0440\u0430\u0446\u0438\u0439</summary><table><thead><tr><th>\u0414\u0430\u0442\u0430</th><th>\u0410\u0434\u043c\u0438\u043d</th><th>\u041e\u0441\u043d\u043e\u0432\u0430\u043d\u0438\u0435</th><th>\u041e\u043f\u044b\u0442</th></tr></thead><tbody>'+rows(xp)+'</tbody></table></details></section>';
    }
    function titleHtml(item) {let text=esc(plain(item.name)),color=String(item.name).match(/\[color=(#[0-9a-f]{3,6}|[a-z]+)\]/i)?.[1];if(color)text='<span style="color:'+esc(color)+'">'+text+'</span>';return item.url?'<a href="'+esc(cleanUrl(item.url))+'" target="_blank" rel="noopener">'+text+'</a>':text;}
    function inventoryCategories(){return [...new Set([...categories,'\u041a\u043d\u0438\u0433\u0438','\u041e\u0431\u0443\u0447\u0435\u043d\u0438\u0435',...kits.map(k=>inventoryCategory(k.category,k.title)),...(lists.inventory||[]).map(i=>i.category)].filter(c=>c&&c!=='\u041a\u043d\u0438\u0433\u0438 \u0438 \u043e\u0431\u0443\u0447\u0435\u043d\u0438\u0435'))];}
    function shopInventoryCategory(section,type,topicId,name){
      const text=plain([section,type,name].join(' ')).toLocaleLowerCase('ru').replace(/\u0451/g,'\u0435');
      if(/^\u043a\u043d\u0438\u0433\u0438 \u0438 \u043e\u0431\u0443\u0447\u0435\u043d\u0438\u0435$/i.test(section))return inventoryCategory('\u041a\u043d\u0438\u0433\u0438 \u0438 \u043e\u0431\u0443\u0447\u0435\u043d\u0438\u0435',name);
      if(/^\u043e\u0431\u0443\u0447\u0435\u043d\u0438\u0435$/i.test(section))return '\u041e\u0431\u0443\u0447\u0435\u043d\u0438\u0435';
      if(/^\u043a\u043d\u0438\u0433\u0438$/i.test(section))return '\u041a\u043d\u0438\u0433\u0438';
      if(/\u043a\u043d\u0438\u0433\S*\s+\u0431\u0438\u043d\u0433\u043e/.test(text))return '\u041a\u043d\u0438\u0433\u0438';
      if(topicId===83||/\u043c\u0435\u0434\u0438\u0446\u0438\u043d|\u043f\u0440\u0435\u043f\u0430\u0440\u0430\u0442|\u043b\u0435\u043a\u0430\u0440|\u0430\u043d\u0442\u0438\u0434\u043e\u0442|\u043f\u0440\u043e\u0442\u0438\u0432\u043e\u044f\u0434/.test(text))return '\u041c\u0435\u0434\u0438\u0446\u0438\u043d\u0441\u043a\u0438\u0439 \u043d\u0430\u0431\u043e\u0440';
      if(topicId===81||/\u043a\u0443\u043a\u043b|\u043c\u0430\u0440\u0438\u043e\u043d\u0435\u0442/.test(text))return '\u041a\u0443\u043a\u043b\u044b';
      if(/\u0430\u0440\u0442\u0435\u0444\u0430\u043a\u0442|\u043e\u0441\u043e\u0431\u0435\u043d\u043d/.test(text))return '\u0410\u0440\u0442\u0435\u0444\u0430\u043a\u0442\u044b';
      if(/\u0449\u0438\u0442/.test(text))return '\u0429\u0438\u0442\u044b';
      if(/\u0431\u0440\u043e\u043d|\u0437\u0430\u0449\u0438\u0442|\u0436\u0438\u043b\u0435\u0442|\u0434\u043e\u0441\u043f\u0435\u0445/.test(text))return '\u0411\u0440\u043e\u043d\u044f \u0438 \u0437\u0430\u0449\u0438\u0442\u0430';
      if(/\u043c\u0435\u0442\u0430\u0442\u0435\u043b\u044c\u043d/.test(text))return '\u041c\u0435\u0442\u0430\u0442\u0435\u043b\u044c\u043d\u043e\u0435';
      if(/\u0440\u0430\u0441\u0445\u043e\u0434|\u0431\u043e\u0435\u043f\u0440\u0438\u043f\u0430\u0441|\u0441\u043d\u0430\u0440\u044f\u0434|\u0441\u0442\u0440\u0435\u043b[\u0430\u044b]|\u0431\u043e\u043c\u0431|\u043f\u0435\u0447\u0430\u0442\u044c|\u0441\u0435\u043d\u0431\u043e\u043d|\u0441\u044e\u0440\u0438\u043a\u0435\u043d|\u0434\u043e\u043f\u043e\u043b\u043d\u0438\u0442\u0435\u043b\u044c\u043d\u043e\u0435 \u043e\u0440\u0443\u0436\u0438\u0435/.test(text))return '\u0420\u0430\u0441\u0445\u043e\u0434\u043d\u0438\u043a\u0438';
      if(/\u043e\u0440\u0443\u0436|\u0432\u043e\u043e\u0440\u0443\u0436|\u043a\u043b\u0438\u043d|\u043c\u0435\u0447|\u043a\u0430\u0442\u0430\u043d|\u043b\u0443\u043a|\u0430\u0440\u0431\u0430\u043b\u0435\u0442|\u043a\u043e\u043f\u044c\u0435|\u043f\u043e\u0441\u043e\u0445/.test(text))return '\u041e\u0440\u0443\u0436\u0438\u0435';
      return '\u041b\u0438\u0447\u043d\u044b\u0435 \u0432\u0435\u0449\u0438';
    }
    function parseShopCatalogPost(post,source){
      const result=[],content=post.content,postUrl=forumBase+'/viewtopic.php?id='+source.id+'#p'+post.id;
      for(const box of content.querySelectorAll('.spoiler-box')){
        const heading=box.querySelector(':scope > div:first-child,.spoiler-title');
        const section=plain(heading?.textContent).replace(/^\u0441\u0442\u0430\u043d\u0434\u0430\u0440\u0442\u043d(?:\u044b\u0439|\u0430\u044f|\u043e\u0435|\u044b\u0435)\s+/i,'').replace(/^[\u2726\u25c6\u25c8]+\s*/,'');
        if(!section||/\u0448\u0430\u0431\u043b\u043e\u043d|\u043f\u0440\u0438\u043c\u0435\u0440|\u043e\u0431\u0440\u0430\u0437\u0435\u0446|\u043a\u043e\u0434 \u0434\u043b\u044f \u0432\u0441\u0442\u0430\u0432\u043a\u0438|\u043e\u0444\u043e\u0440\u043c\u043b\u0435\u043d\u0438\u0435|\u043d\u0430\u0432\u0438\u0433\u0430\u0446\u0438\u044f|\u0441\u043e\u0434\u0435\u0440\u0436\u0430\u043d\u0438\u0435/i.test(section))continue;
        for(const table of box.querySelectorAll('table')){
          if(table.closest('.spoiler-box')!==box)continue;
          if(!table.rows||table.rows.length<2)continue;
          const headers=Array.from(table.rows[0].cells,cell=>plain(cell.textContent));
          let nameIndex=headers.findIndex(header=>/^\u043d\u0430\u0437\u0432\u0430\u043d/i.test(header));
          const priceIndex=headers.findIndex(header=>/\u0441\u0442\u043e\u0438\u043c/i.test(header));
          const puppetTemplate=source.id===81&&/\u043c\u0430\u0440\u0438\u043e\u043d\u0435\u0442/i.test(section)&&headers.some(header=>/^\u0440\u0430\u043d\u0433$/i.test(header));
          if((nameIndex<0&&!puppetTemplate)||(priceIndex<0&&source.id!==82))continue;
          if(nameIndex<0)nameIndex=headers.findIndex(header=>/^\u0440\u0430\u043d\u0433$/i.test(header));
          const typeIndex=headers.findIndex(header=>/^\u0442\u0438\u043f$/i.test(header)),descriptionIndex=headers.findIndex(header=>/^\u043e\u043f\u0438\u0441\u0430\u043d\u0438\u0435$/i.test(header));
          Array.from(table.rows).slice(1).forEach((row,index)=>{
            if(!row.cells[nameIndex])return;
            const name=puppetTemplate?'\u0421\u0442\u0430\u043d\u0434\u0430\u0440\u0442\u043d\u0430\u044f \u043c\u0430\u0440\u0438\u043e\u043d\u0435\u0442\u043a\u0430 '+plain(row.cells[nameIndex].textContent)+'-\u0440\u0430\u043d\u0433\u0430':plain(row.cells[nameIndex].textContent);
            if(!name||name==='-')return;
            const activityIndex=headers.findIndex(header=>/^\u0430\u043a\u0442\u0438\u0432\u043d\u043e\u0441\u0442\u044c$/i.test(header));
            if(activityIndex>=0&&/^\u043d\u0435\u0442$/i.test(plain(row.cells[activityIndex]?.textContent)))return;
            const type=typeIndex>=0&&row.cells[typeIndex]?plain(row.cells[typeIndex].textContent):'';
            const note=descriptionIndex>=0&&row.cells[descriptionIndex]?plain(row.cells[descriptionIndex].textContent):'';
            const link=row.cells[nameIndex].querySelector('a[href]');
            result.push({id:'shop-'+source.id+'-'+post.id+'-'+index+'-'+result.length,name,category:shopInventoryCategory(section,type,source.id,name),shopCategory:section,type,note,url:link?new URL(link.getAttribute('href'),postUrl).href:postUrl});
          });
        }
      }
      if(source.id===82){
        for(const table of content.querySelectorAll('table')){
          const title=plain(table.previousElementSibling?.textContent);
          if(!/^(?:\u0430\u0440\u0442\u0435\u0444\u0430\u043a\u0442\u043d(?:\u043e\u0435|\u0430\u044f|\u044b\u0439|\u044b\u0435)\s|\u0430\u0440\u0442\u0435\u0444\u0430\u043a\u0442\u044b$)/i.test(title))continue;
          for(const link of table.querySelectorAll('a[href]')){
            const url=new URL(link.getAttribute('href'),postUrl),name=plain(link.textContent);
            if(!name||url.origin!==new URL(postUrl).origin||url.pathname!=='/viewtopic.php'||!/^#p\d+$/.test(url.hash))continue;
            const type=plain(link.closest('tr')?.cells[0]?.textContent);
            result.push({id:'artifact-'+url.hash.slice(2),name,category:'\u0410\u0440\u0442\u0435\u0444\u0430\u043a\u0442\u044b',shopCategory:title,type,note:'',url:url.href});
          }
        }
      }
      return result;
    }
    function renderShopCatalog(){
      const picker=q('#akcm-shopItem'),category=q('#akcm-shopCategory');if(!picker||!category)return;
      const chosen=category.value,allCategories=[...new Set(shopCatalog.items.map(item=>item.shopCategory).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ru'));
      category.innerHTML='<option value="">\u0412\u0441\u0435 \u043a\u0430\u0442\u0435\u0433\u043e\u0440\u0438\u0438</option>'+allCategories.map(value=>'<option'+(value===chosen?' selected':'')+'>'+esc(value)+'</option>').join('');
      const search=plain(val('shopSearch')).toLocaleLowerCase('ru');
      const visible=shopCatalog.items.filter(item=>(!category.value||item.shopCategory===category.value)&&(!search||plain(item.name+' '+item.type+' '+item.shopCategory).toLocaleLowerCase('ru').includes(search)));
      const selected=picker.value;picker.innerHTML='<option value="">\u0412\u044b\u0431\u0435\u0440\u0438\u0442\u0435 \u043f\u0440\u0435\u0434\u043c\u0435\u0442</option>'+visible.map(item=>'<option value="'+esc(item.id)+'"'+(item.id===selected?' selected':'')+'>'+esc(item.name+' \u00b7 '+item.shopCategory+(item.type?' \u00b7 '+item.type:''))+'</option>').join('');
    }
    async function loadShopCatalog(){
      if(shopCatalog.loaded)return shopCatalog.items;if(shopCatalog.promise)return shopCatalog.promise;
      const status=q('#akcm-shopStatus');if(status)status.textContent='\u0417\u0430\u0433\u0440\u0443\u0437\u043a\u0430 \u043a\u0430\u0442\u0430\u043b\u043e\u0433\u0430 \u043c\u0430\u0433\u0430\u0437\u0438\u043d\u0430\u2026';
      shopCatalog.promise=Promise.all([{id:82},{id:83},{id:81},{id:515}].map(async source=>(await adapter.posts(source.id)).flatMap(post=>parseShopCatalogPost(post,source)))).then(groups=>{
        const unique=new Map();groups.flat().forEach(item=>unique.set(plain(item.category+'|'+item.name+'|'+item.url).toLocaleLowerCase('ru'),item));
        shopCatalog.items=[...unique.values()].sort((a,b)=>a.name.localeCompare(b.name,'ru'));shopCatalog.loaded=true;renderShopCatalog();if(status)status.textContent='\u0414\u043e\u0441\u0442\u0443\u043f\u043d\u043e \u043f\u0440\u0435\u0434\u043c\u0435\u0442\u043e\u0432: '+shopCatalog.items.length+'.';return shopCatalog.items;
      }).catch(error=>{if(status)status.textContent='\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u044c \u043c\u0430\u0433\u0430\u0437\u0438\u043d: '+error.message;throw error;}).finally(()=>{shopCatalog.promise=null;});
      return shopCatalog.promise;
    }
    function addShopItem(){
      const item=shopCatalog.items.find(candidate=>candidate.id===val('shopItem'));if(!item)throw Error('\u0412\u044b\u0431\u0435\u0440\u0438\u0442\u0435 \u043f\u0440\u0435\u0434\u043c\u0435\u0442 \u0438\u0437 \u043c\u0430\u0433\u0430\u0437\u0438\u043d\u0430.');
      const quantity=num(val('shopQuantity'),'\u043a\u043e\u043b\u0438\u0447\u0435\u0441\u0442\u0432\u043e',1),unit='\u0448\u0442.';
      const existing=lists.inventory.find(entry=>itemKey(entry.name)===itemKey(item.name)&&String(entry.unit||'\u0448\u0442.')===unit&&(item.category!=='\u0410\u0440\u0442\u0435\u0444\u0430\u043a\u0442\u044b'||entry.url===item.url));
      if(existing){existing.quantity=num(existing.quantity+quantity,'\u043a\u043e\u043b\u0438\u0447\u0435\u0441\u0442\u0432\u043e \u043f\u0440\u0435\u0434\u043c\u0435\u0442\u0430');existing.category=item.category;existing.note=item.note||existing.note||'';existing.url=item.url||existing.url||'';}
      else lists.inventory.push({name:item.name,quantity,unit,category:item.category,note:item.note||'',url:item.url||''});
      drawList('inventory');q('#akcm-shopQuantity').value=1;message('\u0414\u043e\u0431\u0430\u0432\u043b\u0435\u043d\u043e \u0438\u0437 \u043c\u0430\u0433\u0430\u0437\u0438\u043d\u0430: '+item.name+' \u00b7 '+item.category+'.');draftOp=null;
    }
    function applyKit(id){
      const kit=kits.find(k=>String(k.id)===String(id));if(!kit)throw Error('\u0412\u044b\u0431\u0435\u0440\u0438\u0442\u0435 \u043d\u0430\u0431\u043e\u0440.');
      for(const row of kit.items||[]){
        const item=Array.isArray(row)?{name:row[0],quantity:row[1],unit:row[2]||'\u0448\u0442.'}:row;
        if(!item.name)continue;
        const category=inventoryCategory(kit.category||kit.title,item.name);
        const unit=item.unit||'\u0448\u0442.',quantity=num(item.quantity||1,'\u043a\u043e\u043b\u0438\u0447\u0435\u0441\u0442\u0432\u043e \u043f\u0440\u0435\u0434\u043c\u0435\u0442\u0430');
        const existing=lists.inventory.find(i=>itemKey(i.name)===itemKey(item.name)&&String(i.unit||'\u0448\u0442.')===String(unit));
        if(existing){existing.quantity=num(existing.quantity+quantity,'\u043a\u043e\u043b\u0438\u0447\u0435\u0441\u0442\u0432\u043e \u043f\u0440\u0435\u0434\u043c\u0435\u0442\u0430');if(!existing.category)existing.category=category;}
        else lists.inventory.push({name:item.name,quantity,unit,category,note:item.note||''});
      }
      drawList('inventory');
      message('\u041d\u0430\u0431\u043e\u0440 \u0434\u043e\u0431\u0430\u0432\u043b\u0435\u043d: '+kit.title+'. \u041e\u0434\u0438\u043d\u0430\u043a\u043e\u0432\u044b\u0435 \u043f\u0440\u0435\u0434\u043c\u0435\u0442\u044b \u0441\u0443\u043c\u043c\u0438\u0440\u043e\u0432\u0430\u043d\u044b.');
    }
    function drawKitDescription(){const box=q('#akcm-kit-description'),kit=kits.find(k=>String(k.id)===String(val('kit')));if(box)box.textContent=plain(kit?.description||'');}
    function toggleCustomCategory(box){const select=box.querySelector('[data-key="category"]'),custom=box.querySelector('[data-custom-category]');if(custom)custom.hidden=!select||select.value!=='__custom__';}
    function drawList(key) {
      if(key==='inventory'){const filter=q('#akcm-filter'),chosen=filter.value;filter.innerHTML='<option value="">\u0412\u0441\u0435 \u043a\u0430\u0442\u0435\u0433\u043e\u0440\u0438\u0438</option>'+inventoryCategories().map(c=>'<option value="'+esc(c)+'">'+esc(c)+'</option>').join('');filter.value=chosen;}
      q('[data-list="'+key+'"]').innerHTML=(lists[key]||[]).map((item,index)=>{
        if(key==='inventory'&&((val('filter')&&item.category!==val('filter'))||!plain(item.name).toLowerCase().includes(val('search').toLowerCase())))return '';
        return '<article class="akcm-record"><div><strong>'+titleHtml(item)+'</strong><p>'+esc(key==='inventory'?(item.category||'\u041b\u0438\u0447\u043d\u044b\u0435 \u0432\u0435\u0449\u0438')+' \u00b7 '+fmt(item.quantity)+' '+(item.unit||'\u0448\u0442.'):(item.rank?'\u0420\u0430\u043d\u0433 '+item.rank:''))+'</p><p>'+esc(item.note||'')+'</p></div><div><button type="button" data-edit="'+key+'" data-index="'+index+'" aria-label="\u0420\u0435\u0434\u0430\u043a\u0442\u0438\u0440\u043e\u0432\u0430\u0442\u044c">\u270e</button> <button type="button" data-delete="'+key+'" data-index="'+index+'" aria-label="\u0423\u0434\u0430\u043b\u0438\u0442\u044c">\u00d7</button></div></article>';
      }).join('')||'<p>\u041d\u0435\u0442 \u0437\u0430\u043f\u0438\u0441\u0435\u0439.</p>';
    }
    function addRow(key,item={},index=-1) {
      const box=q('[data-form="'+key+'"]');box.dataset.index=index;
      box.innerHTML='<div class="akcm-entry"><h4>'+(index<0?'\u0414\u043e\u0431\u0430\u0432\u043b\u0435\u043d\u0438\u0435':'\u0420\u0435\u0434\u0430\u043a\u0442\u0438\u0440\u043e\u0432\u0430\u043d\u0438\u0435')+'</h4><div class="akcm-grid">'+columns[key].map(([k,label])=>{
        const value=item[k]??(k==='quantity'?1:k==='unit'?'\u0448\u0442.':'');
        if(k==='category'||k==='rank'){const options=k==='rank'?RANKS.slice(0,6):inventoryCategories().concat(value&&!inventoryCategories().includes(value)?[value]:[]);return '<label>'+label+'<select data-key="'+k+'">'+options.map(v=>'<option'+(v===value?' selected':'')+'>'+esc(v)+'</option>').join('')+(k==='category'?'<option value="__custom__">\u0414\u0440\u0443\u0433\u0430\u044f \u043a\u0430\u0442\u0435\u0433\u043e\u0440\u0438\u044f\u2026</option>':'')+'</select></label>'+(k==='category'?'<label data-custom-category hidden>\u041d\u043e\u0432\u0430\u044f \u043a\u0430\u0442\u0435\u0433\u043e\u0440\u0438\u044f<input data-key="customCategory" value=""></label>':'');}
        return '<label'+(k==='url'&&key==='inventory'?' data-artifact-link':'')+'>'+label+'<input data-key="'+k+'" value="'+esc(value)+'"'+(k==='quantity'?' type="number" min="0"':k==='url'?' type="url" placeholder="https://\u2026"':'')+'>'+(k==='url'&&key==='inventory'?'<button type="button" data-load-artifact>\u041f\u043e\u043b\u0443\u0447\u0438\u0442\u044c \u043d\u0430\u0437\u0432\u0430\u043d\u0438\u0435 \u0438 \u0446\u0432\u0435\u0442</button>':'')+'</label>';
      }).join('')+'</div><button type="button" data-save-row="'+key+'">\u0421\u043e\u0445\u0440\u0430\u043d\u0438\u0442\u044c \u0437\u0430\u043f\u0438\u0441\u044c \u0432 \u0447\u0435\u0440\u043d\u043e\u0432\u0438\u043a</button> <button type="button" data-cancel-row="'+key+'">\u041e\u0442\u043c\u0435\u043d\u0430</button></div>';
      box.dataset.loadedUrl=item.url||'';toggleArtifact(box);toggleCustomCategory(box);box.scrollIntoView({block:'nearest',behavior:'smooth'});
    }
    function toggleArtifact(box){const category=box.querySelector('[data-key="category"]');if(!category)return;const artifact=/\u0430\u0440\u0442\u0435\u0444\u0430\u043a\u0442/i.test(category.value);box.querySelectorAll('[data-key]').forEach(input=>{if(input.dataset.key==='customCategory')return;input.closest('label').hidden=artifact&&!['url','category'].includes(input.dataset.key);});const load=box.querySelector('[data-load-artifact]');if(load){load.hidden=!artifact;box.querySelector('.akcm-entry').insertBefore(load,box.querySelector('[data-save-row]'));}toggleCustomCategory(box);}
    function render() {
      const disabled=state.pending?'disabled':'';
      const archive=adapter.archiveEnabled?'</fieldset>'+'<details class="akcm-archive"><summary>\u0425\u0440\u043e\u043d\u0438\u043a\u0430 \u0448\u0438\u043d\u043e\u0431\u0438</summary><div class="akcm-toolbar"><button type="button" data-action="archive-read">\u041f\u043e\u043a\u0430\u0437\u0430\u0442\u044c \u0445\u0440\u043e\u043d\u0438\u043a\u0443</button><button type="button" data-action="archive-current">\u0421\u043d\u044f\u0442\u044c \u0442\u0435\u0445\u043d\u0438\u0447\u0435\u0441\u043a\u0443\u044e \u0447\u0430\u0441\u0442\u044c</button><button type="button" data-action="archive-migrate" '+(state.pending?'disabled':'')+'>\u041c\u0438\u0433\u0440\u0438\u0440\u043e\u0432\u0430\u0442\u044c \u0432 \u0411\u0414</button><button type="button" data-action="archive-publish" '+(state.pending||!state.topicId?'disabled':'')+'>\u041e\u043f\u0443\u0431\u043b\u0438\u043a\u043e\u0432\u0430\u0442\u044c \u0442\u0440\u0435\u0442\u0438\u0439 \u043f\u043e\u0441\u0442 \u0438\u0437 \u0411\u0414</button></div><details><summary>\u0414\u043e\u0431\u0430\u0432\u0438\u0442\u044c \u043f\u0440\u043e\u0448\u043b\u0443\u044e \u0432\u0435\u0440\u0441\u0438\u044e</summary>'+field('archive-date','\u0414\u0430\u0442\u0430 \u0438 \u0432\u0440\u0435\u043c\u044f \u0441\u0442\u0430\u0440\u043e\u0439 \u0432\u0435\u0440\u0441\u0438\u0438','','datetime-local')+area('archive-raw','BBCode \u0432\u0442\u043e\u0440\u043e\u0433\u043e \u043f\u043e\u0441\u0442\u0430')+'<button type="button" data-action="archive-import">\u0414\u043e\u0431\u0430\u0432\u0438\u0442\u044c \u0432 \u0445\u0440\u043e\u043d\u0438\u043a\u0443</button></details><p id="akcm-archive-status" aria-live="polite"></p><div id="akcm-archive-timeline" class="akcm-archive-timeline"></div></details>'+'<fieldset '+disabled+'>':'';
      const t=totals(state);draftOp=null;operationQueue=[];lists=Object.fromEntries(Object.keys(columns).map(k=>[k,clone(state[k])]));historyEdits=[];purchase=null;jobs=clone(jobsOf(state));
      q('#akcm-editor').innerHTML='<div class="akcm-metrics"><div><small>\u041e\u041f\u042b\u0422</small><strong>'+fmt(t.xp)+'</strong></div><div><small>\u041a\u041e\u0428\u0415\u041b\u0401\u041a \u00b7 \u0420\u0401</small><strong>'+fmt(t.money)+'</strong></div></div>'+(state.pending?'<p class="error">\u041e\u043f\u0435\u0440\u0430\u0446\u0438\u044f \u0437\u0430\u043f\u0438\u0441\u0430\u043d\u0430. \u0422\u0440\u0435\u0431\u0443\u0435\u0442\u0441\u044f \u0437\u0430\u0432\u0435\u0440\u0448\u0438\u0442\u044c \u043e\u0431\u043d\u043e\u0432\u043b\u0435\u043d\u0438\u0435 \u043b\u0438\u0447\u043d\u043e\u0433\u043e \u0434\u0435\u043b\u0430.</p><button type="button" data-action="sync">\u041f\u043e\u0432\u0442\u043e\u0440\u0438\u0442\u044c \u0441\u0438\u043d\u0445\u0440\u043e\u043d\u0438\u0437\u0430\u0446\u0438\u044e</button>':'')+
        '<fieldset '+disabled+'><section><h3>\u0422\u0435\u0445\u043d\u0438\u0447\u0435\u0441\u043a\u0430\u044f \u0438\u043d\u0444\u043e\u0440\u043c\u0430\u0446\u0438\u044f</h3><div class="akcm-grid">'+field('name','\u0418\u043c\u044f',state.name)+field('currentPlayerId','\u0422\u0435\u043a\u0443\u0449\u0438\u0439 \u0438\u0433\u0440\u043e\u043a (ID \u043f\u0440\u043e\u0444\u0438\u043b\u044f)',state.currentPlayerId||'','number')+field('topicUrl','\u0421\u0441\u044b\u043b\u043a\u0430 \u043d\u0430 \u0442\u0435\u043c\u0443 \u043b\u0438\u0447\u043d\u043e\u0433\u043e \u0434\u0435\u043b\u0430 (\u043d\u0435\u043e\u0431\u044f\u0437\u0430\u0442\u0435\u043b\u044c\u043d\u043e)',state.topicId?forumBase+'/viewtopic.php?id='+state.topicId:'','url')+'</div><details><summary>ID \u043f\u043e\u0441\u0442\u043e\u0432 \u043b\u0438\u0447\u043d\u043e\u0433\u043e \u0434\u0435\u043b\u0430</summary><div class="akcm-grid">'+field('post2','ID \u043f\u043e\u0441\u0442\u0430 2 (\u043e\u043f\u0440\u0435\u0434\u0435\u043b\u044f\u0435\u0442\u0441\u044f \u0430\u0432\u0442\u043e\u043c\u0430\u0442\u0438\u0447\u0435\u0441\u043a\u0438)',state.post2)+field('post3','ID \u043f\u043e\u0441\u0442\u0430 3 (\u043e\u043f\u0440\u0435\u0434\u0435\u043b\u044f\u0435\u0442\u0441\u044f \u0430\u0432\u0442\u043e\u043c\u0430\u0442\u0438\u0447\u0435\u0441\u043a\u0438)',state.post3)+'</div></details>'+area('details','\u041f\u0443\u0431\u043b\u0438\u0447\u043d\u044b\u0435 \u0441\u0432\u0435\u0434\u0435\u043d\u0438\u044f',state.details)+specializationEditor()+'<section><h3>\u0421\u0442\u0438\u0445\u0438\u0438</h3><p>'+esc((state.elements||[]).join(', ')||'\u041d\u0435 \u0443\u043a\u0430\u0437\u0430\u043d\u044b')+'</p><label><input type="checkbox" id="akcm-refreshElements"> \u041e\u0431\u043d\u043e\u0432\u0438\u0442\u044c \u0441\u0442\u0438\u0445\u0438\u0438 \u0438\u0437 \u0432\u0442\u043e\u0440\u043e\u0433\u043e \u043f\u043e\u0441\u0442\u0430 \u041b\u0414 \u043f\u0440\u0438 \u043f\u0440\u0438\u043c\u0435\u043d\u0435\u043d\u0438\u0438</label></section>'+area('privateNotes','\u0417\u0430\u043c\u0435\u0442\u043a\u0438 \u0442\u043e\u043b\u044c\u043a\u043e \u0434\u043b\u044f \u0430\u0434\u043c\u0438\u043d\u0438\u0441\u0442\u0440\u0430\u0446\u0438\u0438',state.privateNotes)+'</section>'+adminHistoryView(state)+archive+
        (!state.revision&&!databaseRecord?'<section><h3>\u041f\u0435\u0440\u0432\u043e\u043d\u0430\u0447\u0430\u043b\u044c\u043d\u044b\u0439 \u043f\u0435\u0440\u0435\u043d\u043e\u0441</h3><p>\u041e\u0441\u0442\u0430\u0442\u043a\u0438 \u0431\u0435\u0440\u0443\u0442\u0441\u044f \u0438\u0437 \u0437\u0430\u0433\u0440\u0443\u0436\u0435\u043d\u043d\u043e\u0439 \u0432\u0435\u0440\u0441\u0438\u0438 0. \u0421\u0442\u0430\u0440\u044b\u0435 \u043d\u0430\u0433\u0440\u0430\u0434\u044b \u043f\u043e\u0432\u0442\u043e\u0440\u043d\u043e \u043d\u0435 \u043d\u0430\u0447\u0438\u0441\u043b\u044f\u044e\u0442\u0441\u044f. \u041f\u043e\u043b\u044f \u043d\u0438\u0436\u0435 \u043d\u0443\u0436\u043d\u044b \u0442\u043e\u043b\u044c\u043a\u043e \u0434\u043b\u044f \u0440\u0443\u0447\u043d\u043e\u0439 \u0437\u0430\u043c\u0435\u043d\u044b \u0438\u0441\u0445\u043e\u0434\u043d\u043e\u0433\u043e \u043e\u0441\u0442\u0430\u0442\u043a\u0430.</p><label><input type="checkbox" id="akcm-overrideOpening"> \u0418\u0437\u043c\u0435\u043d\u0438\u0442\u044c \u0438\u0441\u0445\u043e\u0434\u043d\u044b\u0435 \u043e\u0441\u0442\u0430\u0442\u043a\u0438 \u0432\u0440\u0443\u0447\u043d\u0443\u044e</label><div class="akcm-grid">'+field('openingMoney','\u0422\u0435\u043a\u0443\u0449\u0438\u0435 \u0434\u0435\u043d\u044c\u0433\u0438',state.opening.money,'number')+field('openingXp','\u0422\u0435\u043a\u0443\u0449\u0438\u0439 \u043e\u043f\u044b\u0442',state.opening.xp,'number')+'</div><label><input type="checkbox" id="akcm-migrated"> \u042f \u043f\u0440\u043e\u0432\u0435\u0440\u0438\u043b \u043e\u0441\u0442\u0430\u0442\u043a\u0438 \u0438 \u043f\u0435\u0440\u0435\u043d\u0451\u0441 \u0441\u043f\u0438\u0441\u043a\u0438 \u0438\u0437 \u0441\u0442\u0430\u0440\u043e\u0433\u043e \u043f\u043e\u0441\u0442\u0430</label><details><summary>\u0418\u0441\u0445\u043e\u0434\u043d\u044b\u0439 \u043f\u043e\u0441\u0442 (\u0430\u0440\u0445\u0438\u0432)</summary><pre>'+esc(state.legacy||'\u041d\u043e\u0432\u044b\u0439 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436')+'</pre></details></section>':'')+
        '<section id="akcm-operations"><h3>\u041e\u043f\u0435\u0440\u0430\u0446\u0438\u0438</h3>'+area('reason','\u041e\u0441\u043d\u043e\u0432\u0430\u043d\u0438\u0435 / \u0441\u0441\u044b\u043b\u043a\u0430 \u043d\u0430 \u044d\u043f\u0438\u0437\u043e\u0434')+field('operationUrl','\u0421\u0441\u044b\u043b\u043a\u0430 \u043a \u043e\u043f\u0435\u0440\u0430\u0446\u0438\u0438','','url')+'<div class="akcm-operation-list"><div class="akcm-operation-card">'+field('money','\u0414\u0435\u043d\u044c\u0433\u0438: + \u043d\u0430\u0447\u0438\u0441\u043b\u0438\u0442\u044c / \u2212 \u0441\u043f\u0438\u0441\u0430\u0442\u044c',0,'number')+'<button type="button" data-confirm-operation="money">\u041f\u043e\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u044c \u043e\u043f\u0435\u0440\u0430\u0446\u0438\u044e \u0441 \u0434\u0435\u043d\u044c\u0433\u0430\u043c\u0438</button></div><div class="akcm-operation-card">'+field('xp','\u041e\u043f\u044b\u0442: + \u043d\u0430\u0447\u0438\u0441\u043b\u0438\u0442\u044c / \u2212 \u0441\u043f\u0438\u0441\u0430\u0442\u044c',0,'number')+'<button type="button" data-confirm-operation="xp">\u041f\u043e\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u044c \u043e\u043f\u0435\u0440\u0430\u0446\u0438\u044e \u0441 \u043e\u043f\u044b\u0442\u043e\u043c</button></div><div class="akcm-operation-card"><div><h4>\u041f\u043e\u0432\u044b\u0448\u0435\u043d\u0438\u0435 \u0443\u0440\u043e\u0432\u043d\u044f \u0437\u0430 \u043e\u043f\u044b\u0442</h4>'+field('levelFrom','\u0421 \u0443\u0440\u043e\u0432\u043d\u044f','','number')+field('levelTo','\u0414\u043e \u0443\u0440\u043e\u0432\u043d\u044f','','number')+field('levelNote','\u0414\u043e\u043f\u043e\u043b\u043d\u0438\u0442\u0435\u043b\u044c\u043d\u044b\u0439 \u043a\u043e\u043c\u043c\u0435\u043d\u0442\u0430\u0440\u0438\u0439 (\u043d\u0435\u043e\u0431\u044f\u0437\u0430\u0442\u0435\u043b\u044c\u043d\u043e)')+'<p id="akcm-level-cost" aria-live="polite">\u0423\u043a\u0430\u0436\u0438\u0442\u0435 \u0443\u0440\u043e\u0432\u043d\u0438 \u043e\u0442 1 \u0434\u043e 20.</p></div><button type="button" data-confirm-level>\u041f\u043e\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u044c \u0441\u043f\u0438\u0441\u0430\u043d\u0438\u0435 \u043e\u043f\u044b\u0442\u0430</button></div></div><h4>\u041a\u0443\u043f\u0438\u0442\u044c \u044f\u0447\u0435\u0439\u043a\u0438 \u0442\u0435\u0445\u043d\u0438\u043a \u0437\u0430 \u043e\u043f\u044b\u0442</h4><div class="akcm-slots">'+RANKS.slice(0,6).map(r=>field('slot'+r,r+' \u00b7 '+SLOT_PRICES[r]+' \u043e\u043f\u044b\u0442\u0430',0,'number')).join('')+'</div><p id="akcm-slot-cost">\u041a \u0441\u043f\u0438\u0441\u0430\u043d\u0438\u044e: 0 \u043e\u043f\u044b\u0442\u0430</p><button type="button" data-confirm-slots>\u041f\u043e\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u044c \u043f\u043e\u043a\u0443\u043f\u043a\u0443 \u044f\u0447\u0435\u0435\u043a</button><div id="akcm-operation-queue"></div></section>'+
        '<section><h3>\u0420\u0430\u0431\u043e\u0442\u0430 \u0438 \u0437\u0430\u0440\u043f\u043b\u0430\u0442\u0430</h3><div class="akcm-grid">'+field('job','\u0414\u043e\u043b\u0436\u043d\u043e\u0441\u0442\u044c',state.job.title)+field('salary','\u0421\u0442\u0430\u0432\u043a\u0430 \u0437\u0430 \u043c\u0435\u0441\u044f\u0446, \u0440\u0451',state.job.salary,'number')+field('months','\u0414\u043e\u0431\u0430\u0432\u0438\u0442\u044c \u0437\u0430\u0440\u043f\u043b\u0430\u0442\u0443 \u0437\u0430 \u043c\u0435\u0441\u044f\u0446\u0435\u0432',0,'number')+field('period','\u041f\u0435\u0440\u0438\u043e\u0434 (\u043d\u0430\u043f\u0440\u0438\u043c\u0435\u0440: \u0441\u044e\u0436\u0435\u0442\u043d\u044b\u0435 01\u201303, 999 \u0433\u043e\u0434)')+'</div></section>'+
        Object.entries(columns).map(([k,c])=>table(k,{inventory:'\u0418\u043d\u0432\u0435\u043d\u0442\u0430\u0440\u044c',property:'\u041b\u0438\u0447\u043d\u043e\u0435 \u0438\u043c\u0443\u0449\u0435\u0441\u0442\u0432\u043e',missions:'\u0412\u044b\u043f\u043e\u043b\u043d\u0435\u043d\u043d\u044b\u0435 \u043c\u0438\u0441\u0441\u0438\u0438',quests:'\u0412\u044b\u043f\u043e\u043b\u043d\u0435\u043d\u043d\u044b\u0435 \u043a\u0432\u0435\u0441\u0442\u044b'}[k],c)).join('')+
        '<p>\u0414\u043e\u0431\u0430\u0432\u043b\u0435\u043d\u0438\u0435 \u0437\u0430\u043f\u0438\u0441\u0438 \u043e \u043c\u0438\u0441\u0441\u0438\u0438 \u0438\u043b\u0438 \u043a\u0432\u0435\u0441\u0442\u0435 \u0441\u0430\u043c\u043e \u043f\u043e \u0441\u0435\u0431\u0435 \u043d\u0435 \u043d\u0430\u0447\u0438\u0441\u043b\u044f\u0435\u0442 \u043d\u0430\u0433\u0440\u0430\u0434\u0443. \u0412\u043d\u0435\u0441\u0438\u0442\u0435 \u043d\u0430\u0433\u0440\u0430\u0434\u0443 \u0432 \u043f\u043e\u043b\u044f \u0434\u0435\u043d\u0435\u0433 \u0438 \u043e\u043f\u044b\u0442\u0430 \u0432\u044b\u0448\u0435: \u043e\u043d\u0430 \u043f\u043e\u043f\u0430\u0434\u0451\u0442 \u0432 \u043e\u0434\u043d\u0443 \u043e\u043f\u0435\u0440\u0430\u0446\u0438\u044e.</p><div class="akcm-toolbar"><button type="button" data-action="preview">\u041f\u0440\u0435\u0434\u043f\u0440\u043e\u0441\u043c\u043e\u0442\u0440 \u0438\u0437\u043c\u0435\u043d\u0435\u043d\u0438\u0439</button><button type="button" data-action="apply" class="akcm-primary">\u041f\u0440\u0438\u043c\u0435\u043d\u0438\u0442\u044c</button><button type="button" data-action="export">\u0421\u043a\u0430\u0447\u0430\u0442\u044c \u0440\u0435\u0437\u0435\u0440\u0432\u043d\u0443\u044e \u043a\u043e\u043f\u0438\u044e</button></div><p role="status" id="akcm-action-status"></p></fieldset><div id="akcm-preview"></div>';
      for(const key of Object.keys(columns))drawList(key);
      enhance();
      technicalSnapshot=null;firstSnapshot=null;
      const editor=q('#akcm-editor'), main=document.createElement('div');main.id='akcm-main-tab';
      while(editor.firstChild)main.appendChild(editor.firstChild);editor.appendChild(main);
      if(adapter.archiveEnabled){
        showArchive().catch(error=>{const status=q('#akcm-archive-status');if(status)status.textContent=error.message;});
      }
      drawKitDescription();
      loadShopCatalog().catch(()=>{});

    }
    function enhance() {
      const input=q('#akcm-topicUrl'),label=input.parentElement;label.hidden=true;
      if(q('#akcm-overrideOpening')){const syncOpening=()=>['openingMoney','openingXp'].forEach(id=>q('#akcm-'+id).disabled=!q('#akcm-overrideOpening').checked);q('#akcm-overrideOpening').addEventListener('change',syncOpening);syncOpening();}
      label.insertAdjacentHTML('beforebegin','<div id="akcm-topic-link">'+linkHtml(input.value,'\u041b\u0438\u0447\u043d\u043e\u0435 \u0434\u0435\u043b\u043e \u2197')+' <button type="button" data-action="edit-topic" aria-label="\u0418\u0437\u043c\u0435\u043d\u0438\u0442\u044c \u0441\u0441\u044b\u043b\u043a\u0443">\u270e</button></div>');
      label.insertAdjacentHTML('beforeend','<button type="button" data-action="resolve-topic">\u041e\u0431\u043d\u043e\u0432\u0438\u0442\u044c \u0441\u0441\u044b\u043b\u043a\u0443 \u0438 ID</button>');
      q('#akcm-post2').parentElement.parentElement.insertAdjacentHTML('afterbegin',field('topicId','ID \u0442\u0435\u043c\u044b',state.topicId)+field('post1','ID \u043f\u0435\u0440\u0432\u043e\u0433\u043e \u043f\u043e\u0441\u0442\u0430',state.post1||''));
      for(const id of ['topicId','post1','post2','post3'])q('#akcm-'+id).readOnly=true;
      q('#akcm-job').closest('section').id='akcm-jobs-section';drawJobs();
      drawOperationQueue();
      const operationFields=q('#akcm-operations').closest('fieldset');
      operationFields.insertAdjacentHTML('beforeend','<section><h3>\u0423\u0447\u0435\u0441\u0442\u044c \u043f\u043e\u043a\u0443\u043f\u043a\u0438</h3>'+area('receipt','BBCode \u0447\u0435\u043a\u0430 \u0438\u0437 \u043c\u0430\u0433\u0430\u0437\u0438\u043d\u0430')+field('episode','\u0421\u0441\u044b\u043b\u043a\u0430 \u043d\u0430 \u044d\u043f\u0438\u0437\u043e\u0434 (\u043d\u0435\u043e\u0431\u044f\u0437\u0430\u0442\u0435\u043b\u044c\u043d\u043e)','','url')+'<button type="button" data-action="purchase">\u0420\u0430\u0437\u043e\u0431\u0440\u0430\u0442\u044c \u0447\u0435\u043a \u0438 \u0434\u043e\u0431\u0430\u0432\u0438\u0442\u044c \u0432 \u0447\u0435\u0440\u043d\u043e\u0432\u0438\u043a</button><p id="akcm-purchase-status"></p></section><section><h3>\u0412\u043e\u0437\u0440\u0430\u0441\u0442 \u0438 \u0431\u044b\u0442\u043e\u0432\u044b\u0435 \u043f\u043e\u0442\u0440\u0435\u0431\u043d\u043e\u0441\u0442\u0438</h3><div class="akcm-grid">'+field('age','\u0422\u0435\u043a\u0443\u0449\u0438\u0439 \u0432\u043e\u0437\u0440\u0430\u0441\u0442',state.age??'','number')+'<div><button type="button" data-action="read-age">\u041e\u043f\u0440\u0435\u0434\u0435\u043b\u0438\u0442\u044c \u0438\u0437 \u043f\u0435\u0440\u0432\u043e\u0433\u043e \u043f\u043e\u0441\u0442\u0430</button> <button type="button" data-action="birthday">\uff0b 1 \u0433\u043e\u0434</button></div>'+field('livingMonths','\u0421\u043f\u0438\u0441\u0430\u0442\u044c \u0437\u0430 \u043c\u0435\u0441\u044f\u0446\u0435\u0432',0,'number')+field('livingPeriod','\u0417\u0430 \u043f\u0435\u0440\u0438\u043e\u0434')+'</div><p>\u0414\u043e 12: 7 000; 12\u201317: 10 000; 18\u201335: 12 000; 36\u201359: 15 000; \u0441 60 \u043b\u0435\u0442: 10 000 \u0440\u0451 / \u043c\u0435\u0441\u044f\u0446.</p></section>');
      q('#akcm-livingMonths').min='0';q('#akcm-age').min='0';q('[data-action=birthday]').parentElement.classList.add('akcm-actions');
      const history=q('.akcm-admin-history');history.innerHTML='<h3>\u0418\u0441\u0442\u043e\u0440\u0438\u044f \u043a\u043e\u0448\u0435\u043b\u044c\u043a\u0430 \u0438 \u043e\u043f\u044b\u0442\u0430</h3><div id="akcm-history-entries"></div><div id="akcm-history-form"></div>';drawHistory();
      // Keep the commit controls after every draft form.
      const controls=q('[data-action="apply"]').parentElement,status=q('#akcm-action-status');operationFields.append(controls,status);
    }
    function drawJobs(){
      const selected=val('salaryJob')||jobs[0]?.id||'',months=val('months')||0,period=val('period');
      q('#akcm-jobs-section').innerHTML='<h3>\u0420\u0430\u0431\u043e\u0442\u0430 \u0438 \u0437\u0430\u0440\u043f\u043b\u0430\u0442\u0430</h3>'+jobs.map(j=>'<article class="akcm-record"><div><strong>'+esc(j.title.replace(/\s*\u0420\u0430\u043d\u0433\s+[EDCBAS]\.?/gi,''))+'</strong><p>\u0420\u0430\u043d\u0433 '+esc(j.rank)+' \u00b7 '+fmt(j.salary)+' \u0440\u0451 \u0432 \u043c\u0435\u0441\u044f\u0446</p></div><button type="button" data-edit-job="'+esc(j.id)+'">\u270e \u0418\u0437\u043c\u0435\u043d\u0438\u0442\u044c</button></article>').join('')+'<div class="akcm-actions"><button type="button" data-new-job>\uff0b \u0414\u043e\u0431\u0430\u0432\u0438\u0442\u044c \u0440\u0430\u0431\u043e\u0442\u0443</button></div><div id="akcm-job-form"></div><div class="akcm-grid akcm-payroll"><label>\u041d\u0430\u0447\u0438\u0441\u043b\u0438\u0442\u044c \u043f\u043e \u0434\u043e\u043b\u0436\u043d\u043e\u0441\u0442\u0438<select id="akcm-salaryJob">'+jobs.map(j=>'<option value="'+esc(j.id)+'">'+esc(j.title)+'</option>').join('')+'</select></label>'+field('months','\u0414\u043e\u0431\u0430\u0432\u0438\u0442\u044c \u0437\u0430\u0440\u043f\u043b\u0430\u0442\u0443 \u0437\u0430 \u043c\u0435\u0441\u044f\u0446\u0435\u0432',months,'number')+field('period','\u041f\u0435\u0440\u0438\u043e\u0434 \u043d\u0430\u0447\u0438\u0441\u043b\u0435\u043d\u0438\u044f',period)+'</div>';
      q('#akcm-salaryJob').value=selected;q('#akcm-months').min='0';
    }
    function editJob(id){const job=jobs.find(j=>j.id===id)||{title:'',salary:0,rank:'E'};q('#akcm-job-form').innerHTML='<div class="akcm-entry"><h4>'+(id?'\u0418\u0437\u043c\u0435\u043d\u0438\u0442\u044c \u0440\u0430\u0431\u043e\u0442\u0443':'\u0414\u043e\u0431\u0430\u0432\u0438\u0442\u044c \u0440\u0430\u0431\u043e\u0442\u0443')+'</h4><div class="akcm-grid">'+field('job','\u0414\u043e\u043b\u0436\u043d\u043e\u0441\u0442\u044c',job.title)+field('salary','\u0421\u0442\u0430\u0432\u043a\u0430 \u0437\u0430 \u043c\u0435\u0441\u044f\u0446, \u0440\u0451',job.salary,'number')+'<label>\u0420\u0430\u043d\u0433<select id="akcm-jobRank">'+RANKS.slice(0,6).map(r=>'<option'+(r===job.rank?' selected':'')+'>'+r+'</option>').join('')+'</select></label></div><div class="akcm-actions"><button type="button" data-save-job="'+esc(id||'new')+'">\u0421\u043e\u0445\u0440\u0430\u043d\u0438\u0442\u044c \u0440\u0430\u0431\u043e\u0442\u0443 \u0432 \u0447\u0435\u0440\u043d\u043e\u0432\u0438\u043a</button><button type="button" data-cancel-job>\u041e\u0442\u043c\u0435\u043d\u0430</button></div></div>';q('#akcm-salary').min='0';}
    function drawHistory(){q('#akcm-history-entries').innerHTML=[['money','\u0418\u0441\u0442\u043e\u0440\u0438\u044f \u043a\u043e\u0448\u0435\u043b\u044c\u043a\u0430','\u0440\u0451'],['xp','\u0418\u0441\u0442\u043e\u0440\u0438\u044f \u043e\u043f\u044b\u0442\u0430','\u0435\u0434.']].map(([key,title,unit])=>{const entries=state.history.map(e=>historyEdits.find(i=>i.id===e.id)?{...e,...historyEdits.find(i=>i.id===e.id)}:e).filter(e=>e[key]);return '<details data-ledger="'+key+'"><summary>'+title+' \u00b7 '+entries.length+'</summary>'+entries.slice().reverse().map(e=>'<article class="akcm-record"><div><b>'+esc(String(e.date).slice(0,10))+'</b> \u00b7 '+linkHtml(actorUrl(e.actor),actorText(e.actor))+'<p>'+linkHtml(e.url,e.reason)+'</p><p>'+(e[key]>0?'+':'')+fmt(e[key])+' '+unit+'</p></div><button type="button" data-history="'+esc(e.id)+'" aria-label="\u0418\u0437\u043c\u0435\u043d\u0438\u0442\u044c \u043e\u043f\u0435\u0440\u0430\u0446\u0438\u044e">\u270e</button></article>').join('')+'</details>';}).join('');}
    function slotDraft(){const slots=RANKS.map(r=>r==='ANY'?0:num(val('slot'+r)||0,'\u044f\u0447\u0435\u0439\u043a\u0438 '+r,0,100)),cost=RANKS.slice(0,6).reduce((sum,r,i)=>sum+slots[i]*SLOT_PRICES[r],0);return {slots,cost};}
    function fieldError(id,text){const el=q('#akcm-'+id);if(!el)throw Error(text);let note=el.closest('label')?.querySelector('.akcm-field-error');if(!note){note=document.createElement('span');note.className='akcm-field-error';el.closest('label')?.append(note);}note.textContent=text;el.setAttribute('aria-invalid','true');el.focus();throw Error(text);}
    function clearFieldErrors(){root.querySelectorAll('.akcm-field-error').forEach(n=>n.remove());root.querySelectorAll('[aria-invalid]').forEach(n=>n.removeAttribute('aria-invalid'));}
    function levelExperience() {
      // \u0422\u0430\u0431\u043b\u0438\u0446\u0430 \u0443\u0440\u043e\u0432\u043d\u0435\u0439 \u0438 \u0441\u043a\u0438\u043b\u043b\u043e\u0432, \u0442\u0435\u043c\u0430 91, \u043f\u043e\u0441\u0442 426.
      const costs = [0, 0, 20, 30, 40, 50, 70, 90, 110, 130, 150, 170, 190, 220, 320, 420, 520, 700, 850, 1000, 1150];
      const from = Number(val('levelFrom')), to = Number(val('levelTo'));
      if (!Number.isInteger(from) || !Number.isInteger(to) || from < 1 || to <= from || to >= costs.length) return null;
      return {from,to,cost:costs.slice(from+1,to+1).reduce((total,cost)=>total+cost,0)};
    }

    function operationBase(){const reason=val('reason').trim();if(!reason)fieldError('reason','\u0423\u043a\u0430\u0436\u0438\u0442\u0435 \u043e\u0441\u043d\u043e\u0432\u0430\u043d\u0438\u0435 \u043e\u043f\u0435\u0440\u0430\u0446\u0438\u0438.');return {id:crypto.randomUUID(),actor:currentAdmin(),reason,url:val('operationUrl')};}
    function drawOperationQueue(){const box=q('#akcm-operation-queue');if(!box)return;box.innerHTML='<h4>\u041f\u043e\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0451\u043d\u043d\u044b\u0435 \u043e\u043f\u0435\u0440\u0430\u0446\u0438\u0438 \u00b7 '+operationQueue.length+'</h4>'+(operationQueue.map((op,index)=>'<article class="akcm-record"><div><strong>'+esc(op.kind)+'</strong><p>'+esc(op.reason)+'</p><p>'+esc(op.summary)+'</p></div><button type="button" data-remove-operation="'+index+'">\u00d7</button></article>').join('')||'<p>\u041f\u043e\u043a\u0430 \u043d\u0435\u0442 \u043f\u043e\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0451\u043d\u043d\u044b\u0445 \u043e\u043f\u0435\u0440\u0430\u0446\u0438\u0439.</p>');}
    async function resolveTopic(){const id=topicIdFromLink(val('topicUrl'),forumBase);if(!id)throw Error('\u0423\u043a\u0430\u0436\u0438\u0442\u0435 \u0441\u0441\u044b\u043b\u043a\u0443 \u043d\u0430 \u043b\u0438\u0447\u043d\u043e\u0435 \u0434\u0435\u043b\u043e.');const posts=await adapter.posts(id);if(posts.length<3)throw Error('\u0412 \u0442\u0435\u043c\u0435 \u043c\u0435\u043d\u0435\u0435 \u0442\u0440\u0451\u0445 \u043f\u043e\u0441\u0442\u043e\u0432.');q('#akcm-topicId').value=id;['post1','post2','post3'].forEach((k,i)=>q('#akcm-'+k).value=posts[i].id);q('#akcm-topic-link').innerHTML=linkHtml(val('topicUrl'),'\u041b\u0438\u0447\u043d\u043e\u0435 \u0434\u0435\u043b\u043e \u2197')+' <button type="button" data-action="edit-topic">\u270e</button>';q('#akcm-topicUrl').parentElement.hidden=true;const second=await adapter.edit(posts[1].id);state.level=readLevel(second.raw);levelLoaded=true;const levelDisplay=q('#akcm-level-display');if(levelDisplay)levelDisplay.textContent=state.level;const first=await adapter.edit(posts[0].id);firstAge=readAge(first.raw);q('#akcm-age').value=firstAge??'';message('\u0421\u0441\u044b\u043b\u043a\u0430, ID \u043f\u043e\u0441\u0442\u043e\u0432 \u0438 \u0432\u043e\u0437\u0440\u0430\u0441\u0442 \u043e\u0431\u043d\u043e\u0432\u043b\u0435\u043d\u044b \u0432 \u0447\u0435\u0440\u043d\u043e\u0432\u0438\u043a\u0435.');}
    async function loadArtifact(box){
      const input=box.querySelector('[data-key="url"]'),url=cleanUrl(input.value),u=new URL(url);if(u.origin!==new URL(forumBase).origin)throw Error('\u041d\u0443\u0436\u043d\u0430 \u0441\u0441\u044b\u043b\u043a\u0430 \u043d\u0430 \u0430\u0440\u0442\u0435\u0444\u0430\u043a\u0442 \u044d\u0442\u043e\u0433\u043e \u0444\u043e\u0440\u0443\u043c\u0430.');
      const id=u.hash.replace(/^#p/,'')||u.searchParams.get('pid');if(!/^\d+$/.test(id||''))throw Error('\u0412 \u0441\u0441\u044b\u043b\u043a\u0435 \u0430\u0440\u0442\u0435\u0444\u0430\u043a\u0442\u0430 \u0434\u043e\u043b\u0436\u0435\u043d \u0431\u044b\u0442\u044c \u043d\u043e\u043c\u0435\u0440 \u043f\u043e\u0441\u0442\u0430 #p\u2026');
      if(!artifactReads.has(url))artifactReads.set(url,adapter.edit(id).then(post=>artifactTitle(post.raw)).catch(error=>{artifactReads.delete(url);throw error;}));
      const title=await artifactReads.get(url);
      if(input.value===url){box.querySelector('[data-key="name"]').value=title;box.dataset.loadedUrl=url;}
    }
    async function importPurchase(){
      if(purchase)throw Error('\u0427\u0435\u043a \u0443\u0436\u0435 \u0434\u043e\u0431\u0430\u0432\u043b\u0435\u043d \u0432 \u0442\u0435\u043a\u0443\u0449\u0438\u0439 \u0447\u0435\u0440\u043d\u043e\u0432\u0438\u043a. \u0421\u043e\u0445\u0440\u0430\u043d\u0438\u0442\u0435 \u043e\u043f\u0435\u0440\u0430\u0446\u0438\u044e \u043f\u0435\u0440\u0435\u0434 \u0441\u043b\u0435\u0434\u0443\u044e\u0449\u0438\u043c \u0447\u0435\u043a\u043e\u043c.');
      const receipt=purchaseReceipt(val('receipt')),next=clone(lists.inventory),cache=new Map(),fallback=[];
      for(const item of receipt.items){
        const u=new URL(item.url);if(u.origin!==new URL(forumBase).origin)throw Error('\u041c\u0430\u0441\u0442\u0435\u0440-\u043f\u043e\u0441\u0442 \u0434\u043e\u043b\u0436\u0435\u043d \u043d\u0430\u0445\u043e\u0434\u0438\u0442\u044c\u0441\u044f \u043d\u0430 \u044d\u0442\u043e\u043c \u0444\u043e\u0440\u0443\u043c\u0435.');
        const topic=u.searchParams.get('id');if(!topic)throw Error('\u0412 \u0441\u0441\u044b\u043b\u043a\u0435 \u0442\u043e\u0432\u0430\u0440\u0430 \u043d\u0435\u0442 ID \u0442\u0435\u043c\u044b.');
        if(!cache.has(topic))cache.set(topic,await adapter.posts(topic));
        const posts=cache.get(topic),post=posts.find(p=>p.id===u.hash.replace('#p',''));if(!post)throw Error('\u041d\u0435 \u043d\u0430\u0439\u0434\u0435\u043d \u043c\u0430\u0441\u0442\u0435\u0440-\u043f\u043e\u0441\u0442 \u0442\u043e\u0432\u0430\u0440\u0430 '+plain(item.name));
        const cells=[...post.content.querySelectorAll('tr')];let category=/^\u043a\u043d\u0438\u0433\u0430\s+\u0431\u0438\u043d\u0433\u043e(?:\s|$)/i.test(plain(item.name))?'\u041a\u043d\u0438\u0433\u0438':'';
        if(!category)for(const row of cells){const values=[...row.querySelectorAll('td')];if(!values.some(c=>itemKey(c.textContent)===itemKey(item.name)))continue;const heads=[...row.closest('table').querySelectorAll('tr:first-child th,tr:first-child td')].map(c=>c.textContent.trim().toLowerCase());const index=heads.indexOf('\u0442\u0438\u043f');if(index>=0)category=values[index]?.textContent.trim()||'';}
        if(!category){category='\u041d\u0430\u0431\u043e\u0440 \u0448\u0438\u043d\u043e\u0431\u0438';fallback.push(plain(item.name));}
        const incomingQuantity=item.inventoryQuantity||item.quantity,incomingUnit=item.inventoryUnit||'\u0448\u0442.';const existing=next.find(i=>itemKey(i.name)===itemKey(item.name)&&String(i.unit||'\u0448\u0442.')===incomingUnit);if(existing)existing.quantity+=incomingQuantity;else next.push({name:item.name,quantity:incomingQuantity,category,unit:incomingUnit,note:'',url:/\u0430\u0440\u0442\u0435\u0444\u0430\u043a\u0442/i.test(category)?item.url:''});
      }
      lists.inventory=next;purchase=receipt;drawList('inventory');q('#akcm-purchase-status').textContent='\u0412 \u0447\u0435\u0440\u043d\u043e\u0432\u0438\u043a \u0434\u043e\u0431\u0430\u0432\u043b\u0435\u043d\u043e '+receipt.items.length+' \u043f\u043e\u0437\u0438\u0446\u0438\u0439. \u0411\u0443\u0434\u0435\u0442 \u0441\u043f\u0438\u0441\u0430\u043d\u043e '+fmt(receipt.amount)+' \u0440\u0451.'+(fallback.length?' \u0411\u0435\u0437 \u0442\u0438\u043f\u0430 \u0432 \u043c\u0430\u0441\u0442\u0435\u0440-\u043f\u043e\u0441\u0442\u0435: '+fallback.join(', ')+' \u2014 \u0434\u043e\u0431\u0430\u0432\u043b\u0435\u043d\u043e \u0432 \u00ab\u041d\u0430\u0431\u043e\u0440 \u0448\u0438\u043d\u043e\u0431\u0438\u00bb.':'');
    }
    async function collect(mode='apply') {
      if(!state.revision&&!databaseRecord&&!q('#akcm-migrated').checked)throw Error('\u041f\u043e\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u0435 \u043f\u0435\u0440\u0432\u043e\u043d\u0430\u0447\u0430\u043b\u044c\u043d\u044b\u0439 \u043f\u0435\u0440\u0435\u043d\u043e\u0441 \u0434\u0430\u043d\u043d\u044b\u0445.');
      const draft=clone(state);
      for(const k of ['name','currentPlayerId','post2','post3','details','privateNotes'])draft[k]=val(k).trim();draft.specializations=Array.from(root.querySelectorAll('.akcm-specialization-check:checked')).map(input=>input.value);draft.specializationTechniques=Array.from(root.querySelectorAll('.akcm-specialization-technique-check:checked')).map(input=>({name:input.dataset.name,url:input.value}));if(draft.specializations.length+draft.specializationTechniques.length>3)throw Error('\u041c\u043e\u0436\u043d\u043e \u0432\u044b\u0431\u0440\u0430\u0442\u044c \u043d\u0435 \u0431\u043e\u043b\u0435\u0435 \u0442\u0440\u0451\u0445 \u0441\u043f\u0435\u0446\u0438\u0430\u043b\u0438\u0437\u0430\u0446\u0438\u0439 \u0432\u0441\u0435\u0433\u043e.');
      draft.topicId=topicIdFromLink(val('topicUrl').trim(),forumBase);
      if(draft.topicId!==val('topicId'))throw Error('\u041d\u0430\u0436\u043c\u0438\u0442\u0435 \u00ab\u041e\u0431\u043d\u043e\u0432\u0438\u0442\u044c \u0441\u0441\u044b\u043b\u043a\u0443 \u0438 ID\u00bb \u043f\u0435\u0440\u0435\u0434 \u043f\u0440\u0438\u043c\u0435\u043d\u0435\u043d\u0438\u0435\u043c.');
      if(q('#akcm-refreshElements')?.checked)draft.elements=await sourceElements(adapter,draft);
      draft.level=state.level;draft.jobs=clone(jobs);draft.job=clone(jobs.find(j=>j.id===val('salaryJob'))||{title:'',salary:0});
      if(!state.revision&&!databaseRecord&&q('#akcm-overrideOpening')?.checked)draft.opening={money:num(val('openingMoney'),'\u043d\u0430\u0447\u0430\u043b\u044c\u043d\u044b\u0435 \u0434\u0435\u043d\u044c\u0433\u0438'),xp:num(val('openingXp'),'\u043d\u0430\u0447\u0430\u043b\u044c\u043d\u044b\u0439 \u043e\u043f\u044b\u0442')};
      if(!draft.topicId){draft.post2='';draft.post3='';}
      if(root.querySelector('.akcm-entry'))throw Error('\u0421\u043e\u0445\u0440\u0430\u043d\u0438\u0442\u0435 \u0438\u043b\u0438 \u043e\u0442\u043c\u0435\u043d\u0438\u0442\u0435 \u043e\u0442\u043a\u0440\u044b\u0442\u0443\u044e \u0444\u043e\u0440\u043c\u0443 \u0437\u0430\u043f\u0438\u0441\u0438.');
      for(const key of Object.keys(columns))draft[key]=clone(lists[key]);
      draft.age=val('age')===''?null:num(val('age'),'\u0432\u043e\u0437\u0440\u0430\u0441\u0442',0,300);draft.post1=val('post1');
      const pendingSlots=slotDraft();
      if(Number(val('money')||0)||Number(val('xp')||0)||pendingSlots.slots.some(Boolean))throw Error('\u041f\u043e\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u0435 \u0437\u0430\u043f\u043e\u043b\u043d\u0435\u043d\u043d\u0443\u044e \u043e\u043f\u0435\u0440\u0430\u0446\u0438\u044e \u0438\u043b\u0438 \u043e\u0431\u043d\u0443\u043b\u0438\u0442\u0435 \u0435\u0451 \u043f\u043e\u043b\u044f.');
      const operations=operationQueue.map(entry=>clone(entry.op));
      const structuralChanged=['name','level','age','elements','currentPlayerId','topicId','post1','post2','post3','jobs','specializations','specializationTechniques','inventory','property','missions','quests','details','privateNotes'].some(k=>stable(k==='jobs'?jobsOf(state):state[k])!==stable(draft[k]));
      const months=Number(val('months')||0),livingMonths=Number(val('livingMonths')||0);
      if(structuralChanged||months||purchase||livingMonths||historyEdits.length){
        const reason=val('reason').trim()||(mode==='preview'?'\u041f\u0440\u0435\u0434\u043f\u0440\u043e\u0441\u043c\u043e\u0442\u0440 \u0438\u0437\u043c\u0435\u043d\u0435\u043d\u0438\u0439':'\u0410\u0434\u043c\u0438\u043d\u0438\u0441\u0442\u0440\u0430\u0442\u0438\u0432\u043d\u043e\u0435 \u0438\u0437\u043c\u0435\u043d\u0435\u043d\u0438\u0435');
        const op={id:crypto.randomUUID(),actor:currentAdmin(),money:0,xp:0,reason,months:val('months'),period:val('period'),slots:RANKS.map(()=>0),levelSlots:false,jobId:val('salaryJob'),historyEdits,purchase,url:val('operationUrl')||(purchase?val('episode'):'')};
        if(months)op.reason+='; \u0417\u0430\u0440\u043f\u043b\u0430\u0442\u0430: '+draft.job.title+' \u0437\u0430 '+op.period;
        if(purchase)op.reason+='; '+(val('episode')?'\u041f\u043e\u043a\u0443\u043f\u043a\u0430 \u0432 \u043c\u0430\u0433\u0430\u0437\u0438\u043d\u0435: '+cleanUrl(val('episode')):'\u041f\u043e\u043a\u0443\u043f\u043a\u0430 \u0432 \u043c\u0430\u0433\u0430\u0437\u0438\u043d\u0435 \u0432\u043e \u0432\u0440\u0435\u043c\u044f \u043f\u0440\u043e\u0441\u0442\u043e\u044f');
        if(livingMonths){op.living={months:val('livingMonths'),period:val('livingPeriod')};op.reason+='; \u0411\u044b\u0442\u043e\u0432\u044b\u0435 \u043f\u043e\u0442\u0440\u0435\u0431\u043d\u043e\u0441\u0442\u0438 \u0437\u0430 '+val('livingPeriod');}
        operations.push(op);
      }
      return transitionBatch(state,draft,operations);
    }
    function registryTopic(p){try{const text=p.content?.textContent||'',data=p.archiveSummary||archivePointer(text)||parse(text);if(p.archiveSummary)return String(data.topicId||'');if(data?.topicId)return String(data.topicId);const links=p.content?.querySelectorAll?.('a[href*="viewtopic.php"]')||[];for(const a of links)if(/\u043b\u0438\u0447\u043d\u043e\u0435 \u0434\u0435\u043b\u043e|\u0441\u0441\u044b\u043b\u043a\u0430 \u043d\u0430 \u043b\u0434|^\u043b\u0434$/i.test(a.textContent)){return String(topicIdFromLink(a.getAttribute('href'),forumBase)||'');}}catch(_){}return '';}
    async function drawRegistry(){const box=q('#akcm-registry-filter-status'),only=q('#akcm-active-only').checked;if(only&&!activeTopics){box.textContent='\u0427\u0438\u0442\u0430\u0435\u043c \u0440\u0430\u0437\u0434\u0435\u043b \u0430\u043a\u0442\u0438\u0432\u043d\u044b\u0445 \u043b\u0438\u0447\u043d\u044b\u0445 \u0434\u0435\u043b\u2026';if(!activeRequest)activeRequest=activePersonalTopics(path=>akatsukiNetwork().document(new URL(path,forumBase).href,true),forumBase).then(value=>activeTopics=value).finally(()=>activeRequest=null);try{await activeRequest;return drawRegistry();}catch(error){q('#akcm-character').innerHTML='<option value="">\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u043f\u0440\u043e\u0432\u0435\u0440\u0438\u0442\u044c \u0430\u043a\u0442\u0438\u0432\u043d\u043e\u0441\u0442\u044c</option>';box.textContent=error.message;return;}}const previous=val('character'),term=q('#akcm-registry-search').value.trim().toLocaleLowerCase('ru').replace(/\u0451/g,'\u0435'),filtered=records.filter(p=>postLabelFromContent(p).toLocaleLowerCase('ru').replace(/\u0451/g,'\u0435').includes(term)&&(!only||activeTopics.has(registryTopic(p))));q('#akcm-character').innerHTML='<option value="">\u0412\u044b\u0431\u0435\u0440\u0438\u0442\u0435 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0430</option>'+filtered.map(p=>'<option value="'+esc(p.id)+'">'+esc(postLabelFromContent(p))+'</option>').join('');if(filtered.some(p=>String(p.id)===previous))q('#akcm-character').value=previous;box.textContent='\u041d\u0430\u0439\u0434\u0435\u043d\u043e: '+filtered.length+' \u0438\u0437 '+records.length;}
    function drawBulk(){const ids=bulkBatch?.ids||[];q('#akcm-bulk-characters').innerHTML=records.map(p=>'<label data-bulk-name="'+esc(postLabelFromContent(p).toLocaleLowerCase('ru').replace(/\u0451/g,'\u0435'))+'"><input type="checkbox" data-bulk-character value="'+esc(p.id)+'" '+(ids.includes(String(p.id))?'checked ':'')+(bulkBatch?'disabled':'')+'>'+esc(postLabelFromContent(p))+'</label>').join('')||'<p>\u0412 \u0440\u0435\u0435\u0441\u0442\u0440\u0435 \u043d\u0435\u0442 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0435\u0439.</p>';q('#akcm-bulk-amount').value=bulkBatch?.amount||'';q('#akcm-bulk-comment').value=bulkBatch?.comment||'';q('#akcm-bulk-amount').disabled=!!bulkBatch;q('#akcm-bulk-comment').disabled=!!bulkBatch;q('[data-action="bulk-apply"]').textContent=bulkBatch?.complete?'\u041d\u0430\u0447\u0438\u0441\u043b\u0435\u043d\u0438\u0435 \u0437\u0430\u0432\u0435\u0440\u0448\u0435\u043d\u043e':bulkBatch?'\u041f\u0440\u043e\u0434\u043e\u043b\u0436\u0438\u0442\u044c \u043d\u0430\u0447\u0438\u0441\u043b\u0435\u043d\u0438\u0435':'\u041d\u0430\u0447\u0438\u0441\u043b\u0438\u0442\u044c \u043e\u043f\u044b\u0442 \u0432\u044b\u0431\u0440\u0430\u043d\u043d\u044b\u043c';q('[data-action="bulk-apply"]').disabled=!!bulkBatch?.complete;filterBulk();}
    function filterBulk(){const term=q('#akcm-bulk-search').value.trim().toLocaleLowerCase('ru').replace(/\u0451/g,'\u0435'),rows=Array.from(root.querySelectorAll('[data-bulk-name]'));let shown=0;rows.forEach(row=>{row.hidden=!row.dataset.bulkName.includes(term);if(!row.hidden)shown++;});const selected=root.querySelectorAll('[data-bulk-character]:checked').length;q('#akcm-bulk-selection').textContent='\u0412\u044b\u0431\u0440\u0430\u043d\u043e: '+selected+' \u00b7 \u041d\u0430\u0439\u0434\u0435\u043d\u043e: '+shown+' \u0438\u0437 '+rows.length;q('#akcm-bulk-empty').hidden=shown>0;}
    function bulkReport(results){q('#akcm-bulk-results').innerHTML=results.map(r=>'<p>'+esc(r.name)+': '+(r.ok?(r.repeated?'\u0443\u0436\u0435 \u043d\u0430\u0447\u0438\u0441\u043b\u0435\u043d\u043e, \u043f\u043e\u0432\u0442\u043e\u0440 \u043f\u0440\u043e\u043f\u0443\u0449\u0435\u043d':'\u043d\u0430\u0447\u0438\u0441\u043b\u0435\u043d\u043e'):'\u043e\u0448\u0438\u0431\u043a\u0430: '+esc(r.error))+'</p>').join('');}
    function drawUpdates(){
      q('#akcm-updates-characters').innerHTML=records.map(record=>{
        let data;try{const text=record.content?.textContent||'';data=record.archiveSummary||archivePointer(text)||parse(text);}catch(_){}
        const available=data?.topicId&&(!data.pending||data.pending.id?.startsWith('elements:')||data.version);
        return '<label style="display:block"><input type="checkbox" data-update-character value="'+esc(record.id)+'" '+(available?'':'disabled')+'> '+esc(data?.name||postLabelFromContent(record))+(available?'':' \u2014 \u0441\u043e\u0445\u0440\u0430\u043d\u0438\u0442\u0435 \u041b\u0414 \u0438\u043b\u0438 \u0437\u0430\u0432\u0435\u0440\u0448\u0438\u0442\u0435 \u043f\u0440\u0435\u0434\u044b\u0434\u0443\u0449\u0443\u044e \u043e\u043f\u0435\u0440\u0430\u0446\u0438\u044e')+'</label>';
      }).join('')||'<p>\u0421\u043d\u0430\u0447\u0430\u043b\u0430 \u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u0435 \u0441\u043f\u0438\u0441\u043e\u043a \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0435\u0439.</p>';
    }
    function drawService(){
      q('#akcm-service-rows').innerHTML=serviceRows.map((row,index)=>'<p>'+(row.error?'':row.repeated?'<b>\u0423\u0436\u0435 \u0441\u043f\u0438\u0441\u0430\u043d\u043e</b> ':row.done?'<b>\u0421\u043f\u0438\u0441\u0430\u043d\u043e</b> ':'<label><input type="checkbox" data-service-row value="'+index+'" checked> '+(row.resume?'\u0417\u0430\u0432\u0435\u0440\u0448\u0438\u0442\u044c \u0441\u0438\u043d\u0445\u0440\u043e\u043d\u0438\u0437\u0430\u0446\u0438\u044e':'\u0421\u043f\u0438\u0441\u0430\u0442\u044c')+'</label> ')+' <a href="'+forumBase+'/viewtopic.php?pid='+esc(row.request?.pid||row.pid)+'#p'+esc(row.request?.pid||row.pid)+'">p'+esc(row.request?.pid||row.pid)+'</a> \u00b7 '+esc(row.name||'')+(row.request?' \u00b7 '+fmt(row.request.amount)+' \u0440\u0451 \u00b7 '+esc(row.request.reason):'')+(row.error?' \u00b7 '+esc(row.error):'')+'</p>').join('')||'<p>\u0417\u0430\u044f\u0432\u043e\u043a \u043d\u0430 \u0441\u043f\u0438\u0441\u0430\u043d\u0438\u0435 \u043d\u0435\u0442.</p>';
    }
    async function showArchive(){
      const timeline=q('#akcm-archive-timeline'),id=selected;
      if(!timeline)return;
      const result=await adapter.archive('history',id);
      if(timeline===q('#akcm-archive-timeline')&&id===selected)timeline.innerHTML=archiveTimeline(result);
    }
    async function archiveAction(name){
      if(name==='archive-migrate-all'){
        const status=q('#akcm-archive-batch');
        records=(await adapter.posts(config.storageTopicId||492)).slice(1);
        let migrated=0,existing=0;const errors=[];
        for(const [index,entry] of records.entries()){
          status.textContent='\u041c\u0438\u0433\u0440\u0430\u0446\u0438\u044f '+(index+1)+' \u0438\u0437 '+records.length+' \u00b7 '+postLabelFromContent(entry);
          try{
            const result=await adapter.migrateRecord(entry.id);
            if(result.migrated)migrated++;else existing++;
            if(String(selected)===String(entry.id)){raw=result.raw;state=parse(raw);databaseRecord=true;levelLoaded=!!state.topicId;render();}
          }catch(error){errors.push(postLabelFromContent(entry)+' \u2014 '+error.message);}
        }
        await drawRegistry();drawBulk();
        status.textContent='\u041f\u0435\u0440\u0435\u043d\u0435\u0441\u0435\u043d\u043e: '+migrated+' \u00b7 \u0443\u0436\u0435 \u0432 \u0431\u0430\u0437\u0435: '+existing+(errors.length?' \u00b7 '+errors.join(' | '):'');
        return;
      }
      if(name==='archive-all'){
        const status=q('#akcm-archive-batch');
        const entries=(await adapter.posts(config.storageTopicId||492)).slice(1);
        let saved=0,unchanged=0;const errors=[];
        for(const [index,entry] of entries.entries()){
          status.textContent='\u0412 \u0434\u043e\u0437\u043e\u0440\u0435 \u00b7 '+(index+1)+' \u0438\u0437 '+entries.length;
          try{
            const current=await adapter.edit(entry.id),record=parse(current.raw)||migrate(entry.content,current.raw);
            const result=await archiveCaptureCurrent(adapter,entry.id,record);
            if(result.saved)saved++;else unchanged++;
          }catch(error){errors.push(postLabelFromContent(entry)+' \u2014 '+error.message);}
        }
        status.textContent='\u0421\u043d\u0438\u043c\u043a\u043e\u0432: '+saved+' \u00b7 \u0431\u0435\u0437 \u0438\u0437\u043c\u0435\u043d\u0435\u043d\u0438\u0439: '+unchanged+(errors.length?' \u00b7 '+errors.join(' | '):'');
        if(selected)await showArchive();
        return;
      }
      if(!selected||!state)throw Error('\u0421\u043d\u0430\u0447\u0430\u043b\u0430 \u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u0435 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0430.');
      const status=q('#akcm-archive-status');
      if(name==='archive-read'){await showArchive();status.textContent='\u0425\u0440\u043e\u043d\u0438\u043a\u0430 \u0437\u0430\u0433\u0440\u0443\u0436\u0435\u043d\u0430.';return;}
      if(name==='archive-migrate'){
        const result=await adapter.migrateRecord(selected);
        raw=result.raw;state=parse(raw);databaseRecord=true;levelLoaded=!!state.topicId;render();
        message(result.migrated?'\u041f\u0435\u0440\u0441\u043e\u043d\u0430\u0436 \u043f\u0435\u0440\u0435\u043d\u0435\u0441\u0451\u043d. \u041c\u0435\u043d\u0435\u0434\u0436\u0435\u0440 \u0447\u0438\u0442\u0430\u0435\u0442 \u0435\u0433\u043e \u0434\u0430\u043d\u043d\u044b\u0435 \u0438\u0437 \u0431\u0430\u0437\u044b.':'\u041f\u0435\u0440\u0441\u043e\u043d\u0430\u0436 \u0443\u0436\u0435 \u0445\u0440\u0430\u043d\u0438\u0442\u0441\u044f \u0432 \u0431\u0430\u0437\u0435.');
        return;
      }
      const current=await adapter.edit(selected),record=parse(current.raw)||state;
      if(name==='archive-publish'){
        if(!current.primary)throw Error('\u0421\u043d\u0430\u0447\u0430\u043b\u0430 \u043c\u0438\u0433\u0440\u0438\u0440\u0443\u0439\u0442\u0435 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0430 \u0432 \u0411\u0414.');
        await refreshCard(adapter,selected,current.raw,record,message);
        status.textContent='\u0422\u0440\u0435\u0442\u0438\u0439 \u043f\u043e\u0441\u0442 \u0441\u0444\u043e\u0440\u043c\u0438\u0440\u043e\u0432\u0430\u043d \u0438 \u043e\u043f\u0443\u0431\u043b\u0438\u043a\u043e\u0432\u0430\u043d \u0438\u0437 \u0431\u0430\u0437\u044b.';
        return;
      }
      let result;
      if(name==='archive-current')result=await archiveCaptureCurrent(adapter,selected,record);
      if(name==='archive-import'){
        if(!record.topicId)throw Error('\u0421\u043d\u0430\u0447\u0430\u043b\u0430 \u043f\u0440\u0438\u0432\u044f\u0436\u0438\u0442\u0435 \u043b\u0438\u0447\u043d\u043e\u0435 \u0434\u0435\u043b\u043e.');
        const timestamp=new Date(val('archive-date'));
        if(!Number.isFinite(timestamp.valueOf()))throw Error('\u0423\u043a\u0430\u0436\u0438\u0442\u0435 \u0434\u0430\u0442\u0443 \u0438 \u0432\u0440\u0435\u043c\u044f \u0441\u0442\u0430\u0440\u043e\u0439 \u0432\u0435\u0440\u0441\u0438\u0438.');
        const post=(await adapter.posts(record.topicId,true))[1];
        if(!post||String(post.id)===String(selected)||(record.post2&&String(record.post2)!==String(post.id)))throw Error('\u0412\u0442\u043e\u0440\u043e\u0439 \u043f\u043e\u0441\u0442 \u043d\u0435 \u0441\u043e\u043e\u0442\u0432\u0435\u0442\u0441\u0442\u0432\u0443\u0435\u0442 \u043b\u0438\u0447\u043d\u043e\u043c\u0443 \u0434\u0435\u043b\u0443.');
        result=await adapter.archiveCapture(selected,record,post.id,val('archive-raw'),'archive',timestamp.toISOString());
      }
      await showArchive();
      status.textContent=result.saved?'\u0417\u0430\u043f\u0438\u0441\u044c \u0434\u043e\u0431\u0430\u0432\u043b\u0435\u043d\u0430 \u0432 \u0445\u0440\u043e\u043d\u0438\u043a\u0443.':result.stale?'\u0412 \u0445\u0440\u043e\u043d\u0438\u043a\u0435 \u0443\u0436\u0435 \u0435\u0441\u0442\u044c \u0431\u043e\u043b\u0435\u0435 \u0441\u0432\u0435\u0436\u0438\u0439 \u0441\u043d\u0438\u043c\u043e\u043a.':'\u0418\u0437\u043c\u0435\u043d\u0435\u043d\u0438\u0439 \u0432 \u0442\u0435\u0445\u043d\u0438\u0447\u0435\u0441\u043a\u043e\u0439 \u0447\u0430\u0441\u0442\u0438 \u043d\u0435\u0442.';
    }
    async function action(name) {
      if(name.startsWith('archive-')&&adapter.archiveEnabled)return archiveAction(name);
      if(name==='updates-list'){records=(await adapter.posts(config.storageTopicId||492)).slice(1);drawUpdates();q('#akcm-updates-status').textContent='\u0412\u044b\u0431\u0435\u0440\u0438\u0442\u0435 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0435\u0439 \u0434\u043b\u044f \u043e\u0431\u043d\u043e\u0432\u043b\u0435\u043d\u0438\u044f \u0441\u0442\u0438\u0445\u0438\u0439.';return;}
      if(name==='updates-all'){root.querySelectorAll('[data-update-character]:not(:disabled)').forEach(input=>input.checked=true);return;}
      if(name==='updates-elements'){
        if(Number(window.GroupID)!==1||!window.UserID)throw Error('\u041e\u0431\u043d\u043e\u0432\u043b\u0435\u043d\u0438\u0435 \u0434\u043e\u0441\u0442\u0443\u043f\u043d\u043e \u0442\u043e\u043b\u044c\u043a\u043e \u0430\u0434\u043c\u0438\u043d\u0438\u0441\u0442\u0440\u0430\u0442\u043e\u0440\u0443.');
        const ids=Array.from(root.querySelectorAll('[data-update-character]:checked')).map(input=>input.value);if(!ids.length)throw Error('\u0412\u044b\u0431\u0435\u0440\u0438\u0442\u0435 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0435\u0439 \u0434\u043b\u044f \u043e\u0431\u043d\u043e\u0432\u043b\u0435\u043d\u0438\u044f \u0441\u0442\u0438\u0445\u0438\u0439.');
        const results=[];
        for(const id of ids){q('#akcm-updates-status').textContent='\u041e\u0431\u043d\u043e\u0432\u043b\u044f\u0435\u043c \u0441\u0442\u0438\u0445\u0438\u0438: '+(results.length+1)+' / '+ids.length;
          try{const result=await updateElements(adapter,id,currentAdmin());results.push({ok:true,name:result.name,elements:result.elements});}catch(error){results.push({ok:false,name:records.find(row=>String(row.id)===id)?postLabelFromContent(records.find(row=>String(row.id)===id)):'\u041f\u043e\u0441\u0442 '+id,error:error.message});}
          q('#akcm-updates-results').innerHTML=results.map(result=>'<p>'+esc(result.name)+': '+(result.ok?esc(result.elements.join(', ')||'\u0421\u0442\u0438\u0445\u0438\u0438 \u043d\u0435 \u0443\u043a\u0430\u0437\u0430\u043d\u044b'):'\u043e\u0448\u0438\u0431\u043a\u0430: '+esc(result.error))+'</p>').join('');
        }
        if(ids.includes(String(selected))){selected=null;state=null;raw='';q('#akcm-editor').innerHTML='<p>\u041f\u0435\u0440\u0441\u043e\u043d\u0430\u0436 \u043e\u0431\u043d\u043e\u0432\u043b\u0451\u043d. \u0417\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u0435 \u0434\u0430\u043d\u043d\u044b\u0435 \u0437\u0430\u043d\u043e\u0432\u043e.</p>';}
        q('#akcm-updates-status').textContent='\u0413\u043e\u0442\u043e\u0432\u043e: '+results.filter(row=>row.ok).length+' / '+results.length+'.';return;
      }

      if(name==='service-scan'||name==='service-scan-all'){
        if(Number(window.GroupID)!==1||!window.UserID)throw Error('\u0420\u0430\u0437\u0431\u043e\u0440 \u0434\u043e\u0441\u0442\u0443\u043f\u0435\u043d \u0442\u043e\u043b\u044c\u043a\u043e \u0430\u0434\u043c\u0438\u043d\u0438\u0441\u0442\u0440\u0430\u0442\u043e\u0440\u0443.');
        q('#akcm-service-status').textContent='\u0427\u0438\u0442\u0430\u0435\u043c \u0437\u0430\u044f\u0432\u043a\u0438 \u0438 \u0438\u0441\u0442\u043e\u0440\u0438\u044e \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0435\u0439\u2026';
        records=(await adapter.posts(config.storageTopicId||492)).slice(1);
        serviceRows=await servicePreview(adapter,records,forumBase,name==='service-scan-all');drawService();
        q('#akcm-service-status').textContent='\u0420\u0430\u0437\u0431\u043e\u0440 \u0437\u0430\u0432\u0435\u0440\u0448\u0451\u043d. \u041f\u0440\u043e\u0432\u0435\u0440\u044c\u0442\u0435 \u0432\u044b\u0431\u0440\u0430\u043d\u043d\u044b\u0435 \u0441\u043f\u0438\u0441\u0430\u043d\u0438\u044f.'+(serviceRows.cursor?' \u041f\u043e\u0441\u043b\u0435\u0434\u043d\u0438\u0439 \u043e\u0431\u0440\u0430\u0431\u043e\u0442\u0430\u043d\u043d\u044b\u0439: p'+serviceRows.cursor+'. \u041d\u0435 \u0437\u0430\u0432\u0435\u0440\u0448\u0435\u043d\u043e: '+serviceRows.pendingCount+'.':'');return;
      }
      if(name==='service-apply'){
        if(Number(window.GroupID)!==1||!window.UserID)throw Error('\u0421\u043f\u0438\u0441\u0430\u043d\u0438\u0435 \u0434\u043e\u0441\u0442\u0443\u043f\u043d\u043e \u0442\u043e\u043b\u044c\u043a\u043e \u0430\u0434\u043c\u0438\u043d\u0438\u0441\u0442\u0440\u0430\u0442\u043e\u0440\u0443.');
        const indices=Array.from(root.querySelectorAll('[data-service-row]:checked')).map(el=>Number(el.value));
        if(!indices.length)throw Error('\u0412\u044b\u0431\u0435\u0440\u0438\u0442\u0435 \u0441\u043f\u0438\u0441\u0430\u043d\u0438\u044f \u043f\u043e\u0441\u043b\u0435 \u0440\u0430\u0437\u0431\u043e\u0440\u0430 \u0442\u0435\u043c\u044b.');
        for(const index of indices){const row=serviceRows[index];if(!row||row.error||row.repeated||row.done)continue;
          q('#akcm-service-status').textContent='\u041f\u0440\u043e\u0432\u0435\u0440\u044f\u0435\u043c \u0438 \u0441\u043f\u0438\u0441\u044b\u0432\u0430\u0435\u043c \u043f\u043e p'+row.request.pid+'\u2026';
          try{const result=await serviceDebit(adapter,records,row.request,currentAdmin(),forumBase,row.targetId);row.done=true;row.repeated=result.repeated;row.name=result.name;}catch(error){row.error=error.message;}
        }
        selected=null;state=null;raw='';q('#akcm-editor').innerHTML='<p>\u0417\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u0435 \u0434\u0430\u043d\u043d\u044b\u0435 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0430 \u0437\u0430\u043d\u043e\u0432\u043e \u043f\u043e\u0441\u043b\u0435 \u043e\u0431\u0440\u0430\u0431\u043e\u0442\u043a\u0438 \u0437\u0430\u044f\u0432\u043e\u043a.</p>';
        drawService();q('#akcm-service-status').textContent='\u041e\u0431\u0440\u0430\u0431\u043e\u0442\u043a\u0430 \u0437\u0430\u0432\u0435\u0440\u0448\u0435\u043d\u0430. \u0414\u043b\u044f \u043f\u043e\u0432\u0442\u043e\u0440\u043d\u043e\u0439 \u043f\u0440\u043e\u0432\u0435\u0440\u043a\u0438 \u043d\u0430\u0436\u043c\u0438\u0442\u0435 \u00ab\u0420\u0430\u0437\u043e\u0431\u0440\u0430\u0442\u044c \u0442\u0435\u043c\u0443 550\u00bb.';return;
      }

      if(name==='bulk-new'){bulkBatch=null;localStorage.removeItem(bulkCacheKey);drawBulk();q('#akcm-bulk-results').innerHTML='';q('#akcm-bulk-status').textContent='\u0412\u044b\u0431\u0435\u0440\u0438\u0442\u0435 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0435\u0439 \u0434\u043b\u044f \u043d\u043e\u0432\u043e\u0439 \u043e\u043f\u0435\u0440\u0430\u0446\u0438\u0438.';return;}
      if(name==='bulk-apply'){if(Number(window.GroupID)!==1||!window.UserID)throw Error('\u041d\u0430\u0447\u0438\u0441\u043b\u0435\u043d\u0438\u0435 \u0434\u043e\u0441\u0442\u0443\u043f\u043d\u043e \u0442\u043e\u043b\u044c\u043a\u043e \u0430\u0434\u043c\u0438\u043d\u0438\u0441\u0442\u0440\u0430\u0442\u043e\u0440\u0443.');if(bulkBatch?.complete)return;if(!bulkBatch){const ids=Array.from(root.querySelectorAll('[data-bulk-character]:checked')).map(el=>el.value);if(!ids.length)throw Error('\u0412\u044b\u0431\u0435\u0440\u0438\u0442\u0435 \u0445\u043e\u0442\u044f \u0431\u044b \u043e\u0434\u043d\u043e\u0433\u043e \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0430.');const amount=num(q('#akcm-bulk-amount').value,'\u0441\u0443\u043c\u043c\u0430 \u043e\u043f\u044b\u0442\u0430',1,Number.MAX_SAFE_INTEGER),comment=q('#akcm-bulk-comment').value.trim();if(!comment)throw Error('\u0423\u043a\u0430\u0436\u0438\u0442\u0435 \u043e\u0431\u0449\u0438\u0439 \u043a\u043e\u043c\u043c\u0435\u043d\u0442\u0430\u0440\u0438\u0439.');bulkBatch={id:crypto.randomUUID(),ids,amount,comment,complete:false};localStorage.setItem(bulkCacheKey,JSON.stringify(bulkBatch));drawBulk();}const results=await bulkExperience(adapter,bulkBatch.ids,bulkBatch.amount,bulkBatch.comment,currentAdmin(),bulkBatch.id,rows=>{bulkReport(rows);q('#akcm-bulk-status').textContent='\u041e\u0431\u0440\u0430\u0431\u043e\u0442\u0430\u043d\u043e: '+rows.length+' / '+bulkBatch.ids.length;},records);if(selected&&bulkBatch.ids.includes(String(selected))){selected=null;state=null;raw='';q('#akcm-editor').innerHTML='<p>\u0414\u0430\u043d\u043d\u044b\u0435 \u0438\u0437\u043c\u0435\u043d\u0435\u043d\u044b \u043c\u0430\u0441\u0441\u043e\u0432\u043e\u0439 \u043e\u043f\u0435\u0440\u0430\u0446\u0438\u0435\u0439. \u0417\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u0435 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0430 \u0437\u0430\u043d\u043e\u0432\u043e \u043f\u0435\u0440\u0435\u0434 \u0440\u0435\u0434\u0430\u043a\u0442\u0438\u0440\u043e\u0432\u0430\u043d\u0438\u0435\u043c.</p>';}bulkBatch.complete=results.every(r=>r.ok);localStorage.setItem(bulkCacheKey,JSON.stringify(bulkBatch));q('#akcm-bulk-status').textContent=bulkBatch.complete?'\u041e\u043f\u044b\u0442 \u043d\u0430\u0447\u0438\u0441\u043b\u0435\u043d \u0432\u0441\u0435\u043c \u0432\u044b\u0431\u0440\u0430\u043d\u043d\u044b\u043c \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0430\u043c.':'\u0427\u0430\u0441\u0442\u044c \u0437\u0430\u043f\u0438\u0441\u0435\u0439 \u043d\u0435 \u0441\u043e\u0445\u0440\u0430\u043d\u0435\u043d\u0430. \u0418\u0441\u043f\u0440\u0430\u0432\u044c\u0442\u0435 \u043e\u0448\u0438\u0431\u043a\u0438 \u0438 \u043f\u0440\u043e\u0434\u043e\u043b\u0436\u0438\u0442\u0435 \u0442\u0443 \u0436\u0435 \u043e\u043f\u0435\u0440\u0430\u0446\u0438\u044e \u2014 \u043f\u043e\u0432\u0442\u043e\u0440\u043d\u043e\u0433\u043e \u043d\u0430\u0447\u0438\u0441\u043b\u0435\u043d\u0438\u044f \u043d\u0435 \u0431\u0443\u0434\u0435\u0442.';drawBulk();return;}

      if(name==='registry-tab'||name==='events-tab'||name==='bulk-tab'||name==='postcount-tab'||name==='service-tab'||name==='updates-tab'){q('#akcm-updates-view').hidden=name!=='updates-tab';if(name==='updates-tab')drawUpdates();q('#akcm-service-view').hidden=name!=='service-tab';q('#akcm-postcount-view').hidden=name!=='postcount-tab';if(name==='postcount-tab'&&globalThis.AkatsukiPostCount)globalThis.AkatsukiPostCount.mount(q('#akcm-postcount-view'),{getArchiveKey:trustedArchive?getArchiveKey:null});q('#akcm-registry-view').hidden=name!=='registry-tab';q('#akcm-events-view').hidden=name!=='events-tab';q('#akcm-bulk-view').hidden=name!=='bulk-tab';root.querySelectorAll('[data-action="registry-tab"],[data-action="events-tab"],[data-action="bulk-tab"],[data-action="postcount-tab"],[data-action="service-tab"],[data-action="updates-tab"]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.action===name)));return;}

      if(name==='main-tab'||name==='technical-tab'||name==='first-tab'){
        q('#akcm-first-tab').hidden=name!=='first-tab';q('#akcm-main-tab').hidden=name!=='main-tab';q('#akcm-technical-tab').hidden=name!=='technical-tab';
        root.querySelectorAll('[role="tab"]').forEach(button=>button.setAttribute('aria-selected',String(button.dataset.action===name)));return;
      }
      if(name==='first-load'){
        if(!state?.topicId)throw Error('\u0421\u043d\u0430\u0447\u0430\u043b\u0430 \u0441\u043e\u0445\u0440\u0430\u043d\u0438\u0442\u0435 \u0441\u0441\u044b\u043b\u043a\u0443 \u043d\u0430 \u043b\u0438\u0447\u043d\u043e\u0435 \u0434\u0435\u043b\u043e.');
        const posts=await adapter.posts(state.topicId,true),post=posts[0];if(!post||String(post.id)===String(selected))throw Error('\u041f\u0435\u0440\u0432\u044b\u0439 \u043f\u043e\u0441\u0442 \u043d\u0435 \u043d\u0430\u0439\u0434\u0435\u043d.');
        const loaded=await adapter.edit(post.id);firstSnapshot={id:post.id,raw:loaded.raw};q('#akcm-first-code').value=loaded.raw;message('\u041f\u0435\u0440\u0432\u044b\u0439 \u043f\u043e\u0441\u0442 \u0437\u0430\u0433\u0440\u0443\u0436\u0435\u043d.');return;
      }
      if(name==='first-design'){
        if(!firstSnapshot)throw Error('\u0421\u043d\u0430\u0447\u0430\u043b\u0430 \u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u0435 \u043f\u0435\u0440\u0432\u044b\u0439 \u043f\u043e\u0441\u0442.');
        q('#akcm-first-code').value=firstPostDesign(val('first-code'));message('\u0414\u0438\u0437\u0430\u0439\u043d \u043f\u0440\u0435\u043e\u0431\u0440\u0430\u0437\u043e\u0432\u0430\u043d. \u041f\u0440\u043e\u0432\u0435\u0440\u044c\u0442\u0435 BBCode \u0438 \u0441\u043e\u0445\u0440\u0430\u043d\u0438\u0442\u0435 \u043f\u0435\u0440\u0432\u044b\u0439 \u043f\u043e\u0441\u0442.');return;
      }
      if(name==='first-save'){
        if(!firstSnapshot)throw Error('\u0421\u043d\u0430\u0447\u0430\u043b\u0430 \u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u0435 \u043f\u0435\u0440\u0432\u044b\u0439 \u043f\u043e\u0441\u0442.');
        const posts=await adapter.posts(state.topicId,true);if(String(posts[0]?.id)!==String(firstSnapshot.id))throw Error('\u041f\u0435\u0440\u0432\u044b\u0439 \u043f\u043e\u0441\u0442 \u0438\u0437\u043c\u0435\u043d\u0438\u043b\u0441\u044f. \u0417\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u0435 \u0430\u043d\u043a\u0435\u0442\u0443 \u0437\u0430\u043d\u043e\u0432\u043e.');
        const text=val('first-code').trim();if(!text)throw Error('\u0410\u043d\u043a\u0435\u0442\u0430 \u043d\u0435 \u043c\u043e\u0436\u0435\u0442 \u0431\u044b\u0442\u044c \u043f\u0443\u0441\u0442\u043e\u0439.');
        await adapter.write(firstSnapshot.id,firstSnapshot.raw,text,message,true);firstSnapshot.raw=text;message('\u041f\u0435\u0440\u0432\u044b\u0439 \u043f\u043e\u0441\u0442 \u043e\u0431\u043d\u043e\u0432\u043b\u0451\u043d.');return;
      }
      if(name==='technical-load'){
        if(!state?.topicId)throw Error('\u0421\u043d\u0430\u0447\u0430\u043b\u0430 \u0432\u044b\u0431\u0435\u0440\u0438\u0442\u0435 \u043b\u0438\u0447\u043d\u043e\u0435 \u0434\u0435\u043b\u043e.');
        technicalSnapshot=await akcmReadTechnical(state.topicId);q('#akcm-technical-code').value=technicalSnapshot.raw;
        q('[data-action="technical-design"]').disabled=false;q('[data-action="technical-save"]').disabled=!akcmCanEdit(technicalSnapshot.target);message('\u0412\u0442\u043e\u0440\u043e\u0439 \u043f\u043e\u0441\u0442 \u0437\u0430\u0433\u0440\u0443\u0436\u0435\u043d.');return;
      }
      if(name==='technical-design'){q('#akcm-technical-code').value=akcmTemplateCode(val('technical-code'));message('\u041d\u043e\u0432\u044b\u0439 \u0448\u0430\u0431\u043b\u043e\u043d \u0433\u043e\u0442\u043e\u0432 \u043a \u0441\u043e\u0445\u0440\u0430\u043d\u0435\u043d\u0438\u044e.');return;}
      if(name==='technical-save'){
        if(!technicalSnapshot)throw Error('\u0421\u043d\u0430\u0447\u0430\u043b\u0430 \u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u0435 \u0432\u0442\u043e\u0440\u043e\u0439 \u043f\u043e\u0441\u0442.');
        const text=akcmTemplateCode(val('technical-code'));
        if(adapter.archiveCapture)await adapter.archiveCapture(selected,state,technicalSnapshot.target.id,technicalSnapshot.raw,'forum',new Date().toISOString());
        technicalSnapshot=await akcmSaveTechnical(technicalSnapshot,text);q('#akcm-technical-code').value=text;
        if(adapter.archiveCapture){
          await adapter.archiveCapture(selected,state,technicalSnapshot.target.id,technicalSnapshot.raw,'forum',new Date().toISOString());
          await showArchive();
        }
        message('\u0412\u0442\u043e\u0440\u043e\u0439 \u043f\u043e\u0441\u0442 \u043e\u0431\u043d\u043e\u0432\u043b\u0451\u043d.');return;
      }
      if(name==='edit-topic'){q('#akcm-topicUrl').parentElement.hidden=false;q('#akcm-topicUrl').focus();return;}
      if(name==='resolve-topic'||name==='read-age'){await resolveTopic();return;}
      
      if(name==='birthday'){q('#akcm-age').value=num(val('age'),'\u0432\u043e\u0437\u0440\u0430\u0441\u0442',0,299)+1;return;}
      if(name==='purchase'){await importPurchase();return;}
      if(name==='list') {
        records=(await adapter.posts(config.storageTopicId||492)).slice(1);
        activeTopics=null;await drawRegistry();drawBulk();message('\u0421\u043f\u0438\u0441\u043e\u043a \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0435\u0439 \u043e\u0431\u043d\u043e\u0432\u043b\u0451\u043d.');return;
      }
      if(name==='load') {
        const id=val('character');if(!id)throw Error('\u0412\u044b\u0431\u0435\u0440\u0438\u0442\u0435 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0430.');
        const e=await adapter.edit(id),loaded=parse(e.raw)||migrate(records.find(p=>p.id===id).content,e.raw);validate(loaded);selected=id;raw=e.raw;state=loaded;databaseRecord=!!e.primary;levelLoaded=false;specializationCatalog.techniques=[];specializationCatalog.loaded=false;render();if(e.primary)levelLoaded=!!state.topicId;else if(state.topicId&&!state.pending)await resolveTopic();message('\u0414\u0430\u043d\u043d\u044b\u0435 \u0437\u0430\u0433\u0440\u0443\u0436\u0435\u043d\u044b'+(e.primary?' \u0438\u0437 \u0431\u0430\u0437\u044b':'')+'. \u0412\u0435\u0440\u0441\u0438\u044f '+state.revision);return;
      }
      if(!state)throw Error('\u0421\u043d\u0430\u0447\u0430\u043b\u0430 \u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u0435 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0430.');
      if(name==='refresh-card'){if(q('#akcm-refreshElements')?.checked){const result=await updateElements(adapter,selected,currentAdmin(),message);raw=result.raw;state=result.state;render();message('\u0421\u0442\u0438\u0445\u0438\u0438 \u0438 \u0442\u0440\u0435\u0442\u0438\u0439 \u043f\u043e\u0441\u0442 \u043b\u0438\u0447\u043d\u043e\u0433\u043e \u0434\u0435\u043b\u0430 \u043e\u0431\u043d\u043e\u0432\u043b\u0435\u043d\u044b.');}else{await refreshCard(adapter,selected,raw,state,message);message('\u041e\u0444\u043e\u0440\u043c\u043b\u0435\u043d\u0438\u0435 \u0442\u0440\u0435\u0442\u044c\u0435\u0433\u043e \u043f\u043e\u0441\u0442\u0430 \u043e\u0431\u043d\u043e\u0432\u043b\u0435\u043d\u043e. \u0414\u0430\u043d\u043d\u044b\u0435 \u0438 \u0432\u0435\u0440\u0441\u0438\u044f \u043d\u0435 \u0438\u0437\u043c\u0435\u043d\u0435\u043d\u044b.');}return;}
      if(name==='sync') {const e=await adapter.edit(selected),s=parse(e.raw);if(!s)throw Error('\u041d\u0435 \u043d\u0430\u0439\u0434\u0435\u043d\u044b \u0434\u0430\u043d\u043d\u044b\u0435 \u043e\u043f\u0435\u0440\u0430\u0446\u0438\u0438.');const r=await synchronize(adapter,selected,e.raw,s,message);raw=r.raw;state=r.state;render();message('\u0421\u0438\u043d\u0445\u0440\u043e\u043d\u0438\u0437\u0430\u0446\u0438\u044f \u0437\u0430\u0432\u0435\u0440\u0448\u0435\u043d\u0430.');return;}
      if(name==='export') {const a=document.createElement('a'),u=URL.createObjectURL(new Blob([raw],{type:'text/plain;charset=utf-8'}));a.href=u;a.download='character-'+selected+'-v'+state.revision+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);return;}
      const next=await collect(name==='preview'?'preview':'apply');
      if(name==='preview') {q('#akcm-preview').innerHTML=diffLayout(previewDiff(state,next));message('\u041f\u0440\u0435\u0434\u043f\u0440\u043e\u0441\u043c\u043e\u0442\u0440 \u0433\u043e\u0442\u043e\u0432. \u041d\u0438\u0447\u0435\u0433\u043e \u043d\u0435 \u0441\u043e\u0445\u0440\u0430\u043d\u0435\u043d\u043e.');return;}
      if(name==='apply') {
        q('#akcm-preview').innerHTML=diffLayout(previewDiff(state,next));
        message('\u041f\u0440\u0438\u043c\u0435\u043d\u044f\u044e: \u0441\u043d\u0430\u0447\u0430\u043b\u0430 \u0445\u0440\u0430\u043d\u0438\u043b\u0438\u0449\u0435, \u0437\u0430\u0442\u0435\u043c \u043f\u043e\u0441\u0442\u044b \u043b\u0438\u0447\u043d\u043e\u0433\u043e \u0434\u0435\u043b\u0430, \u0437\u0430\u0442\u0435\u043c \u043f\u043e\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043d\u0438\u0435 \u0432\u0435\u0440\u0441\u0438\u0438\u2026');
        try {const result=await commit(adapter,selected,raw,state,next,message);raw=result.raw;state=result.state;render();message('\u0421\u043e\u0445\u0440\u0430\u043d\u0435\u043d\u043e. \u0412\u0435\u0440\u0441\u0438\u044f '+state.revision+(state.topicId?' \u2014 \u043b\u0438\u0447\u043d\u043e\u0435 \u0434\u0435\u043b\u043e \u043e\u0431\u043d\u043e\u0432\u043b\u0435\u043d\u043e.':' \u2014 \u0442\u043e\u043b\u044c\u043a\u043e \u0445\u0440\u0430\u043d\u0438\u043b\u0438\u0449\u0435.'));}
        catch(error) {
          try {const e=await adapter.edit(selected),s=parse(e.raw),lastId=next.history.at(-1)?.id;if(s&&(!lastId||s.history.some(x=>x.id===lastId))){raw=e.raw;state=s;render();}}catch(_){/* Preserve the editor if the network is unavailable. */}
          throw error;
        }
      }
    }
    root.addEventListener('input',e=>{if(['akcm-levelFrom','akcm-levelTo'].includes(e.target.id)){const levels=levelExperience();q('#akcm-level-cost').textContent=levels?'\u041a \u0441\u043f\u0438\u0441\u0430\u043d\u0438\u044e: '+fmt(levels.cost)+' \u043e\u043f\u044b\u0442\u0430':'\u0423\u043a\u0430\u0436\u0438\u0442\u0435 \u0446\u0435\u043b\u0435\u0432\u043e\u0439 \u0443\u0440\u043e\u0432\u0435\u043d\u044c \u0432\u044b\u0448\u0435 \u043d\u0430\u0447\u0430\u043b\u044c\u043d\u043e\u0433\u043e (\u043e\u0442 1 \u0434\u043e 20).';}if(e.target.id==='akcm-registry-search'){drawRegistry();return;}if(e.target.id==='akcm-bulk-search'){filterBulk();return;}draftOp=null;if(e.target.id==='akcm-reason'||e.target.closest('label')?.querySelector('.akcm-field-error'))clearFieldErrors();if(/^akcm-slot(?:E|D|C|B|A|S)$/.test(e.target.id)){try{q('#akcm-slot-cost').textContent='\u041a \u0441\u043f\u0438\u0441\u0430\u043d\u0438\u044e: '+fmt(slotDraft().cost)+' \u043e\u043f\u044b\u0442\u0430';}catch(_){q('#akcm-slot-cost').textContent='\u041f\u0440\u043e\u0432\u0435\u0440\u044c\u0442\u0435 \u043a\u043e\u043b\u0438\u0447\u0435\u0441\u0442\u0432\u043e \u044f\u0447\u0435\u0435\u043a';}}if(['akcm-search','akcm-filter'].includes(e.target.id))drawList('inventory');if(e.target.id==='akcm-shopSearch')renderShopCatalog();if(e.target.id==='akcm-specializationSearch'){const term=plain(e.target.value).toLocaleLowerCase('ru');root.querySelectorAll('[data-specialization-search]').forEach(label=>label.hidden=!label.dataset.specializationSearch.includes(term));}if(e.target.id==='akcm-specializationTechniqueSearch'){const term=plain(e.target.value).toLocaleLowerCase('ru');root.querySelectorAll('[data-technique-search]').forEach(label=>label.hidden=!label.dataset.techniqueSearch.includes(term));}if(e.target.dataset.key==='category'){toggleArtifact(e.target.closest('[data-form]'));toggleCustomCategory(e.target.closest('[data-form]'));}if(e.target.dataset.key==='url'&&e.target.value.trim().startsWith('[url=')){try{const item=artifactLink(e.target.value),box=e.target.closest('[data-form]');box.querySelector('[data-key="name"]').value=item.name;e.target.value=item.url;box.dataset.loadedUrl=item.url;}catch(error){message(error.message,true);}}});
    root.addEventListener('toggle',e=>{const block=e.target;if(block.id!=='akcm-specialization'||!block.open||specializationCatalog.loaded||block.dataset.loading)return;block.dataset.loading='true';q('#akcm-specializationStatus').textContent='\u0417\u0430\u0433\u0440\u0443\u0437\u043a\u0430 \u0442\u0438\u043f\u043e\u0432 \u0438 \u0442\u0435\u0445\u043d\u0438\u043a\u2026';loadSpecializationCatalog().catch(error=>{if(q('#akcm-specialization')===block)q('#akcm-specializationStatus').textContent='\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u044c \u043a\u0430\u0442\u0430\u043b\u043e\u0433: '+error.message;}).finally(()=>{delete block.dataset.loading;});},true);
    root.addEventListener('change',async e=>{if(e.target.id==='akcm-active-only'){await drawRegistry();return;}if(e.target.hasAttribute('data-bulk-character'))filterBulk();if(e.target.id==='akcm-kit')drawKitDescription();if(e.target.id==='akcm-shopCategory')renderShopCatalog();if(e.target.classList.contains('akcm-specialization-check')||e.target.classList.contains('akcm-specialization-technique-check'))updateSpecializationChecks();if(e.target.dataset.key==='url'&&e.target.closest('[data-form]')&&e.target.closest('[data-form]').dataset.loadedUrl!==e.target.value){try{await loadArtifact(e.target.closest('[data-form]'));}catch(error){message(error.message,true);}}});
    root.addEventListener('click',async e=>{
      const button=e.target.closest('button');if(!button||busy)return;
      try {
        clearFieldErrors();
        if(button.hasAttribute('data-add-shop-item')){addShopItem();return;}
        if(button.dataset.confirmOperation){const key=button.dataset.confirmOperation,value=num(val(key),key,-Number.MAX_SAFE_INTEGER);if(!value)throw Error('\u0423\u043a\u0430\u0436\u0438\u0442\u0435 \u043d\u0435\u043d\u0443\u043b\u0435\u0432\u043e\u0435 \u0438\u0437\u043c\u0435\u043d\u0435\u043d\u0438\u0435.');const base=operationBase(),op={...base,money:key==='money'?value:0,xp:key==='xp'?value:0,slots:RANKS.map(()=>0),levelSlots:false};operationQueue.push({kind:key==='money'?'\u0414\u0435\u043d\u044c\u0433\u0438':'\u041e\u043f\u044b\u0442',summary:(value>0?'+':'')+fmt(value)+(key==='money'?' \u0440\u0451':' \u043e\u043f\u044b\u0442\u0430'),op});q('#akcm-'+key).value=0;drawOperationQueue();message('\u041e\u043f\u0435\u0440\u0430\u0446\u0438\u044f \u043f\u043e\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043d\u0430 \u0438 \u0434\u043e\u0431\u0430\u0432\u043b\u0435\u043d\u0430 \u0432 \u043e\u0447\u0435\u0440\u0435\u0434\u044c.');return;}
        if(button.hasAttribute('data-add-kit')){applyKit(val('kit'));return;}
        if(button.hasAttribute('data-save-kits')){try{kits=JSON.parse(val('kitsJson'));if(!Array.isArray(kits))throw Error('\u041d\u0443\u0436\u0435\u043d \u043c\u0430\u0441\u0441\u0438\u0432 \u043d\u0430\u0431\u043e\u0440\u043e\u0432.');render();message('\u041d\u0430\u0431\u043e\u0440\u044b \u043e\u0431\u043d\u043e\u0432\u043b\u0435\u043d\u044b \u0432 \u043f\u0430\u043d\u0435\u043b\u0438.');}catch(error){fieldError('kitsJson','JSON \u043d\u0430\u0431\u043e\u0440\u043e\u0432 \u043d\u0435 \u0447\u0438\u0442\u0430\u0435\u0442\u0441\u044f: '+error.message);}return;}
        if(button.hasAttribute('data-confirm-level')){
          const levels=levelExperience();
          if(!levels)throw Error('\u0423\u043a\u0430\u0436\u0438\u0442\u0435 \u0446\u0435\u043b\u0435\u0432\u043e\u0439 \u0443\u0440\u043e\u0432\u0435\u043d\u044c \u0432\u044b\u0448\u0435 \u043d\u0430\u0447\u0430\u043b\u044c\u043d\u043e\u0433\u043e (\u043e\u0442 1 \u0434\u043e 20).');
          const note=val('levelNote').trim();
          const reason='\u041f\u043e\u0432\u044b\u0448\u0435\u043d\u0438\u0435 \u0441 \u0443\u0440\u043e\u0432\u043d\u044f '+levels.from+' \u0434\u043e '+levels.to+(note?' \u2014 '+note:'');
          const op={id:crypto.randomUUID(),actor:currentAdmin(),reason,url:val('operationUrl'),money:0,xp:-levels.cost,slots:RANKS.map(()=>0),levelSlots:false};
          operationQueue.push({kind:'\u041f\u043e\u0432\u044b\u0448\u0435\u043d\u0438\u0435 \u0443\u0440\u043e\u0432\u043d\u044f',summary:'\u2212'+fmt(levels.cost)+' \u043e\u043f\u044b\u0442\u0430',op});
          ['levelFrom','levelTo','levelNote'].forEach(key=>q('#akcm-'+key).value='');
          q('#akcm-level-cost').textContent='\u0423\u043a\u0430\u0436\u0438\u0442\u0435 \u0443\u0440\u043e\u0432\u043d\u0438 \u043e\u0442 1 \u0434\u043e 20.';
          drawOperationQueue();
          message('\u0421\u043f\u0438\u0441\u0430\u043d\u0438\u0435 \u043e\u043f\u044b\u0442\u0430 \u0434\u043e\u0431\u0430\u0432\u043b\u0435\u043d\u043e \u0432 \u043e\u0447\u0435\u0440\u0435\u0434\u044c.');
          return;
        }
        if(button.hasAttribute('data-confirm-slots')){const draft=slotDraft();if(!draft.slots.some(Boolean))throw Error('\u0423\u043a\u0430\u0436\u0438\u0442\u0435 \u043a\u043e\u043b\u0438\u0447\u0435\u0441\u0442\u0432\u043e \u043f\u043e\u043a\u0443\u043f\u0430\u0435\u043c\u044b\u0445 \u044f\u0447\u0435\u0435\u043a.');const base=operationBase(),op={...base,money:0,xp:-draft.cost,slots:draft.slots,levelSlots:false};operationQueue.push({kind:'\u041f\u043e\u043a\u0443\u043f\u043a\u0430 \u044f\u0447\u0435\u0435\u043a',summary:draft.slots.map((n,i)=>n?RANKS[i]+' \u00d7 '+n:'').filter(Boolean).join(', ')+'; \u2212'+fmt(draft.cost)+' \u043e\u043f\u044b\u0442\u0430',op});RANKS.slice(0,6).forEach(r=>q('#akcm-slot'+r).value=0);q('#akcm-slot-cost').textContent='\u041a \u0441\u043f\u0438\u0441\u0430\u043d\u0438\u044e: 0 \u043e\u043f\u044b\u0442\u0430';drawOperationQueue();message('\u041f\u043e\u043a\u0443\u043f\u043a\u0430 \u044f\u0447\u0435\u0435\u043a \u043f\u043e\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043d\u0430 \u0438 \u0434\u043e\u0431\u0430\u0432\u043b\u0435\u043d\u0430 \u0432 \u043e\u0447\u0435\u0440\u0435\u0434\u044c.');return;}
        if(button.dataset.removeOperation!==undefined){operationQueue.splice(Number(button.dataset.removeOperation),1);drawOperationQueue();message('\u041e\u043f\u0435\u0440\u0430\u0446\u0438\u044f \u0443\u0434\u0430\u043b\u0435\u043d\u0430 \u0438\u0437 \u043e\u0447\u0435\u0440\u0435\u0434\u0438.');return;}
        if(button.hasAttribute('data-new-job')){editJob();return;}
        if(button.dataset.editJob){editJob(button.dataset.editJob);return;}
        if(button.hasAttribute('data-cancel-job')){q('#akcm-job-form').innerHTML='';return;}
        if(button.dataset.saveJob){const job={id:button.dataset.saveJob==='new'?crypto.randomUUID():button.dataset.saveJob,title:val('job').trim(),salary:num(val('salary'),'\u0441\u0442\u0430\u0432\u043a\u0430'),rank:val('jobRank')};if(!job.title)throw Error('\u0423\u043a\u0430\u0436\u0438\u0442\u0435 \u0434\u043e\u043b\u0436\u043d\u043e\u0441\u0442\u044c.');const index=jobs.findIndex(j=>j.id===job.id);if(index<0)jobs.push(job);else jobs[index]=job;drawJobs();draftOp=null;return;}
        if(button.hasAttribute('data-load-artifact')){button.disabled=true;try{await loadArtifact(button.closest('[data-form]'));}finally{button.disabled=false;}return;}
        if(button.dataset.edit){const key=button.dataset.edit;addRow(key,lists[key][Number(button.dataset.index)],Number(button.dataset.index));return;}
        if(button.dataset.delete){const key=button.dataset.delete;lists[key].splice(Number(button.dataset.index),1);drawList(key);draftOp=null;return;}
        if(button.dataset.cancelRow){q('[data-form="'+button.dataset.cancelRow+'"]').innerHTML='';return;}
        if(button.dataset.saveRow){const key=button.dataset.saveRow,box=q('[data-form="'+key+'"]'),item={};box.querySelectorAll('[data-key]').forEach(el=>item[el.dataset.key]=el.value.trim());if(item.category==='__custom__')item.category=item.customCategory.trim();delete item.customCategory;if(key==='inventory')normalizeItemLink(item);if(key==='property'&&item.url)item.url=cleanUrl(item.url);if(key==='inventory'&&!item.category)throw Error('\u0423\u043a\u0430\u0436\u0438\u0442\u0435 \u043a\u0430\u0442\u0435\u0433\u043e\u0440\u0438\u044e.');if(key==='inventory'&&/\u0430\u0440\u0442\u0435\u0444\u0430\u043a\u0442/i.test(item.category)){const link=artifactLink(item.url);if(link.name){item.name=link.name;item.url=link.url;}else if(box.dataset.loadedUrl!==link.url){button.disabled=true;try{await loadArtifact(box);item.name=box.querySelector('[data-key="name"]').value;}finally{button.disabled=false;}}item.quantity=1;item.unit='\u0448\u0442.';item.note='';}if(!item.name)throw Error('\u0423\u043a\u0430\u0436\u0438\u0442\u0435 \u043d\u0430\u0437\u0432\u0430\u043d\u0438\u0435.');if(key==='inventory'){item.quantity=num(item.quantity,'\u043a\u043e\u043b\u0438\u0447\u0435\u0441\u0442\u0432\u043e');if(/\u0430\u0440\u0442\u0435\u0444\u0430\u043a\u0442/i.test(item.category)){if(!item.url)throw Error('\u0423\u043a\u0430\u0436\u0438\u0442\u0435 \u0441\u0441\u044b\u043b\u043a\u0443 \u0430\u0440\u0442\u0435\u0444\u0430\u043a\u0442\u0430.');Object.assign(item,artifactLink(item.url));}}const index=Number(box.dataset.index);if(index<0)lists[key].push(item);else lists[key][index]=item;box.innerHTML='';drawList(key);draftOp=null;return;}
        if(button.dataset.history){const entry=historyEdits.find(i=>i.id===button.dataset.history)||state.history.find(i=>i.id===button.dataset.history);q('#akcm-history-form').innerHTML='<div class="akcm-entry">'+field('historyMoney','\u0418\u0437\u043c\u0435\u043d\u0435\u043d\u0438\u0435 \u043a\u043e\u0448\u0435\u043b\u044c\u043a\u0430',entry.money,'number')+field('historyXp','\u0418\u0437\u043c\u0435\u043d\u0435\u043d\u0438\u0435 \u043e\u043f\u044b\u0442\u0430',entry.xp,'number')+field('historyReason','\u041e\u0441\u043d\u043e\u0432\u0430\u043d\u0438\u0435',entry.reason)+field('historyUrl','\u0421\u0441\u044b\u043b\u043a\u0430',entry.url||'')+'<button type="button" data-save-history="'+esc(entry.id)+'">\u0421\u043e\u0445\u0440\u0430\u043d\u0438\u0442\u044c \u0438\u0441\u043f\u0440\u0430\u0432\u043b\u0435\u043d\u0438\u0435 \u0432 \u0447\u0435\u0440\u043d\u043e\u0432\u0438\u043a</button></div>';return;}
        if(button.dataset.saveHistory){const edit={id:button.dataset.saveHistory,money:num(val('historyMoney'),'\u0434\u0435\u043d\u044c\u0433\u0438',-Number.MAX_SAFE_INTEGER),xp:num(val('historyXp'),'\u043e\u043f\u044b\u0442',-Number.MAX_SAFE_INTEGER),reason:val('historyReason'),url:cleanUrl(val('historyUrl'))};historyEdits=historyEdits.filter(i=>i.id!==edit.id).concat(edit);q('#akcm-history-form').innerHTML='';drawHistory();draftOp=null;return;}
      }catch(error){message(error.message,true);return;}
      if(button.hasAttribute('data-remove')){button.closest('tr').remove();draftOp=null;return;}
      if(button.dataset.add){addRow(button.dataset.add);draftOp=null;return;}
      if(!button.dataset.action)return;
      busy=true;root.setAttribute('aria-busy','true');
      // Freeze all controls while a mutation is in flight to avoid lost edits.
      const disabled=Array.from(root.querySelectorAll('input,textarea,select,button')).map(el=>[el,el.disabled]);
      try {const work=action(button.dataset.action);disabled.forEach(([el])=>el.disabled=true);await work;}catch(error){message(error.message,true);if(button.dataset.action?.startsWith('updates-'))q('#akcm-updates-status').textContent=error.message;if(button.dataset.action?.startsWith('service-'))q('#akcm-service-status').textContent=error.message;if(button.dataset.action?.startsWith('bulk-'))q('#akcm-bulk-status').textContent=error.message;const box=q('#akcm-preview');if(box){box.querySelectorAll('.akcm-errorbox').forEach(n=>n.remove());box.innerHTML='<div class="akcm-errorbox"><h3>\u041e\u0448\u0438\u0431\u043a\u0430</h3><p>'+esc(error.message)+'</p></div>'+(box.innerHTML||'');}}finally{disabled.forEach(([el,was])=>el.disabled=was);busy=false;root.removeAttribute('aria-busy');q('[data-action="bulk-apply"]').disabled=!!bulkBatch?.complete;q('#akcm-bulk-amount').disabled=!!bulkBatch;q('#akcm-bulk-comment').disabled=!!bulkBatch;root.querySelectorAll('[data-bulk-character]').forEach(el=>el.disabled=!!bulkBatch);if(q('[data-action="technical-save"]')){q('[data-action="technical-design"]').disabled=!technicalSnapshot;q('[data-action="technical-save"]').disabled=!technicalSnapshot||!akcmCanEdit(technicalSnapshot.target);}}
    });
    action('list').catch(error=>message(error.message,true));
  }
  const CSS=`
  .akcm .akcm-archive-access,.akcm .akcm-archive{border:1px solid var(--line);border-radius:14px;padding:clamp(12px,3vw,24px);background:var(--panel);margin:14px 0}.akcm .akcm-archive-timeline{margin:12px 0 0;border-inline-start:2px solid var(--accent);padding-inline-start:clamp(10px,3vw,24px)}.akcm .akcm-archive-timeline article{border-bottom:1px solid var(--line);padding:14px 0}.akcm .akcm-archive-timeline h4{margin:0;color:var(--ink)}.akcm .akcm-archive-timeline time{color:var(--muted);font-size:.84em}.akcm .akcm-archive-timeline ul{margin:10px 0 0;padding:0;display:grid;gap:4px}.akcm .akcm-archive-timeline li{list-style:none;display:grid;grid-template-columns:minmax(7em,1fr) minmax(0,2fr) minmax(0,2fr);gap:6px 14px;border-radius:6px;background:var(--soft);padding:6px 10px;overflow-wrap:anywhere}.akcm .akcm-archive-timeline small{color:var(--accent)}@media(max-width:600px){.akcm .akcm-archive-timeline li{grid-template-columns:minmax(0,1fr)}}
  .akcm.akcm .akcm-registry-controls{display:grid!important;gap:16px;width:100%!important;min-width:0;margin:22px 0 10px;padding:18px;border:1px solid var(--line);border-radius:12px;background:var(--panel);box-sizing:border-box}.akcm.akcm .akcm-registry-filters{display:grid!important;grid-template-columns:minmax(0,1fr) auto auto;align-items:end;gap:14px;min-width:0}.akcm.akcm .akcm-registry-picker{display:grid!important;grid-template-columns:minmax(0,1fr) 190px;align-items:end;gap:14px;min-width:0}.akcm.akcm .akcm-registry-controls label{display:block!important;float:none!important;margin:0!important;width:auto!important;min-width:0!important;font-size:13px;line-height:1.4;text-transform:none!important;letter-spacing:normal!important}.akcm.akcm .akcm-registry-controls input[type=search],.akcm.akcm .akcm-registry-controls select{box-sizing:border-box!important;display:block!important;width:100%!important;min-width:0!important;max-width:100%!important;height:44px!important;padding:9px 12px!important;margin:6px 0 0!important;font:14px/1.4 var(--akcm-font-body,Arial,sans-serif)!important;text-transform:none!important;letter-spacing:normal!important;border:1px solid var(--line)!important;box-shadow:none!important;border-radius:7px!important}.akcm.akcm #akcm-character option{font:14px var(--akcm-font-body,Arial,sans-serif)!important;text-transform:none!important;letter-spacing:normal!important}.akcm.akcm .akcm-registry-controls .akcm-registry-active{display:flex!important;align-items:center;gap:8px;height:44px;white-space:nowrap}.akcm.akcm .akcm-registry-active input{flex:none;width:17px!important;height:17px!important;margin:0!important}.akcm.akcm .akcm-registry-controls button{box-sizing:border-box;min-height:44px;margin:0!important;padding:10px 16px!important;float:none!important;white-space:normal!important;font-size:13px!important;line-height:1.4!important;text-transform:none!important;letter-spacing:normal!important}.akcm.akcm #akcm-registry-filter-status{font-size:12px;color:var(--muted);margin:6px 0 14px}.akcm.akcm #akcm-status{font-size:13px;margin:8px 0}@media(max-width:700px){.akcm.akcm .akcm-registry-controls{padding:12px;gap:12px}.akcm.akcm .akcm-registry-filters{grid-template-columns:minmax(0,1fr) auto}.akcm.akcm .akcm-registry-search-label{grid-column:1/-1}.akcm.akcm .akcm-registry-picker{grid-template-columns:minmax(0,1fr)}.akcm.akcm .akcm-registry-picker button{width:100%!important}}

  .akcm #akcm-bulk-characters{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:6px 10px;max-height:300px;overflow:auto;padding:10px;border:1px solid var(--line);border-radius:10px;background:var(--panel);margin-bottom:16px;align-content:start}.akcm #akcm-bulk-characters label{display:flex!important;align-items:center;gap:8px;padding:7px 9px;margin:0!important;min-height:36px;font-size:13px;line-height:1.35;border-radius:6px;cursor:pointer;overflow-wrap:anywhere}.akcm #akcm-bulk-characters label:hover{background:var(--soft)}.akcm #akcm-bulk-characters label:has(input:checked){background:var(--soft);color:var(--accent)}.akcm #akcm-bulk-characters input{flex:none;margin:0!important}.akcm #akcm-bulk-characters label[hidden],.akcm #akcm-bulk-empty[hidden]{display:none!important}.akcm .akcm-bulk-search{max-width:460px}.akcm #akcm-bulk-selection{font-size:12px;color:var(--muted)}

  .akcm #akcm-first-code,.akcm #akcm-technical-code{min-height:360px;font-family:ui-monospace,Consolas,monospace!important;line-height:1.5!important}.akcm [role="tab"][aria-selected="true"]{background:var(--accent);color:var(--on-accent)}
  .akcm,.akcm-card{--ink:var(--akcm-text,#273d3e);--muted:var(--akcm-muted,#657675);--accent:var(--akcm-accent,#9e6147);--hover:var(--akcm-hover,#b47b50);--line:var(--akcm-border,#d8dfd9);--surface:var(--akcm-surface,#f5f3eb);--panel:var(--akcm-panel,#fffef9);--soft:var(--akcm-soft,#e9ede5);--on-accent:var(--akcm-on-accent,#fff);color:var(--ink);font:15px/1.6 var(--akcm-font-body,Arial,sans-serif);text-align:left;background:var(--surface);border:1px solid var(--line);border-radius:12px 36px 18px 18px;padding:clamp(16px,3vw,32px);box-sizing:border-box;max-width:1100px;margin:16px auto;box-shadow:-4px 6px 16px var(--akcm-shadow,rgba(0,0,0,.08))}
  .akcm *{box-sizing:border-box}.akcm header{border-bottom:1px solid var(--soft);padding-bottom:18px}.akcm small{font-size:11px;letter-spacing:1.5px;color:var(--muted)}.akcm h2{font:500 28px/1.25 var(--akcm-font-heading,Georgia,serif);margin:8px 0;color:var(--accent)}.akcm h3{font:500 18px/1.25 var(--akcm-font-heading,Arial,sans-serif);margin:0 0 15px;color:var(--accent);text-transform:uppercase}.akcm h4{font:500 14px/1.3 var(--akcm-font-heading,Arial,sans-serif);margin:14px 0 10px;color:var(--muted);text-transform:uppercase}.akcm p{margin:10px 0}.akcm section{padding:22px 0;border-bottom:1px solid var(--soft)}.akcm fieldset{border:0;padding:0;margin:0;min-width:0}.akcm details{border:1px solid var(--soft);border-radius:9px 22px 12px 12px;background:var(--panel);padding:10px 14px;margin:12px 0}.akcm summary{cursor:pointer;color:var(--accent);font-weight:600}
  .akcm input:not([type=checkbox]),.akcm select,.akcm textarea{display:block!important;width:100%!important;min-width:0!important;border:1px solid var(--soft)!important;background:var(--panel)!important;border-radius:9px 18px 9px 9px!important;padding:10px!important;color:var(--ink)!important;font:14px/1.4 var(--akcm-font-body,Arial,sans-serif)!important;letter-spacing:0!important;margin-top:5px}.akcm textarea{min-height:75px;resize:vertical}.akcm label{display:block;font-size:13px;margin-bottom:12px}.akcm input[type=checkbox]{width:auto;margin-right:7px}.akcm-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px}.akcm-slots{display:grid;grid-template-columns:repeat(7,minmax(50px,1fr));gap:10px}
  .akcm-choice-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px;max-height:280px;overflow:auto;padding:10px;border:1px solid var(--soft);border-radius:10px 24px 12px 12px;background:var(--panel);margin:8px 0 20px}.akcm .akcm-choice{display:flex!important;align-items:center;gap:9px;margin:0!important;padding:10px 12px;border:1px solid transparent;border-radius:8px 18px 8px 8px;background:var(--soft);cursor:pointer}.akcm .akcm-choice:hover{border-color:var(--hover)}.akcm .akcm-choice:has(input:checked){border-color:var(--accent);color:var(--accent);background:var(--panel)}.akcm .akcm-choice input{flex:0 0 auto;margin:0!important}.akcm .akcm-choice small{display:inline-block;margin-right:5px;color:var(--accent)}
  .post-content.akcm-card,.akcm-card.akcm-card{display:block!important;float:none!important;clear:both!important;width:100%!important;max-width:100%!important;margin:0 auto!important;box-shadow:none!important}
  .akcm-card .custom_tag_shopcard,.akcm-card .shopcard,.akcm-card .shop-card{display:block!important;box-sizing:border-box!important;width:100%!important;max-width:none!important;margin:0!important;padding:12px!important;float:none!important;clear:both!important;border:0!important;border-radius:0!important;box-shadow:none!important;color:var(--ink)!important;background-color:var(--surface)!important;background-image:repeating-linear-gradient(45deg,color-mix(in srgb,var(--accent) 18%,transparent) 0 2px,transparent 2px 28px),repeating-linear-gradient(-45deg,color-mix(in srgb,var(--accent) 18%,transparent) 0 2px,transparent 2px 28px)!important;font:400 16px/1.55 var(--akcm-font-body,Arial,sans-serif)!important}
  .akcm-card .custom_tag_shopsection,.akcm-card .shopsection,.akcm-card .shop-section{display:block!important;box-sizing:border-box!important;width:100%!important;max-width:none!important;margin:0 0 20px!important;padding:0!important;border:1px solid var(--line)!important;border-radius:12px!important;background:var(--panel)!important;box-shadow:none!important;overflow:hidden!important}
  .akcm-card .custom_tag_shopsection:last-child,.akcm-card .shopsection:last-child,.akcm-card .shop-section:last-child{margin-bottom:0!important}
  .akcm-card .custom_tag_shoptitle,.akcm-card .shoptitle,.akcm-card .shop-title{display:block!important;box-sizing:border-box!important;width:100%!important;margin:0!important;padding:17px 26px!important;border:0!important;border-bottom:3px solid var(--accent)!important;border-radius:0!important;background:color-mix(in srgb,var(--ink) 78%,var(--accent))!important;color:var(--on-accent)!important;text-align:left!important;font:600 19px/1.25 var(--akcm-font-heading,Arial,sans-serif)!important;letter-spacing:.035em!important;text-transform:uppercase!important;box-shadow:none!important}
  .akcm-card .custom_tag_shoptitle *,.akcm-card .shoptitle *,.akcm-card .shop-title *{margin:0!important;color:inherit!important;font:inherit!important;letter-spacing:inherit!important;text-align:inherit!important}
  .akcm-card .custom_tag_shopcontent,.akcm-card .shopcontent,.akcm-card .shop-content{display:block!important;box-sizing:border-box!important;width:100%!important;max-width:none!important;margin:0!important;padding:20px 26px!important;border:0!important;border-radius:0!important;background:var(--panel)!important;color:var(--ink)!important;font:400 16px/1.55 var(--akcm-font-body,Arial,sans-serif)!important;box-shadow:none!important}
  .akcm-card .custom_tag_shopcontent table,.akcm-card .shopcontent table,.akcm-card .shop-content table{width:100%!important;max-width:none!important;margin:0 0 14px!important;font-family:var(--akcm-font-body,Arial,sans-serif)!important}
  @media(max-width:700px){.akcm-card .custom_tag_shopcard,.akcm-card .shopcard,.akcm-card .shop-card{padding:7px!important}.akcm-card .custom_tag_shoptitle,.akcm-card .shoptitle,.akcm-card .shop-title{padding:14px 16px!important;font-size:17px!important}.akcm-card .custom_tag_shopcontent,.akcm-card .shopcontent,.akcm-card .shop-content{padding:15px!important;font-size:14px!important}}
  .akcm-card .akcm,.akcm-card .akcm-card-inner,.akcm-card [data-bbcode="akcm"]{display:block!important;width:100%!important;max-width:100%!important;margin-right:auto!important;margin-left:auto!important;box-sizing:border-box!important}
  .akcm-card .akcmrankname,.akcm-card .custom_tag_akcmrankname,.akcm-card .akcm-rankname,.akcm-card .akcm__rankname,.akcm-card [data-bbcode="akcmrankname"]{display:flex!important;align-items:center!important;justify-content:center!important;text-align:center!important;line-height:1!important;padding:0!important}
  .akcm [aria-invalid="true"]{border-color:var(--hover)!important;box-shadow:0 0 0 2px color-mix(in srgb,var(--hover) 20%,transparent)}.akcm-field-error{display:block;margin-top:6px;color:var(--hover);font-weight:700}
  .akcm button{font:600 13px var(--akcm-font-body,Arial,sans-serif);background:var(--soft);color:var(--ink);border:1px solid var(--line);border-radius:8px 18px 8px 8px;padding:11px 15px;cursor:pointer}.akcm button:hover{border-color:var(--hover);color:var(--hover)}.akcm button.akcm-primary{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}.akcm button.akcm-primary:hover{background:var(--hover);border-color:var(--hover);color:var(--on-accent)}.akcm button:disabled{opacity:.5;cursor:wait}.akcm :focus-visible{outline:3px solid var(--hover);outline-offset:2px}.akcm-toolbar{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:20px 0}.akcm-toolbar select{flex:1;min-width:180px;width:auto}
  .akcm-metrics{display:grid;grid-template-columns:repeat(2,1fr);gap:12px;margin:22px 0}.akcm-metrics>div{padding:18px;border-radius:9px 22px 12px 12px;background:var(--accent);color:var(--on-accent)}.akcm-metrics small{display:block;color:inherit;opacity:.76}.akcm-metrics strong{display:block;font-size:clamp(20px,3vw,30px);font-weight:500}.akcm-scroll{width:100%;max-height:430px;overflow:auto;padding:8px;border:1px solid var(--soft);border-radius:9px 22px 12px 12px;background:color-mix(in srgb,var(--panel) 82%,transparent);scrollbar-gutter:stable both-edges}.akcm table{width:100%;border-collapse:collapse;margin-bottom:10px;table-layout:fixed}.akcm th{padding:6px 8px;font:500 12px/1.25 var(--akcm-font-heading,Arial,sans-serif)!important;letter-spacing:.5px!important;text-align:left;color:var(--muted);text-transform:uppercase;white-space:nowrap!important;overflow-wrap:normal!important;word-break:normal!important;writing-mode:horizontal-tb!important}.akcm td{padding:4px;min-width:0;vertical-align:top;word-break:normal!important;writing-mode:horizontal-tb!important}.akcm-list{display:grid!important;gap:4px;width:max-content!important;border-collapse:separate!important}.akcm-list thead,.akcm-list tbody,.akcm-list tr{display:contents!important}.akcm-list colgroup{display:none!important}.akcm-list th,.akcm-list td{display:block!important;min-width:0!important}.akcm-list th{position:sticky;top:0;z-index:2;background:var(--surface)}.akcm-list input,.akcm-list select{margin:0!important}.akcm-list-inventory{grid-template-columns:250px 170px 120px 90px 240px 240px 42px}.akcm-list-property{grid-template-columns:340px 520px 42px}.akcm-list-missions,.akcm-list-quests{grid-template-columns:360px 90px 520px 42px}.akcm pre{white-space:pre-wrap;overflow-wrap:anywhere;font:12px/1.6 monospace;max-height:400px;overflow:auto;background:var(--panel);padding:16px}.akcm .error{color:var(--hover);font-weight:bold}
  .akcm-diff table{background:var(--panel);border:1px solid var(--soft)}.akcm-diff th,.akcm-diff td{border-bottom:1px solid var(--soft);padding:9px;text-align:left}.akcm-diff ul{margin:8px 0 0 18px;padding:0}.akcm-errorbox{margin:14px 0;padding:14px 16px;border:1px solid var(--hover);border-radius:9px 22px 12px 12px;background:color-mix(in srgb,var(--hover) 12%,var(--panel));color:var(--ink)}.akcm-errorbox h3{margin:0 0 8px!important;color:var(--hover)!important}.akcm-errorbox p{margin:0}
  .akcm-card table{table-layout:fixed;border-collapse:collapse;width:100%;margin:18px 0;background:var(--panel)}.akcm-card td:first-child{width:68%}.akcm-card td:last-child{width:32%}.akcm-card td{padding:14px 18px;border:1px solid var(--soft);vertical-align:top}.akcm-card>table:first-of-type,.akcm-card>table:nth-of-type(2){background:var(--accent);color:var(--on-accent)}.akcm-card details,.akcm-card .spoiler-box{border:1px solid var(--soft);border-radius:10px 26px 12px 12px;background:var(--panel);padding:12px 16px;margin:12px 0 24px}.akcm-card summary{color:var(--accent);cursor:pointer;font-weight:600}.akcm-card details table{margin:12px 0 0}.akcm-card td p{margin:0}.akcm-card>strong,.akcm-card>p>strong{color:var(--accent)}.akcm-card img{max-width:100%}.akcm-card{overflow-wrap:anywhere}.akcm-card .spoiler-box{margin-top:20px}.akcm-card pre{white-space:pre-wrap}
  .akcm-card table[width="72%"]{width:min(72%,760px)!important;margin:18px auto!important;background:var(--accent)!important;color:var(--on-accent)!important;border-radius:10px 28px 12px 12px!important;border-collapse:separate!important;overflow:hidden}.akcm-card table[width="72%"] td{width:auto!important;border:0!important;padding:13px 20px!important}.akcm-card table[width="72%"] a{color:inherit!important}.akcm-card .quote-box{max-width:920px;margin:14px auto 26px!important;border:1px solid var(--line)!important;border-radius:10px 26px 12px 12px!important;background:var(--panel)!important;padding:15px 20px!important}.akcm-card .quote-box .quote-box-head{display:none!important}.akcm-card .quote-box a{color:var(--accent)!important;font-weight:700}
  @media(max-width:760px){.akcm-metrics{grid-template-columns:1fr}.akcm-slots{grid-template-columns:repeat(3,1fr)}.akcm-grid{grid-template-columns:1fr}.akcm h2{font-size:24px}.akcm-toolbar{display:grid;grid-template-columns:1fr}.akcm-toolbar select,.akcm-toolbar button{width:100%}.akcm-card td{padding:8px;font-size:13px}.akcm-card td:last-child{width:35%}.akcm-card>table:nth-of-type(-n+2) td{display:block;width:auto!important}.akcm-card>table:nth-of-type(-n+2) td:last-child{white-space:nowrap}.akcm-card>table:nth-of-type(-n+2){display:table;width:100%}}
  .akcm.akcm .akcm-actions{display:flex!important;flex-wrap:wrap!important;align-items:center!important;gap:12px!important;margin:14px 0!important;min-width:0}
  .akcm.akcm button{position:static!important;float:none!important;transform:none!important;height:auto!important;line-height:1.4!important;white-space:normal!important;max-width:100%!important}
  .akcm.akcm .akcm-entry>button{margin:12px 12px 0 0!important}.akcm.akcm label>button{margin-top:12px!important}.akcm.akcm .akcm-actions>button{margin:0!important}
  .akcm.akcm .akcm-grid{align-items:end!important;gap:20px!important}.akcm.akcm .akcm-grid>label{display:flex!important;flex-direction:column!important;justify-content:flex-end!important;margin:0!important;align-self:stretch!important;min-width:0}.akcm.akcm .akcm-grid>label>input,.akcm.akcm .akcm-grid>label>select{margin:10px 0 0!important;min-height:44px!important}
  .akcm.akcm .akcm-payroll{margin-top:20px!important}.akcm.akcm .akcm-record>button{flex-shrink:0;align-self:center}.akcm.akcm .akcm-grid>.akcm-actions{margin:0!important;align-self:end}
  .akcm-operation-list{display:grid;grid-template-columns:1fr;gap:14px;margin:18px 0 26px}.akcm-operation-card{display:grid;grid-template-columns:minmax(0,1fr) minmax(220px,320px);align-items:end;gap:18px;padding:18px;border:1px solid var(--soft);border-radius:10px 24px 10px 10px;background:color-mix(in srgb,var(--panel) 88%,var(--soft))}.akcm-operation-card label{margin:0}.akcm-operation-card button{min-height:44px;width:100%}
  .akcm-card table:has(td:only-child){background:var(--accent)!important;color:var(--on-accent)!important;border-radius:12px;overflow:hidden;margin:16px 0 24px!important}
  .akcm-card table td:only-child{width:100%!important;text-align:center!important;padding:20px!important;border:0!important;background:var(--accent)!important;color:var(--on-accent)!important;font-variant-numeric:tabular-nums}
  .akcm.akcm [hidden],.akcm.akcm #akcm-editor [hidden]{display:none!important}
  .akcm.akcm .akcm-diff-table{border:1px solid var(--line);background:var(--panel)}.akcm.akcm .akcm-diff-row{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;border-bottom:1px solid var(--line)}.akcm.akcm .akcm-diff-cell{padding:10px;overflow-wrap:anywhere;min-width:0;font:14px/1.5 var(--akcm-font-body,Arial,sans-serif);text-align:left}.akcm.akcm .akcm-diff-heading{font-weight:700;background:var(--soft)}
  .akcm.akcm h3{text-align:center!important;clear:both!important}
  .akcm.akcm .akcm-records,.akcm.akcm #akcm-history-entries{max-height:520px;overflow:auto;scrollbar-gutter:stable;scrollbar-width:auto}
  .akcm.akcm .akcm-record{display:flex!important;justify-content:space-between;gap:16px;padding:14px!important;margin:8px 0!important;background:var(--panel);border:1px solid var(--line);border-radius:10px;min-width:0}
  .akcm.akcm .akcm-record>div:first-child{flex:1;min-width:0;overflow-wrap:anywhere}.akcm.akcm .akcm-record>div:last-child{flex-shrink:0}.akcm.akcm .akcm-record p{margin:3px 0!important;font:14px/1.5 var(--akcm-font-body,Arial,sans-serif)!important}.akcm.akcm .akcm-record strong{font-size:16px!important}
  .akcm.akcm .akcm-entry{padding:18px;margin:15px 0;background:var(--panel);border:2px solid var(--accent);border-radius:10px}.akcm.akcm .akcm-entry label:first-child{grid-column:1/-1}
  .akcm.akcm table{display:table!important;width:100%!important;table-layout:fixed!important;border-collapse:collapse!important}.akcm.akcm thead{display:table-header-group!important}.akcm.akcm tbody{display:table-row-group!important}.akcm.akcm tr{display:table-row!important}.akcm.akcm th,.akcm.akcm td{display:table-cell!important;position:static!important;float:none!important;width:auto!important;max-width:none!important;min-width:0!important;white-space:normal!important;overflow-wrap:anywhere!important;padding:10px!important;text-align:left!important;font:14px/1.5 var(--akcm-font-body,Arial,sans-serif)!important;letter-spacing:normal!important}.akcm.akcm th{font-weight:700!important;background:var(--soft)!important}
  .akcm.akcm .akcm-metrics{text-align:center;font-variant-numeric:tabular-nums}.akcm.akcm #akcm-topic-link{padding:12px 0;overflow-wrap:anywhere}.akcm.akcm label{float:none!important;width:auto!important}.akcm-card{font-variant-numeric:tabular-nums}.akcm-card>.post-sig,.akcm-card .post-sig{display:none!important}.akcm-card>table:first-of-type,.akcm-card>table:nth-of-type(2){background:var(--panel);color:var(--ink)}
  .akcm.akcm .akcm-card table[width="72%"]{width:min(64%,720px)!important;margin:16px auto 20px!important;background:var(--accent)!important;color:var(--on-accent)!important;border:0!important;border-radius:10px 26px 12px 12px!important;border-collapse:separate!important;overflow:hidden}
  .akcm.akcm .akcm-card table[width="72%"] td{display:table-cell!important;width:100%!important;padding:13px 20px!important;border:0!important;text-align:center!important;background:transparent!important;color:inherit!important}
  .akcm.akcm .akcm-card .quote-box{max-width:920px;margin:14px auto 26px!important;border:1px solid var(--line)!important;border-radius:10px 26px 12px 12px!important;background:var(--panel)!important;padding:15px 20px!important;color:var(--ink)!important}
  .akcm.akcm .akcm-card table[width="64%"]{width:min(64%,720px)!important;margin:18px auto 14px!important;background:var(--accent)!important;color:var(--on-accent)!important;border:0!important;border-radius:10px 26px 12px 12px!important;border-collapse:separate!important;overflow:hidden}
  .akcm.akcm .akcm-card table[width="64%"] td{width:100%!important;padding:15px 20px!important;border:0!important;text-align:center!important;background:transparent!important;color:inherit!important}
  .akcm.akcm .akcm-card table[width="93%"]{width:min(93%,1080px)!important;margin:0 auto 28px!important;background:var(--panel)!important;color:var(--ink)!important;border:1px solid var(--accent)!important;border-radius:10px 26px 12px 12px!important;border-collapse:separate!important;overflow:hidden}
  .akcm.akcm .akcm-card table[width="93%"] td{width:33.333%!important;padding:17px 14px!important;border:0!important;text-align:center!important;background:transparent!important;color:var(--ink)!important;vertical-align:middle!important}
  .akcm.akcm .akcm-card table[width="93%"] a{color:var(--accent)!important;font-weight:700}  @media(max-width:600px){.akcm-operation-card{grid-template-columns:1fr;padding:13px;gap:10px}.akcm.akcm .akcm-record{gap:8px}.akcm.akcm .akcm-entry{padding:10px}.akcm.akcm th,.akcm.akcm td{font-size:12px!important;padding:6px!important}.akcm.akcm .akcm-card table[width="72%"],.akcm.akcm .akcm-card table[width="64%"],.akcm.akcm .akcm-card table[width="93%"]{width:100%!important}}
  .akcm-card.akcm-card.akcm-card .akcm-specialization-heading{display:table!important;width:100%!important;max-width:100%!important;height:auto!important;min-height:0!important;margin:18px auto 14px!important;border:0!important;border-radius:12px 26px 12px 12px!important;background:var(--accent)!important;color:var(--on-accent)!important;overflow:hidden}
  .akcm-card.akcm-card.akcm-card .akcm-specialization-heading td{width:100%!important;height:auto!important;padding:20px!important;border:0!important;text-align:center!important;background:transparent!important;color:inherit!important}
  .akcm-card.akcm-card.akcm-card .akcm-specialization-items{display:block!important;box-sizing:border-box!important;width:100%!important;max-width:100%!important;height:auto!important;min-height:0!important;margin:0 auto 26px!important;padding:16px!important;border:1px solid var(--accent)!important;border-radius:12px 26px 12px 12px!important;background:var(--panel)!important;color:var(--ink)!important;overflow:visible!important}
  .akcm-card.akcm-card.akcm-card .akcm-specialization-items tbody,.akcm-card.akcm-card.akcm-card .akcm-specialization-items tr{display:contents!important;height:auto!important}
  .akcm-card.akcm-card.akcm-card .akcm-specialization-items{display:flex!important;flex-wrap:wrap!important;justify-content:center!important;align-items:center!important;gap:12px 24px!important}
  .akcm-card.akcm-card.akcm-card .akcm-specialization-items td{display:block!important;flex:0 1 auto!important;box-sizing:border-box!important;width:auto!important;max-width:100%!important;min-width:0!important;height:auto!important;min-height:0!important;padding:8px 12px!important;border:0!important;background:transparent!important;color:var(--ink)!important;text-align:center!important;white-space:normal!important;overflow-wrap:anywhere!important}
  .akcm-card.akcm-card.akcm-card .akcm-specialization-items td p{margin:0!important;text-align:center!important}
  .akcm-card.akcm-card.akcm-card .akcm-specialization-items a{color:var(--accent)!important}
  :where(.custom_tag_shopcard,.shopcard,.shop-card) :is(.quote-box,.spoiler-box)>:first-child{font-family:var(--font-g,"Nunito Sans",Arial,sans-serif)!important;font-style:normal!important;font-weight:600!important;letter-spacing:normal!important;text-transform:none!important}
`;
  return {archiveAdapter,serviceCursor,serviceReceipt,readElements,sourceElements,updateElements,playerId,serviceRequest,serviceRegistry,serviceCharacter,serviceExisting,servicePreview,serviceDebit,RANKS,SLOT_PRICES,topicIdFromLink,fresh,totals,validate,parse,serialize,transition,transitionBatch,patchSecond,readAge,patchAge,firstPostDesign,artifactTitle,livingRate,purchaseReceipt,artifactLink,normalizeItemLink,card,forumAdapter,readLevel,activePersonalTopics,sourceLevel,bulkExperience,commit,refreshCard,synchronize,migrate,boot,panel,CSS};
});





/* Event management and desktop attention panel, bundled with character-manager. */
(function(W){'use strict';if(W.AkatsukiEvents)return;
const CFG=W.AKATSUKI_CHARACTER_MANAGER||{},APP=16777215,KEY='akEventsConfig1',VISITS='akEventsVisits1',TZ=CFG.forumTimeZone||'Europe/Moscow';
const uid=()=>String(W.UserID||W.uid||''),group=()=>Number(W.GroupID||3),admin=()=>group()===1&&!!uid(),esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const RULES={post:'\u0425\u043e\u0442\u044f \u0431\u044b \u043e\u0434\u043d\u043e \u0441\u043e\u043e\u0431\u0449\u0435\u043d\u0438\u0435 \u0432 \u0442\u0435\u043c\u0435',today:'\u0421\u043e\u043e\u0431\u0449\u0435\u043d\u0438\u0435 \u0441\u0435\u0433\u043e\u0434\u043d\u044f \u043f\u043e \u0432\u0440\u0435\u043c\u0435\u043d\u0438 \u0444\u043e\u0440\u0443\u043c\u0430',period:'\u0425\u043e\u0442\u044f \u0431\u044b \u043e\u0434\u043d\u043e \u0441\u043e\u043e\u0431\u0449\u0435\u043d\u0438\u0435 \u0437\u0430 \u043f\u0435\u0440\u0438\u043e\u0434',participation:'\u0423\u0447\u0430\u0441\u0442\u0438\u0439 \u0437\u0430 \u043f\u0435\u0440\u0438\u043e\u0434',streak:'\u0415\u0436\u0435\u0434\u043d\u0435\u0432\u043d\u044b\u0435 \u0441\u043e\u043e\u0431\u0449\u0435\u043d\u0438\u044f \u043f\u043e\u0434\u0440\u044f\u0434',visit:'\u041e\u0442\u043a\u0440\u044b\u0442\u044c \u0441\u0441\u044b\u043b\u043a\u0443 \u043e\u0434\u0438\u043d \u0440\u0430\u0437',like:'\u041b\u0430\u0439\u043a \u043d\u0430 \u0443\u043a\u0430\u0437\u0430\u043d\u043d\u044b\u0439 \u043f\u043e\u0441\u0442'};
let shared=null,pending=null,clockOffset=(Number(W.RequestTime)*1000||Date.now())-Date.now(),states={},visits=[],side,editor,hidden=true,updateVisibility=()=>{};
const periodRule=rule=>rule==='period'||rule==='participation';
const now=()=>Date.now()+clockOffset;
const day=t=>new Intl.DateTimeFormat('en-CA',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(t));
function target(value){const u=new URL(value,location.href);if(u.origin!==location.origin||!/^https?:$/.test(u.protocol))throw Error('\u0423\u043a\u0430\u0436\u0438\u0442\u0435 \u0441\u0441\u044b\u043b\u043a\u0443 \u043d\u0430 \u044d\u0442\u043e\u0442 \u0444\u043e\u0440\u0443\u043c');return {href:u.href,topic:u.pathname==='/viewtopic.php'?u.searchParams.get('id'):'',post:(/^#p(\d+)$/.exec(u.hash)||[])[1]||u.searchParams.get('pid')||''};}
function validDate(s){return typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number(s.slice(0,4))>=1000&&Number.isFinite(Date.parse(s+'T12:00:00Z'))&&new Date(s+'T12:00:00Z').toISOString().slice(0,10)===s;}
function ruleLabel(e){return RULES[e.rule]+(e.rule==='participation'?' \u00b7 '+e.participationCount+' \u0441\u043e\u043e\u0431\u0449\u0435\u043d\u0438\u0439':'')+(periodRule(e.rule)?' \u00b7 '+e.dateFrom+' \u2014 '+e.dateTo+' (\u0432\u043a\u043b\u044e\u0447\u0438\u0442\u0435\u043b\u044c\u043d\u043e)':e.rule==='streak'?' \u00b7 '+e.streakDays+' \u0434\u043d\u0435\u0439, \u043d\u0430\u0447\u0438\u043d\u0430\u044f \u0441 '+e.streakFrom:'');}
function validate(e){if(!e.id||typeof e.text!=='string'||!e.text.trim())throw Error('\u0423\u043a\u0430\u0436\u0438\u0442\u0435 \u0442\u0435\u043a\u0441\u0442 \u0438\u0432\u0435\u043d\u0442\u0430');if(!RULES[e.rule])throw Error('\u0412\u044b\u0431\u0435\u0440\u0438\u0442\u0435 \u043f\u0440\u0430\u0432\u0438\u043b\u043e');const t=target(e.url);if(['post','today','period','participation','streak'].includes(e.rule)&&!/^\d+$/.test(t.topic))throw Error('\u0414\u043b\u044f \u043f\u0440\u043e\u0432\u0435\u0440\u043a\u0438 \u0441\u043e\u043e\u0431\u0449\u0435\u043d\u0438\u044f \u043d\u0443\u0436\u043d\u0430 \u0441\u0441\u044b\u043b\u043a\u0430 \u043d\u0430 \u0442\u0435\u043c\u0443');if(e.rule==='like'&&!/^\d+$/.test(t.post))throw Error('\u0414\u043b\u044f \u043b\u0430\u0439\u043a\u0430 \u043d\u0443\u0436\u043d\u0430 \u0441\u0441\u044b\u043b\u043a\u0430 \u043d\u0430 \u043a\u043e\u043d\u043a\u0440\u0435\u0442\u043d\u044b\u0439 \u043f\u043e\u0441\u0442 (#p123)');if(e.rule==='streak'&&(!Number.isInteger(e.streakDays)||e.streakDays<1||e.streakDays>365||!validDate(e.streakFrom)))throw Error('\u0423\u043a\u0430\u0436\u0438\u0442\u0435 \u0447\u0438\u0441\u043b\u043e \u0434\u043d\u0435\u0439 \u043f\u043e\u0434\u0440\u044f\u0434 (1\u2013365) \u0438 \u0434\u0430\u0442\u0443 \u043d\u0430\u0447\u0430\u043b\u0430 \u0443\u0447\u0451\u0442\u0430');if(e.rule==='participation'&&(!Number.isSafeInteger(e.participationCount)||e.participationCount<1))throw Error('\u0423\u043a\u0430\u0436\u0438\u0442\u0435 \u0442\u0440\u0435\u0431\u0443\u0435\u043c\u043e\u0435 \u043a\u043e\u043b\u0438\u0447\u0435\u0441\u0442\u0432\u043e \u0443\u0447\u0430\u0441\u0442\u0438\u0439 (\u0446\u0435\u043b\u043e\u0435 \u0447\u0438\u0441\u043b\u043e \u043e\u0442 1)');if(periodRule(e.rule)){if(!validDate(e.dateFrom)||!validDate(e.dateTo))throw Error('\u0423\u043a\u0430\u0436\u0438\u0442\u0435 \u043a\u043e\u0440\u0440\u0435\u043a\u0442\u043d\u044b\u0435 \u0434\u0430\u0442\u044b \u043d\u0430\u0447\u0430\u043b\u0430 \u0438 \u043e\u043a\u043e\u043d\u0447\u0430\u043d\u0438\u044f');if(e.dateFrom>e.dateTo)throw Error('\u0414\u0430\u0442\u0430 \u043d\u0430\u0447\u0430\u043b\u0430 \u0434\u043e\u043b\u0436\u043d\u0430 \u0431\u044b\u0442\u044c \u043d\u0435 \u043f\u043e\u0437\u0436\u0435 \u0434\u0430\u0442\u044b \u043e\u043a\u043e\u043d\u0447\u0430\u043d\u0438\u044f');}if(!Array.isArray(e.groups)||e.groups.some(x=>!Number.isInteger(x)||x<1))throw Error('\u041d\u0435\u0432\u0435\u0440\u043d\u044b\u0435 ID \u0433\u0440\u0443\u043f\u043f');return e;}
async function request(url,options={}){const c=new AbortController(),timer=setTimeout(()=>c.abort(),15000);try{const r=await fetch(url,{credentials:'same-origin',cache:'no-store',...options,signal:c.signal});if(!r.ok)throw Error('\u0424\u043e\u0440\u0443\u043c \u0432\u0435\u0440\u043d\u0443\u043b HTTP '+r.status);const dt=Date.parse(r.headers.get('date'));if(Number.isFinite(dt))clockOffset=dt-Date.now();return r;}finally{clearTimeout(timer);}}
async function api(params){const r=await request('/api.php',{method:'POST',body:new URLSearchParams({format:'json',charset:'utf-8',...params})});const d=await r.json();if(d.error){if(String(d.error.code)==='404'&&params.method==='storage.get')return {storage:{data:{}}};throw Error('\u041e\u0448\u0438\u0431\u043a\u0430 API '+(d.error.code||''));}if(!d.response)throw Error('\u041d\u0435\u0438\u0437\u0432\u0435\u0441\u0442\u043d\u044b\u0439 \u043e\u0442\u0432\u0435\u0442 API');return d.response;}
async function store(params){return api(params);}
async function config(force=false){if(shared&&!force)return shared;if(pending&&!force)return pending;pending=store({method:'storage.get',app_id:APP,key:KEY}).then(r=>{const raw=r.storage?.data?.[KEY];const d=raw?JSON.parse(raw):{v:1,revision:0,events:[]};if(d.v!==1||!Array.isArray(d.events))throw Error('\u041d\u0435\u0438\u0437\u0432\u0435\u0441\u0442\u043d\u044b\u0439 \u0444\u043e\u0440\u043c\u0430\u0442 \u0438\u0432\u0435\u043d\u0442\u043e\u0432');d.events.forEach(validate);shared=d;return d;}).finally(()=>pending=null);return pending;}
async function save(events,revision){if(!admin())throw Error('\u0423\u043f\u0440\u0430\u0432\u043b\u0435\u043d\u0438\u0435 \u0434\u043e\u0441\u0442\u0443\u043f\u043d\u043e \u0430\u0434\u043c\u0438\u043d\u0438\u0441\u0442\u0440\u0430\u0442\u043e\u0440\u0443');const current=await config(true);if(current.revision!==revision)throw Error('\u0418\u0432\u0435\u043d\u0442\u044b \u0438\u0437\u043c\u0435\u043d\u0438\u043b \u0434\u0440\u0443\u0433\u043e\u0439 \u0430\u0434\u043c\u0438\u043d\u0438\u0441\u0442\u0440\u0430\u0442\u043e\u0440. \u041f\u0435\u0440\u0435\u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u0435 \u0441\u043f\u0438\u0441\u043e\u043a \u043f\u0435\u0440\u0435\u0434 \u0441\u043e\u0445\u0440\u0430\u043d\u0435\u043d\u0438\u0435\u043c');events.forEach(validate);const next={v:1,revision:revision+1,events,updatedAt:new Date(now()).toISOString()};const value=JSON.stringify(next);if(value.length>60000)throw Error('\u0421\u043f\u0438\u0441\u043e\u043a \u0438\u0432\u0435\u043d\u0442\u043e\u0432 \u0441\u043b\u0438\u0448\u043a\u043e\u043c \u0431\u043e\u043b\u044c\u0448\u043e\u0439');if(!W.ForumAPITicket)throw Error('\u041d\u0435\u0442 \u0442\u043e\u043a\u0435\u043d\u0430 \u0430\u0434\u043c\u0438\u043d\u0438\u0441\u0442\u0440\u0430\u0442\u043e\u0440\u0430. \u041e\u0431\u043d\u043e\u0432\u0438\u0442\u0435 \u0441\u0442\u0440\u0430\u043d\u0438\u0446\u0443');await store({method:'storage.set',app_id:APP,key:KEY,token:W.ForumAPITicket,value});shared=next;renderSide();return next;}
async function loadVisits(){if(!uid())return [];const r=await store({method:'storage.get',user_id:uid(),key:VISITS}),raw=r.storage?.data?.[VISITS]||'';return raw.split('\n').filter(x=>x.trim()).map(x=>JSON.parse(x));}
const stamp=e=>e.id+':'+(e.version||1);
function completed(e){return visits.some(x=>x.action!=='dismiss'&&x.key===stamp(e)&&(e.rule!=='today'||x.day===day(now())));}
function dismissed(e){return visits.some(x=>x.action==='dismiss'&&x.key===stamp(e));}
async function dismiss(e){if(!uid()||dismissed(e))return;if(!W.ForumAPITicket)throw Error('\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u0441\u043e\u0445\u0440\u0430\u043d\u0438\u0442\u044c \u0437\u0430\u043a\u0440\u044b\u0442\u0438\u0435');const record={action:'dismiss',key:stamp(e),event:e.id,version:e.version||1,user:uid(),name:String(W.UserLogin||W.UserName||'\u041f\u0440\u043e\u0444\u0438\u043b\u044c '+uid()),time:now()};
await store({method:'storage.set',user_id:uid(),key:VISITS,token:W.ForumAPITicket,action:'append',value:'\n'+JSON.stringify(record)});visits.push(record);renderSide();}
async function remember(e){if(!uid()||completed(e))return;if(!W.ForumAPITicket)throw Error('\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u0441\u043e\u0445\u0440\u0430\u043d\u0438\u0442\u044c \u0432\u044b\u043f\u043e\u043b\u043d\u0435\u043d\u0438\u0435');const record={key:stamp(e),rule:e.rule,day:day(now()),time:now()};await store({method:'storage.set',user_id:uid(),key:VISITS,token:W.ForumAPITicket,action:'append',value:'\n'+JSON.stringify(record)});visits.push(record);}
async function visit(e){if(!uid()||e.rule!=='visit')return;await remember(e);states[e.id]={done:true,version:stamp(e)};renderSide();}
async function html(url){const u=new URL(url,location.href);if(u.origin!==location.origin)throw Error('\u0421\u0441\u044b\u043b\u043a\u0430 \u0432\u0435\u0434\u0451\u0442 \u043d\u0430 \u0434\u0440\u0443\u0433\u043e\u0439 \u0441\u0430\u0439\u0442');const r=await request(u.href);const charset=/charset\s*=\s*["']?([^;\s"']+)/i.exec(r.headers.get('content-type')||'');return new DOMParser().parseFromString(new TextDecoder(charset?.[1]||document.characterSet||'windows-1251').decode(await r.arrayBuffer()),'text/html');}
function author(post){return post.getAttribute('data-user-id')||(/[?&]id=(\d+)/.exec(post.querySelector('.pa-author a[href*="profile.php?id="],.post-author a[href*="profile.php?id="],.pl-profile a[href*="profile.php?id="],.post-links a[href*="profile.php?id="]')?.getAttribute('href')||'')||[])[1]||'';}
function postDay(p){
  const seconds=Number(p.getAttribute('data-posted')||p.querySelector('[data-posted]')?.getAttribute('data-posted'));
  if(seconds>0)return day(seconds*1000);
  const header=p.querySelector('.permalink')||p.querySelector('h3,.posthead');
  const label=header?.textContent.trim()||'',date=/\d{4}-\d{2}-\d{2}/.exec(label);
  if(date)return date[0];
  const today=day(now());
  if(/^(?:\u0441\u0435\u0433\u043e\u0434\u043d\u044f|today)\s/i.test(label))return today;
  if(/^(?:\u0432\u0447\u0435\u0440\u0430|yesterday)\s/i.test(label)){
    return new Date(Date.parse(today+'T00:00:00Z')-86400000).toISOString().slice(0,10);
  }
  return '';
}
async function topicPosts(topic){const q=[1],seen=new Set(),posts=new Map();while(q.length){const batch=q.splice(0,3).filter(n=>!seen.has(n));batch.forEach(n=>seen.add(n));if(seen.size>300)throw Error('\u0422\u0435\u043c\u0430 \u0431\u043e\u043b\u044c\u0448\u0435 300 \u0441\u0442\u0440\u0430\u043d\u0438\u0446');const docs=await Promise.all(batch.map(p=>html('/viewtopic.php?id='+topic+'&p='+p+'&ake='+Date.now())));for(const doc of docs){if(!doc.querySelector('.post[id^="p"] .post-content'))throw Error('\u0422\u0435\u043c\u0430 \u043d\u0435\u0434\u043e\u0441\u0442\u0443\u043f\u043d\u0430');doc.querySelectorAll('.post[id^="p"]').forEach(p=>{if(/^p\d+$/.test(p.id)&&!posts.has(p.id))posts.set(p.id,p);});doc.querySelectorAll('.pagelink a[href],.pagination a[href]').forEach(a=>{const u=new URL(a.getAttribute('href'),location.href),p=Number(u.searchParams.get('p')||1);if(u.origin===location.origin&&u.searchParams.get('id')===String(topic)&&Number.isInteger(p)&&p>0&&!seen.has(p)&&!q.includes(p))q.push(p);});}}return [...posts.values()];}
function visible(e){return e.enabled!==false&&typeof e.text==='string'&&!!e.text.trim()&&typeof e.url==='string'&&!!e.url.trim()&&Array.isArray(e.groups)&&e.groups.includes(group());}
function streakProgress(dates,count,today){
  const datesInOrder=[...new Set(dates.filter(validDate))].sort();
  let run=0,best=0,previous=null;
  for(const value of datesInOrder){
    const current=Date.parse(value+'T00:00:00Z');
    run=previous!==null&&current-previous===86400000?run+1:1;
    best=Math.max(best,run);previous=current;
  }
  return {done:best>=count,hasToday:datesInOrder.includes(today),count:Math.min(best,count)};
}
function consecutiveDays(dates,count){return streakProgress(dates,count).done;}
async function check(e,topics,withProgress=false,today=day(now())){const t=target(e.url);if(e.rule==='visit')return visits.some(x=>x.key===stamp(e));if(e.rule==='like'){const r=await api({method:'post.getVotesByPosts',post_id:t.post,fields:'post_id,user_id,value'});const rows=Array.isArray(r)?r:[];const row=rows.find(x=>String(x.post_id)===t.post);if(!row)return false;if(!Array.isArray(row.votes))throw Error('\u0421\u043f\u0438\u0441\u043e\u043a \u0433\u043e\u043b\u043e\u0441\u043e\u0432 \u043d\u0435\u0434\u043e\u0441\u0442\u0443\u043f\u0435\u043d');return row.votes.some(v=>String(v.user_id)===uid()&&Number(v.value)===1);}if(!topics.has(t.topic))topics.set(t.topic,topicPosts(t.topic));const posts=await topics.get(t.topic);if(e.rule==='participation'){
  let count=0,hasToday=false;
  for(const post of posts){
    if(author(post)!==uid())continue;
    const date=postDay(post);
    if(!date||date<e.dateFrom||date>e.dateTo)continue;
    count++;
    if(date===today)hasToday=true;
  }
  const progress={done:count>=e.participationCount,count,hasToday};
  return withProgress?progress:progress.done;
}if(e.rule==='streak'){
  const progress=streakProgress(posts.filter(p=>author(p)===uid()).map(postDay).filter(d=>d>=e.streakFrom&&d<=today),e.streakDays,today);
  return withProgress?progress:progress.done;
}return posts.some(p=>{if(author(p)!==uid())return false;const d=postDay(p);return e.rule==='period'?!!d&&d>=e.dateFrom&&d<=e.dateTo:e.rule!=='today'||d===today;});}
const cacheKey=()=>'ak-events-check-v1:'+uid();
function cachedChecks(){
  try{
    const record=JSON.parse(W.localStorage.getItem(cacheKey())||'null');
    return record?.day===day(now())&&record.states&&typeof record.states==='object'?record.states:{};
  }catch(_){return {};}
}
function rememberCheck(e,state){
  try{
    const saved=cachedChecks();
    saved[stamp(e)]={done:state.done,hasToday:state.hasToday,count:state.count,day:state.day,version:state.version};
    W.localStorage.setItem(cacheKey(),JSON.stringify({day:state.day,states:saved}));
  }catch(_){}
}
function finishBackgroundCheck(){
  const frame=document.createElement('iframe');
  frame.hidden=true;
  frame.setAttribute('sandbox','');
  frame.setAttribute('title','\u0424\u043e\u043d\u043e\u0432\u0430\u044f \u043f\u0440\u043e\u0432\u0435\u0440\u043a\u0430 \u0438\u0432\u0435\u043d\u0442\u043e\u0432');
  const timer=setTimeout(()=>frame.remove(),15000);
  frame.addEventListener('load',()=>{clearTimeout(timer);frame.remove();},{once:true});
  frame.src='/';
  document.body.appendChild(frame);
}
let refreshing=false,lastRefresh=0;
async function refresh(manual=false){
  if(refreshing||checking)return;
  refreshing=true;
  try{
    if(manual||!shared||Date.now()-lastRefresh>=300000){
      await config(true);visits=await loadVisits();lastRefresh=Date.now();
    }
    const ok=await checkAll(manual);
    renderSide();
    if(manual&&ok)finishBackgroundCheck();
  }catch(error){
    if(side)side.innerHTML='<p>\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u043e\u0431\u043d\u043e\u0432\u0438\u0442\u044c \u0438\u0432\u0435\u043d\u0442\u044b: '+esc(error.message)+'</p><button data-ake-check>\u041f\u043e\u0432\u0442\u043e\u0440\u0438\u0442\u044c \u043f\u0440\u043e\u0432\u0435\u0440\u043a\u0443</button>';
  }finally{refreshing=false;}
}
let checking=false;
async function checkAll(manual=false){
  if(checking||!uid()||!shared)return true;
  checking=true;
  const topics=new Map(),cached=cachedChecks();
  let ok=true;
  const events=shared.events.filter(e=>visible(e)&&!completed(e)&&!dismissed(e));
  try{
    for(const e of events){
      const today=day(now());
      const key=stamp(e),current=states[e.id],saved=cached[key];
      if(current?.done&&current.version===key&&(e.rule!=='today'||current.day===today))continue;
      if(saved?.day===today&&(saved.done||saved.hasToday)){
        const seen={...saved};
        states[e.id]=seen;
        if(seen.done&&!completed(e)){
          try{await remember(e);}catch(error){ok=false;states[e.id].error=error.message;}
        }
        continue;
      }
      states[e.id]={...current,checking:true};renderSide();
      try{
        const result=await check(e,topics,true,today);
        const progress=typeof result==='object'?result:{done:result};
        const state={...progress,day:today,version:key};
        states[e.id]=state;
        rememberCheck(e,state);
        if(progress.done&&(e.rule!=='today'||today===day(now())))await remember(e);
      }catch(error){
        ok=false;
        states[e.id]={...states[e.id],checking:false,error:error.message};
      }
      renderSide();
    }
    return ok;
  }finally{checking=false;renderSide();}
}
const css=`#ak-events-side{position:fixed;left:10px;top:135px;max-height:calc(100vh - 180px);height:auto;width:260px;z-index:9800;overflow:auto;padding:16px;border:1px solid var(--color-sub-border,#a68b89);border-radius:12px;background:var(--color-forum,#f5f1f1);color:var(--color-txt1,#302a30);font:14px/1.55 var(--font-g,Arial),sans-serif;box-sizing:border-box;box-shadow:0 8px 30px #0003}#ak-events-side[hidden],#ak-events-toggle[hidden]{display:none!important}#ak-events-toggle{position:fixed;top:85px;left:10px;z-index:9801;padding:10px 15px;border-radius:8px;border:1px solid var(--color-sub-border,#a68b89);background:var(--color-forum,#f5f1f1);color:var(--color-link,#913939);font:14px var(--font-g,Arial);cursor:pointer}#ak-events-toggle .ake-counter{position:absolute;top:-9px;right:-9px;display:flex;align-items:center;justify-content:center;min-width:23px;height:23px;padding:0 6px;border:2px solid var(--color-forum,#f5f1f1);border-radius:999px;background:#d72f3f;color:#fff;font:700 12px/1 Arial,sans-serif;box-shadow:0 2px 6px #0003;pointer-events:none}#ak-events-side .ake-item{position:relative;padding:14px 27px 14px 0;border-bottom:1px solid var(--color-sub-border,#a68b89)}#ak-events-side button.ake-dismiss{position:absolute;right:0;top:9px;width:26px;height:26px;min-height:0;padding:0;border:0;background:transparent;color:var(--color-link,#913939);font:24px/1 Arial;cursor:pointer}#ak-events-side a{color:var(--color-link,#913939);font-weight:bold;text-decoration:none;overflow-wrap:anywhere}#ak-events-side p{font:inherit;color:inherit;margin:6px 0}#ak-events-side small{font-size:11px}#ak-events-side button{padding:8px;border:1px solid var(--color-sub-border,#a68b89);background:transparent;color:inherit;border-radius:6px;cursor:pointer}#ak-events-side .ake-done{opacity:.65}#ak-events-side details{padding:0;border:0}#ak-events-side summary{cursor:pointer}[data-ak-events-admin] .ake-card{padding:14px;border:1px solid var(--soft,#ccc);border-radius:8px;margin-bottom:10px}[data-ak-events-admin] .ake-checks{display:flex;flex-wrap:wrap;gap:12px}[data-ak-events-admin] .ake-checks label{display:inline-flex;gap:5px;align-items:center}.akcm [hidden]{display:none!important}@media(max-width:1099px){#ak-events-side,#ak-events-toggle{display:none!important}}`;
function pendingEvent(e){if(!visible(e))return false;if(completed(e)||dismissed(e))return false;const s=states[e.id]||{};
  if(s.version!==stamp(e))return true;
  if((e.rule==='streak'||e.rule==='participation')&&s.hasToday&&s.day===day(now()))return false;
  return !(s.done&&(e.rule!=='today'||s.day===day(now())));}
function renderSide(){if(!side)return;updateVisibility();const events=(shared?.events||[]).filter(pendingEvent);side.innerHTML='<strong>\u0418\u0432\u0435\u043d\u0442\u044b \u0438 \u0432\u043d\u0438\u043c\u0430\u043d\u0438\u0435</strong>'+(!uid()?'<p>\u0412\u043e\u0439\u0434\u0438\u0442\u0435 \u0432 \u043f\u0440\u043e\u0444\u0438\u043b\u044c \u0434\u043b\u044f \u043f\u0440\u043e\u0432\u0435\u0440\u043a\u0438 \u0432\u044b\u043f\u043e\u043b\u043d\u0435\u043d\u0438\u044f.</p>':'')+events.map(e=>{const s=states[e.id]||{};return `<article class="ake-item">${uid()?`<button type="button" class="ake-dismiss" data-ake-dismiss="${esc(e.id)}" aria-label="\u0421\u043a\u0440\u044b\u0442\u044c \u0438\u0432\u0435\u043d\u0442: ${esc(e.text)}" title="\u0411\u043e\u043b\u044c\u0448\u0435 \u043d\u0435 \u043f\u043e\u043a\u0430\u0437\u044b\u0432\u0430\u0442\u044c">\u00d7</button>`:''}<small>${e.kind==='attention'?'\u0422\u0440\u0435\u0431\u0443\u0435\u0442 \u0432\u043d\u0438\u043c\u0430\u043d\u0438\u044f':'\u0418\u0432\u0435\u043d\u0442'}</small><p><a href="${esc(e.url)}" data-ake-open="${esc(e.id)}" target="_blank" rel="noopener">${esc(e.text)}</a></p>${e.reward?'<p>\u041d\u0430\u0433\u0440\u0430\u0434\u0430: '+esc(e.reward)+'</p>':''}${e.rule==='streak'&&s.version===stamp(e)&&Number.isInteger(s.count)?'<p>\u0414\u043d\u0435\u0439 \u043f\u043e\u0434\u0440\u044f\u0434: '+s.count+' / '+e.streakDays+'</p>':''}${e.rule==='participation'&&s.version===stamp(e)&&Number.isInteger(s.count)?'<p>\u0423\u0447\u0430\u0441\u0442\u0438\u0439: '+s.count+' / '+e.participationCount+'</p>':''}${s.checking?'<p role="status">\u041f\u0440\u043e\u0432\u0435\u0440\u044f\u0435\u043c\u2026</p>':s.error?'<p role="status">\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u043f\u0440\u043e\u0432\u0435\u0440\u0438\u0442\u044c \u0432\u044b\u043f\u043e\u043b\u043d\u0435\u043d\u0438\u0435.</p>':''}</article>`;}).join('')+(events.length?'<p><button data-ake-check '+(checking?'disabled':'')+'>\u041f\u0440\u043e\u0432\u0435\u0440\u0438\u0442\u044c \u0432\u044b\u043f\u043e\u043b\u043d\u0435\u043d\u0438\u0435</button></p>':'');}
function mountAdmin(root){if(root.dataset.akeMounted)return;root.dataset.akeMounted='1';if(!admin()){root.textContent='\u0423\u043f\u0440\u0430\u0432\u043b\u0435\u043d\u0438\u0435 \u0438\u0432\u0435\u043d\u0442\u0430\u043c\u0438 \u0434\u043e\u0441\u0442\u0443\u043f\u043d\u043e \u0430\u0434\u043c\u0438\u043d\u0438\u0441\u0442\u0440\u0430\u0442\u043e\u0440\u0430\u043c.';return;}let version=0,events=[],editing=null,busy=false;let groups=CFG.eventGroups||[{id:1,name:'\u0410\u0434\u043c\u0438\u043d\u0438\u0441\u0442\u0440\u0430\u0442\u043e\u0440\u044b'},{id:2,name:'\u041c\u043e\u0434\u0435\u0440\u0430\u0442\u043e\u0440\u044b'},{id:3,name:'\u0413\u043e\u0441\u0442\u0438'},{id:4,name:'\u0413\u0440\u0443\u043f\u043f\u0430 #4'}];root.innerHTML='<h3>\u0418\u0432\u0435\u043d\u0442\u044b \u0438 \u0432\u043d\u0438\u043c\u0430\u043d\u0438\u0435</h3><p>\u041e\u0431\u0449\u0438\u0435 \u0438\u0432\u0435\u043d\u0442\u044b \u0441\u043e\u0445\u0440\u0430\u043d\u044f\u044e\u0442\u0441\u044f \u043d\u0430 \u0444\u043e\u0440\u0443\u043c\u0435. \u041d\u0430\u0433\u0440\u0430\u0434\u044b \u0432\u044b\u0434\u0430\u0451\u0442 \u0410\u041c\u0421.</p><p data-ake-admin-status role="status">\u0417\u0430\u0433\u0440\u0443\u0437\u043a\u0430\u2026</p><div data-ake-list></div><button type="button" data-ake-new>\u0414\u043e\u0431\u0430\u0432\u0438\u0442\u044c \u0438\u0432\u0435\u043d\u0442</button><div data-ake-form></div>';const status=(s)=>root.querySelector('[data-ake-admin-status]').textContent=s;
function list(){root.querySelector('[data-ake-list]').innerHTML=events.map(e=>`<div class="ake-card"><strong>${esc(e.text)}</strong><p>${esc(ruleLabel(e))} \u00b7 ${e.enabled?'\u0412\u043a\u043b\u044e\u0447\u0451\u043d':'\u0421\u043a\u0440\u044b\u0442'}</p><button type="button" data-ake-edit="${esc(e.id)}">\u0420\u0435\u0434\u0430\u043a\u0442\u0438\u0440\u043e\u0432\u0430\u0442\u044c</button> <button type="button" data-ake-disable="${esc(e.id)}">${e.enabled?'\u0421\u043a\u0440\u044b\u0442\u044c':'\u0412\u043a\u043b\u044e\u0447\u0438\u0442\u044c'}</button> <button type="button" data-ake-delete="${esc(e.id)}">\u0423\u0434\u0430\u043b\u0438\u0442\u044c</button></div>`).join('');}
function form(e={}){editing=e.id||null;root.querySelector('[data-ake-form]').innerHTML=`<section><h3>${editing?'\u0420\u0435\u0434\u0430\u043a\u0442\u0438\u0440\u043e\u0432\u0430\u043d\u0438\u0435':'\u041d\u043e\u0432\u044b\u0439 \u0438\u0432\u0435\u043d\u0442'}</h3><label>\u0422\u0438\u043f<select data-ake-field="kind"><option value="event">\u0418\u0432\u0435\u043d\u0442</option><option value="attention">\u0422\u0440\u0435\u0431\u0443\u0435\u0442 \u0432\u043d\u0438\u043c\u0430\u043d\u0438\u044f</option></select></label><label>\u0421\u0441\u044b\u043b\u043a\u0430<input data-ake-field="url" value="${esc(e.url||'')}"></label><label>\u0422\u0435\u043a\u0441\u0442<input data-ake-field="text" value="${esc(e.text||'')}"></label><label>\u041d\u0430\u0433\u0440\u0430\u0434\u0430<input data-ake-field="reward" value="${esc(e.reward||'')}"></label><label>\u041f\u0440\u0430\u0432\u0438\u043b\u0430<textarea data-ake-field="rules">${esc(e.rules||'')}</textarea></label><label>\u041f\u0440\u043e\u0432\u0435\u0440\u043a\u0430<select data-ake-field="rule">${Object.entries(RULES).map(([v,t])=>`<option value="${v}">${t}</option>`).join('')}</select></label><div data-ake-period><label>\u0414\u0430\u0442\u0430 \u043d\u0430\u0447\u0430\u043b\u0430<input type="date" data-ake-field="dateFrom" value="${esc(e.dateFrom||'')}"></label><label>\u0414\u0430\u0442\u0430 \u043e\u043a\u043e\u043d\u0447\u0430\u043d\u0438\u044f (\u0432\u043a\u043b\u044e\u0447\u0438\u0442\u0435\u043b\u044c\u043d\u043e)<input type="date" data-ake-field="dateTo" value="${esc(e.dateTo||'')}"></label><p>\u041e\u0431\u0435 \u0434\u0430\u0442\u044b \u0432\u043a\u043b\u044e\u0447\u0430\u044e\u0442\u0441\u044f, \u043f\u043e \u0432\u0440\u0435\u043c\u0435\u043d\u0438 \u0444\u043e\u0440\u0443\u043c\u0430.</p><label data-ake-participation>\u0422\u0440\u0435\u0431\u0443\u0435\u043c\u043e\u0435 \u043a\u043e\u043b\u0438\u0447\u0435\u0441\u0442\u0432\u043e \u0443\u0447\u0430\u0441\u0442\u0438\u0439<input type="number" min="1" step="1" data-ake-field="participationCount" value="${esc(e.participationCount||1)}"></label></div><div data-ake-streak><label>\u0414\u043d\u0435\u0439 \u043f\u043e\u0434\u0440\u044f\u0434<input type="number" min="1" max="365" step="1" data-ake-field="streakDays" value="${esc(e.streakDays||7)}"></label><label>\u041d\u0430\u0447\u0430\u043b\u043e \u0443\u0447\u0451\u0442\u0430<input type="date" data-ake-field="streakFrom" value="${esc(e.streakFrom||day(now()))}"></label></div><p>\u0413\u0440\u0443\u043f\u043f\u044b \u0432\u0438\u0434\u0438\u043c\u043e\u0441\u0442\u0438 (\u043e\u0431\u044f\u0437\u0430\u0442\u0435\u043b\u044c\u043d\u043e \u0432\u044b\u0431\u0435\u0440\u0438\u0442\u0435; \u0431\u0435\u0437 \u0432\u044b\u0431\u043e\u0440\u0430 \u0438\u0432\u0435\u043d\u0442 \u0441\u043a\u0440\u044b\u0442):</p><div class="ake-checks">${groups.map(g=>`<label><input type="checkbox" data-ake-group value="${g.id}" ${(e.groups||[]).includes(Number(g.id))?'checked':''}>${esc(g.name)} (#${g.id})</label>`).join('')}</div><label>\u0414\u0440\u0443\u0433\u0438\u0435 ID \u0433\u0440\u0443\u043f\u043f \u0447\u0435\u0440\u0435\u0437 \u0437\u0430\u043f\u044f\u0442\u0443\u044e<input data-ake-field="extraGroups" value="${esc((e.groups||[]).filter(id=>!groups.some(g=>Number(g.id)===id)).join(','))}"></label><label><input type="checkbox" data-ake-field="enabled" ${e.enabled!==false?'checked':''}>\u041f\u043e\u043a\u0430\u0437\u044b\u0432\u0430\u0442\u044c \u043d\u0430 \u043f\u0430\u043d\u0435\u043b\u0438</label><div class="akcm-toolbar"><button type="button" data-ake-save>\u0421\u043e\u0445\u0440\u0430\u043d\u0438\u0442\u044c \u0438\u0432\u0435\u043d\u0442</button><button type="button" data-ake-cancel>\u041e\u0442\u043c\u0435\u043d\u0430</button></div></section>`;root.querySelector('[data-ake-field="rule"]').value=e.rule||'post';root.querySelector('[data-ake-field="kind"]').value=e.kind||'event';togglePeriod();}
function togglePeriod(){const streak=root.querySelector('[data-ake-streak]');if(streak)streak.hidden=root.querySelector('[data-ake-field="rule"]').value!=='streak';const box=root.querySelector('[data-ake-period]');const rule=root.querySelector('[data-ake-field="rule"]').value;if(box)box.hidden=!periodRule(rule);const count=root.querySelector('[data-ake-participation]');if(count)count.hidden=rule!=='participation';}root.addEventListener('change',ev=>{if(ev.target.matches('[data-ake-field="rule"]'))togglePeriod();});
async function persist(next){status('\u0421\u043e\u0445\u0440\u0430\u043d\u0435\u043d\u0438\u0435\u2026');const d=await save(next,version);version=d.revision;events=d.events;list();status('\u0421\u043e\u0445\u0440\u0430\u043d\u0435\u043d\u043e. \u041f\u0430\u043d\u0435\u043b\u044c \u043e\u0431\u043d\u043e\u0432\u043b\u0435\u043d\u0430.');}
root.addEventListener('click',async ev=>{const b=ev.target.closest('button');if(!b||busy)return;try{if(b.hasAttribute('data-ake-new')){form();return;}if(b.dataset.akeEdit){form(events.find(e=>e.id===b.dataset.akeEdit));return;}if(b.hasAttribute('data-ake-cancel')){root.querySelector('[data-ake-form]').innerHTML='';return;}if(b.dataset.akeDelete){if(!events.some(e=>e.id===b.dataset.akeDelete)||!confirm('\u0423\u0434\u0430\u043b\u0438\u0442\u044c \u0438\u0432\u0435\u043d\u0442 \u0431\u0435\u0437 \u0432\u043e\u0437\u043c\u043e\u0436\u043d\u043e\u0441\u0442\u0438 \u0432\u043e\u0441\u0441\u0442\u0430\u043d\u043e\u0432\u043b\u0435\u043d\u0438\u044f?'))return;busy=true;await persist(events.filter(e=>e.id!==b.dataset.akeDelete));if(editing===b.dataset.akeDelete){editing=null;root.querySelector('[data-ake-form]').innerHTML='';}return;}busy=true;if(b.dataset.akeDisable){await persist(events.map(e=>e.id===b.dataset.akeDisable?{...e,enabled:!e.enabled}:e));}if(b.hasAttribute('data-ake-save')){const v=k=>root.querySelector('[data-ake-field="'+k+'"]').value,old=events.find(e=>e.id===editing),extra=v('extraGroups').split(/[\s,;]+/).filter(Boolean);if(extra.some(x=>!/^\d+$/.test(x)))throw Error('ID \u0433\u0440\u0443\u043f\u043f \u0434\u043e\u043b\u0436\u043d\u044b \u0431\u044b\u0442\u044c \u0447\u0438\u0441\u043b\u0430\u043c\u0438');const item=validate({id:editing||crypto.randomUUID(),version:(old?.version||0)+1,kind:v('kind'),url:target(v('url')).href,text:v('text').trim(),reward:v('reward').trim(),rules:v('rules').trim(),rule:v('rule'),streakDays:v('rule')==='streak'?Number(v('streakDays')):null,streakFrom:v('rule')==='streak'?v('streakFrom'):'',participationCount:v('rule')==='participation'?Number(v('participationCount')):null,dateFrom:periodRule(v('rule'))?v('dateFrom'):'',dateTo:periodRule(v('rule'))?v('dateTo'):'',enabled:root.querySelector('[data-ake-field="enabled"]').checked,groups:[...new Set([...root.querySelectorAll('[data-ake-group]:checked')].map(x=>Number(x.value)).concat(extra.map(Number)))]});await persist(editing?events.map(e=>e.id===editing?item:e):events.concat(item));root.querySelector('[data-ake-form]').innerHTML='';}}catch(error){status(error.message);}finally{busy=false;}});
config().then(d=>{version=d.revision;events=d.events;list();status('\u0418\u0432\u0435\u043d\u0442\u043e\u0432: '+events.length);}).catch(e=>status(e.message));
if(!CFG.eventGroups)html('/userlist.php').then(doc=>{const found=[...doc.querySelectorAll('select[name=show_group] option,select[name=group] option')].filter(o=>/^\d+$/.test(o.value)&&Number(o.value)>0).map(o=>({id:Number(o.value),name:o.textContent.trim()}));if(found.length)groups=found;}).catch(()=>{});}
async function boot(){if(document.getElementById('ak-events-style'))return;const st=document.createElement('style');st.id='ak-events-style';st.textContent=css;document.head.appendChild(st);side=document.createElement('aside');side.id='ak-events-side';side.setAttribute('aria-label','\u0418\u0432\u0435\u043d\u0442\u044b \u0438 \u0432\u043d\u0438\u043c\u0430\u043d\u0438\u0435');const toggle=document.createElement('button');toggle.id='ak-events-toggle';toggle.type='button';let pinned=false,hovered=false,closeTimer;
function visibility(){const count=(shared?.events||[]).filter(pendingEvent).length;const available=count>0&&innerWidth>=1100;toggle.hidden=!available;side.hidden=!available||hidden;document.body.classList.remove('ake-open');const caption=hidden?'\u0418\u0432\u0435\u043d\u0442\u044b':'\u0421\u043a\u0440\u044b\u0442\u044c \u0438\u0432\u0435\u043d\u0442\u044b';if(!toggle.querySelector('.ake-counter'))toggle.innerHTML='<span class="ake-caption"></span><span class="ake-counter" aria-hidden="true"></span>';const label=toggle.querySelector('.ake-caption'),badge=toggle.querySelector('.ake-counter');if(label.textContent!==caption)label.textContent=caption;if(badge.textContent!==String(count))badge.textContent=String(count);toggle.setAttribute('aria-label',caption+'. \u041d\u0435\u0432\u044b\u043f\u043e\u043b\u043d\u0435\u043d\u043d\u044b\u0445 \u0438\u0432\u0435\u043d\u0442\u043e\u0432: '+count);toggle.setAttribute('aria-expanded',String(available&&!hidden));}
updateVisibility=visibility;
function openHover(){const wasHidden=hidden;clearTimeout(closeTimer);hovered=true;hidden=false;visibility();if(wasHidden&&shared&&!checking&&uid())checkAll();}
function closeHover(){hovered=false;clearTimeout(closeTimer);closeTimer=setTimeout(()=>{if(!pinned&&!hovered&&!side.contains(document.activeElement)&&document.activeElement!==toggle){hidden=true;visibility();}},220);}
toggle.addEventListener('mouseenter',openHover);side.addEventListener('mouseenter',openHover);toggle.addEventListener('mouseleave',closeHover);side.addEventListener('mouseleave',closeHover);toggle.addEventListener('focus',openHover);side.addEventListener('focusin',openHover);toggle.addEventListener('blur',closeHover);side.addEventListener('focusout',closeHover);
toggle.onclick=()=>{pinned=!pinned;hidden=!pinned;visibility();};document.body.append(side,toggle);visibility();window.addEventListener('resize',visibility);side.addEventListener('click',e=>{const close=e.target.closest('[data-ake-dismiss]');if(close){const event=shared?.events.find(x=>x.id===close.dataset.akeDismiss);if(event){close.disabled=true;dismiss(event).catch(error=>{states[event.id]={error:error.message};renderSide();});}return;}if(e.target.closest('[data-ake-check]'))void refresh(true);const a=e.target.closest('[data-ake-open]');if(a){const event=shared?.events.find(x=>x.id===a.dataset.akeOpen);if(event?.rule==='visit')visit(event).catch(err=>{states[event.id]={error:err.message};renderSide();});}});
function scan(){document.querySelectorAll('[data-ak-events-admin]').forEach(mountAdmin);}scan();new MutationObserver(scan).observe(document.body,{childList:true,subtree:true});try{await config();visits=await loadVisits();lastRefresh=Date.now();renderSide();for(const e of shared.events.filter(visible)){if(e.rule==='visit'&&!dismissed(e)&&target(e.url).href===location.href)await visit(e);}if(innerWidth>=1100)await checkAll();}catch(e){side.innerHTML='<p>\u0418\u0432\u0435\u043d\u0442\u044b \u0432\u0440\u0435\u043c\u0435\u043d\u043d\u043e \u043d\u0435\u0434\u043e\u0441\u0442\u0443\u043f\u043d\u044b: '+esc(e.message)+'</p>';}
let visibleDay=day(now()),rolloverTimer;
function scheduleRollover(){
  clearTimeout(rolloverTimer);
  const current=now(),date=day(current);
  let low=current,high=current+26*3600000;
  while(high-low>250){
    const mid=Math.floor((low+high)/2);
    if(day(mid)===date)low=mid;
    else high=mid;
  }
  rolloverTimer=setTimeout(refreshVisible,Math.max(1,high-current));
}
function refreshVisible(){
  const today=day(now());
  if(today!==visibleDay){visibleDay=today;renderSide();}
  scheduleRollover();
  if(!document.hidden&&innerWidth>=1100)void refresh();
}
scheduleRollover();
document.addEventListener('visibilitychange',refreshVisible);
window.addEventListener('focus',refreshVisible);
setInterval(refreshVisible,Math.max(30000,Number(CFG.eventsCheckInterval)||120000));}
const core={target,validate,validDate,consecutiveDays,streakProgress,day,author,postDay,visible,completed,dismissed,check,config,save};if(typeof module!=='undefined'&&module.exports){if(!module.exports.boot)module.exports=core;return;}W.AkatsukiEvents=core;if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})(typeof window==='undefined'?globalThis:window);

/* Monthly post statistics for the character manager. */
(function(W){'use strict';if(W.AkatsukiPostCount)return;
const APP=16777215,KEY='akPostCount1',INDEX_KEY='akPostCountIndex2',SECTIONS=[141,137,138,136],TZ=(W.AKATSUKI_CHARACTER_MANAGER||{}).forumTimeZone||'Europe/Moscow';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let now=Number(W.RequestTime)*1000||Date.now();
function day(t){const p=new Intl.DateTimeFormat('en-CA',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(t));return ['year','month','day'].map(k=>p.find(x=>x.type===k).value).join('-');}
function months(t){const d=day(t),y=+d.slice(0,4),m=+d.slice(5,7);return [d.slice(0,7),new Date(Date.UTC(y,m-2,1)).toISOString().slice(0,7)];}
function week(d){const t=new Date(d+'T12:00:00Z');t.setUTCDate(t.getUTCDate()-(t.getUTCDay()+6)%7);return t.toISOString().slice(0,10);}
async function request(url,opts={}){const c=new AbortController(),timer=setTimeout(()=>c.abort(),25000);try{const r=await fetch(url,{credentials:'same-origin',cache:'no-store',...opts,signal:c.signal});if(!r.ok)throw Error('HTTP '+r.status);const dt=Date.parse(r.headers.get('date'));if(Number.isFinite(dt))now=dt;return r;}finally{clearTimeout(timer);}}
async function store(params){const r=await request('/api.php',{method:'POST',body:new URLSearchParams({format:'json',charset:'utf-8',app_id:APP,...params})}),d=await r.json();if(d.error){if(params.method==='storage.get'&&String(d.error.code)==='404')return null;throw Error('\u041e\u0448\u0438\u0431\u043a\u0430 \u0441\u043e\u0445\u0440\u0430\u043d\u0435\u043d\u0438\u044f API: '+(d.error.message||d.error.code));}if(!d.response)throw Error('\u041d\u0435\u0438\u0437\u0432\u0435\u0441\u0442\u043d\u044b\u0439 \u043e\u0442\u0432\u0435\u0442 API');return d.response;}
async function html(url){const r=await request(url),cs=/charset\s*=\s*["']?([^;\s"']+)/i.exec(r.headers.get('content-type')||'');return new DOMParser().parseFromString(new TextDecoder(cs?.[1]||document.characterSet||'windows-1251').decode(await r.arrayBuffer()),'text/html');}
async function pages(kind,id,onDoc){const queue=[1],seen=new Set();while(queue.length){const n=queue.shift();if(seen.has(n))continue;seen.add(n);if(seen.size>500)throw Error('\u0411\u043e\u043b\u044c\u0448\u0435 500 \u0441\u0442\u0440\u0430\u043d\u0438\u0446: \u0440\u0430\u0441\u0447\u0451\u0442 \u043e\u0441\u0442\u0430\u043d\u043e\u0432\u043b\u0435\u043d \u0431\u0435\u0437 \u0441\u043e\u0445\u0440\u0430\u043d\u0435\u043d\u0438\u044f');const doc=await html('/'+kind+'.php?id='+id+'&p='+n);await onDoc(doc,n);for(const a of doc.querySelectorAll('.pagelink a[href],.pagination a[href]')){const u=new URL(a.getAttribute('href'),location.origin),p=+(u.searchParams.get('p')||1);if(u.origin===location.origin&&u.pathname==='/'+kind+'.php'&&u.searchParams.get('id')===String(id)&&Number.isInteger(p)&&p>0&&!seen.has(p)&&!queue.includes(p))queue.push(p);}}}
function textLength(content){const c=content.cloneNode(true);c.querySelectorAll('script,style,.signature,.post-sig').forEach(e=>e.remove());c.querySelectorAll('br').forEach(e=>e.replaceWith(' '));c.querySelectorAll('p,div,li,tr,blockquote').forEach(e=>e.append(' '));return Array.from(c.textContent.replace(/\s+/g,' ').trim()).length;}
function postInfo(p,measure=true){const a=p.querySelector('.pa-author a[href*="profile.php"],.post-author a[href*="profile.php"]'),u=a?new URL(a.getAttribute('href'),location.origin):null,id=p.dataset.userId||u?.searchParams.get('id'),content=p.querySelector('.post-content');if(!id||!/^\d+$/.test(id)||!content)throw Error('\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u043e\u043f\u0440\u0435\u0434\u0435\u043b\u0438\u0442\u044c \u0430\u0432\u0442\u043e\u0440\u0430 \u0438\u043b\u0438 \u0442\u0435\u043a\u0441\u0442 \u043f\u043e\u0441\u0442\u0430 '+p.id);const stamp=Number(p.dataset.posted||p.querySelector('[data-posted]')?.getAttribute('data-posted'));let date,at=0;if(stamp>0){at=stamp*1000;date=day(at);}else{const time=p.querySelector('time[datetime]')?.getAttribute('datetime');if(time&&Number.isFinite(Date.parse(time))){at=Date.parse(time);date=day(at);}else{const h=p.querySelector('h3,.posthead')?.textContent||'',iso=/\b(\d{4}-\d{2}-\d{2})\b/.exec(h),ru=/\b(\d{2})[.](\d{2})[.](\d{4})\b/.exec(h);date=iso?.[1]||(ru?ru[3]+'-'+ru[2]+'-'+ru[1]:/\u0441\u0435\u0433\u043e\u0434\u043d\u044f/i.test(h)?day(now):/\u0432\u0447\u0435\u0440\u0430/i.test(h)?day(now-86400000):'');}}if(!date)throw Error('\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u043e\u043f\u0440\u0435\u0434\u0435\u043b\u0438\u0442\u044c \u0434\u0430\u0442\u0443 \u043f\u043e\u0441\u0442\u0430 '+p.id);return {id,name:a?.textContent.trim()||'\u041f\u0440\u043e\u0444\u0438\u043b\u044c '+id,date,at,length:measure?textLength(content):0};}
const names=new Map();
async function resolveNames(result,all=false){let cursor=0;await Promise.all(Array.from({length:3},async()=>{while(cursor<result.rows.length){const row=result.rows[cursor++];if(!all&&row.name&&!/^\u041f\u0440\u043e\u0444\u0438\u043b\u044c \d+$/.test(row.name))continue;try{let name=names.get(row.id);if(!name){const doc=await html('/profile.php?id='+encodeURIComponent(row.id));name=doc.querySelector('#profile-name strong')?.textContent.trim();if(!name)throw Error('\u0418\u043c\u044f \u043d\u0435 \u043d\u0430\u0439\u0434\u0435\u043d\u043e');names.set(row.id,name);}row.name=name;}catch(e){/* Keep the name from the post when the profile is unavailable. */}}}));return result;}
function aggregate(posts,periods){const users=new Map();for(const p of posts){if(p.length<500||(periods&&!periods.includes(p.date.slice(0,7))))continue;let u=users.get(p.id);if(!u){u={id:p.id,name:p.name,months:{}};users.set(p.id,u);}const month=p.date.slice(0,7),v=u.months[month]||(u.months[month]={total:0,weeks:{}});v.total++;const w=week(p.date);v.weeks[w]=(v.weeks[w]||0)+1;}return [...users.values()].sort((a,b)=>Object.values(b.months).reduce((s,v)=>s+v.total,0)-Object.values(a.months).reduce((s,v)=>s+v.total,0)||a.name.localeCompare(b.name,'ru'));}
async function calculate(input,progress=()=>{},allTime=false,targetPeriods=null){const cutoff=now;const allowed=new Set();for(const id of SECTIONS){progress('\u0427\u0438\u0442\u0430\u0435\u043c \u0440\u0430\u0437\u0434\u0435\u043b '+id+'\u2026');await pages('viewforum',id,doc=>{if(!doc.querySelector('.tcl'))throw Error('\u0420\u0430\u0437\u0434\u0435\u043b '+id+' \u043d\u0435\u0434\u043e\u0441\u0442\u0443\u043f\u0435\u043d. \u041f\u0440\u0435\u0434\u044b\u0434\u0443\u0449\u0438\u0439 \u0438\u0442\u043e\u0433 \u0441\u043e\u0445\u0440\u0430\u043d\u0451\u043d');for(const a of doc.querySelectorAll('.tcl a[href]')){if(a.closest('.imoved,.moved,.is-moved'))continue;const u=new URL(a.getAttribute('href'),location.origin),tid=u.searchParams.get('id');if(u.origin===location.origin&&u.pathname==='/viewtopic.php'&&/^\d+$/.test(tid||''))allowed.add(tid);}});}
const tokens=input.trim()?input.trim().split(/[\s,;]+/):[],ids=[...new Set(tokens)];if(ids.some(id=>!/^\d+$/.test(id)))throw Error('\u0412\u0432\u0435\u0434\u0438\u0442\u0435 \u0442\u043e\u043b\u044c\u043a\u043e ID \u0442\u0435\u043c \u0447\u0435\u0440\u0435\u0437 \u043f\u0440\u043e\u0431\u0435\u043b \u0438\u043b\u0438 \u0437\u0430\u043f\u044f\u0442\u0443\u044e');if(ids.some(id=>!allowed.has(id)))throw Error('\u0422\u0435\u043c\u044b \u043d\u0435 \u043d\u0430\u0439\u0434\u0435\u043d\u044b \u0432 \u0432\u044b\u0431\u0440\u0430\u043d\u043d\u044b\u0445 \u0440\u0430\u0437\u0434\u0435\u043b\u0430\u0445: '+ids.filter(id=>!allowed.has(id)).join(', '));const topics=ids.length?ids:[...allowed],periods=targetPeriods||months(now),all=[],encountered=new Set();let excludedFirst=0,short=0;for(let i=0;i<topics.length;i++){progress('\u0422\u0435\u043c\u0430 '+topics[i]+' \u00b7 '+(i+1)+' \u0438\u0437 '+topics.length);const found=new Map();let first;await pages('viewtopic',topics[i],(doc,page)=>{const posts=[...doc.querySelectorAll('.post[id^="p"]')].filter(p=>/^p\d+$/.test(p.id));if(!posts.length)throw Error('\u0422\u0435\u043c\u0430 '+topics[i]+' \u043d\u0435\u0434\u043e\u0441\u0442\u0443\u043f\u043d\u0430');if(page===1)first=posts[0].id;for(const p of posts)if(!found.has(p.id))found.set(p.id,p);});if(!first)throw Error('\u041d\u0435 \u043d\u0430\u0439\u0434\u0435\u043d \u043f\u0435\u0440\u0432\u044b\u0439 \u043f\u043e\u0441\u0442 \u0442\u0435\u043c\u044b '+topics[i]);excludedFirst++;for(const p of found.values()){if(p.id===first)continue;const info=postInfo(p,false);if(info.at>=cutoff)continue;if(info.date<=day(now))encountered.add(info.date.slice(0,7));if((!allTime&&!periods.includes(info.date.slice(0,7)))||info.date>day(now))continue;info.length=textLength(p.querySelector('.post-content'));if(info.length<500){short++;continue;}if(!info.at&&info.date===day(cutoff))throw Error('\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u043e\u043f\u0440\u0435\u0434\u0435\u043b\u0438\u0442\u044c \u0442\u043e\u0447\u043d\u043e\u0435 \u0432\u0440\u0435\u043c\u044f \u0441\u043e\u043e\u0431\u0449\u0435\u043d\u0438\u044f '+p.id);all.push(info);}}
return resolveNames({v:1,calculatedAt:new Date(now).toISOString(),snapshotCutoff:new Date(cutoff).toISOString(),timeZone:TZ,mode:allTime?'all':'monthly',periods:allTime?monthRange([...encountered].sort()[0]||months(now)[0],months(now)[0]):periods,topics,sections:SECTIONS,excludedFirst,short,rows:allTime?aggregate(all,null).map(u=>({...u,total:Object.values(u.months).reduce((n,v)=>n+v.total,0)})):aggregate(all,periods)},true);}
function monthRange(first,last){const result=[];for(let value=first;value<=last;){result.push(value);if(result.length>1200)throw Error('\u0421\u043b\u0438\u0448\u043a\u043e\u043c \u0431\u043e\u043b\u044c\u0448\u043e\u0439 \u0434\u0438\u0430\u043f\u0430\u0437\u043e\u043d \u043c\u0435\u0441\u044f\u0446\u0435\u0432');const [y,m]=value.split('-').map(Number);value=new Date(Date.UTC(y,m,1)).toISOString().slice(0,7);}return result;}
function selection(value){const parts=String(value||'').trim().split(/[\s,;]+/).filter(Boolean);if(parts.some(id=>!/^\d+$/.test(id)||!Number.isSafeInteger(Number(id))||Number(id)<=0))throw Error('\u0412\u0432\u0435\u0434\u0438\u0442\u0435 \u0442\u043e\u043b\u044c\u043a\u043e ID \u0442\u0435\u043c \u0447\u0435\u0440\u0435\u0437 \u043f\u0440\u043e\u0431\u0435\u043b \u0438\u043b\u0438 \u0437\u0430\u043f\u044f\u0442\u0443\u044e');return [...new Set(parts.map(id=>String(Number(id))))].sort((a,b)=>Number(a)-Number(b)).join(' ');}
function scopeKey(value){let hash=2166136261;for(const c of SECTIONS.join(',')+'|'+TZ+'|500|'+value)hash=Math.imul(hash^c.charCodeAt(0),16777619);return (hash>>>0).toString(16);}
function validMonth(value){return /^\d{4}-(0[1-9]|1[0-2])$/.test(value);}
function validateIndex(data){if(!data)return {v:2,selection:'',scopes:{}};if(data.v!==2||!data.scopes||typeof data.scopes!=='object'||Array.isArray(data.scopes))throw Error('\u041d\u0435\u0438\u0437\u0432\u0435\u0441\u0442\u043d\u044b\u0439 \u0444\u043e\u0440\u043c\u0430\u0442 \u0430\u0440\u0445\u0438\u0432\u0430 \u043c\u0435\u0441\u044f\u0446\u0435\u0432');return data;}
async function stored(key){const response=await store({method:'storage.get',key}),raw=response?.storage?.data?.[key];return raw?JSON.parse(raw):null;}
function validateMonth(data,month,chosen){
 if(!data||data.v!==2||data.month!==month||data.selection!==chosen||data.timeZone!==TZ||JSON.stringify(data.sections)!==JSON.stringify(SECTIONS)||!Array.isArray(data.rows)||!Array.isArray(data.topics))throw Error('\u041d\u0435\u0432\u0435\u0440\u043d\u043e\u0435 \u0441\u043e\u0445\u0440\u0430\u043d\u0435\u043d\u0438\u0435 \u043c\u0435\u0441\u044f\u0446\u0430 '+month);
 const ids=new Set();for(const row of data.rows){if(!/^[1-9]\d*$/.test(row.id)||ids.has(row.id)||typeof row.name!=='string'||!Number.isSafeInteger(row.total)||row.total<0||!row.weeks||typeof row.weeks!=='object')throw Error('\u041d\u0435\u0432\u0435\u0440\u043d\u044b\u0435 \u0434\u0430\u043d\u043d\u044b\u0435 \u043f\u0440\u043e\u0444\u0438\u043b\u044f \u0432 \u043c\u0435\u0441\u044f\u0446\u0435 '+month);ids.add(row.id);let total=0;for(const [key,value]of Object.entries(row.weeks)){if(!/^\d{4}-\d{2}-\d{2}$/.test(key)||!Number.isSafeInteger(value)||value<0)throw Error('\u041d\u0435\u0432\u0435\u0440\u043d\u0430\u044f \u043d\u0435\u0434\u0435\u043b\u044f \u043c\u0435\u0441\u044f\u0446\u0430 '+month);total+=value;}if(total!==row.total)throw Error('\u041d\u0435 \u0441\u043e\u0432\u043f\u0430\u043b \u043d\u0435\u0434\u0435\u043b\u044c\u043d\u044b\u0439 \u0438\u0442\u043e\u0433 \u043c\u0435\u0441\u044f\u0446\u0430 '+month);}
 return data;
}
function monthRecord(result,month,chosen){return validateMonth({v:2,month,selection:chosen,timeZone:TZ,sections:SECTIONS,topics:result.topics,calculatedAt:result.calculatedAt,snapshotCutoff:result.snapshotCutoff,rows:result.rows.filter(row=>row.months?.[month]).map(row=>({id:String(row.id),name:row.name,total:row.months[month].total,weeks:row.months[month].weeks}))},month,chosen);}
async function loadArchive(chosen,index=null){
 index=validateIndex(index||await stored(INDEX_KEY));const entry=index.scopes[scopeKey(chosen)];if(entry&&entry.selection!==chosen)throw Error('\u041a\u043e\u043d\u0444\u043b\u0438\u043a\u0442 \u0432\u044b\u0431\u043e\u0440\u0430 \u0442\u0435\u043c \u0432 \u0430\u0440\u0445\u0438\u0432\u0435');
 const saved=new Map(),refs=Object.entries(entry?.months||{});let cursor=0;await Promise.all(Array.from({length:Math.min(3,refs.length)},async()=>{while(cursor<refs.length){const [month,ref]=refs[cursor++];if(!validMonth(month)||!ref?.key)throw Error('\u041d\u0435\u0432\u0435\u0440\u043d\u044b\u0439 \u0443\u043a\u0430\u0437\u0430\u0442\u0435\u043b\u044c \u043c\u0435\u0441\u044f\u0446\u0430');const data=validateMonth(await stored(ref.key),month,chosen);saved.set(month,{...data,savedAt:ref.savedAt});}}));
 // The former monthly result is already a server save. Preserve it without rescanning.
 const legacy=await stored(KEY);if(legacy?.v===1&&Array.isArray(legacy.rows)&&Array.isArray(legacy.periods)&&selection(legacy.selection)===chosen&&legacy.timeZone===TZ){for(const month of legacy.periods){if(validMonth(month)&&!saved.has(month))saved.set(month,{...monthRecord(legacy,month,chosen),savedAt:legacy.calculatedAt,legacy:true});}}
 return {index,saved};
}
async function saveMonths(chosen,records,{replace=false}={}){
 if(Number(W.GroupID)!==1||!W.ForumAPITicket)throw Error('\u0421\u043e\u0445\u0440\u0430\u043d\u0435\u043d\u0438\u0435 \u0434\u043e\u0441\u0442\u0443\u043f\u043d\u043e \u0430\u0434\u043c\u0438\u043d\u0438\u0441\u0442\u0440\u0430\u0442\u043e\u0440\u0443');
 const key=scopeKey(chosen),pending=[];const before=validateIndex(await stored(INDEX_KEY)),existing=before.scopes[key];if(existing&&existing.selection!==chosen)throw Error('\u041a\u043e\u043d\u0444\u043b\u0438\u043a\u0442 \u0432\u044b\u0431\u043e\u0440\u0430 \u0442\u0435\u043c \u0432 \u0430\u0440\u0445\u0438\u0432\u0435');
 for(const record of records){validateMonth(record,record.month,chosen);if(!replace&&existing?.months?.[record.month])continue;
   const payload=JSON.stringify({v:2,month:record.month,selection:record.selection,timeZone:record.timeZone,sections:record.sections,topics:record.topics,calculatedAt:record.calculatedAt,snapshotCutoff:record.snapshotCutoff,rows:record.rows});if(new TextEncoder().encode(payload).length>60000)throw Error('\u041c\u0435\u0441\u044f\u0446 '+record.month+' \u0441\u043b\u0438\u0448\u043a\u043e\u043c \u0431\u043e\u043b\u044c\u0448\u043e\u0439 \u0434\u043b\u044f \u0445\u0440\u0430\u043d\u0438\u043b\u0438\u0449\u0430');
   // Forum storage silently truncates keys to 24 characters. Keep the entire random suffix.
   let dataKey;do{dataKey='pc2'+key+W.crypto.randomUUID().replace(/-/g,'').slice(0,13);}while(await stored(dataKey));
   await store({method:'storage.set',key:dataKey,value:payload,token:W.ForumAPITicket});
   if(JSON.stringify(await stored(dataKey))!==payload)throw Error('\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u043f\u043e\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u044c \u0437\u0430\u043f\u0438\u0441\u044c \u043c\u0435\u0441\u044f\u0446\u0430 '+record.month);
   pending.push({month:record.month,key:dataKey,savedAt:new Date(now).toISOString()});
 }
 if(!pending.length)return loadArchive(chosen);
 // Immutable month payloads become visible together when the index is committed.
 // Failure before this point leaves all previous saved results intact.
 const latest=validateIndex(await stored(INDEX_KEY)),prior=latest.scopes[key];if(prior&&prior.selection!==chosen)throw Error('\u041a\u043e\u043d\u0444\u043b\u0438\u043a\u0442 \u0432\u044b\u0431\u043e\u0440\u0430 \u0442\u0435\u043c \u0432 \u0430\u0440\u0445\u0438\u0432\u0435');
 const next=JSON.parse(JSON.stringify(latest)),entry=next.scopes[key]||(next.scopes[key]={selection:chosen,months:{}});next.selection=chosen;
 for(const ref of pending){if(!replace&&entry.months[ref.month])continue;entry.months[ref.month]={key:ref.key,savedAt:ref.savedAt};}
 delete entry.coverage;
 const value=JSON.stringify(next);if(new TextEncoder().encode(value).length>60000)throw Error('\u0418\u043d\u0434\u0435\u043a\u0441 \u043c\u0435\u0441\u044f\u0446\u0435\u0432 \u0441\u043b\u0438\u0448\u043a\u043e\u043c \u0431\u043e\u043b\u044c\u0448\u043e\u0439');
 let writeError;try{await store({method:'storage.set',key:INDEX_KEY,value,token:W.ForumAPITicket});}catch(error){writeError=error;}
 const confirmed=validateIndex(await stored(INDEX_KEY));
 for(const [month,ref]of Object.entries(entry.months))if(confirmed.scopes[key]?.months?.[month]?.key!==ref.key)throw writeError||Error('\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u043f\u043e\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u044c \u0441\u043e\u0445\u0440\u0430\u043d\u0435\u043d\u0438\u0435 \u0430\u0440\u0445\u0438\u0432\u0430. \u0417\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u0435 \u0434\u0430\u043d\u043d\u044b\u0435 \u043f\u043e\u0432\u0442\u043e\u0440\u043d\u043e.');
 return loadArchive(chosen,confirmed);
}
// v86-v90 wrote long keys: the API kept only their first 24 characters.
// Recover complete, validated payloads only when no published month exists.
async function recoverTruncatedMonths(chosen,archive){
 if(Number(W.GroupID)!==1||!W.ForumAPITicket)return archive;
 const response=await store({method:'storage.keys'}),prefix='akPCM2_'+scopeKey(chosen)+'_',records=new Map();
 for(const key of response?.storage?.keys||[]){
   if(key.length!==24||!key.startsWith(prefix))continue;
   const month=key.slice(prefix.length,prefix.length+6).replace(/^(\d{4})(\d{2})$/,'$1-$2');
   if(!validMonth(month)||archive.saved.has(month))continue;
   let record;try{record=validateMonth(await stored(key),month,chosen);}catch(_){continue;}
   if(!records.has(month)||record.calculatedAt>records.get(month).calculatedAt)records.set(month,record);
 }
 return records.size?saveMonths(chosen,[...records.values()]):archive;
}
function savedTotals(saved){const users=new Map();for(const data of [...saved.values()].sort((a,b)=>String(a.savedAt).localeCompare(String(b.savedAt))))for(const row of data.rows){let user=users.get(row.id);if(!user){user={id:row.id,name:row.name,total:0};users.set(row.id,user);}user.name=row.name;user.total+=row.total;}return [...users.values()].sort((a,b)=>b.total-a.total||a.name.localeCompare(b.name,'ru'));}
function renderTotal(saved){const rows=savedTotals(saved);return '<details class="akpc-period"><summary>\u0412\u0441\u0435\u0433\u043e \u043f\u043e\u0441\u0442\u043e\u0432 \u00b7 '+rows.reduce((sum,row)=>sum+row.total,0)+'</summary><p>\u0421\u043e\u0445\u0440\u0430\u043d\u0451\u043d\u043d\u044b\u0445 \u043c\u0435\u0441\u044f\u0446\u0435\u0432: '+saved.size+'.</p>'+renderRows(rows,false)+'</details>';}
function renderRows(rows,weekly=true,month=''){if(!rows.length)return '<p>\u041f\u043e\u0434\u0445\u043e\u0434\u044f\u0449\u0438\u0445 \u043f\u043e\u0441\u0442\u043e\u0432 \u043d\u0435\u0442.</p>';return '<div class="akpc-scroll"><table><thead><tr><th>\u041f\u0440\u043e\u0444\u0438\u043b\u044c</th><th>\u041f\u043e\u0441\u0442\u043e\u0432</th>'+(weekly?'<th>\u041f\u043e \u043d\u0435\u0434\u0435\u043b\u044f\u043c (\u043f\u043d\u2013\u0432\u0441)</th>':'')+'</tr></thead><tbody>'+rows.map(row=>'<tr><td><a href="/profile.php?id='+esc(row.id)+'">'+esc(row.name)+'</a></td><td>'+row.total+'</td>'+(weekly?'<td>'+Object.entries(row.weeks).sort().map(([date,count])=>{const end=new Date(date+'T12:00:00Z');end.setUTCDate(end.getUTCDate()+6);const last=month?new Date(Date.UTC(+month.slice(0,4),+month.slice(5,7),0)).toISOString().slice(0,10):'';return esc(month&&date<month+'-01'?month+'-01':date)+' \u2014 '+esc(last&&end.toISOString().slice(0,10)>last?last:end.toISOString().slice(0,10))+': <b>'+count+'</b>';}).join('<br>')+'</td>':'')+'</tr>').join('')+'</tbody></table></div>';}
async function mount(root,{getArchiveKey}={}){
 if(root.dataset.ready)return;root.dataset.ready='true';
 root.innerHTML='<style>.akcm .akpc-scroll{overflow-x:auto}.akcm .akpc-scroll table{width:100%;border-collapse:collapse}.akcm .akpc-scroll th,.akcm .akpc-scroll td{padding:10px;text-align:left;border-bottom:1px solid var(--color-link,#913939)}.akcm .akpc-period{margin:14px 0;padding:14px;border:1px solid var(--soft,#ddd);border-radius:10px}.akcm .akpc-period summary{cursor:pointer;font-weight:600}.akcm .akpc-controls{display:flex;flex-wrap:wrap;align-items:end;gap:12px}.akcm .akpc-controls[hidden]{display:none}</style><h3>\u041f\u043e\u0434\u0441\u0447\u0451\u0442 \u043f\u043e\u0441\u0442\u043e\u0432</h3><p>\u041f\u0435\u0440\u0432\u044b\u0439 \u043f\u043e\u0441\u0442 \u0442\u0435\u043c\u044b \u0438 \u0441\u043e\u043e\u0431\u0449\u0435\u043d\u0438\u044f \u043a\u043e\u0440\u043e\u0447\u0435 500 \u0441\u0438\u043c\u0432\u043e\u043b\u043e\u0432 \u043d\u0435 \u0443\u0447\u0438\u0442\u044b\u0432\u0430\u044e\u0442\u0441\u044f.</p><label>\u0420\u0430\u0437\u0434\u0435\u043b<select id="akpc-mode"><option value="saved">\u0421\u043e\u0445\u0440\u0430\u043d\u0451\u043d\u043d\u044b\u0435 \u043c\u0435\u0441\u044f\u0446\u044b</option><option value="calculate">\u0420\u0430\u0441\u0447\u0451\u0442 \u043c\u0435\u0441\u044f\u0446\u0435\u0432</option></select></label><section id="akpc-saved-view"><label>\u041f\u043e\u043a\u0430\u0437\u0430\u0442\u044c<select id="akpc-saved-month"><option value="">\u0412\u0441\u0435 \u043c\u0435\u0441\u044f\u0446\u044b</option></select></label><div id="akpc-result"></div></section><section id="akpc-calculate-view" hidden><label>\u041f\u0435\u0440\u0438\u043e\u0434<select id="akpc-period"><option value="month">\u041c\u0435\u0441\u044f\u0446</option><option value="year">\u0412\u0435\u0441\u044c \u043f\u0435\u0440\u0438\u043e\u0434 \u0437\u0430 \u0433\u043e\u0434</option></select></label><div id="akpc-month-controls" class="akpc-controls"><label>\u041c\u0435\u0441\u044f\u0446<input type="month" id="akpc-month"></label><button type="button" id="akpc-calculate-month">\u0420\u0430\u0441\u0441\u0447\u0438\u0442\u0430\u0442\u044c \u043c\u0435\u0441\u044f\u0446</button></div><div id="akpc-year-controls" class="akpc-controls" hidden><label>\u0413\u043e\u0434<input type="number" id="akpc-year" min="1970" step="1"></label><button type="button" id="akpc-calculate-year">\u0420\u0430\u0441\u0441\u0447\u0438\u0442\u0430\u0442\u044c \u0438 \u0441\u043e\u0445\u0440\u0430\u043d\u0438\u0442\u044c \u0433\u043e\u0434</button></div><p>\u0420\u0430\u0441\u0447\u0451\u0442 \u0441\u0440\u0430\u0437\u0443 \u0441\u043e\u0445\u0440\u0430\u043d\u044f\u0435\u0442\u0441\u044f \u043d\u0430 \u0441\u0435\u0440\u0432\u0435\u0440\u0435. \u0417\u0430 \u0442\u0435\u043a\u0443\u0449\u0438\u0439 \u0433\u043e\u0434 \u2014 \u0441 \u044f\u043d\u0432\u0430\u0440\u044f \u043f\u043e \u0442\u0435\u043a\u0443\u0449\u0438\u0439 \u043c\u0435\u0441\u044f\u0446; \u0437\u0430 \u043f\u0440\u043e\u0448\u0435\u0434\u0448\u0438\u0439 \u2014 \u0432\u0441\u0435 12 \u043c\u0435\u0441\u044f\u0446\u0435\u0432.</p></section><button type="button" id="akpc-total">\u0412\u0441\u0435\u0433\u043e \u043f\u043e\u0441\u0442\u043e\u0432</button><p role="status" id="akpc-status"></p><div id="akpc-total-result"></div>';
 const q=selector=>root.querySelector(selector),status=q('#akpc-status');let busy=false,chosen='',saved=new Map();
 if(getArchiveKey&&Number(W.GroupID)===1){
   q('#akpc-saved-view').insertAdjacentHTML('beforeend','<div class="akpc-controls"><label>\u041f\u0435\u0440\u0438\u043e\u0434 \u0434\u043b\u044f \u043f\u0440\u043e\u0444\u0438\u043b\u0435\u0439<select id="akpc-profile-month"><option value="">\u0412\u0435\u0441\u044c \u0441\u043e\u0445\u0440\u0430\u043d\u0451\u043d\u043d\u044b\u0439 \u043f\u0435\u0440\u0438\u043e\u0434</option></select></label><button type="button" id="akpc-update-profiles">\u041e\u0431\u043d\u043e\u0432\u0438\u0442\u044c \u043f\u043e\u043b\u044c\u0437\u043e\u0432\u0430\u0442\u0435\u043b\u0435\u0439</button></div>');
   q('#akpc-update-profiles').onclick=()=>action(async()=>{
     admin();
     const period=q('#akpc-profile-month').value;
     await reload();
     if(chosen)throw Error('\u0414\u043b\u044f \u043f\u0440\u043e\u0444\u0438\u043b\u0435\u0439 \u043d\u0443\u0436\u0435\u043d \u0430\u0440\u0445\u0438\u0432 \u043f\u043e \u0432\u0441\u0435\u043c \u0438\u0433\u0440\u043e\u0432\u044b\u043c \u0442\u0435\u043c\u0430\u043c.');
     const records=period?[saved.get(period)]:[...saved.values()];
     if(!records.length||records.some(record=>!record))throw Error('\u0421\u043d\u0430\u0447\u0430\u043b\u0430 \u0441\u043e\u0445\u0440\u0430\u043d\u0438\u0442\u0435 \u043c\u0435\u0441\u044f\u0446 \u0432 \u0430\u0440\u0445\u0438\u0432\u0435.');
     if(records.some(record=>record.month===months(now)[0]&&!record.snapshotCutoff))throw Error('\u0421\u043d\u0430\u0447\u0430\u043b\u0430 \u043f\u0435\u0440\u0435\u0441\u0447\u0438\u0442\u0430\u0439\u0442\u0435 \u0442\u0435\u043a\u0443\u0449\u0438\u0439 \u043c\u0435\u0441\u044f\u0446, \u0447\u0442\u043e\u0431\u044b \u0441\u043e\u0433\u043b\u0430\u0441\u043e\u0432\u0430\u0442\u044c \u0435\u0433\u043e \u0441\u043e \u0441\u0432\u0435\u0436\u0438\u043c\u0438 \u043f\u043e\u0441\u0442\u0430\u043c\u0438.');
     const token=await getArchiveKey();
     if(!token)throw Error('\u0412\u0432\u0435\u0434\u0438\u0442\u0435 \u043a\u043b\u044e\u0447 \u0432 \u0431\u043b\u043e\u043a\u0435 \u00ab\u0414\u043e\u0441\u0442\u0443\u043f \u043a \u0430\u0440\u0445\u0438\u0432\u0443 \u0448\u0438\u043d\u043e\u0431\u0438\u00bb.');
     const api='https://akatski-forum-app.vercel.app/api/v1/post-stats';
     async function update(body){
       const response=await fetch(api,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(31000)});
       const result=await response.json();
       if(!response.ok)throw Error(result.error||'HTTP '+response.status);
       return result;
     }
     const {users}=await update({action:'members'});
     const profiles=new Map(users.map(id=>[String(id),'\u041f\u0440\u043e\u0444\u0438\u043b\u044c '+id]));
     for(const record of records)for(const row of record.rows)profiles.set(String(row.id),row.name);
     const rowsByMonth=new Map(records.map(record=>[record.month,new Map(record.rows.map(row=>[String(row.id),row]))]));
     let completed=0,pendingProfiles=0;
     const failed=[];
     for(const [id,name] of profiles){
       if(Number(id)<2)continue;
       status.textContent='\u041e\u0431\u043d\u043e\u0432\u043b\u044f\u0435\u043c \u043f\u0440\u043e\u0444\u0438\u043b\u0438 \u00b7 '+(completed+failed.length+1)+' \u0438\u0437 '+profiles.size+'\u2026';
       const months=Object.fromEntries(records.map(record=>[record.month,{
         at:Date.parse(record.snapshotCutoff||record.calculatedAt||record.savedAt),
         row:rowsByMonth.get(record.month).get(id)||null,
       }]));
       try{
         const result=await update({action:'archive',user:id,months});
         completed++;
         if(result.profilePending)pendingProfiles++;
       }catch(error){failed.push(name+' ('+error.message+')');}
     }
     status.textContent='\u041e\u0431\u043d\u043e\u0432\u043b\u0435\u043d\u043e \u043f\u0440\u043e\u0444\u0438\u043b\u0435\u0439: '+completed+'.'+(pendingProfiles?' \u0417\u0430\u043f\u0438\u0441\u044c \u0438\u0437 \u0441\u043e\u0431\u0441\u0442\u0432\u0435\u043d\u043d\u043e\u0439 \u0441\u0435\u0441\u0441\u0438\u0438 \u0430\u0434\u043c\u0438\u043d\u0438\u0441\u0442\u0440\u0430\u0442\u043e\u0440\u0430: '+pendingProfiles+'.':'')+(failed.length?' \u041e\u0448\u0438\u0431\u043a\u0438: '+failed.join(', ')+'.':'');
   });
 }
 q('#akpc-month').value=months(now)[0];q('#akpc-year').value=day(now).slice(0,4);q('#akpc-year').max=day(now).slice(0,4);
 function lock(value){busy=value;root.querySelectorAll('button,input,select').forEach(node=>node.disabled=value);}
 function draw(){
   const selected=q('#akpc-saved-month').value;
   q('#akpc-saved-month').innerHTML='<option value="">\u0412\u0441\u0435 \u043c\u0435\u0441\u044f\u0446\u044b</option>'+[...saved.keys()].sort().reverse().map(month=>'<option value="'+month+'">'+month+'</option>').join('');
   if(saved.has(selected))q('#akpc-saved-month').value=selected;
   const profilePeriod=q('#akpc-profile-month');
   if(profilePeriod){
     const previous=profilePeriod.value;
     profilePeriod.replaceChildren(new Option('\u0412\u0435\u0441\u044c \u0441\u043e\u0445\u0440\u0430\u043d\u0451\u043d\u043d\u044b\u0439 \u043f\u0435\u0440\u0438\u043e\u0434',''),...[...saved.keys()].sort().reverse().map(month=>new Option(month,month)));
     if(saved.has(previous))profilePeriod.value=previous;
   }
   const filter=q('#akpc-saved-month').value;
   q('#akpc-result').innerHTML=[...saved.keys()].sort().reverse().filter(month=>!filter||filter===month).map(month=>{const data=saved.get(month);return '<details class="akpc-period"'+(filter?' open':'')+'><summary>'+month+' \u00b7 \u041f\u043e\u0441\u0442\u043e\u0432: '+data.rows.reduce((sum,row)=>sum+row.total,0)+'</summary><p>\u0421\u043e\u0445\u0440\u0430\u043d\u0435\u043d\u043e: '+esc(new Date(data.savedAt).toLocaleString('ru-RU',{timeZone:TZ}))+'</p><button type="button" data-recount-month="'+month+'">\u041f\u0435\u0440\u0435\u0441\u0447\u0438\u0442\u0430\u0442\u044c</button>'+renderRows(data.rows,true,month)+'</details>';}).join('')||'<p>\u0421\u043e\u0445\u0440\u0430\u043d\u0451\u043d\u043d\u044b\u0445 \u043c\u0435\u0441\u044f\u0446\u0435\u0432 \u043f\u043e\u043a\u0430 \u043d\u0435\u0442.</p>';
   q('#akpc-total-result').innerHTML=renderTotal(saved);
 }
 async function reload(){const archive=await loadArchive(chosen);saved=archive.saved;draw();}
 async function action(work){if(busy)return;lock(true);try{await work();}catch(error){status.textContent='\u041e\u0448\u0438\u0431\u043a\u0430: '+error.message;}finally{lock(false);}}
 function admin(){if(Number(W.GroupID)!==1||!W.ForumAPITicket)throw Error('\u0420\u0430\u0441\u0447\u0451\u0442 \u0438 \u0441\u043e\u0445\u0440\u0430\u043d\u0435\u043d\u0438\u0435 \u0434\u043e\u0441\u0442\u0443\u043f\u043d\u044b \u0430\u0434\u043c\u0438\u043d\u0438\u0441\u0442\u0440\u0430\u0442\u043e\u0440\u0443.');}
 function checkMonth(month){if(!validMonth(month)||month>months(now)[0])throw Error('\u0412\u044b\u0431\u0435\u0440\u0438\u0442\u0435 \u0442\u0435\u043a\u0443\u0449\u0438\u0439 \u0438\u043b\u0438 \u043f\u0440\u043e\u0448\u0435\u0434\u0448\u0438\u0439 \u043c\u0435\u0441\u044f\u0446.');}
 async function persist(record,replace=false){const archive=await saveMonths(chosen,[record],{replace});saved=archive.saved;if(!saved.has(record.month))throw Error('\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u043f\u043e\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u044c \u0441\u043e\u0445\u0440\u0430\u043d\u0435\u043d\u0438\u0435 \u043c\u0435\u0441\u044f\u0446\u0430 '+record.month);draw();}
 async function runMonth(month,recount=false){
   checkMonth(month);await reload();
   if(saved.has(month)&&!recount){status.textContent='\u041c\u0435\u0441\u044f\u0446 '+month+' \u0443\u0436\u0435 \u0435\u0441\u0442\u044c \u0432 \u0441\u043e\u0445\u0440\u0430\u043d\u0451\u043d\u043d\u044b\u0445. \u041d\u0438\u0447\u0435\u0433\u043e \u043d\u0435 \u043f\u0435\u0440\u0435\u0441\u0447\u0438\u0442\u044b\u0432\u0430\u043b\u043e\u0441\u044c.';return;}
   if(recount&&!saved.has(month))throw Error('\u041c\u0435\u0441\u044f\u0446 \u043d\u0435 \u043d\u0430\u0439\u0434\u0435\u043d \u0432 \u0441\u043e\u0445\u0440\u0430\u043d\u0451\u043d\u043d\u044b\u0445.');
   admin();const result=await calculate(chosen,text=>status.textContent=text,false,[month]);
   status.textContent='\u0421\u043e\u0445\u0440\u0430\u043d\u044f\u0435\u043c \u043c\u0435\u0441\u044f\u0446 '+month+'\u2026';await persist(monthRecord(result,month,chosen),recount);
   status.textContent='\u041c\u0435\u0441\u044f\u0446 '+month+' \u0440\u0430\u0441\u0441\u0447\u0438\u0442\u0430\u043d \u0438 \u0441\u043e\u0445\u0440\u0430\u043d\u0451\u043d \u043d\u0430 \u0441\u0435\u0440\u0432\u0435\u0440\u0435.';
 }
 q('#akpc-mode').addEventListener('change',()=>{const show=q('#akpc-mode').value==='saved';q('#akpc-saved-view').hidden=!show;q('#akpc-calculate-view').hidden=show;});
 q('#akpc-period').addEventListener('change',()=>{const year=q('#akpc-period').value==='year';q('#akpc-month-controls').hidden=year;q('#akpc-year-controls').hidden=!year;});
 q('#akpc-saved-month').addEventListener('change',draw);
 q('#akpc-calculate-month').onclick=()=>action(()=>runMonth(q('#akpc-month').value));
 q('#akpc-calculate-year').onclick=()=>action(async()=>{
   admin();await reload();const year=Number(q('#akpc-year').value),current=months(now)[0],currentYear=Number(current.slice(0,4));
   if(!Number.isInteger(year)||year<1970||year>currentYear)throw Error('\u0412\u044b\u0431\u0435\u0440\u0438\u0442\u0435 \u0442\u0435\u043a\u0443\u0449\u0438\u0439 \u0438\u043b\u0438 \u043f\u0440\u043e\u0448\u0435\u0434\u0448\u0438\u0439 \u0433\u043e\u0434.');
   const periods=monthRange(year+'-01',year===currentYear?current:year+'-12');
   const result=await calculate(chosen,text=>status.textContent=text,false,periods);let done=0;
   for(const month of periods){status.textContent='\u0421\u043e\u0445\u0440\u0430\u043d\u044f\u0435\u043c '+month+' \u00b7 '+(done+1)+' \u0438\u0437 '+periods.length+'\u2026';try{await persist(monthRecord(result,month,chosen),true);done++;}catch(error){throw Error('\u0417\u0430 '+year+' \u0441\u043e\u0445\u0440\u0430\u043d\u0435\u043d\u043e '+done+' \u0438\u0437 '+periods.length+' \u043c\u0435\u0441\u044f\u0446\u0435\u0432. '+month+': '+error.message);}}
   status.textContent='\u0413\u043e\u0434 '+year+' \u0440\u0430\u0441\u0441\u0447\u0438\u0442\u0430\u043d. \u0421\u043e\u0445\u0440\u0430\u043d\u0435\u043d\u043e \u043c\u0435\u0441\u044f\u0446\u0435\u0432: '+done+'.';
 });
 q('#akpc-total').onclick=()=>action(async()=>{await reload();q('#akpc-total-result details').open=true;status.textContent='\u0412\u0441\u0435\u0433\u043e \u043f\u043e\u0441\u0442\u043e\u0432 \u043f\u043e\u0441\u0447\u0438\u0442\u0430\u043d\u043e \u0442\u043e\u043b\u044c\u043a\u043e \u043f\u043e \u0441\u043e\u0445\u0440\u0430\u043d\u0451\u043d\u043d\u044b\u043c \u043c\u0435\u0441\u044f\u0446\u0430\u043c.';});
 root.addEventListener('click',event=>{const button=event.target.closest('[data-recount-month]');if(button)action(()=>runMonth(button.dataset.recountMonth,true));});
 lock(true);try{const rawIndex=await stored(INDEX_KEY),index=validateIndex(rawIndex),legacy=await stored(KEY);chosen=selection(rawIndex?(index.selection||''):(legacy?.selection||''));const archive=await recoverTruncatedMonths(chosen,await loadArchive(chosen,index));saved=archive.saved;draw();status.textContent='\u0421\u043e\u0445\u0440\u0430\u043d\u0451\u043d\u043d\u044b\u0435 \u043c\u0435\u0441\u044f\u0446\u044b \u0437\u0430\u0433\u0440\u0443\u0436\u0435\u043d\u044b.';}catch(error){status.textContent='\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u044c \u0441\u043e\u0445\u0440\u0430\u043d\u0451\u043d\u043d\u044b\u0435 \u043c\u0435\u0441\u044f\u0446\u044b: '+error.message;}finally{lock(false);}
}
W.AkatsukiPostCount={mount,calculate,aggregate,textLength,postInfo,week,months,monthRange,selection,scopeKey,monthRecord,loadArchive,saveMonths,savedTotals};
})(window);
