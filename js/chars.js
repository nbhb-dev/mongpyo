// 몽표 夢標 꿈 속 캐릭터
// 몸은 흑백(이 세계에서 색은 간판의 것), 얼굴은 같고 모양만 다름. 머리 위에는 그 사람의 간판이 떠다님.
'use strict';
const CHARS = [
  { id: 'ghost',  name: '꿈 정령' },
  { id: 'cloud',  name: '구름' },
  { id: 'drop',   name: '물방울' },
  { id: 'bunny',  name: '토끼' },
  { id: 'cat',    name: '고양이' },
  { id: 'star',   name: '별' }
];
const charOk = k => CHARS.some(c => c.id === k);

// x: 2d context, px: 가운데, gy: 발 아래 기준선, t: 초
// o: { me, vel, glow, name, head (이미지 또는 캔버스), scale }
function drawCharacter(x, kind, px, gy, t, o = {}){
  if (!charOk(kind)) kind = 'ghost';
  const sc = o.scale || 1.5, bob = Math.sin(t*2.4 + px*.01)*4, vel = o.vel || 0, dir = vel < -1 ? -1 : vel > 1 ? 1 : 0;
  x.save(); x.translate(px, gy); x.scale(sc, sc); x.translate(-px, -gy);
  const by = gy - 46 + bob;
  // 그림자 · 빛
  x.fillStyle = 'rgba(110,100,108,.18)'; x.beginPath(); x.ellipse(px, gy + 8, 24 - bob*.6, 5, 0, 0, 7); x.fill();
  if (o.glow){ const rg = x.createRadialGradient(px, by, 4, px, by, 72); rg.addColorStop(0, 'rgba(255,255,255,.95)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = rg; x.beginPath(); x.arc(px, by, 72, 0, 7); x.fill(); }
  const g = x.createRadialGradient(px - 8, by - 14, 4, px, by, 42); g.addColorStop(0, '#FFFFFF'); g.addColorStop(.7, o.me ? '#EEE8EC' : '#E8E4E7'); g.addColorStop(1, o.me ? '#D9CED5' : '#D2CDD1');
  x.fillStyle = g; x.strokeStyle = 'rgba(152,125,141,.35)'; x.lineWidth = 1;
  x.beginPath();
  if (kind === 'ghost'){ // 둥근 머리, 아래 자락은 부드러운 물결
    x.moveTo(px - 26, by + 22); x.lineTo(px - 26, by); x.bezierCurveTo(px - 26, by - 38, px + 26, by - 38, px + 26, by); x.lineTo(px + 26, by + 22);
    const n = 4, w = 52/n;
    for (let k = 0; k < n; k++){ const x0 = px + 26 - k*w, x1 = x0 - w, ph = Math.sin(t*4 + k*1.3 + px*.02)*3;
      x.quadraticCurveTo(x0 - w*.5, by + 34 + ph, x1, by + 22 + (k < n - 1 ? Math.sin(t*4 + (k + 1)*1.3 + px*.02)*1.5 : 0)); }
    x.closePath();
  } else if (kind === 'cloud'){ // 몽글몽글한 구름
    const cy = by + 4; x.moveTo(px - 30, cy + 20);
    x.bezierCurveTo(px - 44, cy + 18, px - 42, cy - 6, px - 26, cy - 6); x.bezierCurveTo(px - 26, cy - 30, px - 2, cy - 36, px + 6, cy - 22);
    x.bezierCurveTo(px + 18, cy - 34, px + 38, cy - 22, px + 30, cy - 4); x.bezierCurveTo(px + 46, cy + 0, px + 44, cy + 22, px + 28, cy + 22);
    x.bezierCurveTo(px + 16, cy + 30, px - 16, cy + 30, px - 30, cy + 20); x.closePath();
  } else if (kind === 'drop'){ // 물방울
    x.moveTo(px, by - 40); x.bezierCurveTo(px + 10, by - 22, px + 28, by - 4, px + 28, by + 10); x.bezierCurveTo(px + 28, by + 30, px - 28, by + 30, px - 28, by + 10);
    x.bezierCurveTo(px - 28, by - 4, px - 10, by - 22, px, by - 40); x.closePath();
  } else if (kind === 'bunny'){ // 긴 귀
    const ew = Math.sin(t*2 + px)*.08;
    x.save(); x.translate(px - 10, by - 22); x.rotate(-.18 + ew); x.ellipse(0, -18, 7, 20, 0, 0, 7); x.restore();
    x.save(); x.translate(px + 10, by - 22); x.rotate(.18 - ew); x.moveTo(7, -18); x.ellipse(0, -18, 7, 20, 0, 0, 7); x.restore();
    x.moveTo(px + 27, by + 4); x.ellipse(px, by + 4, 27, 26, 0, 0, 7);
  } else if (kind === 'cat'){ // 둥근 귀
    x.moveTo(px - 24, by - 8); x.quadraticCurveTo(px - 28, by - 36, px - 20, by - 38); x.quadraticCurveTo(px - 12, by - 30, px - 6, by - 24);
    x.quadraticCurveTo(px, by - 26, px + 6, by - 24); x.quadraticCurveTo(px + 12, by - 30, px + 20, by - 38); x.quadraticCurveTo(px + 28, by - 36, px + 24, by - 8);
    x.bezierCurveTo(px + 32, by + 14, px + 22, by + 30, px, by + 30); x.bezierCurveTo(px - 22, by + 30, px - 32, by + 14, px - 24, by - 8); x.closePath();
  } else { // 둥근 별
    const R = 34, r2 = 19, cy = by + 4, rot = Math.sin(t*1.4 + px)*.06, P = [];
    for (let k = 0; k < 10; k++){ const a = -Math.PI/2 + k*Math.PI/5 + rot, rr = k % 2 ? r2 : R; P.push([px + Math.cos(a)*rr, cy + Math.sin(a)*rr]); }
    const mid = (i) => { const A = P[i % 10], B = P[(i + 1) % 10]; return [(A[0] + B[0])/2, (A[1] + B[1])/2]; };
    let m = mid(9); x.moveTo(m[0], m[1]); for (let k = 0; k < 10; k++){ const q = P[k], n = mid(k); x.quadraticCurveTo(q[0], q[1], n[0], n[1]); }
    x.closePath();
  }
  x.fill(); x.stroke();
  // 얼굴
  const ex = dir*4, ey = kind === 'drop' ? 8 : kind === 'star' ? 2 : kind === 'cloud' ? 2 : -4, blink = (t*.5 + px*.003) % 4 < .08 ? .2 : 1;
  x.fillStyle = '#5b4a54'; x.beginPath(); x.ellipse(px - 8 + ex, by + ey - 2, 2.4, 3.4*blink, 0, 0, 7); x.ellipse(px + 8 + ex, by + ey - 2, 2.4, 3.4*blink, 0, 0, 7); x.fill();
  x.fillStyle = 'rgba(240,170,200,.45)'; x.beginPath(); x.ellipse(px - 14 + ex, by + ey + 6, 4, 2.4, 0, 0, 7); x.ellipse(px + 14 + ex, by + ey + 6, 4, 2.4, 0, 0, 7); x.fill();
  if (kind === 'cat'){ x.strokeStyle = '#5b4a54'; x.lineWidth = .9; x.beginPath(); x.moveTo(px - 3 + ex, by + ey + 5); x.quadraticCurveTo(px + ex, by + ey + 8, px + 3 + ex, by + ey + 5); x.stroke(); }
  // 머리 위에 떠 있는 그 사람의 간판
  const top = kind === 'bunny' ? by - 72 : kind === 'cat' ? by - 52 : by - 50;
  if (o.head && (o.head.naturalWidth || o.head.width)){ const im = o.head, iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, s2 = 46/Math.max(iw, ih);
    x.save(); x.translate(px + 2, top - 18 + Math.sin(t*1.6 + px)*3); x.rotate(Math.sin(t*1.1 + px)*.08);
    x.shadowColor = 'rgba(120,90,110,.25)'; x.shadowBlur = 6; x.shadowOffsetY = 3; x.drawImage(im, -iw*s2/2, -ih*s2/2, iw*s2, ih*s2); x.restore(); }
  if (o.name != null){ x.font = '700 9px "Noto Serif KR",serif'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = o.me ? 'rgba(125,101,114,.95)' : 'rgba(125,101,114,.8)';
    x.fillText(String(o.name || '여행자').slice(0, 12) + (o.me ? ' (나)' : ''), px, o.head ? top - 46 : top + 4); }
  x.restore();
}
