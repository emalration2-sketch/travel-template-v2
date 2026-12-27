/* 창가의 도시: 옆으로 밀어 넘겨 보고, 문구를 눌러 다음 이야기를 읽고, '이 도시 더 보기'에서 여행으로 이어 간다. */
let winBack = [];   // 방금까지 본 도시들. 오른쪽으로 밀면 되돌아간다
function cityNext(){ winBack.push(winCity.id); if(winBack.length > 20) winBack.shift(); renderWindow('next'); }
function cityPrev(){
  const c = CITIES.find(x => x.id === winBack[winBack.length - 1]); if(!c) return cityNext();
  winBack.pop(); winCity = c; winTurn = storyTurn(c.id); drawWindow(); cityTurned();
}
function sayNext(){
  const el = document.getElementById('winSay'); winTurn = storyTurn(winCity.id); drawWindow();
  el.classList.remove('turn'); void el.offsetWidth; el.classList.add('turn');
}
(() => { // 옆으로 민 것만 본다. 위아래로 내릴 때, 적는 칸 위, 화면 맨 끝(뒤로 가기)에서는 가만히
  const el = document.getElementById('paneHome'); let from = null;
  el.addEventListener('touchstart', e => { const p = e.touches[0]; from = e.touches.length === 1 && !e.target.closest('input, textarea') && p.clientX > 24 && p.clientX < innerWidth - 24 ? [p.clientX, p.clientY] : null; }, { passive: true });
  el.addEventListener('touchend', e => {
    if(!from) return;
    const p = e.changedTouches[0], dx = p.clientX - from[0], dy = Math.abs(p.clientY - from[1]); from = null;
    if(Math.abs(dx) > 56 && Math.abs(dx) > dy * 1.8) dx < 0 ? cityNext() : cityPrev();
  }, { passive: true });
  el.addEventListener('touchcancel', () => { from = null; });
})();

/* 곧 있는 날: 오늘부터 백이십 일 안에 시작하는 특별한 날 두 개. { k: 시작하는 날, say } */
function daysSoon(c, now){
  const b = storyBook(c.id), rules = Object.keys(b).filter(k => /\d/.test(k)), out = [], done = new Set();
  for(let i = 0; i <= 120 && out.length < 2; i++){
    const at = new Date(+now + i * DAY_MS);
    rules.forEach(r => { if(!done.has(r) && festOn(r, c, at)){ done.add(r); out.push({ k: cityDate(c, at), on: !i, say: L4(b[r][0]) }); } });
  }
  return out.slice(0, 2);
}
function openCity(c = winCity){
  const now = new Date(), p = L4(c.name), soon = daysSoon(c, now), b = storyBook(c.id);
  const mine = trips.find(tr => (placeOf(tr.title) || {}).c === c && tripWhen(tr).state !== 'after');
  openSheet(`<div class="sheet-top">${paneImg(cityPic(c.id, themeNow()), 'big')}<div><h3 class="pop-h">${escapeHTML(p)}</h3><p class="pop-p">${t('pick.now', { c: clockText(cityClock(c, now)) })}</p></div></div>
    <h4>${t('city.what')}</h4><ul class="tale">${b.any.slice(0, 4).map(x => `<li>${escapeHTML(L4(x))}</li>`).join('')}</ul>
    ${soon.length ? `<h4>${t('city.soon')}</h4><ul class="tale soon">${soon.map(x => `<li><b>${escapeHTML(x.on ? t('month.today') : dateText(x.k))}</b>${escapeHTML(x.say)}</li>`).join('')}</ul>` : ''}
    <p class="pop-p city-how">${t(mine ? 'city.mine' : 'city.how', { p: escapeHTML(p), t: escapeHTML(mine ? mine.title : '') })}</p>`,
    closeBtn() + (mine ? openTripBtn(mine) : `<button class="v2-btn-solid" data-action="new-trip" data-city="${c.id}">${t('pick.make', { p: escapeHTML(p) })}</button>`));
}
