/* 도시를 도는 한 바퀴: 창가의 도시가 할 일을 준다(dayPlan) → 그 도시의 물건을 받는다(openGift) → 여행 일정 후보가 된다(openHave)
   → 다녀오면 도장을 찍는다(stampCity) → 도장과 남긴 말이 창가에 뜨고 다음 도시로(paintMark, nextCity).
   물건은 번호 하나로 저장한다: 0~99 풍경(daily.js), 100 + 도시 차례*5 + 갈래(0 풍경 1 먹거리 2 탈것 3 기념품 4 한마디), 900 + 차례 특별한 날(items.js).
   그래서 도시와 특별한 날은 목록의 맨 뒤에만 붙인다. 할 일 번호(q)는 0~ 일상, 200 + 갈래*10 + 몇 번째 도시, 300~ 특별한 날, 400 일정, 401 짐. */
const CITY_FROM = 100, DAY_FROM = 900;
const cityBy = id => CITIES.find(c => c.id === id);
const cityItem = (c, kind) => CITY_FROM + CITIES.indexOf(c) * 5 + kind;
const has = s => !!daily && daily.got.includes(s);
const tripCity = tr => (placeOf(tr.title || '') || {}).c || null;
const josa = (w, yes, no) => { const c = String(w).trim().slice(-1).charCodeAt(0) - 0xAC00; return c >= 0 && c < 11172 && c % 28 ? yes : no; };   // 받침이 있으면 yes
const fill = (s, v) => s.replace(/\{(\w)\}/g, (m, k) => v[k] ?? m);

function thing(s){ // 번호 → { s, name, src, city, kind, day }. 모르는 번호면 null
  if(!Number.isInteger(s) || s < 0) return null;
  if(s < CITY_FROM) return STICKERS[s] ? { s, name: STICKERS[s], src: 'sky/st/' + pad2(s) + '.webp' } : null;
  if(s >= DAY_FROM){ const day = SPECIAL_DAYS[s - DAY_FROM]; return day ? { s, day, name: day[1], src: 'sky/item/day-' + (s - DAY_FROM) + '.webp' } : null; }
  const city = CITIES[Math.floor((s - CITY_FROM) / 5)], kind = (s - CITY_FROM) % 5, it = city && CITY_ITEMS[city.id]; if(!it) return null;
  return { s, city, kind, name: kind === 4 ? Array(4).fill(it[7][0]) : it[kind ? kind * 2 - 1 : 0], src: 'sky/item/' + city.id + '-' + kind + '.webp' };
}
const thingName = s => L4((thing(s) || {}).name);
function thingTale(s){ // 한 줄 이야기
  const x = thing(s); if(!x) return '';
  if(x.day) return L4(x.day[2]);
  if(!x.city) return '';
  const it = CITY_ITEMS[x.city.id];
  if(x.kind === 0) return L4(storyBook(x.city.id).any[0]);
  if(x.kind < 4) return L4(it[x.kind * 2]);
  const [own, ko, en, ja, mean] = it[7], r = { ko, ja }[curLang] || en, m = t('mean.' + mean);
  return r === own ? m : t('mean.read', { r, m });
}
function thingVars(s){ // 문장에 끼울 말: p 도시, k 갈래, x 이름, d 그날, j 을/를
  const x = thing(s), name = L4(x.name), say = x.kind === 4 ? CITY_ITEMS[x.city.id][7][1] : name;
  return { x: name, name, p: x.city ? L4(x.city.name) : '', k: x.city ? t('kind.' + x.kind) : '', d: x.day ? L4(x.day[2]) : '', j: josa(say, '을', '를') };
}
const thingSay = (s, city, day, view) => { const x = thing(s); return x ? t(x.city ? city : x.day ? day : view, thingVars(s)) : ''; };
const giftLine = s => thingSay(s, 'loop.got', 'loop.gotDay', 'daily.got');

/* ---------- 오늘의 할 일과 받을 것 ---------- */
const specialOf = k => { const i = SPECIAL_DAYS.findIndex(x => x[0] === k.slice(5)); return i >= 0 && !has(DAY_FROM + i) ? DAY_FROM + i : null; };   // 그날 받을 것. 이미 있으면 null
const cityLeft = c => { const at = CITIES.indexOf(c); return [0, 1, 2, 3, 4].map(j => cityItem(c, (at + j) % 5)).filter(s => !has(s)); };   // 도시마다 다른 갈래부터
const cityCount = c => 5 - cityLeft(c).length;
const dayGift = k => specialOf(k) ?? nextSticker();   // 할 일 없이 채우는 날(광고)에 받을 것
const dayTurn = k => Math.max(0, dayNo(k) - dayNo(daily.start || k));
const everyTask = n => (n % 3 === 2 ? Math.floor(n / 3) : n + 40) % DAILY_TASKS.length;
// 이틀은 창가의 도시가, 하루는 일상이 할 일을 준다. 특별한 날에는 그날의 것. { q, s }
function dayPlan(k = todayLocalStr(), c = winCity){
  const e = daily.days[k]; if(e) return { q: e.q, s: e.s };
  const swap = daily.swap && daily.swap.d === k ? daily.swap.q : null, n = dayTurn(k), special = specialOf(k), left = c ? cityLeft(c) : [];
  if(special !== null) return { q: swap >= 0 && swap !== null ? swap : 300 + n % DAY_ASKS.length, s: special };
  if(left.length && (swap === null ? n % 3 !== 2 : swap < 0)){ const kind = thing(left[0]).kind; return { q: 200 + kind * 10 + (CITIES.indexOf(c) + kind) % 6, s: left[0] }; }
  return { q: swap >= 0 && swap !== null ? swap : everyTask(n), s: nextSticker() };
}
function taskText(q, s){
  const x = thing(s) || {};
  if(q === 400 || q === 401) return t(q === 400 ? 'task.plan' : 'task.pack');
  if(q >= 300 && q < 300 + DAY_ASKS.length && x.day) return fill(L4(DAY_ASKS[q - 300]), { d: L4(x.day[2]) });
  if(q >= 200 && q < 250 && x.city) return fill(L4((CITY_ASKS[Math.floor(q / 10) - 20] || [])[q % 10]), { p: L4(x.city.name) });
  return q < DAILY_TASKS.length ? L4(DAILY_TASKS[q]) : t('task.old');
}
// 다른 할 일: 도시의 할 일이면 일상으로, 일상이면 창가의 도시로. 하루 한 번
function dailySwap(){
  const today = todayLocalStr(); if(!daily || daily.days[today]) return;
  const now = dayPlan(), city = now.q < 200 && specialOf(today) === null && winCity && cityLeft(winCity).length;
  let q = city ? -1 : (now.q < 200 ? now.q + 60 : everyTask(dayTurn(today))) % DAILY_TASKS.length;
  while(q >= 0 && (DAILY_OUT.has(q) || q === now.q)) q = (q + 1) % DAILY_TASKS.length;   // 바꾼 할 일은 늘 집에서도 할 수 있는 것
  daily.swap = { d: today, q }; dailyKeep(); renderDaily();
}
function putDay(k, e){ // 한 칸을 채우고 물건을 받는다
  daily.days[k] = e; giveSticker(e.s);
  if(!daily.pend.days.includes(k)) daily.pend.days.push(k);
}
// 여행 준비도 오늘의 한 칸으로 친다. 하루 하나뿐이라 이미 채웠거나 적던 글이 있으면 그대로 둔다
function tripTreat(c, q){
  const today = todayLocalStr(); if(!daily || !c || daily.days[today] || dailyTyping() || isOff('daily')) return;
  const s = specialOf(today) ?? cityLeft(c)[0]; if(s === undefined) return;
  putDay(today, { q, s, t: '' }); daily.pend.bag.start = daily.start;
  dailyKeep(); renderSky(); dailySend();   // 일정 위의 한 줄은 여기서 그리지 않는다. 적자마자 누르던 단추가 밀려 헛누르게 된다
  showToast(t('treat.got', { g: giftLine(s) }));
}

/* ---------- 받은 것 보여 주기 ---------- */
const fiveRow = c => `<span class="five" aria-hidden="true">${[0, 1, 2, 3, 4].map(k => { const s = cityItem(c, k); return has(s) ? `<i class="on">${stickerImg(s, '', '')}</i>` : '<i></i>'; }).join('')}</span>`;
const nWord = n => curLang === 'ko' ? ['', '한', '두', '세', '네', '다섯'][n] : n;
const countLine = c => t('loop.count', { p: L4(c.name), n: nWord(cityCount(c)) });
function nextCity(c){ // 다 모았을 때 권하는 세 도시: 떠날 여행, 모으던 곳, 지금 창가에 어울리는 곳 차례
  const now = new Date(), near = tripsByNear(orderedTrips()).filter(x => x.w.state !== 'after').map(x => tripCity(x.tr)), wide = cityWide(now), at = CITIES.indexOf(c);
  const rank = x => near.includes(x) ? 0 : cityCount(x) ? 1 : wide.includes(x) ? 2 : 3, far = x => (CITIES.indexOf(x) - at + CITIES.length) % CITIES.length;
  const three = CITIES.filter(x => x !== c && cityLeft(x).length).sort((a, b) => rank(a) - rank(b) || far(a) - far(b)).slice(0, 3), p = L4(c.name);
  return `<div class="next-city"><p>${escapeHTML(t(three.length ? 'loop.full' : 'loop.fullPage', { p, j: josa(p, '을', '를') }))}</p><div>${three.map(x => `<button data-action="city-go" data-city="${x.id}">${paneImg(skyPic(x.id, cityPhase(x, now)))}<span>${escapeHTML(L4(x.name))}</span></button>`).join('')}</div></div>`;
}
function doneMore(s){ // 창가의 '오늘 한 일' 아래: 이 도시에서 몇 가지를 모았는지, 다 모았으면 다음 도시
  const c = (thing(s) || {}).city; if(!c || !has(s)) return '';
  return cityLeft(c).length ? `<button class="five-line" data-action="city-page" data-city="${c.id}">${fiveRow(c)}<span>${escapeHTML(countLine(c))}</span></button>` : nextCity(c);
}
const tripTo = c => (tripsByNear(orderedTrips()).find(x => x.w.state !== 'after' && tripCity(x.tr) === c) || {}).tr || null;   // 그 도시로 떠날 여행
function openGift(s, said){
  const x = thing(s), c = x.city, tr = c && x.kind < 4 ? tripTo(c) : null;
  openSheet(`<div class="gift just"><span class="daily-port big">${stickerImg(s, '', '')}</span><h3>${escapeHTML(giftLine(s))}</h3><p>${escapeHTML(thingTale(s))}</p>${said ? `<p class="daily-said">${escapeHTML(said)}</p>` : ''}
    ${!c ? '' : cityLeft(c).length ? `${fiveRow(c)}<p class="gift-n">${escapeHTML(countLine(c))}</p><button class="line-btn" data-action="city-page" data-city="${c.id}">${t('loop.page', { p: escapeHTML(L4(c.name)) })}</button>` : fiveRow(c) + nextCity(c)}</div>`,
    closeBtn() + (tr ? `<button class="v2-btn-solid" data-action="have-trip" data-trip-id="${escapeAttr(tr.id)}">${t('loop.put', { p: escapeHTML(L4(c.name)) })}</button>` : ''));
}
function fillHome(text){ if(stopped('daily')) return; const s = dailyFill(text); if(s !== null && s >= CITY_FROM) openGift(s); }

/* ---------- 창가 ---------- */
const winAsked = new Set();   // 직접 고른 도시. 테마의 때와 달라도 그곳의 지금 하늘로 보여 준다
const skyOf = (c, now = new Date()) => winAsked.has(c.id) ? cityPhase(c, now) : THEME_SKY[themeNow()];
const skyPic = (id, phase) => 'sky/city/' + id + '-' + phase + '.webp';
function showCity(id){
  const c = cityBy(id); if(!c) return;
  if(winCity && winCity !== c) winBack.push(winCity.id);
  winAsked.add(id); winCity = c; winTurn = storyTurn(id); drawWindow(); cityTurned();
}
function goWindow(id){ showHomeTab('home'); showCity(id); }
function cityTurned(){ if(daily && !daily.days[todayLocalStr()]) renderDaily(); }   // 도시가 바뀌면 할 일과 받을 것도 그 도시 것으로
function dailyTyping(){ const el = document.getElementById('dailyText'); return !!el && (document.activeElement === el || !!el.value.trim()); }
function firstCity(now){ // 처음 열 때는 곧 떠날 여행의 도시. 테마의 때와 어울리고 아직 모을 것이 남았을 때만
  if(!currentUser) return null;
  const wide = cityWide(now), x = tripsByNear(orderedTrips()).filter(x => x.w.state === 'before' || x.w.state === 'on').map(x => tripCity(x.tr));
  return x.find(c => c && wide.includes(c) && (!daily || cityLeft(c).length)) || null;
}
function cityMemo(c){ // 이 도시의 물건을 받은 날이나 이 도시를 여행한 날에 적은 글 가운데 가장 최근 것
  const been = new Set(trips.filter(tr => tripCity(tr) === c).flatMap(tripSpan)), today = todayLocalStr();
  const k = Object.keys(daily.days).filter(k => k < today && daily.days[k].t && (been.has(k) || (thing(daily.days[k].s) || {}).city === c)).sort().pop();
  return k ? t('win.wrote', { d: shortDate(k), x: daily.days[k].t }) : '';
}
const shortDate = k => new Date(k + 'T12:00:00').toLocaleDateString(LOCALE(), Object.assign({ month: 'long', day: 'numeric' }, k.slice(0, 4) !== todayLocalStr().slice(0, 4) && { year: 'numeric' }));
function paintMark(){
  const el = document.getElementById('winMark'); if(!el || !winCity) return;
  const on = daily && stampOf(winCity), memo = daily ? cityMemo(winCity) : '';
  el.hidden = !on && !memo;
  el.innerHTML = el.hidden ? '' : `${on ? stampImg(winCity) : ''}<span>${on ? `<b>${t('win.been')}</b>` : ''}${escapeHTML(memo)}</span>`;
}

/* ---------- 도장 ---------- */
const stampOf = c => (daily && daily.stamps || {})[c.id] || '';
const stampTrip = c => trips.filter(tr => tripCity(tr) === c && tripSpan(tr).length).sort((a, b) => a.startDate < b.startDate ? 1 : -1)[0] || null;   // 떠난 날이 지난 여행
const stampImg = (c, cls = 'on') => `<i class="stamp ${cls}" style="-webkit-mask-image:url(sky/item/${c.id}-stamp.webp);mask-image:url(sky/item/${c.id}-stamp.webp)" aria-hidden="true"></i>`;
function stampCity(id){
  const c = cityBy(id), tr = c && stampTrip(c); if(!daily || !tr || stampOf(c)) return;
  const p = daily.pend.bag; daily.stamps[id] = tr.startDate; (p.stamps || (p.stamps = {}))[id] = tr.startDate;
  dailyKeep(); dailySend(); paintMark();
  document.querySelectorAll(`.stamp-ask[data-city="${id}"]`).forEach(el => { el.outerHTML = stampAsk(c, true); });
  if(homeTab === 'sky') renderMonth();
  document.querySelectorAll('.city-page .stamp.on, .stamp-ask .stamp.on').forEach(el => el.classList.add('press'));
  showToast(t('stamp.done', { p: L4(c.name) }));
}
function stampAsk(c, done){ // 다녀온 여행을 돌아볼 때
  if(!c || !daily || !(stampTrip(c) || stampOf(c))) return '';
  return `<div class="stamp-ask" data-city="${c.id}">${stampImg(c, stampOf(c) ? 'on' : '')}${stampOf(c) ? `<p>${t('win.been')}</p>` : `<p>${escapeHTML(t('stamp.ask', { p: L4(c.name) }))}</p><button class="line-btn" data-action="stamp" data-city="${c.id}">${t('stamp.do')}</button>`}</div>`;
}

/* ---------- 여행 일정에 넣기 ---------- */
let haveDay = '';
const haveOf = c => c && daily ? [0, 1, 2, 3].map(k => cityItem(c, k)).filter(has) : [];   // 한마디는 일정이 아니다
const haveName = s => t('have.' + thing(s).kind, { x: thingName(s) });
function paintHaveRow(){ // 일정 맨 위의 한 줄
  const el = document.getElementById('haveRow'); if(!el) return;
  const c = currentTripId ? tripCity(state) : null, list = haveOf(c); el.hidden = !list.length;
  el.innerHTML = list.length ? `<span class="five">${list.map(s => `<i class="on">${stickerImg(s, '', '')}</i>`).join('')}</span><span>${escapeHTML(t('have.title', { p: L4(c.name) }))}</span>` : '';
}
async function haveTrip(id){ v2ModalClose(); await openTrip(id); if(currentTripId === id){ showEditorTab('schedule'); openHave(); } }
function openHave(){
  const c = tripCity(state), list = haveOf(c), days = state.days; if(!list.length) return;
  if(!days.some(d => d.id === haveDay)) haveDay = (days.find(d => d.date === todayLocalStr()) || days[0]).id;
  const inPlan = name => days.some(d => d.items.some(it => (it.place || '').trim() === name)), p = escapeHTML(L4(c.name));
  openSheet(`<h3 class="pop-h">${t('have.title', { p })}</h3><p class="pop-p">${t('have.how')}</p>
    ${days.length > 1 ? `<h4>${t('have.which')}</h4><div class="have-days">${days.map((d, i) => `<button data-action="have-day" data-day-id="${d.id}" aria-pressed="${d.id === haveDay}">${t('sched.dayN', { n: i + 1 })}${isDate(d.date) ? ` <small>${escapeHTML(shortDate(d.date))}</small>` : ''}</button>`).join('')}</div>` : ''}
    <ul class="have">${list.map(s => { const name = haveName(s); return `<li>${stickerImg(s, 'pane', '')}<div><b>${escapeHTML(name)}</b><p>${escapeHTML(thingTale(s))}</p></div>${inPlan(name) ? `<span>${t('have.in')}</span>` : `<button class="line-btn" data-action="have-put" data-s="${s}" aria-label="${escapeAttr(name + ', ' + t('have.put'))}">${t('have.put')}</button>`}</li>`; }).join('')}</ul>
    ${list.length < 4 ? `<p class="pop-p">${t('have.more', { p })}</p>` : ''}`, closeBtn());
}
function havePut(s){
  if(!has(s) || !startEdit()) return;
  const d = state.days.find(x => x.id === haveDay); if(!d) return;
  const put = { place: haveName(s), memo: thingTale(s) }, blank = d.items.find(isBlank);
  if(blank){ // 비어 있는 칸이 있으면 거기에 적는다
    Object.assign(blank, put); const at = 'days.' + d.id + '.items.' + blank.id;
    queuePatch({ [at + '.place']: put.place, [at + '.memo']: put.memo }); renderDays(); save();
  } else addItem(d.id, put);
  tripTreat(tripCity(state), 400); paintHaveRow(); openHave();
}

/* ---------- 수집품: 달력 / 도시 / 특별한 날 ---------- */
let subTab = 'month', pageCity = '', cityAll = false;
const subTabs = () => `<div class="sub-tabs">${['month', 'city', 'day'].map(n => `<button data-action="sub-tab" data-sub="${n}"${n === subTab ? ' aria-current="true"' : ''}>${t('sub.' + n)}</button>`).join('')}</div>`;
function showSub(n){ subTab = n; renderMonth(); window.scrollTo(0, 0); }
function openCityPage(id){ pageCity = id; subTab = 'city'; if(homeTab === 'sky') renderMonth(); else showHomeTab('sky'); window.scrollTo(0, 0); }
function cityCell(c, k){
  const s = cityItem(c, k), on = has(s);
  return `<button data-action="${on ? 'got-open' : 'five-why'}" data-s="${s}" data-city="${c.id}">${on ? stickerImg(s, 'pane', '') : '<i class="stk pane none"></i>'}<b>${on ? escapeHTML(thingName(s)) : t('loop.empty')}</b><small>${t('kind.' + k)}</small></button>`;
}
function stampCell(c){
  const at = stampOf(c), can = !at && stampTrip(c), act = can ? 'stamp' : 'stamp-why';
  return at ? `<span class="cell">${stampImg(c)}<b>${t('stamp.name')}</b><small>${escapeHTML(shortDate(at))}</small></span>`
    : `<button data-action="${act}" data-city="${c.id}">${stampImg(c, can ? 'can' : '')}<b>${t(can ? 'stamp.do' : 'stamp.name')}</b><small>${t('stamp.only')}</small></button>`;
}
function cityTab(){
  const c = cityBy(pageCity) || winCity || CITIES[0], p = escapeHTML(L4(c.name)), left = cityLeft(c).length, tr = tripTo(c), ready = CITIES.filter(x => x !== c);
  const near = tripsByNear(orderedTrips()).map(x => tripCity(x.tr)), rank = x => (near.includes(x) ? 20 : 0) + (stampOf(x) || stampTrip(x) ? 10 : 0) + cityCount(x) + (x === winCity ? .5 : 0);
  const rows = ready.sort((a, b) => rank(b) - rank(a) || CITIES.indexOf(a) - CITIES.indexOf(b)), show = cityAll ? rows : rows.slice(0, 5), now = new Date();
  return `<div class="v2-wrap city-tab"><p class="pane-tip">${t('loop.tip')}</p>
    <section class="city-page"><header><h1>${p}</h1><span>${escapeHTML(left ? t('loop.rowSay', { p: '', n: 5 - left }).replace(/^[\s,、，]+/, '') : t('loop.fullPage'))}</span></header>
    <div class="city-five">${[0, 1, 2, 3, 4].map(k => cityCell(c, k)).join('')}${stampCell(c)}</div>
    <div class="city-acts">${tr ? `<button class="line-btn" data-action="open-trip" data-trip-id="${escapeAttr(tr.id)}">${t('peek.open')}</button>` : `<button class="line-btn" data-action="new-trip" data-city="${c.id}">${t('pick.make', { p })}</button>`}<button class="line-btn" data-action="city-go" data-city="${c.id}">${t('loop.goWin', { p })}</button></div></section>
    <h2>${t('loop.rows')}</h2><div class="city-rows">${show.map(x => { const n = cityCount(x), name = L4(x.name); return `<button class="city-row" data-action="city-page" data-city="${x.id}" aria-label="${escapeAttr(t('loop.rowSay', { p: name, n }))}">${paneImg(skyPic(x.id, cityPhase(x, now)))}<b>${escapeHTML(name)}</b>${stampOf(x) ? stampImg(x) : ''}<span class="pips">${[0, 1, 2, 3, 4].map(k => `<i${has(cityItem(x, k)) ? ' class="on"' : ''}></i>`).join('')}</span></button>`; }).join('')}</div>
    <button class="line-btn" data-action="city-all" aria-expanded="${cityAll}">${t(cityAll ? 'got.less' : 'loop.all', { n: CITIES.length })}</button></div>`;
}
function dayTab(){
  const y = +todayLocalStr().slice(0, 4), today = todayLocalStr(), n = SPECIAL_DAYS.filter((_, i) => has(DAY_FROM + i)).length;
  const at = x => y + '-' + x[0], next = SPECIAL_DAYS.map((x, i) => [at(x) >= today ? at(x) : (y + 1) + '-' + x[0], x, i]).filter(x => !has(DAY_FROM + x[2])).sort((a, b) => a[0] < b[0] ? -1 : 1)[0];
  const md = x => new Date('2024-' + x[0] + 'T12:00:00').toLocaleDateString(LOCALE(), { month: curLang === 'en' ? 'short' : 'long', day: 'numeric' });
  return `<div class="v2-wrap city-tab"><p class="pane-tip">${t('special.tip')}</p>
    <div class="day-top">${next ? `<p>${escapeHTML(t('special.next', { d: md(next[1]), n: L4(next[1][2]) }))}</p>` : '<p></p>'}<span>${t('got.count', { n, all: SPECIAL_DAYS.length })}</span></div>
    <div class="day-grid">${SPECIAL_DAYS.map((x, i) => { const s = DAY_FROM + i, on = has(s), d = md(x); return `<button${on ? ' class="on"' : ''} data-action="${on ? 'got-open' : 'day-item'}" data-s="${s}" data-say="${escapeAttr(d + ', ' + L4(x[2]))}" aria-label="${escapeAttr(on ? L4(x[1]) : d + ', ' + L4(x[2]))}">${on ? stickerImg(s, 'pane', '') : '<i class="stk pane none"></i>'}<span>${escapeHTML(d)}</span></button>`; }).join('')}</div></div>`;
}
