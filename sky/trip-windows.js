/* 여행 창 모음: 여행하는 날에 채운 하루 한 칸(daily.days)을 모아 그림 한 장으로 만든다.
   내 기록만 쓴다. 적은 글은 넣을지 고를 수 있다. */
const tripSpan = tr => { // 여행한 날들. 아직 안 떠났거나 날짜가 없으면 빈 목록
  if(!isDate(tr.startDate) || tr.startDate > todayLocalStr()) return [];
  const end = isDate(tr.endDate) && tr.endDate > tr.startDate ? tr.endDate : tr.startDate, n = Math.min(dayDiff(tr.startDate, end) + 1, 120);
  return [...Array(n)].map((_, i) => new Date(Date.parse(tr.startDate + 'T12:00:00Z') + i * DAY_MS).toISOString().slice(0, 10));
};
const tripFilled = tr => daily ? tripSpan(tr).filter(k => daily.days[k]) : [];
const tripYears = tr => tripSpan(tr).length ? [...new Set([tr.startDate.slice(0, 4), (tr.endDate || tr.startDate).slice(0, 4)])] : [];
function twinPart(){ // 수집품 안의 한 칸
  const been = trips.filter(tr => tripSpan(tr).length).sort((a, b) => a.startDate < b.startDate ? 1 : -1);
  been.forEach(tr => tripYears(tr).forEach(dailyLoadYear));
  const list = been.map(tr => ({ tr, n: tripSpan(tr).length, k: tripFilled(tr).length })).filter(x => x.k);
  return `<section class="twin"><div class="v2-wrap"><h2>${t('twin.title')}</h2><p class="pane-tip">${t(list.length ? 'twin.tip' : 'twin.none')}</p>
    ${list.length ? `<div class="trip-pick">${list.map(({ tr, n, k }) => `<button class="twin-row" data-action="twin-open" data-trip-id="${escapeAttr(tr.id)}">${tripImg(tr)}<span><b>${escapeHTML(tr.title || t('mypage.trip.untitled'))}</b>${t('twin.count', { n, k })}</span></button>`).join('')}</div>` : ''}</div></section>`;
}
const openTripMeta = () => Object.assign({ id: currentTripId }, deriveTripMeta(state));
function paintTwinBtn(){ // 여행 화면 맨 아래
  const b = document.getElementById('twinBtn'); if(!b || !currentTripId) return;
  const tr = openTripMeta(); tripYears(tr).forEach(dailyLoadYear);
  b.hidden = !tripFilled(tr).length;
}

/* ---------- 그림 만들기 (너비 1080) ---------- */
function wrapText(g, text, width, max){ // 낱말에서 끊고, 낱말 하나가 너무 길면 글자에서 끊는다. 넘치면 말줄임
  const out = []; let line = '';
  const push = () => { if(line.trim()) out.push(line.trim()); line = ''; };
  for(const word of String(text).split(/(\s+)/)){
    if(g.measureText(line + word).width <= width){ line += word; continue; }
    push();
    for(const ch of word){ if(g.measureText(line + ch).width > width) push(); line += ch; }
  }
  push();
  if(out.length > max){ out.length = max; let s = out[max - 1]; while(s && g.measureText(s + '…').width > width) s = s.slice(0, -1); out[max - 1] = s + '…'; }
  return out;
}
async function tripPicture(tr, words){
  const W = 1080, days = tripFilled(tr).map(k => ({ k, e: daily.days[k] })), title = tr.title || t('mypage.trip.untitled'), dates = dateRangeText(tr.startDate, tr.endDate);
  const css = getComputedStyle(document.documentElement), v = n => css.getPropertyValue(n).trim(), disp = v('--display'), body = v('--body'), src = tripPic(tr.title, tr.id);
  const all = title + dates + days.map(x => dateText(x.k) + (x.e.t || '')).join('');
  await Promise.all([document.fonts.load('400 80px ' + disp, title), document.fonts.load('400 30px ' + body, all)]).catch(() => {});
  const imgs = {}; await Promise.all([...new Set(days.map(x => x.e.s))].map(async s => { imgs[s] = await loadImg(stickerSrc(s)); }));
  const sky = await loadImg(src), c = document.createElement('canvas'), g = c.getContext('2d');
  const cols = days.length === 1 ? 1 : days.length === 2 || days.length === 4 ? 2 : 3, w = [0, 380, 320, 248][cols], h = Math.round(w * 1.195), cell = (W - 120) / cols;
  g.font = '400 76px ' + disp; const head = wrapText(g, title, W - 160, 2), top = 470 + (head.length - 1) * 92;
  g.font = '400 30px ' + body;
  const rows = []; days.forEach((x, i) => { const r = Math.floor(i / cols); (rows[r] = rows[r] || []).push({ ...x, say: words && x.e.t ? wrapText(g, x.e.t, Math.min(cell - 34, 460), 4) : [] }); });
  const tall = r => h + 62 + Math.max(...r.map(x => x.say.length)) * 42 + 54;
  c.width = W; c.height = top + 84 + rows.reduce((n, r) => n + tall(r), 0) + 70;
  const bg = g.createLinearGradient(0, 0, W * .3, c.height); bg.addColorStop(0, v('--paper')); bg.addColorStop(1, v('--paper-2')); g.fillStyle = bg; g.fillRect(0, 0, W, c.height);
  // 위: 그 도시의 하늘. 여행 화면의 머리와 같은 그림
  const sw = sky.width, sh = Math.min(sky.height, sw * top / W); g.drawImage(sky, 0, (sky.height - sh) * (src.includes('/city/') ? .5 : .56), sw, sh, 0, 0, W, top);
  const night = v('--night-rgb') || '16,26,44', veil = g.createLinearGradient(0, 0, 0, top); veil.addColorStop(0, `rgba(${night},.12)`); veil.addColorStop(.45, `rgba(${night},.3)`); veil.addColorStop(1, `rgba(${night},.86)`); g.fillStyle = veil; g.fillRect(0, 0, W, top);
  g.textAlign = 'center'; g.fillStyle = '#fff';
  g.font = '400 76px ' + disp; head.forEach((s, i) => g.fillText(s, W / 2, top - 124 - (head.length - 1 - i) * 92));
  g.font = '400 34px ' + body; g.fillText(dates, W / 2, top - 56);
  const box = (x, y, bw, bh, r) => { g.beginPath(); if(g.roundRect) g.roundRect(x, y, bw, bh, r); else g.rect(x, y, bw, bh); };
  let y = top + 84;
  rows.forEach(r => {
    r.forEach((x, i) => {
      const mid = W / 2 + (i - (r.length - 1) / 2) * cell, px = mid - w / 2;
      g.save(); g.shadowColor = `rgba(${night},.28)`; g.shadowBlur = 34; g.shadowOffsetY = 16; g.fillStyle = v('--port') || '#fff'; box(px - 11, y - 11, w + 22, h + 22, w * .44); g.fill(); g.restore();
      g.save(); box(px, y, w, h, w * .4); g.clip(); g.drawImage(imgs[x.e.s], 0, 16, 200, 239, px, y, w, h); g.restore();
      g.fillStyle = v('--ink-soft'); g.font = '400 27px ' + body; g.fillText(new Date(x.k + 'T12:00:00').toLocaleDateString(LOCALE(), { month: 'long', day: 'numeric', weekday: 'short' }), mid, y + h + 54);
      g.fillStyle = v('--ink'); g.font = '400 30px ' + body; x.say.forEach((s, j) => g.fillText(s, mid, y + h + 100 + j * 42));
    });
    y += tall(r);
  });
  g.fillStyle = v('--ink-soft'); g.font = '400 28px ' + body; g.textAlign = 'right'; g.fillText('Travel Template by. pixel room', W - 64, c.height - 40);
  return new Promise(ok => c.toBlob(ok, 'image/png'));
}

/* ---------- 보고 저장하기 ---------- */
let twin = null;   // { tr, blob, url }
async function openTwin(id){
  const tr = !id || id === currentTripId ? openTripMeta() : trips.find(x => x.id === id); if(!tr || !daily) return;
  await Promise.all(tripYears(tr).map(dailyLoadYear));
  if(!tripFilled(tr).length){ showToast(t('twin.none')); return; }
  twinDrop(); twin = { tr };
  const said = tripFilled(tr).some(k => daily.days[k].t);
  openSheet(`<h3 class="pop-h">${t('twin.title')}</h3><div class="twin-pic"><img id="twinPic" alt=""></div>${said ? `<label class="twin-opt"><input type="checkbox" id="twinWords" checked> <span>${t('twin.words')}</span></label>` : ''}`,
    `${closeBtn()}<button class="v2-btn-solid" data-action="twin-save">${t('twin.save')}</button>`);
  await paintTwin();
}
function twinDrop(){ if(twin && twin.url) URL.revokeObjectURL(twin.url); twin = null; }
async function paintTwin(){
  const now = twin, opt = document.getElementById('twinWords'), words = !!opt && opt.checked; if(!now) return;
  try{
    const blob = await tripPicture(now.tr, words), img = document.getElementById('twinPic'); if(twin !== now || !img) return;
    if(now.url) URL.revokeObjectURL(now.url);
    now.blob = blob; now.url = URL.createObjectURL(blob); img.src = now.url;
    img.alt = [now.tr.title, ...tripFilled(now.tr).map(k => dateText(k) + (words && daily.days[k].t ? ' ' + daily.days[k].t : ''))].filter(Boolean).join(', ');
  }catch(e){ console.error('여행 창 모음 그리기 실패', e); alert(t('month.saveFail')); }
}
async function saveTwin(){
  if(!twin || !twin.blob) return;
  await savePicture(twin.blob, ((twin.tr.title || 'travel-template') + ' ' + twin.tr.startDate).replace(/[\\/:*?"<>|]+/g, ' ').trim() + '.png');
}
