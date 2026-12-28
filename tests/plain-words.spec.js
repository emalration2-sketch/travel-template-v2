const { test, expect } = require('./support/fixtures');

// 앱의 한국어 문장은 처음 보는 사람도 알아들어야 한다. 설명 없이 쓰던 말이 다시 들어오면 여기서 걸린다.
test('한국어 문장에 설명 없이 쓰던 말과 딱딱한 말투가 없다', async ({ page }) => {
  await page.goto('/');
  const bad = await page.evaluate(() => {
    const all = Object.entries(I18N.ko).filter(([k]) => !/noteText$/i.test(k))   // 멤버 활동 기록은 저장되는 글이라 그대로 둔다
      .concat(DAILY_TASKS.map((x, i) => ['할 일 ' + i, x[0]]), WINGING_PROMPTS.map((x, i) => ['즉흥 ' + i, x[0]]), Object.entries(ASKS).map(([k, x]) => [k, x[0]]));
    return all.filter(([, v]) => /한 칸|창이 열|창을 열|습니다|타이포그래피|오브제|마인드 세팅|관통하는/.test(v)).map(([k, v]) => k + ': ' + v);
  });
  expect(bad).toEqual([]);
});
