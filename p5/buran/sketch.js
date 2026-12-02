// noprotect
// ─────────────────────────────────────────────────────────────
// 몽표 夢標 · 간판 안 감정 그래픽 인터랙션 — 불안
//   '불안 = 생각이 꼬리를 물고 번지는 금'
//   · 고요한 꿈 안개 — 작은 파편 몇 개가 천천히 떨어지고, 가끔 아무 이유 없이 어딘가에 작은 금이 감
//   · 누르는 순간, 그 자리에 뾰족한 별(충격점)이 박히며 '쩍' — 곧은 금이 사방으로 뻗어 나감
//   · 누르고 있는 동안(=곱씹는 동안) 금 끝에서 또 다른 별이 박히며 금이 번지고,
//     파편이 떨어져 나가고, 화면이 떨리고, 심장이 빨라지고, 가장자리가 좁혀 옴
//   · 커서를 금 위로 가져가면 그 부분이 삐걱이며 떨림
//   · 손을 떼면 번지기는 멈추지만 금은 바로 사라지지 않음 — 한참에 걸쳐 천천히 아묾
// 그래픽: 일러스트 PNG(떨어지는 파편) +
//   불안 그래픽의 형태를 바탕으로 새로 그린 충격점 별 (가운데까지 딱 꺾이는 각진 별, 두 면으로 접힌 가시) +
//   바늘 파편을 바탕으로 그린 곧고 뾰족한 쐐기 금 (보라·라일락·하늘·청록)
// 화면 비율 16:10 (와이어프레임 960×600) · p5.js 2.x용
// ─────────────────────────────────────────────────────────────

// ① 파일 — 코드에 이름을 그대로 적어야 웹 에디터가 업로드 파일과 연결함
const FILES = [
  'buran_01.png', 'buran_02.png', 'buran_03.png', 'buran_04.png', 'buran_05.png',
  'buran_06.png', 'buran_07.png', 'buran_08.png', 'buran_09.png'
];
const NUMS = [1, 2, 3, 4, 5, 6, 7, 8, 9];   // ↑ FILES 순서대로의 파일 번호
// 01 청록 파편(새 모양) · 02 연청록 별 · 03 작은 삼각 파편 · 04 꼬리 긴 별(위) · 05 꼬리 긴 별(옆)
// 06 각진 청록 파편 · 07 깃발 파편 · 08 가느다란 바늘 · 09 양쪽 꼬리 별

// ② 조절값
const P = {
  ratio: 16 / 10,
  // 금 — 그래픽의 바늘 파편처럼 곧고 뾰족한 쐐기 모양, 그라데이션
  //   색 (그래픽에서 뽑은 색): 보랏빛 남색 · 라일락 · 하늘 · 청록
  crackCols: [[140, 150, 210], [176, 170, 224], [150, 196, 232], [140, 210, 222]],
  crackWidth: 5,      // 충격점 쪽 금의 두께 (px) — 끝으로 갈수록 뾰족해짐
  growSpeed: 320,     // 금이 뻗는 속도 (px/초, 960 기준)
  branch: 1.2,        // 한 줄기에서 곁가지가 갈라지는 평균 개수
  reach: 300,         // 한 줄기가 뻗는 길이 (px, 960 기준)
  rethink: 0.9,       // 누르고 있을 때 금 끝에서 새 금이 번지는 간격 (초)
  starSize: 130,      // 누른 자리에 박히는 별 크기 (px, 960 기준)
  flake: 0.2,         // 파편이 떨어져 나가는 정도 (0~1)
  // 아묾
  healDelay: 2.5,     // 손을 떼고 아물기 시작하기까지 (초)
  heal: 12,           // 다 아물기까지 걸리는 시간 (초)
  // 평소
  driftCount: 9,      // 평소 천천히 떨어지는 파편 수
  randomCrack: 9,     // 아무 이유 없이 작은 금이 가는 평균 간격 (초) — 0이면 없음
  creak: 90,          // 커서가 닿으면 삐걱이는 범위 (px, 960 기준)
  // 불안이 커질 때
  shake: 4,           // 화면 떨림 (px)
  beatSlow: 1.5,      // 평소 박동 간격 (초)
  beatFast: 0.45,     // 불안할 때 박동 간격 (초)
  // 배경 (그래픽보다 밝게)
  bgTop: '#F6F5FB',
  bgBottom: '#EDF3F6',
  hazeColors: ['rgba(196,200,236,0.55)', 'rgba(172,220,228,0.45)', 'rgba(226,212,238,0.5)', 'rgba(188,214,236,0.45)'],
  edge: 'rgba(110,116,168,0.38)'   // 불안할 때 좁혀 오는 가장자리 색
};

let img = {}, bgG, edgeG, U = 1;
let blobs = [], cracks = [], stars = [], flakes = [], drifters = [], impacts = [];
let tension = 0, lastPress = -99, lastThink = 0, nextRandom = 6;
let beat = 0, nextBeat = 0, secondBeat = -1;

async function setup() {
  const [w, h] = fitSize();
  createCanvas(w, h);
  pixelDensity(1);   // 웹사이트: 고해상도 화면에서도 가볍게
  U = width / 960;
  imageMode(CENTER);
  const results = await Promise.allSettled(FILES.map(n => loadImage(n)));
  results.forEach((r, k) => {
    if (r.status === 'fulfilled') img[NUMS[k]] = makePart(r.value);
    else console.log('불러오지 못한 파일: ' + FILES[k]);
  });
  makeBackground();
  build();
}

// 웹사이트에서는 간판 안 화면 전체를 채움 (p5 에디터에서는 16:10으로 맞췄던 부분)
function fitSize() {
  return [Math.floor(windowWidth), Math.floor(windowHeight)];
}

// 레이어에서 실제로 그려진 부분만 잘라 쓰기 (설렘과 같은 방식)
function makePart(im) {
  const src = im.canvas || im.elt || im;
  const sw = 160, sh = Math.max(1, Math.round(160 * im.height / im.width));
  const c = document.createElement('canvas');
  c.width = sw; c.height = sh;
  const ctx = c.getContext('2d');
  ctx.drawImage(src, 0, 0, sw, sh);
  let x0 = 0, y0 = 0, x1 = sw, y1 = sh;
  try {
    const d = ctx.getImageData(0, 0, sw, sh).data;
    x0 = sw; y0 = sh; x1 = 0; y1 = 0;
    for (let y = 0; y < sh; y++) {
      for (let x = 0; x < sw; x++) {
        if (d[(y * sw + x) * 4 + 3] > 6) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
      }
    }
    if (x1 <= x0) { x0 = 0; y0 = 0; x1 = sw; y1 = sh; }
  } catch (e) {
    // 픽셀을 읽을 수 없으면 레이어 전체를 사용
  }
  const kx = im.width / sw, ky = im.height / sh;
  return { img: im, sx: x0 * kx, sy: y0 * ky, sw: (x1 - x0 + 1) * kx, sh: (y1 - y0 + 1) * ky };
}

function makeBackground() {
  bgG = createGraphics(width, height);
  let ctx = bgG.drawingContext;
  const g = ctx.createLinearGradient(0, 0, 0, height);
  g.addColorStop(0, P.bgTop); g.addColorStop(1, P.bgBottom);
  ctx.fillStyle = g; ctx.fillRect(0, 0, width, height);
  const s = 512;
  edgeG = createGraphics(s, s);
  ctx = edgeG.drawingContext;
  const e = ctx.createRadialGradient(s / 2, s / 2, s * 0.12, s / 2, s / 2, s * 0.5);
  const clear = P.edge.replace(/[\d.]+\)$/, '0)');
  e.addColorStop(0, clear);
  e.addColorStop(0.35, clear);
  e.addColorStop(0.8, P.edge);
  e.addColorStop(1, P.edge);
  ctx.fillStyle = e; ctx.fillRect(0, 0, s, s);
}

function build() {
  blobs = []; cracks = []; stars = []; flakes = []; drifters = []; impacts = [];
  for (let i = 0; i < 6; i++) {
    blobs.push({
      x: random(width), y: random(height), r: random(0.35, 0.7) * width,
      col: P.hazeColors[i % P.hazeColors.length], seed: random(1000)
    });
  }
  const pool = [3, 3, 7, 8, 1, 6, 3, 7, 8];
  for (let i = 0; i < P.driftCount; i++) {
    const n = pool[i % pool.length];
    if (!img[n]) continue;
    drifters.push({
      part: img[n], x: random(width), y: random(height),
      size: random(22, 60) * U, ang: random(TWO_PI), spin: random(-0.004, 0.004),
      seed: random(1000), next: random(1, 6), jolt: 0
    });
  }
}

// ── 금 만들기 ─────────────────────────────
// 금 하나 = 곧은 쐐기 (시작은 두껍고 끝은 뾰족) — 충격점에서 사방으로 + 그 사이를 곧게 잇는 금
function addCrack(x, y, ang, max, w, gen, auto, cols) {
  const c = {
    x, y, ang, len: 0, max, w, gen, auto, a: 0, seed: random(1000),
    colA: cols ? cols[0] : random(P.crackCols), colB: cols ? cols[1] : random(P.crackCols.slice(2)),
    side: random(0.15, 0.5),                         // 쐐기의 비대칭 (그래픽의 파편처럼 한쪽으로 치우침)
    forks: [], flakeAt: random(30, 70) * U
  };
  // 곁가지가 갈라질 지점들
  if (gen < 2) {
    const nb = floor(random(P.branch * (gen === 0 ? 1 : 0.5) + 0.5));
    for (let i = 0; i < nb; i++) {
      c.forks.push(random(0.25, 0.8) * max);
    }
  }
  cracks.push(c);
  return c;
}

function impact(x, y, kind) {
  // kind: 'big' 누른 자리 · 'echo' 곱씹을 때 번지는 자리 · 'tiny' 아무 이유 없이
  const big = kind === 'big';
  const sz = P.starSize * U * (big ? random(0.8, 1.15) : kind === 'echo' ? random(0.35, 0.55) : random(0.2, 0.3));
  stars.push(makeStar(x, y, sz, big));
  const k = big ? floor(random(6, 10)) : kind === 'echo' ? floor(random(4, 7)) : 3;
  const scale = big ? 1 : kind === 'echo' ? 0.55 : 0.25;
  const base = random(TWO_PI);
  const im = { x, y, rays: [], ringR: random(30, 46) * U, ringGap: random(34, 60) * U, auto: kind === 'tiny' };
  for (let i = 0; i < k; i++) {
    const ang = base + TWO_PI * i / k + random(-0.3, 0.3);
    im.rays.push(addCrack(x, y, ang, P.reach * U * random(0.55, 1.35) * scale, P.crackWidth * U * scale * random(0.7, 1.2), 0, im.auto));
  }
  impacts.push(im);
  if (impacts.length > 30) impacts.shift();
}

function growCracks(dt, holding) {
  const n0 = cracks.length;
  for (let i = 0; i < n0; i++) {
    const c = cracks[i];
    if (c.len >= c.max) continue;
    if (!holding && !c.auto) continue;               // 손을 떼면 번지기를 멈춤
    const mv = P.growSpeed * U * dt * (1 + tension) * (c.gen === 0 ? 1 : 1.3) * (c.auto ? 0.3 : 1);
    const before = c.len;
    c.len = min(c.max, c.len + mv);
    // 곁가지: 지나간 지점에서 곧게 갈라짐
    for (const f of c.forks) {
      if (before < f && c.len >= f) {
        const fx = c.x + cos(c.ang) * f, fy = c.y + sin(c.ang) * f;
        const wAt = c.w * (1 - f / c.max);
        addCrack(fx, fy, c.ang + random([-1, 1]) * random(0.35, 0.8), (c.max - f) * random(0.4, 0.8), max(1.2 * U, wAt * 0.8), c.gen + 1, c.auto, [c.colB, random(P.crackCols)]);
      }
    }
    // 파편이 떨어져 나감
    if (c.len >= c.flakeAt) {
      if (random() < P.flake * 3) spawnFlake(c.x + cos(c.ang) * c.len, c.y + sin(c.ang) * c.len);
      c.flakeAt += random(30, 70) * U;
    }
  }
  // 곧은 금 사이를 잇는 금 (거미줄처럼, 하지만 곧게)
  for (const im of impacts) {
    if (!holding && !im.auto) continue;
    const n = im.rays.length;
    let ok = true;
    for (const r of im.rays) {
      if (r.len < im.ringR && r.len < r.max) ok = false;
    }
    if (!ok || im.ringR > 280 * U) continue;
    for (let i = 0; i < n; i++) {
      const a = im.rays[i], b = im.rays[(i + 1) % n];
      if (a.len < im.ringR || b.len < im.ringR || random() < 0.3) continue;
      const r1 = im.ringR * random(0.8, 1.15), r2 = im.ringR * random(0.8, 1.15);
      const x1 = im.x + cos(a.ang) * r1, y1 = im.y + sin(a.ang) * r1;
      const x2 = im.x + cos(b.ang) * r2, y2 = im.y + sin(b.ang) * r2;
      const d = dist(x1, y1, x2, y2);
      // 어느 쪽에서 출발할지도 제멋대로
      if (random() < 0.5) addCrack(x1, y1, atan2(y2 - y1, x2 - x1), d, random(1.2, 2.2) * U, 3, im.auto, [P.crackCols[2], P.crackCols[3]]);
      else addCrack(x2, y2, atan2(y1 - y2, x1 - x2), d, random(1.2, 2.2) * U, 3, im.auto, [P.crackCols[2], P.crackCols[1]]);
    }
    im.ringR += im.ringGap * random(0.8, 1.3);
  }
  while (cracks.length > 700) {
    cracks.shift();
  }
}

// 쐐기 그리기: 시작은 두껍고 끝은 뾰족, 시작색 → 끝색 그라데이션, 한쪽 모서리에 하얀 빛
function drawCrack(c, ox, oy, alpha) {
  if (c.len < 1) return;
  const ctx = drawingContext;
  const x0 = c.x + ox, y0 = c.y + oy;
  const ex = x0 + cos(c.ang) * c.len, ey = y0 + sin(c.ang) * c.len;
  const k = c.len / c.max;                          // 자라는 중엔 끝이 덜 뾰족
  const wEnd = c.w * (1 - k) * 0.25;
  const nx = -sin(c.ang), ny = cos(c.ang);
  const wa = c.w * (1 - c.side), wb = c.w * c.side;  // 비대칭 쐐기
  const g = ctx.createLinearGradient(x0, y0, ex, ey);
  g.addColorStop(0, `rgba(${c.colA[0]},${c.colA[1]},${c.colA[2]},${0.95 * alpha})`);
  g.addColorStop(1, `rgba(${c.colB[0]},${c.colB[1]},${c.colB[2]},${0.55 * alpha})`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x0 + nx * wa, y0 + ny * wa);
  ctx.lineTo(ex + nx * wEnd, ey + ny * wEnd);
  ctx.lineTo(ex - nx * wEnd, ey - ny * wEnd);
  ctx.lineTo(x0 - nx * wb, y0 - ny * wb);
  ctx.closePath();
  ctx.fill();
  // 한쪽 모서리의 빛
  ctx.strokeStyle = `rgba(255,255,255,${0.7 * alpha})`;
  ctx.lineWidth = max(0.6, c.w * 0.18);
  ctx.beginPath();
  ctx.moveTo(x0 + nx * wa, y0 + ny * wa);
  ctx.lineTo(ex + nx * wEnd, ey + ny * wEnd);
  ctx.stroke();
}

// ── 충격점 별 — 불안 그래픽의 형태를 바탕으로 새로 그린 별 ──
// 가운데 오목한 부분까지 모두 딱 꺾이는 뾰족한 별, 가시 길이는 제각각 · 한두 개는 꼬리처럼 길게
// 가시 하나하나를 두 면(밝은 면 · 어두운 면)으로 나눠 접힌 파편처럼
function makeStar(x, y, size, big) {
  const n = floor(random(big ? 8 : 6, big ? 12 : 9));
  const tips = [], inner = [];
  const base = random(TWO_PI);
  const longOne = floor(random(n)), longTwo = random() < 0.5 ? (longOne + floor(n / 2)) % n : -1;
  for (let i = 0; i < n; i++) {
    const a = base + TWO_PI * i / n + random(-0.18, 0.18);
    let r = random(0.55, 1);
    if (i === longOne) r = random(1.7, 2.4);          // 꼬리처럼 긴 가시
    if (i === longTwo) r = random(1.3, 1.8);
    tips.push({ a, r });
  }
  for (let i = 0; i < n; i++) {
    const a1 = tips[i].a, a2 = tips[(i + 1) % n].a + (i === n - 1 ? TWO_PI : 0);
    inner.push({ a: (a1 + a2) / 2 + random(-0.08, 0.08), r: random(0.3, 0.42) });   // 가운데 몸통 (오목한 곳도 딱 꺾임)
  }
  const pal = P.crackCols;
  const colA = big ? random([pal[0], pal[0], pal[1]]) : random([pal[2], pal[3], pal[0]]);
  const colB = big ? random([pal[2], pal[3]]) : random([pal[1], pal[2]]);
  return { x, y, size, ang: random(TWO_PI), tips, inner, colA, colB, t0: millis() / 1000, a: 1, seed: random(1000) };
}

function drawStar(st, scl, ang, alpha) {
  const ctx = drawingContext;
  const R = st.size * 0.5 * scl, n = st.tips.length;
  const A = st.colA, B = st.colB;
  const light = [lerp(A[0], 255, 0.45), lerp(A[1], 255, 0.45), lerp(A[2], 255, 0.45)];
  push();
  translate(st.x, st.y);
  rotate(ang);
  for (let i = 0; i < n; i++) {
    const tp = st.tips[i], pv = st.inner[(i - 1 + n) % n], nx = st.inner[i];
    const tx = cos(tp.a) * tp.r * R, ty = sin(tp.a) * tp.r * R;
    const px = cos(pv.a) * pv.r * R, py = sin(pv.a) * pv.r * R;
    const qx = cos(nx.a) * nx.r * R, qy = sin(nx.a) * nx.r * R;
    // 가운데 → 가시 끝으로 갈수록 옅어지는 그라데이션 (원래 그래픽처럼 끝이 하얗게 사라짐)
    const g1 = ctx.createLinearGradient(0, 0, tx, ty);
    g1.addColorStop(0, `rgba(${A[0]},${A[1]},${A[2]},${0.95 * alpha})`);
    g1.addColorStop(1, `rgba(${B[0]},${B[1]},${B[2]},${0.2 * alpha})`);
    ctx.fillStyle = g1;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(px, py); ctx.lineTo(tx, ty); ctx.closePath(); ctx.fill();
    const g2 = ctx.createLinearGradient(0, 0, tx, ty);
    g2.addColorStop(0, `rgba(${light[0]},${light[1]},${light[2]},${0.95 * alpha})`);
    g2.addColorStop(1, `rgba(${B[0]},${B[1]},${B[2]},${0.15 * alpha})`);
    ctx.fillStyle = g2;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(tx, ty); ctx.lineTo(qx, qy); ctx.closePath(); ctx.fill();
  }
  pop();
}

function spawnFlake(x, y) {
  const n = random([3, 3, 7, 8, 1, 6]);
  if (!img[n]) return;
  flakes.push({
    part: img[n], x, y, vx: random(-0.6, 0.6) * U, vy: random(-0.5, 0.3) * U,
    size: random(14, 34) * U, ang: random(TWO_PI), spin: random(-0.06, 0.06), life: 1
  });
  if (flakes.length > 120) flakes.shift();
}

// 누를 때: 그 자리에 별이 박히며 금이 감
function mousePressed() {
  impact(mouseX, mouseY, 'big');
  lastPress = millis() / 1000; lastThink = lastPress;
  tension = min(1, tension + 0.25);
  beat = 1.2;
}

function drawBlobs(t) {
  const ctx = drawingContext;
  for (const b of blobs) {
    const x = b.x + (noise(b.seed, t * 0.05) - 0.5) * width * 0.5 + sin(t * 2.3 + b.seed) * 3 * U * tension;
    const y = b.y + (noise(b.seed + 50, t * 0.05) - 0.5) * height * 0.5;
    const r = b.r * (0.9 + 0.1 * sin(t * 0.4 + b.seed));
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, b.col);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
}

function draw() {
  if (bgG) image(bgG, width / 2, height / 2, width, height); else background(P.bgTop);
  const t = millis() / 1000, dt = min(deltaTime / 1000, 0.05);
  const holding = mouseIsPressed;

  // ─ 불안: 누르고 있는 동안 차오르고, 떼면 천천히 가라앉음
  if (holding) {
    tension = min(1, tension + dt * 0.35);
    lastPress = t;
    // 곱씹을수록 이미 난 금 끝에서 또 다른 금이 '쩍' 번짐
    if (t - lastThink > P.rethink * (1 - 0.5 * tension) && cracks.length) {
      const c = cracks[floor(random(cracks.length))];
      const ex = c.x + cos(c.ang) * c.len, ey = c.y + sin(c.ang) * c.len;
      if (c.len > 20 * U && ex > 0 && ex < width && ey > 0 && ey < height) {
        impact(ex, ey, 'echo');
        beat = max(beat, 0.8);
      }
      lastThink = t;
    }
  } else {
    tension = max(0, tension - dt / 7);
  }
  const T = tension;

  // ─ 아무 이유 없이 작은 금
  if (!holding && P.randomCrack > 0 && t > nextRandom) {
    impact(random(width * 0.1, width * 0.9), random(height * 0.1, height * 0.9), 'tiny');
    nextRandom = t + P.randomCrack * random(0.6, 1.5);
  }

  // ─ 심장 박동 (두근·두근)
  if (t > nextBeat) {
    beat = max(beat, 1); secondBeat = t + 0.2;
    nextBeat = t + lerp(P.beatSlow, P.beatFast, T) * random(0.75, 1.3);
  }
  if (secondBeat > 0 && t > secondBeat) { beat = max(beat, 0.7); secondBeat = -1; }
  beat *= 0.86;

  growCracks(dt, holding);

  // 1) 꿈 안개 (흔들리지 않는 바탕)
  push();
  drawBlobs(t);
  pop();

  // 화면 떨림 — 불안할수록, 박동에 맞춰
  push();
  const sh = P.shake * U * (T * T + beat * 0.25 * T);
  translate((noise(t * 13) - 0.5) * 2 * sh, (noise(50 + t * 13) - 0.5) * 2 * sh);

  // 2) 평소 천천히 떨어지는 파편 (가끔 움찔)
  for (const d of drifters) {
    if (t > d.next) { d.jolt = 1; d.next = t + random(2, 7) / (1 + 2 * T); }
    d.jolt *= 0.88;
    d.x += (noise(d.seed, t * 0.1) - 0.5) * 0.5 * U + (noise(d.seed + 3, t * 20) - 0.5) * 6 * U * d.jolt;
    d.y += 0.18 * U * (1 + T);
    d.ang += d.spin + (noise(d.seed + 9, t * 20) - 0.5) * 0.15 * d.jolt;
    if (d.y > height + d.size) { d.y = -d.size; d.x = random(width); }
    tint(255, 170);
    drawPart(d.part, d.x, d.y, d.size, d.ang);
  }

  // 3) 금 — 아물기 / 삐걱임
  const healing = !holding && t - lastPress > P.healDelay;
  const cr = P.creak * U;
  for (let i = cracks.length - 1; i >= 0; i--) {
    const c = cracks[i];
    if (healing) c.a -= dt / P.heal; else c.a = min(1, c.a + dt * 8);
    if (c.a <= 0 && healing) { cracks.splice(i, 1); continue; }
    // 커서 근처의 금은 삐걱이며 떨림
    const mx = c.x + cos(c.ang) * c.len * 0.5 - mouseX, my = c.y + sin(c.ang) * c.len * 0.5 - mouseY;
    const near = max(0, 1 - sqrt(mx * mx + my * my) / max(cr, c.len * 0.5));
    const j = (near * 3 + T * 1.2) * U;
    const ox = (noise(c.seed, t * 18) - 0.5) * 2 * j, oy = (noise(c.seed + 5, t * 18) - 0.5) * 2 * j;
    drawCrack(c, ox, oy, constrain(c.a, 0, 1));
  }

  // 4) 박힌 별 (충격점) — 박힐 때 '쩍' 하고 튀었다 자리 잡음, 아물 때 함께 옅어짐
  for (let i = stars.length - 1; i >= 0; i--) {
    const st = stars[i], k = t - st.t0;
    if (healing) st.a -= dt / P.heal;
    if (st.a <= 0) { stars.splice(i, 1); continue; }
    const pop = k < 0.25 ? 1 + 0.35 * sin(k / 0.25 * PI) : 1;
    const jr = (noise(st.seed, t * 15) - 0.5) * 0.06 * (0.3 + T);
    drawStar(st, pop * (1 + 0.04 * beat * T), st.ang + jr, constrain(st.a, 0, 1));
  }

  // 5) 떨어져 나가는 파편
  for (let i = flakes.length - 1; i >= 0; i--) {
    const f = flakes[i];
    f.vy += 0.06 * U; f.vx *= 0.98; f.vy *= 0.98;
    f.x += f.vx; f.y += f.vy; f.ang += f.spin;
    f.life -= dt / 3.5;
    if (f.life <= 0 || f.y > height + 40) { flakes.splice(i, 1); continue; }
    tint(255, 220 * min(1, f.life * 2));
    drawPart(f.part, f.x, f.y, f.size, f.ang);
  }
  pop();

  // 6) 불안할수록 좁혀 오는 가장자리 (박동에 맞춰 움찔)
  if (T > 0.01 && edgeG) {
    const es = lerp(width * 2.6, width * 1.45, T) * (1 - 0.03 * beat);
    tint(255, 255 * min(1, T * 1.3));
    image(edgeG, width / 2, height / 2, es, es);
  }
  noTint();
}

// size = 그래픽의 긴 쪽 길이
function drawPart(p, x, y, size, ang) {
  if (!p) return;
  const k = size / max(p.sw, p.sh), w = p.sw * k, h = p.sh * k;
  push();
  translate(x, y);
  rotate(ang);
  image(p.img, 0, 0, w, h, p.sx, p.sy, p.sw, p.sh);
  pop();
}

function keyPressed() {
  if (key === 's' || key === 'S') {
    saveCanvas('몽표_불안', 'png');
  }
}

function windowResized() {
  const [w, h] = fitSize();
  resizeCanvas(w, h);
  U = width / 960;
  makeBackground();
  build();
}
