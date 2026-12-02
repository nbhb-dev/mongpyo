// noprotect
// ─────────────────────────────────────────────────────────────
// 몽표 夢標 · 간판 안 감정 그래픽 인터랙션 — 05 외로움 (아무도 없는 역)
// 형태소 = 삼각형(뾰족한 별) · 리듬 연산 = 흐리게 · 응용 연산 = 비틀기
//   · 별들이 서로 멀찍이 떨어져, 흐릿하게 멀리 떠 있음
//   · 커서를 가까이 가져가면 가장 가까운 별 하나만 또렷해지지만, 몸을 비틀며 천천히 멀어짐
//   · 끝까지 따라가 닿으면 잠깐 멈춰 또렷하게 머물다가, 다시 흐려지며 떠나감
//   · 한 번에 하나만 반응함 — 닿을 듯 닿지 않는 거리
// 그래픽은 일러스트에서 내보낸 PNG 그대로 사용 (새로 그리지 않음)
// 화면 비율 16:10 (와이어프레임 960×600) · p5.js 2.x용
// ─────────────────────────────────────────────────────────────

// ① 파일 — 코드에 이름을 그대로 적어야 웹 에디터가 업로드 파일과 연결함
const FILES = [
  'oeroum_01.png'
];

// ② 조절값
const P = {
  ratio: 16 / 10,     // 화면 비율 (와이어프레임 1330×900)
  count: 16,          // 별 개수 (적을수록 더 외로움)
  gap: 170,           // 별끼리 최소 간격 (px, 960 기준)
  minSize: 60,        // 별 크기 범위 (px, 960 기준) — 작을수록 멀리 있는 별
  maxSize: 190,
  drift: 0.12,        // 혼자 떠다니는 속도
  spin: 0.0012,       // 천천히 도는 정도
  blurMax: 14,        // 가장 흐릴 때 흐림 정도 (px, 그래픽 256px 기준 — 384px로 그려 1.5배 적용)
  blurLevels: 8,      // 흐림 단계 수 (미리 만들어 둠 → 가볍게 돌아감)
  alphaFar: 130,      // 흐린 별 진하기 (0~255)
  alphaNear: 255,     // 또렷한 별 진하기
  reach: 230,         // 커서가 별을 알아채는 거리 (px, 960 기준)
  flee: 1.6,          // 별이 멀어지는 속도 (커서보다 조금 느리게 → 끝까지 따라가면 닿음)
  twist: 0.55,        // 멀어질 때 몸을 비트는 정도
  catchDist: 26,      // 이 거리 안으로 들어오면 '닿음' (px, 960 기준)
  hold: 1.8,          // 닿았을 때 또렷하게 머무는 시간 (초)
  rest: 3.5,          // 떠난 뒤 다시 반응하기까지 쉬는 시간 (초)
  focusEase: 0.06,    // 흐림 ↔ 또렷함이 바뀌는 부드러움
  bgInner: '#F6F7FC',
  bgOuter: '#E8EBF6',
  // 꿈 배경: 크고 흐린 빛 구름이 아주 천천히 흘러감 + 고운 그레인
  dream: true,        // false로 바꾸면 꿈 배경을 끄고 단색 배경만 (문제 확인용)
  // 별(연한 파랑)보다 배경이 늘 밝게 → 별 색이 하얗게 묻히지 않음
  hazeColors: ['#FFFFFF', '#D3D9F3', '#FFFFFF', '#D6E8F3', '#E2D9F1', '#FFFFFF', '#DCE4F6'], // 흰 빛 + 아주 옅은 외로움 색
  hazeCount: 8,       // 빛 구름 개수
  hazeSize: 0.7,      // 빛 구름 크기 (화면 폭 대비)
  hazeAlpha: 0.5,     // 빛 구름 진하기 (0~1) — 색이 옅어서 이 정도가 은은함
  hazeSpeed: 0.015,   // 빛 구름이 흐르는 속도
  horizon: 0.35,      // 아래쪽 먼 지평선 빛 세기 (0이면 없음)
  grain: 0.08         // 그레인 진하기 (0이면 없음)
};

let levels = [], stars = [], bgG, U = 1, star = null, hazes = [], grains = [], gi = 0;

async function setup() {
  const [w, h] = fitSize();
  createCanvas(w, h);
  pixelDensity(1);   // 웹사이트: 고해상도 화면에서도 가볍게
  U = width / 960;
  imageMode(CENTER);
  try {
    const img = await loadImage(FILES[0]);
    makeLevels(img);
  } catch (e) {
    console.log('불러오지 못한 파일: ' + FILES[0]);
  }
  scatter();
  try { makeBackground(); } catch (e) { console.log('배경을 만들지 못함: ' + e); }
}

// 웹사이트에서는 간판 안 화면 전체를 채움 (p5 에디터에서는 16:10으로 맞췄던 부분)
function fitSize() {
  return [Math.floor(windowWidth), Math.floor(windowHeight)];
}

// 흐림 단계별 별 이미지를 미리 만들어 둠 (매 프레임 흐림을 계산하지 않도록)
function makeLevels(img) {
  const S = 384, pad = P.blurMax * 1.5 * 2.5, C = Math.round(S + pad * 2);
  const src = img.canvas || img.elt || img;
  const k = S / max(img.width, img.height), iw = img.width * k, ih = img.height * k;
  for (let i = 0; i < P.blurLevels; i++) {
    const b = (i / (P.blurLevels - 1)) ** 1.3 * P.blurMax * 1.5;
    const g = document.createElement('canvas');   // p5 그래픽 대신 기본 캔버스 (원래 색 그대로 유지)
    g.width = C; g.height = C;
    const ctx = g.getContext('2d');
    ctx.filter = b > 0.2 ? `blur(${b.toFixed(1)}px)` : 'none';
    ctx.drawImage(src, (C - iw) / 2, (C - ih) / 2, iw, ih);
    ctx.filter = 'none';
    levels.push(g);
  }
  star = { scale: C / S }; // 흐림 여백만큼 크게 그려야 원래 크기와 같음
}

// 별들을 서로 멀찍이 떨어뜨려 흩어 놓기
function scatter() {
  stars = [];
  const gap = P.gap * U;
  let tries = 0;
  while (stars.length < P.count && tries < 4000) {
    tries++;
    const x = random(width * 0.06, width * 0.94), y = random(height * 0.08, height * 0.92);
    if (stars.some(s => dist(x, y, s.hx, s.hy) < gap)) continue;
    const depth = random() ** 1.6;          // 0 = 멀리, 1 = 가까이 (먼 별이 더 많게)
    stars.push({
      hx: x, hy: y,                          // 원래 자리
      x, y,                                  // 지금 자리
      vx: 0, vy: 0,
      depth,
      size: lerp(P.minSize, P.maxSize, depth) * U,
      ang: random(TWO_PI),
      spin: random(-1, 1) * P.spin,
      seed: random(1000),
      focus: 0,                              // 0 = 흐릿, 1 = 또렷
      tw: 0,                                 // 비틀림 정도
      state: 'idle', timer: 0                // idle → flee → held → leave → idle
    });
  }
  stars.sort((a, b) => a.depth - b.depth);   // 먼 별 먼저 그림
}

function makeBackground() {
  // 바탕: 위는 밝고 아래로 갈수록 살짝 깊어지는 하늘 + 아래쪽에 멀리 번지는 지평선 빛
  bgG = document.createElement('canvas');
  bgG.width = width; bgG.height = height;
  const ctx = bgG.getContext('2d');
  const v = ctx.createLinearGradient(0, 0, 0, height);
  v.addColorStop(0, P.bgInner); v.addColorStop(0.55, P.bgOuter); v.addColorStop(1, P.bgInner);
  ctx.fillStyle = v; ctx.fillRect(0, 0, width, height);
  if (P.horizon > 0) {
    const hz = ctx.createRadialGradient(width / 2, height * 1.05, 10, width / 2, height * 1.05, width * 0.65);
    hz.addColorStop(0, `rgba(255,252,255,${P.horizon})`); hz.addColorStop(1, 'rgba(255,252,255,0)');
    ctx.fillStyle = hz; ctx.fillRect(0, 0, width, height);
  }
  const vg = ctx.createRadialGradient(width / 2, height / 2, min(width, height) * 0.35, width / 2, height / 2, max(width, height) * 0.75);
  vg.addColorStop(0, 'rgba(255,255,255,0)'); vg.addColorStop(1, 'rgba(255,255,255,0.45)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, width, height);

  // 빛 구름: 색마다 부드러운 원 하나를 미리 그려 두고, 크게 늘여 천천히 흘려보냄
  hazes = [];
  for (let i = 0; i < P.hazeCount; i++) {
    const hc = P.hazeColors[i % P.hazeColors.length];
    const g = document.createElement('canvas'); g.width = g.height = 256;
    const c = g.getContext('2d');
    const rg = c.createRadialGradient(128, 128, 0, 128, 128, 128);
    const r = parseInt(hc.slice(1, 3), 16), gg = parseInt(hc.slice(3, 5), 16), bb = parseInt(hc.slice(5, 7), 16);
    rg.addColorStop(0, `rgba(${r},${gg},${bb},1)`); rg.addColorStop(0.45, `rgba(${r},${gg},${bb},0.45)`); rg.addColorStop(1, `rgba(${r},${gg},${bb},0)`);
    c.fillStyle = rg; c.fillRect(0, 0, 256, 256);
    hazes.push({ g, seed: random(1000), size: width * P.hazeSize * random(0.7, 1.3), stretch: random(1.2, 1.9) });
  }

  // 그레인: 고운 입자 몇 장을 번갈아 보여 줌
  grains = [];
  if (P.grain > 0) {
    for (let k = 0; k < 3; k++) {
      const g = document.createElement('canvas'); g.width = g.height = 240;
      const c = g.getContext('2d'), d = c.createImageData(240, 240);
      for (let i = 0; i < d.data.length; i += 4) {
        const n = Math.random() < 0.5 ? 255 : 90;          // 밝은 점 · 어두운 점
        d.data[i] = d.data[i + 1] = d.data[i + 2] = n;
        d.data[i + 3] = Math.random() * 255;               // 점마다 투명도가 다름 (겹쳐 그리는 방식 없이 그냥 얹음)
      }
      c.putImageData(d, 0, 0); grains.push(g);
    }
  }
}

// 꿈 배경 그리기 (매 프레임)
function drawDream(t) {
  const ctx = drawingContext;
  ctx.save();
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(bgG, 0, 0, width, height);
  ctx.restore();
  for (const h of hazes) {
    const x = width * (0.5 + 0.55 * (noise(h.seed, t * P.hazeSpeed) - 0.5) * 2);
    const y = height * (0.5 + 0.5 * (noise(h.seed + 50, t * P.hazeSpeed) - 0.5) * 2);
    const a = P.hazeAlpha * (0.6 + 0.4 * noise(h.seed + 99, t * P.hazeSpeed * 2));
    const hw = h.size * h.stretch, hh = h.size;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(noise(h.seed + 7, t * P.hazeSpeed * 0.5) * PI);
    ctx.globalAlpha = a;
    ctx.drawImage(h.g, -hw / 2, -hh / 2, hw, hh);
    ctx.restore();
  }
  if (grains.length) {
    if (frameCount % 5 === 0) gi = (gi + 1) % grains.length;
    ctx.save();
    ctx.globalAlpha = P.grain;
    const gw = 240 * U * 0.8;
    for (let y = 0; y < height; y += gw) for (let x = 0; x < width; x += gw) ctx.drawImage(grains[gi], x, y, gw, gw);
    ctx.restore();
  }
}

function draw() {
  const t = millis() / 1000, dt = min(deltaTime / 1000, 0.05);
  background(P.bgOuter);
  if (bgG && P.dream) { try { drawDream(t); } catch (e) { bgG = null; console.log('배경 그리기 오류: ' + e); } }
  imageMode(CENTER);
  if (!levels.length) return;

  const mouseIn = mouseX > 0 && mouseX < width && mouseY > 0 && mouseY < height;
  const R = P.reach * U;

  // 1) 커서에 가장 가까운 별 하나만 반응 (쉬는 중인 별은 제외)
  let target = null, best = R;
  if (mouseIn) {
    for (const s of stars) {
      if (s.state === 'leave') continue;
      const d = dist(mouseX, mouseY, s.x, s.y);
      if (d < best) { best = d; target = s; }
    }
  }

  for (const s of stars) {
    s.timer += dt;
    const d = mouseIn ? dist(mouseX, mouseY, s.x, s.y) : 1e9;
    let focusT = 0, twT = 0;

    if (s.state === 'held') {
      // 닿음: 멈춰서 또렷하게 머묾
      focusT = 1; twT = 0;
      s.vx *= 0.8; s.vy *= 0.8;
      if (s.timer > P.hold) { s.state = 'leave'; s.timer = 0; }
    } else if (s.state === 'leave') {
      // 다시 흐려지며 원래 자리 쪽으로 천천히 떠나감
      focusT = 0; twT = 0.25;
      s.vx += (s.hx - s.x) * 0.0006 * U; s.vy += (s.hy - s.y) * 0.0006 * U;
      if (s.timer > P.rest) { s.state = 'idle'; s.timer = 0; }
    } else if (s === target) {
      // 다가오면: 가까울수록 또렷해지지만, 몸을 비틀며 멀어짐
      const k = 1 - d / R;
      focusT = k ** 0.8;
      twT = k;
      s.state = 'flee';
      const dx = s.x - mouseX, dy = s.y - mouseY, n = max(d, 0.001);
      const sp = P.flee * U * (0.35 + k);
      s.vx = lerp(s.vx, (dx / n) * sp + (-dy / n) * sp * 0.35, 0.12);   // 옆으로 비껴 돌아 나감
      s.vy = lerp(s.vy, (dy / n) * sp + (dx / n) * sp * 0.35, 0.12);
      if (d < P.catchDist * U + s.size * 0.12) { s.state = 'held'; s.timer = 0; }
    } else {
      // 혼자 떠다님: 원래 자리 근처를 천천히 맴돎
      if (s.state === 'flee') s.state = 'idle';
      const a = noise(s.seed, t * 0.04) * TWO_PI * 2;
      s.vx = lerp(s.vx, cos(a) * P.drift * U, 0.02);
      s.vy = lerp(s.vy, sin(a) * P.drift * U, 0.02);
      s.vx += (s.hx - s.x) * 0.00025 * U; s.vy += (s.hy - s.y) * 0.00025 * U;
    }

    s.x += s.vx; s.y += s.vy;
    // 화면 안에 머묾 (가장자리에서 부드럽게 밀려남)
    const m = s.size * 0.5;
    if (s.x < m) s.vx += 0.15 * U; if (s.x > width - m) s.vx -= 0.15 * U;
    if (s.y < m) s.vy += 0.15 * U; if (s.y > height - m) s.vy -= 0.15 * U;

    s.focus = lerp(s.focus, focusT, P.focusEase);
    s.tw = lerp(s.tw, twT, 0.08);
    s.ang += s.spin + s.tw * 0.02 * Math.sign(s.spin || 1);
  }

  // 2) 그리기 (먼 별 먼저)
  for (const s of stars) {
    // 흐림: 멀리 있는 별일수록 기본으로 더 흐림, 또렷해질수록 흐림이 걷힘
    const blur = constrain((1 - s.focus) * (0.55 + 0.45 * (1 - s.depth)), 0, 1);
    const li = Math.round(blur * (P.blurLevels - 1));
    const alpha = lerp(P.alphaFar * (0.6 + 0.4 * s.depth), P.alphaNear, s.focus);
    // 비틀기: 한쪽으로 늘이고 다른 쪽으로 누르며, 숨 쉬듯 일렁임
    const w = sin(t * 2.2 + s.seed) * s.tw * P.twist;
    const sx = 1 + w, sy = 1 - w * 0.7;
    const sz = s.size * star.scale * (1 + s.focus * 0.15);

    const ctx = drawingContext;
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';   // 보통 겹치기 (색이 밝게 날아가지 않게)
    ctx.translate(s.x, s.y);
    ctx.rotate(s.ang);
    ctx.transform(1, 0, Math.tan(s.tw * P.twist * 0.35 * sin(t * 1.3 + s.seed)), 1, 0, 0);
    ctx.scale(sx, sy);
    ctx.globalAlpha = alpha / 255;
    ctx.drawImage(levels[li], -sz / 2, -sz / 2, sz, sz);   // 원래 그래픽 색 그대로 그림
    ctx.restore();
  }
}

function keyPressed() {
  if (key === 's' || key === 'S') {
    saveCanvas('몽표_외로움', 'png');
  }
}

function windowResized() {
  const [w, h] = fitSize();
  resizeCanvas(w, h);
  U = width / 960;
  scatter();
  try { makeBackground(); } catch (e) { console.log('배경을 만들지 못함: ' + e); }
}
