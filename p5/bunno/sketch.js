// noprotect
// ─────────────────────────────────────────────────────────────
// 몽표 夢標 · 간판 안 감정 그래픽 인터랙션 — 06 분노 (풀리지 않는 이해)
// 형태소 = 삼각형(뾰족한 별) · 리듬 연산 = 충돌 · 응용 연산 = 뾰족하게
//   · 별과 조각들이 화면 가운데에 한 덩어리로 엉켜 겹쳐 있음 (색이 서로 섞여 짙어짐)
//     — 속으로 끓듯 잘게 떨리고, 이따금 하나가 움찔 튀어나왔다 돌아옴
//   · 요소 하나를 잡아당기면 당기는 쪽으로 길게 늘어나 뾰족해지고,
//     덩어리 전체가 팽팽해지며 함께 끌려오고 떨림이 커짐
//   · 놓으면 고무줄처럼 튕겨 돌아가 덩어리에 부딪히고 (충돌),
//     그 충격이 퍼지며 다른 것들도 뾰족하게 튀었다가 흔들리며 가라앉음
//     — 세게 당겼다 놓을수록 크게 터지고, 작은 조각이 튀어 흩어짐
//   · 가운데에는 원래 분노 간판 그래픽이 심장처럼 자리하고, 조각들이 그 위로 엉켜 있음
//   · 화면 어디서든 마우스를 휘저을수록 분노가 쌓여 —
//     조각들이 점점 붉게 달아오르고 (같은 모양의 붉은 그래픽으로 바뀜), 덩어리가 부풀며 빨리 돌고,
//     가운데서 붉고 뾰족한 가시들이 사방으로 뻗쳐 나옴
//     — 끝까지 휘저으면 한 번 크게 폭발한 뒤 서서히 식음
// 그래픽은 일러스트에서 내보낸 PNG 그대로 사용 (새로 그리지 않음)
// 화면 비율 16:10 (와이어프레임 960×600) · p5.js 2.x용
// ─────────────────────────────────────────────────────────────

// ① 파일 — 코드에 이름을 그대로 적어야 웹 에디터가 업로드 파일과 연결함
const FILES = [
  'bunno_01.png',   // 산호색 뾰족한 조각
  'bunno_02.png',   // 주황 별
  'bunno_03.png',   // 옅은 큰 별 (덩어리 뒤 번짐 · 터질 때 섬광)
  'bunno_04.png',   // 분홍 조각 (가늘고 긴)
  'bunno_05.png',   // 분홍 조각 (납작한)
  'bunno_06.png',   // 분홍 조각 (삼각)
  'bunno_01_hot.png', 'bunno_02_hot.png', 'bunno_03_hot.png',   // ↑ 같은 모양을 붉게 달군 버전
  'bunno_04_hot.png', 'bunno_05_hot.png', 'bunno_06_hot.png',   //   (분노가 쌓일수록 이쪽으로 바뀜)
  'bunno_sign.png'  // 원래 분노 간판 그래픽 (가운데 심장)
];

// ② 조절값
const P = {
  ratio: 16 / 10,     // 화면 비율 (와이어프레임 1330×900)
  // 덩어리를 이루는 것들 (파일 번호, 개수, 크기 범위 px · 960 기준)
  cast: [
    { f: 4, n: 2, min: 150, max: 200 },
    { f: 5, n: 2, min: 150, max: 200 },
    { f: 6, n: 2, min: 120, max: 160 },
    { f: 2, n: 4, min: 120, max: 175 },   // 주황 별
    { f: 1, n: 5, min: 75,  max: 110 }    // 산호색 조각
  ],
  cluster: 175,       // 덩어리 크기 (px, 960 기준) — 작을수록 더 빽빽하게 엉킴
  mix: true,          // 겹친 곳의 색이 곱해져 섞임 (false면 그냥 위에 얹힘)
  halo: 520,          // 덩어리 뒤 옅은 별 번짐 크기 (px, 960 기준)
  sign: 430,          // 가운데 원래 간판 그래픽 크기 (px, 960 기준)
  // 끓음
  simmer: 1.2,        // 평소 잘게 떨리는 정도 (px, 960 기준)
  twitchEvery: 2.2,   // 이따금 하나가 움찔 튀어나오는 간격 (초)
  // 스프링 (튕김)
  spring: 0.055,      // 제자리로 돌아가는 힘 — 클수록 세게 튕김
  damping: 0.86,      // 흔들림이 가라앉는 정도 — 작을수록 오래 출렁임
  // 잡아당기기
  grabReach: 90,      // 이 거리 안의 요소를 잡을 수 있음 (px, 960 기준)
  pullMax: 420,       // 이만큼 당기면 가장 팽팽함 (px, 960 기준)
  drag: 0.35,         // 잡힌 요소가 커서를 따라오는 정도 (당기는 저항감)
  spike: 1.1,         // 가장 팽팽할 때 길게 늘어나는 정도 (뾰족하게)
  burst: 16,          // 놓았을 때 다른 것들이 튀어나가는 세기
  shards: 7,          // 세게 놓았을 때 튀는 작은 조각 수
  // 휘젓기 (분노가 쌓임)
  stirGain: 0.0022,   // 휘저은 만큼 분노가 쌓이는 정도 (화면 어디서든)
  stirCool: 0.0028,   // 가만히 있을 때 식는 정도 (프레임당)
  swell: 0.6,         // 분노가 가득할 때 덩어리가 부푸는 정도
  thorns: 0.55,       // 분노가 가득할 때 가운데서 가시가 뻗쳐 나오는 양 (프레임당 확률)
  thornMax: 60,       // 화면에 남는 가시 최대 개수
  erupt: true,        // 끝까지 휘저으면 한 번 크게 폭발
  // 배경
  bgInner: '#FFF6F2',
  bgOuter: '#F9E4DC',
  heatTint: 46        // 분노가 가득할 때 화면이 붉어지는 정도 (0~255)
};

let parts = [], hots = [], SIGN = null, bgG, U = 1;
let bodies = [], shards = [], flashes = [];
let grabbed = null, tension = 0, boil = 0, nextTwitch = 0, pmx = 0, pmy = 0, cx = 0, cy = 0;
let thorns = [], spinAll = 0, cooling = 0;

async function setup() {
  const [w, h] = fitSize();
  createCanvas(w, h);
  pixelDensity(1);   // 웹사이트: 고해상도 화면에서도 가볍게
  U = width / 960;
  imageMode(CENTER);
  const results = await Promise.allSettled(FILES.map(n => loadImage(n)));
  results.forEach((r, k) => {
    if (r.status === 'fulfilled') parts[k] = makePart(r.value);
    else console.log('불러오지 못한 파일: ' + FILES[k]);
  });
  hots = parts.slice(6, 12);
  SIGN = parts[12];
  parts = parts.slice(0, 6);
  makeBackground();
  gather();
}

// 웹사이트에서는 간판 안 화면 전체를 채움 (p5 에디터에서는 16:10으로 맞췄던 부분)
function fitSize() {
  return [Math.floor(windowWidth), Math.floor(windowHeight)];
}

// 레이어에서 실제로 그려진 부분만 잘라 쓰기 위해 범위(bbox)를 계산 (설렘과 같은 방식)
function makePart(img) {
  const src = img.canvas || img.elt || img;
  const sw = 160, sh = Math.max(1, Math.round(160 * img.height / img.width));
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
  const fx = img.width / sw, fy = img.height / sh;
  return { img, sx: x0 * fx, sy: y0 * fy, sw: (x1 - x0 + 1) * fx, sh: (y1 - y0 + 1) * fy };
}

function makeBackground() {
  bgG = createGraphics(width, height);
  const ctx = bgG.drawingContext;
  const g = ctx.createRadialGradient(width / 2, height / 2, 10, width / 2, height / 2, max(width, height) * 0.7);
  g.addColorStop(0, P.bgInner); g.addColorStop(1, P.bgOuter);
  ctx.fillStyle = g; ctx.fillRect(0, 0, width, height);
}

// 가운데에 한 덩어리로 엉켜 놓기 (큰 것이 아래, 작은 것이 위로 겹침)
function gather() {
  bodies = []; shards = []; flashes = []; thorns = [];
  cx = width / 2; cy = height / 2;
  for (const c of P.cast) {
    const part = parts[c.f - 1];
    if (!part) continue;
    for (let i = 0; i < c.n; i++) {
      const a = random(TWO_PI), r = P.cluster * U * sqrt(random()) * 0.9;
      const ox = cos(a) * r, oy = sin(a) * r * 0.8;
      bodies.push({
        part, hot: hots[c.f - 1], size: random(c.min, c.max) * U,
        ox, oy,                                      // 덩어리 안에서의 제자리
        x: cx + ox, y: cy + oy, vx: 0, vy: 0,
        ang: random(TWO_PI), spin: random(-0.002, 0.002),
        seed: random(1000), kick: 0
      });
    }
  }
  bodies.sort((a, b) => b.size - a.size);
  nextTwitch = millis() / 1000 + P.twitchEvery;
}

// 잡기: 커서 가까운 요소 하나 (위에 그려진 것 먼저)
function mousePressed() {
  let best = null;
  for (let i = bodies.length - 1; i >= 0; i--) {
    const b = bodies[i], d = dist(mouseX, mouseY, b.x, b.y);
    if (d < P.grabReach * U + b.size * 0.25) { best = b; break; }
  }
  grabbed = best;
}
// 놓기: 튕겨 돌아가며 덩어리에 부딪힘 → 충격이 퍼짐
function mouseReleased() {
  if (!grabbed) return;
  const g = grabbed, T = tension;
  grabbed = null;
  if (T < 0.08) return;
  for (const b of bodies) {
    if (b === g) continue;
    const dx = b.x - (cx + g.ox), dy = b.y - (cy + g.oy), d = max(20 * U, sqrt(dx * dx + dy * dy));
    const k = P.burst * U * T * (60 * U / (d + 60 * U) + 0.25);
    b.vx += dx / d * k; b.vy += dy / d * k; b.kick = 1;
  }
  g.kick = 1;
  flashes.push({ x: cx + g.ox, y: cy + g.oy, size: P.halo * 0.5 * U * (0.6 + T), life: 1 });
  if (T > 0.45) burstShards(cx + g.ox, cy + g.oy, T);
}

function draw() {
  if (bgG) image(bgG, width / 2, height / 2, width, height); else background(P.bgOuter);
  if (!bodies.length) return;
  const t = millis() / 1000;

  // 1) 팽팽함: 잡아당긴 거리만큼 / 휘저으면 들끓음
  let pull = 0;
  if (grabbed) pull = dist(mouseX, mouseY, cx + grabbed.ox, cy + grabbed.oy) / (P.pullMax * U);
  tension = lerp(tension, constrain(pull, 0, 1), grabbed ? 0.15 : 0.08);
  const mvx = mouseX - pmx, mvy = mouseY - pmy, msp = sqrt(mvx * mvx + mvy * mvy);
  pmx = mouseX; pmy = mouseY;
  const mIn = mouseX > 0 && mouseX < width && mouseY > 0 && mouseY < height;
  if (!grabbed && mIn && cooling <= 0) boil = min(1, boil + msp * P.stirGain / U);
  boil = max(0, boil - P.stirCool);
  cooling = max(0, cooling - deltaTime / 1000);
  if (P.erupt && boil >= 0.99 && cooling <= 0) eruption();
  const H = max(tension, boil);
  spinAll += 0.001 + boil * 0.012;                  // 분노가 쌓일수록 덩어리가 빨리 돎

  if (H > 0.01) {
    noStroke(); fill(240, 110, 80, P.heatTint * H);
    rect(0, 0, width, height);
  }

  // 2) 이따금 하나가 움찔 튀어나옴 (속으로 끓는 화)
  if (t > nextTwitch) {
    nextTwitch = t + P.twitchEvery * random(0.6, 1.4);
    const b = random(bodies);
    if (b !== grabbed) {
      const a = atan2(b.oy, b.ox) + random(-0.5, 0.5);
      b.vx += cos(a) * random(3, 6) * U; b.vy += sin(a) * random(3, 6) * U; b.kick = 0.6;
    }
  }

  // 3) 움직임: 스프링으로 제자리에 묶여 튕김 · 잡힌 것은 커서를 따라 끌려옴
  for (const b of bodies) {
    // 잡힌 것 쪽으로 덩어리 전체가 조금씩 끌려감
    const sw = 1 + boil * P.swell, ca = cos(spinAll), sa = sin(spinAll);
    let hx = cx + (b.ox * ca - b.oy * sa) * sw, hy = cy + (b.ox * sa + b.oy * ca) * sw;
    if (grabbed && b !== grabbed) {
      hx += (mouseX - (cx + grabbed.ox)) * 0.12 * tension;
      hy += (mouseY - (cy + grabbed.oy)) * 0.12 * tension;
    }
    if (b === grabbed) {
      b.vx = (mouseX - b.x) * P.drag; b.vy = (mouseY - b.y) * P.drag;
    } else {
      b.vx = (b.vx + (hx - b.x) * P.spring) * P.damping;
      b.vy = (b.vy + (hy - b.y) * P.spring) * P.damping;
    }
    // 잘게 떨림 — 팽팽할수록, 들끓을수록 세짐
    const sim = P.simmer * U * (1 + H * 5);
    b.x += b.vx + (noise(b.seed, t * 9) - 0.5) * sim;
    b.y += b.vy + (noise(b.seed + 7, t * 9) - 0.5) * sim;
    b.ang += b.spin * (1 + H * 6);
    b.kick = max(0, b.kick - 0.025);
  }

  // 가운데서 붉은 가시가 뻗쳐 나옴 (분노가 쌓일수록 많이)
  if (boil > 0.2 && random() < P.thorns * boil) shootThorn(1);

  // 4) 그리기
  drawHalo(H, t);
  drawSign(H, t);
  if (P.mix) blendMode(MULTIPLY);
  for (let i = thorns.length - 1; i >= 0; i--) {
    const s = thorns[i];
    s.x += s.vx; s.y += s.vy; s.vx *= 0.96; s.vy *= 0.96;
    s.life -= 0.03;
    if (s.life <= 0) { thorns.splice(i, 1); continue; }
    tint(255, 255 * min(1, s.life * 2));
    const sp = sqrt(s.vx * s.vx + s.vy * s.vy);
    drawStretched(s.part, s.x, s.y, s.size * (0.4 + 0.6 * s.life), s.ang, atan2(s.vy, s.vx), min(1.8, sp * 0.1 / U));
  }
  for (const b of bodies) {
    drawBody(b, H);
  }
  for (let i = shards.length - 1; i >= 0; i--) {
    const s = shards[i];
    s.x += s.vx; s.y += s.vy; s.vx *= 0.93; s.vy *= 0.93; s.ang += s.spin;
    s.life -= 0.022;
    if (s.life <= 0) { shards.splice(i, 1); continue; }
    tint(255, 255 * min(1, s.life * 1.6));
    const sp = sqrt(s.vx * s.vx + s.vy * s.vy);
    drawStretched(s.part, s.x, s.y, s.size * (0.5 + 0.5 * s.life), s.ang, atan2(s.vy, s.vx), min(1.5, sp * 0.12));
  }
  blendMode(BLEND);
  for (let i = flashes.length - 1; i >= 0; i--) {
    const f = flashes[i];
    f.life -= 0.045;
    if (f.life <= 0) { flashes.splice(i, 1); continue; }
    tint(255, 200 * f.life);
    drawStretched(parts[2], f.x, f.y, f.size * (1.6 - f.life * 0.6), f.life, 0, 0);
  }
  noTint();
}

// 덩어리 뒤 옅은 별: 화가 차오를수록 커지고 짙어짐
function drawHalo(H, t) {
  const p = parts[2];
  if (!p) return;
  tint(255, 110 + 120 * H);
  const s = P.halo * U * (1 + H * 0.35 + sin(t * 1.3) * 0.02);
  drawStretched(p, cx + (noise(t * 3, 0) - 0.5) * 6 * U * H, cy, s, t * 0.03, 0, 0);
}

// 요소 그리기: 움직이는(당겨지는) 방향으로 길게 늘어나 뾰족해짐
function drawBody(b, H) {
  let dir, amt;
  if (b === grabbed) {
    dir = atan2(mouseY - (cy + b.oy), mouseX - (cx + b.ox));
    amt = tension * P.spike;
  } else {
    const sp = sqrt(b.vx * b.vx + b.vy * b.vy);
    dir = atan2(b.vy, b.vx);
    amt = min(P.spike, sp * 0.09 / U + b.kick * 0.35 + H * 0.15);
  }
  // 분노가 쌓일수록 같은 모양의 붉은 버전으로 바뀜
  const heatK = constrain(H * 1.2, 0, 1);
  tint(255, 240 * (1 - heatK * 0.85));
  drawStretched(b.part, b.x, b.y, b.size, b.ang, dir, amt);
  if (b.hot && heatK > 0.02) {
    tint(255, 240 * heatK);
    drawStretched(b.hot, b.x, b.y, b.size, b.ang, dir, amt);
  }
}

// 가운데 원래 간판 그래픽: 숨 쉬듯 뛰고, 분노가 쌓일수록 커지고 붉어지며 떨림
function drawSign(H, t) {
  if (!SIGN) return;
  const beat = 1 + sin(t * (2 + H * 8)) * (0.015 + H * 0.04);
  const s = P.sign * U * (1 + H * 0.3) * beat;
  const jx = (noise(t * 12, 3) - 0.5) * 10 * U * H, jy = (noise(t * 12, 9) - 0.5) * 10 * U * H;
  tint(255, 200);
  drawStretched(SIGN, cx + jx, cy + jy, s, spinAll * 0.5, 0, 0);
  if (H > 0.02) {
    tint(255, 90, 60, 170 * H);                      // 붉게 달아오름
    drawStretched(SIGN, cx + jx, cy + jy, s, spinAll * 0.5, 0, 0);
  }
}

// 붉은 가시: 가운데서 바깥으로 뻗었다가 사그라듦
function shootThorn(power) {
  const pool = hots.filter(Boolean);
  if (!pool.length) return;
  const a = random(TWO_PI), sp = random(5, 11) * U * power * (0.6 + boil);
  thorns.push({ part: random(pool), x: cx + cos(a) * 30 * U, y: cy + sin(a) * 30 * U, vx: cos(a) * sp, vy: sin(a) * sp, size: random(50, 110) * U, ang: a, life: 1 });
  while (thorns.length > P.thornMax) {
    thorns.shift();
  }
}

// 끝까지 휘저으면: 크게 폭발한 뒤 잠깐 숨을 고름
function eruption() {
  cooling = 2.5;
  boil = 0.75;
  for (const b of bodies) {
    const dx = b.x - cx, dy = b.y - cy, d = max(20 * U, sqrt(dx * dx + dy * dy));
    const k = P.burst * 1.6 * U;
    b.vx += dx / d * k; b.vy += dy / d * k; b.kick = 1;
  }
  flashes.push({ x: cx, y: cy, size: P.halo * U * 1.2, life: 1 });
  for (let i = 0; i < 24; i++) {
    shootThorn(1.8);
  }
  burstShards(cx, cy, 1);
}

// 방향 dir 쪽으로 amt만큼 늘이고 옆으로는 조금 누름
function drawStretched(p, x, y, size, ang, dir, amt) {
  if (!p) return;
  const k = size / max(p.sw, p.sh), w = p.sw * k, h = p.sh * k;   // size = 그래픽의 긴 쪽 길이
  push();
  translate(x, y);
  rotate(dir);
  scale(1 + amt, 1 - amt * 0.35);
  rotate(ang - dir);
  image(p.img, 0, 0, w, h, p.sx, p.sy, p.sw, p.sh);
  pop();
}

// 세게 놓았을 때: 작은 조각들이 짧게 튀었다가 금방 사그라듦
function burstShards(x, y, T) {
  const pool = [hots[3], hots[4], hots[5], hots[0], parts[3], parts[0]].filter(Boolean);
  if (!pool.length) return;
  const n = round(P.shards * T);
  for (let i = 0; i < n; i++) {
    const a = random(TWO_PI), sp = random(6, 14) * U * T;
    shards.push({ part: random(pool), x, y, vx: cos(a) * sp, vy: sin(a) * sp, size: random(40, 80) * U, ang: a, spin: random(-0.1, 0.1), life: 1 });
  }
}

function keyPressed() {
  if (key === 's' || key === 'S') {
    saveCanvas('몽표_분노', 'png');
  }
}

function windowResized() {
  const [w, h] = fitSize();
  resizeCanvas(w, h);
  U = width / 960;
  makeBackground();
  gather();
}
