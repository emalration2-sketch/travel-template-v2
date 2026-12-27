/* 아바타: 비행기 창가에 앉은 열여섯. 칸은 100x136(창 모양), 빛은 왼쪽 위에서 든다. */
const FACES = (() => {
const INK = '#2a2230';
const both = s => s + `<g transform="translate(100 0) scale(-1 1)">${s}</g>`;
const eye = (x, y, r = 2.6) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${INK}"/><circle cx="${x - .8}" cy="${y - 1}" r="${r * .32}" fill="#fff"/>`;
const eyes = (y, d, r) => eye(50 - d, y, r) + eye(50 + d, y, r);
const smile = (y, w = 5, h = 3) => `<path d="M${50 - w} ${y}q${w / 2} ${h} ${w} 0q${w / 2} ${h} ${w} 0" fill="none" stroke="${INK}" stroke-width="1.500" stroke-linecap="round"/>`;
const nose = (y, w = 4.5, c = INK) => `<path d="M${50 - w} ${y}q${w}-2.600 ${w * 2} 0-.5 4.400-${w} 5-${w - .5}-.6-${w}-5z" fill="${c}"/>`;
const p = (d, f, o) => `<path d="${d}" fill="${f}"${o ? ` fill-opacity="${o}"` : ''}/>`;
const el = (x, y, rx, ry, f, o) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}"${o ? ` fill-opacity="${o}"` : ''}/>`;
const oval = (x, y, rx, ry) => `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0-${rx * 2} 0z`;
const SHOULDER = 'M12 137q1-31 38-33 37 2 38 33z';
const scarf = (c, k = c) => p('M29 97q21 11 42 0l3.500 10q-24.500 12-49 0z', c) + p('M61 107l10-3 6 24-10 3z', k);
const lit = d => `<path d="${d}" fill="url(#LIT)"/>`;   // 왼쪽은 밝게, 오른쪽은 그늘
const HILL = 'M0 104q26-15 52-7 26 7 48-4v44H0z', SEA = 'M0 96h100v41H0z', CLOUD = 'M0 108q8-12 21-7 8-15 25-8 13-10 25 1 14-6 29 6v37H0z';

return {
  default: { name: ['꾸리', 'Kkuri', 'クリ', '酷里'], sky: ['#6f83bd', '#f3b9a0'], land: [HILL, '#a77f96'],
    art: () => `<g transform="translate(50 141) scale(.78)">${kuriBody({ extra: `<g transform="translate(0 -7)">${KURI_HAT}</g>` }).replace('url(#kuBody)', 'url(#KU)')}</g>` },
  dog: { name: ['강아지', 'Dog', 'いぬ', '小狗'], sky: ['#7fb2d6', '#dcebee'], land: [HILL, '#8db39a'],
    art: () => { const h = 'M26 66q0-25 24-25t24 25q0 13-6 22-6 11-18 11T32 88q-6-9-6-22z';
      return p(SHOULDER, '#c4894f') + lit(SHOULDER) + p(h, '#d09a60') + p('M45 42q5-1.500 10 0l3 27q8 5 6 15-3 14-14 14t-14-14q-2-10 6-15z', '#f6e8d3') + lit(h) + both(p('M33 45q-13-1-18 17-3 17 5 23 8 0 11-17 1-13 2-23z', '#94613a')) + eyes(69, 12) + nose(77, 5.2) + `<path d="M50 82v4" stroke="${INK}" stroke-width="1.500"/>` + smile(86, 6, 3.4) + scarf('#b8473f', '#9d3a35'); } },
  cat: { name: ['고양이', 'Cat', 'ねこ', '小猫'], sky: ['#3f4a82', '#c98fa6'], land: [HILL, '#55507e'],
    art: () => { const h = oval(50, 71, 26, 23);
      return p(SHOULDER, '#6d7485') + lit(SHOULDER) + both(p('M27 66l1-29q11 4 19 14z', '#7c8495') + p('M31 55l1-12q6 3 9 7z', '#d9a6a4')) + p(h, '#8a92a3') + el(50, 82, 12, 9, '#eef0f2') + p('M46.500 49h7l-1.500 11h-4zM36 51l5-1.500 1 8zM64 51l-5-1.500-1 8z', '#5f6677') + lit(h) + both(`<ellipse cx="38.500" cy="70" rx="5" ry="4.600" fill="#e9c66a"/><ellipse cx="38.500" cy="70" rx="1.900" ry="4" fill="${INK}"/><circle cx="37.500" cy="68.500" r=".9" fill="#fff"/><path d="M33 80l-13-2M33 84l-12 2" stroke="#fff" stroke-opacity=".75" stroke-width=".9" stroke-linecap="round"/>`) + nose(77, 3, '#c97f80') + smile(82.500, 5) + p('M29 96q21 10 42 0l2 7q-23 11-46 0z', '#d3a13f') + `<circle cx="50" cy="107" r="4.200" fill="#f2cf73"/>`; } },
  rabbit: { name: ['토끼', 'Rabbit', 'うさぎ', '兔子'], sky: ['#e2a6ae', '#fbe2cf'], land: [CLOUD, '#fff3ea'],
    art: () => { const h = oval(50, 78, 24, 21);
      return p(SHOULDER, '#e6d8c8') + lit(SHOULDER) + both(p('M46 62Q30 46 29 22q0-10 7-9 11 5 13 47z', '#efe4d6') + p('M44 56Q34 42 33.500 24q0-5 3-4 6 6 7.500 36z', '#e5b3ab')) + p(h, '#f5ece0') + el(50, 88, 11, 8, '#fffaf2') + lit(h) + eyes(76, 12.500, 2.900) + both(el(34, 85, 4.200, 2.600, '#e8a49b', .7)) + nose(82, 3, '#c97f80') + smile(88, 4.500) + p('M29 100q21 9 42 0l2 7q-23 11-46 0z', '#5e86a8') + p('M50 110l-13-6v13zM50 110l13-6v13z', '#4d7393') + `<circle cx="50" cy="110" r="3.400" fill="#7fa3c0"/>`; } },
  tiger: { name: ['호랑이', 'Tiger', 'とら', '老虎'], sky: ['#c8765a', '#f4cf94'], land: [HILL, '#9a5a4c'],
    art: () => { const h = 'M22 70q0-28 28-28t28 28q0 13-8 21-7 8-20 8t-20-8q-8-8-8-21z';
      return p(SHOULDER, '#d0813f') + lit(SHOULDER) + both(el(27, 48, 9, 9, '#b96d33') + el(27.500, 48.500, 5, 5, '#f5e6d2')) + p(h, '#e29a50') + both(p('M50 78q-6-1-10 3-10 2-14 6 6 11 24 12z', '#f8ecd9') + el(38, 60, 6.500, 4, '#f8ecd9')) + p('M47.500 43h5l-1 12h-3zM38 45l5-1.500 2 9zM62 45l-5-1.500-2 9zM22.500 66l10 3-10 3zM24 77l9 0-7 5zM77.500 66l-10 3 10 3zM76 77l-9 0 7 5z', '#4b2f2c') + lit(h) + eyes(69, 12) + nose(76, 4.600, '#b0615a') + `<path d="M50 81v3.500" stroke="${INK}" stroke-width="1.500"/>` + smile(84.500, 6, 3.400) + p('M28 98q22 10 44 0l4 9q-26 13-52 0z', '#4f7f74') + p('M50 104l-9 20 9-5 9 5z', '#3f6a60'); } },
  fox: { name: ['원숭이', 'Monkey', 'さる', '猴子'], sky: ['#5f9aa8', '#e6dfb4'], land: [HILL, '#5f8a68'],   // 저장값은 예전 그대로 'fox'. 화면에는 늘 원숭이였다
    art: () => { const h = oval(50, 68, 25, 26);
      return p(SHOULDER, '#7a5340') + lit(SHOULDER) + both(el(23, 70, 9, 10, '#7a5340') + el(23.500, 70.500, 5, 6, '#e0b590')) + p(h, '#8d624b') + p('M43 46q0-9-7-9 10-5 14 4 1-9 9-10-5 5-2 15z', '#8d624b') + p('M50 58q-7-8-15-2-7 7 0 16-6 21 15 21t15-21q7-9 0-16-8-6-15 2z', '#eecaa4') + lit(h) + eyes(68, 9.500) + `<path d="M47.500 76.500h.1M52.500 76.500h.1" stroke="${INK}" stroke-width="2" stroke-linecap="round"/><path d="M41 83q9 7 18 0" fill="none" stroke="${INK}" stroke-width="1.600" stroke-linecap="round"/>` + both(p('M28 107l8-3 2 33h-9z', '#c4574a')); } },
  bear: { name: ['곰', 'Bear', 'くま', '小熊'], sky: ['#26315c', '#7f86b5'], land: [HILL, '#dfe6f2'],
    art: () => { const h = oval(50, 71, 27, 25);
      return p(SHOULDER, '#5e3f33') + lit(SHOULDER) + both(el(28, 50, 9.500, 9.500, '#5e3f33') + el(28.500, 50.500, 5, 5, '#a87c5f')) + p(h, '#73503f') + el(50, 82, 13, 10.500, '#d0aa84') + lit(h) + eyes(69, 12) + nose(76, 5) + `<path d="M50 81v3.500" stroke="${INK}" stroke-width="1.500"/>` + smile(84.500, 5.500) + scarf('#efe0c6', '#dcc8a6') + `<path d="M36 101l2 10M47 103.500v10M58 103l-1 10" stroke="#c4574a" stroke-width="2.200"/>`; } },
  panda: { name: ['판다', 'Panda', 'パンダ', '熊猫'], sky: ['#9cc4b2', '#eef2dc'], land: [HILL, '#7fa88c'],
    art: () => { const h = oval(50, 71, 27.500, 24.500);
      return p(SHOULDER, '#35323f') + lit(SHOULDER) + both(el(27, 50, 9.500, 9.500, '#35323f')) + p(h, '#f7f3ea') + lit(h) + both(`<ellipse cx="38" cy="70" rx="7.500" ry="8.500" transform="rotate(28 38 70)" fill="#35323f"/><circle cx="39.500" cy="69.500" r="2.300" fill="#fff"/><circle cx="39.800" cy="69.700" r="1.300" fill="${INK}"/>`) + nose(77, 4) + smile(83, 5) + `<path d="M58 88l25-13" stroke="#6f9a5c" stroke-width="3" stroke-linecap="round"/>` + p('M76 78q-1-10 9-14 3 9-9 14zM80 77q9-3 14 3-8 5-14-3z', '#86b06e'); } },
  lion: { name: ['사자', 'Lion', 'ライオン', '狮子'], sky: ['#e0a35c', '#f8e3b4'], land: [HILL, '#b8874e'],
    art: () => { const h = oval(50, 72, 21, 21); let mane = ''; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; mane += el((50 + Math.cos(a) * 25).toFixed(1), (70 + Math.sin(a) * 25).toFixed(1), 9.500, 9.500, i % 2 ? '#9c5530' : '#a96238'); }
      return p(SHOULDER, '#d29a52') + lit(SHOULDER) + mane + p(oval(50, 70, 27, 27), '#a35c34') + lit(oval(50, 70, 34, 34)) + both(el(33, 55, 5.500, 5.500, '#dfab64')) + p(h, '#e9ba74') + el(50, 82, 10.500, 8, '#f8e8cc') + lit(h) + eyes(70, 9.500) + nose(76, 4.500, '#8a4a3c') + `<path d="M50 81v3" stroke="${INK}" stroke-width="1.500"/>` + smile(84, 5) ; } },
  redfox: { name: ['여우', 'Fox', 'きつね', '狐狸'], sky: ['#4a6a94', '#efc9a8'], land: [HILL, '#6b5a78'],
    art: () => { const h = 'M50 100q-8-2-15-13-11-12-12-25l-1-28q12 5 18 14 10-3 20 0 6-9 18-14l-1 28q-1 13-12 25-7 11-15 13z';
      return p(SHOULDER, '#c0693a') + lit(SHOULDER) + p(h, '#d57a43') + both(p('M22 34q8 3 13 9-5 2-9 9-4-8-4-18z', '#4a3034') + p('M23.500 66q12 1 17 8 4 8 9.500 26-8-2-15-13-9-10-11.500-21z', '#fbeedd')) + lit(h) + eyes(70, 11.500, 2.500) + nose(89, 4.200) + p('M27 101q23 11 46 0l3 9q-26 12-52 0z', '#3f6f8c') + p('M31 108l-9 22 11 3 6-23z', '#33607c'); } },
  penguin: { name: ['펭귄', 'Penguin', 'ペンギン', '企鹅'], sky: ['#7ea9cf', '#e9f1f6'], land: [CLOUD, '#ffffff'],
    art: () => { const h = 'M23 137q-4-46 5-68 6-22 22-22t22 22q9 22 5 68z';
      return p(h, '#2f3a58') + p('M50 137q-22-2-17-34 2-12 17-12t17 12q5 32-17 34z', '#f8f5ee') + both(p('M50 66q-5-8-12-5-7 4-6 13 1 13 18 17z', '#f8f5ee')) + both(el(38.500, 80, 3, 2, '#eeb35a', .8)) + lit(h) + eyes(71, 9.500, 2.700) + p('M43 77q7-4 14 0-3 7-7 7.500-4-.5-7-7.500z', '#e6954a') + p('M44 78q6 2 12 0', '#c97a35') + p('M50 103l-11-6v13zM50 103l11-6v13z', '#b8473f') + `<circle cx="50" cy="103.500" r="3.200" fill="#d0665c"/>`; } },
  whale: { name: ['고래', 'Whale', 'くじら', '鲸鱼'], sky: ['#3c4f8c', '#f0b7a2'], land: [SEA, '#3f5f8f'],
    art: () => { const h = 'M10 98q-1-33 30-37 26-2 35 17 5 11 9 11 5-1 5-10-9-2-10-13 9 0 13 7 3-8 11-9 2 11-8 16 1 22-17 32-20 9-44 5-23-4-24-19z';
      return `<g transform="translate(-3 0)"><path d="M37 58q-1-12-9-15M37 58q0-13 8-17M37 58V38" fill="none" stroke="#fff" stroke-opacity=".9" stroke-width="2" stroke-linecap="round"/>${p(h, '#4d6fa3')}${p('M10 98q20 5 40-2 14-4 27 2-6 15-22 19-14 3-26 1-19-4-19-20z', '#e8eef3')}<path d="M18 103q16 5 33-1M22 109q14 4 28-1M30 114q10 2 18-1" fill="none" stroke="#b9c8d8" stroke-width="1.300" stroke-linecap="round"/>${lit(h)}${eye(30, 90, 2.600)}<path d="M15 95q6 4 12 2" fill="none" stroke="${INK}" stroke-width="1.500" stroke-linecap="round"/></g>` + p('M0 113q12-6 25 0t25 0 25 0 25 0v24H0z', '#2f4c7c') + p('M0 121q12-5 25 0t25 0 25 0 25 0v16H0z', '#28416d') + `<path d="M12 118h14M58 117h18" stroke="#fff" stroke-opacity=".5" stroke-width="1.400" stroke-linecap="round"/>`; } },
  gull: { name: ['갈매기', 'Seagull', 'かもめ', '海鸥'], sky: ['#5fa4cf', '#d8eef2'], land: [SEA, '#4a90ad'],
    art: () => { const b = 'M20 137q-2-32 14-42 1-32 19-32t18 21q-2 11 2 19 10 12 9 34z';
      return p(b, '#fbfaf5') + p('M20 137q-2-30 13-41 12 6 13 41z', '#93a3b4') + p('M20 137q0-14 5-25 6 8 7 25z', '#4a5668') + lit(b) + eye(57, 78, 2.500) + p('M69 78l18 4q1 4-3 5l-14 0q-3-5-1-9z', '#eab04a') + p('M70 83l14 0', '#c98a2f') + `<path d="M70 83h14" stroke="#bb7f2c" stroke-width="1.200"/>` + p('M33 66q-3-6 1-13 8-9 19-9t17 9q4 6 1 12-19-6-38 1z', '#f5f4ee') + p('M34 66q19-8 38-1l4 4q-23-7-43 2z', '#26355a') + `<circle cx="54" cy="55" r="3.400" fill="#dca94c"/>`; } },
  owl: { name: ['부엉이', 'Owl', 'ふくろう', '猫头鹰'], sky: ['#1f2850', '#5d6399'], land: [HILL, '#2c3358'], stars: 1,
    art: () => { const h = 'M20 137q-3-40 4-58-1-20-4-34 11 1 19 7 11-3 22 0 8-6 19-7-3 14-4 34 7 18 4 58z';
      return p(h, '#7d5f4c') + p('M50 137q-20 0-17-26 5-12 17-12t17 12q3 26-17 26z', '#dcc4a2') + `<path d="M42 112q2 3 4 0M54 112q2 3 4 0M48 119q2 3 4 0M40 126q2 3 4 0M56 126q2 3 4 0" fill="none" stroke="#94705a" stroke-width="1.600" stroke-linecap="round"/>` + lit(h) + both(`<circle cx="37" cy="73" r="13.500" fill="#e9d6b8"/><circle cx="38" cy="73" r="8" fill="#e8a944"/><circle cx="38.500" cy="73" r="4.700" fill="${INK}"/><circle cx="36.800" cy="71" r="1.600" fill="#fff"/>`) + p('M50 76l-4.500 4q2 8 4.500 9 2.500-1 4.500-9z', '#c98a3f'); } },
  camel: { name: ['낙타', 'Camel', 'らくだ', '骆驼'], sky: ['#7aa7c4', '#f6dcb0'], land: ['M0 100q28-20 54-5 24 12 46-8v50H0z', '#dfb173'],
    art: () => { const n = 'M30 137q8-20 6-44l28 0q-2 24 8 44z', h = 'M31 60q0-20 19-20t19 20q0 10-3 18 3 6 2 12-2 11-18 11T32 90q-1-6 2-12-3-8-3-18z';
      return p(n, '#b98755') + lit(n) + both(p('M33 50q-12-6-16 0 2 9 15 9z', '#b98755')) + p('M38 43q2-9 12-9t12 9q-12-5-24 0z', '#9a6c42') + p(h, '#cc9a66') + el(50, 90, 15.500, 10, '#e3bd8e') + lit(h) + both(`<ellipse cx="38.500" cy="63" rx="4" ry="3.300" fill="${INK}"/><circle cx="37.600" cy="62" r="1" fill="#fff"/><path d="M33 60q5-5 11 0" fill="none" stroke="#7d5432" stroke-width="2.600" stroke-linecap="round"/><path d="M44.500 85.500l2 2.500" stroke="${INK}" stroke-width="1.800" stroke-linecap="round"/>`) + `<path d="M42 94q8 4 16 0" fill="none" stroke="${INK}" stroke-width="1.500" stroke-linecap="round"/><path d="M33.500 76q16 5 33 0" fill="none" stroke="#b8473f" stroke-width="3.200"/><circle cx="33.500" cy="77" r="2.600" fill="#dca94c"/><circle cx="66.500" cy="77" r="2.600" fill="#dca94c"/>`; } },
  seal: { name: ['물범', 'Seal', 'あざらし', '海豹'], sky: ['#a9b6d8', '#f3dfe0'], land: [SEA, '#7f9dbd'],
    art: () => { const h = 'M22 137q-3-34 4-52 6-25 24-25t24 25q7 18 4 52z';
      return '<g transform="translate(-10 -21) scale(1.2)">' + p(h, '#a9b1bd') + lit(h) + `<g fill="#7f8896" fill-opacity=".7"><circle cx="38" cy="68" r="1.800"/><circle cx="46" cy="65" r="1.500"/><circle cx="60" cy="68" r="1.900"/><circle cx="31" cy="106" r="2.300"/><circle cx="68" cy="102" r="2"/><circle cx="63" cy="110" r="1.600"/></g>` + both(`<circle cx="38" cy="82" r="4.800" fill="${INK}"/><circle cx="36.500" cy="80" r="1.600" fill="#fff"/><ellipse cx="45" cy="93" rx="7" ry="5.500" fill="#dfe3e8"/><path d="M40 93l-16-2M40 96l-14 3" stroke="#fff" stroke-opacity=".85" stroke-width=".9" stroke-linecap="round"/>`) + nose(87, 3.600) + '</g>' + p('M0 117q12-6 25 0t25 0 25 0 25 0v20H0z', '#5f82a8') + p('M0 124q12-5 25 0t25 0 25 0 25 0v13H0z', '#4f7298'); } },
};
})();
const faceOf = id => Object.hasOwn(FACES, id) ? id : 'default';
const faceName = id => L4(FACES[faceOf(id)].name);
let faceN = 0;
function faceSVG(id){
  const k = faceOf(id), f = FACES[k], u = 'fc' + (++faceN);   // 한 화면에 같은 그림이 여러 번 나오므로 색 정의 이름을 매번 새로 짓는다
  return `<svg class="face" data-face="${k}" viewBox="0 0 100 136" aria-hidden="true"><defs>
    <linearGradient id="${u}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${f.sky[0]}"/><stop offset=".82" stop-color="${f.sky[1]}"/></linearGradient>
    <linearGradient id="${u}l" x1="0" y1="0" x2="1" y2=".25"><stop offset="0" stop-color="#fff3df" stop-opacity=".34"/><stop offset=".42" stop-color="#fff3df" stop-opacity="0"/><stop offset=".6" stop-color="#1c1a3a" stop-opacity="0"/><stop offset="1" stop-color="#1c1a3a" stop-opacity=".26"/></linearGradient>
    <linearGradient id="${u}k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8a673"/><stop offset="1" stop-color="#b9603d"/></linearGradient></defs>
    <rect width="100" height="136" fill="url(#${u}s)"/>${f.stars ? '<g fill="#fff"><circle cx="16" cy="22" r="1"/><circle cx="34" cy="14" r="1.400"/><circle cx="62" cy="20" r="1"/><circle cx="84" cy="32" r="1.300"/><circle cx="76" cy="12" r=".9"/></g>' : ''}<path d="${f.land[0]}" fill="${f.land[1]}"/>
    ${f.art().replace(/url\(#LIT\)/g, `url(#${u}l)`).replace(/url\(#KU\)/g, `url(#${u}k)`)}</svg>`;
}
