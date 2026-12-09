// 몽표 — 10 빈 간판 · 그래픽 생성기
// 간판 겉모양은 원으로 고정. 그 안의 그래픽을 '형태소 1 + 리듬 연산 1 + 응용 연산 1' 결합 규칙으로 새로 만듦
//  형태소 (그래픽을 이루는 조각) : 정서 < -0.3 삼각형 / -0.3~+0.3 비정형 / > +0.3 원  — 경계에서는 두 조각이 섞임
//  리듬 연산 (조각을 놓는 방식) : 각성≥.5·불쾌 충돌 / 각성≥.5·유쾌 잔상 / 각성<.5·유쾌 반복 / 각성<.5·불쾌 흐리게 — 경계에서 서서히 교차
//  응용 연산 (조각의 결) : 가장 가까운 감정의 응용 연산. 어느 감정에서도 2.5칸 이상 멀면 새 감정용(늘리기·분해하기·투명도)
//  색 : 피그마 컬러 팔레트 5색 + 기존 간판 색만, 파스텔 그라데이션
//  8개 감정 자리(격자 1.2칸) 가까이 가면 원래 감정 그래픽으로 자연스럽게 바뀜
window.Gen = (() => {
  const PAL = { orange:'#E1946B', cream:'#FBDDB7', cyan:'#AADBE5', blue:'#9FABD7', lilac:'#E0B7D5' };
  let cv, ctx, W = 579, H = 592, dpr = 1, emoImgs = {}, onChange = null, dirty = true, run = false, raf = 0;
  const state = { v:.65, a:.85, seed: 1 };
  // 사람마다 다른 씨앗: 이름, 입장 번호, 고른 기억, 들어간 꿈 → 같은 좌표여도 다른 간판
  const hashStr = t => { let h = 2166136261; for (let i = 0; i < t.length; i++){ h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const mul = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  const clamp = (x,a,b) => Math.max(a, Math.min(b, x));
  const smooth = (a,b,x) => { const k = clamp((x-a)/(b-a),0,1); return k*k*(3-2*k); };
  const hex = h => { const n = parseInt(h.slice(1),16); return [n>>16&255, n>>8&255, n&255]; };
  const rgba = (h,a) => { const [r,g,b] = hex(h); return `rgba(${r},${g},${b},${a})`; };
  const rnd = s => { const x = Math.sin(s*127.1 + 311.7)*43758.5453; return x - Math.floor(x); };
  const mk = (w,h) => { const c = document.createElement('canvas'); c.width = Math.max(1,Math.ceil(w)); c.height = Math.max(1,Math.ceil(h)); return c; };

  function info(){
    const { v, a } = state, n = MP.nearest(v, a);
    const morph = v < -.3 ? '삼각형' : v > .3 ? '원' : '비정형';
    const rhythm = a >= .5 ? (v < 0 ? '충돌' : '잔상') : (v >= 0 ? '반복' : '흐리게');
    let tex = n.e.t;
    if (n.d > 2.5) tex = a >= .5 ? '분해하기' : (v >= 0 ? '늘리기' : '투명도');
    return { morph, rhythm, tex, near: n.e, dist: n.d, inside: n.d <= 1.2 };
  }

  // ── 색: 팔레트 + 가까운 두 감정의 간판 색 (자리마다 다른 두 색으로 그라데이션) ──
  function palette(v, a){
    const near = MP.EMO.map(e => { const [c1,r1] = MP.grid(v,a), [c2,r2] = MP.grid(e.v,e.a); return [e, Math.hypot(c1-c2, r1-r2)]; }).sort((x,y) => x[1]-y[1]);
    const pos = Math.max(0,v), neg = Math.max(0,-v);
    const w = [
      [PAL.cream, .3 + pos*(1-a)], [PAL.orange, pos*a*1.2 + .04], [PAL.lilac, .45 + .3*(1-Math.abs(v))],
      [PAL.cyan, (1-a)*.5 + neg*.3], [PAL.blue, neg*1.1 + .04],
      [near[0][0].col[0], .9], [near[0][0].col[1] || near[0][0].col[0], .4], [near[1][0].col[0], .35]
    ].sort((x,y) => y[1]-x[1]);
    return w.slice(0, 5).map(x => x[0]);
  }

  // ── 형태소 조각 (선명한 가장자리 + 파스텔 그라데이션, 입체감 없음) ──
  const tri = th => { const k = 2*Math.PI/3, a = ((th + Math.PI/2) % k + k) % k - k/2; return Math.cos(Math.PI/3) / Math.cos(a); };
  const blob = (th, s) => 1 + .18*Math.sin(2*th + s) + .1*Math.sin(3*th - s*1.3) + .05*Math.sin(5*th + s*.7);
  // kind 0 원 · 1 삼각형 · 2 비정형 / spike: 뾰족하게 (원→네 갈래 별, 삼각형·비정형→여러 갈래 가시)
  // 형태소 안의 변주 (간판마다 하나씩 정해짐): 원 → 원·고리·물방울·몽글 / 삼각형 → 삼각형·조각·연 / 비정형 → 덩어리·꽃잎·구름
  let VAR = ['circle', 'tri', 'blob'], RULE = 'nonzero', FILLM = 'linear', SPK = { n0: 4, n1: 9, sharp: 9, core: .22, twist: 0, curl: 3, jag: .4 };
  function piece(c, x, y, R, kind, seed, o = {}){
    const sx = o.sx || 1, sy = o.sy || 1, rot = o.rot || 0, spike = o.spike || 0, vr = VAR[kind];
    RULE = 'nonzero'; c.beginPath();
    const P = (px, py) => [x + px*Math.cos(rot) - py*Math.sin(rot), y + px*Math.sin(rot) + py*Math.cos(rot)];
    if (!spike && vr === 'drop'){ const q = [[0, -1.15], [.45, -.45], [.82, .1], [.82, .32], [.82, .78], [-.82, .78], [-.82, .32], [-.82, .1], [-.45, -.45]].map(([u, w]) => P(u*R*sx, w*R*sy));
      c.moveTo(...q[0]); c.bezierCurveTo(...q[1], ...q[2], ...q[3]); c.bezierCurveTo(...q[4], ...q[5], ...q[6]); c.bezierCurveTo(...q[7], ...q[8], ...q[0]); c.closePath(); return; }
    if (!spike && vr === 'petal'){ const a = P(0, -R*sy*1.1), b = P(0, R*sy*1.1), l = P(-R*sx*.95, 0), r2 = P(R*sx*.95, 0);
      c.moveTo(...a); c.quadraticCurveTo(...r2, ...b); c.quadraticCurveTo(...l, ...a); c.closePath(); return; }
    const N = 160;
    for (let i = 0; i <= N; i++){
      const th = i/N*Math.PI*2;
      let r = kind === 0 ? 1 : kind === 1 ? tri(th)*.92 : blob(th, seed);
      if (kind === 1) r = Math.min(r, 1.35);
      if (!spike){
        if (vr === 'bump') r = .86 + .16*Math.abs(Math.sin(th*3 + seed));
        if (vr === 'cloud') r = .8 + .2*Math.pow(Math.abs(Math.sin(th*2.5 + seed)), .6);
        if (vr === 'kite') r = 1.05/(Math.abs(Math.cos(th))*1.35 + Math.abs(Math.sin(th))*.8);
        if (vr === 'oval') r = 1/Math.sqrt(Math.pow(Math.cos(th)/1.25, 2) + Math.pow(Math.sin(th)/.72, 2));
        if (vr === 'flower') r = .72 + .28*Math.abs(Math.cos(th*2.5 + seed));
        if (vr === 'wave') r = .9 + .1*Math.sin(th*7 + seed);
        if (vr === 'fan') r = Math.min(tri(th)*.92, 1.35)*(.8 + .2*Math.cos(th*3));
        if (vr === 'shard') r = Math.min(tri(th)*.92, 1.35)*(1 + .5*Math.pow(Math.abs(Math.sin(th)), 3));
      }
      if (spike){ const n = kind === 0 ? SPK.n0 : SPK.n1 + Math.floor(rnd(seed)*5), tw = th + Math.sin(th*SPK.curl)*SPK.twist, p = Math.abs(Math.cos(tw*n/2 + seed*.3));
        r *= kind === 0 ? (SPK.core + (1 - SPK.core)*Math.pow(p, SPK.sharp)) * 1.25 : (SPK.core*1.8 + .9*Math.pow(p, SPK.sharp*1.5)*(1 - SPK.jag + SPK.jag*rnd(Math.floor((tw*n/2 + seed*.3)/Math.PI)+seed))); }
      const px = Math.cos(th)*r*R*sx, py = Math.sin(th)*r*R*sy;
      const qx = px*Math.cos(rot) - py*Math.sin(rot), qy = px*Math.sin(rot) + py*Math.cos(rot);
      i ? c.lineTo(x+qx, y+qy) : c.moveTo(x+qx, y+qy);
    }
    c.closePath();
    if (!spike && vr === 'ring'){ const ri = R*.5; c.moveTo(x + ri*sx, y); c.ellipse(x, y, ri*sx, ri*sy, rot, 0, Math.PI*2, true); RULE = 'evenodd'; }
  }
  function fill(c, x, y, R, A, B, alpha, seed){
    const ang = rnd(seed)*Math.PI*2; let g;
    if (FILLM === 'radial'){ g = c.createRadialGradient(x - Math.cos(ang)*R*.3, y - Math.sin(ang)*R*.3, 0, x, y, R*1.2); g.addColorStop(0, rgba(A, alpha)); g.addColorStop(.6, rgba(B, alpha*.75)); g.addColorStop(1, rgba(B, alpha*.3)); }
    else if (FILLM === 'rim'){ g = c.createRadialGradient(x, y, 0, x, y, R*1.15); g.addColorStop(0, `rgba(255,252,253,${alpha*.9})`); g.addColorStop(.55, rgba(A, alpha*.55)); g.addColorStop(1, rgba(B, alpha)); }
    else if (FILLM === 'split'){ g = c.createLinearGradient(x - Math.cos(ang)*R, y - Math.sin(ang)*R, x + Math.cos(ang)*R, y + Math.sin(ang)*R); g.addColorStop(0, rgba(A, alpha)); g.addColorStop(.49, rgba(A, alpha*.85)); g.addColorStop(.51, rgba(B, alpha*.7)); g.addColorStop(1, rgba(B, alpha*.4)); }
    else { g = c.createLinearGradient(x - Math.cos(ang)*R, y - Math.sin(ang)*R, x + Math.cos(ang)*R, y + Math.sin(ang)*R); g.addColorStop(0, rgba(A, alpha)); g.addColorStop(.55, rgba(B, alpha*.8)); g.addColorStop(1, rgba(B, alpha*.35)); }
    const rule = RULE; c.fillStyle = g; c.fill(rule);
    const hx = x + Math.cos(ang + 2)*R*.35, hy = y + Math.sin(ang + 2)*R*.35, h = c.createRadialGradient(hx, hy, 0, hx, hy, R*.9);
    h.addColorStop(0, `rgba(255,255,255,${.35*alpha})`); h.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = h; c.fill(rule);
    // 표면의 결 (간판마다 하나): 그라데이션 그대로 · 망점 · 가는 결 · 무지갯빛 · 모래 결
    if (FIN === 'flat' || alpha < .08 || R < 3) return;
    c.save(); c.clip(rule); const Rq = mul(seed*31 + 7);
    if (FIN === 'dots'){ const st = Math.max(2.2, R*.13), ra = ang + .6; c.fillStyle = rgba(B, Math.min(.55, alpha*.6));
      for (let u = -R*1.4; u <= R*1.4; u += st) for (let w = -R*1.4; w <= R*1.4; w += st){ const px = x + u*Math.cos(ra) - w*Math.sin(ra), py = y + u*Math.sin(ra) + w*Math.cos(ra);
        const d = Math.hypot(px - (x - Math.cos(ang)*R), py - (y - Math.sin(ang)*R))/(R*2.2), rr = st*.36*clamp(1.15 - d, .15, 1); c.beginPath(); c.arc(px, py, rr, 0, 6.29); c.fill(); } }
    else if (FIN === 'lines'){ const st = Math.max(2, R*.09), ra = ang + 1.2; c.strokeStyle = `rgba(255,255,255,${.5*alpha})`; c.lineWidth = Math.max(.5, st*.28);
      for (let u = -R*1.4; u <= R*1.4; u += st){ c.beginPath(); c.moveTo(x + u*Math.cos(ra) - R*1.5*Math.sin(ra), y + u*Math.sin(ra) + R*1.5*Math.cos(ra)); c.lineTo(x + u*Math.cos(ra) + R*1.5*Math.sin(ra), y + u*Math.sin(ra) - R*1.5*Math.cos(ra)); c.stroke(); } }
    else if (FIN === 'iri'){ const ig = c.createLinearGradient(x - R, y + R, x + R, y - R); ['rgba(250,194,226,0)', 'rgba(250,194,226,.38)', 'rgba(170,219,229,.32)', 'rgba(251,221,183,.36)', 'rgba(255,255,255,0)'].forEach((cl, k) => ig.addColorStop(k/4, cl));
      c.globalAlpha = alpha; c.globalCompositeOperation = 'screen'; c.fillStyle = ig; c.fillRect(x - R*1.5, y - R*1.5, R*3, R*3); }
    else if (FIN === 'sand'){ const n = Math.min(500, Math.floor(R*R*.12)); for (let k = 0; k < n; k++){ const px = x + (Rq() - .5)*R*2.6, py = y + (Rq() - .5)*R*2.6;
        c.fillStyle = Rq() < .55 ? `rgba(255,255,255,${.55*alpha})` : rgba(A, .45*alpha); c.fillRect(px, py, Math.max(.6, R*.02), Math.max(.6, R*.02)); } }
    c.restore();
  }
  let FIN = 'flat';
  function glow(c, x, y, R, col, a){ const g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.beginPath(); c.arc(x, y, R, 0, Math.PI*2); c.fill(); }
  function bubble(c, x, y, r, A, B){ const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(A, .9)); g.addColorStop(.7, rgba(B, .55)); g.addColorStop(1, rgba(B, .25));
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI*2); c.fill(); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = Math.max(.6, r*.06); c.stroke(); }

  // ── 리듬 연산: 같은 형태소를 어떻게 놓는가 [x, y, 크기, 회전, 진하기] — 씨앗마다 배치가 달라짐 ──
  function layout(rhythm, v, a, R){
    const L = [], tau = Math.PI*2;
    const fam = R();
    if (rhythm === '잔상' && fam < .3){ // 물결: 파도처럼 오르내리며 지나간 자취
      const n = 7 + Math.floor(R()*5), amp = .18 + R()*.16, fr = 1 + R()*1.2, a0 = (R() - .5)*.8, ph = R()*6;
      for (let i = 0; i < n; i++){ const t = i/(n - 1), u = (t - .5)*1.5, w = Math.sin(t*Math.PI*2*fr + ph)*amp;
        L.push([u*Math.cos(a0) - w*Math.sin(a0), u*Math.sin(a0) + w*Math.cos(a0), .2*(1 - t*.55), a0 + Math.cos(t*Math.PI*2*fr + ph), 1 - t*.7]); }
      return L; }
    if (rhythm === '잔상' && fam < .5){ // 궤도: 가운데를 돌며 남는 자취
      const n = 7 + Math.floor(R()*4), r = .42 + R()*.14, a0 = R()*tau, sp = 3.2 + R()*2;
      for (let i = 0; i < n; i++){ const t = i/(n - 1), ang = a0 + t*sp; L.push([Math.cos(ang)*r, Math.sin(ang)*r*.78, .22*(1 - t*.6), ang + Math.PI/2, 1 - t*.75]); }
      L.push([0, 0, .16 + R()*.06, a0, .55]); return L; }
    if (rhythm === '반복' && fam < .25){ // 꽃잎: 가운데에서 바깥으로 같은 조각이 피어남
      const n = 5 + Math.floor(R()*4), off = R()*tau, two = R() < .5;
      for (let i = 0; i < n; i++){ const ang = off + i/n*tau; L.push([Math.cos(ang)*.32, Math.sin(ang)*.32, .2, ang, .9]);
        if (two) L.push([Math.cos(ang + Math.PI/n)*.6, Math.sin(ang + Math.PI/n)*.6, .09, ang, .7]); }
      L.push([0, 0, .12, off, .95]); return L; }
    if (rhythm === '반복' && fam < .45){ // 계단: 한 방향으로 차례차례 작아지며 되풀이
      const n = 5 + Math.floor(R()*3), a0 = R()*tau, rows = R() < .5 ? 2 : 1;
      for (let rw = 0; rw < rows; rw++) for (let i = 0; i < n; i++){ const t = i/(n - 1), u = (t - .5)*1.3, w = (rw - (rows - 1)/2)*.42 + (t - .5)*.18;
        L.push([u*Math.cos(a0) - w*Math.sin(a0), u*Math.sin(a0) + w*Math.cos(a0), .19 - t*.08, a0, .95 - t*.35]); }
      return L; }
    if (rhythm === '충돌' && fam < .3){ // 세 갈래: 세 덩어리가 한가운데로 몰려 부딪힘
      const a0 = R()*tau; for (let k = 0; k < 3; k++){ const ang = a0 + k*tau/3 + (R() - .5)*.4, d = .17 + R()*.06; L.push([Math.cos(ang)*d, Math.sin(ang)*d, .24 + R()*.08, ang + Math.PI, .92]); }
      const n = 6 + Math.floor(R()*5); for (let i = 0; i < n; i++){ const ang = R()*tau, r = .5 + R()*.25; L.push([Math.cos(ang)*r, Math.sin(ang)*r, .04 + R()*.06, ang, .5 + R()*.35]); }
      return L; }
    if (rhythm === '충돌' && fam < .5){ // 터짐: 한 점에서 조각들이 바깥으로 튕겨 나감
      const n = 9 + Math.floor(R()*6), off = R()*tau; L.push([0, 0, .2 + R()*.06, off, .95]);
      for (let i = 0; i < n; i++){ const ang = off + i/n*tau + (R() - .5)*.3, r = .3 + R()*.4; L.push([Math.cos(ang)*r, Math.sin(ang)*r, .05 + (1 - r)*.12, ang + Math.PI/2, .95 - r*.6]); }
      return L; }
    if (rhythm === '반복' && fam < .6){ // 벌집: 같은 조각이 촘촘히 맞물림
      const st = .24 + R()*.06, rot = R()*tau; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++){ const ux = (i + (j % 2 ? .5 : 0))*st, uy = j*st*.87; if (Math.hypot(ux, uy) > .66) continue;
        L.push([ux*Math.cos(rot) - uy*Math.sin(rot), ux*Math.sin(rot) + uy*Math.cos(rot), st*.42, rot, Math.hypot(ux, uy) < .3 ? .95 : .6]); }
      return L; }
    if (rhythm === '잔상' && fam < .62){ // 튀어 오름: 통통 튀며 지나간 자리
      const n = 4 + Math.floor(R()*3), a0 = (R() - .5)*.6, h = .25 + R()*.2;
      for (let i = 0; i < n; i++){ const t = i/(n - 1), u = (t - .5)*1.35, w = -Math.abs(Math.sin(t*Math.PI*(n - 1)/2))*h*(1 - t*.5) + .25;
        L.push([u*Math.cos(a0) - w*Math.sin(a0), u*Math.sin(a0) + w*Math.cos(a0), .2 - t*.07, a0, 1 - t*.6]); }
      return L; }
    if (rhythm === '흐리게' && fam < .55 && fam >= .35){ // 겹친 장막: 크게 번진 층 위로 옅은 하나
      for (let k = 0; k < 3; k++){ const ang = R()*tau, r = .1 + k*.12; L.push([Math.cos(ang)*r, Math.sin(ang)*r, .5 - k*.12, R()*3, -(.35 + k*.1)]); }
      L.push([(R() - .5)*.3, (R() - .5)*.3, .14, R()*3, .8]); return L; }
    if (rhythm === '흐리게' && fam < .35){ // 멀어지는 줄: 안개 속으로 하나씩 흐려지며 멀어짐
      const n = 4 + Math.floor(R()*3), a0 = R()*tau;
      for (let i = 0; i < n; i++){ const t = i/(n - 1), d = (t - .3)*.9; L.push([Math.cos(a0)*d, Math.sin(a0)*d, .3 - t*.16, R()*3, t < .2 ? .92 : -(.75 - t*.4)]); }
      return L; }
    if (rhythm === '잔상'){ // 하나가 지나간 자리에 옅어지는 자취: 휘는 정도, 방향, 자취 수가 사람마다 다름
      const n = 5 + Math.floor(R()*4), a0 = R()*tau, len = .6 + R()*.35, bend = (R() - .5)*1.4, s0 = .3 + R()*.12, two = R() < .35;
      for (let tr = 0; tr < (two ? 2 : 1); tr++){ const off = tr ? (R() < .5 ? 1 : -1)*(.22 + R()*.12) : 0, sc = tr ? .6 : 1;
        for (let i = 0; i < n; i++){ const t = i/(n - 1), d = (t - .5)*len*2, b = Math.sin(t*Math.PI)*bend*.35 + off;
          L.push([Math.cos(a0)*d - Math.sin(a0)*b, Math.sin(a0)*d + Math.cos(a0)*b, s0*sc*(1 - t*(.35 + R()*.2)), a0 + t*bend, (1 - t*.8)*(tr ? .7 : 1)]); } }
    } else if (rhythm === '반복'){ // 같은 형태의 되풀이: 고리, 나선, 두 겹 고리, 격자 가운데 하나
      const kind = Math.floor(R()*4), off = v*.5 + R()*tau;
      if (kind === 0 || kind === 2){ const rings = kind === 2 ? [[.58, 9 + Math.floor(R()*4)], [.3, 5 + Math.floor(R()*3)]] : [[.48 + R()*.1, 5 + Math.floor(R()*7)]];
        rings.forEach(([r, n], ri) => { for (let i = 0; i < n; i++){ const ang = off + ri*.4 + i/n*tau; L.push([Math.cos(ang)*r, Math.sin(ang)*r, (i % 2 ? .11 : .16)*(ri ? .8 : 1)*(kind ? .85 : 1.15), ang + Math.PI/2, .9 - ri*.15]); } });
        if (R() < .7) L.push([0, 0, .2 + R()*.1, off, .95]);
      } else if (kind === 1){ const n = 9 + Math.floor(R()*6), turns = 1.2 + R()*.8, dir = R() < .5 ? 1 : -1;
        for (let i = 0; i < n; i++){ const t = i/(n - 1), ang = off + dir*t*turns*tau, r = .08 + t*.56; L.push([Math.cos(ang)*r, Math.sin(ang)*r, .07 + t*.13, ang, .55 + t*.4]); }
      } else { const g = 3 + Math.floor(R()*2), st = 1.2/(g - .4), rot = R()*.6 - .3;
        for (let i = 0; i < g; i++) for (let j = 0; j < g; j++){ let ux = (i - (g - 1)/2)*st*.82, uy = (j - (g - 1)/2)*st*.82; if (Math.hypot(ux, uy) > .7) continue;
          const qx = ux*Math.cos(rot) - uy*Math.sin(rot), qy = ux*Math.sin(rot) + uy*Math.cos(rot); L.push([qx, qy, ((i + j) % 2 ? .11 : .15)*(4/g), rot, (i + j) % 2 ? .65 : .92]); }
      }
    } else if (rhythm === '충돌'){ // 두 덩어리가 부딪히고 조각이 튕겨 나감: 부딪히는 축, 크기, 파편 수와 방향이 다름
      const ax = R()*tau, gap = .15 + R()*.08, s1 = .32 + R()*.12, s2 = .24 + R()*.12;
      L.push([-Math.cos(ax)*gap, -Math.sin(ax)*gap, s1, ax + .3, .95]); L.push([Math.cos(ax)*gap*1.1, Math.sin(ax)*gap*1.1, s2, ax + 1.9, .92]);
      const n = 4 + Math.floor(R()*6), bias = ax + Math.PI/2, spread = 1.2 + R()*2.4;
      for (let i = 0; i < n; i++){ const ang = bias + (R() - .5)*spread + (i % 2 ? Math.PI : 0), r = .45 + R()*.28; L.push([Math.cos(ang)*r, Math.sin(ang)*r, .05 + R()*.09, ang, .55 + R()*.35]); }
    } else { // 흐리게: 크게 번진 덩어리들 위에 또렷한 것 하나나 둘
      const nb = 2 + Math.floor(R()*3);
      for (let i = 0; i < nb; i++){ const ang = R()*tau, r = R()*.3; L.push([Math.cos(ang)*r, Math.sin(ang)*r, .36 + R()*.2, R()*3, -(.4 + R()*.2)]); }
      const ns = R() < .4 ? 2 : 1; for (let i = 0; i < ns; i++){ const ang = R()*tau, r = ns > 1 ? .22 : R()*.12; L.push([Math.cos(ang)*r, Math.sin(ang)*r, ns > 1 ? .17 : .26 + R()*.08, R()*3, .92]); }
    }
    return L;
  }

  // ── 가는 선 장식: 세련된 결을 위해 씨앗마다 한두 가지 ──
  function hairline(c, cx, cy, R, kind, col, Rr){
    c.save(); c.strokeStyle = rgba(col, .55); c.lineWidth = Math.max(.6, R*.006); c.lineCap = 'round';
    if (kind === 0){ const r = R*(.62 + Rr()*.3), a0 = Rr()*6.28, sp = 2.2 + Rr()*2.6; c.beginPath(); c.ellipse(cx, cy, r, r*(.35 + Rr()*.5), Rr()*3, a0, a0 + sp); c.stroke(); } // 궤도선
    else if (kind === 1){ const r = R*(.72 + Rr()*.2); c.setLineDash([R*.004, R*.03]); c.lineWidth = R*.012; c.beginPath(); c.arc(cx, cy, r, 0, Math.PI*2); c.stroke(); } // 점선 둘레
    else if (kind === 2){ const n = 14 + Math.floor(Rr()*18), a0 = Rr()*6.28, sp = 1 + Rr()*2.5; for (let i = 0; i < n; i++){ const t = a0 + i/n*sp, r1 = R*.78, r2 = R*(.84 + Rr()*.06); c.beginPath(); c.moveTo(cx + Math.cos(t)*r1, cy + Math.sin(t)*r1); c.lineTo(cx + Math.cos(t)*r2, cy + Math.sin(t)*r2); c.stroke(); } } // 눈금
    else if (kind === 3){ const y = cy + (Rr() - .5)*R*.9, a = (Rr() - .5)*.8; c.translate(cx, y); c.rotate(a); c.beginPath(); c.moveTo(-R*.9, 0); c.lineTo(R*.9, 0); c.stroke(); } // 가로지르는 한 줄
    else { for (let i = 0; i < 3 + Math.floor(Rr()*3); i++){ const x = cx + (Rr() - .5)*R*1.4, y = cy + (Rr() - .5)*R*1.4, r = R*(.025 + Rr()*.03); if (Math.hypot(x - cx, y - cy) > R*.85) continue; // 반짝임
        c.fillStyle = 'rgba(255,255,255,.95)'; c.beginPath(); for (let k = 0; k < 8; k++){ const t = k/8*Math.PI*2, rr = k % 2 ? r*.22 : r; k ? c.lineTo(x + Math.cos(t)*rr, y + Math.sin(t)*rr) : c.moveTo(x + rr, y); } c.closePath(); c.fill(); } }
    c.restore();
  }

  // ── 한 장 그리기 ──
  function paint(c, Wd, Hd){
    const { v, a } = state, I = info(), base = palette(v, a), R0 = mul(state.seed);
    // 씨앗으로 색 순서와 고르는 세 색이 달라짐
    const cols = base.slice(); for (let i = cols.length - 1; i > 0; i--){ const j = Math.floor(R0()*(i + 1)); [cols[i], cols[j]] = [cols[j], cols[i]]; }
    if (R0() < .5) cols.unshift(base[0]);
    const R = Math.min(Wd, Hd)*.36, cx = Wd/2, cy = Hd/2, T = I.tex, spin = R0()*Math.PI*2, comp = .9 + R0()*.18;
    // 간판마다 정해지는 변주: 형태소 안의 모양, 표면의 결, 바탕의 풍경, 잇는 선
    const Rv = mul(state.seed*13 + 5), pk = arr => arr[Math.floor(Rv()*arr.length)];
    VAR = [pk(['circle', 'ring', 'drop', 'bump', 'oval', 'flower', 'wave']), pk(['tri', 'shard', 'kite', 'fan']), pk(['blob', 'petal', 'cloud', 'flower', 'wave'])];
    FIN = pk(['flat', 'flat', 'dots', 'lines', 'iri', 'sand', 'iri']);
    SPK = { n0: pk([4, 4, 5, 6, 8]), n1: pk([6, 9, 12]), sharp: 5 + Rv()*10, core: .14 + Rv()*.2, twist: Rv() < .4 ? .15 + Rv()*.35 : 0, curl: 2 + Math.floor(Rv()*4), jag: Rv()*.6 };
    FILLM = pk(['linear', 'linear', 'radial', 'rim', 'split']);
    const SCAPE = pk(['glow', 'glow', 'aurora', 'bloom', 'mist', 'dusk', 'bokeh']), ROT = pk([0, 0, 0, 0, 2, 3]), pts = [];
    const JIT = Rv() < .4 ? .25 + Rv()*.35 : 0, SZ = pk([1, 1, .82, 1.18]), MIRROR = Rv() < .18, DUO = Rv() < .25;
    if (DUO){ const a0 = cols[0], b0 = cols[1]; for (let i = 0; i < cols.length; i++) cols[i] = i % 2 ? b0 : a0; }
    const wM = [smooth(.15,.45,v), smooth(-.15,-.45,v), 0]; wM[2] = Math.max(0, 1 - wM[0] - wM[1]);
    const hi = smooth(.47,.53,a), ps = smooth(-.03,.03,v);
    const wR = { '잔상': hi*ps, '충돌': hi*(1-ps), '반복': (1-hi)*ps, '흐리게': (1-hi)*(1-ps) };

    // 간판 바탕 + 은은한 빛 번짐 (위치와 색이 사람마다 다름)
    c.save(); c.beginPath(); c.arc(cx, cy, R*1.06, 0, Math.PI*2); c.fillStyle = '#FFFCFD'; c.fill(); c.restore();
    c.save(); c.beginPath(); c.arc(cx, cy, R*1.0, 0, Math.PI*2); c.clip();
    for (let i = 0; i < 2 + Math.floor(R0()*2); i++){ const t = R0()*6.28, d = R*(.2 + R0()*.4); glow(c, cx + Math.cos(t)*d, cy + Math.sin(t)*d, R*(.6 + R0()*.5), cols[(i + 1) % cols.length], .16 + R0()*.14); }
    // 바탕의 풍경
    if (SCAPE === 'bokeh'){ c.save(); c.filter = `blur(${R*.03}px)`; for (let k = 0; k < 8 + Math.floor(Rv()*8); k++){ const t = Rv()*6.28, d = Math.sqrt(Rv())*R*.95, r = R*(.04 + Rv()*.1); c.fillStyle = rgba(cols[k % cols.length], .12 + Rv()*.14); c.beginPath(); c.arc(cx + Math.cos(t)*d, cy + Math.sin(t)*d, r, 0, 6.29); c.fill(); } c.restore(); }
    else if (SCAPE === 'bloom'){ const ox = cx + (Rv() - .5)*R*.5, oy = cy + (Rv() - .5)*R*.5; glow(c, ox, oy, R*.95, cols[0], .28); glow(c, ox, oy, R*.45, '#FFFFFF', .55); }
    else if (SCAPE === 'mist'){ c.save(); c.filter = `blur(${R*.1}px)`; for (let k = 0; k < 5; k++){ const t = Rv()*6.28, d = R*Rv()*.7; c.fillStyle = rgba(cols[k % cols.length], .14 + Rv()*.1); c.beginPath(); c.ellipse(cx + Math.cos(t)*d, cy + Math.sin(t)*d, R*(.3 + Rv()*.3), R*(.15 + Rv()*.15), Rv()*3, 0, 6.29); c.fill(); } c.restore(); }
    else if (SCAPE === 'dusk'){ const g = c.createLinearGradient(cx, cy - R, cx, cy + R); g.addColorStop(0, rgba(cols[1 % cols.length], .2)); g.addColorStop(.5, 'rgba(255,255,255,0)'); g.addColorStop(1, rgba(cols[0], .22)); c.fillStyle = g; c.fillRect(cx - R, cy - R, 2*R, 2*R); }
    else if (SCAPE === 'aurora'){ c.save(); c.filter = `blur(${R*.08}px)`; for (let k = 0; k < 2; k++){ const y0 = cy + (Rv() - .5)*R*.8, amp = R*(.08 + Rv()*.1), ph = Rv()*6; c.beginPath();
        for (let i = 0; i <= 40; i++){ const u = i/40, px = cx - R + u*2*R, py = y0 + Math.sin(u*6 + ph)*amp; i ? c.lineTo(px, py) : c.moveTo(px, py); } c.strokeStyle = rgba(cols[(k + 2) % cols.length], .45); c.lineWidth = R*.16; c.stroke(); } c.restore(); }
    const lines = R0() < .55 ? [4] : [];   // 선 장식은 쓰지 않고, 반짝임만

    for (const rh of Object.keys(wR)){ const wr = wR[rh]; if (wr < .03) continue;
      const Rl = mul(state.seed + rh.charCodeAt(0)*131);
      let LL0 = layout(rh, v, a, Rl); if (MIRROR) LL0 = LL0.map(([x0, y0, s0, r0, a0]) => [x0*.55 + .22, y0, s0*.8, r0, a0]).flatMap(q => [q, [-q[0], q[1], q[2], Math.PI - q[3], q[4]]]);
      if (ROT && !MIRROR){ const base = LL0.map(([x0, y0, s0, r0, a0]) => [x0*.6, y0*.6, s0*.68, r0, a0]); LL0 = [];   // 돌려 겹치기: 두 갈래·세 갈래 대칭
        for (let q = 0; q < ROT; q++){ const an = q*Math.PI*2/ROT; base.forEach(([x0, y0, s0, r0, a0]) => LL0.push([x0*Math.cos(an) - y0*Math.sin(an), x0*Math.sin(an) + y0*Math.cos(an), s0, r0 + an, a0])); } }
      const LL = LL0, ext = Math.max(...LL.map(([x0, y0, s0]) => Math.hypot(x0, y0) + s0*1.1)), fit = Math.min(1, .9/(ext*comp));
      LL.map(([x0, y0, s0, r0, a0]) => [x0*fit, y0*fit, s0*fit, r0, a0]).forEach(([ux0, uy0, us, rot, al], i) => {
        const Rp = mul(state.seed*7 + i*977 + rh.charCodeAt(0));
        const ux = (ux0*Math.cos(spin) - uy0*Math.sin(spin))*comp, uy = (ux0*Math.sin(spin) + uy0*Math.cos(spin))*comp;
        const pick = Rp(), k = pick < wM[0] ? 0 : pick < wM[0] + wM[1] ? 1 : 2;
        const jx = JIT ? (Rp() - .5)*JIT*R*.25 : 0, jy = JIT ? (Rp() - .5)*JIT*R*.25 : 0, x = cx + ux*R + jx, y = cy + uy*R + jy; let r = us*R*SZ*(.9 + Rp()*.2)*(JIT ? .8 + Rp()*.45 : 1), o = { rot: rot + spin, sx:1, sy:1, spike: T === '뾰족하게' ? 1 : 0 };
        if (k === 1){ o.sy = .85 + Rp()*.5; }               // 삼각형 비율이 조금씩 다름
        const bs = 1.3 + v + Rp()*6;                         // 비정형 윤곽이 조각마다 다름
        let alpha = Math.abs(al)*wr; const blurred = al < 0;
        if (T === '압축하기'){ o.sx = .55; o.sy = 1.25; }
        if (T === '늘리기'){ o.sx = 1.75; o.sy = .62; }
        if (T === '비틀기'){ o.rot = rot + spin + i*.6; o.sx = 1.3; o.sy = .7; }
        if (T === '투명도') alpha *= .35 + .65*Rp();
        const A = cols[(i + Math.floor(Rp()*2)) % cols.length], B = cols[(i + 1 + Math.floor(Rp()*2)) % cols.length];
        c.save(); if (blurred) c.filter = `blur(${R*.05}px)`;
        if (T === '분해하기'){ // 한 형태에서 작은 같은 형태들이 떨어져 나감
          piece(c, x, y, r*.8, k, bs, o); fill(c, x, y, r*.8, A, B, alpha, i*5 + state.seed);
          const nf = 2 + Math.floor(Rp()*3), dir = rot + Rp()*6.28;
          for (let f = 0; f < nf; f++){ const ang = dir + f*(.45 + Rp()*.3), d = r*(1.05 + f*.3), rr = r*(.32 - f*.06);
            if (rr <= 0) break; piece(c, x + Math.cos(ang)*d, y + Math.sin(ang)*d, rr, k, bs, o); fill(c, x + Math.cos(ang)*d, y + Math.sin(ang)*d, rr, B, A, alpha*(.85 - f*.18), i*5 + f + 1 + state.seed); }
        } else {
          piece(c, x, y, r, k, bs, o); fill(c, x, y, r, A, B, alpha, i*5 + k + state.seed);
          if (T === '겹치기'){ const da = Rp()*6.28; for (let q = 1; q <= 2; q++){ const ox = r*.32*q*Math.cos(da + q*1.9), oy = r*.32*q*Math.sin(da + q*1.9), rr = r*(1 - q*.16);
              piece(c, x+ox, y+oy, rr, k, bs, { ...o, rot: o.rot + q*.5 }); fill(c, x+ox, y+oy, rr, cols[(i+q+1)%cols.length], cols[(i+q)%cols.length], alpha*(.62 - q*.12), i*11 + q*3 + state.seed); } }
          if (T === '작은 원 집합'){ const nd = 3 + Math.floor(Rp()*5), a0 = Rp()*6.28; for (let d = 0; d < nd; d++){ const t = a0 + d/nd*Math.PI*2, dx = x + Math.cos(t)*r*.62, dy = y + Math.sin(t)*r*.62; bubble(c, dx, dy, r*(.12 + Rp()*.1), cols[(d+i)%cols.length], '#FFFCFD'); } }
        }
        c.restore();
      });
    }
    // 비틀기: 꼬인 띠
    if (T === '비틀기'){ c.save(); c.translate(cx, cy); c.rotate(spin*.5); c.translate(-cx, -cy); c.beginPath(); const y0 = cy + R*.35, ph = R0()*6;
      for (let i = 0; i <= 50; i++){ const u = i/50, px = cx - R*.7 + u*R*1.4, py = y0 + Math.sin(u*Math.PI*2 + ph)*R*.1 - R*.05*Math.cos(u*Math.PI*4); i ? c.lineTo(px, py) : c.moveTo(px, py); }
      for (let i = 50; i >= 0; i--){ const u = i/50, px = cx - R*.7 + u*R*1.4, py = y0 + Math.sin(u*Math.PI*2 + ph)*R*.1 + R*.07*Math.cos(u*Math.PI*4); c.lineTo(px, py); }
      c.closePath(); fill(c, cx, y0, R*.7, cols[0], cols[2], .8, 77); c.restore(); }
    // 위에 얹는 가는 결 (반짝임 등)
    lines.filter(k => k === 4).forEach(k => hairline(c, cx, cy, R, k, '#8F7A86', R0));
    // 작은 방울: 수와 자리가 사람마다 다름
    const nbub = 3 + Math.floor(R0()*6), ba = R0()*6.28, bspan = 2 + R0()*4.28;
    for (let i = 0; i < nbub; i++){ const t = ba + i/nbub*bspan, d = R*(.74 + R0()*.14), x = cx + Math.cos(t)*d, y = cy + Math.sin(t)*d, r = R*(.025 + R0()*.04);
      bubble(c, x, y, r, cols[i % cols.length], '#FFFCFD'); }
    // 아주 고운 입자 (인쇄된 종이 결)
    for (let i = 0; i < 260; i++){ const t = R0()*6.28, d = Math.sqrt(R0())*R, x = cx + Math.cos(t)*d, y = cy + Math.sin(t)*d; c.fillStyle = R0() < .5 ? 'rgba(255,255,255,.35)' : 'rgba(143,122,134,.08)'; c.fillRect(x, y, R*.006, R*.006); }
    c.restore();
    // 원 간판 테두리 (이중선)
    c.save(); c.strokeStyle = 'rgba(40,40,40,.9)'; c.lineWidth = 1.2;
    c.beginPath(); c.arc(cx, cy, R*1.06, 0, Math.PI*2); c.stroke(); c.beginPath(); c.arc(cx, cy, R*1.0, 0, Math.PI*2); c.stroke(); c.restore();
  }

  function compose(c, Wd, Hd){ c.clearRect(0,0,Wd,Hd); paint(c, Wd, Hd); }


  // ── 좌표(점 격자) + 슬라이더 ──
  let sv, sa, pad, dot;
  function init(canvas, ui, imgs, cb){
    cv = canvas; ctx = cv.getContext('2d'); emoImgs = imgs; onChange = cb; sv = ui.sv; sa = ui.sa; pad = ui.pad; dot = ui.dot;
    const drag = (el, set) => { let down = false;
      el.addEventListener('pointerdown', e => { down = true; el.setPointerCapture(e.pointerId); set(e); });
      el.addEventListener('pointermove', e => down && set(e)); el.addEventListener('pointerup', () => down = false); };
    const bind = (el, key, from, to) => {
      drag(el, e => { const r = el.getBoundingClientRect(), k = clamp((e.clientX - r.left)/r.width, 0, 1); state[key] = +(from + (to-from)*k).toFixed(3); changed(); });
      el.addEventListener('keydown', e => { const st = (to-from)*.025;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') state[key] = clamp(state[key]-st, Math.min(from,to), Math.max(from,to));
        else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') state[key] = clamp(state[key]+st, Math.min(from,to), Math.max(from,to)); else return;
        e.preventDefault(); changed(); });
    };
    bind(sv, 'v', -1, 1); bind(sa, 'a', 0, 1);
    drag(pad, e => { const r = pad.getBoundingClientRect(); state.v = +(clamp((e.clientX-r.left)/r.width,0,1)*2-1).toFixed(3); state.a = +(1-clamp((e.clientY-r.top)/r.height,0,1)).toFixed(3); changed(); });
  }
  function changed(){
    dirty = true; const I = info();
    sv.style.setProperty('--k', ((state.v+1)/2*100).toFixed(2) + '%'); sa.style.setProperty('--k', (state.a*100).toFixed(2) + '%');
    dot.style.left = ((state.v+1)/2*100) + '%'; dot.style.top = ((1-state.a)*100) + '%';
    sv.setAttribute('aria-valuenow', state.v.toFixed(2)); sa.setAttribute('aria-valuenow', state.a.toFixed(2));
    onChange && onChange(I, state);
  }
  function size(){ dpr = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth || 579; H = cv.clientHeight || 592;
    const r = cv.getBoundingClientRect(), sc = r.width / W || 1; cv.width = Math.round(W*dpr*sc); cv.height = Math.round(H*dpr*sc); dirty = true; }
  let busy = false;
  function loop(){ if (!run) return; if (dirty && !busy){ dirty = false; busy = true; ctx.setTransform(cv.width/W, 0, 0, cv.height/H, 0, 0); compose(ctx, W, H); busy = false; } raf = requestAnimationFrame(loop); }
  function start(){ run = true; size(); changed(); raf = requestAnimationFrame(loop); }
  function stop(){ run = false; cancelAnimationFrame(raf); }
  // 간판·저장용: 원 간판 부분만 정사각형으로
  function snapshot(px = 1000){
    const R = Math.min(W,H)*.36*1.12, c = mk(px, px), x = c.getContext('2d'), keep = dpr; dpr = px/(R*2);
    const big = mk(W*dpr, H*dpr), bx = big.getContext('2d'); bx.scale(dpr, dpr); compose(bx, W, H); dpr = keep;
    x.drawImage(big, (W/2-R)*(px/(R*2)), (H/2-R)*(px/(R*2)), R*2*(px/(R*2)), R*2*(px/(R*2)), 0, 0, px, px);
    return c;
  }
  addEventListener('resize', () => run && size());
  function setSeed(text){ state.seed = hashStr(String(text)) || 1; dirty = true; }
  function reroll(){ state.seed = (Math.imul(state.seed, 1664525) + 1013904223) >>> 0 || 1; dirty = true; }
  return { init, start, stop, info, snapshot, setSeed, reroll, get state(){ return state; } };
})();
