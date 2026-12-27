// 하루 한 칸(users/{uid}/daily/*) 보안 규칙 검증. 실행 방법은 firestore.rules.test.js 와 같다.
const fs = require('fs');
const path = require('path');
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');

let passed = 0, failed = 0;
async function test(name, fn) {
  try { await fn(); console.log('  ok', name); passed++; }
  catch (e) { console.log('  FAIL', name, '\n    ', e.message); failed++; }
}

async function main() {
  const env = await initializeTestEnvironment({
    projectId: 'travel-template-rules-daily',
    firestore: { rules: fs.readFileSync(path.join(__dirname, '..', 'firestore.rules'), 'utf8') },
  });
  const db = uid => env.authenticatedContext(uid).firestore();
  const day = (k, e) => ({ days: { [k]: e }, last: k });
  const ok = { q: 0, s: 3, t: '골목 끝 남색 대문' };
  const M = { merge: true };
  await env.withSecurityRulesDisabled(async (c) => {
    await c.firestore().doc('suspended/bad').set({ at: 1 });
    await c.firestore().doc('users/bad/daily/2026').set({ days: {}, last: '12-01' });
    await c.firestore().doc('users/old/daily/2026').set({ days: { '12-25': { q: 1, s: 2, t: '트리' } }, last: '12-25' });
    await c.firestore().doc('users/old/daily/bag').set({ got: [2] });
  });

  await test('내 칸을 새로 채우고 읽을 수 있다', async () => {
    await assertSucceeds(db('me').doc('users/me/daily/2026').set(day('12-27', ok), M));
    await assertSucceeds(db('me').doc('users/me/daily/2026').get());
  });
  await test('어제 칸을 두고 오늘 칸을 더할 수 있다', async () => {
    await assertSucceeds(db('old').doc('users/old/daily/2026').set(day('12-27', ok), M));
  });
  await test('남의 기록은 읽지도 쓰지도 못한다', async () => {
    await assertFails(db('you').doc('users/old/daily/2026').get());
    await assertFails(db('you').doc('users/old/daily/2026').set(day('12-27', ok), M));
    await assertFails(env.unauthenticatedContext().firestore().doc('users/old/daily/2026').get());
  });
  await test('연도나 가방이 아닌 이름의 문서는 못 만든다', async () => {
    await assertFails(db('me').doc('users/me/daily/abc').set(day('12-27', ok), M));
    await assertFails(db('me').doc('users/me/daily/20266').set(day('12-27', ok), M));
  });
  await test('한 번에 하루만, 이름을 댄 날만 바꿀 수 있다', async () => {
    await assertFails(db('me').doc('users/me/daily/2026').set({ days: { '12-26': ok, '12-28': ok }, last: '12-26' }, M));
    await assertFails(db('me').doc('users/me/daily/2026').set({ days: { '12-26': ok }, last: '12-28' }, M));
  });
  await test('너무 긴 글, 이상한 값, 모르는 항목은 막는다', async () => {
    const bad = [{ ...ok, t: 'ㄱ'.repeat(61) }, { ...ok, s: 'x' }, { ...ok, s: 1000 }, { ...ok, q: -1 }, { ...ok, z: 1 }, { q: 0, s: 1 }];
    for (const e of bad) await assertFails(db('me').doc('users/me/daily/2026').set(day('12-26', e), M));
    await assertFails(db('me').doc('users/me/daily/2026').set({ ...day('13-45', ok) }, M));
    await assertFails(db('me').doc('users/me/daily/2026').set({ ...day('12-26', ok), extra: 1 }, M));
  });
  await test('광고로 채운 날에는 표시를 남길 수 있고, 그 표시는 참거짓만 된다', async () => {
    await assertSucceeds(db('me').doc('users/me/daily/2026').set(day('12-20', { ...ok, t: '', a: true }), M));
    await assertFails(db('me').doc('users/me/daily/2026').set(day('12-21', { ...ok, a: 'yes' }), M));
  });
  await test('풍경 100장을 다 모아도 담긴다', async () => {
    await assertSucceeds(db('me').doc('users/me/daily/bag').set({ got: Array.from({ length: 100 }, (_, i) => i) }, M));
  });
  await test('도시 물건과 특별한 날까지 모두 모아도 담긴다', async () => {
    await assertSucceeds(db('me').doc('users/me/daily/bag').set({ got: Array.from({ length: 480 }, (_, i) => i) }, M));
  });
  await test('다녀온 도시의 도장을 남길 수 있다', async () => {
    const bag = db('me').doc('users/me/daily/bag');
    await assertSucceeds(bag.set({ stamps: { kyoto: '2026-12-20' } }, M));
    await assertFails(bag.set({ stamps: 'kyoto' }, M));
    await assertFails(db('you').doc('users/you/daily/bag').set({ stamps: Object.fromEntries(Array.from({ length: 201 }, (_, i) => ['c' + i, '2026-12-20'])) }, M));
    await assertFails(db('you').doc('users/me/daily/bag').set({ stamps: { kyoto: '2026-12-20' } }, M));
  });
  await test('가방 문서에는 정해진 항목만 담을 수 있다', async () => {
    const bag = db('me').doc('users/me/daily/bag');
    await assertSucceeds(bag.set({ got: [3], start: '2026-12-27' }, M));
    await assertSucceeds(bag.set({ placed: { t1: { d1: 3 } } }, M));
    await assertSucceeds(bag.set({ hide: true, wing: '2026-12-27' }, M));
    await assertSucceeds(bag.set({ pack: { t1: 9 } }, M));
    await assertFails(bag.set({ pack: 'x' }, M));
    await assertFails(bag.set({ pack: Object.fromEntries(Array.from({ length: 201 }, (_, i) => ['t' + i, 1])) }, M));
    await assertFails(bag.set({ got: Array.from({ length: 1001 }, (_, i) => i) }, M));
    await assertFails(bag.set({ hide: 'yes' }, M));
    await assertFails(bag.set({ note: 'x' }, M));
  });
  await test('정지된 계정은 새로 채우지 못하지만 보고 지울 수는 있다', async () => {
    await assertFails(db('bad').doc('users/bad/daily/2026').set(day('12-27', ok), M));
    await assertSucceeds(db('bad').doc('users/bad/daily/2026').get());
    await assertSucceeds(db('bad').doc('users/bad/daily/2026').delete());
  });
  await test('계정을 지울 때 내 기록을 목록으로 찾아 지울 수 있다', async () => {
    const list = await assertSucceeds(db('old').collection('users/old/daily').get());
    for (const d of list.docs) await assertSucceeds(d.ref.delete());
    await assertFails(db('you').collection('users/old/daily').get());
  });

  await env.cleanup();
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
