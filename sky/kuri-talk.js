/* 꾸리가 건네는 것: 창가 아래의 한 줄과, 눌렀을 때 아래에서 올라오는 창.
   지금과 가장 가까운 여행에 따라 도시 추천 → 그날의 모습 → 짐 싸기 → 오늘 일정 → 돌아보기로 바뀐다.
   누르면 곧장 다른 화면으로 보내지 않는다. 무엇이 있는지 먼저 보여 주고, 옮겨 가는 단추에는 어디로 가는지 적는다. */
function openSheet(html, actions){
  v2ModalOpen('', actions);
  document.getElementById('v2ModalBody').innerHTML = html;
  document.getElementById('v2Modal').classList.add('sheet');
}
const minOf = s => { const m = /^(\d{1,2}):(\d{2})/.exec(s || ''); return m ? +m[1] * 60 + +m[2] : null; };
const closeBtn = () => `<button class="v2-btn-ghost" data-action="v2modal-close">${t('common.close')}</button>`;
const openTripBtn = tr => `<button class="v2-btn-solid" data-action="open-trip" data-trip-id="${escapeAttr(tr.id)}">${t('peek.open')}</button>`;
const nextTripNow = () => tripsByNear(orderedTrips()).find(x => x.w.state !== 'none') || null;   // { tr, w }. 날짜를 안 정한 여행은 재촉하지 않는다
const tripPlace = tr => { const p = placeOf(tr.title); return p && p.c ? L4(p.c.name) : tr.title || t('mypage.trip.untitled'); };
const packMask = id => (daily && daily.pack && daily.pack[id]) | 0;
const packCount = id => [...Array(PACK.length).keys()].filter(i => packMask(id) >> i & 1).length;

function kuriLine(tr, w, mood){ // [한 줄, 누르면 하는 일]
  if(!tr) return [t('kuri.none.line'), t('kuri.none.go')];
  const v = { p: tripPlace(tr), n: w.n };
  if(mood === 'sock' || mood === 'list'){ const k = packCount(tr.id); return [t('kuri.nap.line', v), t(k ? 'kuri.pack.some' : 'kuri.pack.go', { k })]; }
  return [t('kuri.' + mood + '.line', v), t('kuri.' + mood + '.go', v)];
}
function renderNextTrip(cheer){
  const box = document.getElementById('nextTrip'); if(!box || !currentUser) return;
  const { tr, w } = nextTripNow() || {}, mood = kuriMood(w), [line, go] = kuriLine(tr, w, mood);
  const days = tr && isDate(tr.startDate) && isDate(tr.endDate) ? dayDiff(tr.startDate, tr.endDate) + 1 : 1;
  const art = kuriScene(Object.assign({ mood, days, cheer, crop: true }, w && { n: w.n }, tr && tripChecks(tr.id), tr && { pic: placePic(tr.title) || 'sky/st/88.webp' }));
  box.innerHTML = `<button class="kuri-go" data-action="kuri-open">${art}<span class="kuri-say"><b>${escapeHTML(line)}</b><i>${escapeHTML(go)}</i></span></button>`;
}
function openKuri(){
  const { tr, w } = nextTripNow() || {}, mood = kuriMood(w);
  if(!tr) return openPicks();
  ({ nap: openPeek, sock: openPack, list: openPack, door: openPlan, trip: openPlan, back: openLook })[mood](tr, w);
}

/* 갈 곳이 없을 때: 도시 세 곳 */
let picksSeen = [];
function openPicks(){
  const now = new Date(), left = CITIES.filter(c => !picksSeen.includes(c.id)), three = [];
  while(three.length < 3) three.push(left.splice(Math.floor(Math.random() * left.length), 1)[0]);
  picksSeen = three.map(c => c.id);
  openSheet(`<h3 class="pop-h">${t('pick.title')}</h3><p class="pop-p">${t('pick.how')}</p><ul class="picks">${three.map(c => { const p = escapeHTML(L4(c.name)); return `<li class="pick-city">${paneImg(cityPic(c.id, themeNow()))}<div><b>${p}</b><small>${t('pick.now', { c: clockText(cityClock(c, now)) })}</small><p>${escapeHTML(L4(cityStory(c, now, 0)))}</p><button class="line-btn" data-action="new-trip" data-city="${c.id}">${t('pick.make', { p })}</button></div></li>`; }).join('')}</ul>
    <button class="line-btn own" data-action="new-trip">${t('pick.own')}</button>`,
    `${closeBtn()}<button class="v2-btn-solid" data-action="kuri-again">${t('pick.again')}</button>`);
}

/* 한참 남았을 때: 그 계절 그곳의 이야기와 지금 해 두면 좋은 일 */
function zoneGap(c, date){ // 그곳이 여기보다 몇 시간 빠른가(반 시간 단위)
  const wall = tz => { const p = {}; new Intl.DateTimeFormat('en-CA', Object.assign({ year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }, tz && { timeZone: tz })).formatToParts(date).forEach(x => { p[x.type] = +x.value; }); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute); };
  try{ return Math.round((wall(c.tz) - wall()) / 18e5) / 2; }catch(e){ return 0; }
}
function tales(c, from, days){ // 여행하는 날의 축제, 그 계절, 그곳의 하루에서 세 줄
  const at = i => new Date(Date.parse(from + 'T12:00:00Z') + i * DAY_MS), b = storyBook(c.id), out = [];
  for(let i = 0; i < Math.min(days, 14); i++) out.push(...storiesNow(c, at(i)).fest);
  const m = (+from.slice(5, 7) + (c.lat < 0 ? 6 : 0)) % 12;
  out.push(...b[['winter', 'spring', 'summer', 'autumn'][Math.floor(m / 3)]], c.say.day, c.say.night, c.say.dawn);
  return [...new Set(out.map(L4))].slice(0, 3);
}
function openPeek(tr, w){
  const c = (placeOf(tr.title) || {}).c, p = tripPlace(tr), abroad = c && c.tz !== Intl.DateTimeFormat().resolvedOptions().timeZone;
  const todo = w.n > 90 ? [abroad ? 'todo.pass' : 'todo.wish', 'todo.stay'] : ['todo.one', 'todo.book'];
  const days = isDate(tr.endDate) ? Math.max(1, dayDiff(tr.startDate, tr.endDate) + 1) : 1, gap = c ? zoneGap(c, new Date(tr.startDate + 'T12:00:00Z')) : 0;
  const month = monthName(+tr.startDate.slice(0, 4), +tr.startDate.slice(5, 7));
  openSheet(`<div class="sheet-top">${tripImg(tr, 'big')}<div><h3 class="pop-h">${escapeHTML(c ? t('peek.title', { m: month, p }) : t('peek.titleOwn', { p, n: w.n }))}</h3><p class="pop-p">${escapeHTML(dateRangeText(tr.startDate, tr.endDate))}</p>${c ? `<p class="pop-p">${t(!gap ? 'peek.same' : gap > 0 ? 'peek.fast' : 'peek.slow', { h: Math.abs(gap) })}</p>` : ''}</div></div>
    ${c ? `<ul class="tale">${tales(c, tr.startDate, days).map(x => `<li>${escapeHTML(x)}</li>`).join('')}</ul>` : ''}
    <h4>${t('peek.todo')}</h4><ul class="todo">${todo.map(k => `<li>${t(k)}</li>`).join('')}</ul>`, closeBtn() + openTripBtn(tr));
}

/* 한 달 안: 짐 싸기. 챙긴 것은 가방 기록(daily/bag)의 pack 에 여행마다 숫자 하나로 둔다(물건 번호 = 비트 자리) */
const PACK = [
  `<rect x="11" y="6" width="26" height="36" rx="3" fill="#2f4a6b"/><circle cx="24" cy="20" r="6.500" fill="none" stroke="#dca94c" stroke-width="1.700"/><path d="M17.500 20h13M24 13.500q-4 6.500 0 13 4-6.500 0-13M17 33h14" fill="none" stroke="#dca94c" stroke-width="1.400"/>`,
  `<rect x="6" y="13" width="36" height="25" rx="4" fill="#9a5a3a"/><path d="M6 19h36" stroke="#7a4229" stroke-width="1.600"/><path d="M30 23h12v8H30q-4 0-4-4t4-4z" fill="#c07a4e"/><circle cx="31" cy="27" r="1.700" fill="#f5e2c4"/><path d="M12 13l20-6q2 0 2 2v4z" fill="#8fb39a"/>`,
  `<rect x="12" y="20" width="17" height="20" rx="4" fill="#eef0f3"/><path d="M12 27h17" stroke="#c9ced8" stroke-width="1.500"/><path d="M17 20v-7M24 20v-7" stroke="#7d8797" stroke-width="2.600" stroke-linecap="round"/><path d="M29 34q9 0 8-10t3-14" fill="none" stroke="#eef0f3" stroke-width="2.600" stroke-linecap="round"/><rect x="36.500" y="5" width="7" height="8" rx="1.500" fill="#7d8797"/>`,
  `<path d="M12 18h15v20q0 3-3 3h-9q-3 0-3-3z" fill="#7fb6bd"/><rect x="15" y="11" width="9" height="7" rx="1.500" fill="#eef0f3"/><path d="M12 26h15v7H12z" fill="#eef0f3"/><path d="M34 41V17" stroke="#c9543f" stroke-width="3.600" stroke-linecap="round"/><rect x="31" y="7" width="6" height="11" rx="1.500" fill="#fdf8ee"/><path d="M31 10.500h6M31 14h6" stroke="#c9ced8" stroke-width="1"/>`,
  `<path d="M12 8h11v18q0 3 3 4l7 2q4 2 4 6t-5 4H20q-8 0-8-8z" fill="#c9543f"/><path d="M12 8h11v5H12z" fill="#fdf8ee"/><path d="M12 19h11M12 24h11" stroke="#fdf8ee" stroke-width="2"/><path d="M37 38q0 4-5 4h-4q0-7 6-8 3 1 3 4z" fill="#fdf8ee"/>`,
  `<path d="M17 8l-11 6 4 9 5-2v20h18V21l5 2 4-9-11-6q-7 6-14 0z" fill="#e0b04a"/><path d="M15 27h18M15 33h18" stroke="#fdf8ee" stroke-width="2.600"/>`,
  `<rect x="8" y="15" width="32" height="25" rx="4" fill="#fdf8ee"/><path d="M18 15v-3q0-3 3-3h6q3 0 3 3v3" fill="none" stroke="#c9ced8" stroke-width="2.600"/><path d="M24 21v13M17.500 27.500h13" stroke="#c9543f" stroke-width="4.200" stroke-linecap="round"/>`,
  `<path d="M24 7Q7 9 5 26q5-4 9.500 0 4.500-4 9.500 0 5-4 9.500 0 4.500-4 9.500 0Q41 9 24 7z" fill="#4f8296"/><path d="M24 7q-8 6-9.500 19 4.500-4 9.500 0 5-4 9.500 0Q32 13 24 7z" fill="#7fb6bd"/><path d="M24 25v13q0 4 4 4t4-4" fill="none" stroke="#5a382e" stroke-width="2.600" stroke-linecap="round"/>`,
  `<rect x="10" y="16" width="28" height="25" rx="5" fill="#eef0f3"/><path d="M19 16V8M29 16V8" stroke="#7d8797" stroke-width="3.400" stroke-linecap="round"/><circle cx="19" cy="28" r="2.600" fill="#7d8797"/><circle cx="29" cy="28" r="2.600" fill="#7d8797"/><circle cx="24" cy="35" r="1.500" fill="#c9543f"/>`,
  `<rect x="9" y="17" width="30" height="22" rx="9" fill="#fdf8ee"/><path d="M9 26h30" stroke="#c9ced8" stroke-width="1.500"/><circle cx="24" cy="31" r="1.600" fill="#8fb39a"/><path d="M16 17V9q0-3 3-3t3 3-3 3M32 17V9q0-3-3-3t-3 3 3 3" fill="none" stroke="#fdf8ee" stroke-width="3.400" stroke-linecap="round"/>`,
  `<path d="M4 18h40v4l-2 1q0 11-9 11-8 0-8.500-9h-1Q23 34 15 34q-9 0-9-11l-2-1z" fill="#33303f"/><path d="M10 21l5 7M30 21l5 7" stroke="#fff" stroke-opacity=".45" stroke-width="2" stroke-linecap="round"/>`,
  `<path d="M17 7l-11 6 4 10 5-2v20h18V21l5 2 4-10-11-6-7 7z" fill="#6f7bb0"/><path d="M24 14v27" stroke="#fdf8ee" stroke-width="1.300"/><path d="M20 24a4 4 0 1 0 0 7 5 5 0 0 1 0-7z" fill="#f3dfb2"/><circle cx="30" cy="22" r="1.200" fill="#f3dfb2"/><circle cx="29" cy="33" r="1.200" fill="#f3dfb2"/>`,
];
let packTrip = '';
function packHead(){
  const k = packCount(packTrip), all = PACK.length, own = tripChecks(packTrip), full = k === all;
  return `${kuriMini(full ? 'glad' : k ? 'open' : 'sleep')}<div><h3 class="pop-h">${t('pack.title')}</h3><p class="pack-now" aria-live="polite">${t(full ? 'pack.done' : k ? 'pack.now' : 'pack.zero', { k, r: all - k })}</p><i class="bar"><i style="width:${100 * k / all}%"></i></i>${own.all ? `<p class="pop-p">${t('pack.own', own)}</p>` : ''}</div>`;
}
function openPack(tr){
  packTrip = tr.id;
  openSheet(`<div class="sheet-top pack-top">${packHead()}</div><p class="pop-p pack-how">${t('pack.how')}</p><div class="pack-grid">${PACK.map((art, i) => `<button data-action="pack" data-i="${i}" aria-pressed="${!!(packMask(tr.id) >> i & 1)}"><svg viewBox="0 0 48 48" aria-hidden="true">${art}</svg><span>${t('pack.i' + i)}</span></button>`).join('')}</div>`, closeBtn() + openTripBtn(tr));
}
function packToggle(btn){
  if(!daily || !packTrip) return;
  const v = packMask(packTrip) ^ (1 << +btn.dataset.i), p = daily.pend.bag, tr = trips.find(x => x.id === packTrip);
  (daily.pack || (daily.pack = {}))[packTrip] = v; (p.pack || (p.pack = {}))[packTrip] = v;
  dailyKeep(); dailySend();
  btn.setAttribute('aria-pressed', !!(v >> +btn.dataset.i & 1));
  const top = document.querySelector('.pack-top'); top.innerHTML = packHead(); top.querySelector('.kuri-mini').classList.add('cheer');
  renderNextTrip();
  if(tr && packCount(packTrip) === PACK.length) tripTreat(tripCity(tr), 401);   // 다 챙겼으면 오늘의 한 칸
}

/* 내일 떠나거나 여행 중일 때: 그날 일정. 이 기기에 저장된 사본에서만 읽는다 */
function openPlan(tr, w){
  const st = warmCacheRead(tr.id), today = todayLocalStr(), on = w.state === 'on', day = st && (on ? st.days.find(d => d.date === today) : st.days[0]);
  const rows = ((day && day.items) || []).filter(x => (x.place || '').trim() || x.time), now = new Date().getHours() * 60 + new Date().getMinutes(), next = on ? rows.find(x => minOf(x.time) !== null && minOf(x.time) >= now) : null;
  const idea = L4(WINGING_PROMPTS[dayNo(today) % WINGING_PROMPTS.length]);
  const body = !st ? `<p class="plan-none">${t('plan.noCopy')}</p>` : rows.length
    ? `<ul class="plan">${rows.map(x => `<li${x === next ? ' class="next"' : ''}><time>${escapeHTML(x.time || '')}</time><span>${escapeHTML(x.place || '')}</span></li>`).join('')}</ul>`
    : on ? `<p class="plan-none">${t('plan.noneToday')}</p><p class="idea">${escapeHTML(idea)}</p>` : `<p class="plan-none">${t('plan.noneFirst')}</p>`;
  openSheet(`<div class="sheet-top">${tripImg(tr, 'big')}<div><h3 class="pop-h">${t(on ? 'plan.today' : 'plan.first')}</h3><p class="pop-p">${escapeHTML(dateText(on ? today : tr.startDate))}</p></div></div>${body}`, closeBtn() + openTripBtn(tr));
}

/* 다녀온 뒤 사흘: 돌아보기 */
function openLook(tr){
  const st = warmCacheRead(tr.id), days = isDate(tr.endDate) ? Math.max(1, dayDiff(tr.startDate, tr.endDate) + 1) : 1;
  const places = st ? st.days.reduce((n, d) => n + d.items.filter(x => (x.place || '').trim()).length, 0) : 0, sums = st ? Object.entries(tripTotals(st)) : [];
  const told = [t(days === 1 ? 'look.day1' : 'look.days', { n: days }), st && t('look.places', { n: places }), st && (sums.length ? t('look.spent', { m: sums.map(([cur, n]) => money(n, cur)).join(' + ') }) : t('look.spent0'))].filter(Boolean);
  const mine = daily && daily.got.length;
  openSheet(`<div class="sheet-top">${tripImg(tr, 'big')}<div><h3 class="pop-h">${escapeHTML(t('look.title', { p: tripPlace(tr) }))}</h3>${told.map(x => `<p class="look">${escapeHTML(x)}</p>`).join('')}</div></div>${stampAsk(tripCity(tr))}${mine ? `<p class="pop-p">${t('look.stick')}</p>` : ''}${tripFilled(tr).length ? `<button class="line-btn" data-action="twin-open" data-trip-id="${escapeAttr(tr.id)}">${t('twin.open')}</button>` : ''}`,
    closeBtn() + (mine ? `<button class="v2-btn-solid" data-action="attach-trip" data-trip-id="${escapeAttr(tr.id)}">${t('stk.attach')}</button>` : openTripBtn(tr)));
}
