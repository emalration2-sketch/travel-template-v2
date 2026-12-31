/* 급한 버그 대응. 다른 파일보다 먼저 실행한다.
   1) 기능 끄기와 최소 버전: 서버의 app/status 문서를 보고 막고 알려 준다. 막는 일은 firestore.rules 도 같은 문서로 한 번 더 한다.
        switches.{이름} = { name, note, on, message, at, by, why }   이름: edit create join attach asks daily ad
        versions.{web|android|ios} = { name, min, latest }           latest: 그 종류에서 실제로 받을 수 있는 버전
      문서가 없거나 읽지 못하거나 모양이 틀리면 막지 않는다. 읽은 적이 있으면 마지막으로 읽은 값을 쓴다.
      스위치는 끄는 데만 쓴다. 숨겨 둔 기능을 나중에 켜는 데 쓰지 않는다.
   2) 새 버전 안내  3) 오류 기록  4) 앱이 안 켜질 때의 안내  5) 문의하기  6) 저장 못 한 내용이 있을 때의 로그아웃 */

// 배포할 때마다 올린다: npm run bump 1.2.0  (sw.js 와 index.html 의 번호도 같이 바뀐다. 다르면 tests/guard.spec.js 가 실패한다)
const APP_VERSION = '1.1.0';
const HELP_MAIL = 'hello@pixelroom.co.kr';
// 스토어 앱이 화면을 앱 안에 담고 있어서 새로고침으로는 바뀌지 않을 때만 적는다. 비어 있으면 새로고침한다.
const APP_LINK = { android: '', ios: '' };
const APP_OS = (() => {
  try{
    const cap = window.Capacitor && window.Capacitor.getPlatform && window.Capacitor.getPlatform();
    if(cap === 'ios' || cap === 'android') return cap;
    // 안드로이드 앱(TWA)은 크롬이 웹을 그대로 띄운다. 처음 열 때만 표시가 있어서 적어 둔다.
    if(/^android-app:/.test(document.referrer) || new URLSearchParams(location.search).get('source') === 'android') sessionStorage.setItem('ttv2-os', 'android');
    return sessionStorage.getItem('ttv2-os') || 'web';
  }catch(e){ return 'web'; }
})();
// 앱 코드가 멈춰도 오류를 보낼 수 있게 여기 둔다. 공개되는 값이고, 지키는 일은 firestore.rules 와 App Check 가 한다.
const firebaseConfig = {
  apiKey: "AIzaSyAVmA5gf2m3HdeUOodgVwP0LnApfRKvu-I",
  authDomain: "travel-template-9ccfc.firebaseapp.com",
  projectId: "travel-template-9ccfc",
  storageBucket: "travel-template-9ccfc.firebasestorage.app",
  messagingSenderId: "767720403435",
  appId: "1:767720403435:web:84877d0b03f4cea39b69ae",
  measurementId: "G-6DKS04J40Y"
};
const isMap = v => !!v && typeof v === 'object' && !Array.isArray(v);
const verNo = v => { const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(v || ''); return m ? +m[1] * 1e6 + +m[2] * 1e3 + +m[3] : 0; };

// 구글 분석은 보내는 것마다 화면 주소를 붙인다. 초대 링크에는 여행 번호와 초대 코드가 있어서, 그 둘을 뗀 주소를 쓰게 한다.
(function(){
  const url = new URL(location.href); ['join', 'code'].forEach(k => url.searchParams.delete(k));
  window.dataLayer = window.dataLayer || [];
  (function(){ window.dataLayer.push(arguments); })('set', { page_location: url.href });
})();

/* ---------- 오류 기록 ----------
   구글 분석에 app_error 로 보낸다(서버에 따로 쌓지 않아 비용이 없다). 보낼 수 없으면 기기에 두었다가 다음에 보낸다.
   여행 번호, 적은 글, 메일 주소는 지우고 보낸다. */
const ERR_LS = 'ttv2-errors', ERR_MAX = 5, errDone = new Set();
let booted = false;
const errList = () => { try{ const v = JSON.parse(localStorage.getItem(ERR_LS)); return Array.isArray(v) ? v : []; }catch(e){ return []; } };
const errKeep = v => { try{ if(v.length) localStorage.setItem(ERR_LS, JSON.stringify(v.slice(-ERR_MAX))); else localStorage.removeItem(ERR_LS); }catch(e){} };
const scrub = s => String(s == null ? '' : s)
  .replace(/\b(trips|users|suspended|att|by|daily)\/[^\s\/"']+/g, '$1/-')
  .replace(/[^\s@"'<>]+@[^\s@"'<>]+/g, '(메일)')
  .replace(/([a-z]+:\/\/[^\s?#"']+)[?#][^\s"']*/gi, '$1')
  .replace(/"[^"]*"|“[^”]*”|'[^']*'|‘[^’]*’|`[^`]*`/g, '"-"');
const errPlace = e => { const m = /\/([\w.-]*\.js|index\.html|)(?:\?[^:\s)]*)?:(\d+)(?::\d+)?\)?\s*(?:\n|$)/.exec((e && e.stack) || ''); return m ? (m[1] || 'index.html') + ':' + m[2] : ''; };
function logErr(where, e, src){
  try{
    const code = e && e.code ? String(e.code) : '', raw = (e && e.message) || String(e || '');
    if(booted && (navigator.onLine === false || /unavailable|network-request-failed|timeout/.test(code) || /\boffline\b|failed to fetch|network ?error|load failed/i.test(raw))) return;   // 인터넷이 끊겨 생긴 일
    const row = { where, msg: scrub((code && !raw.includes(code) ? code + ' ' : '') + raw).slice(0, 100), src: (src || errPlace(e)).slice(0, 100), app_ver: APP_VERSION, app_os: APP_OS, boot: booted ? 0 : 1 };
    const key = row.where + row.msg + row.src;
    if(errDone.has(key) || errDone.size >= ERR_MAX) return;
    errDone.add(key);
    errKeep([...errList(), row]);
    errSend();
  }catch(x){}
}
function errSend(){
  const list = errList(); if(!list.length) return;
  let ga = null; try{ ga = firebase.analytics(); }catch(e){}
  if(!ga) return;
  try{ list.forEach(row => ga.logEvent('app_error', row)); errKeep([]); }catch(e){}
}
window.addEventListener('error', e => {
  const el = e.target;
  if(el && el !== window){   // 파일을 못 받음. 앱을 이루는 우리 파일만(인터넷이 끊긴 때는 빼고)
    if(el.tagName === 'SCRIPT' && !booted && navigator.onLine !== false && (el.src || '').startsWith(location.origin)) logErr('파일', new Error('load'), (el.src || '').split('/').pop().split('?')[0]);
    return;
  }
  const file = e.filename || '';
  if((file && !file.startsWith(location.origin)) || (!file && !e.error) || /ResizeObserver loop/.test(e.message || '')) return;   // 확장 프로그램 등 남의 코드
  logErr('화면', e.error || new Error(e.message), file.split('/').pop().split('?')[0].replace(/^$/, 'index.html') + ':' + (e.lineno || 0));
}, true);
window.addEventListener('unhandledrejection', e => logErr('약속', e.reason));

/* ---------- 앱이 안 켜질 때 ---------- 다른 파일이 멈춰도 나와야 하므로 글과 모양을 여기 둔다. */
const BOOT_SAY = {
  ko: ['앱을 열지 못했어요', '인터넷 연결을 확인한 뒤 새로고침해 주세요. 서버에 저장된 여행은 그대로 있어요.', '새로고침', '계속 열리지 않으면 알려 주세요.'],
  en: ['The app couldn’t open', 'Check your internet connection and refresh. Trips saved on the server are safe.', 'Refresh', 'If it still won’t open, please tell us.'],
  ja: ['アプリを開けませんでした', 'インターネット接続を確認して、再読み込みしてください。サーバーに保存した旅行はそのまま残っています。', '再読み込み', '何度試しても開かないときは、お知らせください。'],
  zh: ['应用未能打开', '请检查网络连接后刷新。已保存在服务器上的行程不会丢失。', '刷新', '如果仍然无法打开，请告诉我们。'],
};
function bootFail(){
  if(document.getElementById('bootFail')) return;
  const say = BOOT_SAY[document.documentElement.lang] || BOOT_SAY.en, box = document.createElement('div');
  box.id = 'bootFail'; box.setAttribute('role', 'alert');
  box.innerHTML = `<div><h1>${say[0]}</h1><p>${say[1]}</p><button type="button">${say[2]}</button><p class="bf-help">${say[3]}<br><a href="mailto:${HELP_MAIL}?subject=${encodeURIComponent('Travel Template v' + APP_VERSION)}">${HELP_MAIL}</a></p></div>`;
  box.querySelector('button').onclick = () => location.reload();
  document.body.appendChild(box);
}
document.addEventListener('DOMContentLoaded', () => {
  if(booted) return;
  bootFail();
  // 앱 코드가 구글 분석을 켜기 전에 멈췄으니 여기서 켜서 보낸다. 못 보내면 기기에 남아 다음에 간다.
  try{ if(!firebase.apps.length) firebase.initializeApp(firebaseConfig); }catch(e){}
  errSend();
});

/* ---------- 기능 끄기와 최소 버전 ---------- */
const STATUS_LS = 'ttv2-status', STATUS_WAIT = 1500;
let appStatus = {}, statusUnsub = null, statusSeen = '', barClosed = '', freshVer = '';
const statusPart = (key, id) => { const all = isMap(appStatus) && appStatus[key], one = isMap(all) && all[id]; return isMap(one) ? one : {}; };
const isOff = k => statusPart('switches', k).on === false;
const tooOld = () => verNo(APP_VERSION) < verNo(statusPart('versions', APP_OS).min);
const newerOut = () => Math.max(verNo(statusPart('versions', APP_OS).latest), verNo(freshVer)) > verNo(APP_VERSION);
const stopKey = () => tooOld() ? 'old' : isOff('edit') ? 'edit' : '';
const editStop = () => !!suspension || !!stopKey();
const appStamp = () => ({ os: APP_OS, v: APP_VERSION, at: firebase.firestore.FieldValue.serverTimestamp() });   // 여행 내용을 저장할 때마다 같이 보낸다

// 로그인하면 문서를 지켜본다. 처음에 한 번 읽고, 그 뒤에는 바뀔 때만 읽는다. 첫 답을 잠깐 기다리되 늦으면 그냥 연다.
function watchStatus(){
  unwatchStatus();
  try{ appStatus = JSON.parse(localStorage.getItem(STATUS_LS)) || {}; }catch(e){ appStatus = {}; }
  statusSeen = '';
  return new Promise(done => {
    const go = first => { paintStop(first); done(); };
    setTimeout(done, STATUS_WAIT);
    let first = true;
    try{
      statusUnsub = fbDb.collection('app').doc('status').onSnapshot(s => {
        if(!s.exists && s.metadata && s.metadata.fromCache) return;   // 없는 것이 아니라 아직 모르는 것
        appStatus = (s.exists && s.data()) || {};
        try{ localStorage.setItem(STATUS_LS, JSON.stringify(appStatus)); }catch(e){}
        go(first); first = false;
      }, e => { console.error('기능 상태 읽기 실패(마지막으로 읽은 값 사용)', e); statusUnsub = null; go(first); first = false; });
    }catch(e){ console.error('기능 상태 읽기 실패(마지막으로 읽은 값 사용)', e); go(true); }
  });
}
function unwatchStatus(){ if(statusUnsub) statusUnsub(); statusUnsub = null; }

function paintStop(first){ // 막힌 것이 바뀌었을 때: 띠, 수정 단추, 지금 고치던 화면
  const now = stopKey(), was = statusSeen;
  statusSeen = now;
  paintStopBar(); paintEditLock();
  if(now && currentScreen === 'editor' && currentMode === 'edit') setMode('view');
  const busy = !document.getElementById('v2Modal').hidden || document.getElementById('modalOverlay').style.display === 'flex';   // 적던 창을 덮지 않는다
  if(now && now !== was && !busy && (now === 'old' || !first)) showStop(now);
  if(was && !now) forceFlush().catch(e => console.error('다시 켠 뒤 저장 실패', e));
  if(!isOff('daily') && dailyPending()) dailySend();
}
function stopSay(k){ // 따로 적어 둔 안내가 있으면 그것. 한국어로만 적혀 있으면 다른 언어 화면에는 기본 안내
  const m = statusPart('switches', k).message, own = isMap(m) ? m[curLang] : curLang === 'ko' ? m : '';
  return typeof own === 'string' && own.trim() ? own.trim() : t('stop.' + k);
}
function showStop(k){
  if(k !== 'old'){ v2ModalOpen(stopSay(k), `<button class="v2-btn-solid" data-action="v2modal-close">${t('common.confirm')}</button>`); return; }
  v2ModalOpen(t(APP_LINK[APP_OS] ? 'old.store' : 'old.web'), closeBtn() + refreshBtn('v2-btn-solid'));
}
const refreshBtn = cls => `<button class="${cls}" data-action="app-refresh">${t(APP_LINK[APP_OS] ? 'new.store' : 'new.refresh')}</button>`;
// 그 기능이 막혀 있으면 까닭을 보여 주고 true. 새로 쓰는 일을 시작하는 자리에서 부른다.
function stopped(k){
  if(suspension && k !== 'daily' && k !== 'ad'){ showSuspendedModal(); return true; }
  const why = tooOld() ? 'old' : isOff(k) ? k : isOff('edit') && (k === 'create' || k === 'attach') ? 'edit' : '';
  if(why) showStop(why);
  return !!why;
}
function paintStopBar(){ // 맨 위의 띠 하나: 오래된 버전 > 수정 멈춤 > 새 버전
  const bar = document.getElementById('stopBar'), on = !!currentUser;
  const kind = on && stopKey() || (newerOut() && barClosed !== 'new' ? 'new' : '');
  bar.hidden = !kind;
  if(!kind) return;
  bar.innerHTML = `<span>${t('bar.' + kind)}</span>` + (kind === 'edit' ? `<button data-action="stop-why">${t('bar.why')}</button>` : refreshBtn(''))
    + (kind === 'new' ? `<button class="bar-x" data-action="bar-close" aria-label="${t('common.close')}">✕</button>` : '');
}

/* ---------- 새 버전 ---------- */
// 화면을 켜 둔 채로 새 버전이 배포되면 서비스 워커가 바뀐다. 저장된 앱의 이름(tt-shell-1.2.0)에서 번호를 읽어 견준다.
const shellVersion = names => { const v = names.map(n => (/^tt-shell-(\d+\.\d+\.\d+)$/.exec(n) || [])[1] || '').sort((a, b) => verNo(b) - verNo(a))[0]; return v || ''; };
function watchVersion(reg){
  let last = Date.now();
  const look = () => caches.keys().then(names => { freshVer = shellVersion(names); paintStopBar(); }).catch(() => {});
  look();
  navigator.serviceWorker.addEventListener('controllerchange', look);
  document.addEventListener('visibilitychange', () => {   // 오래 켜 두었다가 돌아오면 새 버전이 있는지 본다
    if(document.visibilityState !== 'visible') return;
    look();
    if(Date.now() - last < 30 * 60000) return;
    last = Date.now(); reg.update().catch(() => {});
  });
}
async function refreshApp(){
  try{ await Promise.race([forceFlush(), new Promise(r => setTimeout(r, 3000))]); }catch(e){}
  if(APP_LINK[APP_OS]) window.open(APP_LINK[APP_OS], '_blank', 'noopener'); else location.reload();
}

/* ---------- 문의하기 ---------- */
function openHelp(){
  openSheet(`<h3 class="pop-h">${t('help.title')}</h3><p class="pop-p">${t('help.text')}</p><p class="help-mail">${HELP_MAIL}</p><button class="line-btn" data-action="help-copy">${t('help.copy')}</button>`,
    `${closeBtn()}<a class="v2-btn-solid" href="mailto:${HELP_MAIL}?subject=${encodeURIComponent(`Travel Template (v${APP_VERSION}, ${APP_OS})`)}">${t('help.write')}</a>`);
}
function copyHelp(){
  if(!navigator.clipboard) return showToast(HELP_MAIL);
  navigator.clipboard.writeText(HELP_MAIL).then(() => showToast(t('help.copied'))).catch(() => showToast(HELP_MAIL));
}

/* ---------- 로그아웃 ---------- 기기에 남은 내용을 지우기 전에 한 번 더 저장해 보고, 남은 것이 있으면 묻는다. */
const LOGOUT_WAIT = 4000;
function unsavedNames(){ // 아직 서버에 닿지 않은 것의 이름
  const c = cacheRead(), ids = new Set([...Object.keys(unsavedLoad()), ...Object.keys(todos)]);
  if(sending && !sending.gone) ids.add(sending.tid);
  if(c && c.dirty && c.tripId) ids.add(c.tripId);
  const names = [...ids].map(id => { let own = ''; try{ own = JSON.parse(c && c.tripId === id ? c.data : unsavedLoad()[id]).title; }catch(e){} return own || (trips.find(x => x.id === id) || {}).title || t('mypage.trip.untitled'); });
  return dailyPending() ? [...names, t('out.daily')] : names;
}
async function askLogout(){
  if(unsavedNames().length) await withBusy(Promise.race([Promise.allSettled([forceFlush(), dailySend()]), new Promise(r => setTimeout(r, LOGOUT_WAIT))]));
  const left = unsavedNames();
  if(!left.length) return logoutUser();
  // 저장하지 못한 까닭에 따라 할 일이 다르다. 정지된 계정은 다시 저장할 길이 없어서 적지 않는다.
  const tip = suspension ? '' : t('out.tip' + (stopKey() || (left.length === 1 && dailyPending() ? 'Daily' : '')));
  v2ModalOpen('', `<button class="v2-btn-ghost" data-action="v2modal-close">${t('common.cancel')}</button><button class="v2-btn-danger" data-action="logout-anyway">${t('out.go')}</button>`);
  document.getElementById('v2ModalBody').innerHTML = `<h3 class="pop-h">${t('out.title')}</h3><p class="pop-p">${t('out.text')}</p><ul class="out-list">${left.map(x => `<li>${escapeHTML(x)}</li>`).join('')}</ul>${tip && `<p class="pop-p">${tip}</p>`}`;
}

document.addEventListener('click', e => {
  const b = e.target.closest('[data-action]'), a = b && b.dataset.action;
  if(a === 'stop-why') showStop(stopKey());
  else if(a === 'app-refresh') refreshApp();
  else if(a === 'bar-close'){ barClosed = 'new'; paintStopBar(); }
  else if(a === 'help') openHelp();
  else if(a === 'help-copy') copyHelp();
  else if(a === 'logout') askLogout();
  else if(a === 'logout-anyway'){ v2ModalClose(); logoutUser(); }
});
