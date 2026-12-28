/* 일행 질문: 같은 여행의 사람들이 같은 질문에 답한다. 내 답을 적어야 다른 사람의 답이 열린다.
   서버(firestore.rules)도 답하지 않은 사람에게는 답을 주지 않는다.
   trips/{t}/asks/who = { [질문]: { [uid]: 답한 날 }, last: 마지막에 바뀐 질문 }   누가 답했는지만. 글은 없다
   trips/{t}/asks/{질문}/by/{uid} = { t: 답 } */
const ASKS = { // 앞 글자: b 떠나기 전, o 여행 중, a 다녀온 뒤. [한국어, English, 日本語, 中文]
  b01: ['이번 여행에서 꼭 먹고 싶은 것 하나는?', 'What’s the one thing you must eat on this trip?', '今回の旅で必ず食べたいものを一つ挙げるなら？', '这次旅行一定要吃到的一样东西是？'],
  b02: ['가방에 몰래 넣어 갈 것 같은 물건은?', 'What will you sneak into your bag?', 'こっそりかばんに入れていきそうなものは？', '你会偷偷塞进包里的东西是？'],
  b03: ['여행할 때 계획대로 움직이나요, 그때그때 정하나요?', 'Stick to the plan, or decide as you go?', '計画どおりに動く派？その場で決める派？', '按计划走，还是走到哪算到哪？'],
  b04: ['여행지의 아침, 일찍 나서기와 늦잠 중에 고른다면?', 'Mornings away: out early, or sleep in?', '旅先の朝は、早起きして出かける？ゆっくり寝る？', '旅途中的早晨，早早出门还是睡个懒觉？'],
  b05: ['이번에 꼭 찍고 싶은 사진 한 장은?', 'What’s the one photo you want to come home with?', '今回どうしても撮りたい一枚は？', '这次最想拍到的一张照片是？'],
  b06: ['일행에게 미리 부탁해 두고 싶은 것은?', 'What would you like to ask of the others before you go?', '一緒に行く人に、先にお願いしておきたいことは？', '想提前拜托同伴的一件事是？'],
  b07: ['가는 길에 듣고 싶은 노래 한 곡은?', 'Which song do you want for the way there?', '行きの道で聴きたい一曲は？', '去的路上想听哪一首歌？'],
  b08: ['돈을 조금 더 써도 아깝지 않은 것은?', 'What’s worth spending a little extra on?', '少し多めにお金を使っても惜しくないものは？', '多花一点钱也不心疼的是什么？'],
  b09: ['이번 여행에서 이것만은 하고 싶지 않다는 것은?', 'What’s the one thing you’d rather not do?', 'これだけはしたくない、ということは？', '唯独不想做的一件事是？'],
  b10: ['하루가 통째로 빈다면 혼자 가 보고 싶은 곳은?', 'If you had a whole day alone, where would you go?', '丸一日空いたら、一人で行ってみたい場所は？', '如果空出一整天，你想独自去哪里？'],
  b11: ['우리 중 길을 제일 잘 찾을 것 같은 사람은?', 'Who among us will be best at finding the way?', '私たちの中で、いちばん道を見つけるのが上手そうな人は？', '我们当中谁最会找路？'],
  b12: ['여행이 끝났을 때 어떤 기분이면 좋을까요?', 'How do you hope to feel when it’s over?', '旅が終わったとき、どんな気持ちでいたいですか？', '旅行结束时，你希望是什么心情？'],
  o01: ['오늘 제일 좋았던 순간은?', 'What was the best moment today?', '今日いちばんよかった瞬間は？', '今天最美好的一刻是？'],
  o02: ['지금까지 먹은 것 중 다시 먹고 싶은 것은?', 'Of everything so far, what would you eat again?', 'これまで食べた中で、もう一度食べたいものは？', '到现在为止，最想再吃一次的是？'],
  o03: ['가장 크게 웃은 때는 언제였나요?', 'When did you laugh the hardest?', 'いちばん大きく笑ったのはいつ？', '笑得最大声的是什么时候？'],
  o04: ['일행에게 고마웠던 일 하나는?', 'What’s one thing you’re grateful to the others for?', '一緒にいる人に「ありがとう」と思ったことは？', '有哪件事想谢谢同伴？'],
  o05: ['오늘을 색 하나로 말한다면?', 'If today were a color, which one?', '今日を一つの色で言うと？', '如果用一种颜色形容今天？'],
  o06: ['지금 신발의 상태를 한마디로 하면?', 'Describe the state of your shoes in a few words.', '今の靴の状態をひと言で言うと？', '用一句话形容你现在的鞋子。'],
  o07: ['길을 잘못 들었는데 오히려 좋았던 곳이 있나요?', 'Was there a wrong turn that turned out well?', '間違えて入ったのに、かえってよかった道はありましたか？', '有没有走错了反而很喜欢的路？'],
  o08: ['여기서 살게 된다면 어느 동네를 고를까요?', 'If you lived here, which neighborhood would you pick?', 'ここに住むなら、どの辺りを選びますか？', '如果住在这里，你会选哪一带？'],
  o09: ['여행 중에 들은 소리를 하나만 집에 가져간다면?', 'If you could take home one sound, which would it be?', '聞こえた音を一つだけ持ち帰るなら？', '如果只能带走一种声音，会是什么？'],
  o10: ['내일 딱 하나만 할 수 있다면 무엇을 할까요?', 'If you could do just one thing tomorrow?', '明日、一つだけできるとしたら？', '如果明天只能做一件事？'],
  o11: ['오늘 하루에 제목을 붙인다면?', 'Give today a title.', '今日一日に題名をつけるなら？', '给今天起个标题吧。'],
  o12: ['사고 싶었는데 참은 것은?', 'What did you want to buy but didn’t?', '買いたかったけれど、我慢したものは？', '想买却忍住了的东西是？'],
  o13: ['오늘 제일 용감했던 사람은?', 'Who was the bravest today?', '今日いちばん勇敢だった人は？', '今天最勇敢的人是谁？'],
  o14: ['지금 생각나는 집 음식은?', 'What food from home are you thinking of?', '今、思い浮かぶ家のごはんは？', '现在想起的家里的味道是？'],
  a01: ['이번 여행 중 딱 하루로 돌아갈 수 있다면 어느 날인가요?', 'If you could go back for one day, which one?', '一日だけ戻れるなら、どの日？', '如果能回到其中一天，会选哪天？'],
  a02: ['사진에는 없지만 기억나는 장면은?', 'What do you remember that isn’t in any photo?', '写真にはないけれど、覚えている場面は？', '照片里没有、却一直记得的画面是？'],
  a03: ['이번 여행 최고의 한 끼는?', 'What was the best meal of the trip?', 'この旅で最高の一食は？', '这次旅行最棒的一餐是？'],
  a04: ['집에 돌아와 제일 먼저 한 일은?', 'What was the first thing you did when you got home?', '家に帰って最初にしたことは？', '回到家做的第一件事是？'],
  a05: ['다음에 또 같이 간다면 어디로 갈까요?', 'If we go again, where to?', '次も一緒に行くなら、どこへ？', '如果下次再一起去，去哪里？'],
  a06: ['이번에 새로 알게 된 일행의 모습은?', 'What did you learn about the others this time?', '今回初めて知った、一緒に行った人の一面は？', '这次新发现了同伴的哪一面？'],
  a07: ['다시 간다면 빼고 싶은 일정은?', 'If you did it again, what would you leave out?', 'もう一度行くなら、外したい予定は？', '如果再去一次，会去掉哪个安排？'],
  a08: ['이 여행을 낱말 세 개로 말하면?', 'Sum up this trip in three words.', 'この旅を三つの言葉で言うと？', '用三个词形容这次旅行。'],
};
const ASK_ID = /^[boa]\d\d$/, ASK_FEW = 4, ASK_LATE = 3;   // 지난 답은 네 개, 밀린 질문은 세 개까지만 먼저 보인다
const askNew = () => ({ tid: '', who: null, last: null, texts: {}, now: '', more: false, all: false, edit: '', unsub: null });
let ask = askNew();
const askCol = tid => tripsCol().doc(tid).collection('asks');
const askMembers = () => tripNow().members || [];
const askName = u => (tripNow().memberNames || {})[u] || t('asks.someone');
const askDays = q => { const m = (ask.who || {})[q] || {}, ok = askMembers(); return Object.fromEntries(Object.entries(m).filter(([u, d]) => ok.includes(u) && typeof d === 'string')); };   // 나간 사람은 뺀다
const askedAll = () => Object.keys(ask.who || {}).filter(q => ASKS[q] && Object.keys(askDays(q)).length);
const askMine = q => askDays(q)[currentUser.uid];
const askWaiting = () => { const first = q => Object.values(askDays(q)).sort()[0]; return askedAll().filter(q => !askMine(q)).sort((a, b) => first(a) < first(b) ? 1 : first(a) > first(b) ? -1 : a < b ? -1 : 1); };
function askOrder(phase, tid){ // 여행마다 다른 순서. 같은 여행이면 누구에게나 같다
  const mix = s => { let h = 2166136261; for(const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ h >>> 13) >>> 0; };
  return Object.keys(ASKS).filter(q => q[0] === phase).sort((a, b) => mix(tid + a) - mix(tid + b));
}
const askPhase = () => ({ on: 'o', after: 'a' })[tripWhen(deriveTripMeta(state)).state] || 'b';
function askNext(){ // 새로 물을 것: 오늘 아무도 새 질문에 답하지 않았을 때, 아직 아무도 안 한 다음 질문
  const today = todayLocalStr(), done = askedAll(), row = document.querySelector('#askList .ask-card[data-new] input');
  if(ask.now && !done.includes(ask.now) && row && (row.value.trim() || row === document.activeElement)) return ask.now;   // 적고 있던 질문은 그대로 둔다
  if(!ask.more && done.some(q => Object.values(askDays(q)).sort()[0] === today)) return '';
  return askOrder(askPhase(), currentTripId).find(q => !done.includes(q)) || '';
}

/* ---------- 서버 ---------- */
function asksWatch(){ // 여행을 여는 동안. 혼자인 여행이면 읽지 않는다
  if(!currentTripId || askMembers().length < 2){ if(ask.tid) asksStop(); if(currentEditorTab === 'asks') renderAsks(); return; }
  if(ask.tid === currentTripId) return;
  asksStop();
  const me = ask = askNew(); me.tid = currentTripId;
  me.unsub = askCol(me.tid).doc('who').onSnapshot(s => {
    if(ask !== me) return;
    me.last = s.exists ? s.data() : {};
    if(s.metadata && s.metadata.hasPendingWrites) return;   // 내가 보낸 것이 아직 서버에 닿지 않았다. 닿으면 sendAsk 가 옮긴다
    me.who = me.last; askChanged();
  }, e => { console.error('일행 질문을 불러오지 못했어요', e); if(ask === me){ me.unsub = null; me.who = me.who || {}; askChanged(); } });
}
function asksStop(){
  if(ask.unsub) ask.unsub();
  ask = askNew();
  document.getElementById('askList').innerHTML = ''; askDot();
}
const askDot = () => { const b = document.querySelector('#editTabs [data-tab="asks"]'), on = !!ask.who && askWaiting().length > 0; b.classList.toggle('dot', on); if(on) b.setAttribute('aria-label', t('tab.asks') + ', ' + t('asks.dot')); else b.removeAttribute('aria-label'); };
function askChanged(){ askDot(); if(currentEditorTab === 'asks') renderAsks(); }
async function askLoad(q){ // 내가 답한 질문의 답들. 답한 사람이 그대로면 다시 읽지 않는다
  const me = ask, sig = Object.keys(askDays(q)).sort().join(), had = me.texts[q];
  if(had && had.sig === sig) return;
  me.texts[q] = { sig, map: had ? had.map : {}, busy: true };
  try{
    const s = await askCol(me.tid).doc(q).collection('by').get(), map = {};
    s.docs.forEach(d => { map[d.id] = String((d.data() || {}).t || ''); });
    me.texts[q] = { sig, map };
  }catch(e){ console.error('답 불러오기 실패', e); me.texts[q] = { sig, map: had ? had.map : {}, bad: true }; }
  if(ask === me && currentEditorTab === 'asks') renderAsks();
}
const askWait = p => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 9000))]);
async function sendAsk(q){
  const card = document.querySelector(`#askList .ask-card[data-q="${q}"]`), box = card && card.querySelector('input'); if(!box) return;
  const text = box.value.trim(), uid = currentUser.uid, me = ask, was = askMine(q);
  if(suspension){ showSuspendedModal(); return; }
  if(!text){ showToast(t('asks.empty')); box.focus(); return; }
  const at = askCol(me.tid), day = was || todayLocalStr(), b = fbDb.batch();
  b.set(at.doc(q).collection('by').doc(uid), { t: text });
  if(!was) b.set(at.doc('who'), { [q]: { [uid]: day }, last: q }, { merge: true });
  const done = b.commit().then(() => {   // 늦게 닿더라도 닿은 뒤에는 답한 것으로 보인다
    if(ask !== me) return;
    const who = JSON.parse(JSON.stringify(me.last && me.last[q] && me.last[q][uid] ? me.last : me.who || {}));
    who[q] = Object.assign({}, who[q], { [uid]: day }); me.who = who;
    const old = me.texts[q]; me.texts[q] = { sig: Object.keys(askDays(q)).length === 1 ? uid : was && old ? old.sig : '', map: Object.assign({}, old && old.map, { [uid]: text }) };
    if(me.now === q){ me.now = ''; me.more = false; } if(me.edit === q) me.edit = '';
    askChanged();
  });
  try{ await askWait(done); }catch(e){ console.error('답 보내기 실패', e); if(ask === me) showToast(t('asks.fail')); }
}
async function asksErase(tid, only){ // only: 그 사람의 답만(나가기·내보내기·계정 삭제). 없으면 모두(방장이 여행을 지울 때)
  const at = askCol(tid), s = await at.doc('who').get(); if(!s.exists) return;
  const gone = firebase.firestore.FieldValue.delete();
  for(const [q, m] of Object.entries(s.data())){
    if(!ASK_ID.test(q)) continue;
    for(const u of Object.keys(m || {})){
      if(only && u !== only) continue;
      const b = fbDb.batch(); b.delete(at.doc(q).collection('by').doc(u));
      if(only) b.set(at.doc('who'), { [q]: { [u]: gone }, last: q }, { merge: true });
      await b.commit();
    }
  }
  if(!only) await at.doc('who').delete();
}

/* ---------- 화면 ---------- */
const askNames = list => list.map(askName).join(', ');
function askNote(q){
  const days = askDays(q), others = Object.keys(days).filter(u => u !== currentUser.uid);
  return !askMine(q) && others.length ? t('asks.locked', { p: askNames(others) }) : '';
}
const askForm = (q, val) => `<h3>${escapeHTML(L4(ASKS[q]))}</h3><p class="ask-note"${askNote(q) ? '' : ' hidden'}>${escapeHTML(askNote(q))}</p>
  <div class="ask-row"><input type="text" maxlength="80" autocomplete="off" enterkeyhint="done" aria-label="${escapeAttr(L4(ASKS[q]))}" placeholder="${t('asks.ph')}" value="${escapeAttr(val)}"><button class="glow-btn" data-action="ask-send">${t('asks.send')}</button></div>`;
function askDone(q){
  const days = askDays(q), me = currentUser.uid, x = ask.texts[q] || { map: {} }, late = askMembers().filter(u => !days[u]);
  const who = [me, ...Object.keys(days).filter(u => u !== me).sort((a, b) => days[a] < days[b] ? -1 : 1)];
  const say = u => u in x.map ? escapeHTML(x.map[u]) : x.bad ? '' : '…';
  return `<h3>${escapeHTML(L4(ASKS[q]))}</h3><dl>${who.map(u => `<div><dt>${escapeHTML(u === me ? t('asks.me') : askName(u))}</dt><dd>${say(u)}${u === me && me in x.map ? ` <button class="ask-fix" data-action="ask-edit">${t('asks.edit')}</button>` : ''}</dd></div>`).join('')}</dl>
    ${x.bad ? `<p class="ask-note">${t('asks.bad')} <button class="ask-fix" data-action="ask-retry">${t('asks.retry')}</button></p>` : ''}
    ${late.length ? `<p class="ask-note">${escapeHTML(t('asks.wait', { p: askNames(late) }))}</p>` : ''}`;
}
function askCard(q, old, fresh){ // 적고 있는 칸은 새로 그리지 않고 글자만 바꾼다
  const form = !askMine(q) || ask.edit === q, kind = form ? 'form' : 'done';
  if(form && old && old.dataset.kind === kind){
    const n = old.querySelector('.ask-note'); n.textContent = askNote(q); n.hidden = !askNote(q);
    old.toggleAttribute('data-new', fresh); return old;
  }
  const el = old || document.createElement('article'), html = form ? askForm(q, ask.edit === q ? (ask.texts[q] || { map: {} }).map[currentUser.uid] || '' : '') : askDone(q);
  el.className = 'ask-card'; el.dataset.q = q; el.dataset.kind = kind; el.toggleAttribute('data-new', fresh);
  if(el._html !== html || form) el.innerHTML = html;
  el._html = html; return el;
}
function renderAsks(again){
  const box = document.getElementById('askList'), more = document.getElementById('askMore'), end = document.getElementById('askEnd'); if(!box || !currentTripId) return;
  if(again) box.innerHTML = '';
  more.innerHTML = end.innerHTML = '';
  if(askMembers().length < 2){
    box.innerHTML = `<div class="ask-solo"><p>${t('asks.solo')}</p><p class="ask-sample">${escapeHTML(L4(ASKS[askOrder(askPhase(), currentTripId)[0]]))}</p><button class="glow-btn" data-action="open-members">${t('asks.invite')}</button></div>`;
    return;
  }
  const solo = box.querySelector('.ask-solo'); if(solo) solo.remove();
  if(!ask.who) return;
  const next = askNext(), mine = askedAll().filter(askMine).sort((a, b) => askMine(a) < askMine(b) ? 1 : askMine(a) > askMine(b) ? -1 : a < b ? 1 : -1), shown = ask.all ? mine : mine.slice(0, ASK_FEW);
  ask.now = next;
  const typing = q => { const el = box.querySelector(`.ask-card[data-q="${q}"] input`); return !!el && (el === document.activeElement || !!el.value.trim()); };
  const list = [...askWaiting().filter((q, i) => i < ASK_LATE || typing(q)), ...(next ? [next] : []), ...shown], old = new Map([...box.children].map(el => [el.dataset.q, el]));
  const cards = list.map(q => askCard(q, old.get(q), q === next));
  [...box.children].forEach(el => { if(!cards.includes(el)) el.remove(); });
  const hot = cards.findIndex(el => el.contains(document.activeElement));   // 글을 적고 있는 칸은 옮기지 않는다. 옮기면 자판이 닫힌다
  cards.forEach((el, i) => { if(i < hot) box.insertBefore(el, cards[hot]); else if(i !== hot) box.appendChild(el); });
  if(!next) more.innerHTML = askOrder(askPhase(), currentTripId).some(q => !askedAll().includes(q)) ? `<p>${t('asks.tomorrow')}</p><button class="line-btn" data-action="ask-more">${t('asks.more')}</button>` : `<p>${t('asks.done')}</p>`;
  if(mine.length > shown.length) end.innerHTML = `<button class="line-btn" data-action="ask-all">${t('asks.all', { n: mine.length })}</button>`;
  shown.forEach(askLoad);
}
function askAct(a, btn){
  const card = btn.closest('.ask-card'), q = card && card.dataset.q;
  if(a === 'ask-send') return withBusy(sendAsk(q));
  if(a === 'ask-more') ask.more = true;
  if(a === 'ask-all') ask.all = true;
  if(a === 'ask-edit') ask.edit = q;
  if(a === 'ask-retry') delete ask.texts[q];
  renderAsks();
  const to = a === 'ask-edit' ? card.querySelector('input') : a === 'ask-more' ? document.querySelector('#askList .ask-card[data-new] input') : null;
  if(to){ to.focus(); to.setSelectionRange(to.value.length, to.value.length); }
}
