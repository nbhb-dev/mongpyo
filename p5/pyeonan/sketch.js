// noprotect
// ─────────────────────────────────────────────────────────────
// 몽표 夢標 · 간판 안 감정 그래픽 인터랙션 — 편안함
//   '편안함 = 힘을 빼고 내려놓는 것'
//   · 빛 방울들이 아주 천천히, 편안하게 부유함 (흔들림 없이)
//   · 커서는 배경의 큰 원처럼 연한 반투명 원 — 천천히 커서를 따라옴
//   · 커서로 방울을 살랑살랑 쓰다듬으면, 그 방울이 힘을 빼고 아주아주 천천히 아래로 가라앉음
//     · 많이 어루만질수록 아래에서 따뜻한 빛이 천천히 차오름
//   · 가라앉은 방울은 아주 오래 그대로 쉬다가, 한참 뒤에야 천천히 다시 떠오름
// 그래픽은 일러스트에서 내보낸 PNG 그대로 사용 (새로 그리지 않음)
// 화면 비율 16:10 (와이어프레임 960×600) · p5.js 2.x용
// ─────────────────────────────────────────────────────────────

// ① 파일 — 코드에 이름을 그대로 적어야 웹 에디터가 업로드 파일과 연결함
const FILES = [
  'pyeonan_01.png', 'pyeonan_02.png', 'pyeonan_03.png', 'pyeonan_04.png',
  'pyeonan_05.png', 'pyeonan_06.png', 'pyeonan_07.png', 'pyeonan_08.png'
];
const NUMS = [1, 2, 3, 4, 5, 6, 7, 8];   // ↑ FILES 순서대로의 파일 번호
// 01 큰 복숭아빛 원 · 02 큰 연분홍 원 · 03 분홍보라 방울 · 04 주홍 방울
// 05 회청 방울 · 06 파랑 방울 · 07 복숭아 방울 · 08 크림 방울

// ② 조절값
const P = {
  ratio: 16 / 10,
  // 떠다니는 방울 (파일 번호 · 개수 · 크기 범위 px, 960 기준)
  cast: [
    { n: 7, count: 7, min: 34, max: 110 },
    { n: 4, count: 4, min: 30, max: 90 },
    { n: 8, count: 5, min: 34, max: 100 },
    { n: 3, count: 5, min: 30, max: 95 },
    { n: 5, count: 3, min: 28, max: 80 },
    { n: 6, count: 2, min: 26, max: 70 }    // 파랑은 조금만
  ],
  drift: 0.12,        // 떠다니는 속도 (작을수록 느긋)
  // 커서 (배경의 큰 원 같은 연한 반투명 원)
  cursorSize: 230,    // 크기 (px, 960 기준)
  cursorAlpha: 150,   // 진하기 (0~255)
  cursorFollow: 0.18, // 커서를 따라오는 부드러움 (작을수록 느긋하게 따라옴)
  warmth: true,       // 지나간 자리에 옅은 온기 남기기
  warmthLife: 2.5,    // 온기가 남는 시간 (초)
  // 쓰다듬기
  stroke: 1,          // 쓰다듬을 때 편안해지는 정도 (클수록 몇 번만 쓸어도 가라앉음)
  sinkTime: 6,        // 가라앉는 느긋함 (초) — 클수록 더 천천히 가라앉음
  restHold: 40,       // 가라앉은 뒤 그대로 쉬는 시간 (초)
  forget: 150,        // 그 뒤 다시 떠오르기까지 걸리는 시간 (초) — 0이면 계속 누워 있음
  // 가라앉았을 때
  restTop: 0.45,      // 눕는 높이 범위 (화면 높이 대비, 위)
  restBottom: 0.9,    //                            (아래)
  slowDown: 0.3,      // 가라앉은 방울의 움직임 속도 (1 = 그대로)
  inhale: 4,          // 들숨 (초)
  exhale: 6,          // 날숨 (초)
  breathScale: 0.04,  // 숨 쉴 때 커지는 정도 (0이면 숨 쉬지 않음)
  glow: 170,          // 아래에서 차오르는 빛 진하기 (0~255)
  // 배경 (그래픽보다 밝게)
  hazeCount: 4,
  hazeAlpha: 140,
  bgInner: '#FFFDFA',
  bgOuter: '#FAF3EE'
};

let img = {}, bgG, U = 1;
let items = [], hazes = [], warms = [];
let clock = 0, lastWarm = 0, calmAll = 0;
let px = -1, py = -1, mvx = 0, mvy = 0;
let cx = -1, cy = -1, cA = 0;   // 커서 원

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
  const ctx = bgG.drawingContext;
  const g = ctx.createRadialGradient(width / 2, height * 0.42, 10, width / 2, height / 2, max(width, height) * 0.72);
  g.addColorStop(0, P.bgInner); g.addColorStop(1, P.bgOuter);
  ctx.fillStyle = g; ctx.fillRect(0, 0, width, height);
}

function build() {
  items = []; hazes = []; warms = [];
  for (const c of P.cast) {
    if (!img[c.n]) continue;
    for (let i = 0; i < c.count; i++) {
      const z = random(0.35, 1);                       // 깊이: 1 = 가까움
      items.push({
        part: img[c.n], z,
        x: random(width), y: random(height * 0.08, height * 0.75),
        size: lerp(c.min, c.max, z) * U * random(0.85, 1.1),
        ang: random(TWO_PI), spin: random(-1, 1) * 0.0015,
        seed: random(1000), alpha: lerp(130, 235, z) * (c.n === 6 ? 0.75 : 1),
        calm: 0, touch: 0, lastTouch: -99,
        // 가라앉았을 때 눕는 높이: 가까운 것일수록 아래 (잔잔한 물 위를 비스듬히 내려다보듯)
        rest: lerp(P.restTop, P.restBottom, z) + random(-0.04, 0.04)
      });
    }
  }
  items.sort((a, b) => a.z - b.z);                     // 먼 것부터 그림
  const big = [1, 2, 1, 2];
  for (let i = 0; i < P.hazeCount; i++) {
    hazes.push({
      part: img[big[i % big.length]],
      x: random(width), y: random(height),
      size: random(0.55, 1.0) * width, seed: random(1000)
    });
  }
}

// 숨: 0(내쉼) → 1(들이쉼)
function breathLevel(t) {
  const cyc = P.inhale + P.exhale, s = t % cyc;
  if (s < P.inhale) return ease(s / P.inhale);
  return 1 - ease((s - P.inhale) / P.exhale);
}
function ease(k) { return 0.5 - 0.5 * cos(PI * k); }

function draw() {
  if (bgG) image(bgG, width / 2, height / 2, width, height); else background(P.bgOuter);
  if (!items.length) return;
  const rt = millis() / 1000, dt = min(deltaTime / 1000, 0.05);

  // ─ 커서
  const inside = mouseX > 0 && mouseX < width && mouseY > 0 && mouseY < height;
  if (px < 0) { px = width / 2; py = height / 2; cx = px; cy = py; }
  const dmx = inside ? mouseX - px : 0, dmy = inside ? mouseY - py : 0;
  mvx = lerp(mvx, dmx, 0.3); mvy = lerp(mvy, dmy, 0.3);
  if (inside) { px = mouseX; py = mouseY; }
  cx = lerp(cx, px, P.cursorFollow); cy = lerp(cy, py, P.cursorFollow);
  cA = lerp(cA, inside ? 1 : 0, 0.08);
  const sp = sqrt(mvx * mvx + mvy * mvy);
  const cR = P.cursorSize * U * 0.5;

  // 전체가 얼마나 편안해졌는지 (가라앉은 방울의 평균)
  let sum = 0;
  for (const it of items) {
    sum += it.calm;
  }
  calmAll = lerp(calmAll, sum / items.length, 0.02);
  const pace = lerp(1, P.slowDown, calmAll);
  clock += dt * pace;
  const t = clock;
  const b = breathLevel(rt);                           // 숨 (가라앉은 방울만 따라 쉼)

  // 지나간 자리의 옅은 온기
  if (P.warmth && inside && sp > 1.5 * U && rt - lastWarm > 0.1) {
    warms.push({ x: cx, y: cy, t0: rt, s: random(0.9, 1.2) });
    lastWarm = rt;
    if (warms.length > 30) warms.shift();
  }

  // 1) 뒤에 흐르는 크고 연한 원
  for (const h of hazes) {
    h.x += (noise(h.seed, t * 0.04) - 0.5) * 0.45 * U * pace;
    h.y += (noise(h.seed + 40, t * 0.04) - 0.5) * 0.45 * U * pace;
    if (h.x < -h.size / 2) h.x = width + h.size / 2; else if (h.x > width + h.size / 2) h.x = -h.size / 2;
    if (h.y < -h.size / 2) h.y = height + h.size / 2; else if (h.y > height + h.size / 2) h.y = -h.size / 2;
    tint(255, P.hazeAlpha * (0.75 + 0.25 * sin(t * 0.25 + h.seed)));
    drawPart(h.part, h.x, h.y, h.size, 0);
  }

  // 2) 아래에서 차오르는 따뜻한 빛 (많이 어루만질수록 · 숨과 함께)
  const gl = ease(constrain(calmAll * 1.4, 0, 1)), gb = b * gl;
  if (gl > 0.01) {
    if (img[1]) {
      tint(255, P.glow * gl * (0.65 + 0.35 * gb));
      drawPart(img[1], width * 0.5, height * (1.35 - 0.12 * gl), width * (1.6 + 0.12 * gb), 0);
    }
    if (img[7]) {
      tint(255, 90 * gl * (0.5 + 0.5 * gb));
      drawPart(img[7], width * 0.5, height * 0.95, width * (0.5 + 0.08 * gb), 0);
    }
  }

  // 3) 온기 자국
  for (let i = warms.length - 1; i >= 0; i--) {
    const w = warms[i], k = (rt - w.t0) / P.warmthLife;
    if (k >= 1) { warms.splice(i, 1); continue; }
    if (!img[7]) continue;
    tint(255, 55 * (1 - k) * min(1, k * 8));
    drawPart(img[7], w.x, w.y, P.cursorSize * U * 0.45 * w.s * (1 + k * 0.6), 0);
  }

  // 4) 빛 방울
  for (const it of items) {
    const st = ease(constrain(it.calm, 0, 1));        // 이 방울이 얼마나 편안해졌는지
    const ip = lerp(1, P.slowDown, st);

    // 쓰다듬기: 커서 원이 방울에 닿은 채 움직이면 조금씩 편안해짐 (세게 휘저어도 더 빨리 되지 않음)
    const dx = it.x - cx, dy = it.y - cy, d = sqrt(dx * dx + dy * dy);
    const touching = inside && d < it.size * 0.5 + cR * 0.6 && sp > 0.4 * U;
    if (touching) {
      it.calm = min(1, it.calm + min(sp / U, 10) * 0.006 * P.stroke);
      it.lastTouch = rt;
    }
    it.touch = lerp(it.touch, touching ? 1 : 0, touching ? 0.15 : 0.04);
    if (P.forget > 0 && rt - it.lastTouch > P.restHold) {
      it.calm = max(0, it.calm - dt / P.forget);
    }

    // 평소: 아주 천천히 부유 — 편안해질수록 더 느려짐
    const a = noise(it.seed, t * 0.03) * TWO_PI * 2;
    it.x += cos(a) * P.drift * U * ip;
    it.y += sin(a) * P.drift * U * ip * (1 - st);

    // 가라앉기: 힘을 빼고 아주아주 천천히 아래 자리로
    if (st > 0.001) {
      it.y += (it.rest * height - it.y) * st * dt / P.sinkTime;
    }

    it.ang += it.spin * ip;
    const m = it.size;
    if (it.x < -m) it.x = width + m; else if (it.x > width + m) it.x = -m;
    if (it.y < -m) it.y = height + m; else if (it.y > height + m) it.y = -m;

    const bx = it.x, by = it.y;
    const s = it.size * (1 + P.breathScale * b * st);

    // 쓰다듬는 동안 방울 뒤로 은은한 온기
    if (it.touch > 0.02 && img[7]) {
      tint(255, 110 * it.touch);
      drawPart(img[7], bx, by, s * 1.7, 0);
    }
    tint(255, it.alpha * (0.9 + 0.1 * b * st));
    drawPart(it.part, bx, by, s, it.ang);
  }

  // 5) 커서: 배경의 큰 원 같은 연한 반투명 원 (숨에 맞춰 아주 살짝 부풂)
  if (cA > 0.01 && img[1]) {
    tint(255, P.cursorAlpha * cA);
    drawPart(img[1], cx, cy, P.cursorSize * U * (1 + 0.04 * b), 0);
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
    saveCanvas('몽표_편안함', 'png');
  }
}

function windowResized() {
  const [w, h] = fitSize();
  resizeCanvas(w, h);
  U = width / 960;
  makeBackground();
  build();
}
