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
  x.save(); x.strokeStyle = 'rgba(152,125,141,.35)'; x.lineWidth = .8; x.setLineDash([2, 3]); x.beginPath(); x.ellipse(px, gy + 8, 30, 6.5, 0, 0, 7); x.stroke(); x.restore();
  if (o.glow){ const rg = x.createRadialGradient(px, by, 4, px, by, 72); rg.addColorStop(0, 'rgba(255,255,255,.95)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = rg; x.beginPath(); x.arc(px, by, 72, 0, 7); x.fill(); }
  // 몸: 둥근 머리와 물결 자락. 테두리 대신 번지는 빛, 안쪽에 옅은 무지갯빛
  const hem = 22, path = () => { x.beginPath(); x.moveTo(px - 26, by + hem); x.lineTo(px - 26, by); x.bezierCurveTo(px - 26, by - 38, px + 26, by - 38, px + 26, by); x.lineTo(px + 26, by + hem);
    const n = 4, w = 52/n; for (let k = 0; k < n; k++){ const x0 = px + 26 - k*w, x1 = x0 - w, ph = Math.sin(t*4 + k*1.3 + px*.02)*3;
      x.quadraticCurveTo(x0 - w*.5, by + hem + 12 + ph, x1, by + hem + (k < n - 1 ? Math.sin(t*4 + (k + 1)*1.3 + px*.02)*1.5 : 0)); } x.closePath(); };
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
  // 머리 장식 (흑백에 가까운 옅은 빛)
  const hx = px + 2, hy = by - 27, sw = Math.sin(t*1.5 + px)*.06;
  x.save(); x.translate(hx, hy); x.rotate(sw); x.lineWidth = .8; x.strokeStyle = 'rgba(152,125,141,.28)'; x.shadowColor = 'rgba(255,255,255,.9)'; x.shadowBlur = 6;
  if (L.acc === 'ribbon'){ x.fillStyle = '#D9C2CE'; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(-12, -10, -14, 2); x.quadraticCurveTo(-8, 6, 0, 0); x.quadraticCurveTo(12, -10, 14, 2); x.quadraticCurveTo(8, 6, 0, 0); x.fill(); x.stroke(); x.beginPath(); x.arc(0, 0, 2.6, 0, 7); x.fill(); x.stroke(); }
  else if (L.acc === 'sprout'){ x.strokeStyle = '#A9B7A2'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(0, 2); x.quadraticCurveTo(1, -6, 0, -10); x.stroke(); x.fillStyle = '#C8D4C0';
    x.beginPath(); x.ellipse(-5, -11, 6, 3.2, -.5, 0, 7); x.fill(); x.beginPath(); x.ellipse(5, -12, 6, 3.2, .5, 0, 7); x.fill(); }
  else if (L.acc === 'cap'){ { const cg = x.createLinearGradient(-10, -22, 10, 4); cg.addColorStop(0, '#F3E6EE'); cg.addColorStop(1, '#DCCAD5'); x.fillStyle = cg; } x.beginPath(); x.moveTo(-14, 4); x.quadraticCurveTo(-4, -8, 6, -22); x.quadraticCurveTo(10, -10, 14, 4); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = '#F6F1F4'; x.beginPath(); x.ellipse(0, 4, 15, 3.6, 0, 0, 7); x.fill(); x.stroke(); x.beginPath(); x.arc(7, -23, 3.4, 0, 7); x.fill(); x.stroke(); }
  else if (L.acc === 'crown'){ x.fillStyle = '#EDE3D2'; x.beginPath(); x.moveTo(-10, 3); x.lineTo(-11, -9); x.lineTo(-5, -3); x.lineTo(0, -12); x.lineTo(5, -3); x.lineTo(11, -9); x.lineTo(10, 3); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = '#D9C2CE'; x.beginPath(); x.arc(0, -1, 1.6, 0, 7); x.fill(); }
  else if (L.acc === 'moon'){ x.fillStyle = '#EFE8D8'; x.beginPath(); x.arc(0, -6, 8, Math.PI*.35, Math.PI*1.65); x.arc(4, -7, 6.5, Math.PI*1.55, Math.PI*.45, true); x.closePath(); x.fill(); x.stroke(); }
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
