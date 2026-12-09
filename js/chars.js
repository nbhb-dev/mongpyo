// 몽표 夢標 꿈 정령
// 모두 같은 꿈 정령이고, 눈과 볼, 머리 장식, 몸빛, 자락만 각자 고름.
// 몸은 흑백에 가까운 옅은 빛(이 세계에서 색은 간판의 것). 머리 위에는 그 사람의 간판이 떠다님.
'use strict';
const LOOK = {
  eye:   [['dot', '동그란 눈'], ['smile', '웃는 눈'], ['sleepy', '졸린 눈'], ['star', '별 눈'], ['shine', '반짝 눈']],
  cheek: [['pink', '분홍 볼'], ['peach', '살구 볼'], ['dots', '주근깨'], ['none', '없음']],
  acc:   [['none', '없음'], ['ribbon', '리본'], ['sprout', '새싹'], ['cap', '수면 모자'], ['crown', '작은 왕관'], ['moon', '초승달']],
  tone:  [['milk', '우유빛'], ['fog', '안개빛'], ['mauve', '모브빛'], ['moon', '달빛']]
};
const LOOK_KEYS = Object.keys(LOOK);
const defaultLook = () => ({ eye: 'dot', cheek: 'pink', acc: 'none', tone: 'milk' });
// 다른 사람에게서 온 값은 목록에 있는 것만 받음
function cleanLook(l){ const d = defaultLook(); if (!l || typeof l !== 'object') return d;
  LOOK_KEYS.forEach(k => { if (LOOK[k].some(o => o[0] === l[k])) d[k] = l[k]; }); return d; }
const TONES = { milk: ['#FFFFFF', '#EEE9EC', '#D9CED5'], fog: ['#FAFAFA', '#E4E2E4', '#C9C6C9'], mauve: ['#FFFBFD', '#EEDFE7', '#D6C0CC'], moon: ['#FFFEF9', '#F2EDE2', '#DDD3C3'] };

// x: 2d context, px: 가운데, gy: 발 아래 기준선, t: 초
// o: { me, vel, glow, name, head (이미지 또는 캔버스), scale, look }
function drawCharacter(x, _kind, px, gy, t, o = {}){
  const L = cleanLook(o.look), sc = o.scale || 1.5, bob = Math.sin(t*2.4 + px*.01)*4, vel = o.vel || 0, dir = vel < -1 ? -1 : vel > 1 ? 1 : 0;
  x.save(); x.translate(px, gy); x.scale(sc, sc); x.translate(-px, -gy);
  const by = gy - 46 + bob, tn = TONES[L.tone];
  // 발밑: 사이트의 점선 원처럼 옅은 고리 + 번지는 그림자
  x.save(); x.filter = 'blur(3px)'; x.fillStyle = 'rgba(152,125,141,.16)'; x.beginPath(); x.ellipse(px, gy + 8, 22 - bob*.5, 4.5, 0, 0, 7); x.fill(); x.restore();
  if (o.glow){ const rg = x.createRadialGradient(px, by, 4, px, by, 72); rg.addColorStop(0, 'rgba(255,255,255,.95)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = rg; x.beginPath(); x.arc(px, by, 72, 0, 7); x.fill(); }
  // 몸: 둥근 머리와 물결 자락. 테두리 대신 번지는 빛, 안쪽에 옅은 무지갯빛
  // 자락: 끊김 없이 이어지는 한 줄의 물결 (양 끝은 몸 옆선으로 부드럽게 말려 올라감)
  const hem = 20, hemY = u => { const ph = t*3.2 + px*.02; return by + hem + 5 + Math.sin(u*Math.PI*1.55 + ph)*5*(1 - Math.pow(Math.abs(u), 6)*.5) - Math.pow(Math.abs(u), 8)*8; };
  const path = () => { x.beginPath(); x.moveTo(px - 26, by + hem - 4); x.lineTo(px - 26, by); x.bezierCurveTo(px - 26, by - 38, px + 26, by - 38, px + 26, by); x.lineTo(px + 26, by + hem - 4);
    x.quadraticCurveTo(px + 26, hemY(1) + 2, px + 25, hemY(.96));
    for (let i = 1; i <= 48; i++){ const u = .96 - i/48*1.92; x.lineTo(px + u*26, hemY(u)); }
    x.quadraticCurveTo(px - 26, hemY(-1) + 2, px - 26, by + hem - 4); x.closePath(); };
  x.save(); x.shadowColor = o.glow ? 'rgba(255,255,255,1)' : 'rgba(255,240,248,.95)'; x.shadowBlur = 16;
  const g = x.createLinearGradient(px, by - 30, px, by + hem + 14); g.addColorStop(0, tn[0]); g.addColorStop(.55, tn[1]); g.addColorStop(1, tn[2]);
  x.globalAlpha = .96; x.fillStyle = g; path(); x.fill(); x.restore();
  x.save(); path(); x.clip();
  const ir = x.createRadialGradient(px + 14, by + 20, 2, px + 14, by + 20, 34); ir.addColorStop(0, 'rgba(250,194,226,.32)'); ir.addColorStop(1, 'rgba(250,194,226,0)'); x.fillStyle = ir; x.fillRect(px - 40, by - 40, 80, 90);
  const ir2 = x.createRadialGradient(px - 16, by + 6, 2, px - 16, by + 6, 28); ir2.addColorStop(0, 'rgba(251,211,168,.26)'); ir2.addColorStop(1, 'rgba(251,211,168,0)'); x.fillStyle = ir2; x.fillRect(px - 40, by - 40, 80, 90);
  const hl = x.createRadialGradient(px - 9, by - 20, 1, px - 9, by - 20, 14); hl.addColorStop(0, 'rgba(255,255,255,.95)'); hl.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = hl; x.fillRect(px - 30, by - 40, 40, 40);
  x.restore();
  x.save(); x.strokeStyle = 'rgba(152,125,141,.16)'; x.lineWidth = .8; path(); x.stroke(); x.restore();
  // 몸 둘레에 떠도는 작은 빛
  for (let k = 0; k < 3; k++){ const a = t*.6 + k*2.1 + px*.01, rx = px + Math.cos(a)*36, ry = by + Math.sin(a*1.3)*20 - 4, r = 1.1 + Math.sin(t*2 + k)*.5;
    x.fillStyle = `rgba(255,255,255,${.7 + Math.sin(t*2 + k)*.3})`; x.beginPath(); x.arc(rx, ry, r + .6, 0, 7); x.fill(); x.fillStyle = 'rgba(224,183,213,.55)'; x.beginPath(); x.arc(rx, ry, r*.5, 0, 7); x.fill(); }
  // 얼굴
  const ex = dir*4, ey = -4, blink = (t*.5 + px*.003) % 4 < .08, ink = '#5b4a54';
  x.fillStyle = ink; x.strokeStyle = ink; x.lineWidth = 1.6; x.lineCap = 'round';
  [-8, 8].forEach(dx => { const cx = px + dx + ex, cy = by + ey - 2;
    if (L.eye === 'dot'){ x.beginPath(); x.ellipse(cx, cy, 2.4, blink ? .7 : 3.4, 0, 0, 7); x.fill(); }
    else if (L.eye === 'smile'){ x.beginPath(); x.arc(cx, cy + 1.5, 3, Math.PI*1.15, Math.PI*1.85); x.stroke(); }
    else if (L.eye === 'sleepy'){ x.beginPath(); x.arc(cx, cy - 1, 3, Math.PI*.15, Math.PI*.85); x.stroke(); }
    else if (L.eye === 'star'){ x.beginPath(); for (let k = 0; k < 8; k++){ const a = k*Math.PI/4, r = k % 2 ? 1.2 : 3.6; x.lineTo(cx + Math.cos(a)*r, cy + Math.sin(a)*r); } x.closePath(); x.fill(); }
    else { x.beginPath(); x.ellipse(cx, cy, 3.2, blink ? .8 : 4.2, 0, 0, 7); x.fill(); if (!blink){ x.fillStyle = '#fff'; x.beginPath(); x.arc(cx + 1, cy - 1.5, 1.2, 0, 7); x.fill(); x.fillStyle = ink; } }
  });
  if (L.cheek === 'pink' || L.cheek === 'peach'){ x.save(); x.filter = 'blur(1.2px)'; x.fillStyle = L.cheek === 'pink' ? 'rgba(240,170,200,.5)' : 'rgba(245,185,150,.5)'; x.beginPath(); x.ellipse(px - 14 + ex, by + ey + 6, 4, 2.4, 0, 0, 7); x.ellipse(px + 14 + ex, by + ey + 6, 4.4, 2.8, 0, 0, 7); x.fill(); x.restore(); }
  else if (L.cheek === 'dots'){ x.fillStyle = 'rgba(150,110,100,.55)'; [[-15, 5], [-12, 7], [-16, 8], [15, 5], [12, 7], [16, 8]].forEach(([dx, dy]) => { x.beginPath(); x.arc(px + dx + ex, by + ey + dy, .8, 0, 7); x.fill(); }); }
  // 머리 장식: 테두리 없이 말랑한 점토처럼 (빛 받는 쪽은 밝게, 아래는 옅은 그늘, 작은 반사광)
  const hx = px + 2, hy = by - 27, sw = Math.sin(t*1.5 + px)*.06;
  const clay = (shape, c0, c1, c2, lx = -.35, ly = -.45, R = 12) => { // c0 밝음, c1 중간, c2 그늘
    x.save(); x.shadowColor = 'rgba(120,96,110,.18)'; x.shadowBlur = 5; x.shadowOffsetY = 2;
    const gr = x.createRadialGradient(lx*R, ly*R, 0, 0, 0, R*1.5); gr.addColorStop(0, c0); gr.addColorStop(.55, c1); gr.addColorStop(1, c2);
    x.fillStyle = gr; x.strokeStyle = gr; x.lineJoin = 'round'; x.lineCap = 'round'; x.lineWidth = 2.4; shape(); x.fill(); x.stroke(); x.restore(); };
  const ball = (cx, cy, r, c0, c1, c2) => { x.save(); x.translate(cx, cy); clay(() => { x.beginPath(); x.arc(0, 0, r, 0, 7); }, c0, c1, c2, -.35, -.4, r); x.restore(); };
  const shine = (cx, cy, r) => { const sg = x.createRadialGradient(cx, cy, 0, cx, cy, r); sg.addColorStop(0, 'rgba(255,255,255,.95)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = sg; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); };
  x.save(); x.translate(hx, hy); x.rotate(sw);
  if (L.acc === 'ribbon'){ const P = ['#FFF7FB', '#F2D9E5', '#DDB9CB'];
    [-1, 1].forEach(sd => { x.save(); x.scale(sd, 1); x.translate(7.5, -2); x.rotate(-.35); clay(() => { x.beginPath(); x.ellipse(0, 0, 7.5, 5.2, 0, 0, 7); }, ...P, -.4, -.5, 8); x.restore(); });
    [-1, 1].forEach(sd => { x.save(); x.scale(sd, 1); clay(() => { x.beginPath(); x.moveTo(1, 2); x.quadraticCurveTo(5, 7, 6.5, 10); x.quadraticCurveTo(3.5, 9.5, 1.5, 4); x.closePath(); }, ...P, 0, -.6, 6); x.restore(); });
    ball(0, 0, 3.4, '#FFFAFD', '#EFD3E1', '#D8B3C6'); shine(-5.5, -4.5, 2.2); shine(9.5, -4.5, 2.2); }
  else if (L.acc === 'sprout'){
    x.save(); x.strokeStyle = '#B9C8B2'; x.lineWidth = 1.8; x.lineCap = 'round'; x.beginPath(); x.moveTo(0, 2); x.quadraticCurveTo(1.5, -5, 0, -9.5); x.stroke(); x.restore();
    const G = ['#F4FAF1', '#D5E3CF', '#B3C7AB'];
    x.save(); x.translate(-5.5, -11); x.rotate(-.45); clay(() => { x.beginPath(); x.ellipse(0, 0, 6.5, 3.6, 0, 0, 7); }, ...G, -.3, -.6, 7); x.restore();
    x.save(); x.translate(5.5, -12.5); x.rotate(.45); clay(() => { x.beginPath(); x.ellipse(0, 0, 6.5, 3.6, 0, 0, 7); }, ...G, -.3, -.6, 7); x.restore();
    shine(-7, -12.5, 1.8); shine(4, -14, 1.8); }
  else if (L.acc === 'cap'){ const C = ['#FFFBFD', '#EEE0E8', '#D6C2CE'];
    clay(() => { x.beginPath(); x.moveTo(-13, 2); x.bezierCurveTo(-11, -10, -2, -16, 7, -21); x.bezierCurveTo(10, -12, 12, -5, 13, 2); x.closePath(); }, ...C, -.3, -.5, 16);
    clay(() => { x.beginPath(); x.ellipse(0, 3, 15, 4, 0, 0, 7); }, '#FFFFFF', '#F3ECF0', '#DCCFD6', -.2, -.8, 15);
    ball(8, -22.5, 3.8, '#FFFFFF', '#F1E8EE', '#D9CBD3'); shine(-4, -7, 3); shine(6.6, -24, 1.4); }
  else if (L.acc === 'crown'){ const K = ['#FFFCF4', '#F1E7D2', '#D9C9AA'];
    clay(() => { x.beginPath(); x.moveTo(-10, 3); x.lineTo(-10.5, -6); x.lineTo(-5, -1.5); x.lineTo(0, -9); x.lineTo(5, -1.5); x.lineTo(10.5, -6); x.lineTo(10, 3); x.closePath(); }, ...K, -.3, -.5, 12);
    ball(-10.5, -7, 2, '#FFFDF7', '#F1E6CF', '#D8C6A4'); ball(0, -10.5, 2.3, '#FFFDF7', '#F1E6CF', '#D8C6A4'); ball(10.5, -7, 2, '#FFFDF7', '#F1E6CF', '#D8C6A4');
    ball(0, -.5, 1.8, '#FFF6FB', '#EBCFDD', '#D3AEC1'); shine(-5, -1, 2.4); }
  else if (L.acc === 'moon'){ // 안테나 끝에 매달린 작은 초승달
    x.save(); x.strokeStyle = '#E9E3E6'; x.lineWidth = 1.5; x.lineCap = 'round'; x.beginPath(); x.moveTo(0, 2); x.quadraticCurveTo(-1, -9, 7, -15); x.stroke(); x.restore();
    x.save(); x.translate(9, -19); x.rotate(.5 + Math.sin(t*1.8 + px)*.12);
    { const R1 = 6.8, R2 = 5.6, cx2 = 3.4, cy2 = -1.6, d = Math.hypot(cx2, cy2), base = Math.atan2(cy2, cx2);
      const a1 = Math.acos((R1*R1 + d*d - R2*R2)/(2*R1*d)), a2 = Math.acos((R2*R2 + d*d - R1*R1)/(2*R2*d));
      clay(() => { x.beginPath(); x.arc(0, 0, R1, base + a1, base - a1 + Math.PI*2); x.arc(cx2, cy2, R2, base - a2 + Math.PI*2, base + a2 + Math.PI*2 - Math.PI*2, true); x.closePath(); }, '#FFFDF6', '#F2EBDA', '#DACFB4', -.5, -.3, 7); }
    shine(-3.8, -2.6, 1.8); x.restore(); }
  x.restore();
  // 머리 위에 떠 있는 그 사람의 간판
  const top = by - 50 - (L.acc === 'cap' ? 12 : L.acc !== 'none' ? 6 : 0);
  if (o.head && (o.head.naturalWidth || o.head.width)){ const im = o.head, iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, s2 = 46/Math.max(iw, ih);
    x.save(); x.translate(px + 2, top - 18 + Math.sin(t*1.6 + px)*3); x.rotate(Math.sin(t*1.1 + px)*.08);
    x.shadowColor = 'rgba(120,90,110,.25)'; x.shadowBlur = 6; x.shadowOffsetY = 3; x.drawImage(im, -iw*s2/2, -ih*s2/2, iw*s2, ih*s2); x.restore(); }
  if (o.name != null){ x.font = '700 9px "Source Han Serif K VF","Noto Serif KR",serif'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = o.me ? 'rgba(125,101,114,.95)' : 'rgba(125,101,114,.8)';
    x.fillText(String(o.name || '여행자').slice(0, 12) + (o.me ? ' (나)' : ''), px, o.head ? top - 46 : top + 4); }
  x.restore();
}
