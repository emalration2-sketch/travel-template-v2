/* 창가: 지금 거기는(도시 하늘), 하루 한 칸, 모은 하늘, 꾸리, 일정표의 하늘색.
   index.html 의 t / escapeHTML / currentUser / fbDb / trips 등을 함께 쓴다(같은 페이지의 스크립트라 이름을 공유).
   여기서는 여행 문서를 바꾸지 않는다 — 하루 기록은 users/{uid}/daily 아래에만 둔다. */
const L4 = a => (a && (a[Math.max(0, LANGS.indexOf(curLang))] || a[0])) || '';
const pad2 = n => String(n).padStart(2, '0');

// 일본어·중국어 제목 글꼴은 그 언어를 쓸 때만 내려받는다.
const LANG_FONT = {
  ja: 'https://fonts.googleapis.com/css2?family=Shippori+Mincho&display=swap',
  zh: 'https://fonts.googleapis.com/css2?family=Noto+Serif+SC&display=swap',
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
const cityDate = (c, now) => new Intl.DateTimeFormat('en-CA', { timeZone: c.tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
function calDay(cal, c, now){ // 음력·이슬람력의 월일(월*100+일). 윤달이거나 못 구하면 0
  try{
    const p = new Intl.DateTimeFormat('en-u-ca-' + cal, { timeZone: c.tz, month: 'numeric', day: 'numeric' }).formatToParts(now), v = k => p.find(x => x.type === k).value;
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
  return { fest: Object.keys(b).filter(k => /\d/.test(k) && festOn(k, c, now)).flatMap(k => b[k]), rest: [...b[['winter', 'spring', 'summer', 'autumn'][Math.floor(m / 3)]], ...b[ph], c.say[ph]] };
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
// 새벽·노을은 짧아서 딱 맞는 도시가 없을 때가 있다. 그때는 가장 가까운 min 곳까지 넣는다.
function cityPool(now, theme = themeNow(), min = 2){
  const ph = THEME_SKY[theme];
  if(ph === 'dawn' || ph === 'dusk'){
    // 겨울 레이캬비크처럼 점심때 해가 뜨는 곳은 뒤로 미룬다(새벽인데 '오후 12시'로 보인다)
    const [lo, hi] = ph === 'dawn' ? [4, 9] : [16, 21], odd = c => { const h = parseInt(cityClock(c, now), 10); return h < lo || h > hi; };
    return CITIES.map(c => [sunGap(c, now, theme) + (odd(c) ? 1e4 : 0), c]).sort((a, b) => a[0] - b[0]).filter((x, i) => i < min || x[0] <= 60).map(x => x[1]);
  }
  const all = CITIES.filter(c => cityPhase(c, now) === ph), toNoon = c => sunTimes(now, c.lat, c.lon).noon - now;
  const best = theme === 'b' ? all.filter(c => toNoon(c) > 0) : theme === 'c' ? all.filter(c => Math.abs(toNoon(c)) < 4 * 36e5 && !sunSoon(c, now)) : all;   // 안개는 오전, 한낮은 해가 높을 때
  return best.length > 1 ? best : all;
}
const cityFits = (c, now) => { const th = themeNow(), ph = THEME_SKY[th]; return ph === 'day' || ph === 'night' ? cityPhase(c, now) === ph : sunGap(c, now, th) <= 220; };
function pickCity(now, notId, min){
  const pool = cityPool(now, themeNow(), min), other = pool.filter(c => c.id !== notId);
  return (other.length ? other : pool)[Math.floor(Math.random() * (other.length || pool.length))];
}

/* ===== 일정 옆 띠의 하늘색: 하루의 분(0~1439) -> 색 ===== */
const RAIL = [[0,'#27345f'],[270,'#3b4a7d'],[345,'#8f7fae'],[395,'#e8a08c'],[455,'#f0c195'],[560,'#8fc4df'],[720,'#5ea9d4'],[900,'#74b4d6'],[1010,'#efc27a'],[1095,'#e8835f'],[1140,'#b8607f'],[1190,'#6a5596'],[1260,'#3b4a7d'],[1440,'#27345f']];
const toRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const toHex = c => '#' + c.map(v => pad2(Math.max(0, Math.min(255, Math.round(v))).toString(16))).join('');
const mixHex = (a, b, k) => { const x = toRgb(a), y = toRgb(b); return toHex(x.map((v, i) => v + (y[i] - v) * k)); };
function railAt(min, theme){
  const m = ((min % 1440) + 1440) % 1440; let i = 1; while(RAIL[i][0] < m) i++;
  const c = mixHex(RAIL[i - 1][1], RAIL[i][1], (m - RAIL[i - 1][0]) / (RAIL[i][0] - RAIL[i - 1][0])), rgb = toRgb(c);
  if(theme === 'b'){ const g = rgb[0] * .3 + rgb[1] * .59 + rgb[2] * .11; return mixHex(c, toHex([g, g + 4, g + 7]), .6); }   // 안개는 색을 뺀다
  return theme === 'd' && Math.max(...rgb) < 150 ? mixHex(c, '#8296d0', .45) : c;   // 어두운 화면에서는 밤하늘도 보이게
}

/* ===== 날짜 ===== */
const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && !isNaN(new Date(s + 'T12:00:00'));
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
   서버: users/{uid}/daily/{연도} = { days:{ 'MM-DD':{ q:할 일, s:풍경, t:한 줄 } }, last }, users/{uid}/daily/bag.
   기기: 같은 내용의 사본 + 아직 못 보낸 것(pend). 못 읽거나 못 보내도 화면은 그대로 쓰이고, 다음에 다시 보낸다. */
const DAILY_LS = 'ttv2-daily';
const DAILY_OUT = new Set([1, 2, 5, 10, 12, 17, 25, 37, 42, 45, 52, 66, 73, 80, 83, 84, 111, 118]); // 밖에 나가야 하는 할 일
let daily = null, dailySending = false, dailyFailed = false;
const dailyBlank = uid => ({ uid, days: {}, got: [], placed: {}, hide: false, wing: '', start: '', swap: null, ad: null, years: [], pend: { days: [], bag: {} } });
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
    if(daily && daily.uid === uid && s.exists){ dailyTakeYear(year, (s.data() || {}).days); dailyKeep(); renderMonth(); }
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
function renderWindow(how){
  const now = new Date();
  if(how === 'next' || !winCity || !(how === 'tick' ? cityFits(winCity, now) : cityPool(now).includes(winCity))){
    let last = ''; try{ last = localStorage.getItem('ttv2-city') || ''; }catch(e){}
    winCity = pickCity(now, winCity ? winCity.id : last, how === 'next' ? 2 : 1);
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
  if(currentTripId) paintSky();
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

/* ===== 꾸리와 다음 여행 ===== */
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
function whenText(w, n = w.n){
  if(w.state === 'before') return t(w.n === 1 ? 'next.left1' : 'next.left', { n });
  if(w.state === 'on') return t('next.on', { n });
  return w.state === 'after' ? t('next.after') : '';
}
function renderNextTrip(cheer){ // 글 없이 그림만. 무슨 여행이 며칠 남았는지는 aria-label 로 읽어 준다
  const box = document.getElementById('nextTrip'); if(!box || !currentUser) return;
  const first = tripsByNear(orderedTrips())[0], tr = first && first.tr, w = first && first.w, mood = kuriMood(w), said = L4(KURI_SAY[mood]);
  const days = tr && isDate(tr.startDate) && isDate(tr.endDate) ? dayDiff(tr.startDate, tr.endDate) + 1 : 1;
  const label = tr ? [said, tr.title || t('mypage.trip.untitled'), whenText(w)].filter(Boolean).join('. ') : said + '. ' + t('next.make');
  const art = kuriScene(Object.assign({ mood, days, cheer }, w && { n: w.n }, tr && tripChecks(tr.id), tr && { pic: placePic(tr.title) || 'sky/st/88.webp' }));
  box.innerHTML = `<button class="kuri-go" data-action="${tr ? 'open-trip' : 'new-trip'}"${tr ? ` data-trip-id="${escapeAttr(tr.id)}"` : ''} aria-label="${escapeAttr(label)}">${art}</button>`;
}

/* ===== 화면: 모은 하늘 ===== */
const monthName = (y, m) => curLang === 'en' ? new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long' }) : curLang === 'ko' ? m + '월' : m + '月';
function monthInfo(y, m){
  const n = new Date(y, m, 0).getDate(), lead = (new Date(y, m - 1, 1).getDay() + 6) % 7, today = todayLocalStr(), days = [];
  for(let d = 1; d <= n; d++){ const k = y + '-' + pad2(m) + '-' + pad2(d); days.push({ d, k, e: daily.days[k], today: k === today, future: k > today }); }
  return { days, lead, filled: days.filter(x => x.e).length };
}
function renderMonth(){
  const box = document.getElementById('paneSky'); if(!box || !daily || homeTab !== 'sky') return;
  const [ty, tm] = todayLocalStr().split('-').map(Number);
  if(!monthAt) monthAt = { y: ty, m: tm };
  const { y, m } = monthAt, info = monthInfo(y, m), now = y === ty && m === tm;
  dailyLoadYear(String(y));
  const cell = x => {
    const miss = adDayOk(x.k), label = dateText(x.k) + (x.e ? ', ' + L4(STICKERS[x.e.s]) : miss ? ', ' + t('ad.title') : '');
    const inside = x.e ? stickerImg(x.e.s, '', '') : x.today ? stickerImg(nextSticker(), '', '') + '<i class="shade half"></i>' : '<i class="shade"></i>';
    const cls = `port${x.e ? ' open' : ''}${x.today ? ' today' : ''}${x.future ? ' future' : ''}${miss ? ' miss' : ''}`, num = `<span>${x.today ? t('month.today') : x.d}</span>`;
    return x.e || x.today || miss ? `<button class="${cls}" data-action="${x.e ? 'month-day' : miss ? 'ad-day' : 'home-tab'}" data-tab="home" data-day="${x.k}" aria-label="${escapeAttr(label)}"><em>${inside}</em>${num}</button>` : `<div class="${cls}"><em>${inside}</em>${num}</div>`;
  };
  const wd = [...Array(7)].map((_, i) => new Date(2024, 0, 1 + i).toLocaleDateString(LOCALE(), { weekday: curLang === 'en' ? 'narrow' : 'short' }).replace('周', ''));
  box.innerHTML = `<div class="v2-wrap month">
    <header><h1>${t('month.title', { m: monthName(y, m) })}</h1><div class="month-go"><button data-action="month-go" data-by="-1" aria-label="${t('month.prev')}">‹</button><button data-action="month-go" data-by="1" aria-label="${t('month.next')}"${now ? ' disabled' : ''}>›</button></div></header>
    <p class="month-sub">${info.filled ? t('month.count', { n: info.filled }) : t(now ? 'month.none' : 'month.nonePast')}</p>
    <div class="month-wd" aria-hidden="true">${wd.map(x => `<span>${x}</span>`).join('')}</div>
    <div class="month-grid" id="monthGrid"><div style="grid-column:span ${info.lead || 1}"${info.lead ? '' : ' hidden'}></div>${info.days.map(cell).join('')}</div>
    <button class="line-btn" data-action="month-save"${info.filled ? '' : ' hidden'}>${t('month.save')}</button></div>
    <section class="got"><div class="v2-wrap"><div class="got-head"><h2>${t('got.title')}</h2><span>${t('got.count', { n: daily.got.length, all: STICKERS.length })}</span></div>
    <p>${t('got.how')}</p>
    <div class="got-grid" id="gotGrid">${STICKERS.map((x, s) => daily.got.includes(s) ? `<button class="open" data-action="got-open" data-s="${s}">${stickerImg(s, 'pane', '')}${escapeHTML(L4(x))}</button>` : `<button data-action="ad-got" data-s="${s}" aria-label="${escapeAttr(t('ad.shut', { n: s + 1 }))}"><i class="stk pane shut"></i></button>`).join('')}</div>
    ${daily.got.length ? `<button class="glow-btn" data-action="got-attach">${t('got.attach')}</button>` : ''}</div></section>`;
}
function openGot(s){ // 받은 풍경 하나를 크게. 받은 날은 불러온 기록 안에서만 안다.
  const day = Object.keys(daily.days).sort().find(k => daily.days[k].s === s);
  v2ModalOpen('', `<button class="v2-btn-ghost" data-action="v2modal-close">${t('common.close')}</button>`);
  document.getElementById('v2ModalBody').innerHTML = `<div class="day-pop"><span class="daily-port big">${stickerImg(s, '', '')}</span><h3>${escapeHTML(L4(STICKERS[s]))}</h3>${day ? `<p>${escapeHTML(t('got.on', { d: dateText(day) }))}</p>` : ''}</div>`;
}
function monthGo(by){
  const d = new Date(monthAt.y, monthAt.m - 1 + by, 1), next = { y: d.getFullYear(), m: d.getMonth() + 1 };
  if(next.y + '-' + pad2(next.m) > todayLocalStr().slice(0, 7)) return;
  monthAt = next; renderMonth();
}
function openMonthDay(k){
  const e = daily && daily.days[k]; if(!e) return;
  v2ModalOpen('', `<button class="v2-btn-ghost" data-action="v2modal-close">${t('common.close')}</button>`);
  document.getElementById('v2ModalBody').innerHTML = `<div class="day-pop"><span class="daily-port">${stickerImg(e.s)}</span><h3>${escapeHTML(dateText(k))}</h3><p>${escapeHTML(e.a ? t('ad.mine') : L4(DAILY_TASKS[e.q % DAILY_TASKS.length]))}</p>${e.t ? `<p class="daily-said">${escapeHTML(e.t)}</p>` : ''}<small>${escapeHTML(L4(STICKERS[e.s]))}</small></div>`;
}
function attachFromMonth(){ // 가장 가까운 여행을 열어 붙이게 한다. 여행이 없으면 여행 칸으로.
  const near = tripsByNear(orderedTrips())[0] || orderedTrips().map(tr => ({ tr }))[0];
  if(near) withBusy(openTrip(near.tr.id)); else showHomeTab('trips');
}

/* 한 달을 그림 한 장으로 (1080 x 1500). 글은 넣지 않는다. */
const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
async function monthPicture(y, m){
  const W = 1080, info = monthInfo(y, m), rows = Math.ceil((info.lead + info.days.length) / 7), H = 420 + rows * 176 + 90;
  const css = getComputedStyle(document.documentElement), v = n => css.getPropertyValue(n).trim(), disp = v('--display'), body = v('--body');
  await Promise.all([document.fonts.load('400 90px ' + disp, t('month.title', { m: monthName(y, m) })), document.fonts.load('400 30px ' + body, '0123')]).catch(() => {});
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const bg = g.createLinearGradient(0, 0, W * .3, H); bg.addColorStop(0, v('--paper')); bg.addColorStop(1, v('--paper-2')); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const box = (x, yy, w, h, r) => { g.beginPath(); if(g.roundRect) g.roundRect(x, yy, w, h, r); else g.rect(x, yy, w, h); };
  g.fillStyle = v('--ink'); g.font = '400 92px ' + disp; g.fillText(t('month.title', { m: monthName(y, m) }), 72, 176);
  g.fillStyle = v('--ink-soft'); g.font = '400 34px ' + body; g.fillText(y + ' · ' + t('month.short', { n: info.filled }), 74, 240);
  const imgs = {}; await Promise.all([...new Set(info.days.filter(x => x.e).map(x => x.e.s))].map(async s => { imgs[s] = await loadImg(stickerSrc(s)); }));
  info.days.forEach((x, i) => {
    const p = info.lead + i, cx = 66 + (p % 7) * 136, cy = 320 + Math.floor(p / 7) * 176, w = 112, h = 134;
    g.fillStyle = v('--card'); box(cx - 6, cy - 6, w + 12, h + 12, 50); g.fill();
    g.save(); box(cx, cy, w, h, 45); g.clip();
    if(x.e) g.drawImage(imgs[x.e.s], 0, 16, 200, 239, cx, cy, w, h); else { g.fillStyle = v('--shade'); g.fillRect(cx, cy, w, h); }
    g.restore();
  });
  g.fillStyle = v('--ink-soft'); g.font = '400 30px ' + body; g.textAlign = 'right'; g.fillText('Travel Template', W - 72, H - 44);
  return new Promise(ok => c.toBlob(ok, 'image/png'));
}
async function saveMonth(){
  const { y, m } = monthAt, name = 'travel-template-' + y + '-' + pad2(m) + '.png';
  try{
    const blob = await monthPicture(y, m), file = new File([blob], name, { type: 'image/png' });
    if(navigator.canShare && navigator.canShare({ files: [file] })){
      try{ await navigator.share({ files: [file] }); return; }catch(e){ if(e && e.name === 'AbortError') return; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    showToast(t('month.saved'));
  }catch(e){ console.error('한 달 그림 저장 실패', e); alert(t('month.saveFail')); }
}

/* ===== 일정 옆의 하늘 띠 =====
   글 뒤는 종이색 한 가지로 두고, 왼쪽 가는 띠에만 그날의 하늘색을 흘린다.
   칸마다 자기 몫의 띠를 가지므로 화면을 재지 않아도 되고, 칸별로 찍는 PDF 에도 그대로 나온다. */
const minOf = s => { const m = /^(\d{1,2}):(\d{2})/.exec(s || ''); return m ? +m[1] * 60 + +m[2] : null; };
function skyDay(d){ // 하루의 칸들: [{ id, min }]. 시각이 없는 칸은 앞 칸 뒤로 어림한다.
  const known = d.items.map(it => minOf(it.time));
  let prev = known.find(x => x !== null); prev = prev === undefined ? 600 : Math.min(prev, 600);
  return d.items.map((it, i) => { if(known[i] !== null) prev = known[i]; else if(i) prev = Math.min(prev + 50, 1380); return { id: it.id, min: prev }; });
}
function railBand(from, to, theme){ // 이 칸의 하늘색에서 다음 칸의 하늘색까지. 사이 시각의 색(노을 등)도 지나간다.
  let gap = to - from; if(gap < 0) gap = gap > -240 ? 0 : gap + 1440;
  const n = gap > 90 ? 4 : 1, stops = [];
  for(let i = 0; i <= n; i++) stops.push(railAt(from + gap * i / n, theme) + ' ' + Math.round(100 * i / n) + '%');
  return 'linear-gradient(' + stops.join(',') + ')';
}
function skyPlan(s, theme){ // [{ id, rows:[{ id, min, css, cls }] }]
  return s.days.map(d => { const rows = skyDay(d), end = rows.length - 1; return { id: d.id, rows: rows.map((r, i) => Object.assign({}, r, {
    css: railBand(r.min, i < end ? rows[i + 1].min : Math.min(r.min + 60, 1439), theme), cls: (i ? '' : ' first') + (i < end ? '' : ' last') })) }; });
}
let skyLater = 0;
function repaintSky(){ clearTimeout(skyLater); skyLater = setTimeout(paintSky, 250); }
function paintSky(){
  const box = document.getElementById('daysContainer'); if(!box) return;
  skyPlan(state, themeNow()).forEach(day => {
    const tl = document.querySelector('#day-' + day.id + ' .tl'); if(!tl) return;
    day.rows.forEach(r => {
      const el = tl.querySelector('.tl-item[data-item-id="' + r.id + '"]'); if(!el) return;
      let rail = el.querySelector('.sky-rail');
      if(!rail){ rail = document.createElement('i'); rail.setAttribute('aria-hidden', 'true'); el.prepend(rail); }
      rail.className = 'sky-rail' + r.cls; rail.style.background = r.css;
    });
  });
}

/* 일정에 풍경 붙이기 */
let stickerDay = '';
function dayStickerHTML(d, first){
  if(!daily || daily.hide || !currentTripId) return '';
  const s = placedSticker(d.id);
  if(s !== null) return `<button class="day-stk" data-action="open-stickers" data-day-id="${d.id}" aria-label="${escapeAttr(t('stk.change', { name: L4(STICKERS[s]) }))}">${stickerImg(s, 'pane')}</button>`;
  return daily.got.length ? `<button class="stk-add${first ? ' glow-btn' : ''}" data-action="open-stickers" data-day-id="${d.id}" data-noprint>${t('stk.attach')}</button>` : '';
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
// 공유 파일은 혼자서도 열려야 하므로 붙인 풍경을 글자로 바꿔 넣는다. 못 읽은 그림은 뺀다.
async function stickerDataURIs(days){
  const out = {};
  await Promise.all(days.map(async d => {
    const s = placedSticker(d.id); if(s === null) return;
    try{
      const blob = await (await fetch(stickerSrc(s))).blob();
      out[d.id] = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(blob); });
    }catch(e){ console.error('붙인 풍경 읽기 실패(빼고 공유)', e); }
  }));
  return out;
}
