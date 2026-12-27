/* 픽셀룸 스토어: 창가의 풍경을 마그넷으로 파는 바깥 가게.
   STORE.url 에 가게 주소를 넣으면 앱의 스토어 버튼이 모두 그리로 이어진다. 비어 있는 동안에는 준비 중이라고 알리고 홈페이지를 보여 준다. */
const STORE = { url: '', home: 'https://pixelroom.co.kr/' };
function openStore(){
  const got = (daily && daily.got || []).slice(-3).reverse(), show = [...got, ...[0, 45, 88, 53].filter(s => !got.includes(s))].slice(0, 3), on = !!STORE.url;
  openSheet(`<h3 class="pop-h">${t('store.title')}</h3><div class="store-pics">${show.map(s => stickerImg(s, 'pane', '')).join('')}</div>
    <p class="pop-p">${t(on ? 'store.open' : 'store.soon')}</p>`,
    `${closeBtn()}<a class="v2-btn-solid" href="${escapeAttr(STORE.url || STORE.home)}" target="_blank" rel="noopener">${t(on ? 'store.go' : 'store.home')}</a>`);
}
const storePart = () => `<section class="store-part"><div class="v2-wrap"><h2>${t('store.part')}</h2><p class="pane-tip">${t('store.tip')}</p><button class="line-btn" data-action="open-store">${t('store.title')}</button></div></section>`;
