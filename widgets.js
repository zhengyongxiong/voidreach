/* VoidReach 官网 · 交互组件（与 3D 场景无关的部分） */
{
const L = window.LM, I = window.LMI, T = I.T;
const D = k => (I.lang() === 'en' && window.LM_EN && LM_EN.data && LM_EN.data[k]) || L[k];
const $ = s => document.querySelector(s);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmt = (v, d = 0) => v.toLocaleString('zh-CN', { minimumFractionDigits: d, maximumFractionDigits: d });
function rng(seed) { let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => (s = s * 16807 % 2147483647) / 2147483647; }

/* ---------- 程序化混凝土纹理（3D 场景也用它） ---------- */
function concrete(sz, o = {}) {
  const c = document.createElement('canvas'); c.width = c.height = sz;
  const g = c.getContext('2d'); const r = rng(o.seed || 11);
  g.fillStyle = o.base || '#7a7872'; g.fillRect(0, 0, sz, sz);
  const wrap = (x, y, rad, fn) => { for (const dx of [-sz, 0, sz]) for (const dy of [-sz, 0, sz]) { if (x + dx < -rad || x + dx > sz + rad || y + dy < -rad || y + dy > sz + rad) continue; fn(x + dx, y + dy); } };
  // 大中小三级色斑
  for (const [n, rmin, rmax, a] of [[26, sz * .12, sz * .3, .1], [90, sz * .03, sz * .09, .09], [400, sz * .006, sz * .02, .12]]) {
    for (let i = 0; i < n; i++) {
      const x = r() * sz, y = r() * sz, rad = rmin + r() * (rmax - rmin), lt = r() > .5;
      wrap(x, y, rad, (X, Y) => { const gr = g.createRadialGradient(X, Y, 0, X, Y, rad); const col = lt ? '255,255,250' : '20,18,15'; gr.addColorStop(0, `rgba(${col},${a * (.5 + r() * .8)})`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(X - rad, Y - rad, rad * 2, rad * 2); });
    }
  }
  // 骨料颗粒
  const ag = sz * sz / (o.fine ? 90 : 55);
  for (let i = 0; i < ag; i++) { const x = r() * sz, y = r() * sz, s = .6 + r() * (o.fine ? 1.4 : 2.6), v = 70 + r() * 120 | 0; g.fillStyle = `rgba(${v},${v - 4},${v - 9},${.25 + r() * .45})`; g.fillRect(x, y, s, s * (.6 + r() * .8)); }
  // 气孔
  for (let i = 0; i < sz * sz / 700; i++) { const x = r() * sz, y = r() * sz, s = .5 + r() * 1.8; g.fillStyle = `rgba(12,11,10,${.45 + r() * .4})`; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); }
  // 水渍
  for (let i = 0; i < (o.stain ?? 5); i++) { const x = r() * sz, y = r() * sz, rad = sz * (.08 + r() * .18); wrap(x, y, rad, (X, Y) => { const gr = g.createRadialGradient(X, Y, 0, X, Y, rad); gr.addColorStop(0, 'rgba(70,52,34,.16)'); gr.addColorStop(1, 'rgba(70,52,34,0)'); g.fillStyle = gr; g.fillRect(X - rad, Y - rad, rad * 2, rad * 2); }); }
  // 裂缝
  for (let i = 0; i < (o.cracks ?? 3); i++) {
    let x = r() * sz, y = r() * sz, a = r() * 6.28; const pts = [[x, y]];
    for (let k = 0; k < 24; k++) { a += (r() - .5) * .9; x += Math.cos(a) * sz * .025; y += Math.sin(a) * sz * .025; pts.push([x, y]); }
    g.lineCap = 'round';
    for (const [col, w, off] of [['rgba(255,255,245,.12)', 1.6, 1], ['rgba(10,9,8,.6)', 1.1, 0]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); pts.forEach(([px, py], j) => j ? g.lineTo(px + off, py + off) : g.moveTo(px + off, py + off)); g.stroke(); }
  }
  // 粉尘
  if (o.dust) { for (let i = 0; i < sz * sz / 40; i++) { g.fillStyle = `rgba(214,205,190,${r() * o.dust})`; g.fillRect(r() * sz, r() * sz, 1.4, 1.4); } }
  return c;
}
function rubble(sz, seed) {
  const c = concrete(sz, { base: '#4e4c48', seed, stain: 3, cracks: 0 }); const g = c.getContext('2d'); const r = rng(seed + 7);
  for (let i = 0; i < 70; i++) {
    const x = r() * sz, y = r() * sz, s = 6 + r() ** 2 * 26, n = 5 + (r() * 3 | 0), a0 = r() * 6;
    const pts = Array.from({ length: n }, (_, k) => { const a = a0 + k / n * 6.283, rr = s * (.6 + r() * .5); return [x + Math.cos(a) * rr, y + Math.sin(a) * rr * .8]; });
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); pts.forEach(([px, py], j) => j ? g.lineTo(px + 3, py + 4) : g.moveTo(px + 3, py + 4)); g.fill();
    const v = 95 + r() * 70 | 0; const gr = g.createLinearGradient(x - s, y - s, x + s, y + s); gr.addColorStop(0, `rgb(${v + 30},${v + 27},${v + 22})`); gr.addColorStop(1, `rgb(${v - 30},${v - 32},${v - 36})`);
    g.fillStyle = gr; g.beginPath(); pts.forEach(([px, py], j) => j ? g.lineTo(px, py) : g.moveTo(px, py)); g.closePath(); g.fill();
  }
  return c;
}
window.LMtex = { concrete, rubble, rng };

const defs = document.createElement('div');
defs.innerHTML = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<pattern id="pcL" patternUnits="userSpaceOnUse" width="220" height="220"><image href="${concrete(256, { base: '#8a8780', seed: 3, dust: .25 }).toDataURL()}" width="220" height="220"/></pattern>
<pattern id="pcD" patternUnits="userSpaceOnUse" width="260" height="260"><image href="${concrete(256, { base: '#3f3d3a', seed: 5, cracks: 4 }).toDataURL()}" width="260" height="260"/></pattern>
<pattern id="pRb" patternUnits="userSpaceOnUse" width="240" height="240"><image href="${rubble(256, 9).toDataURL()}" width="240" height="240"/></pattern>
<radialGradient id="gHeat"><stop offset="0" stop-color="#fff4c2"/><stop offset=".25" stop-color="#ff9a3c"/><stop offset=".6" stop-color="#ff6b1f" stop-opacity=".45"/><stop offset="1" stop-color="#ff6b1f" stop-opacity="0"/></radialGradient>
<linearGradient id="gOrg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff9a5c"/><stop offset=".45" stop-color="#ff6b1f"/><stop offset="1" stop-color="#b8460f"/></linearGradient>
<linearGradient id="gAl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef0f1"/><stop offset=".5" stop-color="#b9bec2"/><stop offset="1" stop-color="#6f767c"/></linearGradient>
<filter id="fSh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="2" dy="3" stdDeviation="2.5" flood-color="#000" flood-opacity=".55"/></filter>
</defs></svg>`;
document.body.appendChild(defs.firstChild);

// 胶片颗粒
{ const c = document.createElement('canvas'); c.width = c.height = 160; const g = c.getContext('2d'); const id = g.createImageData(160, 160); const r = rng(42); for (let i = 0; i < id.data.length; i += 4) { const v = r() * 255 | 0; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; } g.putImageData(id, 0, 0); $('#grain').style.backgroundImage = `url(${c.toDataURL()})`; }

/* ---------- 中心线（Catmull-Rom，与 3D 一致） ---------- */
function crSample(P, per = 24) {
  const out = [];
  for (let i = 0; i < P.length - 1; i++) {
    const p0 = P[Math.max(i - 1, 0)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(i + 2, P.length - 1)];
    for (let k = 0; k < per; k++) { const t = k / per, t2 = t * t, t3 = t2 * t; out.push([0, 1].map(j => .5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3))); }
  }
  out.push(P[P.length - 1]); return out;
}
const CL = crSample(L.path);
const cum = [0]; for (let i = 1; i < CL.length; i++) cum.push(cum[i - 1] + Math.hypot(CL[i][0] - CL[i - 1][0], CL[i][1] - CL[i - 1][1]));
L.total = cum[cum.length - 1];

/* ---------- 静态内容渲染 ---------- */
function renderStatic() {
$('#arriveL').textContent = L.total.toFixed(1) + ' m';
$('#specs').innerHTML = D('specs').map(([h, rows]) => `<section><h4>${esc(h)}</h4><dl>${rows.map(([k, v, t]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}${t ? '<sup>*</sup>' : ''}</dd></div>`).join('')}</dl></section>`).join('');
$('#sdg').innerHTML = D('sdg').map(s => `<article class="sdgc" style="--sdg:${s.c}"><div class="tile"><b>${s.g}</b><svg viewBox="0 0 120 84" aria-hidden="true" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 78H116" stroke-width="2.5"/><path d="M12 78V34h26v44"/><path d="M20 44h4M28 44h4M20 54h4M28 54h4M20 64h4M28 64h4" stroke-width="2.5"/><path d="M46 78V22l22 6v50"/><path d="M52 36l8 14-6 10 8 18" stroke-width="2.2"/><path d="M76 78V46l12-8 18 12v28"/><path d="M84 58h4M96 58h4" stroke-width="2.5"/><path d="M2 80C26 80 34 68 52 70S86 62 98 46" stroke="#1b1308" stroke-width="3.2"/><circle cx="100" cy="43" r="4.2" fill="#1b1308" stroke="none"/></svg><strong>${esc(s.n)}<small>${T('可持续发展目标 ', 'SDG ')}${s.g}</small></strong></div><div class="bd"><h4>${T('具体目标 ', 'Target ')}${esc(s.t)}</h4><p class="tg">${esc(s.d)}</p><h4>${T('我们怎么对应', 'How we map to it')}</h4><p class="us">${esc(s.w)}</p><p class="lk"><a href="https://sdgs.un.org/goals/goal${s.g}" target="_blank" rel="noopener">${T('联合国官方页面（英文）', 'UN official page (English)')}</a><a href="https://sdgs.un.org/zh/goals/goal${s.g}" target="_blank" rel="noopener">${T('联合国官方页面（中文）', 'UN official page (Chinese)')}</a></p><p class="nt">${T('图形为本站原创示意，不是联合国官方 SDG 图标。', 'The pictogram is an original illustration for this site, not the UN’s official SDG icon.')}</p></div></article>`).join('');
function stackLabels() { for (const t of document.querySelectorAll('table.stack')) { const hs = [...t.querySelectorAll('thead th')].map(th => th.textContent); for (const tr of t.querySelectorAll('tbody tr')) [...tr.children].forEach((td, i) => td.dataset.l = hs[i] || ''); } }
stackLabels();
}
renderStatic(); I.on(renderStatic);
for (const r of document.querySelectorAll('input[type=range]')) { const f = () => r.style.setProperty('--v', (r.value - r.min) / (r.max - r.min) * 100 + '%'); r.addEventListener('input', f); f(); }

/* ---------- 五种手段对比：同一处空腔的五张小图 + 对比表 ---------- */
{
  const host = $('#tcSm');
  // 卡片文字见 LM.tools / LM_EN.data.tools
  const OBN = { '断柱': 'Col.', '塌落梁': 'Beam', '塌落板块': 'Slab' }, OBS = { '断柱': '柱', '塌落梁': '梁', '塌落板块': '楼板' };
  const X0 = -1.3, X1 = 4.6, Z0 = -1.1, Z1 = 9.3;
  const ORD = ['dog', 'ear', 'pole', 'crawl', 'vine'];
  const COL = { dog: '#ff9a5c', ear: '#5ed6c8', pole: '#f5c33b', crawl: '#9fb0bb', vine: '#ff6b1f' };
  const NM = () => ({ dog: T('搜救犬', 'Search dog'), ear: T('侦听仪', 'Listening device'), pole: T('搜索摄像头', 'Search camera'), crawl: T('履带/蛇形机器人', 'Tracked/snake robot'), vine: T('VoidReach', 'VoidReach') });
  const RES = () => ({ dog: T('示警一大片', 'Flags a wide area'), ear: T('圈出大致范围', 'Narrows to a rough area'), pole: T('3.4 m 处撞上断柱', 'Hits the column at 3.4 m'), crawl: T('半路被卡住', 'Stuck halfway'), vine: T(`示意：按设计走到被困者身边（路径 ${L.total.toFixed(1)} m）`, `Illustration: reaches the person by design (path ${L.total.toFixed(1)} m)`) });
  const OUT = { dog: 'p', ear: 'p', pole: 'n', crawl: 'n', vine: 'd' };
  const OUTT = () => ({ p: ['◐', T('只知道大概位置', 'Only a rough idea where')], n: ['✕', T('没到达，看不到人', 'Cannot reach or see')], d: ['◌', T('设计目标：绕过障碍到达', 'Design goal: get past obstacles')] });
  const RATE = { dog: ['y', 'n', 'n', 'x'], ear: ['y', 'p', 'n', 'x'], pole: ['n', 'n', 'n', 'n'], crawl: ['n', 'n', 'n', 'n'], vine: ['d', 'd', 'd', 'd'] };
  function pathTo(len) { const pts = []; for (let i = 0; i < CL.length; i++) { if (cum[i] > len) { const k = (len - cum[i - 1]) / (cum[i] - cum[i - 1]); pts.push([CL[i - 1][0] + (CL[i][0] - CL[i - 1][0]) * k, CL[i - 1][1] + (CL[i][1] - CL[i - 1][1]) * k]); break; } pts.push(CL[i]); } return pts; }
  const xmark = (x, z, d = .28) => `<g class="late" transform="translate(${x} ${z})"><circle r="${d * 1.5}" fill="#1a0d0c" stroke="#d9605a" stroke-width=".05"/><path d="M${-d * .8} ${-d * .8}L${d * .8} ${d * .8}M${d * .8} ${-d * .8}L${-d * .8} ${d * .8}" stroke="#ff7b73" stroke-width=".1" stroke-linecap="round"/></g>`;
  function overlay(k) {
    const hx = L.victim.hand[0], hz = L.victim.hand[1];
    if (k === 'pole') return `<line class="ln" style="--d:1.6s" pathLength="1" x1="0" y1="-.3" x2="0" y2="3.4" stroke="#f5c33b" stroke-width=".08" stroke-linecap="round"/><circle class="late" style="--dl:1.7s" cx="0" cy="3.4" r=".1" fill="#fff"/>${xmark(.62, 3.4)}`;
    if (k === 'dog') return `<ellipse class="pop" cx="2.5" cy="6.4" rx="2.1" ry="2.7" fill="rgba(255,154,92,.14)" stroke="#ff9a5c" stroke-width=".06" stroke-dasharray=".22 .16"/><g class="late" style="--dl:1.2s"><text x="2.5" y="5.1" text-anchor="middle" class="q">?</text></g>`;
    if (k === 'ear') return [[.6, 4.6], [4.1, 4.9], [.9, 8.6], [4.2, 8.4]].map(([x, z]) => `<rect x="${x - .15}" y="${z - .15}" width=".3" height=".3" rx=".05" fill="#5ed6c8" stroke="#0b0c0d" stroke-width=".03"/>`).join('') + [0, 1, 2].map(i => `<circle class="wv" style="--w:${i * .8}s" cx="${hx}" cy="${hz}" r="1.6" fill="none" stroke="#5ed6c8" stroke-width=".05"/>`).join('') + `<circle class="pop" style="--dl:.4s" cx="2.7" cy="7.1" r="1.7" fill="rgba(94,214,200,.1)" stroke="#5ed6c8" stroke-width=".06" stroke-dasharray=".2 .16"/><g class="late" style="--dl:1.3s"><text x="3.1" y="6.2" text-anchor="middle" class="q" fill="#5ed6c8">?</text></g>`;
    if (k === 'crawl') return `<line class="ln" style="--d:1.4s" pathLength="1" x1="0" y1="-.5" x2="0" y2="1.7" stroke="rgba(159,176,187,.5)" stroke-width=".05" stroke-dasharray=".1 .1"/><rect class="slide" x="-.19" y="1.45" width=".38" height=".72" rx=".07" fill="#3d4a52" stroke="#aebdc7" stroke-width=".05"/>${xmark(.7, 2.0)}`;
    const d = 'M' + pathTo(L.total).map(p => p[0].toFixed(2) + ' ' + p[1].toFixed(2)).join('L'), tp = CL[CL.length - 1];
    return `<path class="ln" style="--d:3.4s" pathLength="1" d="${d}" fill="none" stroke="#6a2506" stroke-width=".2" stroke-linecap="round" stroke-linejoin="round" opacity=".7"/><path class="ln" style="--d:3.4s" pathLength="1" d="${d}" fill="none" stroke="#ff6b1f" stroke-width=".14" stroke-linecap="round" stroke-linejoin="round"/><g class="late" style="--dl:3.4s"><circle cx="${tp[0]}" cy="${tp[1]}" r=".15" fill="#e8ecee" stroke="#fff" stroke-width=".03"/><circle cx="${hx + .95}" cy="${hz - .85}" r=".3" fill="none" stroke="#ff9a5c" stroke-width=".05" stroke-dasharray=".12 .09"/></g>`;
  }
  function scene(k) {
    const W = X1 - X0, H = Z1 - Z0, r = rng(9), [hx, hz] = L.victim.hand;
    let s = `<svg viewBox="${X0} ${Z0} ${W} ${H}" role="img" aria-label="${esc(NM()[k] + ' · ' + RES()[k])}"><defs><radialGradient id="tv-${k}"><stop offset="0" stop-color="#fff4c2"/><stop offset=".25" stop-color="#ff9a3c"/><stop offset=".6" stop-color="#ff6b1f" stop-opacity=".45"/><stop offset="1" stop-color="#ff6b1f" stop-opacity="0"/></radialGradient></defs>`;
    s += `<rect x="${X0}" y="${Z0}" width="${W}" height="${-Z0}" fill="#2a2d31"/><rect x="${X0}" y="0" width="${W}" height="${Z1}" fill="#17191c"/>`;
    for (let i = 0; i < 70; i++) { const x = X0 + r() * W, z = r() * Z1, q = .03 + r() * .05; s += `<rect x="${x.toFixed(2)}" y="${z.toFixed(2)}" width="${q.toFixed(2)}" height="${(q * .8).toFixed(2)}" fill="#33363a" transform="rotate(${(r() * 90) | 0} ${x.toFixed(2)} ${z.toFixed(2)})"/>`; }
    s += `<line x1="${X0}" y1="0" x2="${X1}" y2="0" stroke="#ece8e1" stroke-width=".04" stroke-dasharray=".2 .15" opacity=".6"/><rect x="-.22" y="-.07" width=".44" height=".14" fill="#ff6b1f"/>`;
    for (const o of L.obstacles) {
      if (o.n === '碎块堆') { for (let i = 0; i < 9; i++) s += `<rect x="${(o.x + (r() - .5) * o.w - .06).toFixed(2)}" y="${(o.z + (r() - .5) * o.d - .05).toFixed(2)}" width="${(.09 + r() * .1).toFixed(2)}" height="${(.07 + r() * .08).toFixed(2)}" fill="#5d5a55" transform="rotate(${(r() * 90) | 0} ${o.x} ${o.z})"/>`; continue; }
      s += `<rect x="${o.x - o.w / 2}" y="${o.z - o.d / 2}" width="${o.w}" height="${o.d}" rx=".05" fill="#8a8780" stroke="#d6d1c6" stroke-width=".04"/><text x="${o.n === '塌落梁' ? o.x + .3 : o.n === '断柱' ? o.x - .42 : o.x}" y="${o.n === '塌落梁' ? o.z : o.n === '断柱' ? o.z + .12 : o.z + .13}" text-anchor="${o.n === '塌落梁' ? 'start' : o.n === '断柱' ? 'end' : 'middle'}" class="ol">${T(OBS[o.n], OBN[o.n])}</text>`;
    }
    s += `<circle cx="${hx}" cy="${hz}" r=".95" fill="url(#tv-${k})" class="gl"/><circle cx="${hx}" cy="${hz}" r=".08" fill="#fff"/><text x="${hx}" y="9.12" text-anchor="middle" class="ol b">${T('被困者', 'Survivor')}</text>`;
    s += `<text x="${X0 + .12}" y="${Z0 + .52}" class="ol" opacity=".8">${T('安全区', 'Safe zone')}</text><text x=".38" y="-.2" class="ol b">${T('入口', 'Entry')}</text>`;
    return s + overlay(k) + '</svg>';
  }
  function render() {
    const nm = NM(), rs = RES(), ot = OUTT(), tl = D('tools');
    host.innerHTML = ORD.map(k => { const C = tl[k], o = OUT[k]; return `<article class="tcc${k === 'vine' ? ' v' : ''}"><h4><i style="background:${COL[k]}"></i>${esc(nm[k])}</h4><div class="fg">${scene(k)}</div><div class="out o${o}"><b>${ot[o][0]} ${ot[o][1]}</b><span>${esc(rs[k])}</span></div><details><summary>${T('为什么', 'Why')}</summary><p><em>${T('能做', 'Can')}</em>${esc(C.can)}</p><p><em>${k === 'vine' ? T('边界', 'Limits') : T('做不到', 'Cannot')}</em>${esc(C.cannot)}</p></details></article>`; }).join('');
    mat();
  }
  // 对比表（依据本场景示意和各手段“能做/做不到”的说明，非实测；VoidReach 为设计目标）
  function mat() {
    const nm = NM(), rs = RES();
    const qs = [T('知道大概哪一片有人', 'Knows roughly where someone is'), T('找到确切位置', 'Finds the exact spot'), T('看见人、判断状态', 'Sees the person and their state'), T('能过拐角和障碍', 'Gets past bends and obstacles')];
    const qs2 = [T('大致区域', 'Area'), T('确切位置', 'Exact spot'), T('看见人', 'Sees person'), T('过障碍', 'Past obstacles')];
    const sym = { y: ['●', T('能', 'Yes')], p: ['◐', T('部分', 'Partly')], n: ['○', T('不能', 'No')], x: ['—', T('不进入空腔', 'Stays outside')], d: ['◌', T('设计目标', 'Design goal')] };
    const head = `<div class="r h"><span></span><span>${T('这个场景里的结果', 'Result in this scene')}</span>${qs.map(q => `<span>${q}</span>`).join('')}</div>`;
    const rows = ORD.map(k => `<div class="r${k === 'vine' ? ' v' : ''}"><span class="nm"><i style="background:${COL[k]}"></i>${nm[k]}</span><span class="rs">${rs[k]}</span>${RATE[k].map((c, i) => `<span class="c r${c}" title="${sym[c][1]}"><em class="q">${qs2[i]}</em><b aria-hidden="true">${sym[c][0]}</b><small>${sym[c][1]}</small></span>`).join('')}</div>`).join('');
    $('#tcMat').innerHTML = `<div class="grid" role="group" aria-label="${T('五种手段对比表', 'Comparison table of the five methods')}">${head}${rows}</div><p class="note">${T('● 能　◐ 部分　○ 不能　◌ 设计目标　— 不进入空腔。依据上面五张图和各卡片“为什么”里的说明整理，不是实测对比；VoidReach 一栏是设计目标，有待盲测验证。搜救犬和侦听仪擅长第一步（大范围预警），摄像头和机器人擅长近处查看；VoidReach 要补的是中间那一段：拐过弯、绕过障碍，走到人身边。', '● Yes  ◐ Partly  ○ No  ◌ Design goal  — Stays outside the void. Compiled from the five maps above and the “Why” notes on each card, not a measured comparison; the VoidReach row is a design target still to be validated by blind trials. Dogs and listening devices are good at step one (wide-area alert), cameras and robots at close-up viewing; VoidReach aims at the part in between: getting past bends and obstacles to the person.')}</p>`;
    $('#tcLeg').innerHTML = `<b>${T('怎么看这五张图', 'How to read the five maps')}</b><span>${T('每张都是同一处楼板空腔的俯视示意（想象把上面的楼板揭开往下看）', 'Each is a top-down sketch of the same void between slabs (imagine lifting off the slab above)')}</span><span><i class="lg en"></i>${T('入口在上方', 'Entry at the top')}</span><span><i class="lg ob"></i>${T('灰块：挡路的柱、梁、楼板', 'Grey blocks: column, beam, slab in the way')}</span><span><i class="lg sv"></i>${T('橙色光点：被困者', 'Orange glow: the trapped person')}</span>`;
  }
  const par = host.closest('.tc'), replay = () => { host.classList.remove('go'); void host.offsetWidth; host.classList.add('go'); };
  $('#tcReplay').addEventListener('click', replay);
  let seen = false; const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => { if (es[0].isIntersecting && !seen) { seen = true; replay(); } }, { threshold: .3 }) : null;
  render(); if (io) io.observe(host); else host.classList.add('go'); void par;
  I.on(render);
}

/* ---------- 尖端外帽爆炸图 ---------- */
{
  const svg = $('#xtSvg'), list = $('#xtList'), sl = $('#xs');
  // 每个零件：装配位置 a、拆开位置 b（mm，沿轴），半径 r，厚度 th
  const P = [
    { a: 0, b: 0, r: 46, th: 11, k: 'ring', c: '#ff8a4c' },
    { a: 10, b: 62, r: 44, th: 4, k: 'win' },
    { a: 14, b: 120, r: 44, th: 9, k: 'led' },
    { a: 24, b: 178, r: 40, th: 3, k: 'pcb' },
    { a: 30, b: 228, r: 9, th: 9, k: 'spk' },
    { a: 36, b: 262, r: 0, th: 51, k: 'board' },
    { a: 8, b: 352, r: 46, th: 62, k: 'shell' },
    { a: 62, b: 438, r: 7, th: 12, k: 'mount' },
    { a: 70, b: 470, r: 0, th: 0, k: 'cable' },
    { a: 70, b: 470, r: 40, th: 150, k: 'body' },
    { a: 90, b: 492, r: 40, th: 110, k: 'bag' }
  ];
  let on = -1, e = sl.value / 100;
  const renderList = () => { list.innerHTML = D('parts').map((p, i) => `<li data-i="${i}" tabindex="0" class="${on === i ? 'on' : ''}"><div><b>${esc(p.n)}</b><span>${esc(p.d)}</span></div></li>`).join(''); };
  renderList(); I.on(renderList);
  function draw() {
    const W = svg.clientWidth, H = svg.clientHeight; if (!W) return;
    const span = 640, sc = Math.min(W / (span + 60), H / 190), ox = (W - span * sc) / 2 + 10 * sc, cy = H / 2 + 8 * sc;
    const X = i => ox + (P[i].a + (P[i].b - P[i].a) * e) * sc;
    const ell = (x, r, rx, fill, st = '#1a1b1c', extra = '') => `<ellipse cx="${x}" cy="${cy}" rx="${rx}" ry="${r * sc}" fill="${fill}" stroke="${st}" stroke-width="1" ${extra}/>`;
    const cyl = (x, r, len, fill, endFill) => { const rx = Math.max(3, r * sc * .26), y0 = cy - r * sc, h = 2 * r * sc; return `<path d="M${x} ${y0}h${len * sc}a${rx} ${r * sc} 0 0 1 0 ${h}h${-len * sc}z" fill="${fill}" stroke="#1a1b1c" stroke-width="1"/>${ell(x, r, rx, endFill)}`; };
    const parts = [];
    // 绘制顺序：从后往前（右侧先画）
    const order = [9, 10, 8, 7, 6, 5, 4, 3, 2, 1, 0];
    for (const i of order) {
      const p = P[i], x = X(i), rx = Math.max(3, p.r * sc * .26); let g = '';
      if (p.k === 'body') { const len = p.th * sc; g = `<path d="M${x} ${cy - p.r * sc}h${len}l12 ${p.r * sc}l-12 ${p.r * sc}h${-len}z" fill="url(#gOrg)" stroke="#5a2207"/>` + ell(x, p.r, rx, '#e2601c') + ell(x, p.r * .4, rx * .4, '#b8460f') + `<rect x="${x + 6 * sc}" y="${cy - p.r * sc - 6 * sc}" width="${len - 4 * sc}" height="${6 * sc}" rx="${3 * sc}" fill="#c8530f" stroke="#5a2207"/>`; }
      else if (p.k === 'bag') { for (let j = 0; j < 6; j++) g += `<rect x="${x + j * 18 * sc}" y="${cy + p.r * sc * .55}" width="${14 * sc}" height="${7 * sc}" rx="${3.5 * sc}" fill="#ffa066" stroke="#7a2e08"/>`; }
      else if (p.k === 'cable') { const sx = X(7) + 6 * sc, sy = cy - 50 * sc, tx = X(9) + 40 * sc, ty = cy - 43 * sc; g = `<path d="M${sx} ${sy}C${sx + 30 * sc} ${sy - 4 * sc},${tx - 40 * sc} ${ty},${tx} ${ty}" fill="none" stroke="#202224" stroke-width="${3.2 * sc}" stroke-linecap="round"/>`; }
      else if (p.k === 'mount') { g = `<rect x="${x}" y="${cy - 56 * sc}" width="${p.th * sc}" height="${11 * sc}" rx="${2 * sc}" fill="#3a3d40" stroke="#111"/>`; }
      else if (p.k === 'shell') { g = cyl(x, p.r, p.th, 'url(#gAl)', '#d7dbde') + ell(x, p.r * .78, rx * .78, '#2b2e31'); }
      else if (p.k === 'board') { g = `<rect x="${x}" y="${cy - 3 * sc}" width="${p.th * sc}" height="${5 * sc}" fill="#1f7a4d" stroke="#0d3b24"/><rect x="${x + 8 * sc}" y="${cy - 9 * sc}" width="${12 * sc}" height="${6 * sc}" fill="#151617"/><rect x="${x + 30 * sc}" y="${cy - 7 * sc}" width="${8 * sc}" height="${4 * sc}" fill="#9aa0a5"/>`; }
      else if (p.k === 'spk') { g = cyl(x, p.r, p.th, '#2b2d30', '#45484c') + ell(x, p.r * .55, rx * .5, '#111'); }
      else if (p.k === 'pcb') { g = cyl(x, p.r, p.th, '#1f7a4d', '#2a9a62') + `<rect x="${x - 3 * sc}" y="${cy - 8 * sc}" width="${8 * sc}" height="${11 * sc}" fill="#151617"/><rect x="${x - 2 * sc}" y="${cy - 30 * sc}" width="${4 * sc}" height="${8 * sc}" fill="#c9a227"/>`; }
      else if (p.k === 'led') { g = cyl(x, p.r, p.th, 'url(#gAl)', '#c9ced2') + ell(x, p.r * .62, rx * .62, '#16181a'); for (const a of [-.75, -.3, .3, .75]) g += `<circle cx="${x}" cy="${cy + a * p.r * sc * .82 * (a < 0 ? 1 : 1)}" r="${3 * sc}" fill="#fff3c4" stroke="#b99a2b"/>`; }
      else if (p.k === 'win') { g = cyl(x, p.r, p.th, '#9fb7c4', '#dbe7ee') + `<ellipse cx="${x}" cy="${cy - 10 * sc}" rx="${2.4 * sc}" ry="${6 * sc}" fill="#2b2f33"/><ellipse cx="${x}" cy="${cy + 6 * sc}" rx="${3 * sc}" ry="${7 * sc}" fill="#7fc1e6"/>`; }
      else if (p.k === 'ring') { g = cyl(x, p.r, p.th, 'url(#gOrg)', '#ffa36b') + ell(x, p.r * .72, rx * .72, '#16181a'); }
      parts[i] = `<g class="xp${on === i ? ' on' : ''}" data-i="${i}" style="cursor:pointer" ${on === i ? 'filter="url(#xGlow)"' : ''}>${g}</g>`;
    }
    let labels = '';
    if (e > .35) for (let i = 0; i < P.length; i++) {
      const p = P[i];
      const x = (i === 8 ? X(7) + 46 * sc : i === 9 ? X(i) + 70 * sc : i === 10 ? X(i) + 40 * sc : i === 5 ? X(i) + 25 * sc : i === 7 ? X(i) + 6 * sc : X(i) + (p.k === 'shell' ? 30 * sc : 0));
      const top = i === 10;
      const y1 = top ? cy + 70 * sc : cy - 70 * sc, y0 = top ? cy + 52 * sc : cy - (i === 7 ? 58 : i === 8 ? 54 : Math.max(p.r, 10) + 4) * sc;
      labels += `<g opacity="${clamp((e - .35) / .3, 0, 1)}"><line x1="${x}" y1="${y0}" x2="${x}" y2="${y1 + (top ? -10 : 10)}" stroke="#a7a39c" stroke-width="1"/><circle cx="${x}" cy="${y1}" r="11" fill="${on === i ? '#ff6b1f' : '#0e0f10'}" stroke="${on === i ? '#ff6b1f' : '#a7a39c'}"/><text x="${x}" y="${y1 + 4.5}" text-anchor="middle" font-size="12.5" font-weight="700" fill="${on === i ? '#140800' : '#ece8e1'}" font-family="Barlow Condensed,sans-serif">${i + 1}</text></g>`;
    }
    const dimY = cy + 64 * sc;
    const dim = e < .2 ? `<g font-size="12" fill="#a7a39c" font-family="Noto Sans SC,sans-serif"><line x1="${X(0)}" y1="${dimY}" x2="${X(6) + 62 * sc}" y2="${dimY}" stroke="#a7a39c"/><text x="${(X(0) + X(6) + 62 * sc) / 2}" y="${dimY + 16}" text-anchor="middle">≤70 mm</text></g>` : '';
    svg.innerHTML = `<defs><filter id="xGlow" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="0" stdDeviation="4" flood-color="#ff6b1f" flood-opacity=".9"/></filter></defs><line x1="0" y1="${cy}" x2="${W}" y2="${cy}" stroke="#555" stroke-dasharray="10 4 2 4"/>${order.map(i => parts[i]).join('')}${labels}${dim}`;
  }
  function pick(i) { on = i; for (const li of list.children) li.classList.toggle('on', +li.dataset.i === i); draw(); }
  svg.addEventListener('click', ev => { const g = ev.target.closest('.xp'); if (g) pick(+g.dataset.i); });
  list.addEventListener('click', ev => { const li = ev.target.closest('li'); if (li) { pick(+li.dataset.i); if (e < .5) { e = .8; sl.value = 80; sl.dispatchEvent(new Event('input')); } } });
  list.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { const li = ev.target.closest('li'); if (li) { ev.preventDefault(); pick(+li.dataset.i); } } });
  sl.addEventListener('input', () => { e = sl.value / 100; draw(); });
  const ro = new ResizeObserver(draw); ro.observe(svg);
}

/* ---------- 侧推力计算器 ---------- */
{
  const H = $('#lfH'), Pp = $('#lfP'), svg = $('#lfSvg'), D = 8;
  function upd() {
    const h = +H.value, p = +Pp.value, w = Math.PI * (D - h) / 2, F = p * 1000 * w / 100, kg = F / 9.81;
    $('#lfHo').textContent = h.toFixed(1) + ' cm'; $('#lfPo').textContent = p + ' kPa';
    $('#lfW').textContent = w.toFixed(1); $('#lfF').textContent = fmt(Math.round(F)); $('#lfK').textContent = fmt(Math.round(kg));
    const z = $('#lfZone'); z.className = 'zone' + (p > 15 ? ' x' : p >= 10 ? ' w' : '');
    z.textContent = p > 15 ? T('超过 15 kPa：须搜索组长确认并留记录，安全官可叫停', 'Above 15 kPa: search team leader must confirm (logged); safety officer can stop it') : p >= 10 ? T('10–15 kPa：界面黄色警示', '10–15 kPa: yellow warning on screen') : T('常规区间：不超过屈服压力 +1 kPa', 'Normal: no more than yield pressure + 1 kPa');
    const Wp = svg.clientWidth, Hp = svg.clientHeight; if (!Wp) return;
    const s = Math.min((Wp - 40) / 14, (Hp - 70) / 9), cx = Wp / 2, cy = Hp / 2 + 6, tw = (w + h) * s, th = h * s;
    let arrows = ''; const n = Math.max(2, Math.round(F / 160));
    for (let i = 0; i < n; i++) { const x = cx - w * s / 2 + (i + .5) * w * s / n, L2 = 8 + p * .9; arrows += `<path d="M${x} ${cy - th / 2 - 4}v${-L2}m-4 4l4 -4l4 4M${x} ${cy + th / 2 + 4}v${L2}m-4 -4l4 4l4 -4" stroke="#ff9a5c" stroke-width="1.6" fill="none"/>`; }
    svg.innerHTML = `<rect x="0" y="0" width="${Wp}" height="${cy - th / 2}" fill="url(#pcL)"/><rect x="0" y="${cy + th / 2}" width="${Wp}" height="${Hp}" fill="url(#pcL)"/>
<rect x="0" y="${cy - th / 2 - 3}" width="${Wp}" height="3" fill="rgba(0,0,0,.45)"/>

<rect x="${cx - tw / 2}" y="${cy - th / 2}" width="${tw}" height="${th}" rx="${th / 2}" fill="url(#gOrg)" stroke="#5a2207"/>
<line x1="${cx - w * s / 2}" y1="${cy - th / 2}" x2="${cx + w * s / 2}" y2="${cy - th / 2}" stroke="#fff4c2" stroke-width="3"/><line x1="${cx - w * s / 2}" y1="${cy + th / 2}" x2="${cx + w * s / 2}" y2="${cy + th / 2}" stroke="#fff4c2" stroke-width="3"/>
<circle cx="${cx}" cy="${cy}" r="${D / 2 * s}" fill="none" stroke="#fff" stroke-width="1.5" stroke-dasharray="5 4" opacity=".85"/>
${arrows}
<g font-size="12.5" font-family="Noto Sans SC,sans-serif" fill="#fff" style="paint-order:stroke;stroke:#111;stroke-width:3px"><text x="12" y="20">${T('原始直径 Ø8 cm（虚线）', 'Original Ø8 cm (dashed)')}</text><text x="${cx + tw / 2 + 8}" y="${cy + 4}">h = ${h.toFixed(1)} cm</text><text x="${cx}" y="${Hp - 10}" text-anchor="middle">${T('贴合宽度', 'Contact width')} ${w.toFixed(1)} cm</text></g>`;
  }
  H.addEventListener('input', upd); Pp.addEventListener('input', upd); const ro = new ResizeObserver(upd); ro.observe(svg); I.on(upd);
}

/* ---------- 按住生长 ---------- */
{
  const svg = $('#pgSvg'), hold = $('#pgHold'), alertBox = $('#pgAlert'), msg = $('#pgMsg');
  const K = 4, PY = 5, PSET = 6, END = 135, ROCK = { x0: 84, x1: 100, top: 0.5 };
  let S, raf = 0, last = 0, geo = null;
  function reset() { S = { mode: S ? S.mode : 'vine', pts: [[0, 0]], head: 0, P: 0, holding: false, blocked: false, paused: false, bt: 0, push: 0, conf: false, steer: null, retract: 0, done: false, note: '' }; alertBox.hidden = true; msg.innerHTML = I.html(msg); }
  reset();
  const len = () => { let l = 0; for (let i = 1; i < S.pts.length; i++) l += Math.hypot(S.pts[i][0] - S.pts[i - 1][0], S.pts[i][1] - S.pts[i - 1][1]); return l; };
  function hitRock(x, y) { return x + 4 > ROCK.x0 && x - 1 < ROCK.x1 && y + 4 > ROCK.top; }
  function setup() {
    const W = svg.clientWidth, H = svg.clientHeight; if (!W) return;
    const s = Math.min(W / 150, H / 30), ox = (W - 145 * s) / 2 + 4 * s, oy = H / 2;
    geo = { W, H, s, ox, oy };
    const r = rng(19); const top = [], bot = [];
    for (let x = -10; x <= 160; x += 4) { top.push([x, -11 - r() * 3]); bot.push([x, 11 + r() * 3]); }
    const P2 = p => `${ox + p[0] * s} ${oy + p[1] * s}`;
    const topPoly = `M${ox - 10 * s} 0L${top.map(P2).join('L')}L${ox + 160 * s} 0Z`;
    const botPoly = `M${ox - 10 * s} ${H}L${bot.map(P2).join('L')}L${ox + 160 * s} ${H}Z`;
    const rock = `M${P2([ROCK.x0 - 4, 12])}L${P2([ROCK.x0, 4])}L${P2([ROCK.x0 + 5, ROCK.top])}L${P2([ROCK.x1 - 3, ROCK.top + .6])}L${P2([ROCK.x1 + 3, 6])}L${P2([ROCK.x1 + 6, 12])}Z`;
    svg.innerHTML = `<path d="${topPoly}" fill="url(#pcL)" stroke="#111"/><path d="${botPoly}" fill="url(#pcL)" stroke="#111"/><path d="${rock}" fill="url(#pcL)" stroke="#111" filter="url(#fSh)"/>
<rect x="0" y="${oy - 4.5 * s}" width="${ox - 2}" height="${9 * s}" fill="#2a2c2e"/><text x="${Math.max(6, ox - 6)}" y="${oy + 9 * s + 16}" text-anchor="end" font-size="12" fill="#a7a39c" font-family="Noto Sans SC,sans-serif">${T('基站', 'Base')}</text>
<text x="${ox + (ROCK.x0 + ROCK.x1) / 2 * s}" y="${oy + ROCK.top * s - 10}" text-anchor="middle" font-size="12.5" fill="#ece8e1" font-family="Noto Sans SC,sans-serif">${T('凸起碎石', 'Protruding rubble')}</text>
<g id="pgDyn"></g><text id="pgTag" x="${W - 12}" y="22" text-anchor="end" font-size="13" fill="#ece8e1" font-family="Noto Sans SC,sans-serif" style="paint-order:stroke;stroke:#111;stroke-width:3px"></text>`;
  }
  function draw(t) {
    if (!geo) return; const { s, ox, oy } = geo; const P2 = p => (ox + p[0] * s).toFixed(1) + ' ' + (oy + p[1] * s).toFixed(1);
    const sh = S.mode === 'push' ? S.push : 0;
    const pts = S.pts.map(p => [p[0] + sh, p[1]]);
    const d = 'M' + P2([sh - 20, 0]) + 'L' + pts.map(P2).join('L');
    const l = len();
    let h = `<path d="${d}" fill="none" stroke="#ff6b1f" stroke-width="${8 * s}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#2a1f19" stroke-width="${6.4 * s}" stroke-linecap="round" stroke-linejoin="round"/>`;
    if (S.mode === 'vine') h += `<path d="${d}" fill="none" stroke="#ffb27f" stroke-width="${1.6 * s}" stroke-dasharray="${3 * s} ${2.4 * s}" stroke-dashoffset="${(-2 * l * s).toFixed(1)}" opacity=".9"/>`;
    // 外壁标记点：每 10 cm 一对
    const mk = []; let acc = 0, nx = 10;
    for (let i = 1; i < S.pts.length; i++) { const a = S.pts[i - 1], b = S.pts[i], seg = Math.hypot(b[0] - a[0], b[1] - a[1]); while (acc + seg >= nx && nx < l - 4) { const k = (nx - acc) / seg, x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k, nxv = -(b[1] - a[1]) / seg, nyv = (b[0] - a[0]) / seg; mk.push([x + nxv * 4 + sh, y + nyv * 4], [x - nxv * 4 + sh, y - nyv * 4]); nx += 10; } acc += seg; }
    for (const m of mk) h += `<circle cx="${(ox + m[0] * s).toFixed(1)}" cy="${(oy + m[1] * s).toFixed(1)}" r="${Math.max(2, .9 * s)}" fill="#fff"/>`;
    if (S.mode === 'push' && S.holding && !S.blocked) for (let i = 0; i < mk.length; i += 3) { const m = mk[i]; h += `<path d="M${ox + m[0] * s} ${oy + (m[1] > 0 ? 4.6 : -4.6) * s}l${-6} ${m[1] > 0 ? 4 : -4}" stroke="#f5c33b" stroke-width="2" opacity="${.5 + .5 * Math.sin(t / 60 + i)}"/>`; }
    if (S.mode === 'vine' && S.holding && !S.blocked && !S.paused && S.P >= PY) { const tp = pts[pts.length - 1]; h += `<circle cx="${ox + tp[0] * s}" cy="${oy + tp[1] * s}" r="${(5 + (t / 90 % 1) * 4) * s}" fill="none" stroke="#fff4c2" opacity="${1 - t / 90 % 1}"/>`; }
    const dyn = $('#pgDyn'); if (dyn) dyn.innerHTML = h;
    const tag = $('#pgTag'); if (tag) tag.textContent = S.note;
    $('#pgP').textContent = S.mode === 'push' ? '—' : S.P.toFixed(1);
    $('#pgL').textContent = Math.round(S.mode === 'push' ? S.push + 0 : l);
    $('#pgF').textContent = S.mode === 'push' ? '—' : Math.round(S.P * 5.03);
    $('#pgD').textContent = Math.round(S.mode === 'push' ? S.push : 0);
    $('#pgNeedle').style.left = clamp(S.P / 30 * 100, 0, 100) + '%';
  }
  function step(now) {
    raf = 0; const dt = Math.min(.05, (now - (last || now)) / 1000); last = now; const sim = dt * K;
    if (S.mode === 'vine') {
      if (S.retract > 0) { const r = Math.min(S.retract, 3 * sim * 2); S.retract -= r; let rem = r; while (rem > 0 && S.pts.length > 1) { const a = S.pts[S.pts.length - 2], b = S.pts[S.pts.length - 1], seg = Math.hypot(b[0] - a[0], b[1] - a[1]); if (seg <= rem) { S.pts.pop(); rem -= seg; } else { const k = (seg - rem) / seg; S.pts[S.pts.length - 1] = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; rem = 0; } } if (S.retract <= 0) { S.steer = -5; S.note = T('转向气囊充气：先转向，再生长', 'Steering pouch inflates: steer first, then grow'); } }
      else if (S.holding && !S.paused && !S.done) {
        const tgt = S.blocked ? Math.min(S.conf ? 18 : 15, S.P + sim) : PSET;
        S.P += clamp(tgt - S.P, -8 * dt, S.blocked ? sim : 8 * dt);
        if (S.blocked) { S.bt += sim; if (!S.conf && S.P >= 15 - 1e-6) { S.paused = true; alertBox.hidden = false; S.note = T('15 kPa 确认线', '15 kPa confirmation line'); } if (S.bt >= 10) { S.blocked = false; S.bt = 0; S.conf = false; S.retract = 5; S.P = PSET; S.note = T('10 s 无进展：尝试回收 5 cm', 'No progress in 10 s: try retracting 5 cm'); } }
        else if (S.P >= PY) {
          const tp = S.pts[S.pts.length - 1]; let hd = S.head;
          if (S.steer !== null) { const want = Math.atan2(S.steer - tp[1], 14); hd += clamp(want - hd, -.08, .08); if (Math.abs(tp[1] - S.steer) < .3 && tp[0] > ROCK.x1 + 6) { S.steer = 0.0001; } if (S.steer === 0.0001 && Math.abs(tp[1]) < .3) { S.steer = null; hd = 0; } }
          const v = 3 * sim, nx = tp[0] + Math.cos(hd) * v, ny = tp[1] + Math.sin(hd) * v;
          if (hitRock(nx, ny)) { S.blocked = true; S.bt = 0; S.note = T('遇阻：张力归零，停卷；每秒升压 1 kPa 试探', 'Blocked: tension drops to zero, reel stops; probing at +1 kPa/s'); }
          else { S.head = hd; S.pts.push([nx, ny]); if (S.steer === null && S.note && !S.blocked && tp[0] > ROCK.x1) S.note = ''; if (nx >= END) { S.done = true; S.note = T('到达本段末端：外壁标记没有随生长移动', 'End of segment: wall markers did not move with growth'); } }
        }
      } else if (!S.holding && S.P > 0 && S.P < PY && !S.done) { S.P = Math.max(0, S.P - dt * 2); }
    } else {
      if (S.holding && !S.blocked) { S.P = PSET; S.push += 3 * sim * Math.max(.25, 1 - S.push / 160); const tip = (S.pts[S.pts.length - 1][0]) + S.push; if (tip + 4 >= ROCK.x0) { S.blocked = true; S.note = T('卡住：推得越用力，压得越紧', 'Stuck: the harder you push, the tighter it jams'); } else S.note = T('整根本体在碎石上滑动，摩擦随长度累加', 'The whole body slides on rubble; friction adds up with length'); }
    }
    draw(now);
    if (S.holding || S.retract > 0 || (S.mode === 'vine' && S.P > 0 && S.P < PY)) raf = requestAnimationFrame(step);
  }
  const kick = () => { if (!raf) { last = 0; raf = requestAnimationFrame(step); } };
  const down = e => { if (e.button !== undefined && e.button !== 0) return; S.holding = true; hold.classList.add('on'); kick(); };
  const up = () => { if (!S.holding) return; S.holding = false; hold.classList.remove('on'); if (S.mode === 'vine' && !S.blocked && !S.done && len() > 0) S.note = T('松开：卷盘抱闸，保压，停止生长', 'Released: reel brakes, pressure held, growth stops'); kick(); draw(performance.now()); };
  hold.addEventListener('pointerdown', e => { hold.setPointerCapture?.(e.pointerId); down(e); });
  hold.addEventListener('pointerup', up); hold.addEventListener('pointercancel', up); hold.addEventListener('lostpointercapture', up);
  hold.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); down({}); } });
  hold.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); up(); } });
  hold.addEventListener('contextmenu', e => e.preventDefault());
  $('#pgRetry').addEventListener('click', () => { alertBox.hidden = true; S.paused = false; S.blocked = false; S.bt = 0; S.retract = 5; S.P = PSET; S.note = T('回收 5 cm', 'Retracting 5 cm'); kick(); });
  $('#pgOk').addEventListener('click', () => { alertBox.hidden = true; S.paused = false; S.conf = true; S.note = T('已记录：搜索组长确认加压。碎石是实心的，加压也过不去', 'Logged: search team leader approved. The rubble is solid; more pressure won\'t get through'); kick(); });
  $('#pgReset').addEventListener('click', () => { reset(); draw(performance.now()); });
  $('#pgMode').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; for (const x of document.querySelectorAll('#pgMode button')) x.setAttribute('aria-pressed', x === b); S = null; reset(); S.mode = b.dataset.m; if (S.mode === 'push') { S.pts = [[0, 0], [30, 0]]; S.note = T('对照：把同一根管子从后面往里推', 'Control: push the same tube in from behind'); } draw(performance.now()); });
  const ro = new ResizeObserver(() => { setup(); draw(performance.now()); }); ro.observe(svg);
  I.on(() => { S.note = ''; if (!S.paused) msg.innerHTML = I.html(msg); setup(); draw(performance.now()); });
}

/* ---------- 六步滚动 ---------- */
{
  const st = $('#steps'); const by = d => { const c = st.querySelector('article'); st.scrollBy({ left: d * (c.offsetWidth + 16), behavior: RM ? 'auto' : 'smooth' }); };
  $('#stPrev').addEventListener('click', () => by(-1)); $('#stNext').addEventListener('click', () => by(1));
  st.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { e.preventDefault(); by(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); by(-1); } });
  const say = () => $('#sayBtn');
  document.addEventListener('click', ev => {
    if (!ev.target.closest('#sayBtn')) return; const btn = say();
    const line = T('能听到我说话吗？救援队就在外面。请敲三下回应。', 'Can you hear me? The rescue team is right outside. Knock three times to answer.');
    let ok = false; try { if ('speechSynthesis' in window) { const u = new SpeechSynthesisUtterance(line); u.lang = T('zh-CN', 'en-US'); u.rate = .9; speechSynthesis.cancel(); speechSynthesis.speak(u); ok = true; } } catch (e) { ok = false; }
    let p = btn.nextElementSibling; if (!p || !p.classList.contains('said')) { p = document.createElement('p'); p.className = 'said'; btn.after(p); }
    p.textContent = (ok ? T('正在播放（示例话术）：', 'Playing (sample script): ') : T('示例话术：', 'Sample script: ')) + line;
  });
}

/* ---------- 团队：5 位成员，各自负责整机的一部分 ---------- */
{
  const svg = $('#tmSvg'), card = $('#tmCard'), mems = $('#roles');
  const HS = { sw: [214, 222], lead: [470, 126], mech: [318, 128], pneu: [362, 232], emb: [268, 232], body: [640, 318], tip: [905, 300] };
  const MC = { A: '#d9520f', B: '#0f7f73', C: '#4a5fc1', D: '#b9770e', E: '#9a4a8a' };
  const groups = () => { const g = {}; for (const r of D('roles')) (g[r.m] = g[r.m] || []).push(r); return Object.entries(g); };
  let cur = 'A';
  const renderMems = () => { mems.innerHTML = groups().map(([m, rs]) => `<li><button type="button" data-m="${m}" aria-pressed="false" style="--c:${MC[m]}"><i class="av">${m}</i><small>${T('成员', 'Member')} ${m}</small><b>${esc(rs.map(r => r.r).join(' · '))}</b><em>${T('姓名待公布', 'Name to be announced')}</em></button></li>`).join(''); };
  renderMems();
  function draw() {
    const r = rng(5); let deb = '';
    for (let i = 0; i < 46; i++) { const x = 440 + r() * 560, y = 372 + r() * 40, s = 4 + r() * 16; deb += `<ellipse cx="${x}" cy="${y}" rx="${s}" ry="${s * .6}" fill="#cfcbc2" stroke="#8d8a82"/>`; }
    const hs = D('roles').map(ro => { const [x, y] = HS[ro.k]; return `<g class="hot${cur === ro.m ? ' on' : ''}" data-m="${ro.m}" style="--c:${MC[ro.m]}" tabindex="0" role="button" aria-label="${T('成员', 'Member')} ${ro.m}：${esc(ro.r)}"><circle class="ring" cx="${x}" cy="${y}" r="15"/><text x="${x}" y="${y + 4.5}" text-anchor="middle">${ro.m}</text></g>`; }).join('');
    svg.innerHTML = `<svg viewBox="0 0 1000 420" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
<g fill="none" stroke="#2b2a27" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
<path d="M0 372H1000" stroke="#8d8a82"/>
<rect x="60" y="196" width="130" height="80" rx="6" fill="#fff"/><path d="M48 288h154l-10 -12H58z" fill="#e9e7e1"/><rect x="72" y="206" width="106" height="60" fill="#dfe9ea"/><path d="M80 252l20-14 16 8 22-18 30 20" stroke="#0f7f73"/>
<path d="M125 288v84M95 372h60"/>
<path d="M200 300C230 330 240 300 262 316" stroke-dasharray="6 6" stroke="#5a5853"/><text x="205" y="350" fill="#5a5853" stroke="none" font-size="13" font-family="Noto Sans SC,sans-serif">${T('30 m 网线', '30 m Ethernet')}</text>
<rect x="262" y="96" width="112" height="250" rx="10" fill="#fff"/><path d="M262 346l-14 26M374 346l14 26"/>
<rect x="288" y="112" width="60" height="150" rx="30" fill="url(#gAl)"/><circle cx="318" cy="170" r="20" fill="#e9e7e1"/><circle cx="318" cy="170" r="6" fill="#2b2a27"/>
<rect x="276" y="276" width="44" height="34" rx="4" fill="#e9e7e1"/><text x="298" y="298" text-anchor="middle" font-size="11" stroke="none" fill="#2b2a27" font-family="Noto Sans SC,sans-serif">MCU</text>
<rect x="328" y="276" width="40" height="34" rx="4" fill="#e9e7e1"/><circle cx="348" cy="293" r="9"/>
<path d="M374 300h40c20 0 30 20 44 40l20 26"/>
<path d="M440 332h560" stroke="#8d8a82"/><path d="M440 286h560" stroke="#8d8a82"/>
<rect x="440" y="250" width="560" height="36" fill="#d9d6ce" stroke="#8d8a82"/><rect x="440" y="332" width="560" height="40" fill="#d9d6ce" stroke="#8d8a82"/>
</g>
${deb}
<path d="M476 358C520 346 560 318 610 312S720 318 760 312 860 298 896 306" fill="none" stroke="#ff6b1f" stroke-width="18" stroke-linecap="round"/>
<path d="M476 358C520 346 560 318 610 312S720 318 760 312 860 298 896 306" fill="none" stroke="#ffb27f" stroke-width="2" stroke-dasharray="2 8"/>
<rect x="890" y="292" width="34" height="28" rx="6" fill="url(#gAl)" stroke="#2b2a27" stroke-width="1.5"/><circle cx="932" cy="306" r="22" fill="url(#gHeat)" opacity=".6"/>
<g font-family="Noto Sans SC,sans-serif" font-size="13" fill="#5a5853"><text x="490" y="131">${T('整机与接口', 'System & interfaces')}</text><text x="60" y="186">${T('操作界面（远离洞口）', 'Operator station (away from entry)')}</text><text x="262" y="86">${T('基站：压力舱、卷盘、背架', 'Base: pressure vessel, reel, backpack frame')}</text><text x="600" y="240">${T('楼板', 'Slab')}</text><text x="660" y="356">${T('本体 Ø8 cm', 'Body Ø8 cm')}</text><text x="840" y="344">${T('尖端外帽', 'Tip cap')}</text></g>
${hs}</svg>`;
  }
  function pick(m) {
    cur = m; const rs = D('roles').filter(r => r.m === m);
    card.innerHTML = `<span class="st">${T('成员', 'Member')} ${m}</span><p class="r">${esc(rs.map(r => r.r).join(' · '))}</p><ul class="wp">${rs.map(r => `<li>${rs.length > 1 ? `<b>${esc(r.r)}</b>` : ''}<span>${esc(r.d)}</span></li>`).join('')}</ul><div class="who"><i style="background:${MC[m]}">${m}</i><span>${T('姓名与照片待公布', 'Name and photo to be announced')}</span></div>`;
    for (const b of mems.querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.m === m);
    draw();
  }
  svg.addEventListener('click', e => { const g = e.target.closest('.hot'); if (g) pick(g.dataset.m); });
  svg.addEventListener('keydown', e => { const g = e.target.closest('.hot'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); const m = g.dataset.m, k = g.querySelector('text').textContent; pick(m); const n = svg.querySelector(`.hot[data-m="${m}"]`); n && n.focus(); } });
  mems.addEventListener('click', e => { const b = e.target.closest('button'); if (b) pick(b.dataset.m); });
  pick('A');
  I.on(() => { renderMems(); pick(cur); });
}

/* ---------- 数据图表（内联 SVG，随语言重绘；数字全部来自站内已有数据） ---------- */
{
  const FF = 'Noto Sans SC,PingFang SC,sans-serif';
  const mk = (w, h, inner, label, minw = 0) => `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}" font-family="${FF}"${minw ? ` style="min-width:${minw}px"` : ''}>${inner}</svg>`;
  const tx = (x, y, s, o = {}) => `<text x="${x}" y="${y}" class="${o.c || 'ink'}${o.num ? ' num' : ''}" font-size="${o.s || 14}"${o.w ? ` font-weight="${o.w}"` : ''}${o.a ? ` text-anchor="${o.a}"` : ''}${o.f ? ` style="fill:${o.f}"` : ''}>${s}</text>`;
  const ORG = '#ff6b1f', CY = '#5ed6c8', WARN = '#f5c33b', RED = '#e5484d';

  // A. 时间点阵（痛点）：80/100 与 18/34
  function dots() {
    let a = '', n = 0;
    for (let i = 0; i < 100; i++) { const x = 10 + (i % 10) * 20, y = 46 + Math.floor(i / 10) * 20, on = i < 80; a += `<rect class="${on ? 'fd' : ''}" ${on ? `style="transition-delay:${i * 9}ms"` : ''} x="${x}" y="${y}" width="16" height="16" rx="2" fill="${on ? ORG : 'none'}" ${on ? '' : 'stroke="#8d8a82" stroke-width="1.2"'}/>`; }
    const A = mk(480, 270, tx(10, 24, T('1980 年意大利南部地震', '1980 southern Italy earthquake'), { s: 15, w: 700 }) + a +
      tx(246, 118, '80%', { s: 76, num: 1, f: ORG }) + tx(248, 146, T('的被困者在 2 天内获救', 'rescued within 2 days'), { s: 14 }) +
      `<rect x="248" y="178" width="12" height="12" rx="2" fill="${ORG}"/>` + tx(268, 189, T('2 天内获救（每格 1%）', 'Within 2 days (1% each)'), { s: 14, c: 'mu' }) +
      `<rect x="248" y="200" width="12" height="12" rx="2" fill="none" stroke="#8d8a82" stroke-width="1.2"/>` + tx(268, 211, T('其余', 'The rest'), { s: 14, c: 'mu' }),
      T('1980 年意大利南部地震：80% 的被困者在 2 天内被救出', '1980 southern Italy earthquake: 80% of trapped people were rescued within 2 days'));
    let b = '';
    for (let i = 0; i < 34; i++) { const x = 22 + (i % 17) * 26, y = 62 + Math.floor(i / 17) * 30, on = i < 18; b += `<circle class="${on ? 'fd' : ''}" ${on ? `style="transition-delay:${i * 30}ms"` : ''} cx="${x}" cy="${y}" r="9" fill="${on ? CY : 'none'}" ${on ? '' : 'stroke="#8d8a82" stroke-width="1.2"'}/>`; }
    const B = mk(480, 270, tx(10, 24, T('34 次地震的文献分析', 'Literature review of 34 earthquakes'), { s: 15, w: 700 }) + b +
      `<circle cx="16" cy="124" r="6" fill="${CY}"/>` + tx(30, 129, T('第 2 天之后仍有人获救（18 次）', 'Rescues still made after day 2 (18)'), { s: 14, c: 'mu' }) +
      `<circle cx="16" cy="146" r="6" fill="none" stroke="#8d8a82" stroke-width="1.2"/>` + tx(30, 151, T('其余 16 次', 'The other 16'), { s: 14, c: 'mu' }) +
      tx(10, 226, '18', { s: 76, num: 1, f: CY }) + tx(92, 226, T('/ 34 次地震', '/ 34 earthquakes'), { s: 22, w: 500 }) +
      tx(10, 256, T('最长的可靠存活记录：14 天', 'Longest reliable survival record: 14 days'), { s: 14, c: 'mu' }),
      T('34 次地震中有 18 次在第 2 天之后仍有人获救，最长存活记录 14 天', 'In 18 of 34 earthquakes, people were still rescued after day 2; the longest survival record is 14 days'));
    $('#chDots').innerHTML = `<div class="cpair">${A}${B}</div>`;
  }

  // B. 压力阶梯（安全）
  function press() {
    const X = k => 50 + k * 900 / 32, y0 = 132, h = 40;
    const zone = (k0, k1, col, name, tc = '#140800') => `<rect class="rv" x="${X(k0)}" y="${y0}" width="${X(k1) - X(k0)}" height="${h}" fill="${col}"/>` + tx((X(k0) + X(k1)) / 2, y0 + 25, name, { s: 14, w: 700, a: 'middle', f: tc });
    const flag = (k, y, s, anchor = 'start', col = '') => `<path d="M${X(k)} ${y0} V${y - 6}" class="tk" ${col ? `stroke="${col}"` : ''} stroke-width="1.5"/>` + tx(X(k) + (anchor === 'end' ? -6 : 6), y, s, { s: 13.5, a: anchor });
    let ax = ''; for (let k = 0; k <= 30; k += 5) ax += `<path d="M${X(k)} ${y0 + h} v6" class="tk"/>` + tx(X(k), y0 + h + 24, k, { s: 13, c: 'mu', a: 'middle', num: 1 });
    const en = (k, e) => `<path d="M${X(k)} ${y0 + h + 34} v14" class="tk"/>` + tx(X(k), y0 + h + 66, e, { s: 14, a: 'middle', w: 700 });
    const body = `<rect x="${X(0)}" y="${y0}" width="${X(32) - X(0)}" height="${h}" fill="none" class="gl"/>` +
      zone(5, 10, CY, T('工作区*', 'Working*')) + zone(10, 15, WARN, T('黄色警示', 'Warning')) + zone(15, 25, ORG, T('须确认并记录', 'Sign-off needed')) +
      zone(25, 30, '#7c2a2c', T('软件封顶', 'Software cap'), '#f3d6d4') +
      flag(15, 62, T('超过 15 kPa 须搜索组长确认并留记录', '>15 kPa: search lead must confirm and log')) +
      flag(25, 98, T('软件硬上限 25 kPa', 'Software hard limit 25 kPa'), 'end', RED) + flag(30, 98, T('机械泄压阀 30 kPa', 'Relief valve 30 kPa'), 'end', RED) +
      ax + tx(X(32) + 2, y0 + h + 24, 'kPa', { s: 13, c: 'mu', a: 'end' }) +
      en(10, T('储能约 0.37 kJ', '≈0.37 kJ stored')) + en(25, T('储能约 0.97 kJ', '≈0.97 kJ stored'));
    $('#chPress').innerHTML = mk(1000, 262, body, T('压力阶梯：工作区 5–10 kPa，10–15 黄色警示，超过 15 须搜索组长确认，软件硬上限 25，机械泄压 30 kPa', 'Pressure ladder: working 5–10 kPa, 10–15 warning, above 15 needs the search lead’s sign-off, software hard limit 25, mechanical relief 30 kPa'), 720);
  }

  // C. 电量与延迟（产品）
  function power() {
    const X = h => 138 + h * 330 / 6, X2 = h => 138 + h * 330 / 12;
    const row = (y, name, w, hr, col) => tx(8, y + 16, name, { s: 14 }) + `<rect class="rv" x="138" y="${y}" width="${hr * 330 / 6}" height="22" rx="3" fill="${col}"/>` + tx(138 + hr * 330 / 6 + 8, y + 18, `≈${hr} h`, { s: 19, num: 1, f: col });
    let seg = '';
    [[0, 5, T('电池 1', 'Pack 1'), CY], [5, 10, T('电池 2', 'Pack 2'), '#3fb3a6'], [10, 12, T('电池 3', 'Pack 3'), '#2a8b81']].forEach(([a, b, nm, col]) => { seg += `<rect class="rv" x="${X2(a) + 1}" y="158" width="${X2(b) - X2(a) - 2}" height="30" rx="3" fill="${col}"/>` + tx((X2(a) + X2(b)) / 2, 178, nm, { s: 13, a: 'middle', w: 700, f: '#06201d' }); });
    const sw = h => `<path d="M${X2(h)} 150 v46" class="tk" stroke-dasharray="3 3"/>`;
    const inner = row(34, T('搜索 约 65 W', 'Search · ~65 W'), 0, 1.4, ORG) + row(78, T('监护 约 15 W', 'Monitor · ~15 W'), 0, 5, CY) +
      tx(8, 138, T('留置 ≥12 h 需要几块电池（推算）', 'Packs needed for a ≥12 h hold (derived)'), { s: 13, c: 'mu' }) + seg + sw(5) + sw(10) +
      tx(X2(5), 144, T('热插拔换电', 'hot-swap'), { s: 12, c: 'mu', a: 'middle' }) + tx(X2(10), 144, T('热插拔换电', 'hot-swap'), { s: 12, c: 'mu', a: 'middle' }) +
      `<path d="M${X2(12)} 150 v52" stroke="${ORG}" stroke-width="2" stroke-dasharray="4 3"/>` + tx(X2(12) + 12, 222, '≥12 h*', { s: 15, num: 1, a: 'end', f: ORG });
    let ticks = ''; for (const h of [0, 5, 10]) ticks += tx(X2(h), 222, h, { s: 12, c: 'mu', a: 'middle', num: 1 });
    $('#chPower').innerHTML = mk(480, 236, inner + ticks + tx(8, 222, T('小时', 'hours'), { s: 12, c: 'mu' }), T('单块 90 Wh 电池：搜索约 1.4 小时，监护约 5 小时；留置 12 小时至少需要 3 块', 'One 90 Wh pack: about 1.4 h searching, about 5 h monitoring; a 12 h hold needs at least 3 packs'));
  }
  function latency() {
    const X = ms => 130 + ms * 290 / 350;
    const row = (y, name, ms, col, val) => tx(8, y + 16, name, { s: 14 }) + `<rect class="rv" x="130" y="${y}" width="${ms * 290 / 350}" height="22" rx="3" fill="${col}"/>` + tx(X(ms) + 8, y + 18, val, { s: 19, num: 1, f: col });
    let g = ''; for (const m of [0, 100, 200, 300]) g += `<path d="M${X(m)} 28 V170" class="gl"/>` + tx(X(m), 190, m, { s: 12, c: 'mu', a: 'middle', num: 1 });
    $('#chLat').innerHTML = mk(480, 216, g + row(40, T('视频', 'Video'), 250, ORG, '≤250 ms') + row(84, T('语音', 'Voice'), 300, CY, '≤300 ms') + row(128, T('通讯看门狗', 'Link watchdog'), 300, WARN, '300 ms') +
      tx(8, 212, 'ms', { s: 12, c: 'mu' }) + tx(472, 212, T('看门狗：超时即进入安全态', 'Watchdog: timeout puts it in the safe state'), { s: 12, c: 'mu', a: 'end' }),
      T('延迟目标：视频不超过 250 毫秒，语音不超过 300 毫秒，通讯超过 300 毫秒进入安全态', 'Latency targets: video ≤250 ms, voice ≤300 ms; a link gap over 300 ms triggers the safe state'));
  }

  const draw = () => { press(); power(); latency(); };
  draw(); I.on(draw);
  // 进入视口时播放一次（减少动态效果时直接显示）
  if (!RM && 'IntersectionObserver' in window) {
    const els = [...document.querySelectorAll('.chart')];
    els.forEach(e => e.classList.add('anim'));
    const io = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }, { threshold: .25 });
    els.forEach(e => io.observe(e));
  }
}

/* ---------- 导航高亮 ---------- */
{
  const links = [...document.querySelectorAll('.nav a')]; const map = new Map(links.map(a => [a.getAttribute('href').slice(1), a]));
  const io = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { links.forEach(a => a.classList.remove('on')); const a = map.get(ALIAS[e.target.id] || e.target.id); if (a) { a.classList.add('on'); a.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }); } } }, { rootMargin: '-45% 0px -50% 0px' });
  const ALIAS = { use: 'product', science: 'product', safety: 'product', found: 'product', story: 'team', mission: 'team' };   // 菜单合并后，子章节归到所属菜单项
  for (const id of [...map.keys(), ...Object.keys(ALIAS)]) { const el = document.getElementById(id); if (el) io.observe(el); }
}
}
