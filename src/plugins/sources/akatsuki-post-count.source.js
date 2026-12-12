/* Monthly post statistics for the character manager. */
(function(W){'use strict';if(W.AkatsukiPostCount)return;
const APP=16777215,KEY='akPostCount1',INDEX_KEY='akPostCountIndex2',SECTIONS=[141,137,138,136],TZ=(W.AKATSUKI_CHARACTER_MANAGER||{}).forumTimeZone||'Europe/Moscow';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let now=Number(W.RequestTime)*1000||Date.now();
function day(t){const p=new Intl.DateTimeFormat('en-CA',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(t));return ['year','month','day'].map(k=>p.find(x=>x.type===k).value).join('-');}
function months(t){const d=day(t),y=+d.slice(0,4),m=+d.slice(5,7);return [d.slice(0,7),new Date(Date.UTC(y,m-2,1)).toISOString().slice(0,7)];}
function week(d){const t=new Date(d+'T12:00:00Z');t.setUTCDate(t.getUTCDate()-(t.getUTCDay()+6)%7);return t.toISOString().slice(0,10);}
async function request(url,opts={}){const c=new AbortController(),timer=setTimeout(()=>c.abort(),25000);try{const r=await fetch(url,{credentials:'same-origin',cache:'no-store',...opts,signal:c.signal});if(!r.ok)throw Error('HTTP '+r.status);const dt=Date.parse(r.headers.get('date'));if(Number.isFinite(dt))now=dt;return r;}finally{clearTimeout(timer);}}
async function store(params){const r=await request('/api.php',{method:'POST',body:new URLSearchParams({format:'json',charset:'utf-8',app_id:APP,...params})}),d=await r.json();if(d.error){if(params.method==='storage.get'&&String(d.error.code)==='404')return null;throw Error('Ошибка сохранения API: '+(d.error.message||d.error.code));}if(!d.response)throw Error('Неизвестный ответ API');return d.response;}
async function html(url){const r=await request(url),cs=/charset\s*=\s*["']?([^;\s"']+)/i.exec(r.headers.get('content-type')||'');return new DOMParser().parseFromString(new TextDecoder(cs?.[1]||document.characterSet||'windows-1251').decode(await r.arrayBuffer()),'text/html');}
async function pages(kind,id,onDoc){const queue=[1],seen=new Set();while(queue.length){const n=queue.shift();if(seen.has(n))continue;seen.add(n);if(seen.size>500)throw Error('Больше 500 страниц: расчёт остановлен без сохранения');const doc=await html('/'+kind+'.php?id='+id+'&p='+n);await onDoc(doc,n);for(const a of doc.querySelectorAll('.pagelink a[href],.pagination a[href]')){const u=new URL(a.getAttribute('href'),location.origin),p=+(u.searchParams.get('p')||1);if(u.origin===location.origin&&u.pathname==='/'+kind+'.php'&&u.searchParams.get('id')===String(id)&&Number.isInteger(p)&&p>0&&!seen.has(p)&&!queue.includes(p))queue.push(p);}}}
function textLength(content){const c=content.cloneNode(true);c.querySelectorAll('script,style,.signature,.post-sig').forEach(e=>e.remove());c.querySelectorAll('br').forEach(e=>e.replaceWith(' '));c.querySelectorAll('p,div,li,tr,blockquote').forEach(e=>e.append(' '));return Array.from(c.textContent.replace(/\s+/g,' ').trim()).length;}
function postInfo(p,measure=true){const a=p.querySelector('.pa-author a[href*="profile.php"],.post-author a[href*="profile.php"]'),u=a?new URL(a.getAttribute('href'),location.origin):null,id=p.dataset.userId||u?.searchParams.get('id'),content=p.querySelector('.post-content');if(!id||!/^\d+$/.test(id)||!content)throw Error('Не удалось определить автора или текст поста '+p.id);const stamp=Number(p.dataset.posted||p.querySelector('[data-posted]')?.getAttribute('data-posted'));let date,at=0;if(stamp>0){at=stamp*1000;date=day(at);}else{const time=p.querySelector('time[datetime]')?.getAttribute('datetime');if(time&&Number.isFinite(Date.parse(time))){at=Date.parse(time);date=day(at);}else{const h=p.querySelector('h3,.posthead')?.textContent||'',iso=/\b(\d{4}-\d{2}-\d{2})\b/.exec(h),ru=/\b(\d{2})[.](\d{2})[.](\d{4})\b/.exec(h);date=iso?.[1]||(ru?ru[3]+'-'+ru[2]+'-'+ru[1]:/сегодня/i.test(h)?day(now):/вчера/i.test(h)?day(now-86400000):'');}}if(!date)throw Error('Не удалось определить дату поста '+p.id);return {id,name:a?.textContent.trim()||'Профиль '+id,date,at,length:measure?textLength(content):0};}
const names=new Map();
async function resolveNames(result,all=false){let cursor=0;await Promise.all(Array.from({length:3},async()=>{while(cursor<result.rows.length){const row=result.rows[cursor++];if(!all&&row.name&&!/^Профиль \d+$/.test(row.name))continue;try{let name=names.get(row.id);if(!name){const doc=await html('/profile.php?id='+encodeURIComponent(row.id));name=doc.querySelector('#profile-name strong')?.textContent.trim();if(!name)throw Error('Имя не найдено');names.set(row.id,name);}row.name=name;}catch(e){/* Keep the name from the post when the profile is unavailable. */}}}));return result;}
function aggregate(posts,periods){const users=new Map();for(const p of posts){if(p.length<500||(periods&&!periods.includes(p.date.slice(0,7))))continue;let u=users.get(p.id);if(!u){u={id:p.id,name:p.name,months:{}};users.set(p.id,u);}const month=p.date.slice(0,7),v=u.months[month]||(u.months[month]={total:0,weeks:{}});v.total++;const w=week(p.date);v.weeks[w]=(v.weeks[w]||0)+1;}return [...users.values()].sort((a,b)=>Object.values(b.months).reduce((s,v)=>s+v.total,0)-Object.values(a.months).reduce((s,v)=>s+v.total,0)||a.name.localeCompare(b.name,'ru'));}
async function calculate(input,progress=()=>{},allTime=false,targetPeriods=null){const cutoff=now;const allowed=new Set();for(const id of SECTIONS){progress('Читаем раздел '+id+'…');await pages('viewforum',id,doc=>{if(!doc.querySelector('.tcl'))throw Error('Раздел '+id+' недоступен. Предыдущий итог сохранён');for(const a of doc.querySelectorAll('.tcl a[href]')){if(a.closest('.imoved,.moved,.is-moved'))continue;const u=new URL(a.getAttribute('href'),location.origin),tid=u.searchParams.get('id');if(u.origin===location.origin&&u.pathname==='/viewtopic.php'&&/^\d+$/.test(tid||''))allowed.add(tid);}});}
const tokens=input.trim()?input.trim().split(/[\s,;]+/):[],ids=[...new Set(tokens)];if(ids.some(id=>!/^\d+$/.test(id)))throw Error('Введите только ID тем через пробел или запятую');if(ids.some(id=>!allowed.has(id)))throw Error('Темы не найдены в выбранных разделах: '+ids.filter(id=>!allowed.has(id)).join(', '));const topics=ids.length?ids:[...allowed],periods=targetPeriods||months(now),all=[],encountered=new Set();let excludedFirst=0,short=0;for(let i=0;i<topics.length;i++){progress('Тема '+topics[i]+' · '+(i+1)+' из '+topics.length);const found=new Map();let first;await pages('viewtopic',topics[i],(doc,page)=>{const posts=[...doc.querySelectorAll('.post[id^="p"]')].filter(p=>/^p\d+$/.test(p.id));if(!posts.length)throw Error('Тема '+topics[i]+' недоступна');if(page===1)first=posts[0].id;for(const p of posts)if(!found.has(p.id))found.set(p.id,p);});if(!first)throw Error('Не найден первый пост темы '+topics[i]);excludedFirst++;for(const p of found.values()){if(p.id===first)continue;const info=postInfo(p,false);if(info.at>=cutoff)continue;if(info.date<=day(now))encountered.add(info.date.slice(0,7));if((!allTime&&!periods.includes(info.date.slice(0,7)))||info.date>day(now))continue;info.length=textLength(p.querySelector('.post-content'));if(info.length<500){short++;continue;}if(!info.at&&info.date===day(cutoff))throw Error('Не удалось определить точное время сообщения '+p.id);all.push(info);}}
return resolveNames({v:1,calculatedAt:new Date(now).toISOString(),snapshotCutoff:new Date(cutoff).toISOString(),timeZone:TZ,mode:allTime?'all':'monthly',periods:allTime?monthRange([...encountered].sort()[0]||months(now)[0],months(now)[0]):periods,topics,sections:SECTIONS,excludedFirst,short,rows:allTime?aggregate(all,null).map(u=>({...u,total:Object.values(u.months).reduce((n,v)=>n+v.total,0)})):aggregate(all,periods)},true);}
function monthRange(first,last){const result=[];for(let value=first;value<=last;){result.push(value);if(result.length>1200)throw Error('Слишком большой диапазон месяцев');const [y,m]=value.split('-').map(Number);value=new Date(Date.UTC(y,m,1)).toISOString().slice(0,7);}return result;}
function selection(value){const parts=String(value||'').trim().split(/[\s,;]+/).filter(Boolean);if(parts.some(id=>!/^\d+$/.test(id)||!Number.isSafeInteger(Number(id))||Number(id)<=0))throw Error('Введите только ID тем через пробел или запятую');return [...new Set(parts.map(id=>String(Number(id))))].sort((a,b)=>Number(a)-Number(b)).join(' ');}
function scopeKey(value){let hash=2166136261;for(const c of SECTIONS.join(',')+'|'+TZ+'|500|'+value)hash=Math.imul(hash^c.charCodeAt(0),16777619);return (hash>>>0).toString(16);}
function validMonth(value){return /^\d{4}-(0[1-9]|1[0-2])$/.test(value);}
function validateIndex(data){if(!data)return {v:2,selection:'',scopes:{}};if(data.v!==2||!data.scopes||typeof data.scopes!=='object'||Array.isArray(data.scopes))throw Error('Неизвестный формат архива месяцев');return data;}
async function stored(key){const response=await store({method:'storage.get',key}),raw=response?.storage?.data?.[key];return raw?JSON.parse(raw):null;}
function validateMonth(data,month,chosen){
 if(!data||data.v!==2||data.month!==month||data.selection!==chosen||data.timeZone!==TZ||JSON.stringify(data.sections)!==JSON.stringify(SECTIONS)||!Array.isArray(data.rows)||!Array.isArray(data.topics))throw Error('Неверное сохранение месяца '+month);
 const ids=new Set();for(const row of data.rows){if(!/^[1-9]\d*$/.test(row.id)||ids.has(row.id)||typeof row.name!=='string'||!Number.isSafeInteger(row.total)||row.total<0||!row.weeks||typeof row.weeks!=='object')throw Error('Неверные данные профиля в месяце '+month);ids.add(row.id);let total=0;for(const [key,value]of Object.entries(row.weeks)){if(!/^\d{4}-\d{2}-\d{2}$/.test(key)||!Number.isSafeInteger(value)||value<0)throw Error('Неверная неделя месяца '+month);total+=value;}if(total!==row.total)throw Error('Не совпал недельный итог месяца '+month);}
 return data;
}
function monthRecord(result,month,chosen){return validateMonth({v:2,month,selection:chosen,timeZone:TZ,sections:SECTIONS,topics:result.topics,calculatedAt:result.calculatedAt,snapshotCutoff:result.snapshotCutoff,rows:result.rows.filter(row=>row.months?.[month]).map(row=>({id:String(row.id),name:row.name,total:row.months[month].total,weeks:row.months[month].weeks}))},month,chosen);}
async function loadArchive(chosen,index=null){
 index=validateIndex(index||await stored(INDEX_KEY));const entry=index.scopes[scopeKey(chosen)];if(entry&&entry.selection!==chosen)throw Error('Конфликт выбора тем в архиве');
 const saved=new Map(),refs=Object.entries(entry?.months||{});let cursor=0;await Promise.all(Array.from({length:Math.min(3,refs.length)},async()=>{while(cursor<refs.length){const [month,ref]=refs[cursor++];if(!validMonth(month)||!ref?.key)throw Error('Неверный указатель месяца');const data=validateMonth(await stored(ref.key),month,chosen);saved.set(month,{...data,savedAt:ref.savedAt});}}));
 // The former monthly result is already a server save. Preserve it without rescanning.
 const legacy=await stored(KEY);if(legacy?.v===1&&Array.isArray(legacy.rows)&&Array.isArray(legacy.periods)&&selection(legacy.selection)===chosen&&legacy.timeZone===TZ){for(const month of legacy.periods){if(validMonth(month)&&!saved.has(month))saved.set(month,{...monthRecord(legacy,month,chosen),savedAt:legacy.calculatedAt,legacy:true});}}
 return {index,saved};
}
async function saveMonths(chosen,records,{replace=false}={}){
 if(Number(W.GroupID)!==1||!W.ForumAPITicket)throw Error('Сохранение доступно администратору');
 const key=scopeKey(chosen),pending=[];const before=validateIndex(await stored(INDEX_KEY)),existing=before.scopes[key];if(existing&&existing.selection!==chosen)throw Error('Конфликт выбора тем в архиве');
 for(const record of records){validateMonth(record,record.month,chosen);if(!replace&&existing?.months?.[record.month])continue;
   const payload=JSON.stringify({v:2,month:record.month,selection:record.selection,timeZone:record.timeZone,sections:record.sections,topics:record.topics,calculatedAt:record.calculatedAt,snapshotCutoff:record.snapshotCutoff,rows:record.rows});if(new TextEncoder().encode(payload).length>60000)throw Error('Месяц '+record.month+' слишком большой для хранилища');
   // Forum storage silently truncates keys to 24 characters. Keep the entire random suffix.
   let dataKey;do{dataKey='pc2'+key+W.crypto.randomUUID().replace(/-/g,'').slice(0,13);}while(await stored(dataKey));
   await store({method:'storage.set',key:dataKey,value:payload,token:W.ForumAPITicket});
   if(JSON.stringify(await stored(dataKey))!==payload)throw Error('Не удалось подтвердить запись месяца '+record.month);
   pending.push({month:record.month,key:dataKey,savedAt:new Date(now).toISOString()});
 }
 if(!pending.length)return loadArchive(chosen);
 // Immutable month payloads become visible together when the index is committed.
 // Failure before this point leaves all previous saved results intact.
 const latest=validateIndex(await stored(INDEX_KEY)),prior=latest.scopes[key];if(prior&&prior.selection!==chosen)throw Error('Конфликт выбора тем в архиве');
 const next=JSON.parse(JSON.stringify(latest)),entry=next.scopes[key]||(next.scopes[key]={selection:chosen,months:{}});next.selection=chosen;
 for(const ref of pending){if(!replace&&entry.months[ref.month])continue;entry.months[ref.month]={key:ref.key,savedAt:ref.savedAt};}
 delete entry.coverage;
 const value=JSON.stringify(next);if(new TextEncoder().encode(value).length>60000)throw Error('Индекс месяцев слишком большой');
 let writeError;try{await store({method:'storage.set',key:INDEX_KEY,value,token:W.ForumAPITicket});}catch(error){writeError=error;}
 const confirmed=validateIndex(await stored(INDEX_KEY));
 for(const [month,ref]of Object.entries(entry.months))if(confirmed.scopes[key]?.months?.[month]?.key!==ref.key)throw writeError||Error('Не удалось подтвердить сохранение архива. Загрузите данные повторно.');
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
function renderTotal(saved){const rows=savedTotals(saved);return '<details class="akpc-period"><summary>Всего постов · '+rows.reduce((sum,row)=>sum+row.total,0)+'</summary><p>Сохранённых месяцев: '+saved.size+'.</p>'+renderRows(rows,false)+'</details>';}
function renderRows(rows,weekly=true,month=''){if(!rows.length)return '<p>Подходящих постов нет.</p>';return '<div class="akpc-scroll"><table><thead><tr><th>Профиль</th><th>Постов</th>'+(weekly?'<th>По неделям (пн–вс)</th>':'')+'</tr></thead><tbody>'+rows.map(row=>'<tr><td><a href="/profile.php?id='+esc(row.id)+'">'+esc(row.name)+'</a></td><td>'+row.total+'</td>'+(weekly?'<td>'+Object.entries(row.weeks).sort().map(([date,count])=>{const end=new Date(date+'T12:00:00Z');end.setUTCDate(end.getUTCDate()+6);const last=month?new Date(Date.UTC(+month.slice(0,4),+month.slice(5,7),0)).toISOString().slice(0,10):'';return esc(month&&date<month+'-01'?month+'-01':date)+' — '+esc(last&&end.toISOString().slice(0,10)>last?last:end.toISOString().slice(0,10))+': <b>'+count+'</b>';}).join('<br>')+'</td>':'')+'</tr>').join('')+'</tbody></table></div>';}
async function mount(root,{getArchiveKey}={}){
 if(root.dataset.ready)return;root.dataset.ready='true';
 root.innerHTML='<style>.akcm .akpc-scroll{overflow-x:auto}.akcm .akpc-scroll table{width:100%;border-collapse:collapse}.akcm .akpc-scroll th,.akcm .akpc-scroll td{padding:10px;text-align:left;border-bottom:1px solid var(--color-link,#913939)}.akcm .akpc-period{margin:14px 0;padding:14px;border:1px solid var(--soft,#ddd);border-radius:10px}.akcm .akpc-period summary{cursor:pointer;font-weight:600}.akcm .akpc-controls{display:flex;flex-wrap:wrap;align-items:end;gap:12px}.akcm .akpc-controls[hidden]{display:none}</style><h3>Подсчёт постов</h3><p>Первый пост темы и сообщения короче 500 символов не учитываются.</p><label>Раздел<select id="akpc-mode"><option value="saved">Сохранённые месяцы</option><option value="calculate">Расчёт месяцев</option></select></label><section id="akpc-saved-view"><label>Показать<select id="akpc-saved-month"><option value="">Все месяцы</option></select></label><div id="akpc-result"></div></section><section id="akpc-calculate-view" hidden><label>Период<select id="akpc-period"><option value="month">Месяц</option><option value="year">Весь период за год</option></select></label><div id="akpc-month-controls" class="akpc-controls"><label>Месяц<input type="month" id="akpc-month"></label><button type="button" id="akpc-calculate-month">Рассчитать месяц</button></div><div id="akpc-year-controls" class="akpc-controls" hidden><label>Год<input type="number" id="akpc-year" min="1970" step="1"></label><button type="button" id="akpc-calculate-year">Рассчитать и сохранить год</button></div><p>Расчёт сразу сохраняется на сервере. За текущий год — с января по текущий месяц; за прошедший — все 12 месяцев.</p></section><button type="button" id="akpc-total">Всего постов</button><p role="status" id="akpc-status"></p><div id="akpc-total-result"></div>';
 const q=selector=>root.querySelector(selector),status=q('#akpc-status');let busy=false,chosen='',saved=new Map();
 if(getArchiveKey&&Number(W.GroupID)===1){
   q('#akpc-saved-view').insertAdjacentHTML('beforeend','<div class="akpc-controls"><label>Период для профилей<select id="akpc-profile-month"><option value="">Весь сохранённый период</option></select></label><button type="button" id="akpc-update-profiles">Обновить пользователей</button></div>');
   q('#akpc-update-profiles').onclick=()=>action(async()=>{
     admin();
     const period=q('#akpc-profile-month').value;
     await reload();
     if(chosen)throw Error('Для профилей нужен архив по всем игровым темам.');
     const records=period?[saved.get(period)]:[...saved.values()];
     if(!records.length||records.some(record=>!record))throw Error('Сначала сохраните месяц в архиве.');
     if(records.some(record=>record.month===months(now)[0]&&!record.snapshotCutoff))throw Error('Сначала пересчитайте текущий месяц, чтобы согласовать его со свежими постами.');
     const token=await getArchiveKey();
     if(!token)throw Error('Введите ключ в блоке «Доступ к архиву шиноби».');
     const api='https://akatski-forum-app.vercel.app/api/v1/post-stats';
     async function update(body){
       const response=await fetch(api,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(31000)});
       const result=await response.json();
       if(!response.ok)throw Error(result.error||'HTTP '+response.status);
       return result;
     }
     const {users}=await update({action:'members'});
     const profiles=new Map(users.map(id=>[String(id),'Профиль '+id]));
     for(const record of records)for(const row of record.rows)profiles.set(String(row.id),row.name);
     const rowsByMonth=new Map(records.map(record=>[record.month,new Map(record.rows.map(row=>[String(row.id),row]))]));
     let completed=0,pendingProfiles=0;
     const failed=[];
     for(const [id,name] of profiles){
       if(Number(id)<2)continue;
       status.textContent='Обновляем профили · '+(completed+failed.length+1)+' из '+profiles.size+'…';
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
     status.textContent='Обновлено профилей: '+completed+'.'+(pendingProfiles?' Запись из собственной сессии администратора: '+pendingProfiles+'.':'')+(failed.length?' Ошибки: '+failed.join(', ')+'.':'');
   });
 }
 q('#akpc-month').value=months(now)[0];q('#akpc-year').value=day(now).slice(0,4);q('#akpc-year').max=day(now).slice(0,4);
 function lock(value){busy=value;root.querySelectorAll('button,input,select').forEach(node=>node.disabled=value);}
 function draw(){
   const selected=q('#akpc-saved-month').value;
   q('#akpc-saved-month').innerHTML='<option value="">Все месяцы</option>'+[...saved.keys()].sort().reverse().map(month=>'<option value="'+month+'">'+month+'</option>').join('');
   if(saved.has(selected))q('#akpc-saved-month').value=selected;
   const profilePeriod=q('#akpc-profile-month');
   if(profilePeriod){
     const previous=profilePeriod.value;
     profilePeriod.replaceChildren(new Option('Весь сохранённый период',''),...[...saved.keys()].sort().reverse().map(month=>new Option(month,month)));
     if(saved.has(previous))profilePeriod.value=previous;
   }
   const filter=q('#akpc-saved-month').value;
   q('#akpc-result').innerHTML=[...saved.keys()].sort().reverse().filter(month=>!filter||filter===month).map(month=>{const data=saved.get(month);return '<details class="akpc-period"'+(filter?' open':'')+'><summary>'+month+' · Постов: '+data.rows.reduce((sum,row)=>sum+row.total,0)+'</summary><p>Сохранено: '+esc(new Date(data.savedAt).toLocaleString('ru-RU',{timeZone:TZ}))+'</p><button type="button" data-recount-month="'+month+'">Пересчитать</button>'+renderRows(data.rows,true,month)+'</details>';}).join('')||'<p>Сохранённых месяцев пока нет.</p>';
   q('#akpc-total-result').innerHTML=renderTotal(saved);
 }
 async function reload(){const archive=await loadArchive(chosen);saved=archive.saved;draw();}
 async function action(work){if(busy)return;lock(true);try{await work();}catch(error){status.textContent='Ошибка: '+error.message;}finally{lock(false);}}
 function admin(){if(Number(W.GroupID)!==1||!W.ForumAPITicket)throw Error('Расчёт и сохранение доступны администратору.');}
 function checkMonth(month){if(!validMonth(month)||month>months(now)[0])throw Error('Выберите текущий или прошедший месяц.');}
 async function persist(record,replace=false){const archive=await saveMonths(chosen,[record],{replace});saved=archive.saved;if(!saved.has(record.month))throw Error('Не удалось подтвердить сохранение месяца '+record.month);draw();}
 async function runMonth(month,recount=false){
   checkMonth(month);await reload();
   if(saved.has(month)&&!recount){status.textContent='Месяц '+month+' уже есть в сохранённых. Ничего не пересчитывалось.';return;}
   if(recount&&!saved.has(month))throw Error('Месяц не найден в сохранённых.');
   admin();const result=await calculate(chosen,text=>status.textContent=text,false,[month]);
   status.textContent='Сохраняем месяц '+month+'…';await persist(monthRecord(result,month,chosen),recount);
   status.textContent='Месяц '+month+' рассчитан и сохранён на сервере.';
 }
 q('#akpc-mode').addEventListener('change',()=>{const show=q('#akpc-mode').value==='saved';q('#akpc-saved-view').hidden=!show;q('#akpc-calculate-view').hidden=show;});
 q('#akpc-period').addEventListener('change',()=>{const year=q('#akpc-period').value==='year';q('#akpc-month-controls').hidden=year;q('#akpc-year-controls').hidden=!year;});
 q('#akpc-saved-month').addEventListener('change',draw);
 q('#akpc-calculate-month').onclick=()=>action(()=>runMonth(q('#akpc-month').value));
 q('#akpc-calculate-year').onclick=()=>action(async()=>{
   admin();await reload();const year=Number(q('#akpc-year').value),current=months(now)[0],currentYear=Number(current.slice(0,4));
   if(!Number.isInteger(year)||year<1970||year>currentYear)throw Error('Выберите текущий или прошедший год.');
   const periods=monthRange(year+'-01',year===currentYear?current:year+'-12');
   const result=await calculate(chosen,text=>status.textContent=text,false,periods);let done=0;
   for(const month of periods){status.textContent='Сохраняем '+month+' · '+(done+1)+' из '+periods.length+'…';try{await persist(monthRecord(result,month,chosen),true);done++;}catch(error){throw Error('За '+year+' сохранено '+done+' из '+periods.length+' месяцев. '+month+': '+error.message);}}
   status.textContent='Год '+year+' рассчитан. Сохранено месяцев: '+done+'.';
 });
 q('#akpc-total').onclick=()=>action(async()=>{await reload();q('#akpc-total-result details').open=true;status.textContent='Всего постов посчитано только по сохранённым месяцам.';});
 root.addEventListener('click',event=>{const button=event.target.closest('[data-recount-month]');if(button)action(()=>runMonth(button.dataset.recountMonth,true));});
 lock(true);try{const rawIndex=await stored(INDEX_KEY),index=validateIndex(rawIndex),legacy=await stored(KEY);chosen=selection(rawIndex?(index.selection||''):(legacy?.selection||''));const archive=await recoverTruncatedMonths(chosen,await loadArchive(chosen,index));saved=archive.saved;draw();status.textContent='Сохранённые месяцы загружены.';}catch(error){status.textContent='Не удалось загрузить сохранённые месяцы: '+error.message;}finally{lock(false);}
}
W.AkatsukiPostCount={mount,calculate,aggregate,textLength,postInfo,week,months,monthRange,selection,scopeKey,monthRecord,loadArchive,saveMonths,savedTotals};
})(window);
