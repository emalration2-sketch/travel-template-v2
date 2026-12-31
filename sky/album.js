/* 수집품: 한 달의 창과 모은 풍경. 하루 기록(daily)은 sky.js 에 있다.
   누르는 것마다 그 자리에서 무엇인지 알려 준다. 설명 없이 다른 화면으로 보내지 않는다. */
const GOT_FIRST = 8;   // 접어 둔 동안 먼저 보이는 풍경 수(두 줄)
let gotAll = false;
const monthName = (y, m) => curLang === 'en' ? new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long' }) : curLang === 'ko' ? m + '월' : m + '月';
function monthInfo(y, m){
  const n = new Date(y, m, 0).getDate(), lead = (new Date(y, m - 1, 1).getDay() + 6) % 7, today = todayLocalStr(), days = [];
  for(let d = 1; d <= n; d++){ const k = y + '-' + pad2(m) + '-' + pad2(d); days.push({ d, k, e: daily.days[k], today: k === today, miss: adDayOk(k), future: k > today }); }
  return { days, lead, filled: days.filter(x => x.e).length, missed: days.filter(x => x.miss).map(x => x.k) };
}
function dayCell(x){
  const act = x.e ? 'month-day' : x.today ? 'today-ask' : x.miss ? 'ad-day' : 'day-why';
  const say = x.e ? thingName(x.e.s) : x.today ? t('ask.today') : x.miss ? t('month.fill') : '';
  const inside = x.e ? stickerImg(x.e.s, '', '') : x.today ? stickerImg(dayPlan().s, '', '') + '<i class="shade half"></i>' : '<i class="shade"></i>';
  return `<button class="port${x.e ? ' open' : ''}${x.today ? ' today' : ''}${x.future ? ' future' : ''}${x.miss ? ' miss' : ''}" data-action="${act}" data-day="${x.k}" aria-label="${escapeAttr(dateText(x.k) + (say ? ', ' + say : ''))}"><em>${inside}</em><span>${x.today ? t('month.today') : x.d}</span></button>`;
}
// 비어 있는 날이 있을 때만 나오는 줄. 광고 이야기는 여기와 빈 날을 눌렀을 때만 한다
function missRow(missed){
  if(!missed.length) return '';
  const left = adLeft();
  return `<div class="miss-row"><p>${t(missed.length === 1 ? 'month.miss1' : 'month.miss', { n: missed.length })} ${t(left ? 'month.can' : 'ad.over', { n: left })}</p>${left ? `<button class="line-btn" data-action="ad-day" data-day="${missed[missed.length - 1]}">${t('month.fill')}</button>` : ''}</div>`;
}
function gotPart(){
  const got = daily.got.filter(s => s < CITY_FROM).reverse(), rest = STICKERS.length - got.length, show = gotAll ? got : got.slice(0, GOT_FIRST);
  const shut = Math.min(rest, 4);
  return `<section class="got"><div class="v2-wrap"><div class="got-head"><h2>${t('got.title')}</h2>${got.length ? `<span>${t('got.count', { n: got.length, all: STICKERS.length })}</span>` : ''}</div>
    ${got.length ? `<div class="got-grid" id="gotGrid">${show.map(s => `<button data-action="got-open" data-s="${s}">${stickerImg(s, 'pane', '')}${escapeHTML(thingName(s))}</button>`).join('')}</div>
      ${got.length > GOT_FIRST ? `<button class="line-btn" data-action="got-all" aria-expanded="${gotAll}">${t(gotAll ? 'got.less' : 'got.all', { n: got.length })}</button>` : ''}
      `
    : `<p>${t('got.none')}</p>${daily.days[todayLocalStr()] ? '' : `<button class="glow-btn" data-action="today-ask">${t('got.start')}</button>`}`}
    ${daily.got.length ? `<button class="glow-btn" data-action="got-attach">${t('got.attach')}</button>` : ''}
    ${rest ? `<button class="shut-row" id="shutRow" data-action="got-why">${'<i class="stk pane"></i>'.repeat(shut)}<span>${t('got.shut', { n: rest })}</span></button>` : ''}</div></section>`;
}
function renderMonth(){
  const box = document.getElementById('paneSky'); if(!box || !daily || homeTab !== 'sky') return;
  const [ty, tm] = todayLocalStr().split('-').map(Number);
  if(subTab !== 'month'){ box.innerHTML = subTabs() + (subTab === 'city' ? cityTab() : dayTab()); return; }
  if(!monthAt) monthAt = { y: ty, m: tm };
  const { y, m } = monthAt, info = monthInfo(y, m), now = y === ty && m === tm;
  dailyLoadYear(String(y));
  const wd = [...Array(7)].map((_, i) => new Date(2024, 0, 1 + i).toLocaleDateString(LOCALE(), { weekday: curLang === 'en' ? 'narrow' : 'short' }).replace('周', ''));
  box.innerHTML = `${subTabs()}<div class="v2-wrap month">
    <header><h1>${t('month.title', { m: monthName(y, m) })}</h1><div class="month-go"><button data-action="month-go" data-by="-1" aria-label="${t('month.prev')}">‹</button><button data-action="month-go" data-by="1" aria-label="${t('month.next')}"${now ? ' disabled' : ''}>›</button></div></header>
    <p class="pane-tip month-sub">${t('album.tip')} ${info.filled ? t('month.count', { n: info.filled }) : t(now ? 'month.none' : 'month.nonePast')}</p>
    <div class="month-wd" aria-hidden="true">${wd.map(x => `<span>${x}</span>`).join('')}</div>
    <div class="month-grid" id="monthGrid"><div style="grid-column:span ${info.lead || 1}"${info.lead ? '' : ' hidden'}></div>${info.days.map(dayCell).join('')}</div>
    ${missRow(info.missed)}
    <button class="line-btn" data-action="month-save"${info.filled ? '' : ' hidden'}>${t('month.save')}</button></div>
    ${twinPart()}${gotPart()}${storePart()}`;
}
function toggleGot(){ gotAll = !gotAll; renderMonth(); if(!gotAll) document.querySelector('.got').scrollIntoView({ block: 'start' }); }
function monthGo(by){
  const d = new Date(monthAt.y, monthAt.m - 1 + by, 1), next = { y: d.getFullYear(), m: d.getMonth() + 1 };
  if(next.y + '-' + pad2(next.m) > todayLocalStr().slice(0, 7)) return;
  monthAt = next; renderMonth();
}
const dayWhy = k => showToast(t(k > todayLocalStr() ? 'month.later' : 'month.before'));

/* 오늘의 칸을 그 자리에서 채운다 */
function openToday(){
  if(!daily) return;
  const today = todayLocalStr(), typed = document.getElementById('askText'); if(daily.days[today]){ openMonthDay(today); return; }
  const { q, s } = dayPlan(), swapped = daily.swap && daily.swap.d === today;
  v2ModalOpen('', `<button class="v2-btn-ghost" data-action="v2modal-close">${t('common.close')}</button><button class="v2-btn-solid" data-action="ask-fill">${t('daily.fill')}</button>`);
  document.getElementById('v2ModalBody').innerHTML = `<div class="day-pop ask"><small>${t('ask.today')}</small><h3>${escapeHTML(taskText(q, s))}</h3>
    <input id="askText" type="text" maxlength="40" enterkeyhint="done" autocomplete="off" aria-label="${t('daily.line')}" placeholder="${t('daily.ph')}" value="${typed ? escapeAttr(typed.value) : ''}">
    <p>${t('ask.how')}</p><div class="ask-gift">${stickerImg(s, 'pane', '')}<span>${escapeHTML(thingSay(s, 'loop.gift', 'loop.giftDay', 'daily.gift'))}</span></div>${swapped ? '' : `<button class="line-btn" data-action="ask-swap">${t('daily.swap')}</button>`}</div>`;
}
function askFill(){
  const box = document.getElementById('askText'); if(!box || !daily || stopped('daily')) return;
  const s = dailyFill(box.value); if(s !== null && s >= CITY_FROM){ openGift(s, box.value.trim()); return; }
  openMonthDay(todayLocalStr());
  document.querySelector('#v2ModalBody .day-pop').classList.add('just');
}

/* 창 하나를 크게 */
function openGot(s){ // 받은 날은 불러온 기록 안에서만 안다
  const day = Object.keys(daily.days).sort().find(k => daily.days[k].s === s);
  v2ModalOpen('', `<button class="v2-btn-ghost" data-action="v2modal-close">${t('common.close')}</button>`);
  document.getElementById('v2ModalBody').innerHTML = `<div class="day-pop"><span class="daily-port big">${stickerImg(s, '', '')}</span><h3>${escapeHTML(thingName(s))}</h3>${thingTale(s) ? `<p>${escapeHTML(thingTale(s))}</p>` : ''}${day ? `<p>${escapeHTML(t('got.on', { d: dateText(day) }))}</p>` : ''}</div>`;
}
function openMonthDay(k){
  const e = daily && daily.days[k]; if(!e) return;
  v2ModalOpen('', `<button class="v2-btn-ghost" data-action="v2modal-close">${t('common.close')}</button>`);
  document.getElementById('v2ModalBody').innerHTML = `<div class="day-pop"><span class="daily-port">${stickerImg(e.s)}</span><h3>${escapeHTML(dateText(k))}</h3><p>${escapeHTML(e.a ? t('ad.mine') : taskText(e.q, e.s))}</p>${e.t ? `<p class="daily-said">${escapeHTML(e.t)}</p>` : ''}<small>${escapeHTML(thingName(e.s))}</small></div>`;
}

/* 여행에 붙이기: 어느 여행인지 먼저 묻고, 열린 뒤에 어디를 누르면 되는지 알려 준다 */
function openAttach(){
  const near = tripsByNear(orderedTrips()).map(x => x.tr), list = [...near, ...orderedTrips().filter(tr => !near.includes(tr))];
  v2ModalOpen('', `<button class="v2-btn-ghost" data-action="v2modal-close">${t('common.close')}</button>${list.length ? '' : `<button class="v2-btn-solid" data-action="new-trip">${t('next.make')}</button>`}`);
  document.getElementById('v2ModalBody').innerHTML = list.length
    ? `<h3 class="pop-h">${t('attach.title')}</h3><p class="pop-p">${t('attach.how')}</p><div class="trip-pick">${list.map(tr => `<button data-action="attach-trip" data-trip-id="${escapeAttr(tr.id)}">${tripImg(tr)}<span><b>${escapeHTML(tr.title || t('mypage.trip.untitled'))}</b>${escapeHTML(tripDatesLabel(tr))}</span></button>`).join('')}</div>`
    : `<div class="day-pop">${kuriMini('open')}<p>${t('attach.none')}</p></div>`;
}
async function attachTrip(id){ v2ModalClose(); await openTrip(id); if(currentTripId === id) showToast(t('attach.hint')); }

/* 한 달을 그림 한 장으로 (1080 x 1500). 글은 넣지 않는다. */
const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const paneImgs = async list => Object.fromEntries(await Promise.all([...new Set(list)].filter(thing).map(async s => [s, await loadImg(stickerSrc(s))])));
const drawPane = (g, img, x, y, w, h) => { const k = img.width / 200; g.drawImage(img, 0, 16 * k, 200 * k, 239 * k, x, y, w, h); };   // 그림마다 크기가 달라 폭에 맞춘다
async function monthPicture(y, m){
  const W = 1080, info = monthInfo(y, m), rows = Math.ceil((info.lead + info.days.length) / 7), H = 420 + rows * 176 + 90;
  const css = getComputedStyle(document.documentElement), v = n => css.getPropertyValue(n).trim(), disp = v('--display'), body = v('--body');
  await Promise.all([document.fonts.load('400 90px ' + disp, t('month.title', { m: monthName(y, m) })), document.fonts.load('400 30px ' + body, '0123')]).catch(() => {});
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const bg = g.createLinearGradient(0, 0, W * .3, H); bg.addColorStop(0, v('--paper')); bg.addColorStop(1, v('--paper-2')); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const box = (x, yy, w, h, r) => { g.beginPath(); if(g.roundRect) g.roundRect(x, yy, w, h, r); else g.rect(x, yy, w, h); };
  g.fillStyle = v('--ink'); g.font = '400 92px ' + disp; g.fillText(t('month.title', { m: monthName(y, m) }), 72, 176);
  g.fillStyle = v('--ink-soft'); g.font = '400 34px ' + body; g.fillText(y + ' · ' + t('month.short', { n: info.filled }), 74, 240);
  const imgs = await paneImgs(info.days.filter(x => x.e).map(x => x.e.s));
  info.days.forEach((x, i) => {
    const p = info.lead + i, cx = 66 + (p % 7) * 136, cy = 320 + Math.floor(p / 7) * 176, w = 112, h = 134;
    g.fillStyle = v('--card'); box(cx - 6, cy - 6, w + 12, h + 12, 50); g.fill();
    g.save(); box(cx, cy, w, h, 45); g.clip();
    if(x.e && imgs[x.e.s]) drawPane(g, imgs[x.e.s], cx, cy, w, h); else { g.fillStyle = v('--shade'); g.fillRect(cx, cy, w, h); }
    g.restore();
  });
  g.fillStyle = v('--ink-soft'); g.font = '400 30px ' + body; g.textAlign = 'right'; g.fillText('Travel Template by. pixel room', W - 72, H - 44);
  return new Promise(ok => c.toBlob(ok, 'image/png'));
}
async function saveMonth(){
  const { y, m } = monthAt; let blob;
  try{ blob = await monthPicture(y, m); }catch(e){ console.error('한 달 그림 만들기 실패', e); alert(t('month.saveFail')); return; }
  await savePicture(blob, 'travel-template-' + y + '-' + pad2(m) + '.png');
}
async function savePicture(blob, name){ // 휴대폰에서는 공유 창, 아니면 파일로
  try{
    const file = new File([blob], name, { type: 'image/png' });
    if(navigator.canShare && navigator.canShare({ files: [file] })){
      try{ await navigator.share({ files: [file] }); return; }catch(e){ if(e && e.name === 'AbortError') return; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    showToast(t('month.saved'));
  }catch(e){ console.error('그림 저장 실패', e); alert(t('month.saveFail')); }
}

