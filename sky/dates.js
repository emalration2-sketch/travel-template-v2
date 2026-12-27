/* 날짜 한 번에 넣기: 떠나는 날과 돌아오는 날만 고르면 날짜별 일정 칸을 맞춰 준다.
   적어 둔 것은 지우지 않는다. 어떻게 바뀌는지는 누르기 전에 글로 먼저 보여 준다. */
const DATES_MAX = 60;
const dayBlank = d => !(d.label || '').trim() && d.items.every(isBlank);
function planDates(days, a, b){ // [{ date, day }] 순서대로. day 가 없으면 새로 만들 날. keep: 날짜를 비워 뒤에 두는 날, drop: 없어지는 빈 날
  const n = dayDiff(a, b) + 1, dates = [...Array(n)].map((_, i) => new Date(Date.parse(a + 'T12:00:00Z') + i * DAY_MS).toISOString().slice(0, 10));
  const inside = d => isDate(d.date) && d.date >= a && d.date <= b, dated = days.filter(d => isDate(d.date));
  const slot = {}; let rest = [];
  // 길이가 같은데 날짜가 벗어나면 여행을 통째로 옮기는 것이다. 겹치는 날이 있는 채로 길이가 달라지면 날짜가 맞는 날은 제자리에 둔다
  const byDate = dated.some(inside) && !(days.length === n && !dated.every(inside));
  if(!byDate){ days.forEach((d, i) => { if(i < n) slot[dates[i]] = d; else rest.push(d); }); }
  else{
    days.forEach(d => { if(inside(d) && !slot[d.date]) slot[d.date] = d; else rest.push(d); });
    const free = dates.filter(x => !slot[x]);
    rest = rest.filter(d => { if(isDate(d.date) && !inside(d) || !free.length) return true; slot[free.shift()] = d; return false; });
  }
  return { rows: dates.map(date => ({ date, day: slot[date] })), keep: rest.filter(d => !dayBlank(d)), drop: rest.filter(dayBlank), moved: !byDate && dated.some((d, i) => d.date !== dates[days.indexOf(d)]) };
}
function openDates(){
  if(!startEdit()) return;
  const m = deriveTripMeta(state), field = (id, key, v) => `<label class="date-pick"><span>${t(key)}</span><input type="date" id="${id}" min="2000-01-01" max="2099-12-31" value="${v}"></label>`;
  openSheet(`<h3 class="pop-h">${t('dates.title')}</h3><p class="pop-p">${t('dates.how')}</p><div class="date-row">${field('datesFrom', 'dates.from', m.startDate)}${field('datesTo', 'dates.to', m.endDate)}</div><p class="dates-say" id="datesSay" aria-live="polite"></p>`,
    `${closeBtn()}<button class="v2-btn-solid" data-action="dates-apply" id="datesApply">${t('dates.apply')}</button>`);
  datesSay();
}
function datesPicked(){ const v = id => document.getElementById(id).value; return [v('datesFrom'), v('datesTo')]; }
function datesInput(el){
  const to = document.getElementById('datesTo'), was = to.dataset.auto === '1' || !to.value;
  if(el.id === 'datesTo') delete to.dataset.auto;
  else if(was && isDate(el.value)){ to.value = new Date(Date.parse(el.value + 'T12:00:00Z') + (state.days.length - 1) * DAY_MS).toISOString().slice(0, 10); to.dataset.auto = '1'; }   // 돌아오는 날은 지금 길이에 맞춰 먼저 채워 둔다
  datesSay();
}
function datesSay(){
  const [a, b] = datesPicked(), ok = isDate(a) && isDate(b), n = ok ? dayDiff(a, b) + 1 : 0;
  const bad = !ok ? 'dates.need' : n < 1 ? 'dates.order' : n > DATES_MAX ? 'dates.long' : '';
  document.getElementById('datesApply').disabled = !!bad;
  const say = document.getElementById('datesSay'); say.classList.toggle('bad', !!bad && ok);
  if(bad){ say.textContent = t(bad, { n: DATES_MAX }); return; }
  const p = planDates(state.days, a, b), fresh = p.rows.filter(r => !r.day).length;
  say.textContent = [t(n === 1 ? 'dates.span1' : 'dates.span', { n }), p.moved && t('dates.move'), fresh && t('dates.fresh', { k: fresh }), p.drop.length && t('dates.drop', { k: p.drop.length }), p.keep.length && t('dates.keep', { k: p.keep.length })].filter(Boolean).join(' ');
}
function applyDates(){
  const [a, b] = datesPicked(); if(!isDate(a) || !isDate(b)) return;
  const n = dayDiff(a, b) + 1; if(n < 1 || n > DATES_MAX || !startEdit()) return;
  const p = planDates(state.days, a, b), patch = {};
  const put = (d, date) => { if(d.date !== date){ d.date = date; patch['days.' + d.id + '.date'] = date; } return d; };
  state.days = p.rows.map(r => {
    if(r.day) return put(r.day, r.date);
    const d = { id: uid(), date: r.date, label: '', items: [{ id: uid(), time: '', place: '', memo: '', expenses: [] }] };
    patch['days.' + d.id] = tripStateToContentDoc({ days: [d], notes: [], links: [], travelers: [] }).days[d.id];
    return d;
  }).concat(p.keep.map(d => put(d, '')));
  p.drop.forEach(d => { patch['days.' + d.id] = firebase.firestore.FieldValue.delete(); });
  patch.dayOrder = state.days.map(d => d.id);
  queuePatch(patch); renderDays(); save();
  v2ModalClose(); showToast(t('dates.done'));
}
