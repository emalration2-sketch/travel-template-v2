const { test, expect } = require('./support/fixtures');

const lum = c => { const v = c.map(x => x / 255).map(x => x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };

// 글자가 실제로 놓이는 짝들. 어느 테마에서든 4.5 이상이어야 읽힌다.
const PAIRS = [['--ink', '--paper'], ['--ink', '--paper-2'], ['--ink', '--card'], ['--ink-soft', '--paper'], ['--ink-soft', '--card'],
  ['--ink-faint', '--paper'], ['--ink-faint', '--paper-2'], ['--ink-faint', '--card'], ['--teal', '--paper'], ['--teal', '--paper-2'], ['--teal', '--card'],
  ['--red', '--paper'], ['--red', '--card'], ['--on-main', '--teal'], ['--on-main', '--red'], ['--on-glow', '--glow'], ['--glow', '--night'],
  ['--on-sky', '--night'], ['--on-sky', '--head'], ['--glow', '--head']];

test('다섯 테마 모두 글자가 바탕에서 또렷하다', async ({ page }) => {
  await page.goto('/');
  const got = await page.evaluate(pairs => {
    const probe = document.body.appendChild(document.createElement('div')), out = {};
    const rgb = k => { probe.style.color = 'var(' + k + ')'; return getComputedStyle(probe).color.match(/\d+/g).slice(0, 3).map(Number); };
    for (const t of ['a', 'b', 'c', 'd', 'e']) { document.documentElement.dataset.theme = t; out[t] = pairs.map(p => p.map(rgb)); }
    return out;
  }, PAIRS);
  const low = [];
  for (const [t, list] of Object.entries(got)) list.forEach(([a, b], i) => { const c = contrast(a, b); if (c < 4.5) low.push(`${t} ${PAIRS[i].join(' on ')} ${c.toFixed(2)}`); });
  expect(low).toEqual([]);
  for (const t of Object.keys(got)) expect(contrast(...got[t][0]), t + ' 일정 글자').toBeGreaterThan(9);   // 일정은 가장 또렷하게
  expect(new Set(Object.values(got).map(l => l[0].join())).size).toBe(5);   // 테마마다 색이 다르다
});
