// 여행 주인·강퇴·초대·계정 관련 규칙 검증. 실행: npm run test:rules
// 앱이 실제로 보내는 쓰기 모양을 그대로 쓴다(모양을 바꾸면 여기도 같이 바꿀 것).

const fs = require('fs');
const path = require('path');
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');
const firebase = require('firebase/compat/app').default;
require('firebase/compat/firestore');

const FV = firebase.firestore.FieldValue;
let testEnv, passed = 0, failed = 0;

const seed = (fn) => testEnv.withSecurityRulesDisabled((ctx) => fn(ctx.firestore()));
const as = (uid) => testEnv.authenticatedContext(uid).firestore();
const anon = () => testEnv.unauthenticatedContext().firestore();

// 테스트마다 빈 데이터베이스에서 시작한다.
async function test(name, fn) {
  await testEnv.clearFirestore();
  try { await fn(); console.log('  ok', name); passed++; }
  catch (e) { console.log('  FAIL', name, '\n    ', e.message); failed++; }
}

const TRIP = { ownerUid: 'host', members: ['host', 'kim', 'lee'], memberNames: { host: '방장', kim: '김', lee: '이' }, title: '제주', inviteCode: 'code1' };
const seedTrip = (over = {}) => seed(async (db) => {
  await db.doc('trips/t1').set(Object.assign({}, TRIP, over));
  await db.doc('trips/t1/content/main').set({ days: {}, notes: {}, travelers: [] });
});
const join = (db, uid, code) => db.doc('trips/t1').update({ members: FV.arrayUnion(uid), ['memberNames.' + uid]: uid, ['joinCodes.' + uid]: code });
const kick = (db, uid, extra = {}) => db.doc('trips/t1').update(Object.assign({
  members: FV.arrayRemove(uid), ['memberNames.' + uid]: FV.delete(), ['joinLogged.' + uid]: FV.delete(), ['joinCodes.' + uid]: FV.delete(), ['blocked.' + uid]: uid, inviteCode: 'code2',
}, extra));
const recall = (db, uid) => db.doc('trips/t1').update({ members: FV.arrayUnion(uid), ['memberNames.' + uid]: uid, ['blocked.' + uid]: FV.delete() });
const newTrip = (db, uid, id) => {
  const b = db.batch();
  b.set(db.doc('trips/' + id), { ownerUid: uid, members: [uid], memberNames: { [uid]: uid }, title: '', startDate: '', endDate: '', dayCount: 1, inviteCode: 'c-' + id, updatedAt: FV.serverTimestamp() });
  b.set(db.doc('users/' + uid), { ownedTrips: FV.arrayUnion(id) }, { merge: true });
  return b.commit();
};

async function main() {
  testEnv = await initializeTestEnvironment({
    projectId: 'travel-template-rules-test',
    firestore: { rules: fs.readFileSync(path.join(__dirname, '..', 'firestore.rules'), 'utf8') },
  });

  console.log('초대 링크');
  await test('초대 코드가 맞으면 들어올 수 있다', async () => { await seedTrip(); await assertSucceeds(join(as('new'), 'new', 'code1')); });
  await test('들어온 사람 다음 사람도 같은 코드로 들어올 수 있다', async () => {
    await seedTrip(); await assertSucceeds(join(as('new'), 'new', 'code1')); await assertSucceeds(join(as('new2'), 'new2', 'code1'));
  });
  await test('여행 ID만 알고 코드를 모르면 못 들어온다', async () => {
    await seedTrip();
    await assertFails(join(as('new'), 'new', 'wrong'));
    await assertFails(as('new').doc('trips/t1').update({ members: FV.arrayUnion('new'), 'memberNames.new': 'new' }));
  });
  await test('앞사람이 제대로 들어온 뒤에도, 코드를 모르는 사람은 묻어 들어올 수 없다', async () => {
    await seedTrip(); await join(as('new'), 'new', 'code1');
    await assertFails(as('new2').doc('trips/t1').update({ members: FV.arrayUnion('new2'), 'memberNames.new2': 'new2' }));
    await assertFails(as('new2').doc('trips/t1').update({ members: FV.arrayUnion('new2'), 'memberNames.new2': 'new2', 'joinCodes.new': 'x' }));
  });
  await test('초대 코드가 아직 없는 옛 여행에는 못 들어온다', async () => {
    await seed((db) => db.doc('trips/t1').set({ ownerUid: 'host', members: ['host'], memberNames: {} }));
    await assertFails(join(as('new'), 'new', ''));
    await assertFails(as('new').doc('trips/t1').update({ members: FV.arrayUnion('new') }));
  });
  await test('옛 여행의 초대 코드는 멤버가 처음 한 번 만들 수 있고, 있는 코드는 방장만 바꾼다', async () => {
    await seed((db) => db.doc('trips/t1').set({ ownerUid: 'host', members: ['host', 'kim'], memberNames: {} }));
    await assertSucceeds(as('kim').doc('trips/t1').update({ inviteCode: 'made' }));
    await assertFails(as('kim').doc('trips/t1').update({ inviteCode: 'again' }));
    await assertSucceeds(as('host').doc('trips/t1').update({ inviteCode: 'again' }));
  });
  await test('들어오면서 제목·잠금·남의 이름·다른 사람을 함께 바꿀 수 없다', async () => {
    await seedTrip();
    const t = as('new').doc('trips/t1'), base = { members: FV.arrayUnion('new'), 'memberNames.new': 'new', 'joinCodes.new': 'code1' };
    await assertFails(t.update(Object.assign({}, base, { title: 'x' })));
    await assertFails(t.update(Object.assign({}, base, { locked: true })));
    await assertFails(t.update(Object.assign({}, base, { 'memberNames.kim': 'x' })));
    await assertFails(t.update(Object.assign({}, base, { members: FV.arrayUnion('new', 'friend') })));
  });
  await test('멤버가 아니면 여행 정보(제목·멤버 이름·초대 코드)를 읽을 수 없다', async () => {
    await seedTrip();
    await assertFails(as('new').doc('trips/t1').get());
    await assertFails(anon().doc('trips/t1').get());
    await assertSucceeds(as('kim').doc('trips/t1').get());
  });
  await test('없는 여행은 "없음"으로 읽힌다(옛 여행 옮기기에 필요)', async () => { await assertSucceeds(as('new').doc('trips/none').get()); });

  console.log('강퇴와 다시 부르기');
  await test('방장은 내보낼 수 있고, 내보낸 사람은 옛 코드로도 새 코드로도 못 들어온다', async () => {
    await seedTrip();
    await assertSucceeds(kick(as('host'), 'kim'));
    await assertFails(join(as('kim'), 'kim', 'code1'));
    await assertFails(join(as('kim'), 'kim', 'code2'));
    await assertFails(as('kim').doc('trips/t1').get());
    await assertFails(as('kim').doc('trips/t1/content/main').get());
  });
  await test('내보내면 옛 초대 링크는 다른 계정으로도 못 쓴다', async () => {
    await seedTrip(); await kick(as('host'), 'kim');
    await assertFails(join(as('kim-other-account'), 'kim-other-account', 'code1'));
    await assertSucceeds(join(as('new'), 'new', 'code2'));
  });
  await test('차단 표시나 새 초대 코드 없이 내보낼 수 없다', async () => {
    await seedTrip();
    await assertFails(as('host').doc('trips/t1').update({ members: FV.arrayRemove('kim') }));
    await assertFails(kick(as('host'), 'kim', { inviteCode: 'code1' }));
  });
  await test('내보내면서 다른 사람을 차단 목록에 넣을 수 없다', async () => {
    await seedTrip();
    await assertFails(kick(as('host'), 'kim', { 'blocked.stranger': 'x' }));
    await assertFails(as('host').doc('trips/t1').update({ 'blocked.stranger': 'x' }));
  });
  await test('방장은 내보낸 사람을 다시 부를 수 있다', async () => {
    await seedTrip(); await kick(as('host'), 'kim');
    await assertSucceeds(recall(as('host'), 'kim'));
    await assertSucceeds(as('kim').doc('trips/t1/content/main').get());
  });
  await test('방장이 아닌 멤버는 다시 부를 수 없고, 차단 목록도 못 고친다', async () => {
    await seedTrip(); await kick(as('host'), 'kim');
    await assertFails(recall(as('lee'), 'kim'));
    await assertFails(as('lee').doc('trips/t1').update({ 'blocked.kim': FV.delete() }));
  });
  await test('내보낸 사람은 자기 차단을 스스로 풀 수 없다', async () => {
    await seedTrip(); await kick(as('host'), 'kim');
    await assertFails(as('kim').doc('trips/t1').update({ 'blocked.kim': FV.delete() }));
    await assertFails(recall(as('kim'), 'kim'));
    await assertFails(as('kim').doc('trips/t1').update({ members: FV.arrayUnion('kim'), 'memberNames.kim': 'kim', 'joinCodes.kim': 'code2', 'blocked.kim': FV.delete() }));
  });
  await test('방장도 내보낸 적 없는 사람을 마음대로 넣을 수 없다', async () => {
    await seedTrip();
    await assertFails(as('host').doc('trips/t1').update({ members: FV.arrayUnion('stranger') }));
    await assertFails(recall(as('host'), 'stranger'));
  });
  await test('멤버는 남을 내보낼 수 없고, 방장은 자기를 내보낼 수 없다', async () => {
    await seedTrip();
    await assertFails(kick(as('lee'), 'kim'));
    await assertFails(kick(as('host'), 'host'));
  });
  await test('스스로 나간 사람은 초대 코드로 다시 들어올 수 있다', async () => {
    await seedTrip();
    await assertSucceeds(as('kim').doc('trips/t1').update({ members: FV.arrayRemove('kim'), 'memberNames.kim': FV.delete(), 'joinLogged.kim': FV.delete(), 'joinCodes.kim': FV.delete() }));
    await assertSucceeds(join(as('kim'), 'kim', 'code1'));
  });
  await test('방장은 바뀌지 않는다', async () => {
    await seedTrip();
    await assertFails(as('host').doc('trips/t1').update({ ownerUid: 'kim' }));
    await assertFails(as('kim').doc('trips/t1').update({ ownerUid: 'kim' }));
  });

  console.log('잠금과 여행 정보');
  await test('잠금은 방장만 걸고 푼다', async () => {
    await seedTrip();
    await assertFails(as('kim').doc('trips/t1').update({ locked: true }));
    await assertSucceeds(as('host').doc('trips/t1').update({ locked: true }));
    await assertFails(as('kim').doc('trips/t1').update({ locked: false }));
  });
  const flush = (db) => db.doc('trips/t1').set({ title: '새 제목', startDate: '2027-01-01', endDate: '', dayCount: 2, updatedAt: FV.serverTimestamp() }, { merge: true });
  await test('멤버는 제목·날짜를 저장할 수 있고, 잠긴 동안에는 방장만 할 수 있다', async () => {
    await seedTrip(); await assertSucceeds(flush(as('kim')));
    await seedTrip({ locked: true });
    await assertFails(flush(as('kim')));
    await assertSucceeds(flush(as('host')));
  });
  await test('잠긴 여행에도 들어오고, 참여 표시를 남기고, 나갈 수 있다', async () => {
    await seedTrip({ locked: true });
    await assertSucceeds(join(as('new'), 'new', 'code1'));
    await assertSucceeds(as('new').doc('trips/t1').update({ 'joinLogged.new': true }));
    await assertSucceeds(as('new').doc('trips/t1').update({ members: FV.arrayRemove('new'), 'memberNames.new': FV.delete() }));
  });
  await test('방장은 옛 멤버의 참여 표시를 채울 수 있다', async () => {
    await seedTrip();
    await assertSucceeds(as('host').doc('trips/t1').update({ 'joinLogged.kim': true, 'joinLogged.lee': true }));
    await assertSucceeds(as('host').doc('trips/t1').update({ memberLogBackfilled: true }));
  });
  await test('정해지지 않은 항목은 여행 정보에 넣을 수 없다', async () => {
    await seedTrip();
    await assertFails(as('kim').doc('trips/t1').update({ junk: 'x' }));
    await assertFails(as('host').doc('trips/t1').update({ junk: 'x' }));
  });
  await test('잠긴 여행의 첨부는 방장과 올린 사람만 손댈 수 있다', async () => {
    await seedTrip({ locked: true });
    await seed(async (db) => { await db.doc('trips/t1/att/a').set({ name: 'a', uploaderUid: 'host', private: false }); await db.doc('trips/t1/att/b').set({ name: 'b', uploaderUid: 'kim', private: false }); });
    await assertFails(as('kim').doc('trips/t1/att/a').delete());
    await assertFails(as('kim').doc('trips/t1/att/c').set({ name: 'c', uploaderUid: 'kim', private: false }));
    await assertSucceeds(as('kim').doc('trips/t1/att/b').delete());
    await assertSucceeds(as('host').doc('trips/t1/att/a').delete());
  });

  console.log('여행 5개 제한과 내 정보');
  await test('여행은 5개까지 만들 수 있고 6개째는 서버가 막는다', async () => {
    const db = as('u');
    for (let i = 1; i <= 5; i++) await assertSucceeds(newTrip(db, 'u', 'n' + i));
    await assertFails(newTrip(db, 'u', 'n6'));
  });
  await test('내 여행 목록에 적지 않고 만들 수 없다', async () => {
    await assertFails(as('u').doc('trips/n1').set({ ownerUid: 'u', members: ['u'], memberNames: {}, inviteCode: 'c' }));
  });
  await test('여행을 지우면 자리가 나고, 안 지운 여행은 목록에서 뺄 수 없다', async () => {
    const db = as('u');
    for (let i = 1; i <= 5; i++) await newTrip(db, 'u', 'n' + i);
    await assertFails(db.doc('users/u').set({ ownedTrips: FV.arrayRemove('n1') }, { merge: true }));
    await assertFails(db.doc('users/u').delete());
    await assertSucceeds(db.doc('trips/n1').delete());
    await assertSucceeds(db.doc('users/u').set({ ownedTrips: FV.arrayRemove('n1') }, { merge: true }));
    await assertSucceeds(newTrip(db, 'u', 'n6'));
  });
  await test('여행을 다 지우면 내 정보도 지울 수 있다(계정 삭제)', async () => {
    const db = as('u'); await newTrip(db, 'u', 'n1'); await newTrip(db, 'u', 'n2');
    await db.doc('trips/n1').delete(); await db.doc('trips/n2').delete();
    await assertSucceeds(db.doc('users/u').delete());
    await assertSucceeds(db.doc('users/u').delete()); // 끊겼다가 이어서 지울 때
  });
  await test('차단 목록을 미리 넣은 여행은 만들 수 없다', async () => {
    const db = as('u'), b = db.batch();
    b.set(db.doc('trips/n1'), { ownerUid: 'u', members: ['u'], memberNames: {}, inviteCode: 'c', blocked: { stranger: 'x' } });
    b.set(db.doc('users/u'), { ownedTrips: FV.arrayUnion('n1') }, { merge: true });
    await assertFails(b.commit());
  });
  await test('내 설정은 저장되고, 옛 설정 문서에 모르는 항목이 있어도 저장된다', async () => {
    const p = { avatarId: 'dog', tripOrder: ['a'], theme: 'b', lang: 'ko', wingingDate: '', wingingPicks: [], ownedTrips: [] };
    await assertSucceeds(as('u').doc('users/u').set(p, { merge: true }));
    await seed((db) => db.doc('users/old').set({ avatarId: 'x', legacyThing: 1 }));
    await assertSucceeds(as('old').doc('users/old').set(p, { merge: true }));
  });
  await test('내 정보 아래에 아무 자료나 만들 수 없고, 남의 정보는 못 본다', async () => {
    await seed((db) => db.doc('users/u').set({ avatarId: 'x' }));
    await assertFails(as('u').doc('users/u').set({ warning: 'x' }, { merge: true }));
    await assertFails(as('u').doc('users/u/notices/n').set({ a: 1 }));
    await assertFails(as('u').doc('users/u/trips/x').set({ a: 1 }));
    await assertFails(as('v').doc('users/u').get());
  });
  await test('옛 자리(users/{uid}/trips)의 여행은 옮기고 지울 수 있다', async () => {
    await seed(async (db) => { await db.doc('users/u/trips/old').set({ title: '옛 여행' }); await db.doc('users/u/trips/old/att/a').set({ data: 'x' }); });
    const db = as('u');
    await assertSucceeds(db.collection('users/u/trips').get());
    await assertSucceeds(db.doc('trips/old').set({ ownerUid: 'u', members: ['u'], memberNames: { u: 'u' }, title: '옛 여행', startDate: '', endDate: '', dayCount: 0, updatedAt: FV.serverTimestamp() }));
    await assertSucceeds(db.doc('trips/old/content/main').set({ days: {} }));
    await assertSucceeds(db.collection('users/u/trips/old/att').get());
    await assertSucceeds(db.doc('trips/old/att/a').set({ data: 'x', uploaderUid: 'u' }));
    await assertSucceeds(db.doc('users/u/trips/old/att/a').delete());
    await assertSucceeds(db.doc('users/u/trips/old').delete());
  });

  console.log('정지된 계정');
  const suspend = (uid) => seed((db) => db.doc('suspended/' + uid).set({ reason: '시험' }));
  await test('정지되면 바로 새 여행·참여·수정이 막힌다', async () => {
    await seedTrip(); await suspend('kim'); await suspend('new');
    await assertFails(newTrip(as('kim'), 'kim', 'n1'));
    await assertFails(join(as('new'), 'new', 'code1'));
    await assertFails(flush(as('kim')));
    await assertFails(as('kim').doc('trips/t1/content/main').update({ travelers: ['x'] }));
    await assertFails(as('kim').doc('trips/t1/att/z').set({ name: 'z', uploaderUid: 'kim', private: false }));
  });
  await test('정지돼도 보고, 나가고, 내 것을 지울 수 있다(앱에서 계정 삭제 가능)', async () => {
    await seedTrip(); await suspend('kim');
    await seed(async (db) => { await db.doc('users/kim').set({ avatarId: 'x', ownedTrips: ['mine'] }); await db.doc('trips/mine').set({ ownerUid: 'kim', members: ['kim'], memberNames: {} }); await db.doc('trips/t1/att/k').set({ name: 'k', uploaderUid: 'kim', private: false }); });
    const db = as('kim');
    await assertSucceeds(db.doc('trips/t1/content/main').get());
    await assertSucceeds(db.collection('trips/t1/att').where('uploaderUid', '==', 'kim').get());
    await assertSucceeds(db.doc('trips/t1/att/k').delete());
    await assertSucceeds(db.doc('trips/t1').update({ members: FV.arrayRemove('kim'), 'memberNames.kim': FV.delete(), 'joinLogged.kim': FV.delete() }));
    await assertSucceeds(db.doc('trips/mine').delete());
    await assertSucceeds(db.doc('users/kim').set({ tripOrder: [], ownedTrips: [] }, { merge: true }));
    await assertSucceeds(db.doc('users/kim').delete());
  });
  await test('정지 여부는 본인만 보고, 아무도 스스로 고칠 수 없다', async () => {
    await suspend('kim');
    await assertSucceeds(as('kim').doc('suspended/kim').get());
    await assertSucceeds(as('lee').doc('suspended/lee').get());
    await assertFails(as('lee').doc('suspended/kim').get());
    await assertFails(as('kim').doc('suspended/kim').delete());
    await assertFails(as('kim').doc('suspended/lee').set({ reason: 'x' }));
  });

  await testEnv.cleanup();
  console.log(`${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
