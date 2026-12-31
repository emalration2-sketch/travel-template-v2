// 급한 버그 대응(app/status): 기능 끄기 스위치와 최소 버전이 서버에서도 지켜지는지 검증. 실행 방법은 firestore.rules.test.js 와 같다.
const fs = require('fs');
const path = require('path');
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');
const { doc, getDoc, setDoc, updateDoc, deleteDoc, writeBatch, serverTimestamp, arrayRemove, arrayUnion, deleteField, onSnapshot } = require('firebase/firestore');

let passed = 0, failed = 0;
async function test(name, fn) {
  try { await fn(); console.log('  ok', name); passed++; }
  catch (e) { console.log('  FAIL', name, '\n    ', e.message); failed++; }
}

async function main() {
  const env = await initializeTestEnvironment({
    projectId: 'travel-template-rules-status',
    firestore: { rules: fs.readFileSync(path.join(__dirname, '..', 'firestore.rules'), 'utf8') },
  });
  const db = (uid) => env.authenticatedContext(uid).firestore();
  const T = 'trips/t1', C = 'trips/t1/content/main';
  // 매번 같은 모습에서 시작한다. status 를 주지 않으면 app/status 문서가 없다(평소).
  async function start(status) {
    await env.clearFirestore();
    await env.withSecurityRulesDisabled(async (c) => {
      const f = c.firestore();
      await setDoc(doc(f, T), { ownerUid: 'host', members: ['host', 'mem'], memberNames: { host: '방장', mem: '멤버' }, title: '경주', startDate: '', endDate: '', dayCount: 1, inviteCode: 'CODE' });
      await setDoc(doc(f, C), { dayOrder: [], days: {}, noteOrder: [], notes: {}, linkOrder: [], links: {}, travelers: [], attachments: [{ id: 'a', uploaderUid: 'mem' }], memberLog: { x: { type: 'join', uid: 'mem' } }, memberLogOrder: ['x'] });
      await setDoc(doc(f, T + '/att/a'), { uploaderUid: 'mem', data: 'd' });
      await setDoc(doc(f, 'users/host'), { ownedTrips: ['t1'] });
      if (status) await setDoc(doc(f, 'app/status'), status);
    });
  }
  const off = (k) => ({ switches: { [k]: { name: '이름', on: false } } });
  const app = (v, os = 'web') => ({ os, v, at: serverTimestamp() });
  const edit = (uid, more) => updateDoc(doc(db(uid), C), { travelers: ['나'], ...more });
  const rename = (uid) => updateDoc(doc(db(uid), T), { title: '새 이름' });
  const join = () => updateDoc(doc(db('new'), T), { members: arrayUnion('new'), 'memberNames.new': '새 사람', 'joinCodes.new': 'CODE' });
  const leave = () => updateDoc(doc(db('mem'), T), { members: arrayRemove('mem'), 'memberNames.mem': deleteField() });
  const upload = (uid) => setDoc(doc(db(uid), T + '/att/b'), { uploaderUid: uid, data: 'd' });
  const create = (uid) => {
    const f = db(uid), b = writeBatch(f);
    b.set(doc(f, 'trips/n1'), { ownerUid: uid, members: [uid], memberNames: { [uid]: '나' }, title: '', startDate: '', endDate: '', dayCount: 1, inviteCode: 'C2' });
    b.set(doc(f, 'users/' + uid), { ownedTrips: arrayUnion('n1') }, { merge: true });
    return b.commit();
  };
  const fill = (uid) => setDoc(doc(db(uid), `users/${uid}/daily/2026`), { days: { '12-29': { q: 0, s: 1, t: '' } }, last: '12-29' }, { merge: true });
  const answer = (uid) => {
    const f = db(uid), b = writeBatch(f);
    b.set(doc(f, T + '/asks/b01/by/' + uid), { t: '바다' });
    b.set(doc(f, T + '/asks/who'), { b01: { [uid]: '2026-12-29' }, last: 'b01' }, { merge: true });
    return b.commit();
  };
  const all = { edit: () => edit('mem'), rename: () => rename('host'), join, upload: () => upload('mem'), create: () => create('solo'), fill: () => fill('mem'), answer: () => answer('mem') };

  await test('app/status 는 로그인한 사람이 읽을 수 있고, 아무도 앱에서 고칠 수 없다', async () => {
    await start(off('edit'));
    await assertSucceeds(getDoc(doc(db('mem'), 'app/status')));
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'app/status')));
    await assertSucceeds(new Promise((ok, no) => { const stop = onSnapshot(doc(db('mem'), 'app/status'), (x) => { stop(); ok(x); }, no); }));   // 앱은 한 번 읽지 않고 계속 듣는다
    await assertFails(setDoc(doc(db('host'), 'app/status'), {}));
    await assertFails(deleteDoc(doc(db('host'), 'app/status')));
    await assertFails(setDoc(doc(db('host'), 'app/other'), {}));
  });
  for (const [name, status] of [['문서가 없으면', null], ['빈 문서면', {}], ['모두 켜져 있으면', { switches: { edit: { on: true }, create: { on: true } }, versions: { web: { name: '웹', min: null, latest: null }, ios: { min: '' } } }],
    ['스위치 모양이 틀렸으면', { switches: 'x', versions: 'x' }], ['스위치 안쪽 모양이 틀렸으면', { switches: { edit: 'x', join: 3 }, versions: { web: 3 } }], ['버전 글자가 틀렸으면', { versions: { web: { min: '곧' } } }], ['스위치가 비어 있으면', { switches: null, versions: null }]]) {
    await test(name + ' 아무것도 막지 않는다', async () => {
      for (const k of Object.keys(all)) { await start(status); await assertSucceeds(all[k]()).catch((e) => { throw new Error(k + ': ' + e.message); }); }
    });
  }
  const stops = { edit: ['edit', 'rename', 'upload', 'create'], create: ['create'], join: ['join'], attach: ['upload'], asks: ['answer'], daily: ['fill'] };
  for (const [sw, stopped] of Object.entries(stops)) {
    await test(`${sw} 를 끄면 ${stopped.join('·')} 만 막히고 나머지는 된다`, async () => {
      for (const k of Object.keys(all)) {
        await start(off(sw));
        await (stopped.includes(k) ? assertFails(all[k]()) : assertSucceeds(all[k]())).catch((e) => { throw new Error(k + ': ' + e.message); });
      }
    });
  }
  await test('모두 꺼도 보기, 나가기, 내 것 지우기는 된다', async () => {
    const status = { switches: Object.fromEntries(Object.keys(stops).map((k) => [k, { on: false }])), versions: { web: { min: '9.9.9' }, android: { min: '9.9.9' }, ios: { min: '9.9.9' } } };
    await start(status);
    await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'users/mem/daily/2026'), { days: {}, last: '12-01' }));
    await assertSucceeds(getDoc(doc(db('mem'), T)));
    await assertSucceeds(getDoc(doc(db('mem'), C)));
    await assertSucceeds(updateDoc(doc(db('mem'), C), { attachments: [], 'memberLog.x': deleteField(), memberLogOrder: arrayRemove('x') }));
    await assertSucceeds(deleteDoc(doc(db('mem'), T + '/att/a')));
    await assertSucceeds(deleteDoc(doc(db('mem'), 'users/mem/daily/2026')));
    await assertSucceeds(leave());
    const f = db('host'), b = writeBatch(f);   // 방장은 여행을 지우고 계정 문서도 지울 수 있다
    b.delete(doc(f, C)); b.delete(doc(f, T)); b.delete(doc(f, 'users/host'));
    await assertSucceeds(b.commit());
  });
  await test('방장은 수정을 꺼도 사람을 내보낼 수 있다', async () => {
    await start(off('edit'));
    await assertSucceeds(updateDoc(doc(db('host'), T), { members: arrayRemove('mem'), 'memberNames.mem': deleteField(), 'blocked.mem': '멤버', inviteCode: 'NEW' }));
  });

  await test('최소 버전이 없으면 버전을 보내지 않는 옛 앱도, 보내는 새 앱도 저장된다', async () => {
    await start(null);
    await assertSucceeds(edit('mem'));
    await assertSucceeds(edit('mem', { app: app('1.1.0') }));
    await assertSucceeds(edit('host'));   // 앞사람의 버전이 남아 있어도
  });
  await test('최소 버전보다 낮으면 막고, 같거나 높으면 저장된다. 1.10 은 1.9 보다 높다', async () => {
    const min = { versions: { web: { min: '1.9.2' }, android: { min: null }, ios: { min: '2.0.0' } } };
    for (const [v, os, ok] of [['1.9.1', 'web', false], ['1.8.9', 'web', false], ['1.9.2', 'web', true], ['1.10.0', 'web', true], ['2.0.0', 'web', true], ['1.0.0', 'android', true], ['1.10.0', 'ios', false], ['2.0.0', 'ios', true], ['엉터리', 'web', false]]) {
      await start(min);
      await (ok ? assertSucceeds : assertFails)(edit('mem', { app: app(v, os) })).catch((e) => { throw new Error(os + ' ' + v + ': ' + e.message); });
    }
  });
  await test('버전을 보내지 않는 옛 앱은, 앞사람이 새 버전을 남겨 두었어도 웹 최소 버전에 걸린다', async () => {
    await start({ versions: { web: { min: '1.1.0' } } });
    await assertSucceeds(edit('host', { app: app('1.1.0') }));
    await assertFails(edit('mem', { travelers: ['다른 이름'] }));
    await assertFails(edit('mem', { travelers: ['다른 이름'], app: { os: 'web', v: '9.0.0', at: new Date(0) } }));   // 이번에 보낸 것이 아니다
  });
  await test('새 여행의 내용을 처음 만들 때도 같은 규칙을 지킨다', async () => {
    const first = (more) => setDoc(doc(db('host'), C), { dayOrder: [], days: {}, ...more });
    const wipe = () => env.withSecurityRulesDisabled((c) => deleteDoc(doc(c.firestore(), C)));
    await start({ versions: { web: { min: '1.1.0' } } }); await wipe();
    await assertFails(first());
    await assertSucceeds(first({ app: app('1.1.0') }));
    await start(off('edit')); await wipe();
    await assertFails(first({ app: app('1.1.0') }));
  });

  await env.cleanup();
  console.log(`\nstatus: ${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
