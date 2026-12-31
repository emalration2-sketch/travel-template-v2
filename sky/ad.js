/* 광고로 창 열기: 쉬어 간 날의 창을, 스스로 고른 광고 한 편을 끝까지 보고 연다. 하루 세 번까지.
   AD.unit 에 구글 광고 관리자(Google Ad Manager)의 보상형 광고 단위 경로('/번호/이름')를 넣으면 구글 광고가 먼저 나온다.
   비어 있거나 틀 광고가 없으면 우리 광고(픽셀룸 소개)를 보여 준다. 이때는 바깥으로 아무것도 보내지 않는다. */
const AD = { unit: '', perDay: 3, seconds: 5, src: 'https://securepubads.g.doubleclick.net/tag/js/gpt.js' };
let adTarget = null, houseEnd = null, houseTick = 0;
const adLeft = () => { const a = daily && daily.ad; return a && a.d === todayLocalStr() ? Math.max(0, AD.perDay - a.n) : AD.perDay; };
// 쉬어 간 날: 처음 쓴 날부터 어제까지 비어 있는 날
const adDayOk = k => !!daily && !daily.days[k] && k < todayLocalStr() && k >= (daily.start || todayLocalStr());

function openAd(day){ // '2026-12-25'
  if(stopped('ad') || !adDayOk(day)) return;
  adTarget = day; const left = adLeft();
  v2ModalOpen('', `<button class="v2-btn-ghost" data-action="v2modal-close">${t('common.close')}</button>${left ? `<button class="v2-btn-solid" data-action="ad-go">${t('month.fill')}</button>` : ''}`);
  document.getElementById('v2ModalBody').innerHTML = `<div class="day-pop"><div class="ad-ask"><span class="daily-port big"><i class="shade"></i></span>${kuriMini(left ? 'open' : 'sleep')}</div><h3>${escapeHTML(t('ad.day', { d: dateText(day) }))}</h3><p>${left ? escapeHTML(thingSay(dayGift(day), 'ad.whyCity', 'ad.whyDay', 'ad.why')) : t('ad.over')}</p>${left ? `<small>${t('ad.left', { n: left })}</small>` : ''}</div>`;
}
async function goAd(){
  const target = adTarget, btn = document.querySelector('[data-action="ad-go"]'); if(!target || !btn || btn.disabled || !adLeft()) return;
  if(stopped('ad')) return;
  btn.disabled = true; btn.textContent = t('ad.wait');
  let seen = AD.unit ? await googleAd() : null;
  if(document.getElementById('v2Modal').hidden && seen === null) return;   // 기다리다 닫았으면 그만둔다
  v2ModalClose();
  if(seen === null) seen = await houseAd();
  if(seen) adGive(target);
}
function adGive(day){
  const today = todayLocalStr();
  if(!daily || !adLeft() || !adDayOk(day)) return;
  daily.ad = { d: today, n: AD.perDay - adLeft() + 1 };
  putDay(day, { q: 0, s: dayGift(day), t: '', a: true }); dailyKeep(); renderSky(); dailySend(); openMonthDay(day);
  document.querySelector('#v2ModalBody .day-pop').classList.add('just');
}

/* 우리 광고: 몇 초 뒤에 채우기 단추가 나온다 */
function houseAd(){
  const box = document.createElement('div'); let left = AD.seconds;
  box.id = 'adView'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', t('ad.tag'));
  box.innerHTML = `<div class="ad-top"><span>${t('ad.tag')}</span><button data-action="ad-quit">${t('ad.quit')}</button></div>
    <div class="ad-mid"><div class="ad-logo" aria-hidden="true"></div><h2>${t('ad.house')}</h2><p>${t('ad.houseSub')}</p><a href="https://pixelroom.co.kr/" target="_blank" rel="noopener">${t('ad.visit')}</a></div>
    <div class="ad-low"><p id="adSec">${t('ad.sec', { n: left })}</p><button class="glow-btn" data-action="ad-done" hidden>${t('ad.open')}</button></div>`;
  document.body.appendChild(box);
  const logo = window.PixelRoomLogo && PixelRoomLogo.mount(box.querySelector('.ad-logo'), 'orbit');
  box.querySelector('[data-action="ad-quit"]').focus();
  houseTick = setInterval(() => {
    left--; const sec = document.getElementById('adSec'); if(!sec) return;
    if(left > 0) sec.textContent = t('ad.sec', { n: left });
    else { clearInterval(houseTick); sec.hidden = true; box.querySelector('[data-action="ad-done"]').hidden = false; }
  }, 1000);
  return new Promise(ok => { houseEnd = seen => { clearInterval(houseTick); houseEnd = null; if(logo && logo.destroy) logo.destroy(); box.remove(); ok(seen); }; });
}
function endHouseAd(seen){ if(houseEnd) houseEnd(seen); }
document.addEventListener('keydown', e => { if(e.key === 'Escape') endHouseAd(false); });

/* 구글 보상형 광고. 끝까지 봤으면 true, 중간에 닫았으면 false, 틀 광고가 없으면 null */
function googleAd(){
  return new Promise(ok => {
    const g = window.googletag = window.googletag || { cmd: [] }; let slot = null, won = false, over = false, wait = 0;
    const end = v => { if(over) return; over = true; clearTimeout(wait); try{ if(slot) g.destroySlots([slot]); }catch(e){} ok(v); };
    wait = setTimeout(() => end(null), 8000);
    if(!g.apiReady && !document.querySelector('script[src="' + AD.src + '"]')){
      const s = document.createElement('script'); s.src = AD.src; s.async = true; s.onerror = () => { s.remove(); end(null); }; document.head.appendChild(s);
    }
    g.cmd.push(() => {
      if(over) return;
      slot = g.defineOutOfPageSlot(AD.unit, g.enums.OutOfPageFormat.REWARDED); if(!slot) return end(null);
      const pub = g.pubads(), on = (k, f) => pub.addEventListener(k, e => { if(e.slot === slot && !over) f(e); });
      pub.setPrivacySettings({ nonPersonalizedAds: true });   // 맞춤 광고는 쓰지 않는다
      on('rewardedSlotReady', e => { clearTimeout(wait); if(document.getElementById('v2Modal').hidden) return end(null); v2ModalClose(); e.makeRewardedVisible(); });
      on('rewardedSlotGranted', () => { won = true; });
      on('rewardedSlotClosed', () => end(won));
      on('slotRenderEnded', e => { if(e.isEmpty) end(null); });
      slot.addService(pub); g.enableServices(); g.display(slot);
    });
  });
}
