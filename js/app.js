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
const fit = () => document.documentElement.style.setProperty('--k', Math.min(innerWidth/1440, innerHeight/900));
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
  // 1) 모든 여행자가 함께 세는 입장 번호 (사이트 어디서 들어오든 같은 줄)
  try {
    const r = await Promise.race([fetch('https://countapi.mileshilliard.com/api/v1/hit/mongpyo-nbhb-entry-20261203', { cache: 'no-store' }), wait(3500).then(() => null)]);
    if (r && r.ok){ const j = await r.json(); const n = parseInt(j && j.value, 10); if (n > 0){ S.no = n; return n; } }
  } catch(e) {}
  // 2) 함께 쓰는 저장소
  try {
    const db = dbP ? await Promise.race([dbP, wait(4000).then(() => null)]) : null;
    if (db){
      const at = Date.now();
      await db.collection('visits').add({ at });
      const snap = await db.collection('visits').where('at', '<=', at).limit(1000).get();
      S.no = snap.size; return S.no;
    }
  } catch(e) {}
  // 3) 이 기기 안에서만
  let n = 1; try { n = (+localStorage.getItem('mp_no2') || 0) + 1; localStorage.setItem('mp_no2', n); } catch(e) {}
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
  await fadeTo('s07', 'white', 800, 300); Street.start(); Snd.land(S.land); Snd.street(true); placeName(`오늘 꿈의 날씨는 ${S.weather.name}`);
  $('#hint7').classList.remove('off'); walks7 = 0; setTimeout(() => hideGuide('#hint7'), 30000);
}
// 걷는 법 안내: 몇 걸음 걸어 보면 사라짐
let walks7 = 0;
const walked7 = () => { if (++walks7 >= 3) hideGuide('#hint7'); };
$('#gl').addEventListener('pointerup', walked7);
addEventListener('keydown', e => { if ($('#s07').classList.contains('on') && ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' ','w','s'].includes(e.key)) walked7(); });
Street.onStep = () => Snd.step();
// 항상 떠 있는 여행자 정보 칸
const LANDNAME = { city:'도시', field:'들판', sea:'바다', forest:'숲길', sky:'구름 위' };
let lastInfo = '';
function placeName(t){ const el = $('#place'); el.textContent = t; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); }
Street.onProgress = ({ hovered, pos, signs }) => {
  const passed = signs.filter(s => s.cz > pos[2]).length;
  const nextS = signs.find(s => s.cz < pos[2] - 1);
  const where = nextS ? `다음 간판 ${nextS.name}  ${Math.max(0, Math.round(pos[2] - nextS.cz))}m` : '거리의 끝';
  const key = passed + where;
  if (key !== lastInfo){ lastInfo = key;
    $('#infoName').textContent = S.name || '이름 없는 여행자'; $('#infoNo').textContent = 'No.' + String(S.no||0).padStart(4,'0');
    $('#infoWhere').textContent = `${LANDNAME[S.land] || '도시'}의 간판 거리${S.weather ? ', ' + S.weather.name : ''}`; $('#infoNext').textContent = where;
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
  let lm; try { lm = await Cam.handModel(); } catch (err){ btn.textContent = '손 인식을 불러오지 못했습니다. 간판을 길게 누릅니다'; return; }
  if ($('#nearUI').hidden) return;
  btn.textContent = '손바닥을 카메라에 가까이 댑니다'; msg.textContent = '손바닥을 펴서 카메라 가까이 대면 간판이 반응합니다';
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
  seollem:   ['커서를 천천히 움직입니다', '지나는 자리마다 설렘이 살며시 비켜나고, 반짝이는 꼬리가 따라옵니다', 'move'],
  oeroum:    ['별에 커서를 가까이 가져갑니다', '가장 가까운 별 하나만 또렷해지지만 자꾸 멀어집니다. 끝까지 따라가면 잠시 머뭅니다', 'move'],
  huimang:   ['화면을 길게 꾹 누릅니다', '누르는 만큼 빛이 끝없이 자라고, 손을 떼면 위로 떠오릅니다', 'press'],
  bunno:     ['조각을 잡아당겼다가 놓습니다', '화면을 휘저을수록 분노가 달아오릅니다', 'press'],
  geurium:   ['커서를 천천히 이리저리 움직입니다', '지나간 자리마다 기억의 잔상이 겹겹이 남고, 잠시 머물면 흩어진 기억이 모여듭니다', 'move'],
  jeulgeoum: ['아무 곳이나 누릅니다', '팡! 하고 터집니다. 연달아 누를수록 더 크게 터집니다', 'press'],
  pyeonan:   ['커서로 방울을 살랑살랑 쓰다듬습니다', '쓰다듬은 방울은 힘을 빼고 아주 천천히 가라앉습니다', 'move'],
  buran:     ['화면을 길게 꾹 누릅니다', '누르는 동안 금이 번지고, 손을 떼면 천천히 아뭅니다', 'press']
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
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = msg.id === 'msg10' ? '몽표_나의간판.png' : '몽표_꿈여정표.png'; document.body.appendChild(a); a.click(); a.remove(); msg.textContent = '저장했습니다.'; return; }
      const blob = await new Promise(r => Gen.snapshot(1400).toBlob(r, 'image/png'));
      await dl.save({ filename: '몽표_나의간판.png', data: blob }); msg.textContent = '저장했습니다.';
    } catch(e){ msg.textContent = '저장하지 않았습니다.'; }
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
    if (prog != null && last + 1 < P.length && P[last]){ const [px,py] = P[last], [x,y] = P[last+1]; c.fillStyle = 'rgba(152,125,141,.35)'; c.beginPath(); c.arc(px + (x-px)*f, py + (y-py)*f, 13, 0, 7); c.fill(); }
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
    if (!row.children.length) row.innerHTML = '<span class="empty11">아직 들어간 꿈 간판이 없습니다</span>';
    row.scrollLeft = 0; requestAnimationFrame(fade11);
    $('#hint11a').classList.add('off'); $('#hint11b').classList.add('off');
    $('#wx11').textContent = S.weather ? `오늘 꿈의 날씨는 ${S.weather.name}` : '';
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
      ['처음 들어간 꿈', first ? nm(first) : '-'], ['오래 머문 꿈', longest ? `${nm(longest)} ${dur(stay[longest])}` : '-'],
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
    } catch(e){ msg.textContent = '저장하지 않았습니다.'; }
  });
}

// ═════ 12 꿈 보관소: 꿈을 한 줄로 적어 맡기면, 여러 여행자의 꿈이 별자리처럼 흩어진 꿈 세계에 놓임 ═════
//   함께 쓰는 저장소(db)가 열리는 곳에서는 모두의 꿈이 모이고, 별 달기 · 다녀간 여행자 · 답장 · 지금 거니는 여행자(실시간)가 보임
//   저장소가 없는 곳에서는 이 기기 안에만 보관됨
{
  const LKEY = 'mp_archive2';
  try { ['mp_archive', 'mp_stars', 'mp_seen', 'mp_replies', 'mp_no'].forEach(k => localStorage.removeItem(k)); } catch(e) {}
  const ymd = d => `${d.getFullYear()}.${pad2(d.getMonth()+1)}.${pad2(d.getDate())}`, hm = d => `${pad2(d.getHours())} : ${pad2(d.getMinutes())}`;
  const emoName = id => id === 'mine' ? '내가 만든 간판' : (MP.emo(id) || {}).name || '';
  const emoCol = id => id === 'mine' ? '#987D8D' : ((MP.emo(id) || {}).col || ['#987D8D'])[0];
  const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]);
  const safeUrl = u => typeof u === 'string' && (u.startsWith('data:image/') || u.startsWith('/_blob/') || u.startsWith('https://') || u.startsWith('assets/')) ? u : '';

  // ── 저장소 연결 (함께 · 혼자) ──
  const W = { db: null, room: null, assets: null, uid: null, shared: false, ready: null, dreams: [], stars: {}, seen: {}, replies: {}, peers: [], writable: true };
  const useCap = n => { try { return window.claude && claude.use ? Promise.race([claude.use(n), wait(6000).then(() => null)]) : Promise.resolve(null); } catch(e) { return Promise.resolve(null); } };
  W.ready = (async () => {
    const [db, user, room, assets] = await Promise.all(['db', 'user', 'room', 'assets'].map(useCap));
    W.db = db; W.room = room; W.assets = assets;
    try { W.uid = user ? await user.id() : null; } catch(e) {}
    if (db && W.uid){ W.shared = true; try { const c = await user.can('data.write'); if (c === false) W.writable = false; } catch(e) {} }
    if (!W.uid){ try { W.uid = localStorage.getItem('mp_uid') || ('l' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7)); localStorage.setItem('mp_uid', W.uid); } catch(e) { W.uid = 'me'; } }
  })();
  const loadLocal = () => { try { return JSON.parse(localStorage.getItem(LKEY) || '[]'); } catch(e) { return []; } };
  const saveLocal = list => { for (let i = 0; i < 12; i++){ try { localStorage.setItem(LKEY, JSON.stringify(list)); return true; } catch(e){ const o = [...list].reverse().find(r => r.rec); if (!o) break; o.rec = ''; } } return false; };
  const loadMap = k => { try { return JSON.parse(localStorage.getItem(k) || '{}'); } catch(e) { return {}; } };
  const saveMap = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch(e) {} };

  // 그림 줄이기
  const shrink = (src, w, type = 'image/jpeg', q = .78) => { if (!src) return null; const h = Math.round(src.height * w / src.width), c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'); if (type === 'image/jpeg'){ x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); } x.drawImage(src, 0, 0, w, h); return c; };
  const toUrl = c => c ? c.toDataURL(c.__type || 'image/jpeg', .8) : '';
  async function putImage(c, type){ if (!c) return ''; if (W.assets){ try { const blob = await new Promise(r => c.toBlob(r, type, .82)); const a = await W.assets.upload(blob); if (a && a.url) return a.url; } catch(e) {} }
    return c.toDataURL(type, .78); }

  // ── 함께 보는 꿈 세계 구독 ──
  let subbed = false;
  function subscribe(){
    if (subbed || !W.shared) return; subbed = true;
    const flat = snap => snap.docs.map(d => d.data()).filter(Boolean);
    try { W.db.collection('dreams').orderBy('at', 'asc').limit(600).onSnapshot(s => { W.dreams = flat(s).filter(d => d && typeof d.key === 'string').concat(loadLocal().map(r => ({ ...r, uid: W.uid }))); layout(); refresh(); }, () => {}); } catch(e) {}
    try { W.db.collection('stars').onSnapshot(s => { const m = {}; s.docs.forEach(d => { const v = d.data(); (v && v.ids || []).forEach(k => { (m[k] = m[k] || []).push(d.id); }); }); W.stars = m; refresh(); }, () => {}); } catch(e) {}
    try { W.db.collection('seen').onSnapshot(s => { const m = {}; s.docs.forEach(d => { const v = d.data(); (v && v.ids || []).forEach(k => { m[k] = (m[k] || 0) + 1; }); }); W.seen = m; refresh(); }, () => {}); } catch(e) {}
    try { W.db.collection('replies').onSnapshot(s => { const m = {}; s.docs.forEach(d => { const v = d.data(); (v && v.items || []).forEach(it => { if (it && it.to) (m[it.to] = m[it.to] || []).push({ ...it, uid: d.id }); }); });
      Object.values(m).forEach(l => l.sort((a, b) => a.at - b.at)); W.replies = m; refresh(); }, () => {}); } catch(e) {}
    if (W.room){ try {
      W.room.onPeers(ch => { W.peers = ((ch && ch.peers) || []).filter(p => p && !p.isMe && p.kind === 'viewer' && p.presence && typeof p.presence.x === 'number').map(p => ({ state: p.presence })); refresh(); }, () => {});
      W.room.on('twinkle', m => { if (m && !(m.isMe && m.sameTab) && m.data && typeof m.data.key === 'string') sparkle(m.data.key); }, () => {});
    } catch(e) {} }
  }
  function localState(){
    W.dreams = loadLocal().map(r => ({ ...r, key: r.key || ('l' + r.id), uid: W.uid })).sort((a, b) => a.at - b.at);
    const st = loadMap('mp_stars2'), sn = loadMap('mp_seen2'), rp = loadMap('mp_replies2');
    W.stars = {}; Object.keys(st).forEach(k => W.stars[k] = st[k] ? [W.uid] : []);
    W.seen = sn; W.replies = rp; layout();
  }

  const cv = $('#wCv'), cx = cv.getContext('2d');
  let DPR = 1, KK = 1, VW = 1330, VH = 900;
  const sizeCv = () => { DPR = Math.min(2, devicePixelRatio || 1); KK = Math.min(innerWidth/1440, innerHeight/900); VW = innerWidth/KK; VH = innerHeight/KK; cv.width = Math.round(innerWidth*DPR); cv.height = Math.round(innerHeight*DPR); };
  sizeCv(); addEventListener('resize', sizeCv);
  // ── 꿈의 골목: 맡겨진 꿈 하나가 가게 하나. 문 위엔 그 사람이 만든 간판, 진열창엔 한 줄과 여정표 ──
  //   골목은 흑백, 색은 간판에만. 별 달기 = 가게 앞 전구, 다녀감 = 문 앞 발자국, 답장 = 문틈 쪽지, 함께 걷는 사람 = 안개 속 그림자
  const SHOP = 460, GROUND = 700;
  const cam = { x: 0, y: 0, z: 1, tx: 0, ty: 0, tz: 1, vx: 0, vy: 0 };
  let placed = {}, imgs = {}, hover = null, openKey = null, run = false, sparks = [], myKeys = new Set(), stepAcc = 0, lastCamX = 0;
  const rnd = seed => { let h = 2166136261; for (const ch of String(seed)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 100000)/100000; }; };
  const look = {};   // 가게마다 정해진 생김새 (벽 색 · 층수 · 차양)
  const lookOf = key => look[key] || (look[key] = (() => { const r = rnd(key); return { wall: 206 + Math.round(r()*26), floors: 2 + Math.floor(r()*3), awn: Math.floor(r()*3), door: r() < .5, sway: r()*6.28, win: 3 + Math.floor(r()*2) }; })());
  function layout(){ W.dreams.sort((a, b) => a.at - b.at); placed = {}; W.dreams.forEach((d, i) => placed[d.key] = { x: i*SHOP + SHOP/2, y: 0 }); }
  const endX = () => Math.max(1, W.dreams.length)*SHOP;
  const img = u => { u = safeUrl(u); if (!u) return null; if (!imgs[u]){ const im = new Image(); im.src = u; imgs[u] = im; } return imgs[u].complete && imgs[u].naturalWidth ? imgs[u] : null; };
  const toScreen = (x, y) => [x - cam.x + 665, y];
  function sparkle(key){ const p = placed[key]; if (p) sparks.push({ x: p.x, t: performance.now() }); }
  const R0 = rnd('mongpyo-alley');
  const far = Array.from({ length: 60 }, (_, i) => ({ x: i*170 + R0()*60, w: 120 + R0()*120, h: 160 + R0()*260 }));
  const g = v => `rgb(${v},${v},${v + 3})`;

  function wrapText(x, text, maxW){ const out = []; let line = ''; for (const ch of text){ if (x.measureText(line + ch).width > maxW && line){ out.push(line); line = ch; if (out.length === 2) break; } else line += ch; }
    if (out.length < 2 && line) out.push(line); else if (line && out.length === 2) out[1] = out[1].slice(0, -1) + '…'; return out; }

  // 거리 사진 질감 (간판 거리와 같은 흑백 사진)
  const PH = { A: 'assets/city/facadeA.jpg', B: 'assets/city/facadeB.jpg', C: 'assets/city/facadeC.jpg', sky: 'assets/city/skyline.jpg' };
  function cover(x, im, X, Y, W2, H2, ox, oy){ const k = Math.max(W2/im.width, H2/im.height)*1.15, sw = W2/k, sh = H2/k; x.drawImage(im, ox*(im.width - sw), oy*(im.height - sh), sw, sh, X, Y, W2, H2); }
  function drawShop(x, d, sx, t, empty){
    const L = empty ? { sway: 0, door: true, tone: 0 } : lookOf(d.key), left = sx - SHOP/2 + 6, w = SHOP - 12;
    if (L.tone == null){ const r = rnd(d.key + 'p'); L.tone = r(); L.ox = r(); L.oy = .55 + r()*.4; }
    const hv = !empty && (hover === d.key || openKey === d.key), mine = !empty && (myKeys.has(d.key) || d.uid === W.uid);
    const top = GROUND - 330, stone = img(PH.C), skyIm = img(PH.sky);
    // 외벽 (돌 · 타일 사진을 흐리게 깔고 명암)
    if (stone){ x.save(); x.beginPath(); x.rect(left, top, w, GROUND - top); x.clip(); x.filter = 'contrast(.75) brightness(1.08)'; cover(x, stone, left, top, w, GROUND - top, L.ox || .3, L.oy || .8); x.filter = 'none'; x.restore(); }
    else { x.fillStyle = '#b8b3b8'; x.fillRect(left, top, w, GROUND - top); }
    const tv = Math.round((L.tone || 0)*30); x.fillStyle = `rgba(${200 + tv},${196 + tv},${200 + tv},.55)`; x.fillRect(left, top, w, GROUND - top);
    const side = x.createLinearGradient(left, 0, left + w, 0); side.addColorStop(0, 'rgba(30,27,30,.28)'); side.addColorStop(.06, 'rgba(30,27,30,0)'); side.addColorStop(.94, 'rgba(30,27,30,0)'); side.addColorStop(1, 'rgba(30,27,30,.32)');
    x.fillStyle = side; x.fillRect(left, top, w, GROUND - top);
    // 처마 돌림띠
    const cg = x.createLinearGradient(0, top - 14, 0, top + 8); cg.addColorStop(0, '#d9d5d9'); cg.addColorStop(.5, '#a8a3a8'); cg.addColorStop(1, '#6d686d');
    x.fillStyle = cg; x.fillRect(left - 6, top - 14, w + 12, 22);
    x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(left - 6, top + 8, w + 12, 6);
    // 간판 띠 (금속)
    const by = top + 30, bh = 46, bg2 = x.createLinearGradient(0, by, 0, by + bh); bg2.addColorStop(0, '#5a555a'); bg2.addColorStop(.5, '#3c383c'); bg2.addColorStop(1, '#2e2a2e');
    x.fillStyle = bg2; x.fillRect(left + 18, by, w - 36, bh); x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(left + 18, by, w - 36, 2);
    // 셔터 상자
    const sy0 = by + bh + 10; x.fillStyle = '#8e898e'; x.fillRect(left + 18, sy0, w - 36, 16); x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(left + 18, sy0 + 14, w - 36, 3);
    // 가게 앞 틀
    const fx = left + 18, fy = sy0 + 20, fw = w - 36, fh = GROUND - 14 - fy;
    x.fillStyle = '#2b282b'; x.fillRect(fx, fy, fw, fh);
    const doorW = 92, doorX = L.door ? fx + fw - doorW - 10 : fx + 10, winX = L.door ? fx + 10 : fx + doorW + 22, winW = fw - doorW - 32, winY = fy + 10, winH = fh - 50;
    // 유리: 어둑한 실내 + 거리 반사(사진) + 불빛
    const glass = (gx, gy, gw, gh, warm) => {
      const ig = x.createLinearGradient(0, gy, 0, gy + gh); ig.addColorStop(0, warm ? '#7a7068' : '#5e5a5f'); ig.addColorStop(1, warm ? '#4a423d' : '#3a373b'); x.fillStyle = ig; x.fillRect(gx, gy, gw, gh);
      if (warm){ const rg = x.createRadialGradient(gx + gw/2, gy + gh*.35, 4, gx + gw/2, gy + gh*.35, gw*.8); rg.addColorStop(0, 'rgba(255,238,210,.75)'); rg.addColorStop(1, 'rgba(255,238,210,0)'); x.fillStyle = rg; x.fillRect(gx, gy, gw, gh); }
      if (skyIm){ x.save(); x.beginPath(); x.rect(gx, gy, gw, gh); x.clip(); x.globalAlpha = .22; x.translate(gx + gw, gy); x.scale(-1, 1); x.drawImage(skyIm, 200 + ((sx*.3) % 300 + 300) % 300, 300, 420, Math.min(700, 420*gh/gw), 0, 0, gw, gh); x.restore(); }
      x.fillStyle = 'rgba(255,255,255,.12)'; x.beginPath(); x.moveTo(gx + gw*.15, gy); x.lineTo(gx + gw*.38, gy); x.lineTo(gx + gw*.12, gy + gh); x.lineTo(gx, gy + gh); x.lineTo(gx, gy + gh*.4); x.closePath(); x.fill();
    };
    glass(winX, winY, winW, winH, hv || mine);
    if (!empty){
      const rec = img(d.rec); if (rec){ x.save(); x.translate(winX + 52, winY + winH*.5); x.rotate(-.035); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(-28, -48, 64, 106); x.globalAlpha = hv ? 1 : .9; x.drawImage(rec, -32, -52, 62, 106); x.globalAlpha = 1; x.fillStyle = 'rgba(232,228,222,.8)'; x.fillRect(-12, -57, 24, 9); x.restore(); }
      x.textAlign = 'left'; x.textBaseline = 'top'; const lit = hv || mine; x.fillStyle = lit ? 'rgba(52,44,48,.88)' : 'rgba(236,232,236,.85)'; x.font = '700 13px "Noto Serif KR",serif';
      const tx0 = winX + (rec ? 100 : 18), tw = winW - (rec ? 112 : 36), lines = d.note ? wrapText(x, `“${d.note}”`, tw) : ['말없이', '맡긴 꿈'];
      lines.slice(0, 3).forEach((l, i) => x.fillText(l, tx0, winY + 26 + i*22));
      x.font = '700 10px "Noto Serif KR",serif'; x.fillStyle = lit ? 'rgba(52,44,48,.55)' : 'rgba(230,226,230,.6)'; x.fillText(d.date || '', tx0, winY + winH - 22);
    } else { for (let k = 0; k < Math.ceil(winH/12); k++){ const yy = winY + k*12; x.fillStyle = k % 2 ? '#9b969b' : '#aaa5aa'; x.fillRect(winX, yy, winW, Math.min(12, winY + winH - yy)); x.fillStyle = 'rgba(0,0,0,.18)'; if (yy + 12 <= winY + winH) x.fillRect(winX, yy + 10, winW, 2); } }
    // 창틀
    x.fillStyle = '#1f1c1f'; x.fillRect(winX - 3, winY - 3, winW + 6, 4); x.fillRect(winX - 3, winY + winH - 1, winW + 6, 5); x.fillRect(winX - 3, winY - 3, 4, winH + 6); x.fillRect(winX + winW - 1, winY - 3, 4, winH + 6);
    if (!empty) x.fillRect(winX + winW*.62, winY, 3, winH);
    // 창 아래 턱
    x.fillStyle = '#6a656a'; x.fillRect(winX - 3, winY + winH + 4, winW + 6, fy + fh - winY - winH - 4);
    x.fillStyle = 'rgba(255,255,255,.08)'; for (let k = winX; k < winX + winW; k += 26) x.fillRect(k, winY + winH + 4, 1, fy + fh - winY - winH - 4);
    // 문
    const dy = fy + 10, dh = fh - 10;
    x.fillStyle = '#1f1c1f'; x.fillRect(doorX - 3, dy - 3, doorW + 6, dh + 3);
    glass(doorX + 10, dy + 10, doorW - 20, dh*.62, hv);
    x.fillStyle = '#3a363a'; x.fillRect(doorX, dy, 10, dh); x.fillRect(doorX + doorW - 10, dy, 10, dh); x.fillRect(doorX, dy, doorW, 10); x.fillRect(doorX, dy + 10 + dh*.62, doorW, dh - dh*.62 - 10);
    x.fillStyle = '#b9b4b9'; x.fillRect(doorX + (L.door ? 14 : doorW - 18), dy + dh*.55, 4, 24);
    // 문턱
    x.fillStyle = '#8a858a'; x.fillRect(fx - 4, GROUND - 14, fw + 8, 14); x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(fx - 4, GROUND - 14, fw + 8, 2);
    if (empty){ x.font = '700 12px "Noto Serif KR",serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#9d989d'; x.fillText('빈 가게', sx, by + bh/2); return; }
    // 문틈 쪽지 (답장)
    const nr = Math.min(6, (W.replies[d.key] || []).length);
    for (let k = 0; k < nr; k++){ x.save(); x.translate(doorX + 8 + (k % 2)*(doorW - 16), dy + dh*.66 + k*10); x.rotate((k % 2 ? 1 : -1)*(.25 + k*.05)); x.fillStyle = '#F4F1EC'; x.fillRect(-10, -6, 22, 14); x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(-10, 8, 22, 1); x.restore(); }
    // 전구 (별 달기)
    const ns = (W.stars[d.key] || []).length, nb = 11;
    x.strokeStyle = '#2f2b2f'; x.lineWidth = 1.2; x.beginPath();
    for (let k = 0; k <= 40; k++){ const px = left + 6 + (w - 12)*k/40, py = top + 10 + Math.sin(Math.PI*k/40)*14; k ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke();
    for (let k = 0; k < nb; k++){ const px = left + 6 + (w - 12)*(k + .5)/nb, py = top + 10 + Math.sin(Math.PI*(k + .5)/nb)*14 + 7, on = k < ns;
      if (on){ const rg = x.createRadialGradient(px, py, 0, px, py, 24); rg.addColorStop(0, 'rgba(255,244,222,.95)'); rg.addColorStop(1, 'rgba(255,244,222,0)'); x.fillStyle = rg; x.beginPath(); x.arc(px, py, 24, 0, 7); x.fill(); }
      x.fillStyle = on ? '#FFF6E6' : '#7d787d'; x.beginPath(); x.arc(px, py, 4, 0, 7); x.fill(); }
    // 간판 띠의 이름
    x.font = '900 14px "Noto Serif KR",serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#E9E5E9';
    x.fillText(mine ? `${d.name} (나의 꿈)` : d.name, sx, by + bh/2);
    // 직접 만든 간판: 처마 위 쇠막대에 매달림
    const si = img(d.sign);
    if (si){ const h = hv ? 178 : 160, ww = si.width*h/si.height, a = Math.sin(t*.8 + L.sway)*.02, hy = top - 20 - h;
      x.fillStyle = '#2f2b2f'; x.fillRect(sx - ww*.42, hy - 30, ww*.84, 5);
      x.fillRect(sx - ww*.42, hy - 30, 4, top - 14 - hy + 30); x.fillRect(sx + ww*.42 - 4, hy - 30, 4, top - 14 - hy + 30);
      x.save(); x.translate(sx, hy); x.rotate(a); x.strokeStyle = '#2f2b2f'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(-ww*.3, 0); x.lineTo(-ww*.3, -27); x.moveTo(ww*.3, 0); x.lineTo(ww*.3, -27); x.stroke();
      x.shadowColor = 'rgba(0,0,0,.2)'; x.shadowBlur = 16; x.shadowOffsetY = 8; x.drawImage(si, -ww/2, 0, ww, h); x.restore(); }
  }

  function frame(now){
    if (!run) return; requestAnimationFrame(frame);
    if (!drag){ cam.tx += cam.vx; cam.vx *= .9; }
    cam.tx = Math.max(-SHOP*.6, Math.min(endX() + SHOP*1.6, cam.tx));
    cam.x += (cam.tx - cam.x)*.1;
    stepAcc += Math.abs(cam.x - lastCamX); lastCamX = cam.x; if (stepAcc > 150){ stepAcc = 0; Snd.step(); }
    const t = now/1000, x = cx; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height);
    x.setTransform(KK*DPR, 0, 0, KK*DPR, (innerWidth/2 - 665*KK)*DPR, (innerHeight/2 - 450*KK)*DPR);
    const L0 = 665 - VW/2, R0v = 665 + VW/2, T0 = 450 - VH/2, B0 = 450 + VH/2;
    // 하늘 · 먼 건물 (느린 시차)
    const sky = x.createLinearGradient(0, T0, 0, GROUND); sky.addColorStop(0, '#F3F1F3'); sky.addColorStop(1, '#E6E3E6'); x.fillStyle = sky; x.fillRect(L0, T0, VW, GROUND - T0);
    const skyIm = img(PH.sky);
    if (skyIm){ const sw2 = 1300, off = ((cam.x*.25) % sw2 + sw2) % sw2; x.globalAlpha = .22; for (let bx = L0 - off; bx < R0v; bx += sw2) x.drawImage(skyIm, 0, 80, 1024, 640, bx, GROUND - 720, sw2, 640*sw2/1024*.62); x.globalAlpha = 1; }
    else { const fx0 = cam.x*.35; for (const b of far){ const bx = b.x - fx0 % (60*170) + L0 - 200; if (bx > R0v || bx + b.w < L0) continue; x.fillStyle = 'rgba(205,200,206,.7)'; x.fillRect(bx, GROUND - 240 - b.h, b.w, b.h + 240); } }
    const hz = x.createLinearGradient(0, T0, 0, GROUND); hz.addColorStop(0, 'rgba(250,249,250,.55)'); hz.addColorStop(1, 'rgba(250,249,250,.1)'); x.fillStyle = hz; x.fillRect(L0, T0, VW, GROUND - T0);
    // 가게들
    const first = Math.max(-1, Math.floor((cam.x - VW/2 - 665)/SHOP) - 1), last = Math.ceil((cam.x + VW/2)/SHOP) + 1;
    for (let i = first; i <= last; i++){
      const sx = i*SHOP + SHOP/2 - cam.x + 665, d = W.dreams[i];
      if (i < 0) continue;
      drawShop(x, d, sx, t, !d);
    }
    // 길
    const pg = x.createLinearGradient(0, GROUND, 0, B0); pg.addColorStop(0, '#9e999e'); pg.addColorStop(.4, '#bdb8bd'); pg.addColorStop(1, '#dedade'); x.fillStyle = pg; x.fillRect(L0, GROUND, VW, B0 - GROUND);
    const ds = x.createLinearGradient(0, GROUND, 0, GROUND + 50); ds.addColorStop(0, 'rgba(20,18,20,.35)'); ds.addColorStop(1, 'rgba(20,18,20,0)'); x.fillStyle = ds; x.fillRect(L0, GROUND, VW, 50);
    x.fillStyle = '#6f6a6f'; x.fillRect(L0, GROUND, VW, 5);
    x.strokeStyle = 'rgba(160,154,160,.35)'; x.lineWidth = 1;
    for (let k = -14; k <= 14; k++){ const bx = 665 + k*120 - (cam.x % 120); x.beginPath(); x.moveTo(bx, GROUND + 6); x.lineTo(665 + (bx - 665)*2.6, B0 + 40); x.stroke(); }
    [GROUND + 40, GROUND + 100, GROUND + 180].forEach(y => { x.beginPath(); x.moveTo(L0, y); x.lineTo(R0v, y); x.stroke(); });
    // 다시 그려야 하는 것: 발자국은 길 위라 가게에서 그렸던 걸 덮지 않게 길 다음에 한 번 더
    for (let i = Math.max(0, first); i <= last; i++){ const d = W.dreams[i]; if (!d) continue; const sx = i*SHOP + SHOP/2 - cam.x + 665, L = lookOf(d.key), dx = L.door ? sx - SHOP/2 + 14 + (SHOP - 28) - 120 : sx - SHOP/2 + 42;
      const nf = Math.min(10, W.seen[d.key] || 0), fr = rnd(d.key + 'f');
      for (let k = 0; k < nf; k++){ const fx = dx + 30 + (fr() - .5)*150, fy = GROUND + 30 + fr()*70; x.fillStyle = 'rgba(120,112,118,.22)';
        x.beginPath(); x.ellipse(fx, fy, 5, 9, -.3, 0, 7); x.fill(); x.beginPath(); x.ellipse(fx + 12, fy - 9, 5, 9, -.3, 0, 7); x.fill(); } }
    // 가로등 (앞쪽, 조금 빠른 시차)
    for (let i = Math.max(0, first); i <= last + 1; i += 1){ if (i % 2) continue; const lx = i*SHOP - cam.x + 665; if (lx < L0 - 50 || lx > R0v + 50) continue;
      x.fillStyle = '#363236'; x.fillRect(lx - 3, GROUND - 300, 6, 330); x.fillRect(lx - 3, GROUND - 300, 40, 5); x.fillRect(lx - 6, GROUND + 24, 12, 6);
      const rg = x.createRadialGradient(lx + 36, GROUND - 290, 0, lx + 36, GROUND - 290, 60); rg.addColorStop(0, 'rgba(255,250,240,.85)'); rg.addColorStop(1, 'rgba(255,250,240,0)'); x.fillStyle = rg; x.beginPath(); x.arc(lx + 36, GROUND - 290, 60, 0, 7); x.fill(); }
    // 함께 걷는 여행자 (안개 속 그림자)
    for (const pr of W.peers){ const px = pr.state.x - cam.x + 665; if (px < L0 - 40 || px > R0v + 40) continue; const bob = Math.sin(t*3 + px)*2;
      x.fillStyle = 'rgba(120,110,118,.22)'; x.beginPath(); x.ellipse(px, GROUND + 70, 26, 6, 0, 0, 7); x.fill();
      x.fillStyle = 'rgba(150,140,148,.35)'; x.beginPath(); x.arc(px, GROUND - 62 + bob, 13, 0, 7); x.fill(); x.beginPath(); x.ellipse(px, GROUND + 4 + bob, 20, 56, 0, 0, 7); x.fill();
      x.font = '700 11px "Noto Serif KR",serif'; x.textAlign = 'center'; x.fillStyle = 'rgba(125,101,114,.85)'; x.fillText(String(pr.state.name || '여행자').slice(0, 12), px, GROUND - 92 + bob); }
    // 안개
    const fg = x.createLinearGradient(0, GROUND - 120, 0, B0); fg.addColorStop(0, 'rgba(255,255,255,0)'); fg.addColorStop(.5, 'rgba(255,255,255,.18)'); fg.addColorStop(1, 'rgba(255,255,255,.55)'); x.fillStyle = fg; x.fillRect(L0, GROUND - 120, VW, B0 - GROUND + 120);
    const side = x.createLinearGradient(L0, 0, R0v, 0); side.addColorStop(0, 'rgba(255,255,255,.75)'); side.addColorStop(.18, 'rgba(255,255,255,0)'); side.addColorStop(.82, 'rgba(255,255,255,0)'); side.addColorStop(1, 'rgba(255,255,255,.75)'); x.fillStyle = side; x.fillRect(L0, T0, VW, VH);
    // 전구를 켜면 반짝
    sparks = sparks.filter(s => now - s.t < 1300);
    for (const s of sparks){ const k = (now - s.t)/1300, sx = s.x - cam.x + 665, rg = x.createRadialGradient(sx, GROUND - 270, 0, sx, GROUND - 270, 60 + 260*k);
      rg.addColorStop(0, `rgba(255,248,232,${.7*(1 - k)})`); rg.addColorStop(1, 'rgba(255,248,232,0)'); x.fillStyle = rg; x.fillRect(sx - 340, GROUND - 610, 680, 680); }
  }
  function hitTest(sx, sy){ if (sy < GROUND - 560 || sy > GROUND + 40) return null; const i = Math.floor((sx - 665 + cam.x)/SHOP), d = W.dreams[i]; return d ? d.key : null; }
  const stageXY = e => [(e.clientX - innerWidth/2)/KK + 665, (e.clientY - innerHeight/2)/KK + 450];
  let drag = null, lastPres = 0;
  cv.addEventListener('pointerdown', e => { const [sx, sy] = stageXY(e); drag = { sx, cx: cam.tx, moved: false, lx: sx }; cv.setPointerCapture(e.pointerId); cam.vx = 0; });
  cv.addEventListener('pointermove', e => { const [sx, sy] = stageXY(e);
    if (drag){ const dx = sx - drag.sx; if (Math.abs(dx) > 5){ drag.moved = true; cv.classList.add('drag'); hideGuide('#hint12b'); }
      if (drag.moved){ cam.tx = drag.cx - dx; cam.vx = -(sx - drag.lx)*.7; drag.lx = sx; } }
    else { const h = hitTest(sx, sy); if (h !== hover){ hover = h; cv.classList.toggle('hov', !!h); tip(h); } }
    presence(); });
  function presence(){ const now = performance.now(); if (W.room && now - lastPres > 150){ lastPres = now; try { W.room.presence({ x: Math.round(cam.x), y: 0, name: String(S.name || '여행자').slice(0, 12) }).catch(() => {}); } catch(e) {} } }
  cv.addEventListener('pointerup', e => { const [sx, sy] = stageXY(e); const was = drag; drag = null; cv.classList.remove('drag'); if (was && !was.moved){ const h = hitTest(sx, sy); if (h) openPanel(h); else closePanel(); } });
  cv.addEventListener('wheel', e => { e.preventDefault(); cam.tx += (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY)*.9; hideGuide('#hint12b'); presence(); }, { passive: false });
  addEventListener('keydown', e => { if (!run || !$('#s12').classList.contains('on') || document.activeElement === $('#pInput')) return;
    if (e.key === 'ArrowRight') { cam.tx += 160; hideGuide('#hint12b'); presence(); } if (e.key === 'ArrowLeft') { cam.tx -= 160; hideGuide('#hint12b'); presence(); } });
  function tip(key){ $('#wTip').classList.remove('on'); return; const el = $('#wTip'); const d = W.dreams.find(q => q.key === key); if (!d || key === openKey){ el.classList.remove('on'); return; }
    const p = placed[key]; el.style.left = (p.x - cam.x + 665) + 'px'; el.style.top = (GROUND + 120) + 'px';
    el.querySelector('b').textContent = d.name; el.querySelector('span').textContent = d.note ? `“${d.note}”` : '말없이 맡긴 꿈'; el.querySelector('em').textContent = (d.visits || []).map(emoName).filter(Boolean).join(', ');
    el.classList.add('on'); }
  function flyTo(key){ const p = placed[key]; if (!p) return; cam.tx = p.x + (openKey ? 230 : 0); }

  // ── 꿈 펼쳐 보기 (오른쪽 패널) ──
  function openPanel(key){
    const d = W.dreams.find(q => q.key === key); if (!d) return; openKey = key; Snd.paper(); $('#wTip').classList.remove('on');
    const own = safeUrl(d.sign); $('#pSignBox').hidden = !own; if (own) $('#pSign').src = own; $('#pWho').textContent = d.name;
    $('#pDate').textContent = `${d.date}\n잠든 시각 ${d.slept}   깨어난 시각 ${d.woke}${d.land || d.weather ? '\n' + [d.land, d.weather].filter(Boolean).join(', ') : ''}`;
    $('#pNote').textContent = d.note ? `“${d.note}”` : '— 말없이 맡긴 꿈';
    const ps = $('#pSigns'); ps.innerHTML = '';
    (d.visits || []).forEach(id => { const u = id === 'mine' ? safeUrl(d.sign) : `assets/sg/${id}.png`; if (!u) return; const im = new Image(); im.src = u; im.alt = emoName(id); im.title = emoName(id); ps.appendChild(im); });
    if (!ps.children.length) ps.textContent = '들어간 꿈 간판이 없습니다';
    const pr = $('#pRec'); if (safeUrl(d.rec)){ pr.src = safeUrl(d.rec); pr.hidden = false; } else pr.hidden = true;
    paintPanel(); $('#wPanel').classList.add('on'); flyTo(key); markSeen(d);
  }
  function paintPanel(){
    if (!openKey) return; const d = W.dreams.find(q => q.key === openKey); if (!d) return; const mine = d.uid === W.uid;
    const st = W.stars[openKey] || [], on = st.includes(W.uid);
    $('#pStar').innerHTML = `${on ? '전구를 켜 두었습니다' : '전구 켜기'} <b>${st.length}</b>`; $('#pStar').classList.toggle('on', on); $('#pStar').disabled = mine; $('#pStar').title = mine ? '나의 가게 전구는 다른 여행자들이 켜 줍니다' : '';
    $('#pSeen').textContent = `다녀간 발자국 ${W.seen[openKey] || 0}`;
    const rs = W.replies[openKey] || [], box = $('#pReplies'); box.innerHTML = '';
    if (!rs.length){ const p = document.createElement('p'); p.className = 'none'; p.textContent = '아직 끼워진 쪽지가 없습니다'; box.appendChild(p); }
    rs.slice(-30).forEach(r => { const p = document.createElement('p'), b = document.createElement('b'); b.textContent = r.name || '여행자'; p.appendChild(b); p.appendChild(document.createTextNode(r.text)); box.appendChild(p); });
    $('#pNotice').textContent = !W.shared ? '지금은 이 기기 안의 골목입니다. 함께 쓰는 저장소가 열린 곳에서는 다른 여행자들의 가게와 쪽지가 함께 보입니다.'
      : !W.writable ? '이 페이지에서 보기 권한만 있어, 전구를 켜거나 쪽지를 남길 수 없습니다.' : '';
    $('#pWrite').style.display = W.shared && !W.writable ? 'none' : '';
  }
  function closePanel(){ openKey = null; $('#wPanel').classList.remove('on'); }
  $('#pClose').addEventListener('click', closePanel);
  $('#pRec').addEventListener('click', () => { const v = $('#vRec'); v.src = $('#pRec').src; const kv = $('#kView'); kv.hidden = false; requestAnimationFrame(() => kv.classList.add('on')); });
  const closeView = () => { const kv = $('#kView'); kv.classList.remove('on'); setTimeout(() => kv.hidden = true, 450); };
  $('#kClose').addEventListener('click', closeView);
  addEventListener('keydown', e => { if (e.key !== 'Escape' || !$('#s12').classList.contains('on')) return; if (!$('#kView').hidden) closeView(); else closePanel(); });

  // 별 달기 · 다녀감 · 답장 (내 몫은 내 문서 하나에: stars/<나> · seen/<나> · replies/<나>)
  let busy = {};
  async function writeMine(col, fn){
    if (busy[col]) return; busy[col] = true;
    try { const ref = W.db.collection(col).doc(W.uid), cur = await ref.get(), body = fn(cur.exists ? { ...cur.data() } : {}); await ref.set(body); }
    catch(e){ if (e && e.code === 'invalid_argument') { W.writable = false; paintPanel(); } }
    busy[col] = false;
  }
  $('#pStar').addEventListener('click', async () => {
    const key = openKey; if (!key) return; const st = W.stars[key] || [], on = st.includes(W.uid);
    if (!on){ sparkle(key); Snd.pick(); if (W.room) try { W.room.emit('twinkle', { key }).catch(() => {}); } catch(e) {} }
    if (W.shared) await writeMine('stars', b => { const ids = new Set(b.ids || []); on ? ids.delete(key) : ids.add(key); return { ids: [...ids].slice(-300) }; });
    else { const m = loadMap('mp_stars2'); m[key] = !on; saveMap('mp_stars2', m); W.stars[key] = !on ? [W.uid] : []; }
    paintPanel();
  });
  function markSeen(d){
    if (d.uid === W.uid) return;
    if (W.shared){ writeMine('seen', b => { const ids = new Set(b.ids || []); if (ids.has(d.key)) return b; ids.add(d.key); return { ids: [...ids].slice(-500) }; }); }
  }
  async function send(){
    const key = openKey, v = $('#pInput').value.trim().slice(0, 60); if (!key || !v) return; $('#pInput').value = ''; Snd.click();
    const item = { to: key, text: v, name: (S.name || '여행자').slice(0, 12), at: Date.now() };
    if (W.shared) await writeMine('replies', b => ({ items: [...(b.items || []), item].slice(-80) }));
    else { const m = loadMap('mp_replies2'); (m[key] = m[key] || []).push(item); saveMap('mp_replies2', m); W.replies = m; }
    paintPanel(); const sc = $('#pScroll'); sc.scrollTop = sc.scrollHeight;
  }
  $('#pSend').addEventListener('click', send);
  $('#pInput').addEventListener('keydown', e => { if (e.key === 'Enter') send(); });

  function refresh(){
    const n = W.dreams.length, live = W.peers.length;
    $('#kCnt').textContent = live ? `지금 ${live + 1}명이 함께 골목을 걷습니다` : '지금은 혼자 골목을 걷습니다';
    $('#kLive').textContent = '다른 이들의 꿈 간판을 만나봅니다';
    paintPanel();
  }

  // ── 맡기기 ──
  let pending = null, keptKey = null;
  function setMode(m){ $('#kWrite').classList.toggle('off', m !== 'write'); $('#kWorld').classList.toggle('off', m !== 'world'); cv.classList.toggle('off', m !== 'world'); $('#fx12').classList.toggle('off', m !== 'world'); $('#kGlow').classList.toggle('off', m === 'world'); }
  async function startWorld(focusKey){
    await W.ready; if (W.shared) subscribe(); else localState(); refresh();
    if (!run){ run = true; requestAnimationFrame(frame); }
    if (focusKey && placed[focusKey]){ const p = placed[focusKey]; cam.x = cam.tx = lastCamX = p.x; } else if (!cam.x) { cam.x = cam.tx = lastCamX = Math.max(0, endX() - SHOP*1.5); }
  }
  async function openKeep(){
    $('#kView').hidden = true; closePanel();
    const rec = $('#kRec'); rec.className = 'a'; rec.removeAttribute('style');
    if (keptKey){ rec.classList.add('gone'); setMode('world'); startWorld(keptKey); }
    else {
      const now = new Date(), slept = S.slept || now, ids = S.visits.slice();
      const pts = ids.map(id => id === 'mine' ? (S.mine ? [S.mine.v, S.mine.a, '#987D8D'] : null) : (MP.emo(id) ? [MP.emo(id).v, MP.emo(id).a, MP.emo(id).col[0]] : null)).filter(Boolean)
        .map(([v, a, c]) => [Math.round(v*1000)/1000, Math.round(a*1000)/1000, /^#[0-9a-f]{6}$/i.test(c) ? c : '#987D8D']);
      pending = { at: Date.now(), no: S.no || 0, name: (S.name || '이름 없는 여행자').slice(0, 12), date: ymd(slept), slept: hm(slept), woke: hm(now),
        land: (MP.LANDS.find(l => l.id === S.land) || {}).name || '', weather: S.weather ? S.weather.name : '', visits: ids.slice(0, 20), pts, note: '' };
      const big = document.querySelector('#rec11'); rec.src = big.toDataURL('image/jpeg', .86);
      pending._rec = shrink(big, 320); pending._sign = S.hung ? shrink(S.hung, 220, 'image/png') : null;
      $('#kNote').value = ''; $('#kCount').textContent = '0 / 40';
      $('#kInfo').innerHTML = `${esc(pending.name)}, 입장 번호 ${String(pending.no).padStart(4,'0')}<br>${pending.date}   잠든 시각 ${pending.slept}   깨어난 시각 ${pending.woke}<br>${ids.length ? '들어간 꿈 ' + ids.map(emoName).join(', ') : '들어간 꿈이 없습니다'}`;
      $('#hint12a').classList.remove('off'); setMode('write');
    }
    await fadeTo('s12', 'white', 600, 150);
    if (!keptKey) setTimeout(() => $('#kNote').focus({ preventScroll: true }), 300);
  }
  $('#keep11').addEventListener('click', () => { hideGuide('#hint11b'); openKeep(); });
  $('#kNote').addEventListener('input', e => { $('#kCount').textContent = `${e.target.value.length} / 40`; if (e.target.value) hideGuide('#hint12a'); });
  $('#kNote').addEventListener('keydown', e => { if (e.key === 'Enter') $('#kSave').click(); });

  // 보관하기: 여정표가 빛으로 작아지며 꿈 세계로 날아가 하나의 별자리가 됨
  $('#kSave').addEventListener('click', async () => {
    if (!pending || keptKey) return; const btn = $('#kSave'); btn.disabled = true;
    pending.note = $('#kNote').value.trim().slice(0, 40);
    await W.ready;
    const entry = { ...pending }; delete entry._rec; delete entry._sign;
    entry.rec = await putImage(pending._rec, 'image/jpeg'); entry.sign = pending._sign ? await putImage(pending._sign, 'image/png') : '';
    let ok = true;
    if (W.shared && W.writable){
      entry.uid = W.uid; entry.key = `${W.uid}~${entry.at}`;
      try { await W.db.collection('dreams').doc(entry.key.replace(/[^A-Za-z0-9_\-.~:@+]/g, '_')).set(entry); } catch(e){ ok = false; if (e && e.code === 'invalid_argument') W.writable = false; }
    }
    if (!W.shared || !W.writable || !ok){ entry.uid = W.uid; entry.key = 'l' + entry.at; entry.id = entry.at; const list = loadLocal(); list.unshift(entry); while (list.length > 40) list.pop(); saveLocal(list); }
    keptKey = entry.key; myKeys.add(entry.key); Snd.paper();
    if (!W.dreams.find(q => q.key === entry.key)) W.dreams.push(entry);
    layout(); await startWorld(entry.key);
    setMode('world'); $('#kWorld').style.opacity = 0; requestAnimationFrame(() => $('#kWorld').style.opacity = '');
    const rec = $('#kRec'); rec.classList.add('fly'); Object.assign(rec.style, { left: '555px', top: '540px', width: '60px', height: '104px', opacity: 0 });
    await wait(1300); rec.classList.add('gone'); sparkle(entry.key); Snd.stamp();
    if (W.room) try { W.room.emit('twinkle', { key: entry.key }).catch(() => {}); } catch(e) {}
    $('#hint12b').classList.remove('off'); btn.disabled = false;
    setTimeout(() => openPanel(entry.key), 900);
  });
  $('#kMine').addEventListener('click', () => { const k = keptKey || [...W.dreams].reverse().find(d => d.uid === W.uid)?.key; if (k){ closePanel(); setTimeout(() => openPanel(k), 400); } });
  const back11 = async () => { run = false; closePanel(); await fadeTo('s11', 'white', 500, 120); };
  $('#kBack').addEventListener('click', back11); $('#kBack2').addEventListener('click', back11);
  $('#kAgain').addEventListener('click', () => location.reload());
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
  let gi = 0; setInterval(() => { gi = (gi+1) % 3; for (const id of ['#grunge', '#grunge12']){ const g = document.querySelector(id); if (g && g.offsetParent) g.style.backgroundImage = `url(${frames[gi]})`; } }, 90);
  document.querySelector('#grunge').style.backgroundImage = `url(${c.toDataURL()})`;

}
}
