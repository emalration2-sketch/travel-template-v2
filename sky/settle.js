/* 정산: 지출마다 낸 사람(by)과 나눌 사람(who, 없으면 모두)을 고르면 누가 누구에게 얼마를 보내면 되는지 셈한다.
   사람은 여행자 이름으로 적는다. 앱 계정이 없는 사람과도 나눌 수 있게. */
const NO_CENTS = ['원', 'KRW', '엔', 'JPY', '동', 'VND'];
const ME_WORDS = () => Object.values(I18N).map(x => x['common.traveler.me']);
const tripNow = () => trips.find(x => x.id === currentTripId) || {};
// '나'는 여행을 만든 사람이 적은 말이라, 다른 사람이 볼 때는 방장 이름으로 바꿔 보여 준다
const hostName = () => currentUser && state.ownerUid && state.ownerUid !== currentUser.uid ? (tripNow().memberNames || {})[state.ownerUid] || '' : '';
const personName = n => hostName() && ME_WORDS().includes(n) ? hostName() : n;
const eachExpense = (st, fn) => st.days.forEach(d => d.items.forEach(it => (it.expenses || []).forEach(ex => fn(ex, it, d))));
function peopleOf(st){ const out = new Set(st.travelers || []); eachExpense(st, ex => { if(ex.by) out.add(ex.by); }); return [...out]; }   // 이름을 지운 사람도 돈을 냈으면 남긴다
function settle(st){ // { none: 낸 사람을 안 고른 지출 수, sums: 화폐마다 { cur, each:[[이름, 낸 돈, 쓴 몫]], moves:[[보낼 사람, 받을 사람, 얼마]] } }
  const all = peopleOf(st), by = {}; let none = 0;
  eachExpense(st, ex => {
    const n = parseFloat(ex.amount); if(!n) return;
    if(!ex.by){ none++; return; }
    const cur = (ex.currency || '').trim() || '-', who = ex.who && ex.who.length ? ex.who : all, s = by[cur] || (by[cur] = { cur, paid: {}, share: {} });
    s.paid[ex.by] = (s.paid[ex.by] || 0) + n;
    who.forEach(p => { s.share[p] = (s.share[p] || 0) + n / who.length; });
  });
  return { none, sums: Object.values(by).map(s => settleOne(s, all)) };
}
function settleOne({ cur, paid, share }, all){
  // 나눈 몫은 끝까지 그대로 더하고 마지막에 한 번만 반올림한다. 지출마다 반올림하면 1원짜리 송금이 생긴다
  const unit = NO_CENTS.includes(cur) ? 1 : 100, r = x => Math.round((x || 0) * unit), names = [...new Set([...all, ...Object.keys(share)])].filter(p => paid[p] || share[p]);
  const left = names.map(p => ({ p, n: Math.round(((paid[p] || 0) - (share[p] || 0)) * unit) }));
  const owe = left.filter(x => x.n < 0).map(x => ({ p: x.p, n: -x.n })).sort((a, b) => b.n - a.n), get = left.filter(x => x.n > 0).sort((a, b) => b.n - a.n), moves = [];
  while(owe.length && get.length){
    const a = owe[0], b = get[0], n = Math.min(a.n, b.n);
    moves.push([a.p, b.p, n / unit]); a.n -= n; b.n -= n;
    if(!a.n) owe.shift(); if(!b.n) get.shift();
  }
  return { cur, each: names.map(p => [p, r(paid[p]) / unit, r(share[p]) / unit]), moves };
}

/* ---------- 지출 칸에 나오는 정산 ---------- */
const moveText = ([a, b, n], cur) => `${personName(a)} → ${personName(b)} ${money(n, cur)}`;
function renderSettle(){
  const box = document.getElementById('settleBox'), alone = document.getElementById('settleAlone'), st = settle(state), many = state.travelers.length > 1, any = st.none || st.sums.length;
  alone.innerHTML = any && !many ? `<div class="settle-alone" data-noprint><p>${t('settle.alone')}</p><button class="line-btn" data-action="open-people">${t('settle.people')}</button></div>` : '';
  if(!any || !many){ box.innerHTML = ''; return; }
  const pick = `<button class="line-btn" data-action="open-payers" data-noprint>${t('settle.pick')}</button>`;
  if(!st.sums.length){ box.innerHTML = `<section class="settle" data-noprint><h3>${t('settle.title')}</h3><p>${t('settle.ask')}</p>${pick}</section>`; return; }
  const rows = st.sums.flatMap(s => s.moves.map(([a, b, n]) => `<li><span>${escapeHTML(personName(a))}</span>${icon('to')}<span>${escapeHTML(personName(b))}</span> <b>${escapeHTML(money(n, s.cur))}</b></li>`));
  box.innerHTML = `<section class="settle"><h3>${t('settle.title')}</h3>
    ${rows.length ? `<ul class="settle-list">${rows.join('')}</ul>` : `<p>${t('settle.even')}</p>`}
    ${st.none ? `<p class="settle-left">${t('settle.left', { n: st.none })}</p>` : ''}
    <details class="settle-how" data-noprint><summary>${t('settle.how')}${icon('down')}</summary>${st.sums.map(s => `<table><tr><th></th><th>${t('settle.paid')}</th><th>${t('settle.share')}</th></tr>${s.each.map(([p, a, b]) => `<tr><td>${escapeHTML(personName(p))}</td><td>${escapeHTML(money(a, s.cur))}</td><td>${escapeHTML(money(b, s.cur))}</td></tr>`).join('')}</table>`).join('')}</details>
    <div class="settle-go" data-noprint>${rows.length ? `<button class="line-btn" data-action="settle-send">${t('settle.send')}</button>` : ''}${st.none ? pick : ''}</div></section>`;
}
const paidBy = ex => ex.by ? `<small class="exp-by">${escapeHTML(t('settle.by', { p: personName(ex.by) }))}${ex.who && ex.who.length ? ` <span>${escapeHTML(t('settle.only', { p: ex.who.map(personName).join(', ') }))}</span>` : ''}</small>` : '';
async function sendSettle(){
  const text = [t('settle.head', { title: (state.title || '').trim() || t('mypage.trip.untitled') }), ...settle(state).sums.flatMap(s => s.moves.map(m => moveText(m, s.cur)))].join('\n');
  if(navigator.share && matchMedia('(pointer: coarse)').matches){ try{ await navigator.share({ text }); return; }catch(e){ if(e && e.name === 'AbortError') return; } }
  try{ await navigator.clipboard.writeText(text); showToast(t('settle.copied')); }catch(e){ alert(text); }
}

/* ---------- 지출을 적을 때: 낸 사람과 나눌 사람 ---------- */
let modalBy = '', modalWho = null, lastBy = { tid: '', p: '' };   // modalWho: null 이면 모두
const chips = (names, on, act) => names.map(p => `<button type="button" class="who-chip" data-action="${act}" data-p="${escapeAttr(p)}" aria-pressed="${on(p)}">${escapeHTML(personName(p))}</button>`).join('');
function modalPeople(ex){ // ex: 고치는 지출. 없으면 새 지출
  modalBy = ex ? ex.by || '' : lastBy.tid === currentTripId && state.travelers.includes(lastBy.p) ? lastBy.p : '';
  modalWho = ex && ex.who && ex.who.length ? ex.who.slice() : null;
  paintModalPeople();
}
function paintModalPeople(){
  const all = [...new Set([...state.travelers, ...(modalBy ? [modalBy] : []), ...(modalWho || [])])];
  document.getElementById('mPeople').hidden = all.length < 2;
  document.getElementById('mBy').innerHTML = chips(all, p => p === modalBy, 'pick-by');
  document.getElementById('mWho').innerHTML = chips(all, p => !modalWho || modalWho.includes(p), 'pick-who');
}
function pickBy(p){ modalBy = modalBy === p ? '' : p; paintModalPeople(); refocusChip('mBy', p); }
function pickWho(p){
  const all = [...document.querySelectorAll('#mWho button')].map(b => b.dataset.p), now = modalWho || all, next = now.includes(p) ? now.filter(x => x !== p) : all.filter(x => x === p || now.includes(x));
  if(!next.length){ showToast(t('settle.oneLeast')); return; }
  modalWho = next.length === all.length ? null : next;
  paintModalPeople(); refocusChip('mWho', p);
}
const refocusChip = (box, p) => { const b = [...document.querySelectorAll(`#${box} button`)].find(x => x.dataset.p === p); if(b) b.focus({ preventScroll: true }); };
function putPeople(ex){ // 고른 것만 남긴다
  if(modalBy) ex.by = modalBy; else delete ex.by;
  if(modalWho) ex.who = modalWho.slice(); else delete ex.who;
  if(modalBy) lastBy = { tid: currentTripId, p: modalBy };
}

/* ---------- 낸 사람을 한꺼번에 고르기 ---------- */
let payerRows = [];
function openPayers(){
  if(!mayEdit()) return;
  payerRows = []; eachExpense(state, (ex, it, d) => { if(!ex.by && parseFloat(ex.amount)) payerRows.push([d.id, it.id, ex.id]); });
  if(payerRows.length) paintPayers();
}
function paintPayers(){
  const rows = payerRows.map(([d, i, e]) => { const it = findItem(d, i), ex = it && it.expenses.find(x => x.id === e); return ex && { ex, it, key: [d, i, e].join('/') }; }).filter(Boolean), left = rows.filter(r => !r.ex.by).length;
  const at = document.getElementById('v2ModalBody').scrollTop;
  openSheet(`<h3 class="pop-h">${t('settle.pick')}</h3><p class="pop-p">${t('settle.pickHow')}</p>
    ${left > 1 || (left && rows.length > 1) ? `<div class="payer-all"><p>${t('settle.bulk')}</p><div class="who-row">${chips(state.travelers, () => false, 'payer-all')}</div></div>` : ''}
    <ul class="payers">${rows.map(({ ex, it, key }) => `<li class="payer-row" data-key="${escapeAttr(key)}"><p><span>${escapeHTML(ex.name || '')}${it.place ? `<small>${escapeHTML(it.place)}</small>` : ''}</span><b>${escapeHTML(money(ex.amount, ex.currency))}</b></p><div class="who-row">${chips(state.travelers, p => p === ex.by, 'payer')}</div></li>`).join('')}</ul>`, closeBtn());
  document.getElementById('v2ModalBody').scrollTop = at;
}
function setPayer(key, p){
  const [d, i, e] = key.split('/'); catchUpExpenses(d, i);
  const it = findItem(d, i), ex = it && it.expenses.find(x => x.id === e); if(!ex) return;
  if(ex.by === p) delete ex.by; else ex.by = p;
  queueExpenseList('days.' + d + '.items.' + i + '.expenses', it.expenses);
}
function pickPayer(btn){ if(!mayEdit()) return; setPayer(btn.closest('.payer-row').dataset.key, btn.dataset.p); payersDone(); }
function pickPayerAll(p){
  if(!mayEdit()) return;
  payerRows.forEach(k => { const it = findItem(k[0], k[1]), ex = it && it.expenses.find(x => x.id === k[2]); if(ex && !ex.by) setPayer(k.join('/'), p); });
  payersDone();
}
function payersDone(){ paintPayers(); renderExpenseTab(); save(); }

/* ---------- 함께 쓴 사람 적기 ---------- */
function openPeople(){ if(mayEdit()) paintPeople(); }
function paintPeople(){
  const tr = tripNow(), others = (tr.members || []).filter(u => u !== tr.ownerUid).map(u => (tr.memberNames || {})[u]).filter(n => n && !state.travelers.includes(n));
  openSheet(`<h3 class="pop-h">${t('settle.people')}</h3><p class="pop-p">${t('settle.peopleHow')}</p><p class="people-now">${escapeHTML(state.travelers.map(personName).join(', '))}</p>
    ${others.length ? `<div class="people-add"><p>${t('settle.members')}</p><div class="who-row">${chips(others, () => false, 'people-add')}</div></div>` : ''}
    <div class="people-line"><input id="peopleInput" type="text" maxlength="30" autocomplete="off" enterkeyhint="done" aria-label="${t('sched.travelers.add.ph')}" placeholder="${t('sched.travelers.add.ph')}"><button class="line-btn" data-action="people-type">${t('settle.add')}</button></div>`, closeBtn());
}
function addPerson(name){
  const v = String(name || '').trim(); if(!v || !mayEdit() || !joinTraveler(v)) return;
  paintPeople(); document.getElementById('peopleInput').focus();
}
