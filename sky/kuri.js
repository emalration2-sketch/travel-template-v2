/* 꾸리: 다음 여행에 따라 하는 짓이 달라지는 여행 가방.
   여기는 그림만 둔다. 옆에 붙는 말과 눌렀을 때 나오는 내용은 kuri-talk.js. */
const KC = { ink: '#3a2628', line: '#5a382e', cream: '#f5e2c4', gold: '#dca94c', red: '#c9543f', blue: '#4f8296', paper: '#fdf8ee', navy: '#2b3550' };
const KURI_EYES = {
  open: `<ellipse class="blink" cx="-8.500" cy="-58" rx="3.100" ry="3.600" fill="${KC.ink}"/><ellipse class="blink" cx="8.500" cy="-58" rx="3.100" ry="3.600" fill="${KC.ink}"/><circle cx="-7.500" cy="-59.400" r="1" fill="#fff"/><circle cx="9.500" cy="-59.400" r="1" fill="#fff"/>`,
  sleep: `<path d="M-12.500-58q4 3.600 8 0M4.500-58q4 3.600 8 0" fill="none" stroke="${KC.ink}" stroke-width="2" stroke-linecap="round"/>`,
  glad: `<path d="M-12.500-56q4-5.600 8 0M4.500-56q4-5.600 8 0" fill="none" stroke="${KC.ink}" stroke-width="2.200" stroke-linecap="round"/>`,
  shade: `<path d="M-19-63h38v3.500q0 7.500-8.500 7.500-7.500 0-8.500-7h-4q-1 7-8.500 7-8.500 0-8.500-7.500z" fill="#2a2430"/><path d="M-15-60.500l5 5M5-60.500l5 5" stroke="#fff" stroke-opacity=".45" stroke-width="1.600" stroke-linecap="round"/>`,
};
const KURI_MOUTH = { open: 'M-3.500-49q3.500 3.200 7 0', sleep: 'M-2-48.500h4', glad: 'M-5-50q5 6.500 10 0', shade: 'M-4-47.500q4 3.600 8 0' };
// 가방 몸. 발이 (0,0), 키 약 118. extra 는 몸 앞에, back 은 몸 뒤에 놓이는 것
function kuriBody({ eyes = 'open', back = '', extra = '', arms = '', feet = '' } = {}) {
  const belt = x => `<rect x="${x}" y="-98" width="10" height="90" fill="${KC.cream}"/><rect x="${x + 7}" y="-98" width="3" height="90" fill="#dcc299"/><rect x="${x - 2}" y="-40" width="14" height="12" rx="3" fill="${KC.gold}"/><rect x="${x + 2}" y="-37" width="6" height="6" rx="1.500" fill="#8f6528"/>`;
  return `<ellipse cx="0" cy="0" rx="50" ry="5" fill="#0b1122" opacity=".38"/>${back}<g class="body">
    <path d="M-15-96v-11q0-8 8-8H7q8 0 8 8v11" fill="none" stroke="${KC.line}" stroke-width="5.500"/>
    ${feet || `<rect x="-29" y="-9" width="16" height="9" rx="3.500" fill="#4a2f2a"/><rect x="13" y="-9" width="16" height="9" rx="3.500" fill="#4a2f2a"/>`}
    <rect x="-44" y="-98" width="88" height="92" rx="19" fill="url(#kuBody)"/>${belt(-31)}${belt(21)}
    <path d="M-38.500-80v52" stroke="#ffe0bb" stroke-opacity=".6" stroke-width="2.200" stroke-linecap="round"/>
    ${KURI_EYES[eyes]}<path d="${KURI_MOUTH[eyes]}" fill="none" stroke="${KC.ink}" stroke-width="1.900" stroke-linecap="round"/>
    <ellipse cx="-15.500" cy="-51" rx="4.200" ry="2.500" fill="#f08c74" opacity=".75"/><ellipse cx="15.500" cy="-51" rx="4.200" ry="2.500" fill="#f08c74" opacity=".75"/>
    ${extra}${arms}</g>`;
}
const kuriArm = d => `<path d="${d}" fill="none" stroke="#a0533a" stroke-width="6.500" stroke-linecap="round"/>`;
// 뜯어 쓰는 달력. 남은 날이 많을수록 두껍다
function kuriCal(x, y, n) {
  const thick = Math.min(5, Math.ceil(n / 20)), size = String(n).length > 2 ? 27 : 38;
  let pages = ''; for (let i = thick; i > 0; i--) pages += `<rect x="${i * 1.8}" y="${i * 1.8}" width="60" height="62" rx="5" fill="${i % 2 ? '#d8cfc2' : '#efe7da'}"/>`;
  return `<g transform="translate(${x} ${y})"><ellipse cx="32" cy="70" rx="38" ry="4" fill="#0b1122" opacity=".3"/>${pages}<rect width="60" height="66" rx="5" fill="${KC.paper}"/><path d="M5 0h50q5 0 5 5v11H0V5q0-5 5-5z" fill="${KC.red}"/><circle cx="17" cy="8" r="2.300" fill="#7f2d22"/><circle cx="43" cy="8" r="2.300" fill="#7f2d22"/><path d="M46 66l14-12v7q0 5-5 5z" fill="#d8cfc2"/><text class="kuri-cal" x="30" y="${size > 30 ? 52 : 49}" font-size="${size}" text-anchor="middle" fill="${KC.navy}">${n}</text></g>`;
}
const kuriPic = (href, x, y, w, h, clip) => `<image href="${href}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${clip})"/>`;
const kuriSock = (x, y, c, k = 1, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})"><path d="M0-22h11v13q0 3 3 4l6 2q4 1 4 5t-5 4H8q-8 0-8-8z" fill="${c}"/><path d="M0-22h11v5H0z" fill="#fff" fill-opacity=".85"/><path d="M0-12h11" stroke="#fff" stroke-opacity=".5" stroke-width="2"/></g>`;

const KURI_HAT = `<path d="M-37-98q4-15 37-15t37 15z" fill="#ecd3a0"/><path d="M-54-94q54-13 108 0-54 9-108 0z" fill="#f3dfb2"/><path d="M-35-101q35-7 70 0v4q-35-6-70 0z" fill="${KC.red}"/>`;

const KURI_ART = {
  // 갈 곳이 없다: 거미가 줄을 칠 만큼 오래 자는 중, 옆에는 비어 있는 표
  none: o => `<g stroke="#fff" stroke-opacity=".6" fill="none" stroke-width=".9"><path d="M20 6l52 34M20 6l20 62M20 6l38 50"/><path d="M34 15q-1 9-8 10M46 23q-1 16-14 23M58 31q-1 24-21 37"/></g>
    <g class="spider"><path d="M46 23v45" stroke="#fff" stroke-opacity=".6" stroke-width=".9"/><circle cx="46" cy="71" r="3.600" fill="${KC.navy}" stroke="#fff" stroke-opacity=".7" stroke-width=".8"/></g>
    <g transform="translate(122 146) rotate(-5)">${kuriBody({ eyes: 'sleep' })}</g>${kuriZz(150, 42)}
    ${o.crop ? '' : `<g transform="rotate(4 252 108)"><path d="M190 74h124q5 0 5 5v14a9 9 0 0 0 0 18v14q0 5-5 5H190q-5 0-5-5v-14a9 9 0 0 0 0-18V79q0-5 5-5z" fill="#fff" fill-opacity=".12" stroke="#fff" stroke-width="1.600" stroke-dasharray="5 5"/><path d="M282 78v48" stroke="#fff" stroke-opacity=".7" stroke-width="1.200" stroke-dasharray="2 4"/>
    <g class="plus"><circle cx="233" cy="102" r="18" fill="var(--glow)"/><path d="M233 94v16M225 102h16" stroke="var(--night)" stroke-width="2.400" stroke-linecap="round"/></g></g>`}`,
  // 아직 멀다: 두꺼운 달력 옆에서 자며 갈 곳을 꿈꾼다
  nap: o => `<g transform="translate(68 146) rotate(-5)">${kuriBody({ eyes: 'sleep' })}</g>
    <g class="dream"><circle cx="112" cy="62" r="4" fill="#fff"/><circle cx="123" cy="50" r="6.500" fill="#fff"/><path d="M146 77q-15-2-15-17 0-13 13-16 1-20 22-23 14-13 32-3 20-5 27 12 15 3 14 19-1 17-17 18-9 12-24 7-13 10-27 2-13 7-25 1z" fill="#fff"/><g>${kuriPic(o.pic, 134, 14, 104, 62, 'kuDream')}</g></g>${o.crop ? '' : kuriCal(258, 76, o.n)}`,
  // 한 달 안: 양말부터 고르다 방을 어질렀다
  sock: o => `<g transform="translate(92 148)">${kuriBody({ back: `<path d="M-42-90l-10-34q-2-8 6-10l66-16q8-2 10 6l12 46z" fill="#8f4a32"/><path d="M-36-94l-8-27q-1-5 4-6l58-14q5-1 6 4l9 36z" fill="${KC.cream}"/>`,
    extra: `<rect x="-36" y="-124" width="50" height="12" rx="6" fill="#e0b04a"/><rect x="-39" y="-113" width="60" height="12" rx="6" fill="${KC.paper}"/><path d="M-33-107h48M-33-110h48" stroke="${KC.red}" stroke-width="1.300"/><rect x="-41" y="-103" width="78" height="12" rx="6" fill="${KC.blue}"/><path d="M-37-96v17q0 4 4 4h7q4 0 4-4v-17z" fill="${KC.blue}"/><path d="M-37-81h15" stroke="#fff" stroke-opacity=".75" stroke-width="2.400"/>${kuriSock(16, -84, KC.red, .95)}`, arms: kuriArm('M42-44q12-4 14-16') })}</g>
    ${kuriSock(141, 96, '#e79bb0', 1.05, -8)}${kuriSock(150, 144, KC.gold, 1, 0)}${kuriSock(214, 143, KC.blue, 1, 6)}<g transform="translate(4 148)"><rect x="0" y="-9" width="34" height="9" rx="4.500" fill="#7fa86a"/><rect x="3" y="-17" width="28" height="9" rx="4.500" fill="${KC.cream}"/></g>
    <g transform="rotate(-3 214 60)"><rect x="180" y="22" width="62" height="72" rx="3" fill="${KC.paper}"/>${kuriPic(o.pic, 184, 26, 54, 52, 'kuCard')}<circle cx="211" cy="22" r="3.200" fill="${KC.red}"/></g>${o.crop ? '' : kuriCal(262, 76, o.n)}`,
  // 이번 주: 챙길 목록을 들고 하나씩 표시한다. 체크리스트에서 챙긴 만큼 표시가 찬다
  list: o => {
    const on = o.all ? Math.floor(4 * o.done / o.all) : 0, rows = [0, 1, 2, 3].map(i => `<rect class="box" x="164" y="${50 + i * 21}" width="12" height="12" rx="3" fill="none" stroke="${KC.navy}" stroke-width="1.600"/>${i < on ? `<path class="tick" d="M166 ${56 + i * 21}l4 4 8-10" fill="none" stroke="${KC.red}" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round"/>` : ''}`).join('');
    const thing = [`<path d="M187 52h20v13h-20z" fill="${KC.navy}"/><circle cx="197" cy="57" r="2.600" fill="none" stroke="${KC.gold}" stroke-width="1.200"/>`, `<path d="M188 71h7l3-2.500 3 2.500h7v13h-20z" fill="#6f7f8a"/><circle cx="198" cy="78" r="3.600" fill="${KC.paper}"/>`, `<path d="M187 101h20" stroke="${KC.blue}" stroke-width="3" stroke-linecap="round"/><path d="M198 95h9v5h-9z" fill="#fff" stroke="${KC.blue}" stroke-width="1"/>`, `<g transform="translate(190 124) scale(.58)"><path d="M0-22h11v13q0 3 3 4l6 2q4 1 4 5t-5 4H8q-8 0-8-8z" fill="${KC.red}"/></g>`].join('');
    return `<g transform="translate(78 148)">${kuriBody({ arms: kuriArm('M40-46q12 2 20-8'), extra: `<path d="M30-98l12-20 15 7-13 22z" fill="${KC.paper}"/><path d="M40-111l10 5M37-105l10 5" stroke="${KC.blue}" stroke-width="1.600"/>` })}</g>
    <g transform="rotate(2 186 90)"><rect x="152" y="32" width="70" height="110" rx="6" fill="#9a6a44"/><rect x="157" y="40" width="60" height="97" rx="2" fill="${KC.paper}"/><rect x="174" y="27" width="26" height="11" rx="4" fill="#6f7f8a"/>${rows}${thing}</g><path d="M130 92l16-13 5 5-15 14-8 2z" fill="${KC.gold}"/>${o.crop ? '' : kuriCal(262, 76, o.n)}`;
  },
  // 내일: 신발을 신고, 가는 곳으로 열린 문 앞에 섰다
  door: o => `<g><rect x="206" y="6" width="104" height="143" rx="3" fill="#e9d9c2"/>${kuriPic(o.pic, 213, 13, 90, 136, 'kuDoor')}<path d="M303 13v136l31 8V2z" fill="#a5643f"/><path d="M308 24l20-6v52l-20 1zM308 82l20 2v52l-20-5z" fill="#8a4f31"/><circle cx="309" cy="80" r="2.600" fill="${KC.gold}"/><path d="M213 149h90l-66 11h-96z" fill="#fff" fill-opacity=".28"/></g>
    <g class="hop" transform="translate(142 148)">${kuriBody({ eyes: 'glad', feet: '<g/>', arms: kuriArm('M42-46q13-4 14-20'), extra: `<g transform="translate(50 -84) rotate(12)"><rect width="34" height="19" rx="2.500" fill="${KC.paper}"/><path d="M25 1v17" stroke="${KC.red}" stroke-width="1.400" stroke-dasharray="2 2"/><path d="M4 7h15M4 12h10" stroke="${KC.navy}" stroke-width="1.700"/></g>${KURI_HAT}${[-33, 9].map(x => `<path d="M${x}-15h15q1 6 8 7 5 1 5 6v2h-28z" fill="${KC.red}"/><path d="M${x}-2h28v3h-28z" fill="#fff"/><path d="M${x + 8}-12l5 4M${x + 5}-9l5 4" stroke="#fff" stroke-width="1.300"/>`).join('')}` })}</g>${o.crop ? '' : kuriCal(12, 76, o.n)}`,
  // 여행 중: 그곳에 서 있다. 깃발이 며칠째인지, 점이 며칠 가운데인지
  trip: o => {
    const all = Math.max(o.n, o.days || 1), few = Math.min(all, 9), at = Math.min(few, all > 9 ? Math.ceil(o.n / all * 9) : o.n), gap = 22, x0 = 214 - (few - 1) * gap / 2;
    return `${kuriPic(o.pic, 4, 2, 332, 134, 'kuWide')}<rect x="4" y="2" width="332" height="134" rx="26" fill="none" stroke="#fff" stroke-width="3"/>
    <path d="M${x0} 152h${(few - 1) * gap}" stroke="#fff" stroke-width="1.600" stroke-dasharray="1 5" stroke-linecap="round"/>${[...Array(few)].map((_, i) => `<circle cx="${x0 + i * gap}" cy="152" r="${i + 1 === at ? 6 : 4}" fill="${i < at ? 'var(--glow)' : 'var(--night)'}" stroke="#fff" stroke-width="1.400"/>`).join('')}
    <g transform="translate(${x0 + (at - 1) * gap} 146)"><path d="M0 0v-62" stroke="#fff" stroke-width="2.600" stroke-linecap="round"/><path class="flag" d="M1-62q12-5 22 0t21 0v29q-11 5-21 0t-22 0z" fill="${KC.red}"/><text class="kuri-day" x="22" y="-38.500" font-size="24" text-anchor="middle" fill="#fff">${o.n}</text></g>
    <g class="walk" transform="translate(72 152)">${kuriBody({ eyes: 'shade', arms: kuriArm('M-42-44q-13-2-14-16'), extra: `<path d="M-30-98q30 34 60 0" fill="none" stroke="${KC.ink}" stroke-width="2"/><rect x="-13" y="-39" width="26" height="18" rx="3.500" fill="#33323c"/><rect x="-6" y="-42.500" width="11" height="5" rx="1.500" fill="#33323c"/><circle cx="0" cy="-30" r="6" fill="#8fc7d6" stroke="${KC.paper}" stroke-width="1.800"/>${KURI_HAT}` })}</g>`;
  },
  // 다녀왔다: 배를 열어 기념품을 꺼내고, 사진을 빨랫줄에 걸었다
  back: o => `<path d="${o.crop ? 'M146 14q66 18 132 9' : 'M146 14q96 26 192-4'}" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="1.300"/>${[[172, 20, -4], [232, 25, 2], [290, 20, 5]].slice(0, o.crop ? 2 : 3).map(([x, y, r], i) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect width="42" height="50" rx="2" fill="${KC.paper}"/><g>${kuriPic(o.pic, 4 - [40, 0, 24][i], 4 - [14, 0, 40][i], [90, 34, 70][i], [90, 34, 90][i], 'kuSnap')}</g><rect x="18" y="-5" width="6" height="11" rx="1.500" fill="${KC.gold}"/></g>`).join('')}
    <g transform="translate(84 148)">${kuriBody({ eyes: 'glad', back: `<path d="M-42-90l-10-34q-2-8 6-10l66-16q8-2 10 6l12 46z" fill="#8f4a32"/><path d="M-36-94l-8-27q-1-5 4-6l58-14q5-1 6 4l9 36z" fill="${KC.cream}"/>`, extra: `<path d="M-30-96l5-34h4l5 34z" fill="${KC.blue}"/><path d="M-24-140l1-8 1 8z" fill="${KC.blue}"/><path d="M-6-97l8-24 24 8-6 17z" fill="${KC.paper}"/><path d="M3-114l17 6M1-108l17 6" stroke="${KC.red}" stroke-width="1.600"/><g transform="translate(-37 -24) rotate(-12)"><circle r="8.500" cx="4" cy="4" fill="${KC.blue}"/><path d="M-1 6l5-7 5 7z" fill="#fff"/></g><g transform="translate(25 -22) rotate(9)"><rect width="17" height="12" rx="2" fill="${KC.gold}"/><path d="M3 9l4-6 3 4 2-2 2 4z" fill="#fff"/></g>`, arms: kuriArm('M42-46q14-2 16-16') })}</g>
    <g transform="translate(168 148)"><path d="M-14-3q-2-19 14-19t14 19q-14 6-28 0z" fill="#f3c9b0"/><path d="M0-21v19M-7-19l3 17M7-19l-3 17" stroke="#d99a80" stroke-width="1.300"/></g><g transform="translate(222 148)"><path d="M-11 0l5-34h12l5 34z" fill="${KC.red}"/><path d="M-9-12h18" stroke="#fff" stroke-width="3"/><path d="M-8-34h16l-8-13z" fill="${KC.navy}"/></g>${o.crop ? '' : `<g transform="translate(274 148)"><rect x="-17" y="-24" width="34" height="24" rx="3" fill="${KC.gold}"/><path d="M-17-13h34M0-24V0" stroke="${KC.red}" stroke-width="4"/><path d="M0-24q-12-11-13-2 0 4 13 2 12-11 13-2 0 4-13 2z" fill="${KC.red}"/></g>`}`,
};
const kuriZz = (x, y) => `<g class="zz" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M${x} ${y}h9l-9 10h9"/><path d="M${x + 14} ${y - 16}h7l-7 8h7"/><path d="M${x + 25} ${y - 28}h5l-5 6h5"/></g>`;
const KURI_DEFS = `<defs><linearGradient id="kuBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8a673"/><stop offset="1" stop-color="#b9603d"/></linearGradient>
  <clipPath id="kuDream"><path d="M149 73q-14-2-14-14 0-11 13-12 0-20 20-23 13-12 30-3 18-4 24 11 14 3 13 16-1 15-16 15-8 11-22 6-12 9-25 2-12 6-23 2z"/></clipPath>
  <clipPath id="kuCard"><rect x="184" y="26" width="54" height="52"/></clipPath><clipPath id="kuDoor"><rect x="213" y="13" width="90" height="136"/></clipPath>
  <clipPath id="kuWide"><rect x="4" y="2" width="332" height="134" rx="26"/></clipPath><clipPath id="kuSnap"><rect x="4" y="4" width="34" height="34"/></clipPath></defs>`;
// 창가에서는 옆에 글이 붙으므로 꾸리 쪽만 쓴다(crop): [왼쪽, 너비]. 이 칸에 다 들어가지 않는 물건은 장면에서 뺀다
const KURI_CROP = { none: [18, 172], nap: [10, 236], sock: [2, 242], list: [22, 204], door: [74, 266], trip: [2, 336], back: [28, 252] };
// o: { mood, n 남은 날/며칠째, days 여행 날 수, all/done 체크리스트, pic 가는 곳 그림, cheer }
function kuriScene(o) {
  const shelf = o.mood === 'trip' ? '' : '<path d="M0 148h340v12H0z" fill="#fff" fill-opacity=".13"/><path d="M0 148.500h340" stroke="#fff" stroke-opacity=".6"/>';
  return `<svg class="kuri-scene kuri-${o.mood}${o.cheer ? ' cheer' : ''}" viewBox="${o.crop ? `${KURI_CROP[o.mood][0]} -8 ${KURI_CROP[o.mood][1]} 170` : '0 0 340 162'}" aria-hidden="true">${KURI_DEFS}${shelf}${KURI_ART[o.mood](Object.assign({ n: 1, pic: 'sky/st/88.webp' }, o))}</svg>`;
}
// 작은 꾸리 하나(광고를 볼지 묻는 창). 화면에 장면이 또 있을 수 있어 색 이름을 따로 쓴다
const kuriMini = eyes => `<svg class="kuri-mini kuri-scene" viewBox="-52 -120 104 126" aria-hidden="true"><defs><linearGradient id="kuMini" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8a673"/><stop offset="1" stop-color="#b9603d"/></linearGradient></defs>${kuriBody({ eyes }).replace('#kuBody', '#kuMini')}</svg>`;
/* 여행 제목에서 가는 곳을 찾는다. { c: 도시 } 또는 { st: 어울리는 풍경 번호 }. 모르면 null */
function placeOf(title) {
  const s = String(title || '').toLowerCase(); let best = null, pos = 1e9;
  const look = (names, hit) => names.forEach(n => {
    const k = n.toLowerCase(); let i;
    // 로마자 이름과 한 글자 이름(빈)은 낱말로 떨어져 있을 때만 — Romeo, 빈손 같은 말에 걸리지 않게
    const edge = /^[a-z ]+$/.test(k) ? 'a-z' : /^[가-힣]$/.test(k) ? '가-힣' : '';
    if (edge) { const m = new RegExp('(^|[^' + edge + '])' + k + '([^' + edge + ']|$)').exec(s); i = m ? m.index : -1; } else i = s.indexOf(k);
    if (i >= 0 && i < pos) { pos = i; best = hit; }
  });
  CITIES.forEach(c => look(c.name, { c }));
  PLACE_PICS.forEach(([names, to]) => look(names, typeof to === 'string' ? { c: CITIES.find(c => c.id === to) } : { st: to }));
  return best;
}
// 작은 그림. 도시 48곳은 테마의 하늘로, 그 밖은 풍경으로. 모르면 ''
function placePic(title, theme = themeNow()) {
  const p = placeOf(title);
  return !p ? '' : p.c ? cityPic(p.c.id, theme) : 'sky/st/' + pad2(p.st) + '.webp';
}
