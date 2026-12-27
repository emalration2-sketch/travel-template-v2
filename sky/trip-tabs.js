/* 여행 하나의 메모, 지출, 자료모음 칸 */

/* ---------- 메모 ---------- */
function chkRowHTML(n, it){
  const at = `data-note-id="${escapeAttr(n.id)}" data-item-id="${escapeAttr(it.id)}"`;
  return `<div class="chk-row${it.done ? ' done' : ''}" ${at}>
    <input type="checkbox" class="chk-box" data-action="note-check" ${at}${it.done ? ' checked' : ''} aria-label="${escapeAttr(it.text || t('note.item.check.aria'))}">
    <input type="text" class="chk-text edit-only" data-scope="note-item" ${at} value="${escapeAttr(it.text || '')}" placeholder="${t('note.item.ph')}">
    <span class="chk-text-view view-only">${escapeHTML(it.text || '')}</span>
    <button class="chk-del edit-only" data-action="note-del-item" ${at} aria-label="${t('note.item.delete.aria')}">${icon('x')}</button>
  </div>`;
}
function noteHTML(n, idx, arr){
  const id = `data-note-id="${escapeAttr(n.id)}"`, total = arr ? arr.length : 1;
  const head = `<div class="note-row">
      <input type="text" class="note-title" placeholder="${t('note.title.ph')}" data-scope="note" ${id} data-field="title" value="${escapeAttr(n.title||'')}">
      <span class="note-tools edit-only">${arrowsHTML('move-note', id, !idx, idx === total - 1)}<button class="item-del" data-action="delete-note" ${id} aria-label="${t('common.delete')}">${icon('x')}</button></span>
    </div>`;
  const swap = key => `<button class="note-mode-switch" data-action="note-toggle-mode" ${id}>${t(key)}</button>`;
  if(n.mode !== 'checklist') return `<div class="note-card" ${id}>${head}
    <textarea class="note-content edit-only" placeholder="${t('note.content.ph')}" rows="2" data-scope="note" ${id} data-field="content">${escapeHTML(n.content||'')}</textarea>
    <div class="note-content-view view-only" id="note-view-${n.id}">${linkify(n.content||'')}</div>
    <div class="note-actions edit-only">${swap('note.toChecklist')}</div>
  </div>`;
  const items = noteItemsOf(n), done = items.filter(i => i.done), all = items.length, k = done.length;
  return `<div class="note-card" ${id}>${head}
    ${all ? `<p class="note-sum">${k === all ? t('note.sumAll') : t('note.sum', { n: all, k })}</p><span class="bar"><i style="width:${Math.round(k / all * 100)}%"></i></span>` : ''}
    <div class="chk-list">${items.filter(i => !i.done).map(it => chkRowHTML(n, it)).join('')}</div>
    ${k ? `<button class="note-done-head${noteDoneCollapsed.has(n.id) ? ' collapsed' : ''}" data-action="note-toggle-done" ${id}>${t('note.doneHead', { n: k })}${icon('down')}</button>
      <div class="note-done-list">${done.map(it => chkRowHTML(n, it)).join('')}</div>` : ''}
    <div class="note-actions edit-only"><button class="chk-add" data-action="note-add-item" ${id}>${t('note.addItem')}</button>${swap('note.toMemo')}</div>
  </div>`;
}
function renderNotes(){
  document.getElementById('notesContainer').innerHTML = state.notes.map(noteHTML).join('') || emptyHTML(t('note.empty'), goBtn('write-note', 'note.write', 1) + goBtn('note-pack', 'note.pack'));
  applyModeLock();
  growNoteAreas();
  renderMemberLog();
}
function writeNote(){
  if(!startEdit()) return;
  addNote();
  focusField(`.note-card[data-note-id="${CSS.escape(state.notes[state.notes.length - 1].id)}"] .note-title`);
}
function writePackNote(){ // 꾸리가 챙기는 열두 가지를 미리 적어 둔 준비물 목록. 고쳐 쓰라고 메모로 만든다
  if(!startEdit()) return;
  const had = state.notes.find(n => n.mode === 'checklist' && n.title === t('note.packTitle'));
  if(had){ showToast(t('note.packHad')); flashNew(`.note-card[data-note-id="${CSS.escape(had.id)}"]`); return; }
  addNote({ title: t('note.packTitle'), mode: 'checklist', items: PACK.map((_, i) => ({ id: uid(), text: t('pack.i' + i), done: false })) });
}

/* ---------- 지출 ---------- */
const curTag = { get last(){ let c = ''; state.days.forEach(d => d.items.forEach(it => it.expenses.forEach(ex => { if((ex.currency || '').trim()) c = ex.currency; }))); return c; } };
const canSpend = () => state.days.some(d => d.items.some(it => !isBlank(it)));
const dayName = (d, i) => dateText(d.date) || t('sched.dayN', { n: i + 1 });
function renderExpenseTab(){
  const totals = Object.entries(tripTotals(state)), sumEl = document.getElementById('expenseSummary'), one = totals.length === 1;
  const days = state.days.map((d, i) => ({ d, i, rows: d.items.flatMap(it => it.expenses.map(ex => ({ ex, it }))), sums: Object.entries(tripTotals({ days: [d] })) })).filter(x => x.rows.length);
  sumEl.innerHTML = totals.map(([cur, sum]) => `<div class="sum-card"><div class="sum-cur">${t('expense.total', { cur: escapeHTML(cur) })}</div><div class="sum-amt" data-target="${sum}">0</div></div>`).join('');
  sumEl.querySelectorAll('.sum-amt').forEach(el => animateCountUp(el, parseFloat(el.dataset.target || '0')));
  const most = Math.max(...days.map(x => one ? x.sums[0][1] : 0), 1);
  document.getElementById('expenseList').innerHTML = !days.length
    ? canSpend() ? `<div class="empty"><p>${t('expense.empty')}</p><div class="empty-go">${goBtn('spend', 'exp.write', 1)}</div></div>` : `<div class="empty"><p>${t('exp.noPlan')}</p><div class="empty-go">${goBtn('write-day', 'day.write', 1)}</div></div>`
    : `<button class="glow-btn spend" data-action="spend" data-noprint>${t('exp.write')}</button>` + days.map(({ d, i, rows, sums }) => `<section class="exp-day">
      <h3><span>${escapeHTML(dayName(d, i))}</span><b class="exp-daysum">${escapeHTML(sums.map(([c, n]) => money(n, c)).join(', '))}</b></h3>
      ${one && days.length > 1 ? `<span class="bar"><i style="width:${Math.max(2, Math.round(sums[0][1] / most * 100))}%"></i></span>` : ''}
      ${rows.map(({ ex, it }) => { const at = `data-day-id="${d.id}" data-item-id="${it.id}" data-exp-id="${ex.id}"`; return `<div class="exp-row">
        <div class="exp-what"><span>${escapeHTML(ex.name||'')}</span>${it.place ? `<small>${escapeHTML(it.place)}</small>` : ''}${ex.note ? `<small class="exp-note">${escapeHTML(ex.note)}</small>` : ''}${paidBy(ex)}</div>
        <span class="exp-amt">${escapeHTML(money(ex.amount, ex.currency))}</span>
        <div class="exp-actions edit-only"><button class="exp-edit" data-action="edit-expense" ${at}>${t('common.edit')}</button><button class="exp-del" data-action="delete-expense" ${at}>${t('common.delete')}</button></div>
      </div>`; }).join('')}
    </section>`).join('');
  renderSettle();
}
let spendFromView = false;   // 보던 중에 적으러 왔으면 닫을 때 보기로 돌려보낸다
function openSpend(){
  const was = currentMode; if(!startEdit()) return;
  const today = todayLocalStr(), pick = d => d && d.items.find(it => !isBlank(it)), d = [state.days.find(x => x.date === today), ...state.days].find(pick);
  openExpenseModal(d.id, pick(d).id);
  spendFromView = was === 'view';
  const sel = document.getElementById('mWhere');
  sel.innerHTML = state.days.map((x, i) => { const its = x.items.filter(it => !isBlank(it)); return its.length ? `<optgroup label="${escapeAttr(dayName(x, i))}">${its.map(it => `<option value="${x.id}/${it.id}">${escapeHTML([it.time, it.place || (it.memo || '').split('\n')[0] || t('exp.unnamed')].filter(Boolean).join(' '))}</option>`).join('')}</optgroup>` : ''; }).join('');
  sel.value = modalDayId + '/' + modalItemId;
  document.getElementById('mWhereRow').hidden = false; document.getElementById('modalContext').hidden = true;
}
function spendAt(v){ [modalDayId, modalItemId] = v.split('/'); editingExpenseId = null; renderModalEntries(); }

/* ---------- 자료모음 ---------- */
const hostOf = u => { try{ return new URL(normalizeUrl(u)).hostname.replace(/^www\./, ''); }catch(e){ return ''; } };
function linkBtnHTML(l){
  // URL 미입력 상태면 href 를 아예 안 붙인다 — href="#" + target="_blank" 조합은
  // 모바일 브라우저/인앱 웹뷰에서 표준과 다르게 처리되어(새 탭 대신 새로고침 등)
  // 로그인 상태에서 앱이 마이페이지로 튕기는 현상으로 이어질 수 있다.
  const has = !!(l.url && l.url.trim());
  return `<a class="link-btn view-only"${has ? ` href="${escapeAttr(normalizeUrl(l.url))}" target="_blank" rel="noopener"` : ''}><span>${escapeHTML(l.label || t('mat.link.fallback'))}</span>${has ? `<small>${escapeHTML(hostOf(l.url))}</small>${icon('go')}` : `<small>${t('mat.link.noUrl')}</small>`}</a>`;
}
function linkHTML(l){
  const id = `data-link-id="${escapeAttr(l.id)}"`;
  return `<div class="link-card" ${id}>
    <div class="link-edit edit-only">
      <input type="text" class="link-label" placeholder="${t('mat.link.label.ph')}" data-scope="link" ${id} data-field="label" value="${escapeAttr(l.label||'')}">
      <button class="item-del" data-action="delete-link" ${id} aria-label="${t('common.delete')}">${icon('x')}</button>
      <input type="text" class="link-url" inputmode="url" placeholder="${t('mat.link.url.ph')}" data-scope="link" ${id} data-field="url" value="${escapeAttr(l.url||'')}">
    </div>
    ${linkBtnHTML(l)}
  </div>`;
}
function renderMaterials(){
  const atts = Array.isArray(state.attachments) ? state.attachments : [], add = document.getElementById('attAddBtn');
  document.getElementById('linksContainer').innerHTML = state.links.map(linkHTML).join('') || emptyHTML(t('mat.link.empty'), goBtn('write-link', 'mat.link.write'));
  document.getElementById('attCount').textContent = atts.length ? atts.length + ' / 20' : '';
  document.getElementById('attList').innerHTML = atts.map(attThumbHTML).join('') || emptyHTML(t('mat.image.empty'), goBtn('write-image', 'mat.image.write'));
  if(add) add.disabled = atts.length >= 20;
  applyModeLock();
}
function writeLink(){
  if(!startEdit()) return;
  addLink();
  focusField(`.link-card[data-link-id="${CSS.escape(state.links[state.links.length - 1].id)}"] .link-label`);
}
function attThumbHTML(a){
  const src = attachmentsCache[a.id], id = `data-att-id="${escapeAttr(a.id)}"`, isMine = !!(currentUser && a.uploaderUid === currentUser.uid), hiddenForMe = !!a.private && !isMine && !src;
  const media = src ? `<img class="att-img" src="${escapeAttr(src)}" alt="${escapeAttr(a.name || t('mat.image.alt'))}" data-action="att-open" ${id}>`
    : hiddenForMe ? `<span class="att-img att-private-lock" aria-label="${t('mat.image.privateHidden')}">${icon('shut')}</span>` : `<span class="att-img" data-action="att-open" ${id}></span>`;
  return `<div class="att-thumb" ${id}>
    <div class="att-img-wrap">${media}
      ${isMine ? `<button class="att-private-toggle edit-only" data-action="att-toggle-private" ${id} aria-label="${a.private ? t('mat.image.makePublic') : t('mat.image.makePrivate')}">${icon(a.private ? 'shut' : 'open')}</button>` : ''}
      <button class="att-del edit-only" data-action="att-delete" ${id} aria-label="${t('common.delete')}">${icon('x')}</button>
    </div>
    <input class="att-name" data-scope="att" ${id} data-field="name" value="${escapeAttr(a.name || '')}" placeholder="${t('mat.image.name.ph')}">
  </div>`;
}
