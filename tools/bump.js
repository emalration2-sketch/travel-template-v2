/* 배포할 때마다 앱 버전을 올린다:  npm run bump 1.2.0
   번호가 적힌 세 파일을 같이 고친다. 셋이 다르면 켜 둔 화면에 새 버전 안내가 나오지 않거나, 새 화면이 옛 파일과 섞인다. */
const fs = require('fs'), path = require('path');
const at = (f) => path.join(__dirname, '..', f), num = (v) => v.split('.').reduce((n, x) => n * 1000 + Number(x), 0);
const now = fs.readFileSync(at('sky/guard.js'), 'utf8').match(/const APP_VERSION = '([\d.]+)'/)[1], next = process.argv[2] || '';
if (!/^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(next) || num(next) <= num(now)) {
  console.error(`지금 버전은 ${now} 이에요. 이보다 높은 번호를 적어 주세요. 예: npm run bump ${now.replace(/\d+$/, (n) => Number(n) + 1)}`);
  process.exit(1);
}
for (const [f, before, after] of [
  ['sky/guard.js', `const APP_VERSION = '${now}'`, `const APP_VERSION = '${next}'`],
  ['sw.js', `const CACHE = 'tt-shell-${now}'`, `const CACHE = 'tt-shell-${next}'`],
  ['index.html', `?v=${now}"`, `?v=${next}"`],
  ['index.html', `>v${now} · ©`, `>v${next} · ©`],
]) {
  const s = fs.readFileSync(at(f), 'utf8');
  if (!s.includes(before)) { console.error(`${f} 에서 ${before} 를 찾지 못했어요.`); process.exit(1); }
  fs.writeFileSync(at(f), s.split(before).join(after));
}
console.log(`${now} 에서 ${next} 로 올렸어요.`);
