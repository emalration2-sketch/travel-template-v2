/* 여행 칸: 여행마다 그곳이 보이는 창을 하나씩 둔다. 목록의 창, 여행을 열었을 때 위를 채우는 그림. */
const SOMEWHERE = [88, 10, 27, 34, 89, 33];   // 어디인지 모르는 여행의 창 밖(비행기 날개, 구름 위, 열기구, 비행운, 이륙, 밤기차)
function tripPic(title, id, theme = themeNow()){
  const p = placeOf(title); if(p && p.c) return cityPic(p.c.id, theme);
  let h = 0; for(const ch of String(id || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return 'sky/wide/' + pad2(p ? p.st : SOMEWHERE[h % SOMEWHERE.length]) + '.webp';
}
// 여행의 창. 도시 그림은 세로로 길어서 랜드마크 둘레만 확대해 보여 준다(.city)
const PANE_X = { sydney: '-68%', london: '-62%', kyoto: '-44%',   // 랜드마크가 그림 가운데가 아닌 곳
  jeju: '-56%', busan: '-53%', gyeongju: '-54%', osaka: '-49%', sapporo: '-49%', taipei: '-51%', shanghai: '-47%', hoian: '-54%', bali: '-54%', siemreap: '-47%', kualalumpur: '-51%', petra: '-48%', marrakech: '-54%', prague: '-47%', venice: '-57%', budapest: '-45%', santorini: '-72%', edinburgh: '-72%', zermatt: '-48%', vancouver: '-65%', mexicocity: '-51%', buenosaires: '-56%', queenstown: '-51%' };
const paneImg = (src, cls = '') => `<span class="pane trip-pane${src.includes('/city/') ? ' city' : ''} ${cls}"${PANE_X[(/city\/(\w+)-/.exec(src) || [])[1]] ? ` style="--px:${PANE_X[/city\/(\w+)-/.exec(src)[1]]}"` : ''}><img src="${src}" alt="" decoding="async"></span>`;
const tripImg = (tr, cls) => paneImg(tripPic(tr.title, tr.id), cls);
// 통화마다 쓴 돈의 합. { '엔': 1700 }
function tripTotals(st){
  const sum = {};
  st.days.forEach(d => d.items.forEach(it => (it.expenses || []).forEach(ex => { const cur = (ex.currency || '').trim() || '-'; sum[cur] = (sum[cur] || 0) + (parseFloat(ex.amount) || 0); })));
  return sum;
}
const money = (n, cur) => Number(n || 0).toLocaleString() + (/^[a-z]/i.test(cur || '') ? ' ' : '') + (cur === '-' ? '' : cur || '');
const ICON = {
  pen: '<path d="M4.500 19.500l1-4L16.300 4.700a2 2 0 0 1 3 3L8.500 18.500z"/>', ok: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
  up: '<path d="M6.500 14.500l5.500-5.500 5.500 5.500"/>', down: '<path d="M6.500 9.500l5.500 5.500 5.500-5.500"/>', to: '<path d="M4.500 12h14.500M13.500 6.500L19 12l-5.500 5.500"/>', back: '<path d="M14.500 5.500L8 12l6.500 6.500"/>',
  x: '<path d="M7.500 7.500l9 9M16.500 7.500l-9 9"/>', go: '<path d="M9 6.500h8.500V15M17.500 6.500L7 17"/>',
  shut: '<rect x="6" y="11" width="12" height="8.500" rx="2"/><path d="M8.500 11V8.500a3.500 3.500 0 0 1 7 0V11"/>', open: '<rect x="6" y="11" width="12" height="8.500" rx="2"/><path d="M8.500 11V8.500a3.500 3.500 0 0 1 6.700-1.400"/>',
};
const icon = k => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
const arrowsHTML = (what, attrs, first, last) => `<span class="row-arrows"><button data-action="${what}-up" ${attrs} aria-label="${t('row.up')}"${first ? ' disabled' : ''}>${icon('up')}</button><button data-action="${what}-down" ${attrs} aria-label="${t('row.down')}"${last ? ' disabled' : ''}>${icon('down')}</button></span>`;
const emptyHTML = (text, btns) => `<div class="empty view-only" data-noprint><p>${text}</p><div class="empty-go">${btns}</div></div>`;
const goBtn = (action, key, main) => `<button class="${main ? 'glow-btn' : 'line-btn'}" data-action="${action}">${t(key)}</button>`;

/* ---------- 여행 목록 ---------- */
let tidying = false;   // 순서 바꾸기와 삭제는 '정리'를 눌렀을 때만
function tripDatesLabel(tr){
  const n = tr.dayCount || 1;
  return t('trip.when', { d: tr.startDate ? dateRangeText(tr.startDate, tr.endDate) : t('mypage.trip.noDates'), s: t(n === 1 ? 'trip.span1' : 'trip.span', { n }).replace(' ', '\u00a0') });   // '3 days' 가 두 줄로 갈라지지 않게
}
function leftHTML(w, big){
  if(w.state === 'none') return big ? `<p class="mp-left ask">${t('left.none')}</p>` : '';
  if(w.state === 'after') return `<p class="mp-left ask">${t('left.after')}</p>`;
  return `<p class="mp-left">${t(w.state === 'on' ? 'left.on' : w.n === 1 ? 'left.one' : 'left.before', { n: `<b>${w.n}</b>` })}</p>`;
}
function tripCard(tr, i, n, big){
  const id = `data-trip-id="${escapeAttr(tr.id)}"`;
  return `<div class="mp-card${big ? ' next' : ''}" ${id}${tidying ? '' : ' data-action="open-trip" role="button" tabindex="0"'}>
    ${tripImg(tr)}
    <div class="mp-text"><div class="mp-title">${tr.title ? escapeHTML(tr.title) : t('mypage.trip.untitled')}</div><div class="mp-dates">${escapeHTML(tripDatesLabel(tr))}</div></div>
    ${leftHTML(tripWhen(tr), big)}
    <span class="mp-tidy">${arrowsHTML('move', id, !i, i === n - 1)}${tr.ownerUid === currentUser.uid ? `<button class="mp-del" data-action="delete-trip" ${id} aria-label="${t('common.delete')}">${icon('x')}</button>` : ''}</span>
  </div>`;
}
function renderTrips(){
  const list = orderedTrips(), near = (tripsByNear(list)[0] || {}).tr || list[0];
  // 5개 상한은 "내가 만든 여행" 기준 — 초대로 참여한 남의 여행은 세지 않는다(6/5 같은 표시 방지)
  const own = list.filter(tr => tr.ownerUid === currentUser.uid).length, left = 5 - own;
  document.getElementById('mpCount').textContent = own + ' / 5';
  document.getElementById('mpSlots').innerHTML = [0, 1, 2, 3, 4].map(i => `<i${i < own ? ' class="on"' : ''}></i>`).join('');
  document.getElementById('mpTip').textContent = t(left < 1 ? 'trips.full' : left === 1 ? 'trips.left1' : 'trips.left', { n: left });
  if(!list.length) tidying = false;
  const box = document.getElementById('mpList'), btn = document.getElementById('tidyBtn');
  btn.hidden = !list.length; btn.textContent = t(tidying ? 'trips.tidyEnd' : 'trips.tidy');
  document.getElementById('paneTrips').classList.toggle('tidying', tidying);
  // 정리하는 동안에는 내가 정한 순서 그대로, 평소에는 가장 가까운 여행이 큰 창으로 맨 앞에
  const shown = tidying ? list : [near, ...list.filter(tr => tr !== near)].filter(Boolean);
  const add = left > 0 && !tidying ? `<button class="mp-add" id="mpAdd" data-action="new-trip"><i class="stk pane" aria-hidden="true"></i><span>${t('mypage.newTrip')}</span></button>` : '';   // 목록 끝의 빈 창
  box.innerHTML = shown.length ? shown.map(tr => tripCard(tr, list.indexOf(tr), list.length, !tidying && tr === near)).join('') + add
    : `<div class="mp-none">${kuriScene({ mood: 'none', days: 1, pic: 'sky/st/88.webp' })}<p>${t('trips.none')}</p><button class="glow-btn" id="mpAdd" data-action="new-trip">${t('mypage.newTrip')}</button>${goBtn('kuri-again', 'trips.picks')}</div>`;
}

/* ---------- 여행 하나: 위의 하늘 ---------- */
function renderHeader(){
  const el = document.getElementById('inputTitle'); el.value = state.title || ''; autoGrowArea(el);
  renderTop(); renderTravelers();
}
function renderTop(){
  const m = deriveTripMeta(state), src = tripPic(state.title, currentTripId), sky = document.getElementById('tripSky'), id = (/city\/(\w+)-/.exec(src) || [])[1];
  document.getElementById('tripDates').textContent = tripDatesLabel(m);
  document.getElementById('datesBtn').textContent = t(m.startDate ? 'dates.change' : 'dates.set');
  sky.style.backgroundImage = `url("${src}")`;
  sky.classList.toggle('city', !!id); paintHaveRow();
  sky.style.setProperty('--tx', PANE_X[id] ? '72%' : '50%');
}
let topLater = 0;
const topSoon = () => { clearTimeout(topLater); topLater = setTimeout(renderTop, 250); };   // 적는 동안 그림이 깜빡이지 않게
function renderTravelers(){
  document.getElementById('travelersWrap').innerHTML = state.travelers.map((name, i) =>
    `<span class="chip"><span>${escapeHTML(personName(name))}</span><button data-action="delete-traveler" data-idx="${i}" aria-label="${t('common.delete')}">${icon('x')}</button></span>`
  ).join('') + `<span class="chip-add"><input id="newTravelerInput" type="text" placeholder="${t('sched.travelers.add.ph')}"><button data-action="add-traveler" aria-label="${t('sched.travelers.add.ph')}">＋</button></span>`;
}

/* ---------- 일정 ---------- */
const isBlank = it => !(it.time || (it.place || '').trim() || (it.memo || '').trim() || it.expenses.length);
function hourOptions(sel){
  let out = `<option value="">${t('sched.hour')}</option>`;
  for(let h=0; h<24; h++){ const v=String(h).padStart(2,'0'); out += `<option value="${v}"${sel===v?' selected':''}>${v}</option>`; }
  return out;
}
function minuteOptions(sel){
  let out = `<option value="">${t('sched.minute')}</option>`;
  for(let m=0; m<60; m++){ const v=String(m).padStart(2,'0'); out += `<option value="${v}"${sel===v?' selected':''}>${v}</option>`; }
  return out;
}
function dayCardHTML(d, idx){
  return `<section id="day-${d.id}" class="day-card">
    <div class="day-head">
      <div class="day-headfields">
        <div class="day-index">${t('sched.dayN', { n: idx + 1 })}</div>
        <div class="day-date-row edit-only">
          <span class="day-date-pick-wrap">
            <span class="day-date-pick"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><line x1="16" y1="3" x2="16" y2="7"/><line x1="8" y1="3" x2="8" y2="7"/><line x1="3" y1="10" x2="21" y2="10"/></svg></span>
            <input type="date" class="day-date-native" data-day-id="${d.id}" value="${d.date||''}">
          </span>
          <input type="text" inputmode="numeric" maxlength="10" placeholder="YYYYMMDD" class="day-date" data-scope="day" data-day-id="${d.id}" data-field="date" value="${d.date||''}">
        </div>
        <span class="day-date-view view-only" data-day-id="${d.id}">${escapeHTML(dateText(d.date))}</span>
        <input type="text" class="day-label" placeholder="${t('sched.dayLabel.ph')}" data-scope="day" data-day-id="${d.id}" data-field="label" value="${escapeAttr(d.label||'')}">
      </div>
      <div class="day-stk-slot"></div>
      <button class="day-del edit-only" data-action="delete-day" data-day-id="${d.id}" aria-label="${t('common.delete')}">${icon('x')}</button>
    </div>
    <div class="tl">${d.items.map((it, i) => itemHTML(d, it, i, d.items.length)).join('')}</div>
    <div class="day-empty view-only" data-noprint><p>${t('day.empty')}</p><button class="line-btn" data-action="write-day" data-day-id="${d.id}">${t('day.write')}</button></div>
    <div class="day-foot edit-only"><button class="add-item" data-action="add-item" data-day-id="${d.id}">${t('sched.addItem')}</button></div>
  </section>`;
}
function expText(it){ // 쓴 돈. 하나면 이름까지, 여럿이면 몇 건에 얼마
  const ex = it.expenses;
  if(!ex.length) return t('exp.write');
  if(ex.length === 1) return (ex[0].name + ' ' + money(ex[0].amount, ex[0].currency)).trim();
  return t('exp.many', { n: ex.length, m: Object.entries(tripTotals({ days: [{ items: [it] }] })).map(([c, n]) => money(n, c)).join(', ') });
}
function setExpLine(dayId, itemId){
  const d = state.days.find(x => x.id === dayId), it = d && d.items.find(x => x.id === itemId), el = document.getElementById(`exp-line-${dayId}-${itemId}`);
  if(it && el){ el.textContent = expText(it); el.classList.toggle('has', !!it.expenses.length); }
}
function itemHTML(d, it, idx, total){
  const [hh, mm] = (it.time||'').split(':'), at = `data-day-id="${d.id}" data-item-id="${it.id}"`;
  return `<div class="tl-item" data-item-id="${it.id}">
    <div class="tl-bar edit-only">
      <div class="tl-time-edit"><select data-scope="item" ${at} data-field="hour" aria-label="${t('sched.hour')}">${hourOptions(hh||'')}</select><span class="tl-colon">:</span><select data-scope="item" ${at} data-field="minute" aria-label="${t('sched.minute')}">${minuteOptions(mm||'')}</select></div>
      ${arrowsHTML('move-item', at, !idx, idx === total - 1)}
      <button class="item-del" data-action="delete-item" ${at} aria-label="${t('common.delete')}">${icon('x')}</button>
    </div>
    <span class="tl-time-view view-only">${escapeHTML(it.time || '')}</span>
    <div class="tl-content">
      <textarea class="tl-place" rows="1" placeholder="${t('sched.place.ph')}" data-scope="item" ${at} data-field="place">${escapeHTML(it.place||'')}</textarea>
      <textarea class="tl-memo edit-only" placeholder="${t('sched.memo.ph')}" rows="1" data-scope="item" ${at} data-field="memo">${escapeHTML(it.memo||'')}</textarea>
      <div class="tl-memo-view view-only" id="memo-view-${d.id}-${it.id}">${linkify(it.memo||'')}</div>
      <button class="exp-line${it.expenses.length ? ' has' : ''}" id="exp-line-${d.id}-${it.id}" data-action="open-expense" ${at}>${escapeHTML(expText(it))}</button>
    </div>
  </div>`;
}
function markBlank(){ // 아무것도 안 적은 칸은 볼 때 감춘다. 다 비었으면 적기를 권한다
  state.days.forEach(d => {
    const card = document.getElementById('day-' + d.id); if(!card) return;
    const on = d.items.filter(it => !isBlank(it)).map(it => it.id);
    card.querySelectorAll('.tl-item').forEach(el => { const i = on.indexOf(el.dataset.itemId); el.classList.toggle('blank', i < 0); el.classList.toggle('first', i === 0); el.classList.toggle('last', i === on.length - 1); });
    card.classList.toggle('empty-day', !on.length);
  });
}
function renderRail(){
  const rail = document.getElementById('dayRail');
  rail.innerHTML = state.days.map((d, i) => {
    const ok = isDate(d.date);
    return `<button type="button" class="rail-node" data-action="jump-day" data-day-id="${d.id}" id="rail-${d.id}" aria-label="${escapeAttr(ok ? dateText(d.date) : t('sched.dayN', { n: i + 1 }))}"><small>${ok ? new Date(d.date + 'T12:00:00').toLocaleDateString(LOCALE(), { weekday: 'short' }) : t('chip.day')}</small> <b>${ok ? +d.date.slice(8) : i + 1}</b></button>`;
  }).join('');
  rail.hidden = state.days.length < 2;
  syncRailActive();
}
function renderDays(){
  document.getElementById('daysContainer').innerHTML = state.days.map(dayCardHTML).join('');
  renderRail(); renderTop(); paintHaveRow();
  renderDayStickers(); paintTwinBtn();
  markBlank();
  applyModeLock();
  growNoteAreas();
  fitSchedTail();
}
function datesChanged(){ renderRail(); topSoon(); }
// 그날의 빈 칸에 바로 적게 한다. 빈 칸이 없으면 하나 만든다
function writeDay(dayId){
  if(!startEdit()) return;
  showEditorTab('schedule');
  const today = todayLocalStr(), d = state.days.find(x => x.id === dayId) || state.days.find(x => x.date === today) || state.days[0], blank = d.items.find(isBlank);
  if(!blank) addItem(d.id);
  focusField(`.tl-item[data-item-id="${CSS.escape((blank || d.items[d.items.length - 1]).id)}"] .tl-place`);
}
function focusField(sel){ const el = document.querySelector(sel); if(!el) return; el.focus({ preventScroll: true }); el.scrollIntoView({ block: 'center' }); }
// 보던 중에 '적기'를 누르면 수정으로 바꾼다. 못 고치는 여행이면 까닭을 알려 준다
function mayEdit(){
  if(suspension){ showSuspendedModal(); return false; }
  if(document.querySelector('.mode-seg-opt[data-mode="edit"]').disabled){ showToast(t('collab.lock.lockedNotice')); return false; }
  if(warmSyncing()){ showToast(t('sync.checking')); return false; }
  return true;
}
function startEdit(){
  if(!mayEdit()) return false;
  if(currentMode !== 'edit') setMode('edit');
  return true;
}

/* ---------- 탭 줄, 날짜 칩, 스크롤 ---------- */
const barH = () => document.getElementById('navSync').offsetHeight;
function navOffset(){ // 위에 붙어 있는 것(맨 위 줄 + 탭 줄 + 날짜 칩)의 높이
  const h = document.querySelector('nav.tabs').offsetHeight || 44, rail = document.getElementById('dayRail'), all = barH() + h + (rail.hidden ? 0 : rail.offsetHeight);
  const css = document.documentElement.style; css.setProperty('--nav-h', h + 'px'); css.setProperty('--stick-h', all + 'px');
  return all;
}
/* 마지막(짧은) 일차도 위쪽까지 올라오도록 '필요한 만큼만' 맨 아래를 비운다.
   ※ tail 을 0 으로 만들었다 되돌리면 스크롤 중 페이지가 튀므로, 현재 값 기준으로 델타 계산. */
function fitSchedTail(){
  const tail = document.querySelector('.sched-tail'), cards = document.querySelectorAll('#daysContainer .day-card'), last = cards[cards.length - 1];
  if(!tail || tail.offsetParent === null) return;
  if(cards.length < 2){ if(tail.style.height !== '0px') tail.style.height = '0px'; return; }
  const cur = tail.getBoundingClientRect().height, lastTop = last.getBoundingClientRect().top + window.scrollY;
  const next = Math.max(0, Math.round(lastTop + cur + window.innerHeight - document.documentElement.scrollHeight - navOffset()));
  if(!tail.style.height || Math.abs(next - cur) > 2) tail.style.height = next + 'px';
}
function scrollToDay(dayId){
  const el = document.getElementById('day-' + dayId);
  if(!el) return;
  // 진행 중인 관성 스크롤을 끊고(iOS Safari), scroll-margin-top 이 위에 붙은 것의 높이를 처리
  window.scrollTo(window.scrollX, window.scrollY);
  requestAnimationFrame(() => el.scrollIntoView({ block: 'start', behavior: 'smooth' }));
}
function syncRailActive(){ // 위에 붙은 줄 바로 아래에 와 있는 날을 켠다
  const rail = document.getElementById('dayRail'), cards = [...document.querySelectorAll('#daysContainer .day-card')];
  if(rail.hidden || !cards.length) return;
  const line = rail.getBoundingClientRect().bottom + 60, now = cards.filter(c => c.getBoundingClientRect().top <= line).pop() || cards[0], on = document.getElementById('rail-' + now.id.slice(4));
  if(!on || on.classList.contains('active')) return;
  rail.querySelectorAll('.active').forEach(x => { x.classList.remove('active'); x.removeAttribute('aria-current'); });
  on.classList.add('active'); on.setAttribute('aria-current', 'true');
  rail.scrollTo({ left: on.offsetLeft - (rail.clientWidth - on.offsetWidth) / 2, behavior: 'smooth' });
}
const sheetTop = () => document.getElementById('tripSheet').getBoundingClientRect().top;
let scrollRaf = 0;
window.addEventListener('scroll', () => {
  if(scrollRaf || currentScreen !== 'editor') return;
  scrollRaf = requestAnimationFrame(() => {
    scrollRaf = 0;
    document.getElementById('navSync').classList.toggle('on', window.scrollY > 6);   // 내려가면 제목이 비치지 않게 색을 채운다
    document.querySelector('nav.tabs').classList.toggle('stuck', sheetTop() < barH() + 1);
    if(currentEditorTab === 'schedule') syncRailActive();
  });
}, { passive: true });
/* 다시 재는 것은 '화면 회전' 때만. resize 는 iOS 에서 스크롤 중 URL 바 접힘/펴짐으로도
   나는데(높이만 변함), 거기 반응하면 여백이 고무줄처럼 튄다. orientation change 만 듣는다. */
let fitLater = 0;
matchMedia('(orientation: portrait)').addEventListener('change', () => { clearTimeout(fitLater); fitLater = setTimeout(() => { growNoteAreas(); fitSchedTail(); }, 250); });
window.addEventListener('load', () => document.fonts.ready.then(() => { if(currentScreen === 'editor'){ growNoteAreas(); fitSchedTail(); } }));   // 글꼴이 늦게 오면 줄 수가 달라진다

let currentEditorTab = 'schedule';
const tabInView = b => { const box = b.parentElement; box.scrollLeft = b.offsetLeft - box.offsetLeft - (box.clientWidth - b.offsetWidth) / 2; };   // 글자를 크게 하면 탭 줄이 옆으로 넘친다
function showEditorTab(name){
  currentEditorTab = name;
  document.body.dataset.etab = name;
  document.querySelectorAll('[id^="editView-"]').forEach(v => { v.hidden = v.id !== 'editView-' + name; });
  document.querySelectorAll('#editTabs .tab').forEach(b => { const on = b.dataset.tab === name; b.classList.toggle('active', on); if(on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); if(on) tabInView(b); });
  const past = sheetTop() - barH();
  if(currentScreen === 'editor' && past < 0) window.scrollTo(0, window.scrollY + past);   // 내려가 있었으면 새 칸의 처음부터. 탭 줄은 제자리에 있다
  if(name === 'winging') renderWinging(true);
  if(name === 'asks'){ ask.more = ask.all = false; renderAsks(); }
  if(name === 'materials') ensureAttachmentsLoaded();
  growNoteAreas();
  fitSchedTail();
}
