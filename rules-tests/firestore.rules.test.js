// Firestore 보안 규칙을 실제 에뮬레이터로 검증하는 스크립트.
// Playwright 스텁(tests/support/firebase-stub.js)은 규칙을 전혀 강제하지 않으므로,
// 규칙 자체의 의미(누가 무엇을 읽고 쓸 수 있는가)는 이 스크립트로만 검증된다.
//
// 실행: firebase emulators:exec --project travel-template-rules-test \
//         "node rules-tests/firestore.rules.test.js"
//
// (firebase.json 의 emulators.firestore.port 를 사용한다. package.json 의
// "test:rules" 스크립트로 동일하게 실행할 수 있다.)

const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');

let testEnv;
let passed = 0;
let failed = 0;

async function seed(fn) {
  await testEnv.withSecurityRulesDisabled(async (ctx) => { await fn(ctx.firestore()); });
}

async function test(name, fn) {
  try {
    await fn();
    console.log('  ok', name);
    passed++;
  } catch (e) {
    console.log('  FAIL', name, '\n    ', e.message);
    failed++;
  }
}

async function main() {
  testEnv = await initializeTestEnvironment({
    projectId: 'travel-template-rules-test',
    firestore: {
      rules: fs.readFileSync(path.join(__dirname, '..', 'firestore.rules'), 'utf8'),
    },
  });

  // ---- 읽기: private 첨부 ----

  await seed(async (db) => {
    await db.doc('trips/t1').set({ ownerUid: 'owner1', members: ['owner1', 'u2'], memberNames: {} });
    await db.doc('trips/t1/att/a1').set({ name: 'passport', uploaderUid: 'u2', private: true, data: 'x' });
  });

  await test('업로더 본인은 자신이 private 로 표시한 첨부를 읽을 수 있다', async () => {
    const u2 = testEnv.authenticatedContext('u2').firestore();
    await assertSucceeds(u2.doc('trips/t1/att/a1').get());
  });

  await test('같은 트립의 다른 멤버(오너 포함)는 남의 private 첨부를 읽을 수 없다', async () => {
    const owner1 = testEnv.authenticatedContext('owner1').firestore();
    await assertFails(owner1.doc('trips/t1/att/a1').get());
  });

  // ---- 업로더가 트립을 떠난 뒤: 본인도, 남은 멤버도 못 읽는다 ----

  await seed(async (db) => {
    // u2 가 이미 나가서 members 에 없는 상태를 직접 시뮬레이션(leaveTrip 을 거치지 않고도
    // "탈퇴 후" 상태를 재현 — 규칙 자체가 시점과 무관하게 항상 같은 결과를 내는지 확인하는 게 목적).
    await db.doc('trips/t2').set({ ownerUid: 'owner2', members: ['owner2'], memberNames: {} });
    await db.doc('trips/t2/att/a2').set({ name: 'voucher', uploaderUid: 'u2', private: true, data: 'x' });
  });

  await test('업로더가 트립 멤버가 아니게 되면 본인조차 그 private 첨부를 못 읽는다', async () => {
    const u2 = testEnv.authenticatedContext('u2').firestore();
    await assertFails(u2.doc('trips/t2/att/a2').get()); // members 밖이라 애초에 att 자체에 접근 불가
  });

  await test('업로더가 떠난 뒤에도 남은 멤버(오너)는 그 private 첨부를 읽을 수 없다', async () => {
    const owner2 = testEnv.authenticatedContext('owner2').firestore();
    await assertFails(owner2.doc('trips/t2/att/a2').get()); // uid 가 uploaderUid 와 같을 수 없음
  });

  // 중요한 함정(에뮬레이터로 직접 발견): Firestore 는 list/컬렉션 쿼리를 "문서별로" 평가하지
  // 않는다 — 규칙을 실제 문서 데이터 없이 한 번 "추상적으로" 평가해서, 그 결과가 항상 참이면
  // (지금 규칙처럼 "private 기본값 false → 조건 충족"이 가능하면) 쿼리 전체를 통째로 허용하고,
  // 그 뒤로는 개별 문서를 다시 걸러내지 않는다. 즉 컬렉션 전체를 무필터로 .get() 하면 private
  // 여부와 무관하게 전부 돌아온다 — 개별 문서 get()/update() 에서 규칙이 정상 작동하는 것과는
  // 완전히 별개다. 그래서 앱 코드(ensureAttachmentsLoaded)는 이 방식을 쓰면 안 되고, 첨부 id별로
  // 개별 get() 을 Promise.all 로 병렬 호출해야 한다 — 아래 두 테스트가 그 사실과 대안을 검증한다.
  await test('[함정 확인] att 서브컬렉션을 무필터로 전체 조회하면 private 문서도 그대로 새어나온다 — 앱은 이 방식을 쓰면 안 된다', async () => {
    const owner1 = testEnv.authenticatedContext('owner1').firestore();
    const snap = await assertSucceeds(owner1.collection('trips/t1/att').get());
    assert.ok(snap.docs.some(d => d.id === 'a1'), 'Firestore list 규칙의 알려진 한계 — 전체 조회는 필터링되지 않는다');
  });

  await test('[안전한 대안] 첨부 id별 개별 get() 을 병렬로 모으면 private 문서는 정확히 제외된다', async () => {
    const owner1 = testEnv.authenticatedContext('owner1').firestore();
    const ids = ['a1']; // 실제 앱은 state.attachments(매니페스트)에서 이 id 목록을 얻는다
    const results = await Promise.all(ids.map(id =>
      owner1.doc('trips/t1/att/' + id).get().then(d => d, () => null)
    ));
    assert.ok(results.every(r => r === null), '개별 get() 방식이면 권한 없는 문서는 null(실패)로 걸러져야 함');
  });

  // ---- private 이 아니거나(또는 필드가 아예 없는) 첨부는 그대로 멤버 전체 공개 ----

  await seed(async (db) => {
    await db.doc('trips/t3').set({ ownerUid: 'owner3', members: ['owner3', 'u4'], memberNames: {} });
    await db.doc('trips/t3/att/a3').set({ name: 'view', uploaderUid: 'u4', private: false, data: 'x' });
    await db.doc('trips/t3/att/legacy').set({ name: 'old', data: 'x' }); // 이 기능 이전에 업로드된 첨부 시뮬레이션
  });

  await test('private:false 첨부는 업로더가 아닌 멤버도 읽을 수 있다', async () => {
    const owner3 = testEnv.authenticatedContext('owner3').firestore();
    await assertSucceeds(owner3.doc('trips/t3/att/a3').get());
  });

  await test('uploaderUid/private 필드가 아예 없는 기존 첨부는 마이그레이션 없이도 멤버 누구나 읽을 수 있다', async () => {
    const u4 = testEnv.authenticatedContext('u4').firestore();
    await assertSucceeds(u4.doc('trips/t3/att/legacy').get());
  });

  // ---- 생성: uploaderUid 위조 방지 ----

  await seed(async (db) => {
    await db.doc('trips/t5').set({ ownerUid: 'owner5', members: ['owner5', 'u6'], memberNames: {} });
  });

  await test('멤버는 자신을 uploaderUid 로 하는 첨부를 새로 만들 수 있다', async () => {
    const u6 = testEnv.authenticatedContext('u6').firestore();
    await assertSucceeds(u6.doc('trips/t5/att/new1').set({ name: 'x', uploaderUid: 'u6', private: false, data: 'x' }));
  });

  await test('다른 사람을 uploaderUid 로 사칭해서 첨부를 만들 수는 없다', async () => {
    const u6 = testEnv.authenticatedContext('u6').firestore();
    await assertFails(u6.doc('trips/t5/att/new2').set({ name: 'x', uploaderUid: 'owner5', private: false, data: 'x' }));
  });

  // ---- 수정: private 토글은 업로더만, 그 외 필드는 멤버 누구나 ----

  await seed(async (db) => {
    await db.doc('trips/t6').set({ ownerUid: 'owner6', members: ['owner6', 'u7'], memberNames: {} });
    await db.doc('trips/t6/att/a6').set({ name: 'old', uploaderUid: 'u7', private: false, data: 'x' });
  });

  await test('업로더 본인은 private 값을 토글할 수 있다', async () => {
    const u7 = testEnv.authenticatedContext('u7').firestore();
    await assertSucceeds(u7.doc('trips/t6/att/a6').set({ private: true }, { merge: true }));
  });

  await test('업로더가 아닌 멤버는 private 값을 토글할 수 없다', async () => {
    // 위 테스트가 private 을 true 로 바꿔놨으므로, 다시 false 로 되돌리려는 시도가 막혀야 한다.
    const owner6 = testEnv.authenticatedContext('owner6').firestore();
    await assertFails(owner6.doc('trips/t6/att/a6').set({ private: false }, { merge: true }));
  });

  await seed(async (db) => {
    await db.doc('trips/t6/att/a6').set({ name: 'old', uploaderUid: 'u7', private: false, data: 'x' }); // private 상태 리셋
  });

  await test('업로더가 아닌 멤버도 private 을 건드리지 않는 수정(이름 변경)은 할 수 있다', async () => {
    const owner6 = testEnv.authenticatedContext('owner6').firestore();
    await assertSucceeds(owner6.doc('trips/t6/att/a6').set({ name: 'renamed' }, { merge: true }));
  });

  // ---- 회귀: uploaderUid 는 업로더가 아닌 사람이 바꿀 수 없다(2단계 탈취 방지) ----
  // 리뷰에서 지적된 실제 버그: private 을 안 건드리면 통과되는 걸 이용해 ① 먼저 uploaderUid 를
  // 공격자 자신으로 바꿔치기(이때는 private 불변이라 통과) → ② 그다음 요청에서 private 을
  // 토글(이젠 "uploaderUid==내 uid" 라 통과) — 두 단계로 나누면 원래 업로더를 차단하거나
  // 이 기능 이전의 공용 사진을 가로채 숨길 수 있었다. uploaderUid 불변을 update 전체의
  // 최상위 AND 조건으로 추가해서 막는다.

  await seed(async (db) => {
    await db.doc('trips/t8').set({ ownerUid: 'owner8', members: ['owner8', 'u9'], memberNames: {} });
    await db.doc('trips/t8/att/a8').set({ name: 'old', uploaderUid: 'owner8', private: false, data: 'x' });
  });

  await test('[회귀] 업로더가 아닌 멤버는 uploaderUid 자체를 바꿔치기할 수 없다(private 은 안 건드려도)', async () => {
    const u9 = testEnv.authenticatedContext('u9').firestore();
    await assertFails(u9.doc('trips/t8/att/a8').set({ uploaderUid: 'u9' }, { merge: true }));
  });

  await test('[회귀] uploaderUid 를 못 바꾸므로, 그 뒤 private 토글도 여전히 막힌다(2단계 탈취 전체 차단)', async () => {
    // 직전 테스트의 시도가 이미 거부됐어야 하지만, 혹시라도 먼저 성공했다고 가정해도
    // 그 다음 단계(자신을 업로더로 private 토글)까지 막히는지 독립적으로 재확인한다.
    const u9 = testEnv.authenticatedContext('u9').firestore();
    await assertFails(u9.doc('trips/t8/att/a8').set({ uploaderUid: 'u9', private: true }, { merge: true }));
  });

  await seed(async (db) => {
    await db.doc('trips/t9').set({ ownerUid: 'owner9', members: ['owner9', 'u10'], memberNames: {} });
    await db.doc('trips/t9/att/legacy2').set({ name: 'shared-old' }); // uploaderUid 없는 기존(공용) 첨부
  });

  await test('[회귀] uploaderUid 가 아예 없는 기존 공용 첨부도 아무나 자기 걸로 선점할 수 없다', async () => {
    const u10 = testEnv.authenticatedContext('u10').firestore();
    await assertFails(u10.doc('trips/t9/att/legacy2').set({ uploaderUid: 'u10' }, { merge: true }));
  });

  // ---- 삭제: private 여부와 무관하게 멤버 누구나(고아 데이터 정리 가능) ----

  await seed(async (db) => {
    await db.doc('trips/t7').set({ ownerUid: 'owner7', members: ['owner7', 'u8'], memberNames: {} });
    await db.doc('trips/t7/att/a7').set({ name: 'x', uploaderUid: 'u8', private: true, data: 'x' });
  });

  await test('업로더가 아닌 멤버(오너)도 private 첨부를 삭제할 수 있다(내용을 보지 않고도 정리 가능해야 함)', async () => {
    const owner7 = testEnv.authenticatedContext('owner7').firestore();
    await assertSucceeds(owner7.doc('trips/t7/att/a7').delete());
  });

  await testEnv.cleanup();

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });
