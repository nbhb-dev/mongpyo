// 몽표 — 화면 흐름 (01 꿈 입장 → 11 깨어나기)
{
const $ = s => document.querySelector(s);
const S = { filled: {}, signs: {}, signImgs: {}, visits: [], hung: null, no: null, name: '', slept: new Date(), mems: [], land: 'city', emoImgs: {}, objImgs: {}, city: {}, ready: null };
const veil = $('#veil');
let dbP = null, dlP = null;
try { if (window.claude && claude.use){ dbP = claude.use('db'); dlP = claude.use('downloads'); } } catch(e) {}

function show(id){ document.querySelectorAll('.scene').forEach(s => s.classList.toggle('on', s.id === id)); }
const wait = ms => new Promise(r => setTimeout(r, ms));
async function fadeTo(id, color='white', inMs=700, hold=200){
  veil.classList.toggle('black', color === 'black'); veil.style.transitionDuration = inMs+'ms'; veil.classList.add('show');
  await wait(inMs + hold); show(id); await wait(60); veil.classList.remove('show'); await wait(inMs);
}
const pad2 = n => String(n).padStart(2,'0');
const fit = () => document.documentElement.style.setProperty('--k', Math.min(innerWidth/1330, innerHeight/900));
fit(); addEventListener('resize', fit);
const hideGuide = id => { const g = $(id); if (g) g.classList.add('off'); };

// ── 이미지 미리 불러오기 ──
S.ready = (async () => {
  await Promise.all([
    ...MP.EMO.map(async e => { S.emoImgs[e.id] = await MP.loadImg(`assets/emo/${e.id}.png`);
      const g = await MP.loadImg(`assets/sg/${e.id}.png`); S.signs[e.id] = Signs.make(e.id, g); S.signImgs[e.id] = S.signs[e.id].canvas; }),
    ...MP.OBJ.map(async o => { S.objImgs[o.id] = await MP.loadImg(`assets/obj/${o.id}.png`); }),
    ...['facadeA','facadeB','facadeC','skyline','thumb_city'].map(async k => { S.city[k] = await MP.loadImg(`assets/city/${k}.${'jpg'}`); })
  ]);
})();

// ── 입장 번호: 함께 쓰는 저장소에 방문을 남기고 순서를 셈 ──
async function entryNumber(){
  if (S.no) return S.no;
  try {
    const db = dbP ? await Promise.race([dbP, wait(4000).then(() => null)]) : null;
    if (db){
      const at = Date.now();
      await db.collection('visits').add({ at });
      const snap = await db.collection('visits').where('at', '<=', at).limit(1000).get();
      S.no = snap.size; return S.no;
    }
  } catch(e) {}
  let n = 1; try { n = (+localStorage.getItem('mp_no') || 0) + 1; localStorage.setItem('mp_no', n); } catch(e) {}
  S.no = n; return n;
}
const noText = n => String(n).padStart(4,'0');

// ═════ 01 꿈 입장: 졸린 눈이 혼자 깜빡이다, 누르면(또는 카메라 앞에서 눈을 2초 감으면) 완전히 감김 ═════
{
  const s = $('#s01'), bar = $('#gauge i'), eye = $('#eye');
  let done = false;
  async function finish(){
    if (done) return; done = true; window.__eyeDone = true;
    bar.style.transition = 'width 1s ease'; bar.style.width = '100%';
    eye.classList.remove('blinking'); eye.classList.add('close');
    await wait(1100); await fadeTo('s02', 'black', 600, 500); veil.classList.remove('black');
    veil.classList.add('show'); veil.style.transitionDuration = '0ms'; await wait(30); veil.style.transitionDuration = '1400ms'; veil.classList.remove('show');
    start02();
  }
  window.__eyeFinish = finish;
  window.__eyeGauge = k => { if (!done){ bar.style.transition = 'none'; bar.style.width = (k*100) + '%'; if (k > 0){ eye.classList.remove('blinking'); eye.style.setProperty('--o', 1 - k*.92); } else { eye.style.removeProperty('--o'); eye.classList.add('blinking'); } } };
  // 길게 누르면 게이지가 실시간으로 차오르고 눈이 점점 감김 · 2초가 다 차면 감기고 넘어감 · 떼면 다시 졸린 눈으로
  let t0 = 0, raf = 0, holding = false;
  const tick = () => { const k = Math.min(1, (performance.now()-t0)/2000); bar.style.transition = 'none'; bar.style.width = k*100 + '%';
    eye.style.setProperty('--o', 1 - k*.92); if (k >= 1){ holding = false; eye.style.removeProperty('--o'); finish(); } else raf = requestAnimationFrame(tick); };
  const down = e => { if (done || (e && e.target.closest && e.target.closest('#camBtn'))) return; holding = true; eye.classList.remove('blinking'); t0 = performance.now(); raf = requestAnimationFrame(tick); };
  const up = () => { if (done || !holding) return; holding = false; cancelAnimationFrame(raf);
    bar.style.transition = 'width .4s'; bar.style.width = '0'; eye.style.transition = '--o .5s ease'; eye.style.removeProperty('--o');
    setTimeout(() => { if (!done){ eye.style.transition = ''; eye.classList.add('blinking'); } }, 500); };
  s.addEventListener('pointerdown', down); s.addEventListener('pointerup', up); s.addEventListener('pointerleave', up);
  s.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !holding && !e.repeat) down(); }); s.addEventListener('keyup', up); s.tabIndex = 0;
}

// ═════ 02 초대장 (피그마 '02 초대장 후' 레이어 좌표 그대로) ═════
// [버블 x, y, 지름, 이미지 x, y, w, h, 오브제]
// 피그마 '02 초대장 후' 버블 그룹 좌표 [x, y, 오브제] — 이미지는 피그마 레이어 렌더 그대로
const BUB2 = [[1127,106,'postbox'],[30,434,'phone'],[1112,729,'frame'],[863,683,'keys'],[1023,371,'horse'],[854,24,'bear'],[1051,242,'station'],
  [861,441,'door'],[637,702,'train'],[809,630,'map'],[59,681,'clock'],[240.4,617.3,'ferris'],[313,570,'bench'],[208,372,'carousel'],[58,254,'lock'],[222,123,'traffic']];
function start02(){
  const L = $('#bubs2');
  if (!L.children.length){
    L.innerHTML = BUB2.map(([x,y,id]) => `<img class="bub" data-id="${id}" src="assets/fig/b_${id}.png" alt="" style="left:${x}px;top:${y}px">`).join('');
    L.querySelectorAll('img').forEach(im => im.onload = () => { im.dataset.d = im.naturalWidth; });
  }
  entryNumber().then(n => { $('#no2').textContent = noText(n); $('#no4').textContent = `입장 번호 ${noText(n)}`; });
}
{
  const s = $('#s02'), env = $('#env'), letter = $('#letter');
  let px = 0, py = 0, tx = 0, ty = 0, opened = false;
  const par = () => { px += (tx-px)*.06; py += (ty-py)*.06;
    for (const b of document.querySelectorAll('#bubs2 .bub')){ const d = (+b.dataset.d || 120)/9; b.style.transform = `translate(${px*d}px,${py*d}px)`; }
    if (s.classList.contains('on')) requestAnimationFrame(par); else setTimeout(par, 300); };
  par();
  // 드래그하면 시점이 살짝 돎: 가까운(큰) 버블은 빠르게, 먼(작은) 버블은 느리게
  let drag = null;
  s.addEventListener('pointerdown', e => { if (!env.contains(e.target)) drag = { x:e.clientX, y:e.clientY, tx, ty }; });
  s.addEventListener('pointermove', e => { if (drag){ tx = drag.tx + (e.clientX-drag.x)/innerWidth*2.2; ty = drag.ty + (e.clientY-drag.y)/innerHeight*1.4; } else { tx = (e.clientX/innerWidth - .5)*-.4; ty = (e.clientY/innerHeight - .5)*-.3; } });
  addEventListener('pointerup', () => { drag = null; });
  const open = async () => { Snd.paper();
    if (opened) return; opened = true; hideGuide('#hint2');
    // 실링이 떨어지고 → 덮개가 열리고 → 봉투 안에서 초대장이 올라옴 → 앞으로 다가오며 펼쳐짐
    env.classList.add('opening'); await wait(650);
    letter.style.transform = 'translateY(-78px)'; await wait(1000);
    letter.style.zIndex = 5; letter.style.transition = 'transform 1s cubic-bezier(.5,0,.2,1)'; letter.style.transform = 'translateY(40px) scale(3.2)';
    const ex = $('#expand'); await wait(350); ex.style.opacity = 1;
    await wait(800); show('s03'); prep03(); ex.style.opacity = 0;
  };
  env.addEventListener('click', open);
  env.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') open(); });
}

// ═════ 03 · 04 안내서 / 입장권 ═════
function prep03(){
  const d = S.slept = new Date(), h = d.getHours();
  $('#tdate').textContent = `${d.getFullYear()}. ${pad2(d.getMonth()+1)}. ${pad2(d.getDate())}`;
  $('#ttime').textContent = `${h < 12 ? '오전' : '오후'} ${pad2(h%12 || 12)} : ${pad2(d.getMinutes())}`;
}
$('#fold').addEventListener('click', () => { Snd.paper(); $('#paper').classList.add('flip'); setTimeout(() => $('#tname').focus({ preventScroll:true }), 1300); });
$('#tname').addEventListener('keydown', e => { if (e.key === 'Enter') $('#enter').click(); });
$('#enter').addEventListener('click', async () => { Snd.stamp();
  S.name = ($('#tname').value || '').trim() || '이름 없는 여행자';
  $('#stamp').classList.add('on'); await wait(900);
  $('#paper').classList.add('fold'); await wait(1000);
  await fadeTo('s05', 'white', 700, 300); start05();
});

// ═════ 05 기억 고르기 / 06 배경 고르기 (같은 깊이 공간) ═════
const SP = { items: [], camZ: 0, camT: 0, mode: 'mem', run: false };
function buildSpace(){
  const el = $('#space'); el.innerHTML = '';
  let k = 0;
  for (let ring = 0; ring < 3; ring++) MP.OBJ.forEach((o, i) => {
    const a = (i / MP.OBJ.length) * Math.PI*2 + ring*.61, rad = .5 + (k*0.61803 % 1)*.55;
    const it = { o, x: Math.cos(a)*rad*1.25, y: Math.sin(a)*rad*.85, z: -ring*3.4 - (k*0.37 % 1)*3, el: document.createElement('div') };
    it.el.className = 'it'; it.el.innerHTML = `<img src="assets/mem/${o.id}.png" alt="${o.name}"><b>${o.name}</b>`;
    it.el.addEventListener('click', () => pickMem(o, it.el));
    el.appendChild(it.el); SP.items.push(it); k++;
  });
}
function loopSpace(){
  if (!SP.run) return;
  SP.camZ += (SP.camT - SP.camZ)*.06;
  const W = innerWidth, H = innerHeight, f = 1.6;
  for (const it of SP.items){
    let z = it.z + SP.camZ; const span = 10.4; while (z > 1.2) z -= span; while (z < 1.2 - span) z += span;
    const d = f - z, s = f/d, size = Math.min(W,H)*.17*s;
    const x = W/2 + it.x*W*.5*s, y = H/2 + it.y*H*.6*s;
    const vis = Math.max(0, Math.min(1, (z + 9)/3)) * Math.max(0, Math.min(1, (1.15 - z)*3));
    const blur = SP.mode === 'land' ? 2.5 : Math.max(0, (-z-3)*.6);
    const depthA = Math.max(.3, Math.min(1, .3 + (s - .45)*.9));
    it.el.style.cssText = `width:${size}px;height:${size}px;transform:translate(${x-size/2}px,${y-size/2}px);opacity:${(SP.mode==='land'?.4:1)*vis*depthA};z-index:${Math.round(100+z*10)};filter:blur(${blur}px);pointer-events:${vis>.6&&s>.7&&SP.mode==='mem'?'auto':'none'}`;
  }
  requestAnimationFrame(loopSpace);
}
function renderTray(){
  $('#tray').innerHTML = Array.from({ length: 10 }, (_, i) => { const o = S.mems[i];
    const st = `style="left:${(20.5 + i*79).toFixed(1)}px"`;
    return o ? `<button class="full" ${st} data-i="${i}" aria-label="${o.name} 빼기"><img src="assets/mem/${o.id}.png" alt=""></button>` : `<button ${st} tabindex="-1" aria-hidden="true"></button>`; }).join('');
  $('#next5').disabled = !S.mems.length;
  for (const it of SP.items) it.el.classList.toggle('picked', S.mems.includes(it.o));
}
// 기억을 누르면 그 사진이 포물선을 그리며 아래 칸으로 날아가 담김
function pickMem(o, src){ if (S.mems.includes(o) || S.mems.length >= 10) return; Snd.pick(); hideGuide('#hint5'); S.mems.push(o);
  const slot = $('#tray').children[S.mems.length-1], im = src && src.querySelector('img');
  if (!im || !slot){ renderTray(); return; }
  const a = im.getBoundingClientRect(), b = slot.getBoundingClientRect(), f = im.cloneNode(); f.className = 'flyMem';
  f.style.cssText = `left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px`; document.body.appendChild(f);
  const sc = b.width/a.width; requestAnimationFrame(() => { f.style.transform = `translate(${b.left + b.width/2 - a.left - a.width/2}px,${b.top + b.height/2 - a.top - a.height/2}px) scale(${sc})`; });
  setTimeout(() => { f.remove(); renderTray(); slot && slot.animate && $('#tray').children[S.mems.length-1]?.animate([{ transform:'scale(1.25)' },{ transform:'scale(1)' }], { duration: 300 }); }, 700);
}
$('#tray').addEventListener('click', e => { const b = e.target.closest('button.full'); if (!b) return; S.mems.splice(+b.dataset.i, 1); renderTray(); });
function start05(){
  if (!SP.items.length) buildSpace();
  SP.mode = 'mem'; SP.run = true; renderTray(); loopSpace();
  $('#s05h').hidden = false; $('#tray').hidden = false; $('#next5').hidden = false; $('#s06ui').hidden = true; $('#amb').classList.remove('on'); Snd.preview(false);
}
$('#s05').addEventListener('wheel', e => { SP.camT += e.deltaY * .004; if (S.mems.length) hideGuide('#hint5'); }, { passive:true });
{ let ty = null; $('#s05').addEventListener('touchstart', e => ty = e.touches[0].clientY, { passive:true });
  $('#s05').addEventListener('touchmove', e => { if (ty == null) return; SP.camT += (ty - e.touches[0].clientY)*.01; ty = e.touches[0].clientY; }, { passive:true }); }
$('#next5').addEventListener('click', () => {
  SP.mode = 'land'; SP.camT += 3;
  for (const id of ['#s05h','#tray','#next5']) $(id).hidden = true;
  $('#s06ui').hidden = false; $('#amb').classList.add('on'); renderLands(); Snd.preview(true);
});
// 07 → 06 배경 다시 고르기
$('#back7').addEventListener('click', async () => {
  Street.stop(); Snd.street(false); leaveNear();
  await fadeTo('s05', 'white', 600, 200);
  SP.mode = 'land'; SP.run = true; loopSpace();
  for (const id of ['#s05h','#tray','#next5']) $(id).hidden = true;
  $('#s06ui').hidden = false; $('#amb').classList.add('on'); renderLands(); Snd.preview(true);
});

// 06: 풍경 카드 — 피그마 자리표시 그대로 (사진은 assets/land/<id>.jpg 를 넣으면 그 사진이 들어감)
let landIdx = 2;
function landBox(id){ const d = document.createElement('div'); d.className = 'ph'; d.textContent = '풍경 사진';
  const im = new Image(); im.alt = ''; im.draggable = false; im.onload = () => { d.textContent = ''; d.appendChild(im); }; im.src = `assets/land/${id}.jpg`; return d; }
// 06: 세 장이 이어진 원형 띠처럼 부드럽게 돌아감 (끌기 · 양옆 누르기 · 화살표 · 휠)
const LC = window.__LC = { pos: 2, target: 2, vel: 0, cards: [], raf: 0, drag: null };
const NL = MP.LANDS.length, wrap = i => ((Math.round(i) % NL) + NL) % NL;
function renderLands(){
  const L = $('#land');
  if (!LC.cards.length){
    LC.cards = MP.LANDS.map((ld, i) => { const b = document.createElement('button'); b.className = 'lc';
      b.appendChild(landBox(ld.id)); const sp = document.createElement('span'); sp.textContent = ld.name; b.appendChild(sp);
      b.addEventListener('click', () => { if (LC.moved) return; const r = relOf(i); if (Math.abs(r) > .5) go(Math.round(LC.target + r)); });
      L.appendChild(b); return b; });
    const area = $('#s05');
    area.addEventListener('pointerdown', e => { if ($('#s06ui').hidden || e.target.closest('#go6')) return; e.preventDefault(); LC.drag = { x: e.clientX, p: LC.pos }; LC.moved = false; });
    addEventListener('pointermove', e => { if (!LC.drag) return; const k = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--k')) || 1, dx = (e.clientX - LC.drag.x)/k;
      if (Math.abs(dx) > 6) LC.moved = true; const np = LC.drag.p - dx/246; LC.vel = LC.vel*.6 + (np - LC.pos)*.4; LC.target = LC.pos = np; });
    // 놓을 때 손의 속도를 이어받아 미끄러지듯 다음 장으로
    const endDrag = () => { if (!LC.drag) return; LC.drag = null; if (LC.moved){ go(Math.round(LC.pos + Math.max(-1.4, Math.min(1.4, LC.vel*7)))); setTimeout(() => LC.moved = false, 0); } };
    addEventListener('pointerup', endDrag); addEventListener('pointercancel', endDrag);
    area.addEventListener('wheel', e => { if ($('#s06ui').hidden) return; const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : 0; if (Math.abs(d) > 20 && !LC.wheelLock){ LC.wheelLock = true; go(LC.target + Math.sign(d)); setTimeout(() => LC.wheelLock = false, 450); } }, { passive: true });
  }
  if (!LC.raf) loopLands();
}
const relOf = i => ((i - LC.pos) % NL + NL*1.5) % NL - NL/2;
function go(t){ if (Math.round(t) !== Math.round(LC.target)) Snd.click(); LC.target = Math.round(t); hideGuide('#hint6'); landIdx = wrap(t); S.land = MP.LANDS[landIdx].id; }
const ease = x => x*x*(3 - 2*x);
// 06: 가운데 배경이 바뀌면 화면 전체에 그 공간이 흐릿하게 번져 보임 (두 겹 교차)
let ambCur = null, ambK = 0;
function amb(id){ if (id === ambCur) return; ambCur = id; Snd.land(id); const L = [...$('#amb').children]; ambK ^= 1;
  L[ambK].style.backgroundImage = `url(assets/land/${id}.jpg)`; L[ambK].classList.add('on'); L[ambK^1].classList.remove('on'); }
function loopLands(){
  // 스프링: 목표를 향해 가속했다가 부드럽게 감속하며 멈춤 (딱 떨어지지 않게)
  if (!LC.drag){ LC.vel += (LC.target - LC.pos)*.032; LC.vel *= .82; LC.pos += LC.vel; if (Math.abs(LC.target - LC.pos) < .0005 && Math.abs(LC.vel) < .0005){ LC.pos = LC.target; LC.vel = 0; } }
  LC.cards.forEach((b, i) => {
    const r = relOf(i), a = Math.abs(r), sg = Math.sign(r);
    const t1 = ease(Math.min(a, 1)), t2 = ease(Math.max(0, Math.min(a - 1, 1)));
    const w = 281 - 89.1*t1 - 58*t2, h = w*.6833, top = 325 + 64*t1 + 22*t2;
    const cx = 665 + sg*(246.6*Math.min(a, 1) + 196*Math.max(0, Math.min(a - 1, 1.6)));
    const op = a <= 1 ? 1 : a <= 2 ? 1 - .45*t2 : Math.max(0, .55 - (a - 2)*1.6);
    b.style.cssText = `left:${(cx - w/2).toFixed(1)}px;top:${top.toFixed(1)}px;width:${w.toFixed(1)}px;z-index:${20 - Math.round(a*4)};opacity:${op.toFixed(3)};transform:perspective(900px) rotateY(${(-r*9).toFixed(2)}deg);pointer-events:${a > 2.3 ? 'none' : 'auto'}`;
    const ph = b.firstChild; ph.style.height = h.toFixed(1) + 'px'; ph.style.borderColor = `rgba(152,125,141,${(1 - t1).toFixed(2)})`; ph.style.filter = `brightness(${(1 - .05*t1 - .06*t2).toFixed(3)})`;
    const sp = b.lastChild; sp.style.top = (h + 14 - 6*t1).toFixed(1) + 'px'; sp.style.fontSize = (20 - 4*t1 - 2*t2).toFixed(1) + 'px'; sp.style.fontWeight = t1 < .5 ? 900 : 700;
  });
  S.land = MP.LANDS[wrap(LC.target)].id; amb(S.land);
  LC.raf = $('#s06ui').hidden ? 0 : requestAnimationFrame(loopLands);
}
window.addEventListener('keydown', e => { if ($('#s06ui').hidden || !$('#s05').classList.contains('on')) return; if (e.key==='ArrowLeft') go(LC.target - 1); if (e.key==='ArrowRight') go(LC.target + 1); });
$('#go6').addEventListener('click', async () => { await S.ready; SP.run = false; await enter07(); });

// ═════ 07 간판 거리 ═════
const stOK = Street.init($('#gl'));
const dotsEl = $('#dots'); dotsEl.innerHTML = Street.SLOTS.map(() => '<i></i>').join('');
const near = $('#near');
dotsEl.querySelectorAll('i').forEach((d, i) => { d.style.left = (i*49.95) + 'px'; d.addEventListener('click', () => { hideGuide('#hint7'); Street.goTo(i); }); });
let curSign = null;
// 커서를 따라 안개가 걷힘 (부드럽게 따라옴)
{ const fl = $('#fogLift'), m = { x: innerWidth/2, y: innerHeight/2 }, c = { x: m.x, y: m.y };
  addEventListener('pointermove', e => { m.x = e.clientX; m.y = e.clientY; });
  (function loop(){ if (fl.offsetParent){ c.x += (m.x - c.x)*.12; c.y += (m.y - c.y)*.12; fl.style.setProperty('--mx', c.x.toFixed(1)+'px'); fl.style.setProperty('--my', c.y.toFixed(1)+'px');
    fl.style.setProperty('--fr', (Math.min(innerWidth, innerHeight)*.3).toFixed(0)+'px'); } requestAnimationFrame(loop); })(); }
// 꿈의 날씨: 고른 기억에서 가장 많은 감정이 거리의 안개·빛·바람을 정함 (같으면 먼저 고른 감정)
const WEATHER = {
  seollem:   { name:'맑은 빛줄기',   fog:.75, shafts:2.1, mist:.6 },
  jeulgeoum: { name:'맑은 빛줄기',   fog:.72, shafts:2.1, mist:.6 },
  huimang:   { name:'새벽 햇살',     fog:.85, shafts:1.7, mist:1 },
  pyeonan:   { name:'고요한 안개',   fog:1, shafts:.8, mist:1.25 },
  oeroum:    { name:'흩날리는 눈',   fog:1, shafts:.5, mist:1.1, snow:1 },
  geurium:   { name:'흩날리는 눈',   fog:1, shafts:.5, mist:1.1, snow:1 },
  buran:     { name:'안개와 바람', fog:1.2, shafts:.4, mist:1.4, sway:.08 },
  bunno:     { name:'안개와 바람', fog:1.2, shafts:.4, mist:1.4, sway:.08 }
};
function dreamWeather(){
  const n = {}; S.mems.forEach(o => n[o.emo] = (n[o.emo] || 0) + 1);
  let best = null; for (const o of S.mems) if (!best || n[o.emo] > n[best]) best = o.emo;
  return best ? Object.assign({ emo: best }, WEATHER[best]) : { name:'옅은 안개', fog:1, shafts:1, mist:1 };
}
async function enter07(){
  S.weather = dreamWeather(); $('#fogLift').style.setProperty('--fa', (.06 + .06*S.weather.fog).toFixed(2));
  const lit = new Set(S.mems.map(o => o.emo));
  const memories = S.mems.map(o => ({ img: S.objImgs[o.id], emo: o.emo }));
  await Street.build({ land: S.land, lit, memories, signs: S.signs, filled: S.filled, city: S.city, weather: S.weather });
  await fadeTo('s07', 'white', 800, 300); Street.start(); Snd.land(S.land); Snd.street(true); placeName(`간판 거리 · 오늘 꿈의 날씨는 ${S.weather.name}`);
  setTimeout(() => hideGuide('#hint7'), 9000);
}
Street.onStep = () => Snd.step();
// 항상 떠 있는 여행자 정보 칸
const LANDNAME = { city:'도시', field:'들판', sea:'바다', forest:'숲길', sky:'구름 위' };
let lastInfo = '';
function placeName(t){ const el = $('#place'); el.textContent = t; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); }
Street.onProgress = ({ hovered, pos, signs }) => {
  const passed = signs.filter(s => s.cz > pos[2]).length;
  const nextS = signs.find(s => s.cz < pos[2] - 1);
  const where = nextS ? `다음 간판 · ${nextS.name}  ${Math.max(0, Math.round(pos[2] - nextS.cz))}m` : '거리의 끝';
  const key = passed + where;
  if (key !== lastInfo){ lastInfo = key;
    $('#infoName').textContent = S.name || '이름 없는 여행자'; $('#infoNo').textContent = 'No.' + String(S.no||0).padStart(4,'0');
    $('#infoWhere').textContent = `간판 거리 · ${LANDNAME[S.land] || '도시'} · ${S.weather ? S.weather.name : ''}`; $('#infoNext').textContent = where;
    $('#infoMem').innerHTML = Array.from({ length: 10 }, (_, i) => `<i class="${S.mems[i] ? 'on' : ''}"></i>`).join(''); }
  [...dotsEl.children].forEach((d, i) => { d.className = i < passed ? 'on' : i === passed ? 'now' : ''; if (signs[i]) d.dataset.n = signs[i].name; });
  $('#gl').classList.toggle('hot', !!hovered && Street.mode === 'walk');
};
Street.onPick = s => {
  curSign = s; hideGuide('#hint7');
  const img = $('#bigSign img'); img.hidden = s.empty; $('#emptySign').hidden = !s.empty;
  $('#nearMsg').textContent = s.empty ? '손을 대면 이 간판이 당신의 마음을 읽습니다' : '길게 누르면 이 간판의 꿈으로 들어갑니다';
  if (!s.empty) img.src = s.src.toDataURL ? s.src.toDataURL() : s.src.src;
  $('#gl').classList.add('blur'); near.classList.add('on'); $('#s07').classList.add('nearOn'); $('#nearUI').hidden = false; $('#hand').classList.remove('push');
  const hb = $('#handBtn'); hb.hidden = !Cam.ok; hb.textContent = '카메라로 손 대기';
  if (Cam.on) startHand(); // 01에서 카메라를 켰다면 바로 손 인식
};
function leaveNear(){ stopHand(); $('#s07').classList.remove('nearOn'); near.classList.remove('on'); $('#nearUI').hidden = true; $('#gl').classList.remove('blur'); resetGauge(); }
// 간판 밖(흐려진 도시)을 누르면 다시 걷기
near.addEventListener('click', () => { leaveNear(); Street.retreat(); });
const pf = $('#pressFill'); let touchedFn = null;
// 카메라로 손 대기: 손바닥을 카메라 가까이 펴서 1.5초 대고 있으면 들어감 (반투명 손이 실제 손을 따라 움직임)
let handStop = null;
function stopHand(){ if (handStop){ handStop(); handStop = null; } const h = $('#hand'); h.classList.remove('cam'); h.style.transform = ''; }
async function startHand(){
  const btn = $('#handBtn'), msg = $('#nearMsg'); if (handStop || !curSign) return;
  btn.textContent = '카메라를 켜는 중…';
  try { await Cam.open(); } catch (err){ btn.textContent = Cam.errText(err); return; }
  let lm; try { lm = await Cam.handModel(); } catch (err){ btn.textContent = '손 인식을 불러오지 못했어요 · 간판을 길게 눌러 주세요'; return; }
  if ($('#nearUI').hidden) return;
  btn.textContent = '손바닥을 카메라에 가까이 대 보세요'; msg.textContent = '손바닥을 펴서 카메라 가까이 대면 간판이 반응합니다';
  const hand = $('#hand'); hand.classList.add('cam'); let since = 0;
  handStop = Cam.each(lm, r => {
    const p = r.landmarks && r.landmarks[0];
    if (!p){ if (since){ since = 0; resetGauge(); } return; }
    let x0 = 1, x1 = 0, y0 = 1, y1 = 0; for (const q of p){ x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); }
    const cx = 1 - (x0 + x1)/2, cy = (y0 + y1)/2, size = Math.max(x1 - x0, y1 - y0);
    // 펼친 손: 네 손가락 끝이 둘째 마디보다 손목에서 멀리
    const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), open = [8,12,16,20].filter(t => d(p[t], p[0]) > d(p[t-2], p[0])).length >= 3;
    const near = size > .42 && open, sc = .7 + Math.min(1, size/.5)*.5;
    hand.style.transform = `translate(${((cx - .5)*560).toFixed(0)}px,${((cy - .55)*420).toFixed(0)}px) scale(${sc.toFixed(2)})`;
    hand.classList.toggle('push', near);
    if (near){ if (!since){ since = performance.now(); Snd.gauge(); $('#press').classList.add('on'); }
      const k = Math.min(1, (performance.now() - since)/1500); pf.style.strokeDashoffset = 383.3*(1-k); if (k >= 1 && touchedFn) touchedFn(); }
    else if (since){ since = 0; pf.style.strokeDashoffset = 383.3; $('#press').classList.remove('on'); }
  });
}
$('#handBtn').addEventListener('click', e => { e.stopPropagation(); startHand(); });
function resetGauge(){ pf.style.strokeDashoffset = 383.3; $('#press').classList.remove('on'); $('#hand').classList.remove('push'); }
{ // 간판에 손을 대고 길게 누르면 게이지가 차오름 → 들어가기
  const big = $('#bigSign'); let t0 = 0, raf = 0;
  const tick = () => { const k = Math.min(1, (performance.now()-t0)/1500); pf.style.strokeDashoffset = 383.3*(1-k); if (k >= 1) touched(); else raf = requestAnimationFrame(tick); };
  big.addEventListener('pointerdown', () => { if (!curSign) return; Snd.gauge(); $('#hand').classList.add('push'); $('#press').classList.add('on'); t0 = performance.now(); raf = requestAnimationFrame(tick); });
  const up = () => { cancelAnimationFrame(raf); if (pf.style.strokeDashoffset !== '0') resetGauge(); };
  big.addEventListener('pointerup', up); big.addEventListener('pointerleave', up);
  touchedFn = touched;
  async function touched(){ cancelAnimationFrame(raf); stopHand(); Street.stop(); Snd.street(false); if (!curSign.empty && curSign.id) Snd.enter();
    if (curSign.empty || !curSign.id){ await fadeTo('s10', 'white', 500, 150); enter10(curSign); }
    else { S.visits.push(curSign.id); $('#bigSign').classList.add('dive'); setTimeout(() => $('#bigSign').classList.remove('dive'), 2600); const m = $('#enterMsg'); m.classList.add('on'); await fadeTo('s08', 'white', 450, 1300); enter08(curSign);
      setTimeout(() => m.classList.remove('on'), 150); } }
}
window.__backToStreet = () => backToStreet();
async function backToStreet(){ leaveNear(); await fadeTo('s07', 'white', 500, 150); Street.start(); Street.retreat(); Snd.street(true); }

// ═════ 08 간판 안 · 09 감정 설명 카드 ═════
// 각 감정의 p5 인터랙션: p5/<감정 id>/index.html 을 넣으면 여기에 뜸 (예: p5/seollem/index.html)
const frame = $('#p5frame');
// 꿈마다 다른 배경 음악 — 테스트용. 마음에 안 들면 false 로 바꾸면 꺼짐
const DREAM_BGM = true;
async function enter08(s){
  const e = MP.emo(s.id); fillCard(e); S.in08 = { id: s.id, at: Date.now() };
  frame.hidden = true; frame.removeAttribute('src');
  // p5로 만든 감정 인터랙션이 있는 감정 (p5/<감정 id>/index.html)
  if (DREAM_BGM) Snd.bgm(e.id);
  const P5 = { seollem: true, oeroum: true, huimang: true, bunno: true, geurium: true, jeulgeoum: true, pyeonan: true, buran: true };
  if (P5[e.id]){ frame.src = `p5/${e.id}/index.html`; frame.hidden = false; }
  showHow(e.id, 1400);
}
// ── 꿈 속 안내: 감정마다 무엇을 해 보면 되는지 — 해 보면(또는 잠시 뒤) 사라짐, '?'를 누르면 다시 보임
const HOW = {
  seollem:   ['커서를 천천히 움직여 보세요', '지나가는 자리마다 설렘이 살며시 비켜나고, 반짝이는 꼬리가 따라와요', 'move'],
  oeroum:    ['별에 커서를 가까이 가져가 보세요', '가장 가까운 별 하나만 또렷해지지만 자꾸 멀어져요 · 끝까지 따라가 닿아 보세요', 'move'],
  huimang:   ['화면을 길게 꾹 눌러 보세요', '누르는 만큼 빛이 끝없이 자라고, 손을 떼면 위로 떠올라요', 'press'],
  bunno:     ['조각을 잡아당겼다가 놓아 보세요', '화면을 마구 휘저을수록 분노가 달아올라요', 'press'],
  geurium:   ['커서를 한 자리에 가만히 두고 기다려 보세요', '흩어진 기억이 천천히 모여 또렷해져요 · 지나간 자리엔 잔상이 남아요', 'wait'],
  jeulgeoum: ['아무 곳이나 눌러 보세요', '팡! 하고 터져요 · 연달아 누르면 점점 더 크게', 'press'],
  pyeonan:   ['커서로 방울을 살랑살랑 쓰다듬어 보세요', '쓰다듬은 방울은 힘을 빼고 아주 천천히 아래로 가라앉아요', 'move'],
  buran:     ['화면을 길게 꾹 눌러 보세요', '누르고 있는 동안 금이 번져요 · 손을 떼면 천천히 아물어요', 'press']
};
let howTimer = 0, howOff = null;
function hideHow(){ $('#howto').classList.remove('on'); clearTimeout(howTimer); if (howOff){ howOff(); howOff = null; } }
function showHow(id, delay = 0){
  const h = HOW[id]; hideHow(); if (!h) return;
  $('#howT').textContent = h[0]; $('#howS').textContent = h[1];
  howTimer = setTimeout(() => {
    $('#howto').classList.add('on'); const t0 = Date.now();
    howTimer = setTimeout(hideHow, h[2] === 'wait' ? 11000 : 14000);
    // 해 보면 사라짐 (최소 3.5초는 보여 줌)
    const hook = () => { let w; try { w = frame.contentWindow; } catch(e) { return; } if (!w) return;
      let dist = 0, lx = null, ly = null;
      const done = () => { const left = Math.max(0, 3500 - (Date.now() - t0)); clearTimeout(howTimer); howTimer = setTimeout(hideHow, left + 1200); off(); };
      const down = () => { if (h[2] === 'press') done(); };
      const mv = e => { if (lx != null) dist += Math.hypot(e.clientX - lx, e.clientY - ly); lx = e.clientX; ly = e.clientY; if (h[2] === 'move' && dist > 500) done(); };
      const off = () => { try { w.removeEventListener('pointerdown', down); w.removeEventListener('pointermove', mv); } catch(e) {} };
      w.addEventListener('pointerdown', down); w.addEventListener('pointermove', mv); howOff = off; };
    if (!frame.hidden) hook();
  }, delay);
}
$('#exit8').addEventListener('click', async () => { Snd.bgmStop(); hideHow(); if (S.in08){ S.stay = S.stay || {}; S.stay[S.in08.id] = (S.stay[S.in08.id] || 0) + Date.now() - S.in08.at; S.in08 = null; } closeCard(); frame.hidden = true; frame.removeAttribute('src'); await backToStreet(); });
$('#qbtn').addEventListener('click', () => { $('#card').classList.add('on'); if (S.in08) showHow(S.in08.id); });
const closeCard = () => $('#card').classList.remove('on');
$('#close9').addEventListener('click', closeCard);
window.addEventListener('keydown', e => { if (e.key === 'Escape') closeCard(); });
function fillCard(e){
  $('#cName').textContent = e.name; $('#cScene').textContent = e.scene;
  [0,1,2].forEach(i => $('#ic'+i).src = `assets/icon/${e.id}_${i}.png`);
  const tl = { future:'미래', present:'현재', past:'과거' }[e.time];
  $('#cNum').textContent = `정서 ${e.v > 0 ? '+' : ''}${e.v.toFixed(2)} / 각성 ${e.a.toFixed(2)} / ${tl}`;
  const [c, r] = MP.grid(e.v, e.a); let h = '';
  for (let y = 0; y <= 10; y++) for (let x = 0; x <= 20; x++) h += `<i class="${x===10||y===5?'ax':''}" style="left:${x*23}px;top:${y*20}px"></i>`;
  h += `<i class="me" style="left:${Math.round(c)*23}px;top:${Math.round(r)*20}px;background:${e.col[0]}"></i>`;
  $('#cGrid').innerHTML = h;
}

// ═════ 10 빈 간판 · 그래픽 생성기 ═════
{
  const $ = s => document.querySelector(s);
  let inited = false, sign = null;
  window.enter10 = s => {
    sign = s; $('#msg10').textContent = '';
    if (!inited){ inited = true;
      let h = ''; for (let y = 0; y <= 10; y++) for (let x = 0; x <= 20; x++) h += `<i class="${x===10||y===5?'ax':''}" style="left:${(x*27.039).toFixed(2)}px;top:${(y*23.512).toFixed(2)}px"></i>`;
      $('#padGrid').innerHTML = h;
      Gen.init($('#gen'), { sv: $('#slV'), sa: $('#slA'), pad: $('#padHit'), dot: $('#padDot') }, S.signImgs, (I, st) => {
        $('#iM').textContent = I.morph; $('#iR').textContent = I.rhythm; $('#iT').textContent = I.tex; $('#iN').textContent = I.near.name;
        $('#valV').textContent = (st.v > 0 ? '+' : '') + st.v.toFixed(2); $('#valA').textContent = st.a.toFixed(2);
      });
      for (const id of ['#slV','#slA','#padHit']) $(id).addEventListener('pointerdown', () => $('#hint10').classList.add('off'));
    }
    Gen.start();
  };
  const back = async () => { Gen.stop(); await window.__backToStreet(); };
  $('#back10').addEventListener('click', back);
  $('#hang10').addEventListener('click', async () => { const img = Gen.snapshot(900); Street.setFilled(sign.slot, img); S.filled[sign.slot] = img;
    S.hung = img; S.mine = { v: Gen.state.v, a: Gen.state.a }; S.visits.push('mine'); await back(); });
  $('#save10').addEventListener('click', async () => {
    const msg = $('#msg10');
    try { const dl = dlP ? await Promise.race([dlP, new Promise(r => setTimeout(() => r(null), 1500))]) : null;
      if (!dl){ const blob = await new Promise(r => (typeof Gen !== 'undefined' && msg.id === 'msg10' ? Gen.snapshot(1400) : document.querySelector('#rec11')).toBlob(r, 'image/png'));
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = msg.id === 'msg10' ? '몽표_나의간판.png' : '몽표_꿈여정표.png'; document.body.appendChild(a); a.click(); a.remove(); msg.textContent = '저장했어요.'; return; }
      const blob = await new Promise(r => Gen.snapshot(1400).toBlob(r, 'image/png'));
      await dl.save({ filename: '몽표_나의간판.png', data: blob }); msg.textContent = '저장했어요.';
    } catch(e){ msg.textContent = '저장하지 않았어요.'; }
  });
}

// ═════ 11 깨어나기 · 꿈 여정표 (피그마 '11 깨어나기 - 여정표') ═════
{
  const $ = q => document.querySelector(q);
  // 깨어나기: 꿈이 어둠으로 닫혔다가, 01의 그 눈이 두어 번 깜빡이며 떠지고 여정표가 보임
  const eye = $('#wakeEye');
  $('#wake').addEventListener('click', async () => { Street.stop(); Snd.street(false); Snd.wake();
    veil.classList.add('black'); veil.style.transitionDuration = '1000ms'; veil.classList.add('show'); await wait(1400);
    eye.classList.remove('open'); eye.classList.add('on'); show('s11'); $('#s11').classList.add('waking'); enter11(true);
    veil.style.transitionDuration = '0ms'; veil.classList.remove('show'); await wait(40); veil.style.transitionDuration = ''; veil.classList.remove('black');
    void eye.offsetWidth; eye.classList.add('open'); await wait(3300); eye.classList.remove('on', 'open'); $('#s11').classList.remove('waking'); play11(); });
  $('#again').addEventListener('click', () => location.reload());
  const pt = id => { if (id === 'mine') return S.mine ? { v:S.mine.v, a:S.mine.a, name:'나의 간판' } : null; const e = MP.emo(id); return e ? { v:e.v, a:e.a, name:e.name } : null; };
  // 점 격자 위에 지나온 꿈 경로
  function grid(c, x0, y0, W, H, dot, ids, labels, prog){
    for (let j = 0; j <= 10; j++) for (let i = 0; i <= 20; i++){ c.fillStyle = (i===10||j===5) ? '#B9A2AF' : '#777'; c.beginPath(); c.arc(x0 + i*W/20, y0 + j*H/10, dot/2, 0, 7); c.fill(); }
    const P = ids.map(id => [id, pt(id)]).filter(q => q[1]).map(([id, p]) => { const [col,row] = MP.grid(p.v, p.a); return [x0 + col*W/20, y0 + row*H/10, p.name, dotCol(id)]; });
    // prog: 0 → 첫 점만, 1 → 두 번째 점까지 … (소수면 선이 그 사이를 그려 가는 중)
    const pr = prog == null ? P.length : prog, last = Math.floor(pr), f = pr - last;
    c.strokeStyle = '#987D8D'; c.lineWidth = labels ? 4 : 2.2; c.lineJoin = 'round'; c.lineCap = 'round'; c.beginPath();
    P.forEach(([x,y],i) => { if (i > last + 1) return; if (!i) return c.moveTo(x,y); if (i === last + 1){ const [px,py] = P[i-1]; c.lineTo(px + (x-px)*f, py + (y-py)*f); } else c.lineTo(x,y); }); c.stroke();
    if (prog != null && last + 1 < P.length){ const [px,py] = P[last], [x,y] = P[last+1]; c.fillStyle = 'rgba(152,125,141,.35)'; c.beginPath(); c.arc(px + (x-px)*f, py + (y-py)*f, 13, 0, 7); c.fill(); }
    P.forEach(([x,y,n], i) => { if (i > last) return; const pop = prog != null && i === last ? Math.min(1, f*4) : 1; c.globalAlpha = pop; c.fillStyle = labels ? '#987D8D' : P[i][3]; c.beginPath(); c.arc(x, y, (labels ? 9 : 5)*(.6 + .4*pop), 0, 7); c.fill(); c.globalAlpha = 1;
      if (labels){ c.font = '700 16px "Noto Serif KR",serif'; c.textAlign = 'center'; c.fillText(n, x, y + 30); } });
  }
  // 여정표의 '꿈의 경로' 점: 감정 색을 살짝 반영 (기본 보라와 섞음) — 왼쪽 큰 지도는 그대로 보라
  const mix = (h1, h2, k) => { const a = [1,3,5].map(i => parseInt(h1.slice(i, i+2), 16)), b = [1,3,5].map(i => parseInt(h2.slice(i, i+2), 16));
    return '#' + a.map((v, i) => Math.round(v + (b[i] - v)*k).toString(16).padStart(2, '0')).join(''); };
  const dotCol = id => { const e = id !== 'mine' && MP.emo(id); return e ? mix('#987D8D', e.col[0], .6) : '#987D8D'; };
  const pad2 = n => String(n).padStart(2,'0');
  let ids11 = [], anim11 = 0;
  function enter11(wait){
    ids11 = S.visits.slice(); stamped = false;
    const g = $('#map11'), gc = g.getContext('2d'); g.width = 1420; g.height = 640; gc.setTransform(2,0,0,2,0,0); gc.clearRect(0,0,710,320);
    grid(gc, 3, 3, 701.8, 306.1, 5.88, ids11, true, 0);
    const row = $('#signs11'); row.innerHTML = '';
    ids11.forEach(id => { const im = id === 'mine' ? S.hung : S.signImgs[id]; if (!im) return;
      const fr = id === 'mine' ? { h: .946 } : S.signs[id].frame, k = 150/(im.height*fr.h);
      const el = new Image(); el.src = im.toDataURL(); el.style.height = (im.height*k) + 'px'; el.style.width = (im.width*k) + 'px'; row.appendChild(el); });
    if (!row.children.length) row.innerHTML = '<span class="empty11">아직 들어간 꿈 간판이 없어요</span>';
    row.scrollLeft = 0; requestAnimationFrame(fade11);
    $('#hint11a').classList.add('off'); $('#hint11b').classList.add('off');
    $('#wx11').textContent = S.weather ? `오늘 꿈의 날씨 · ${S.weather.name}` : '';
    drawReceipt(ids11);
    $('#stamp11').classList.remove('on');
    if (!wait) play11();
  }
  // 여정표 그려지기: 지나온 순서대로 선이 천천히 이어지고, 닿는 점마다 간판이 하나씩 놓임 → 마지막에 도장
  function play11(){
    cancelAnimationFrame(anim11);
    const g = $('#map11'), gc = g.getContext('2d'), imgs = [...$('#signs11').querySelectorAll('img')], n = Math.max(1, ids11.length), SEG = 900, t0 = performance.now();
    let shown = -1;
    const step = now => { const p = Math.min(n - 1 + .999, (now - t0)/SEG);
      gc.clearRect(0,0,710,320); grid(gc, 3, 3, 701.8, 306.1, 5.88, ids11, true, ids11.length ? p : 0);
      const k = Math.floor(p); while (shown < k && shown < imgs.length - 1){ shown++; imgs[shown].classList.add('on'); Snd.step && Snd.step(); follow11(imgs[shown]); }
      if (p < n - 1 + .999 && ids11.length > 1) anim11 = requestAnimationFrame(step);
      else { imgs.forEach(i => i.classList.add('on')); gc.clearRect(0,0,710,320); grid(gc, 3, 3, 701.8, 306.1, 5.88, ids11, true);
        setTimeout(() => { $('#stamp11').classList.add('on'); Snd.stamp(); stamped = true; drawReceipt(ids11);
          if (row11.scrollWidth > row11.clientWidth + 4) $('#hint11a').classList.remove('off');
          setTimeout(() => $('#hint11b').classList.remove('off'), 900); }, 500); } };
    anim11 = requestAnimationFrame(step);
  }
  // 들어간 꿈 간판: 넘치면 양 끝이 부드럽게 흐려지고, 옆으로 넘겨 볼 수 있음 (휠 · 끌기)
  const row11 = $('#signs11');
  function fade11(){ const r = row11, max = r.scrollWidth - r.clientWidth; r.classList.toggle('fl', r.scrollLeft > 2); r.classList.toggle('fr', max - r.scrollLeft > 2); }
  function follow11(el){ const r = row11, R = el.offsetLeft + el.offsetWidth - r.clientWidth + 40; if (R > r.scrollLeft) r.scrollTo({ left: R, behavior: 'smooth' }); }
  row11.addEventListener('scroll', () => { fade11(); if (row11.classList.contains('fl')) hideGuide('#hint11a'); }, { passive: true });
  addEventListener('resize', fade11);
  row11.addEventListener('wheel', e => { if (row11.scrollWidth <= row11.clientWidth) return; const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; e.preventDefault(); row11.scrollLeft += d; }, { passive: false });
  { let dx = null, sl = 0; row11.addEventListener('pointerdown', e => { if (row11.scrollWidth <= row11.clientWidth) return; dx = e.clientX; sl = row11.scrollLeft; row11.classList.add('drag'); row11.setPointerCapture(e.pointerId); e.preventDefault(); });
    row11.addEventListener('pointermove', e => { if (dx == null) return; const k = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--k')) || 1; row11.scrollLeft = sl - (e.clientX - dx)/k; });
    const up = () => { dx = null; row11.classList.remove('drag'); }; row11.addEventListener('pointerup', up); row11.addEventListener('pointercancel', up); }
  let stamped = false;
  const STAMP11 = new Image(); STAMP11.src = 'assets/fig/stamp11.png';
  function drawReceipt(ids){
    const c = $('#rec11'), x = c.getContext('2d'), K = 2; c.width = 431*K; c.height = 759*K; x.scale(K,K);
    x.fillStyle = '#fff'; x.fillRect(0,0,431,759);
    x.strokeStyle = '#8F7A86'; x.setLineDash([1.5,2.5]); x.lineWidth = 1.2; x.strokeRect(.75,.75,429.5,757.5); x.setLineDash([]);
    const T = (t, X, Y, size, w, col, al='left') => { x.font = `${w} ${size}px "Noto Serif KR",serif`; x.fillStyle = col; x.textAlign = al; x.textBaseline = 'top'; x.fillText(t, X, Y); };
    T('꿈 여정표', 216, 39, 24, 700, '#987D8D', 'center');
    T(`입장 번호 ${String(S.no||0).padStart(4,'0')}`, 216, 87, 12, 900, '#777', 'center');
    x.strokeStyle = '#D9D9D9'; x.setLineDash([3,3]); x.beginPath(); x.moveTo(27,124.5); x.lineTo(406,124.5); x.stroke(); x.setLineDash([]);
    const now = new Date(), d = S.slept || now, tm = t => `${pad2(t.getHours())} : ${pad2(t.getMinutes())}`;
    // 여정 기록: 처음 들어간 꿈 · 가장 오래 머문 꿈 · 가장 많이 고른 감정 · 꿈의 날씨
    const nm = id => id === 'mine' ? '나의 간판' : (MP.emo(id) || {}).name || '-';
    const first = ids.find(i => i !== 'mine'), stay = S.stay || {}, longest = Object.keys(stay).sort((a,b) => stay[b] - stay[a])[0];
    const dur = ms => { const sec = Math.max(1, Math.round(ms/1000)); return sec >= 60 ? `${Math.floor(sec/60)}분 ${sec%60}초` : `${sec}초`; };
    const cnt = {}; S.mems.forEach(o => cnt[o.emo] = (cnt[o.emo] || 0) + 1); const topE = Object.keys(cnt).sort((a,b) => cnt[b] - cnt[a])[0];
    T(S.name || '이름 없는 여행자', 27, 151, 11, 700, '#777'); T(`${d.getFullYear()}.${pad2(d.getMonth()+1)}.${pad2(d.getDate())}`, 27, 167, 11, 700, '#777');
    const rows = [['잠든 시각', tm(d)], ['깨어난 시각', tm(now)], null,
      ['처음 들어간 꿈', first ? nm(first) : '-'], ['오래 머문 꿈', longest ? `${nm(longest)} · ${dur(stay[longest])}` : '-'],
      ['많이 고른 감정', topE ? `${nm(topE)} ${cnt[topE]}개` : '-'], ['꿈의 날씨', S.weather ? S.weather.name : '-']];
    rows.forEach((r, i) => { if (!r) return; T(r[0], 27, 199 + i*15, 10.5, 700, '#9a9a9a'); T(r[1], 108, 199 + i*15, 10.5, 700, '#777'); });
    T('고른 기억', 27, 324, 11, 700, '#777');
    // 만든 간판
    // 원 테두리: 피그마처럼 연보라 점선 (여정표 테두리와 같은 결)
    const ring = (cx, cy, r) => { x.strokeStyle = '#8F7A86'; x.lineWidth = 1.2; x.setLineDash([1.5, 2.5]); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.stroke(); x.setLineDash([]); };
    ring(251+77.5, 155+78.5, 77.5);
    if (S.hung){ x.save(); x.beginPath(); x.arc(328.5, 233.5, 76, 0, 7); x.clip(); x.drawImage(S.hung, 252, 157, 153, 153); x.restore(); }
    else T('만든 간판', 328.5, 227, 12, 900, '#777', 'center');
    // 고른 기억 10칸
    const XS = [27, 106, 186, 263, 341];
    for (let k = 0; k < 10; k++){ const cx = XS[k%5] + 29.5, cy = (k < 5 ? 350 : 429) + 30; ring(cx, cy, 29.5);
      const o = S.mems[k], im = o && S.objImgs[o.id]; if (im){ const s = 40/Math.max(im.width, im.height); x.filter = 'grayscale(1)'; x.drawImage(im, cx - im.width*s/2, cy - im.height*s/2, im.width*s, im.height*s); x.filter = 'none'; } }
    if (stamped && STAMP11.complete) x.drawImage(STAMP11, 26, 25, 80, 80);
    T('꿈의 경로', 27, 522, 11, 700, '#777');
    grid(x, 30, 570, 365, 157.5, 2.9, ids, false);
  }
  $('#save11').addEventListener('click', async () => {
    const msg = $('#msg11'); hideGuide('#hint11b');
    try { const dl = dlP ? await Promise.race([dlP, new Promise(r => setTimeout(() => r(null), 1500))]) : null;
      if (!dl){ const blob = await new Promise(r => (typeof Gen !== 'undefined' && msg.id === 'msg10' ? Gen.snapshot(1400) : document.querySelector('#rec11')).toBlob(r, 'image/png'));
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = msg.id === 'msg10' ? '몽표_나의간판.png' : '몽표_꿈여정표.png'; document.body.appendChild(a); a.click(); a.remove(); msg.textContent = '저장했어요.'; return; }
      const blob = await new Promise(r => $('#rec11').toBlob(r, 'image/png'));
      await dl.save({ filename: '몽표_꿈여정표.png', data: blob }); msg.textContent = '저장했어요.';
    } catch(e){ msg.textContent = '저장하지 않았어요.'; }
  });
}

// ═════ 12 꿈 보관소: 꿈을 한 줄로 적어 맡기고, 지금까지 맡긴 꿈을 다시 꺼내 봄 (이 기기에 저장) ═════
{
  const KEY = 'mp_archive', MAXN = 40;
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch(e) { return []; } };
  const store = list => { for (let i = 0; i < 12; i++){ try { localStorage.setItem(KEY, JSON.stringify(list)); return true; }
      catch(e){ const old = [...list].reverse().find(r => r.rec); if (!old) break; old.rec = ''; } }   // 자리가 모자라면 오래된 여정표 그림부터 덜어 냄
    return false; };
  const ymd = d => `${d.getFullYear()}.${pad2(d.getMonth()+1)}.${pad2(d.getDate())}`, hm = d => `${pad2(d.getHours())} : ${pad2(d.getMinutes())}`;
  const emoName = id => id === 'mine' ? '내가 만든 간판' : (MP.emo(id) || {}).name || id;
  const emoCol = id => id === 'mine' ? '#987D8D' : ((MP.emo(id) || {}).col || ['#987D8D'])[0];
  let pending = null, keptId = null;

  function snapshot(){
    const c = document.querySelector('#rec11'), t = document.createElement('canvas'); t.width = 431*1.5; t.height = 759*1.5;
    const x = t.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, t.width, t.height); x.drawImage(c, 0, 0, t.width, t.height);
    return t.toDataURL('image/jpeg', .86);
  }
  function card(r, isNew){
    const el = document.createElement('div'); el.className = 'kc' + (isNew ? ' new' : '');
    el.innerHTML = `<div class="kp"><img alt=""></div><p class="kd"></p><div class="kdots"></div><p class="kn"></p>`;
    if (r.rec) el.querySelector('img').src = r.rec;
    el.querySelector('.kd').textContent = r.date;
    el.querySelector('.kdots').innerHTML = r.visits.slice(0, 12).map(id => `<i style="background:${emoCol(id)}"></i>`).join('');
    el.querySelector('.kn').textContent = r.note || '— 말없이 맡긴 꿈';
    el.querySelector('.kp').addEventListener('click', () => { if (!kRow.moved) openView(r); });
    return el;
  }
  const kRow = $('#kRow');
  function fadeK(){ const max = kRow.scrollWidth - kRow.clientWidth; kRow.classList.toggle('fl', kRow.scrollLeft > 2); kRow.classList.toggle('fr', max - kRow.scrollLeft > 2); }
  kRow.addEventListener('scroll', () => { fadeK(); hideGuide('#hint12b'); }, { passive: true });
  kRow.addEventListener('wheel', e => { if (kRow.scrollWidth <= kRow.clientWidth) return; e.preventDefault(); kRow.scrollLeft += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; }, { passive: false });
  { let dx = null, sl = 0; kRow.addEventListener('pointerdown', e => { kRow.moved = false; if (kRow.scrollWidth <= kRow.clientWidth) return; dx = e.clientX; sl = kRow.scrollLeft; });
    kRow.addEventListener('pointermove', e => { if (dx == null) return; const k = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--k')) || 1;
      if (Math.abs(e.clientX - dx) > 6){ kRow.moved = true; kRow.classList.add('drag'); } if (kRow.moved) kRow.scrollLeft = sl - (e.clientX - dx)/k; });
    const up = () => { dx = null; kRow.classList.remove('drag'); setTimeout(() => kRow.moved = false, 0); }; addEventListener('pointerup', up); addEventListener('pointercancel', up); }

  function renderShelf(list, newId){
    kRow.innerHTML = ''; kRow.scrollLeft = 0;
    list.forEach(r => kRow.appendChild(card(r, r.id === newId)));
    const empties = Math.max(0, 4 - list.length);
    for (let i = 0; i < empties; i++){ const e = document.createElement('div'); e.className = 'kc empty'; e.innerHTML = '<div class="kp">다음 꿈을 기다려요</div>'; kRow.appendChild(e); }
    $('#kCnt').textContent = list.length ? `지금까지 맡긴 꿈 ${list.length}개 · 이 기기에 보관돼요` : '아직 맡긴 꿈이 없어요';
    [...kRow.children].forEach((c, i) => setTimeout(() => c.classList.add('on'), 120 + i*90));
    requestAnimationFrame(fadeK);
  }
  function setMode(m){ $('#kWrite').classList.toggle('off', m !== 'write'); $('#kShelf').classList.toggle('off', m !== 'shelf'); }

  async function openKeep(){
    $('#kView').hidden = true; $('#kSeal').classList.remove('on');
    const rec = $('#kRec'); rec.className = 'a'; rec.removeAttribute('style');
    if (keptId){ renderShelf(load(), null); rec.classList.add('gone'); setMode('shelf'); }
    else {
      const now = new Date(), slept = S.slept || now;
      pending = { id: Date.now(), no: S.no || 0, name: S.name || '이름 없는 여행자', date: ymd(slept), slept: hm(slept), woke: hm(now),
        land: (MP.LANDS.find(l => l.id === S.land) || {}).name || '', weather: S.weather ? S.weather.name : '', visits: S.visits.slice(), note: '', rec: snapshot() };
      rec.src = pending.rec; $('#kNote').value = ''; $('#kCount').textContent = '0 / 40';
      $('#kInfo').innerHTML = `${pending.name} · 입장 번호 ${String(pending.no).padStart(4,'0')}<br>${pending.date} · 잠든 시각 ${pending.slept} · 깨어난 시각 ${pending.woke}<br>${pending.visits.length ? '들어간 꿈 ' + pending.visits.map(emoName).join(', ') : '들어간 꿈이 없어요'}`;
      $('#hint12a').classList.remove('off'); setMode('write');
    }
    await fadeTo('s12', 'white', 600, 150);
    if (!keptId) setTimeout(() => $('#kNote').focus({ preventScroll: true }), 300);
  }
  $('#keep11').addEventListener('click', () => { hideGuide('#hint11b'); openKeep(); });
  $('#kNote').addEventListener('input', e => { $('#kCount').textContent = `${e.target.value.length} / 40`; if (e.target.value) hideGuide('#hint12a'); });
  $('#kNote').addEventListener('keydown', e => { if (e.key === 'Enter') $('#kSave').click(); });

  // 보관하기: 여정표가 작아지며 보관소 맨 앞 칸에 꽂히고, 봉인이 찍힘
  $('#kSave').addEventListener('click', async () => {
    if (!pending || keptId) return;
    pending.note = $('#kNote').value.trim().slice(0, 40);
    const list = load(); list.unshift(pending); while (list.length > MAXN) list.pop();
    const ok = store(list); keptId = pending.id; Snd.paper();
    renderShelf(list, keptId); setMode('shelf');
    await wait(60);
    const slot = kRow.querySelector('.kc.new .kp'), rec = $('#kRec');
    const L = 64 + slot.offsetLeft - kRow.scrollLeft + 8, T = 160 + slot.parentElement.offsetTop + slot.offsetTop + 8 + 22;
    rec.classList.add('fly'); Object.assign(rec.style, { left: L + 'px', top: (160 + 22 + 8) + 'px', width: (200 - 16) + 'px', height: (352 - 16) + 'px' });
    await wait(1350);
    slot.parentElement.classList.add('landed'); rec.classList.add('gone');
    const seal = $('#kSeal'); Object.assign(seal.style, { left: (64 + slot.offsetLeft - kRow.scrollLeft + 200 - 40) + 'px', top: (160 + 22 - 18) + 'px' });
    seal.classList.add('on'); Snd.stamp();
    if (!ok) $('#kCnt').textContent = '이 기기에 저장 공간이 없어, 이번 꿈은 잠시만 보관돼요';
    $('#hint12b').classList.remove('off');
  });
  $('#kRow').addEventListener('scroll', () => $('#kSeal').classList.remove('on'), { passive: true });
  const back11 = async () => { await fadeTo('s11', 'white', 500, 120); };
  $('#kBack').addEventListener('click', back11); $('#kBack2').addEventListener('click', back11);
  $('#kAgain').addEventListener('click', () => location.reload());

  // 맡긴 꿈 다시 보기
  function openView(r){
    Snd.paper();
    $('#vDate').textContent = r.date; $('#vWho').textContent = `${r.name} · 입장 번호 ${String(r.no).padStart(4,'0')} · 잠든 시각 ${r.slept} · 깨어난 시각 ${r.woke}`;
    $('#vNote').textContent = r.note ? `“${r.note}”` : '— 말없이 맡긴 꿈';
    $('#vEmo').innerHTML = r.visits.length ? r.visits.map(id => `<span><i style="background:${emoCol(id)}"></i>${emoName(id)}</span>`).join('') : '<span>들어간 꿈이 없어요</span>';
    $('#vLand').textContent = [r.land, r.weather].filter(Boolean).join(' · ') || '-';
    const v = $('#vRec'); if (r.rec){ v.src = r.rec; v.hidden = false; } else v.hidden = true;
    const kv = $('#kView'); kv.hidden = false; requestAnimationFrame(() => kv.classList.add('on'));
  }
  const closeView = () => { const kv = $('#kView'); kv.classList.remove('on'); setTimeout(() => kv.hidden = true, 450); };
  $('#kClose').addEventListener('click', closeView);
  addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#kView').hidden) closeView(); });
}

// ═════ 공통 마감: 버튼 소리 · 소리 켜고 끄기 · 거리 질감 ═════
{
  document.addEventListener('click', e => { if (e.target.closest('.btn, #tray button.full, .lc')) Snd.click(); }, true);
  document.addEventListener('pointerover', e => { const b = e.target.closest('.btn'); if (b && !b.contains(e.relatedTarget)) Snd.hover(); });
  const sb = document.querySelector('#soundBtn'), paint = () => { sb.textContent = Snd.on ? '소리 켬' : '소리 끔'; sb.classList.toggle('off', !Snd.on); };
  sb.addEventListener('click', e => { e.stopPropagation(); Snd.toggle(); paint(); }); paint();
  // 필름 그레인: 고운 입자 몇 장을 번갈아 보여 줌 (긁힘·얼룩 없이 부드럽게)
  const frames = [0,1,2].map(() => { const c = document.createElement('canvas'); c.width = 300; c.height = 300; const x = c.getContext('2d');
    const d = x.createImageData(300, 300); for (let i = 0; i < d.data.length; i += 4){ const v = 128 + (Math.random()+Math.random()-1)*60; d.data[i] = d.data[i+1] = d.data[i+2] = v; d.data[i+3] = 255; }
    x.putImageData(d, 0, 0); return c.toDataURL(); });
  const c = { toDataURL: () => frames[0] };
  let gi = 0; setInterval(() => { const g = document.querySelector('#grunge'); if (g && g.offsetParent) g.style.backgroundImage = `url(${frames[gi = (gi+1) % 3]})`; }, 90);
  document.querySelector('#grunge').style.backgroundImage = `url(${c.toDataURL()})`;

}
}
