// 일행 질문(trips/{id}/asks) 보안 규칙 검증. 내 답을 적은 사람만 같은 질문의 다른 답을 읽을 수 있다.
// 앱이 실제로 보내는 쓰기 모양을 그대로 쓴다(sky/asks.js 를 바꾸면 여기도 같이 바꿀 것).
const fs = require('fs');
const path = require('path');
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');
const firebase = require('firebase/compat/app').default;
require('firebase/compat/firestore');

const FV = firebase.firestore.FieldValue, M = { merge: true }, D = '2026-12-27';
let env, passed = 0, failed = 0;
const as = uid => env.authenticatedContext(uid).firestore();
const by = (db, q, uid) => db.doc(`trips/t1/asks/${q}/by/${uid}`);
const who = db => db.doc('trips/t1/asks/who');
const answer = (db, q, uid, t = '타코야키', day = D) => { const b = db.batch(); b.set(by(db, q, uid), { t }); b.set(who(db), { [q]: { [uid]: day }, last: q }, M); return b.commit(); };
const erase = (db, q, uid) => { const b = db.batch(); b.delete(by(db, q, uid)); b.set(who(db), { [q]: { [uid]: FV.delete() }, last: q }, M); return b.commit(); };
async function test(name, fn) {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async c => {
    const db = c.firestore();
    await db.doc('trips/t1').set({ ownerUid: 'host', members: ['host', 'kim', 'lee'], memberNames: {}, locked: true });
    await db.doc('suspended/lee').set({ at: 1 });
    await answer(db, 'b01', 'host', '라멘');
  });
  try { await fn(); console.log('  ok', name); passed++; } catch (e) { console.log('  FAIL', name, '\n    ', e.message); failed++; }
}

async function main() {
  env = await initializeTestEnvironment({ projectId: 'travel-template-rules-asks', firestore: { rules: fs.readFileSync(path.join(__dirname, '..', 'firestore.rules'), 'utf8') } });

  await test('답하기 전에는 다른 사람의 답을 하나로도 목록으로도 못 읽고, 답하면 읽을 수 있다', async () => {
    const db = as('kim');
    await assertSucceeds(who(db).get());
    await assertFails(by(db, 'b01', 'host').get());
    await assertFails(db.collection('trips/t1/asks/b01/by').get());
    await assertSucceeds(answer(db, 'b01', 'kim'));
    await assertSucceeds(by(db, 'b01', 'host').get());
    const all = await assertSucceeds(db.collection('trips/t1/asks/b01/by').get());
    if (all.size !== 2) throw new Error('답 둘이 보여야 한다: ' + all.size);
  });
  await test('다른 질문에 답한 것으로는 열리지 않는다', async () => {
    await assertSucceeds(answer(as('kim'), 'b02', 'kim'));
    await assertFails(as('kim').collection('trips/t1/asks/b01/by').get());
  });
  await test('여행에 없는 사람은 읽지도 답하지도 못한다', async () => {
    await assertFails(who(as('out')).get());
    await assertFails(answer(as('out'), 'b01', 'out'));
    await assertFails(as('out').collection('trips/t1/asks/b01/by').get());
    await assertFails(who(env.unauthenticatedContext().firestore()).get());
  });
  await test('여행에서 빠지면 답했던 질문도 더는 못 읽는다', async () => {
    await assertSucceeds(answer(as('kim'), 'b01', 'kim'));
    await env.withSecurityRulesDisabled(c => c.firestore().doc('trips/t1').update({ members: ['host'] }));
    await assertFails(as('kim').collection('trips/t1/asks/b01/by').get());
  });
  await test('남의 이름으로 답하거나, 답하지 않고 답했다고 적을 수 없다', async () => {
    await assertFails(answer(as('kim'), 'b01', 'lee'));
    await assertFails(by(as('kim'), 'b01', 'host').set({ t: '바꿔치기' }));
    await assertFails(who(as('kim')).set({ b01: { kim: D }, last: 'b01' }, M));
    await assertFails(who(as('kim')).set({ b01: { host: '2026-01-01' }, last: 'b01' }, M));
  });
  await test('내 답은 고칠 수 있고, 빈 글·너무 긴 글·모르는 항목·모르는 질문은 막는다', async () => {
    const db = as('kim');
    await assertSucceeds(answer(db, 'b01', 'kim'));
    await assertSucceeds(by(db, 'b01', 'kim').set({ t: '오코노미야키' }));
    for (const v of [{ t: '' }, { t: 'ㄱ'.repeat(121) }, { t: 3 }, { t: 'a', x: 1 }, {}]) await assertFails(by(db, 'b01', 'kim').set(v));
    await assertFails(answer(db, 'zzz', 'kim'));
    await assertFails(answer(db, 'b03', 'kim', '좋아', '오늘'));
    await assertFails(who(db).set({ junk: 1 }, M));
  });
  await test('정지된 계정은 답할 수 없지만 자기 답은 지울 수 있다', async () => {
    await assertFails(answer(as('lee'), 'b01', 'lee'));
    await env.withSecurityRulesDisabled(c => answer(c.firestore(), 'b01', 'lee'));
    await assertSucceeds(erase(as('lee'), 'b01', 'lee'));
  });
  await test('답은 본인과 방장만 지울 수 있다', async () => {
    await assertSucceeds(answer(as('kim'), 'b01', 'kim'));
    await assertFails(erase(as('kim'), 'b01', 'host'));
    await assertSucceeds(erase(as('host'), 'b01', 'kim'));
    await assertSucceeds(answer(as('kim'), 'b01', 'kim'));
    await assertSucceeds(erase(as('kim'), 'b01', 'kim'));
    await assertFails(as('kim').collection('trips/t1/asks/b01/by').get());
  });
  await test('방장도 남이 답했다고 적을 수는 없고, 여행을 지울 때 모두 지울 수 있다', async () => {
    await assertFails(who(as('host')).set({ b01: { kim: D }, last: 'b01' }, M));
    await assertFails(who(as('kim')).delete());
    await assertSucceeds(by(as('host'), 'b01', 'host').delete());
    await assertSucceeds(who(as('host')).delete());
  });

  await env.cleanup();
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}
main().catch(e => { console.error(e); process.exit(1); });
