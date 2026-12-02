// noprotect
// ─────────────────────────────────────────────────────────────
// 몽표 夢標 · 간판 안 감정 그래픽 인터랙션 — 02 즐거움 (토요일의 놀이공원)
// 형태소 = 원 · 리듬 연산 = 잔상 · 응용 연산 = 뾰족하게
//   · 별과 복숭아빛 원, 작은 방울들이 화면 곳곳에 흩어져 둥실 떠다님 (설렘처럼)
//     — 뒤에는 아주 크고 연한 반투명 원들이 천천히 흘러감
//   · 아무 데나 누르면 그 자리에서 '팡!' — 화면 전체로 크게 터짐
//     · 별 모양 빛이 겹겹이 화면 끝까지 퍼져 나가고
//     · 떠다니던 것들이 '뿅' 커졌다 작아지며 사방으로 통통 튕겨 나가고, 화면 가장자리에 부딪혀 되튐 (짧은 잔상)
//     · 새 별과 방울이 폭죽처럼 흩뿌려졌다가 포물선을 그리며 톡톡 떨어져 사라짐
//     · 금방 다시 둥실 떠다님 — 연달아 누르면 점점 더 크게
//   · 따뜻한 색만 씀 (보라·파랑 방울은 쓰지 않음)
// 그래픽은 일러스트에서 내보낸 PNG 그대로 사용 (새로 그리지 않음)
// 화면 비율 16:10 (와이어프레임 960×600) · p5.js 2.x용
// ─────────────────────────────────────────────────────────────

// ① 파일 — 코드에 이름을 그대로 적어야 웹 에디터가 업로드 파일과 연결함
//    (04 06 07 08 09 10 11 12 13 14 15 는 보라·파랑 기가 있어 쓰지 않음 — 올려 두기만 해도 괜찮아요)
const FILES = [
  'jeulgeoum_01.png', 'jeulgeoum_02.png', 'jeulgeoum_03.png', 'jeulgeoum_04.png',
  'jeulgeoum_05.png', 'jeulgeoum_08.png', 'jeulgeoum_09.png', 'jeulgeoum_11.png',
  'jeulgeoum_12.png', 'jeulgeoum_13.png', 'jeulgeoum_16.png'
];
const NUMS = [1, 2, 3, 4, 5, 8, 9, 11, 12, 13, 16];   // ↑ FILES 순서대로의 파일 번호
// 01 크림 원 · 02 복숭아 별 · 03 복숭아 방울 · 04 진주빛 원 · 05 분홍 원 · 08 하늘 방울(아주 조금)
// 09 분홍 라일락 원 · 11 분홍 방울 · 12 연보라 원 · 13 자줏빛 진주 · 16 복숭아 원

// ② 조절값
const P = {
  ratio: 16 / 10,     // 화면 비율 (와이어프레임 1330×900)
  // 떠다니는 것들 (파일 번호 · 개수 · 크기 범위 px, 960 기준)
  cast: [
    { n: 2,  count: 4, min: 90,  max: 170 },   // 별
    { n: 16, count: 3, min: 110, max: 190 },   // 복숭아 원
    { n: 1,  count: 2, min: 140, max: 220 },   // 크림 원
    { n: 3,  count: 8, min: 26,  max: 70 },   // 복숭아 방울
    { n: 5,  count: 3, min: 26,  max: 60 },   // 분홍 원 (늘어나면 보랏빛이 돌아 조금만)
    { n: 16, count: 5, min: 22,  max: 50 }    // 작은 복숭아 원
  ],
  drift: 0.28,        // 떠다니는 속도
  spin: 0.003,        // 천천히 도는 정도
  // 뒤에 흐르는 아주 크고 연한 원
  hazeCount: 5,       // 개수
  hazeAlpha: 50,      // 진하기 (0~255)
  // 팡!
  blast: 30,          // 튕겨 나가는 세기 (클수록 멀리)
  blastReach: 1.3,    // 터짐이 닿는 범위 (화면 폭 대비) — 1 이상이면 화면 전체
  waves: 5,           // 퍼져 나가는 별 빛 겹 수
  waveGap: 0.05,      // 겹 사이 간격 (초)
  waveLife: 0.65,     // 빛이 퍼지며 사라지는 시간 (초) — 짧을수록 경쾌
  waveSize: 1.6,      // 빛이 퍼지는 크기 (화면 폭 대비)
  confetti: 28,       // 새로 흩뿌려지는 별·방울 수
  boing: 0.45,        // 터질 때 '뿅' 커지는 정도
  trail: 3,           // 잔상 개수
  settle: 0.94,       // 튕겨 나간 뒤 가라앉는 정도 (클수록 오래 날아감)
  bounce: 0.8,        // 화면 가장자리에서 되튀는 정도
  // 배경
  bgInner: '#FFF8F1',
  bgOuter: '#FBEBDD'
};

let img = {}, bgG, U = 1;
let items = [], hazes = [], waves = [], confetti = [], flashes = [];
let combo = 0, lastPop = -9;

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

// 레이어에서 실제로 그려진 부분만 잘라 쓰기 위해 범위(bbox)를 계산 (설렘과 같은 방식)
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
        if (d[(y * sw + x) * 4 + 3] > 12) {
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
  const fx = im.width / sw, fy = im.height / sh;
  return { img: im, sx: x0 * fx, sy: y0 * fy, sw: (x1 - x0 + 1) * fx, sh: (y1 - y0 + 1) * fy };
}

function makeBackground() {
  bgG = createGraphics(width, height);
  const ctx = bgG.drawingContext;
  const g = ctx.createRadialGradient(width / 2, height * 0.45, 10, width / 2, height / 2, max(width, height) * 0.7);
  g.addColorStop(0, P.bgInner); g.addColorStop(1, P.bgOuter);
  ctx.fillStyle = g; ctx.fillRect(0, 0, width, height);
}

// 화면 곳곳에 흩어 놓기 (큰 것이 뒤로)
function build() {
  items = []; hazes = []; waves = []; confetti = []; flashes = [];
  for (const c of P.cast) {
    if (!img[c.n]) continue;
    for (let i = 0; i < c.count; i++) {
      items.push({
        part: img[c.n], star: c.n === 2,
        x: random(width), y: random(height), vx: 0, vy: 0,
        size: random(c.min, c.max) * U, ang: random(TWO_PI), spin: random(-1, 1) * P.spin,
        seed: random(1000), alpha: c.n === 1 ? 150 : random(190, 240), hist: []
      });
    }
  }
  items.sort((a, b) => b.size - a.size);
  const big = [1, 16, 5, 1, 16];
  for (let i = 0; i < P.hazeCount; i++) {
    hazes.push({ part: img[big[i % big.length]], x: random(width), y: random(height), size: random(0.5, 1.0) * width, seed: random(1000) });
  }
}

// 팡!
function mousePressed() {
  const t = millis() / 1000;
  combo = t - lastPop < 0.7 ? min(combo + 1, 5) : 0;           // 연달아 누르면 점점 더 크게
  lastPop = t;
  const power = 1 + combo * 0.3;
  const x = mouseX, y = mouseY;

  // 별 모양 빛이 겹겹이 화면 끝까지
  for (let i = 0; i < P.waves; i++) {
    waves.push({ x, y, t0: t + i * P.waveGap, ang: random(TWO_PI), power });
  }
  // 터진 자리에 따뜻한 빛이 확 번짐
  flashes.push({ x, y, t0: t, power });

  // 떠다니던 것들이 모두 사방으로 튕겨 나감
  const R = P.blastReach * width;
  for (const it of items) {
    const dx = it.x - x, dy = it.y - y, d = max(10 * U, sqrt(dx * dx + dy * dy));
    if (d > R) continue;
    const k = (1 - d / R) * 0.7 + 0.3;
    const f = P.blast * U * power * k * (it.size > 120 * U ? 0.6 : 1);
    it.vx += dx / d * f; it.vy += dy / d * f;
    it.spinKick = random(-0.25, 0.25) * power;
    it.boing = 1;
  }

  // 새 별·방울이 화면 가장자리까지 흩뿌려짐 — 원래 그래픽처럼 크기·색이 제각각
  //   따뜻한 색 위주 (복숭아·크림·분홍·진주·자줏빛), 하늘색은 아주 가끔 작게
  const pool = [2, 2, 2, 3, 3, 16, 16, 1, 5, 5, 4, 9, 9, 11, 11, 12, 13, 13, 8].filter(n => img[n]);
  for (let i = 0; i < round(P.confetti * power); i++) {
    const n = random(pool), a = random(TWO_PI);
    const sp = random(10, 30) * U * power;
    // 크기: 아주 작은 방울 · 중간 · 가끔 큼직한 원
    const r = random();
    let size = r < 0.45 ? random(8, 22) : r < 0.88 ? random(24, 60) : random(70, 130);
    if (n === 2) size = random(26, 90);                  // 별
    if (n === 8) size = random(8, 20);                   // 하늘색은 작게만
    confetti.push({
      part: img[n], star: n === 2, x, y, vx: cos(a) * sp * (size > 70 ? 0.6 : 1), vy: sin(a) * sp * (size > 70 ? 0.6 : 1),
      size: size * U, big: size > 70,
      ang: random(TWO_PI), spin: random(-0.3, 0.3), life: 1, hist: []
    });
  }
  while (confetti.length > 140) {
    confetti.shift();
  }
}

function draw() {
  if (bgG) image(bgG, width / 2, height / 2, width, height); else background(P.bgOuter);
  if (!items.length) return;
  const t = millis() / 1000;

  // 1) 뒤에 흐르는 아주 크고 연한 원
  for (const h of hazes) {
    h.x += (noise(h.seed, t * 0.05) - 0.5) * 0.5 * U;
    h.y += (noise(h.seed + 30, t * 0.05) - 0.5) * 0.5 * U;
    if (h.x < -h.size / 2) h.x = width + h.size / 2; else if (h.x > width + h.size / 2) h.x = -h.size / 2;
    if (h.y < -h.size / 2) h.y = height + h.size / 2; else if (h.y > height + h.size / 2) h.y = -h.size / 2;
    tint(255, P.hazeAlpha * (0.7 + 0.3 * sin(t * 0.3 + h.seed)));
    drawPart(h.part, h.x, h.y, h.size, 0, 1, 0);
  }

  // 2) 터진 자리의 따뜻한 빛
  for (let i = flashes.length - 1; i >= 0; i--) {
    const f = flashes[i], k = (t - f.t0) / 0.45;
    if (k >= 1) { flashes.splice(i, 1); continue; }
    tint(255, 200 * (1 - k));
    drawPart(img[16] || img[1], f.x, f.y, width * (0.15 + 0.8 * (1 - (1 - k) * (1 - k))) * min(f.power, 1.5), 0, 1, 0);
  }

  // 3) 별 모양 빛이 겹겹이 퍼짐 (잔상)
  for (let i = waves.length - 1; i >= 0; i--) {
    const w = waves[i], k = (t - w.t0) / P.waveLife;
    if (k < 0) continue;
    if (k >= 1) { waves.splice(i, 1); continue; }
    const e = 1 - (1 - k) * (1 - k) * (1 - k);
    tint(255, 130 * (1 - k));
    drawPart(img[2], w.x, w.y, width * P.waveSize * e * (0.8 + 0.2 * w.power), w.ang + k * 0.6, 1, 0);
  }

  // 4) 떠다니는 것들: 평소엔 둥실, 터지면 뿅 커지며 통통 튕겨 나가고 짧은 잔상을 그림
  for (const it of items) {
    const a = noise(it.seed, t * 0.06) * TWO_PI * 2;
    it.vx = it.vx * P.settle + cos(a) * P.drift * U * (1 - P.settle);
    it.vy = it.vy * P.settle + (sin(a) * P.drift - 0.05) * U * (1 - P.settle);
    it.x += it.vx + cos(a) * P.drift * U * 0.6;
    it.y += it.vy + sin(a) * P.drift * U * 0.6 + sin(t * 0.8 + it.seed) * 0.15 * U;
    it.spinKick = (it.spinKick || 0) * 0.96;
    it.ang += it.spin + it.spinKick;
    // 빠르게 튕겨 나갈 땐 화면 가장자리에 부딪혀 되튀고, 천천히 떠다닐 땐 반대편에서 다시 나타남
    const m = it.size * 0.5, fast = abs(it.vx) + abs(it.vy) > 3 * U;
    if (fast) {
      if (it.x < m) { it.x = m; it.vx = abs(it.vx) * P.bounce; }
      if (it.x > width - m) { it.x = width - m; it.vx = -abs(it.vx) * P.bounce; }
      if (it.y < m) { it.y = m; it.vy = abs(it.vy) * P.bounce; }
      if (it.y > height - m) { it.y = height - m; it.vy = -abs(it.vy) * P.bounce; }
    } else {
      if (it.x < -m) it.x = width + m; else if (it.x > width + m) it.x = -m;
      if (it.y < -m) it.y = height + m; else if (it.y > height + m) it.y = -m;
    }
    it.boing = (it.boing || 0) * 0.9;
    drawMover(it, it.alpha, 1 + P.boing * it.boing * sin((1 - it.boing) * PI * 3 + 1.2));
  }

  // 5) 흩뿌려진 새 별·방울
  for (let i = confetti.length - 1; i >= 0; i--) {
    const c = confetti[i];
    c.vx *= 0.95; c.vy = c.vy * 0.95 + 0.32 * U;           // 포물선을 그리며 톡톡 떨어짐
    c.x += c.vx; c.y += c.vy; c.ang += c.spin;
    if (c.y > height - c.size * 0.5 && c.vy > 0) { c.y = height - c.size * 0.5; c.vy *= -0.55; }
    c.life -= 0.016;
    if (c.life <= 0) { confetti.splice(i, 1); continue; }
    drawMover(c, (c.big ? 170 : 240) * min(1, c.life * 1.8), 1);   // 큼직한 원은 살짝 투명하게
  }
  noTint();
}

// 움직이는 것 그리기: 모양은 그대로(왜곡 없이) · 빠르게 움직일 때만 뒤로 짧은 잔상
function drawMover(o, alpha, pop) {
  const sp = sqrt(o.vx * o.vx + o.vy * o.vy) / U;
  if (sp > 3) {
    o.hist.unshift({ x: o.x, y: o.y });
    if (o.hist.length > P.trail + 1) o.hist.pop();
  } else if (o.hist.length) {
    o.hist.pop();
  }
  for (let k = o.hist.length - 1; k >= 1; k--) {
    tint(255, alpha * 0.4 * (1 - k / (P.trail + 1)));
    drawPart(o.part, o.hist[k].x, o.hist[k].y, o.size * pop * (1 - k * 0.08), o.ang, 1, 0);
  }
  tint(255, alpha);
  drawPart(o.part, o.x, o.y, o.size * pop, o.ang, 1, 0);
}

// s: 1보다 크면 dir 방향으로 길게 늘이고 옆으로 눌러 뾰족하게
function drawPart(p, x, y, size, ang, s, dir) {
  if (!p) return;
  const k = size / max(p.sw, p.sh), w = p.sw * k, h = p.sh * k;   // size = 그래픽의 긴 쪽 길이
  push();
  translate(x, y);
  if (s !== 1) {
    rotate(dir);
    scale(s, 1 / sqrt(s));
    rotate(-dir);
  }
  rotate(ang);
  image(p.img, 0, 0, w, h, p.sx, p.sy, p.sw, p.sh);
  pop();
}

function keyPressed() {
  if (key === 's' || key === 'S') {
    saveCanvas('몽표_즐거움', 'png');
  }
}

function windowResized() {
  const [w, h] = fitSize();
  resizeCanvas(w, h);
  U = width / 960;
  makeBackground();
  build();
}
