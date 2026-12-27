/* 창가: 지금 거기는(도시 하늘), 하루 한 칸, 꾸리. 수집품은 album.js.
   index.html 의 t / escapeHTML / currentUser / fbDb / trips 등을 함께 쓴다(같은 페이지의 스크립트라 이름을 공유).
   여기서는 여행 문서를 바꾸지 않는다 — 하루 기록은 users/{uid}/daily 아래에만 둔다. */
const L4 = a => (a && (a[Math.max(0, LANGS.indexOf(curLang))] || a[0])) || '';
const pad2 = n => String(n).padStart(2, '0');

// 일본어·중국어 제목 글꼴은 그 언어를 쓸 때만 내려받는다.
const LANG_FONT = {
  ja: 'https://fonts.googleapis.com/css2?family=Shippori+Mincho:wght@400;700&display=swap',
  zh: 'https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@400;700&display=swap',
};
function langFonts(){
  const href = LANG_FONT[curLang]; if(!href || document.querySelector('link[href="' + href + '"]')) return;
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; document.head.appendChild(l);
}
// 휴대폰 맨 위 상태 표시줄 색을 지금 화면의 위쪽 색에 맞춘다.
function paintBar(){
  const m = document.querySelector('meta[name="theme-color"]'), v = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  if(!m) return;
  m.content = currentScreen === 'landing' ? '#22304c' : currentScreen === 'editor' || (currentScreen === 'mypage' && homeTab === 'home') ? v('--night') : v('--paper');
}

/* ===== 해: 뜨고 지는 시각과 높이 ===== */
const RAD = Math.PI / 180, DAY_MS = 864e5;
function sunAt(d){ // d: 2000-01-01 정오(UTC)부터 지난 날 수
  const M = RAD * (357.5291 + 0.98560028 * d);
  const L = M + RAD * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M)) + RAD * 102.9372 + Math.PI;
  const e = RAD * 23.4397;
  return { M, L, dec: Math.asin(Math.sin(L) * Math.sin(e)), ra: Math.atan2(Math.sin(L) * Math.cos(e), Math.cos(L)) };
}
function sunAltitude(date, lat, lon){
  const d = date.getTime() / DAY_MS - 10957.5, s = sunAt(d);
  const H = RAD * (280.16 + 360.9856235 * d) + RAD * lon - s.ra;
  return Math.asin(Math.sin(RAD * lat) * Math.sin(s.dec) + Math.cos(RAD * lat) * Math.cos(s.dec) * Math.cos(H)) / RAD;
}
// date 와 가장 가까운 한낮이 속한 날의 해. 백야·극야면 rise/set 이 null.
function sunTimes(date, lat, lon){
  const lw = -lon / 360, d = date.getTime() / DAY_MS - 10957.5;
  const n = Math.round(d - 0.0009 - lw), s = sunAt(0.0009 + lw + n);
  const eq = 0.0053 * Math.sin(s.M) - 0.0069 * Math.sin(2 * s.L);
  const noon = 0.0009 + lw + n + eq;
  const c = (Math.sin(-0.833 * RAD) - Math.sin(RAD * lat) * Math.sin(s.dec)) / (Math.cos(RAD * lat) * Math.cos(s.dec));
  const at = x => new Date((x + 10957.5) * DAY_MS);
  if(Math.abs(c) > 1) return { noon: at(noon), rise: null, set: null };
  const w = Math.acos(c) / (2 * Math.PI);
  return { noon: at(noon), rise: at(noon - w), set: at(noon + w) };
}

/* ===== 지금 거기는 ===== */
const clockFmt = {};
function cityClock(c, date){
  try{
    const f = clockFmt[c.tz] || (clockFmt[c.tz] = new Intl.DateTimeFormat('en-GB', { timeZone: c.tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }));
    return f.format(date);
  }catch(e){ return pad2(date.getHours()) + ':' + pad2(date.getMinutes()); }
}
function clockText(hhmm){
  const [h, m] = hhmm.split(':').map(Number), h12 = h % 12 || 12, pm = h >= 12;
  if(curLang === 'en') return h12 + ':' + pad2(m) + (pm ? ' PM' : ' AM');
  if(curLang === 'ja') return (pm ? '午後' : '午前') + (h % 12) + '時' + m + '分';
  if(curLang === 'zh') return (pm ? '下午' : '上午') + h12 + '点' + pad2(m) + '分';
  return (pm ? '오후 ' : '오전 ') + h12 + '시 ' + m + '분';
}
function cityPhase(c, date){
  const alt = sunAltitude(date, c.lat, c.lon), s = sunTimes(date, c.lat, c.lon);
  if(alt < -8) return 'night';
  if(alt > 7 || (!s.rise && alt > 0) || (s.rise && alt > 0 && Math.min(Math.abs(date - s.rise), Math.abs(date - s.set)) > 50 * 6e4)) return 'day';
  return date < s.noon ? 'dawn' : 'dusk';
}
// 90분 안에 해가 뜨거나 지면 { kind, min }, 아니면 null
function sunSoon(c, date){
  const s = sunTimes(date, c.lat, c.lon);
  for(const kind of ['rise', 'set']){
    const min = s[kind] ? Math.ceil((s[kind] - date) / 6e4) : 0;
    if(min > 0 && min <= 90) return { kind, min };
  }
  return null;
}
// 첫 화면 곡선: 낮에는 일출→일몰 위의 해, 밤에는 일몰→다음 일출 위의 달. p 는 지나온 만큼(0~1)
function sunPath(c, now){
  const s = sunTimes(now, c.lat, c.lon), night = cityPhase(c, now) === 'night', near = o => sunTimes(new Date(+now + o * DAY_MS), c.lat, c.lon);
  const from = !night ? s.rise : now >= s.noon ? s.set : near(-1).set, to = !night ? s.set : now >= s.noon ? near(1).rise : s.rise;
  return from && to ? { night, from, to, p: Math.max(0, Math.min(1, (now - from) / (to - from))) } : null;
}
function bigClock(hhmm){ const [h, m] = hhmm.split(':').map(Number); return (h % 12 || (curLang === 'ja' ? 0 : 12)) + ':' + pad2(m); }

/* ===== 도시의 이야기 =====
   그 도시의 특별한 날, 계절, 시간대에서 고른다. 같은 도시를 다시 보면 다음 이야기로 넘어간다. */
const storyBooks = {};
function storyBook(id){
  if(!storyBooks[id]){
    const b = storyBooks[id] = {};
    STORIES[id].trim().split('\n').forEach(l => { const i = l.indexOf('='), k = l.slice(0, i); (b[k] || (b[k] = [])).push(l.slice(i + 1).split('|')); });
  }
  return storyBooks[id];
}
const dtfs = {}, dtf = (loc, opt) => { const k = loc + JSON.stringify(opt); return dtfs[k] || (dtfs[k] = new Intl.DateTimeFormat(loc, opt)); };   // 만드는 데 오래 걸려서 한 번만 만든다
const cityDate = (c, now) => dtf('en-CA', { timeZone: c.tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
function calDay(cal, c, now){ // 음력·이슬람력의 월일(월*100+일). 윤달이거나 못 구하면 0
  try{
    const p = dtf('en-u-ca-' + cal, { timeZone: c.tz, month: 'numeric', day: 'numeric' }).formatToParts(now), v = k => p.find(x => x.type === k).value;
    return /^\d+$/.test(v('month')) ? v('month') * 100 + +v('day') : 0;
  }catch(e){ return 0; }
}
function easterDay(y){
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const e = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - d - c % 4) % 7, m = d + e - 7 * Math.floor((a + 11 * d + 22 * e) / 451) + 114;
  return y + '-' + pad2(Math.floor(m / 31)) + '-' + pad2(m % 31 + 1);
}
function festOn(rule, c, now){ // 규칙 적는 법은 stories.js 맨 위
  const iso = cityDate(c, now), [y, m, d] = iso.split('-').map(Number), kind = /[LIEN]/.test(rule[0]) ? rule[0] : '', [a, b = a] = rule.split('~').map(x => x.slice(kind.length));
  if(kind === 'N'){ const [mm, nth, wd] = a.split('-').map(Number); return m === mm && Math.ceil(d / 7) === nth && new Date(iso + 'T12:00:00Z').getUTCDay() === wd; }
  if(kind === 'E'){ const off = dayNo(iso) - dayNo(easterDay(y)); return off >= +a && off <= +b; }
  const num = x => { const [p, q] = x.split('-').map(Number); return p * 100 + q; }, at = kind ? calDay(kind === 'L' ? 'chinese' : 'islamic-umalqura', c, now) : m * 100 + d, lo = num(a), hi = num(b);
  return lo <= hi ? at >= lo && at <= hi : at >= lo || at <= hi;
}
function storiesNow(c, now){
  const b = storyBook(c.id), ph = THEME_SKY[themeNow()], m = (+cityDate(c, now).slice(5, 7) + (c.lat < 0 ? 6 : 0)) % 12;   // 남반구는 계절이 반대
  const own = [...b[['winter', 'spring', 'summer', 'autumn'][Math.floor(m / 3)]], ...b[ph], c.say[ph]], any = b.any || [];   // 지금 이야기와 언제나 이야기를 하나씩 번갈아
  return { fest: Object.keys(b).filter(k => /\d/.test(k) && festOn(k, c, now)).flatMap(k => b[k]), rest: Array.from({ length: Math.max(own.length, any.length) }, (_, i) => [own[i], any[i]]).flat().filter(Boolean) };
}
function cityStory(c, now, n){ // 특별한 날에는 그 이야기를 한 번 걸러 한 번씩
  const { fest, rest } = storiesNow(c, now), at = (a, i) => a[i % a.length];
  return !fest.length ? at(rest, n) : n % 2 ? at(rest, (n - 1) / 2) : at(fest, n / 2);
}
function storyTurn(id){ // 이 도시를 몇 번째 보는지(기기마다)
  let m = {}; try{ m = JSON.parse(localStorage.getItem('ttv2-say')) || {}; }catch(e){}
  const n = m[id] || 0; m[id] = (n + 1) % 60;
  try{ localStorage.setItem('ttv2-say', JSON.stringify(m)); }catch(e){}
  return n;
}

/* ===== 테마의 하늘 =====
   테마는 하루의 한때다: a 새벽, b 안개, c 한낮, d 밤, e 노을(안개는 낮 그림을 CSS 로 뿌옇게).
   시각을 속이지 않도록, 지금 정말 그때인 도시를 골라 보여 준다. */
const THEME_SKY = { a: 'dawn', b: 'day', c: 'day', d: 'night', e: 'dusk' };
const themeNow = () => { const th = document.documentElement.dataset.theme; return THEME_SKY[th] ? th : 'a'; };
function sunGap(c, now, theme){ // 해 뜨는(지는) 때와 지금 사이의 분
  const kind = THEME_SKY[theme] === 'dawn' ? 'rise' : 'set';
  return Math.min(...[-1, 0, 1].map(o => { const s = sunTimes(new Date(+now + o * DAY_MS), c.lat, c.lon)[kind]; return s ? Math.abs(s - now) / 6e4 : 1e9; }));
}
// 새벽(노을)에 가까운 차례로 [차이, 도시]. 겨울 레이캬비크처럼 점심때 해가 뜨는 곳은 뒤로 미룬다(새벽인데 '오후 12시'로 보인다)
function cityNear(now, theme){
  const [lo, hi] = THEME_SKY[theme] === 'dawn' ? [4, 9] : [16, 21], odd = c => { const h = parseInt(cityClock(c, now), 10); return h < lo || h > hi; };
  return CITIES.map(c => [sunGap(c, now, theme) + (odd(c) ? 1e4 : 0), c]).sort((a, b) => a[0] - b[0]);
}
// 넘겨 볼 때는 더 넓게: 시계가 새벽(노을)으로 읽히는 도시 모두, 낮밤은 지금 그때인 도시 모두. 그래도 적으면 가까운 곳부터 여덟
function cityWide(now, theme = themeNow()){
  const ph = THEME_SKY[theme];
  if(ph === 'dawn' || ph === 'dusk') return cityNear(now, theme).filter((x, i) => i < 8 || x[0] < 1e4).map(x => x[1]);
  const on = c => cityPhase(c, now) === ph, noon = c => Math.abs(sunTimes(now, c.lat, c.lon).noon - now);
  const all = CITIES.filter(on), more = CITIES.filter(c => !on(c)).sort((a, b) => ph === 'day' ? noon(a) - noon(b) : noon(b) - noon(a));
  return all.concat(more.slice(0, Math.max(0, 8 - all.length)));
}
// 새벽·노을은 짧아서 딱 맞는 도시가 없을 때가 있다. 그때는 가장 가까운 min 곳까지 넣는다.
function cityPool(now, theme = themeNow(), min = 2){
  const ph = THEME_SKY[theme];
  if(ph === 'dawn' || ph === 'dusk'){
    return cityNear(now, theme).filter((x, i) => i < min || x[0] <= 60).map(x => x[1]);
  }
  const all = CITIES.filter(c => cityPhase(c, now) === ph), toNoon = c => sunTimes(now, c.lat, c.lon).noon - now;
  const best = theme === 'b' ? all.filter(c => toNoon(c) > 0) : theme === 'c' ? all.filter(c => Math.abs(toNoon(c)) < 4 * 36e5 && !sunSoon(c, now)) : all;   // 안개는 오전, 한낮은 해가 높을 때
  return best.length > 1 ? best : all;
}
const cityFits = (c, now) => { const th = themeNow(), ph = THEME_SKY[th]; return ph === 'day' || ph === 'night' ? cityPhase(c, now) === ph : sunGap(c, now, th) <= 220; };
function pickCity(now, notId, min){
  const pool = cityPool(now, themeNow(), min), other = pool.filter(c => ![].concat(notId).includes(c.id));
  return (other.length ? other : pool)[Math.floor(Math.random() * (other.length || pool.length))];
}

/* ===== 날짜 ===== */
const isDate = s => { // 2월 30일처럼 없는 날은 날짜로 치지 않는다
  if(!/^\d{4}-\d{2}-\d{2}$/.test(s || '')) return false;
  const d = new Date(s + 'T12:00:00Z'); return !isNaN(d) && d.toISOString().slice(0, 10) === s;
};
const nextDate = s => isDate(s) ? new Date(Date.parse(s + 'T12:00:00Z') + 864e5).toISOString().slice(0, 10) : '';
const LOCALE = () => ({ ko: 'ko-KR', en: 'en-US', ja: 'ja-JP', zh: 'zh-CN' })[curLang] || 'en-US';
function dateRangeText(a, b){ // 올해가 아니면 연도도 붙인다
  if(!isDate(a)) return a || '';
  if(!isDate(b) || b < a) b = a;
  if(curLang === 'ja' || curLang === 'zh'){ // 이 두 언어는 범위로 적으면 숫자와 빗금으로만 나온다
    const [p, q] = [a, b].map(s => s.split('-').map(Number)), md = v => v[1] + '月' + v[2] + '日', yr = p[0] !== q[0] || p[0] !== +todayLocalStr().slice(0, 4);
    return (yr ? p[0] + '年' : '') + md(p) + (a === b ? '' : (curLang === 'ja' ? '〜' : '–') + (p[0] !== q[0] ? q[0] + '年' + md(q) : p[1] !== q[1] ? md(q) : q[2] + '日'));
  }
  const opt = { month: 'long', day: 'numeric' }, x = new Date(a + 'T12:00:00'), y = new Date(b + 'T12:00:00');
  if(a.slice(0, 4) !== todayLocalStr().slice(0, 4)) opt.year = 'numeric';
  return new Intl.DateTimeFormat(LOCALE(), opt).formatRange(x, y);
}
function dateText(dateStr){
  if(!isDate(dateStr)) return dateStr || '';
  return new Date(dateStr + 'T12:00:00').toLocaleDateString(LOCALE(), { month: 'long', day: 'numeric', weekday: 'long' }).replace(/日(?=.曜日|星期)/, '日 ');
}

/* ===== 하루 기록 저장 =====
   서버: users/{uid}/daily/{연도} = { days:{ 'MM-DD':{ q:할 일, s:풍경, t:한 줄 } }, last }, users/{uid}/daily/bag = { got, placed, pack, hide, wing, start }.
   기기: 같은 내용의 사본 + 아직 못 보낸 것(pend). 못 읽거나 못 보내도 화면은 그대로 쓰이고, 다음에 다시 보낸다. */
const DAILY_LS = 'ttv2-daily';
const DAILY_OUT = new Set([1, 2, 5, 10, 12, 17, 25, 37, 42, 45, 52, 66, 73, 80, 83, 84, 111, 118]); // 밖에 나가야 하는 할 일
let daily = null, dailySending = false, dailyFailed = false;
const dailyBlank = uid => ({ uid, days: {}, got: [], placed: {}, pack: {}, hide: false, wing: '', start: '', swap: null, ad: null, years: [], pend: { days: [], bag: {} } });
function dailyLocal(uid){
  try{ const v = JSON.parse(localStorage.getItem(DAILY_LS)); if(v && v.uid === uid) return Object.assign(dailyBlank(uid), v); }catch(e){}
  return dailyBlank(uid);
}
function dailyKeep(){ try{ localStorage.setItem(DAILY_LS, JSON.stringify(daily)); }catch(e){} }
const dailyRef = id => fbDb.collection('users').doc(daily.uid).collection('daily').doc(id);
const uniq = a => [...new Set(a.filter(x => Number.isInteger(x) && x >= 0 && x < STICKERS.length))];
function dailyTakeYear(year, days){
  Object.keys(daily.days).forEach(k => { if(k.startsWith(year + '-') && !daily.pend.days.includes(k)) delete daily.days[k]; });
  Object.keys(days || {}).forEach(k => { const f = year + '-' + k; if(!daily.pend.days.includes(f)) daily.days[f] = days[k]; });
  if(!daily.years.includes(year)) daily.years.push(year);
}
function dailyTakeBag(b){
  const p = daily.pend.bag;
  daily.got = uniq([...(b.got || []), ...(p.got || [])]);
  daily.placed = clone(b.placed || {});
  Object.keys(p.placed || {}).forEach(tr => { daily.placed[tr] = Object.assign({}, daily.placed[tr], p.placed[tr]); });
  daily.pack = Object.assign({}, b.pack, p.pack);
  ['hide', 'wing', 'start'].forEach(k => { if(!(k in p) && b[k] !== undefined) daily[k] = b[k]; });
}
async function dailyLoad(){
  const uid = currentUser && currentUser.uid; if(!uid) return;
  daily = dailyLocal(uid); daily.years = []; dailyFailed = false;
  if(!daily.start) daily.start = todayLocalStr();
  const year = todayLocalStr().slice(0, 4);
  const read = (id, take) => dailyRef(id).get().then(s => { if(daily && daily.uid === uid && s.exists) take(s.data() || {}); })
    .catch(e => console.error('하루 기록 읽기 실패(기기 사본 사용)', id, e));
  await Promise.all([read('bag', dailyTakeBag), read(year, d => dailyTakeYear(year, d.days))]);
  if(!daily || daily.uid !== uid) return;
  dailyKeep(); renderSky(); dailySend();
}
async function dailyLoadYear(year){
  if(!daily || daily.years.includes(year)) return;
  daily.years.push(year); const uid = daily.uid;
  try{
    const s = await dailyRef(year).get();
    if(daily && daily.uid === uid && s.exists){ dailyTakeYear(year, (s.data() || {}).days); dailyKeep(); renderMonth(); paintTwinBtn(); }
  }catch(e){ console.error('지난해 기록 읽기 실패', e); if(daily) daily.years = daily.years.filter(y => y !== year); }
}
async function dailySend(){
  if(!daily || dailySending || !currentUser || currentUser.uid !== daily.uid) return;
  dailySending = true; const d = daily, FV = firebase.firestore.FieldValue;
  try{
    while(d === daily && dailyPending()){
      const batch = fbDb.batch(), key = d.pend.days[0], bag = d.pend.bag;
      const sentDay = key && JSON.stringify(d.days[key]), sentBag = JSON.stringify(bag);
      if(key) batch.set(dailyRef(key.slice(0, 4)), { days: { [key.slice(5)]: d.days[key] }, last: key.slice(5) }, { merge: true });
      if(sentBag !== '{}'){
        const out = clone(bag);
        if(out.got) out.got = FV.arrayUnion(...out.got);
        Object.values(out.placed || {}).forEach(m => Object.keys(m).forEach(k => { if(m[k] === null) m[k] = FV.delete(); }));
        batch.set(dailyRef('bag'), out, { merge: true });
      }
      await batch.commit();
      if(key && JSON.stringify(d.days[key]) === sentDay) d.pend.days = d.pend.days.filter(k => k !== key);
      if(JSON.stringify(d.pend.bag) === sentBag) d.pend.bag = {};
      if(d === daily) dailyKeep();
    }
    if(dailyFailed){ dailyFailed = false; renderDaily(); }
  }catch(e){ console.error('하루 기록 저장 실패(다음에 다시 보냄)', e); if(d === daily && !dailyFailed){ dailyFailed = true; renderDaily(); } }
  finally{ dailySending = false; }
}
const dailyPending = () => !!daily && (daily.pend.days.length > 0 || Object.keys(daily.pend.bag).length > 0);
// 로그인이 풀렸을 때: 못 보낸 것이 있으면 기기에 남겨 같은 계정으로 돌아왔을 때 보낸다.
function dailyLeave(){ if(dailyPending()) daily = null; else dailyClear(); }
function dailyClear(){ daily = null; dailyFailed = false; try{ localStorage.removeItem(DAILY_LS); }catch(e){} }
async function deleteDailyData(uid){
  const snap = await fbDb.collection('users').doc(uid).collection('daily').get();
  await Promise.all(snap.docs.map(d => d.ref.delete()));
}
window.addEventListener('online', () => dailySend());

/* 오늘의 할 일과 풍경 */
const dayNo = s => Math.round(Date.parse(s + 'T00:00:00Z') / DAY_MS);
function dailyTaskNo(){
  const today = todayLocalStr(), done = daily.days[today];
  if(done) return done.q % DAILY_TASKS.length;
  if(daily.swap && daily.swap.d === today) return daily.swap.q;
  return Math.max(0, dayNo(today) - dayNo(daily.start || today)) % DAILY_TASKS.length;
}
function dailySwap(){
  if(!daily || daily.days[todayLocalStr()]) return;
  const now = dailyTaskNo(); let q = (now + 60) % DAILY_TASKS.length;
  while(DAILY_OUT.has(q) || q === now) q = (q + 1) % DAILY_TASKS.length;   // 바꾼 할 일은 늘 집에서도 할 수 있는 것
  daily.swap = { d: todayLocalStr(), q }; dailyKeep(); renderDaily();
}
// 사람마다 다른 순서로 한 장씩. 100장을 다 받은 뒤에는 가장 오래전에 받은 풍경이 다시 온다.
function nextSticker(){
  let h = 7; for(const ch of daily.uid) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const order = STICKERS.map((_, i) => i);
  for(let i = order.length - 1; i > 0; i--){ h = (h * 1103515245 + 12345) >>> 0; const j = (h >>> 8) % (i + 1); [order[i], order[j]] = [order[j], order[i]]; }
  const fresh = order.find(i => !daily.got.includes(i));
  if(fresh !== undefined) return fresh;
  const last = {}; Object.keys(daily.days).sort().forEach(k => { last[daily.days[k].s] = k; });
  return order.slice().sort((a, b) => (last[a] || '') < (last[b] || '') ? -1 : 1)[0];
}
function giveSticker(s){
  if(daily.got.includes(s)) return;
  daily.got.push(s); daily.pend.bag.got = uniq([...(daily.pend.bag.got || []), s]);
}
function dailyFill(text){
  if(!daily) return;
  const today = todayLocalStr(), prev = daily.days[today], q = dailyTaskNo(), s = prev ? prev.s : nextSticker();
  daily.days[today] = { q, s, t: String(text || '').trim().slice(0, 40) };
  giveSticker(s);
  if(!daily.pend.days.includes(today)) daily.pend.days.push(today);
  if(!prev) daily.pend.bag.start = daily.start;
  dailyEditing = false; dailyKeep(); renderSky(!prev); dailySend();
  if(!prev) try{ firebase.analytics().logEvent('daily_fill'); }catch(e){}   // 채웠다는 횟수만. 적은 글은 보내지 않는다.
}
function placeSticker(tripId, dayId, s){
  if(!daily || !tripId) return;
  const m = daily.placed[tripId] || (daily.placed[tripId] = {}), p = daily.pend.bag, pp = p.placed || (p.placed = {});
  if(s === null) delete m[dayId]; else m[dayId] = s;
  (pp[tripId] || (pp[tripId] = {}))[dayId] = s;
  dailyKeep(); dailySend();
}
function placedSticker(dayId){
  const s = daily && !daily.hide && currentTripId && (daily.placed[currentTripId] || {})[dayId];
  return Number.isInteger(s) && STICKERS[s] ? s : null;
}
function setStickersHidden(v){ if(!daily) return; daily.hide = !!v; daily.pend.bag.hide = !!v; dailyKeep(); dailySend(); }
// 즉흥 모드에서 미션을 했으면 하루 한 번 풍경 한 장
function wingingDone(){
  if(!daily || daily.wing === todayLocalStr()) return;
  const s = nextSticker(), isNew = !daily.got.includes(s);
  giveSticker(s); daily.wing = daily.pend.bag.wing = todayLocalStr(); dailyKeep(); dailySend(); renderWingReward();
  showToast(isNew ? t('wing.got', { name: L4(STICKERS[s]) }) : t('wing.nice'));
}

/* ===== 화면: 창가 ===== */
const stickerSrc = s => 'sky/st/' + pad2(s) + '.webp';
const stickerImg = (s, cls, alt) => `<img class="stk ${cls || ''}" src="${stickerSrc(s)}" alt="${alt === '' ? '' : escapeAttr(L4(STICKERS[s]))}" width="200" height="272" loading="lazy" decoding="async">`;
let homeTab = 'home', winCity = null, winTurn = 0, dailyEditing = false, monthAt = null;
function showHomeTab(name){
  homeTab = name;
  ['home', 'sky', 'trips'].forEach(n => { document.getElementById({ home: 'paneHome', sky: 'paneSky', trips: 'paneTrips' }[n]).hidden = n !== name; });
  document.body.dataset.pane = name;
  paintNav();
  if(name === 'sky') renderMonth();
  if(name === 'home') renderWindow();
  window.scrollTo(0, 0);
}
function paintNav(){
  const on = currentScreen === 'mypage' ? homeTab : currentScreen === 'editor' ? 'trips' : '';
  document.querySelectorAll('#homeNav button').forEach(b => { if(b.dataset.tab === on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  paintBar();
}
function renderSky(justFilled){ if(!daily) return; renderDaily(justFilled); if(homeTab === 'sky') renderMonth(); renderNextTrip(justFilled); }
// how: 'next' 다른 도시로, 'tick' 보고 있는 도시를 되도록 그대로, 없으면 테마에 맞는지 보고 아니면 새로 고른다
let winSeen = [];
function renderWindow(how){
  const now = new Date();
  const near = cityPool(now), wide = cityWide(now);
  if(how === 'next' || !winCity || !(near.includes(winCity) || winSeen.length && wide.includes(winCity) || how === 'tick' && cityFits(winCity, now))){
    let last = ''; try{ last = localStorage.getItem('ttv2-city') || ''; }catch(e){}
    if(how === 'next' && winCity){ // 한 바퀴 다 돌 때까지 본 도시는 빼고 고른다
      winSeen.push(winCity.id);
      if(wide.every(c => winSeen.includes(c.id))) winSeen = [winCity.id];
    }
    // 지금 딱 그때인 도시부터, 다 보면 가까운 곳까지 넓혀 간다
    const left = [near, wide].map(p => p.filter(c => !winSeen.includes(c.id))).find(p => p.length);
    winCity = how === 'next' ? left[Math.floor(Math.random() * left.length)] : pickCity(now, winCity ? winCity.id : last, 1);
    winTurn = storyTurn(winCity.id);
    try{ localStorage.setItem('ttv2-city', winCity.id); }catch(e){}
  }
  drawWindow(now);
}
const cityPic = (id, theme) => 'sky/city/' + id + '-' + THEME_SKY[theme] + '.webp';
function drawWindow(now = new Date()){
  const src = cityPic(winCity.id, themeNow()), img = document.getElementById('winBg');
  if(img.getAttribute('src') !== src){
    img.classList.remove('on'); img.onload = () => img.classList.add('on'); img.src = src;
  }
  document.getElementById('winDate').textContent = dateText(todayLocalStr());
  const name = L4(winCity.name), en = winCity.name[1], hhmm = cityClock(winCity, now), head = document.getElementById('winHead');
  head.innerHTML = `<span class="win-city">${name === en ? '' : escapeHTML(name) + ' '}<i lang="en">${escapeHTML(en)}</i></span><span class="win-clock"><b>${bigClock(hhmm)}</b><small>${t(+hhmm.slice(0, 2) < 12 ? 'sky.am' : 'sky.pm')}</small></span>`;
  // 도시 이름이 길면 곡선 안에 들어가도록 글자 폭을 어림해 크기를 줄인다(한글·한자·가나는 1, 로마자는 .5)
  head.style.setProperty('--em', (name === en ? en.length * .5 : name.length + 1 + en.length * .5).toFixed(1));
  drawArc(now);
  document.getElementById('winSay').textContent = L4(cityStory(winCity, now, winTurn));
}
// 비행기 창 윗선을 닮은 곡선. 해나 달이 지금 자리에 떠 있다
function drawArc(now){
  const r = sunPath(winCity, now), box = document.getElementById('winArc'), half = 'M1 71A168 63 0 0 1 ';
  if(!r){ box.innerHTML = `<svg viewBox="0 0 338 72" aria-hidden="true"><path class="way" d="${half}337 71"/></svg>`; return; }
  const a = Math.PI * (1 - r.p), x = (169 + 168 * Math.cos(a)).toFixed(1), y = (71 - 63 * Math.sin(a)).toFixed(1);
  box.innerHTML = `<svg viewBox="0 0 338 72" aria-hidden="true"><path class="way" d="${half}337 71"/><path class="gone" d="${half}${x} ${y}"/><g class="orb" transform="translate(${x} ${y})"><circle class="halo" r="15"/>${r.night ? '<circle class="dark" r="8"/><path d="M2.600-7.200A7.600 7.600 0 1 0 7.200 2.600 6.200 6.200 0 0 1 2.600-7.200z"/>' : '<circle r="6.500"/>'}</g></svg>`;
}
// 테마를 바꿨을 때 지금 보이는 화면을 새 테마의 하늘로
function themeSky(){
  if(currentTripId) renderTop();
  if(currentScreen === 'mypage' && homeTab === 'home' && winCity){ renderWindow(); renderNextTrip(); }
  paintBar();
}
// 시각은 1분마다, 날짜가 바뀐 채 돌아오면 오늘의 칸도 새로.
let winDay = '';
function tickWindow(back){
  if(document.hidden || currentScreen !== 'mypage' || homeTab !== 'home') return;
  renderWindow(back ? '' : 'tick');
  if(daily && winDay && winDay !== todayLocalStr() && document.activeElement !== document.getElementById('dailyText')) renderSky();
}
setInterval(() => tickWindow(), 30000);
document.addEventListener('visibilitychange', () => tickWindow(true));

function renderDaily(justFilled){
  const box = document.getElementById('dailyBox'); if(!box || !daily) return;
  const typed = document.getElementById('dailyText'), keep = typed && winDay === todayLocalStr() ? typed.value : null;
  winDay = todayLocalStr();
  const e = daily.days[winDay], task = escapeHTML(L4(DAILY_TASKS[dailyTaskNo()]));
  const wait = e && dailyFailed ? `<p class="daily-wait">${t('daily.wait')}</p>` : '';
  if(e && !dailyEditing){
    box.innerHTML = `<div id="dailyDone" class="daily-done${justFilled ? ' just' : ''}">
      <span class="daily-port">${stickerImg(e.s)}</span>
      <div><h2 id="dailyTask">${task}</h2>${e.t ? `<p class="daily-said">${escapeHTML(e.t)}</p>` : ''}
      <p class="daily-got">${t('daily.got', { name: escapeHTML(L4(STICKERS[e.s])) })} <button data-action="daily-edit">${t(e.t ? 'daily.edit' : 'daily.write')}</button></p>${wait}</div></div>`;
    return;
  }
  const s = e ? e.s : nextSticker(), swapped = e || (daily.swap && daily.swap.d === winDay);
  box.innerHTML = `<h2 id="dailyTask">${task}</h2>
    <div class="daily-row"><input id="dailyText" type="text" maxlength="40" enterkeyhint="done" autocomplete="off" aria-label="${t('daily.line')}" placeholder="${t('daily.ph')}" value="${escapeAttr(keep !== null && keep !== '' ? keep : e ? e.t : '')}"><button class="glow-btn" data-action="daily-fill">${t('daily.fill')}</button></div>
    <p class="daily-hint">${stickerImg(s, '', '')}<span>${t('daily.gift', { name: escapeHTML(L4(STICKERS[s])) })}</span>${swapped ? '' : `<button data-action="daily-swap">${t('daily.swap')}</button>`}</p>${wait}`;
}

/* ===== 가장 가까운 여행 ===== (꾸리가 하는 말은 kuri-talk.js) */
const dayDiff = (a, b) => dayNo(b) - dayNo(a);
function tripWhen(tr){ // 지금과의 관계: { state, n } — n 은 남은 날 / 며칠째 / 지난 날
  const today = todayLocalStr();
  if(!isDate(tr.startDate)) return { state: 'none', n: 0 };
  const end = isDate(tr.endDate) ? tr.endDate : tr.startDate, left = dayDiff(today, tr.startDate);
  if(left > 0) return { state: 'before', n: left };
  if(today <= end) return { state: 'on', n: 1 - left };
  return { state: 'after', n: dayDiff(end, today) };
}
function tripsByNear(list){
  const rank = { on: 0, before: 1, after: 3, none: 2 };
  return list.map(tr => ({ tr, w: tripWhen(tr) })).filter(x => x.w.state !== 'after' || x.w.n <= 3)
    .sort((a, b) => (a.w.state === 'after' ? .5 : rank[a.w.state]) - (b.w.state === 'after' ? .5 : rank[b.w.state]) || a.w.n - b.w.n);
}
function tripChecks(tripId){ // 메모의 체크리스트. 기기에 저장된 사본에서만 센다(새로 읽지 않는다).
  const st = warmCacheRead(tripId); let all = 0, done = 0;
  ((st && st.notes) || []).forEach(n => { if(n.mode === 'checklist') (n.items || []).forEach(i => { if(!(i.text || '').trim()) return; all++; if(i.done) done++; }); });
  return { all, done };
}
function kuriMood(w){
  if(!w || w.state === 'none') return 'none';
  if(w.state === 'on') return 'trip';
  if(w.state === 'after') return 'back';
  return w.n <= 1 ? 'door' : w.n <= 7 ? 'list' : w.n <= 30 ? 'sock' : 'nap';
}
/* 일정에 풍경 붙이기 */
let stickerDay = '';
function dayStickerHTML(d, first){
  if(!daily || daily.hide || !currentTripId) return '';
  const s = placedSticker(d.id);
  if(s !== null) return `<button class="day-stk" data-action="open-stickers" data-day-id="${d.id}" aria-label="${escapeAttr(t('stk.change', { name: L4(STICKERS[s]) }))}">${stickerImg(s, 'pane')}</button>`;
  return daily.got.length ? `<button class="stk-add${first ? ' first' : ''}" data-action="open-stickers" data-day-id="${d.id}" aria-label="${t('stk.attach')}" data-noprint>${first ? t('stk.attach') : '+'}</button>` : '';
}
function renderDayStickers(){
  let first = true;
  state.days.forEach(d => { const el = document.querySelector('#day-' + d.id + ' .day-stk-slot'); if(!el) return; const empty = placedSticker(d.id) === null; el.innerHTML = dayStickerHTML(d, empty && first); if(empty) first = false; });
}
function openStickers(dayId){
  stickerDay = dayId; const cur = placedSticker(dayId);
  v2ModalOpen('', `${cur !== null ? `<button class="v2-btn-ghost" data-action="pick-sticker" data-s="">${t('stk.remove')}</button>` : ''}<button class="v2-btn-ghost" data-action="v2modal-close">${t('common.close')}</button>`);
  document.getElementById('v2ModalBody').innerHTML = `<h3 class="pop-h">${t('stk.title')}</h3><p class="pop-p">${t('stk.mine')}</p><div class="got-grid pick">${daily.got.slice().reverse().map(s => `<button data-action="pick-sticker" data-s="${s}"${s === cur ? ' aria-pressed="true"' : ''}>${stickerImg(s, 'pane', '')}${escapeHTML(L4(STICKERS[s]))}</button>`).join('')}</div>`;
}
function pickSticker(v){ placeSticker(currentTripId, stickerDay, v === '' ? null : Number(v)); v2ModalClose(); renderDayStickers(); }
function renderWingReward(){
  const b = document.getElementById('wingDone'); if(!b) return;
  const done = !!daily && daily.wing === todayLocalStr();
  b.disabled = done || !daily; b.textContent = t(done ? 'wing.doneToday' : 'wing.done');
}
// 공유 파일은 혼자서도 열려야 하므로 그림을 글자로 바꿔 넣는다. 못 읽은 그림은 뺀다('').
async function dataURI(src){
  try{
    const blob = await (await fetch(src)).blob();
    return await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(blob); });
  }catch(e){ console.error('그림 읽기 실패(빼고 공유)', e); return ''; }
}
async function stickerDataURIs(days){
  const out = {};
  await Promise.all(days.map(async d => { const s = placedSticker(d.id), uri = s === null ? '' : await dataURI(stickerSrc(s)); if(uri) out[d.id] = uri; }));
  return out;
}
