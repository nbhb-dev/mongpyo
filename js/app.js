// 몽표 — 화면 흐름 (01 꿈 입장 → 11 깨어나기)
{
const $ = s => document.querySelector(s);
const S = { filled: {}, signs: {}, signImgs: {}, visits: [], hung: null, no: null, name: '', slept: new Date(), mems: [], land: 'city', emoImgs: {}, objImgs: {}, city: {}, ready: null };
const veil = $('#veil');
let dbP = null, dlP = null;
try { if (window.claude && claude.use){ dbP = claude.use('db'); dlP = claude.use('downloads'); } } catch(e) {}

function show(id){ document.querySelectorAll('.scene').forEach(s => { const on = s.id === id; if (on && !s.classList.contains('on')){ s.classList.add('entering'); clearTimeout(s._ent); s._ent = setTimeout(() => s.classList.remove('entering'), 1600); } s.classList.toggle('on', on); }); }
// 버튼을 누른 자리에서 빛이 번지는 잔물결
document.addEventListener('pointerdown', e => { const b = e.target.closest('.btn'); if (!b || b.disabled) return; const r = b.getBoundingClientRect(), k = r.width/b.offsetWidth || 1, d = document.createElement('i'); d.className = 'rip'; d.style.left = (e.clientX - r.left)/k + 'px'; d.style.top = (e.clientY - r.top)/k + 'px'; b.appendChild(d); setTimeout(() => d.remove(), 750); });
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
    const r = await Promise.race([fetch('https://countapi.mileshilliard.com/api/v1/hit/mongpyo-nbhb-entry-20261203d', { cache: 'no-store' }), wait(3500).then(() => null)]);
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
  let n = 1; try { n = (+localStorage.getItem('mp_no5') || 0) + 1; localStorage.setItem('mp_no5', n); } catch(e) {}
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
    { const st = s.querySelector('.stage'); st.style.transition = 'filter 1.1s ease'; st.style.filter = 'blur(16px) brightness(.6)'; }
    await wait(1100); await fadeTo('s02', 'black', 600, 500); veil.classList.remove('black');
    veil.classList.add('show'); veil.style.transitionDuration = '0ms'; await wait(30); veil.style.transitionDuration = '1400ms'; veil.classList.remove('show');
    start02();
  }
  window.__eyeFinish = finish;
  window.__eyeReset = () => { done = false; window.__eyeDone = false; bar.style.transition = 'none'; bar.style.width = '0'; eye.classList.remove('close'); eye.classList.add('blinking'); eye.style.removeProperty('--o'); const st = s.querySelector('.stage'); st.style.transition = 'none'; st.style.filter = ''; };
  window.__eyeGauge = k => { if (!done){ const st = s.querySelector('.stage'); st.style.transition = 'none'; st.style.filter = k > 0 ? `blur(${(k*k*9).toFixed(2)}px) brightness(${(1 - k*.25).toFixed(3)})` : ''; bar.style.transition = 'none'; bar.style.width = (k*100) + '%'; if (k > 0){ eye.classList.remove('blinking'); eye.style.setProperty('--o', 1 - k*.92); } else { eye.style.removeProperty('--o'); eye.classList.add('blinking'); } } };
  // 길게 누르면 게이지가 실시간으로 차오르고 눈이 점점 감김 · 2초가 다 차면 감기고 넘어감 · 떼면 다시 졸린 눈으로
  let t0 = 0, raf = 0, holding = false;
  const st01 = s.querySelector('.stage'), blur = k => { st01.style.transition = 'none'; st01.style.filter = k ? `blur(${(k*k*9).toFixed(2)}px) brightness(${(1 - k*.25).toFixed(3)})` : ''; };
  const tick = () => { const k = Math.min(1, (performance.now()-t0)/2000); bar.style.transition = 'none'; bar.style.width = k*100 + '%'; blur(k);
    eye.style.setProperty('--o', 1 - k*.92); if (k >= 1){ holding = false; eye.style.removeProperty('--o'); finish(); } else raf = requestAnimationFrame(tick); };
  const down = e => { if (done || (e && e.target.closest && e.target.closest('#camBtn'))) return; holding = true; eye.classList.remove('blinking'); t0 = performance.now(); raf = requestAnimationFrame(tick); };
  const up = () => { if (done || !holding) return; holding = false; cancelAnimationFrame(raf);
    bar.style.transition = 'width .4s'; bar.style.width = '0'; eye.style.transition = '--o .5s ease'; eye.style.removeProperty('--o'); st01.style.transition = 'filter .6s ease'; st01.style.filter = '';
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
  (S.noP = S.noP || entryNumber()).then(n => { $('#no2').textContent = noText(n); $('#no4').textContent = `입장 번호 ${noText(n)}`; $('#tser').textContent = `No.${noText(n)}`; });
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
    env.classList.add('opening'); await wait(780); env.classList.add('opened');
    letter.style.transform = 'translateY(-118px) rotate(-1.5deg)'; await wait(1150);
    letter.style.zIndex = 6; letter.style.transition = 'transform 1.1s cubic-bezier(.5,0,.2,1)'; letter.style.transform = 'translateY(30px) rotate(0deg) scale(3.2)';
    for (const el of env.querySelectorAll('#envFront,.eback,#flapUp,#envShadow')){ el.style.transition = 'transform 1s cubic-bezier(.5,0,.3,1), opacity .9s'; el.style.opacity = 0; el.style.transform = 'translateY(140px)'; }
    const ex = $('#expand'); await wait(350); ex.style.opacity = 1;
    await wait(800); show('s03'); prep03(); const pt = $('#paperTilt'); pt.classList.remove('arrive'); void pt.offsetWidth; pt.classList.add('arrive'); ex.style.opacity = 0;
  };
  window.__envReset = () => { opened = false; env.classList.remove('opening', 'opened'); letter.removeAttribute('style');
    for (const el of env.querySelectorAll('#envFront,.eback,#flapUp,#envShadow')) el.removeAttribute('style'); $('#expand').style.opacity = 0; };
  env.addEventListener('click', open);
  env.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') open(); });
}

// ═════ 03 · 04 안내서 / 입장권 ═════
// 안내서: 마우스를 따라 종이가 살짝 기울고 빛이 미끄러짐
{ const s3 = $('#s03'), pt = $('#paperTilt');
  s3.addEventListener('pointermove', e => { const r = pt.getBoundingClientRect(), u = (e.clientX - r.left)/r.width - .5, w = (e.clientY - r.top)/r.height - .5;
    pt.style.transform = `rotateY(${(u*7).toFixed(2)}deg) rotateX(${(-w*5).toFixed(2)}deg)`; document.querySelectorAll('#paper .face').forEach(f => f.style.setProperty('--sh', `${(u*160 - 20).toFixed(0)}%`)); });
  s3.addEventListener('pointerleave', () => { pt.style.transform = ''; }); }
function prep03(){
  const d = S.slept = new Date(), h = d.getHours();
  $('#tdate').textContent = `${d.getFullYear()}. ${pad2(d.getMonth()+1)}. ${pad2(d.getDate())}`;
  $('#ttime').textContent = `${h < 12 ? '오전' : '오후'} ${pad2(h%12 || 12)} : ${pad2(d.getMinutes())}`;
}
$('#fold').addEventListener('click', () => { Snd.paper(); $('#paper').classList.add('flip'); setTimeout(() => $('#tname').focus({ preventScroll:true }), 1300); });
$('#tname').addEventListener('keydown', e => { if (e.key === 'Enter') $('#enter').click(); });
let entering = false;
$('#tname').addEventListener('input', () => $('#tnameMsg').classList.remove('on'));
$('#enter').addEventListener('click', async () => {
  const nm = ($('#tname').value || '').trim();
  if (!nm){ const f = $('#tname'), m = $('#tnameMsg'); m.classList.add('on'); f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); f.focus({ preventScroll:true }); return; }
  if (entering) return; entering = true; Snd.stamp();
  S.name = nm;
  $('#stamp').classList.add('on'); await wait(900);
  $('#paper').classList.add('fold'); await wait(1000);
  await fadeTo('sChar', 'white', 700, 300); startChar();
});

// ═════ 꿈 정령 꾸미기 ═════
S.look = (() => { try { return cleanLook(JSON.parse(localStorage.getItem('mp_look') || 'null')); } catch(e) { return defaultLook(); } })();
let charRun = false;
function renderLookOpts(){
  const box = $('#lookOpts'); box.innerHTML = '';
  const label = { eye: '눈', cheek: '볼', acc: '머리 장식', tone: '몸빛' };
  LOOK_KEYS.forEach(k => { const row = document.createElement('div'); row.className = 'row'; const sp = document.createElement('span'); sp.textContent = label[k]; row.appendChild(sp);
    LOOK[k].forEach(([id, nm]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = nm; b.className = S.look[k] === id ? 'on' : '';
      b.addEventListener('click', () => { S.look[k] = id; Snd.pick && Snd.pick(); try { localStorage.setItem('mp_look', JSON.stringify(S.look)); } catch(e) {} renderLookOpts(); }); row.appendChild(b); });
    box.appendChild(row); });
}
function startChar(){ renderLookOpts(); charRun = true; requestAnimationFrame(loopChar); }
function loopChar(now){
  if (!charRun) return; requestAnimationFrame(loopChar);
  const c = $('#charCv'), x = c.getContext('2d'), t = now/1000; x.setTransform(2, 0, 0, 2, 0, 0); x.clearRect(0, 0, 420, 440);
  drawCharacter(x, 'ghost', 210, 370, t, { look: S.look, scale: 3.1, me: true });
}
$('#charGo').addEventListener('click', async () => { Snd.paper(); await fadeTo('s05', 'white', 700, 300); charRun = false; start05(); });

// ═════ 05 기억 고르기 / 06 배경 고르기 (같은 깊이 공간) ═════
const SP = { items: [], camZ: 0, camT: 0, mode: 'mem', run: false };
function buildSpace(){
  const el = $('#space'); el.innerHTML = '';
  let k = 0;
  const rings = MP.OBJ.length > 30 ? 2 : 3;
  for (let ring = 0; ring < rings; ring++) MP.OBJ.forEach((o, i) => {
    const a = (i / MP.OBJ.length) * Math.PI*2*2.618 + ring*Math.PI, rad = .5 + (k*0.61803 % 1)*.55;
    const it = { o, x: Math.cos(a)*rad*1.25, y: Math.sin(a)*rad*.85, z: -ring*5.2 - (k*0.37 % 1)*5.2, el: document.createElement('div') };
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
  if (P5[e.id]){ frame.src = `p5/${e.id}/index.html${S.visiting ? '?visit=1' : ''}`; frame.hidden = false; }
  showHow(e.id, 1400);
}
// ── 꿈 속 안내: 감정마다 무엇을 해 보면 되는지 — 해 보면(또는 잠시 뒤) 사라짐, '?'를 누르면 다시 보임
const HOW = {
  seollem:   ['움직이고 만나며 설렘을 느껴봅니다', '', 'move'],
  oeroum:    ['가까이 다가가지 않으면 자꾸 멀어집니다', '', 'move'],
  huimang:   ['길게 꾹 누르면 희망이 자라고, 손을 떼면 위로 떠오릅니다', '', 'press'],
  bunno:     ['휘젓거나 잡아당겼다 놓으면 분노가 달아오릅니다', '', 'press'],
  geurium:   ['천천히 움직이면 기억의 잔상이 겹겹이 남고, 잠시 머물면 흩어진 기억이 모여듭니다', '', 'move'],
  jeulgeoum: ['연달아 누를 수록 즐거움이 팡! 하고 터집니다', '', 'press'],
  pyeonan:   ['부드럽게 쓰다듬으면 힘을 빼고 천천히 가라앉습니다', '', 'move'],
  buran:     ['꾹 누르면 불안의 금이 생겨나고, 손을 떼면 천천히 아뭅니다', '', 'press']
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
$('#exit8').addEventListener('click', async () => { Snd.bgmStop(); hideHow(); if (S.visiting){ S.in08 = null; closeCard(); frame.hidden = true; frame.removeAttribute('src'); await window.__backToAlley(); return; } if (S.in08){ S.stay = S.stay || {}; S.stay[S.in08.id] = (S.stay[S.in08.id] || 0) + Date.now() - S.in08.at; S.in08 = null; } closeCard(); frame.hidden = true; frame.removeAttribute('src'); await backToStreet(); });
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
    if (!Gen.state.seeded){ Gen.setSeed([S.name, S.no, (S.mems || []).map(o => o.id).join(','), (S.visits || []).join(','), S.land, Date.now()].join('|')); Gen.state.seeded = true; }
    Gen.start();
  };
  $('#reroll10').addEventListener('click', () => { Gen.reroll(); Snd.click && Snd.click(); });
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
  // 깨어나기: 바로 여정표 화면으로 넘어감
  $('#wake').addEventListener('click', async () => { Street.stop(); Snd.street(false); Snd.wake();
    veil.classList.remove('black'); veil.style.transitionDuration = '900ms'; veil.classList.add('show'); await wait(1200);
    show('s11'); enter11(true); await wait(60); veil.classList.remove('show'); await wait(700); play11(); });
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
      if (labels){ c.font = '700 16px "Source Han Serif K VF","Noto Serif KR",serif'; c.textAlign = 'center'; c.fillText(n, x, y + 30); } });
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
    const T = (t, X, Y, size, w, col, al='left') => { x.font = `${w} ${size}px "Source Han Serif K VF","Noto Serif KR",serif`; x.fillStyle = col; x.textAlign = al; x.textBaseline = 'top'; x.fillText(t, X, Y); };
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
  const LKEY = 'mp_archive4';
  try { ['mp_archive', 'mp_stars', 'mp_seen', 'mp_replies', 'mp_no', 'mp_no2', 'mp_no3', 'mp_archive2', 'mp_stars2', 'mp_seen2', 'mp_replies2', 'mp_no4', 'mp_archive3', 'mp_stars3', 'mp_seen3', 'mp_replies3'].forEach(k => localStorage.removeItem(k)); } catch(e) {}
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
      W.room.onPeers(ch => { W.peers = ((ch && ch.peers) || []).filter(p => p && !p.isMe && p.kind === 'viewer' && p.presence && typeof p.presence.x === 'number').map(p => ({ state: p.presence, pos: (W.peers.find(q => q.state.tok === p.presence.tok) || {}).pos })); refresh(); }, () => {});
      W.room.on('wave', m => { if (m && m.data && !m.isMe) gotWave(m.data); }, () => {});
      W.room.on('twinkle', m => { if (m && !(m.isMe && m.sameTab) && m.data && typeof m.data.key === 'string') sparkle(m.data.key); }, () => {});
    } catch(e) {} }
  }
  function localState(){
    W.dreams = loadLocal().map(r => ({ ...r, key: r.key || ('l' + r.id), uid: W.uid })).sort((a, b) => a.at - b.at);
    const st = loadMap('mp_stars4'), sn = loadMap('mp_seen4'), rp = loadMap('mp_replies4');
    W.stars = {}; Object.keys(st).forEach(k => W.stars[k] = st[k] ? [W.uid] : []);
    W.seen = sn; W.replies = rp; layout();
  }

  const cv = $('#wCv'), cx = cv.getContext('2d');
  let DPR = 1, KK = 1, VW = 1330, VH = 900;
  const sizeCv = () => { DPR = Math.min(2, devicePixelRatio || 1); KK = Math.min(innerWidth/1440, innerHeight/900); VW = innerWidth/KK; VH = innerHeight/KK; cv.width = Math.round(innerWidth*DPR); cv.height = Math.round(innerHeight*DPR); };
  sizeCv(); addEventListener('resize', sizeCv);
  // ── 꿈의 골목: 맡겨진 꿈 하나가 가게 하나. 문 위엔 그 사람이 만든 간판, 진열창엔 한 줄과 여정표 ──
  //   골목은 흑백, 색은 간판에만. 별 달기 = 가게 앞 전구, 다녀감 = 문 앞 발자국, 답장 = 문틈 쪽지, 함께 걷는 사람 = 안개 속 그림자
  const SHOP = 520, GROUND = 700;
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
  // 실사 가게 사진 (1100 기준 좌표: 땅선 g, 간판판 f, 진열창 w, 문 dr)
  const SHOPS = [
    { src: 'assets/alley/dream1.jpg', g: 670, f: [28, 20, 1070, 165], w: [90, 235, 765, 645], dr: [775, 235, 1010, 660], dark: false, strip: [1025, 240, 1098, 640] },
    { src: 'assets/alley/dream3.jpg', g: 640, f: [8, 42, 1092, 170], w: [110, 190, 822, 612], dr: [838, 190, 995, 620], dark: true, strip: [0, 0, 1100, 40] },
  ];
  const shopOf = (d, i) => SHOPS[d ? Math.floor(rnd(d.key + 's')()*SHOPS.length) : ((i % SHOPS.length) + SHOPS.length) % SHOPS.length];
  // 가게 높이: 들어간 꿈 간판이 많을수록 벽이 위로 높아짐
  // 간판이 있으면 간판이 들어갈 만큼만 벽을 올림
  const signDim = si => { const h = 180, ww = Math.min(SHOP*.62, si.width*h/si.height); return [ww, ww*si.height/si.width]; };
  function shopGeo(sh, sx){ const s = SHOP/1100, left = sx - SHOP/2, y0 = sh.y0 || 0, top = GROUND - (sh.g - y0)*s;
    const R = r => [left + r[0]*s, top + (r[1] - y0)*s, (r[2] - r[0])*s, (r[3] - r[1])*s];
    return { s, left, top, F: R(sh.f), Wn: R(sh.w), D: R(sh.dr) }; }
  // 유리창 안은 실제 가게가 아니라 그 사람의 꿈 세상: 고른 배경 + 들어간 꿈 간판의 그래픽이 떠다님
  const LAND_ID = { '들판': 'field', '숲길': 'forest', '도시': 'city', '바다': 'sea', '구름 위': 'sky' }, landCache = {};
  function landCv(name){ const id = LAND_ID[name] || 'city'; if (landCache[id]) return landCache[id]; const im = img(`assets/land/${id}.jpg`); if (!im) return null;
    const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d'); g.filter = 'grayscale(.55) brightness(1.06) contrast(.85)'; g.drawImage(im, 0, 0); return landCache[id] = c; }
  function dreamWindow(x, d, gx, gy, gw, gh, t, hv){
    x.save(); x.beginPath(); x.rect(gx, gy, gw, gh); x.clip();
    const L = landCv(d.land); if (L){ const k = Math.max(gw/L.width, gh/L.height)*1.12, dw = L.width*k, dh = L.height*k, ox = Math.sin(t*.05 + gx*.01)*(dw - gw)*.4;
      x.drawImage(L, gx + (gw - dw)/2 + ox, gy + (gh - dh)/2, dw, dh); } else { x.fillStyle = '#E9E4E8'; x.fillRect(gx, gy, gw, gh); }
    const hz = x.createLinearGradient(0, gy, 0, gy + gh); hz.addColorStop(0, 'rgba(250,246,249,.45)'); hz.addColorStop(.5, 'rgba(250,246,249,.12)'); hz.addColorStop(1, 'rgba(250,246,249,.5)'); x.fillStyle = hz; x.fillRect(gx, gy, gw, gh);
    const ids = (d.visits || []).filter((v, i, a) => a.indexOf(v) === i).slice(0, 5), r = rnd(d.key + 'w');
    ids.forEach((id, i) => { const im = id === 'mine' ? img(d.sign) : img(`assets/emo/${id}.png`); if (!im) return;
      const sz = gh*(.34 + r()*.18), w = sz*im.width/Math.max(im.width, im.height), h = sz*im.height/Math.max(im.width, im.height);
      const px = gx + gw*(.15 + ((i + r()*.6)/Math.max(1, ids.length))*.72), py = gy + gh*(.28 + r()*.22) + Math.sin(t*.7 + i*1.9)*gh*.03;
      x.globalAlpha = hv ? .95 : .8; x.drawImage(im, px - w/2, py - h/2, w, h); });
    x.globalAlpha = 1; if (hv){ const rg = x.createRadialGradient(gx + gw/2, gy + gh*.45, 4, gx + gw/2, gy + gh*.45, gw*.7); rg.addColorStop(0, 'rgba(255,255,255,.45)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = rg; x.fillRect(gx, gy, gw, gh); }
    for (let k = 0; k < 10; k++){ const a = (t*.12 + k*.37) % 1, sx2 = gx + gw*((k*.618 + .1) % 1), sy2 = gy + gh*(1 - a); x.fillStyle = `rgba(255,255,255,${.7*Math.sin(a*Math.PI)})`; x.beginPath(); x.arc(sx2, sy2, 1.6, 0, 7); x.fill(); }
    x.restore();
  }
  function drawShop(x, d, sx, t, empty, idx){
    const sh = shopOf(empty ? null : d, idx), G = shopGeo(sh, sx), { s, left, top, F, Wn, D } = G, ph = img(sh.src), si = empty ? null : img(d.sign), SD = si ? signDim(si) : null, PARA = SD ? Math.max(14, SD[1] + 24 - (F[1] - top)) : 14;
    const hv = !empty && (hover === d.key || openKey === d.key), mine = !empty && (myKeys.has(d.key) || d.uid === W.uid);
    if (!ph){ x.fillStyle = '#b9b5b9'; x.fillRect(left, top - PARA, SHOP, GROUND - top + PARA); return; }
    // 위로 이어진 벽 (사진 윗부분을 뒤집어 이어 붙임) + 갓돌
    { const [a0, b0, a1, b1] = sh.strip, tw = (a1 - a0)*s, th = (b1 - b0)*s; x.save(); x.beginPath(); x.rect(left, top - PARA, SHOP, PARA); x.clip();
      for (let j = 0; top - j*th > top - PARA - 1; j++) for (let k = 0; left + k*tw < left + SHOP; k++){
        x.save(); x.translate(left + k*tw + (k % 2 ? tw : 0), top - j*th - (j % 2 ? th : 0)); x.scale(k % 2 ? -1 : 1, j % 2 ? 1 : -1);
        x.drawImage(ph, a0, b0, a1 - a0, b1 - b0, 0, 0, tw + .5, th + .5); x.restore(); }
      x.restore(); }
    x.fillStyle = 'rgba(245,243,245,.18)'; x.fillRect(left, top - PARA, SHOP, PARA);
    const cp = x.createLinearGradient(0, top - PARA - 10, 0, top - PARA + 6); cp.addColorStop(0, '#cfcbcf'); cp.addColorStop(1, '#7d787d');
    x.fillStyle = cp; x.fillRect(left - 2, top - PARA - 10, SHOP + 4, 16);
    // 가게 사진
    x.drawImage(ph, 0, sh.y0 || 0, 1100, sh.g - (sh.y0 || 0), left, top, SHOP, GROUND - top);
    // 가게 사이 이음매 (빗물 홈통)
    x.fillStyle = 'rgba(40,36,40,.35)'; x.fillRect(left - 1, top - PARA - 10, 2, GROUND - top + PARA + 10);
    x.fillStyle = '#5d585d'; x.fillRect(left - 4, top - PARA + 6, 8, GROUND - top + PARA - 6); x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(left - 3, top - PARA + 6, 2, GROUND - top + PARA - 6);
    // 안에서 새어 나오는 불빛 (가까이 갔을 때)
    if (hv || mine){ x.save(); x.globalCompositeOperation = 'screen'; const a = hv ? .5 : .22, rg = x.createRadialGradient(Wn[0] + Wn[2]/2, Wn[1] + Wn[3]*.45, 4, Wn[0] + Wn[2]/2, Wn[1] + Wn[3]*.45, Wn[2]*.7);
      rg.addColorStop(0, `rgba(255,255,255,${a})`); rg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = rg; x.fillRect(Wn[0], Wn[1], Wn[2], Wn[3]); x.restore(); }
    const paper = (cx, cy, w, h, rot, tape) => { x.save(); x.translate(cx, cy); x.rotate(rot); x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(-w/2 + 2, -h/2 + 3, w, h); x.fillStyle = '#FFFFFF'; x.fillRect(-w/2, -h/2, w, h);
      if (tape){ x.fillStyle = 'rgba(255,255,255,.75)'; x.fillRect(-11, -h/2 - 5, 22, 9); } return () => x.restore(); };
    if (empty){
      // 빈 가게: 진열창을 종이로 가려 둠
      x.fillStyle = 'rgba(236,235,236,.95)'; x.fillRect(Wn[0], Wn[1], Wn[2], Wn[3]);
      x.strokeStyle = 'rgba(120,114,108,.25)'; x.lineWidth = 1; for (let k = 1; k < 4; k++){ x.beginPath(); x.moveTo(Wn[0] + Wn[2]*k/4 + (k % 2 ? 3 : -2), Wn[1]); x.lineTo(Wn[0] + Wn[2]*k/4, Wn[1] + Wn[3]); x.stroke(); }
      const done = paper(Wn[0] + Wn[2]/2, Wn[1] + Wn[3]*.42, 70, 34, .02, true); x.font = '700 11px "Source Han Serif K VF","Noto Serif KR",serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#6f666b'; x.fillText('빈 가게', 0, 1); done();
      return;
    }
    dreamWindow(x, d, Wn[0], Wn[1], Wn[2], Wn[3], t, hv);
    { const ix = D[2]*.1, iy = D[3]*.05; x.fillStyle = 'rgba(238,234,238,.9)'; x.fillRect(D[0] + ix, D[1] + iy, D[2] - ix*2, D[3] - iy*2); }
    x.strokeStyle = 'rgba(70,64,70,.75)'; x.lineWidth = 2; x.strokeRect(Wn[0], Wn[1], Wn[2], Wn[3]);
    // 진열창 안: 여정표와 한 줄 쪽지를 유리 안쪽에 붙여 둠
    const rec = img(d.rec), gx = Wn[0], gy = Wn[1], gw = Wn[2], gh = Wn[3];
    if (rec){ const h = Math.min(gh*.62, 86), w = h*rec.width/rec.height; x.save(); x.translate(gx + 12 + w/2, gy + gh - h/2 - 12); x.rotate(-.04); x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(-w/2 + 3, -h/2 + 4, w, h); x.drawImage(rec, -w/2, -h/2, w, h); x.fillStyle = 'rgba(255,255,255,.75)'; x.fillRect(-10, -h/2 - 5, 20, 9); x.restore(); }
    { x.font = '700 11px "Source Han Serif K VF","Noto Serif KR",serif'; const nw = Math.min(112, gw*.42), lines = d.note ? wrapText(x, d.note, nw - 18).slice(0, 4) : ['말없이', '맡긴 꿈'], nh = 22 + lines.length*16 + 14;
      const cx = gx + gw - nw/2 - 12, cy = gy + gh - nh/2 - 12; const done = paper(cx, cy, nw, nh, .035, true);
      x.textAlign = 'left'; x.textBaseline = 'top'; x.fillStyle = '#4a4246'; lines.forEach((l, i) => x.fillText(l, -nw/2 + 9, -nh/2 + 12 + i*16));
      x.font = '700 9px "Source Han Serif K VF","Noto Serif KR",serif'; x.fillStyle = 'rgba(74,66,70,.55)'; x.fillText(d.date || '', -nw/2 + 9, nh/2 - 16); done(); }
    // 유리 반사 한 줄
    x.fillStyle = 'rgba(255,255,255,.07)'; x.beginPath(); x.moveTo(gx + gw*.2, gy); x.lineTo(gx + gw*.4, gy); x.lineTo(gx + gw*.18, gy + gh); x.lineTo(gx - 0, gy + gh); x.closePath(); x.fill();
    // 전구 줄 (전구 켜기): 간판판 바로 아래
    const ns = (W.stars[d.key] || []).length, nb = 11, by = F[1] + F[3] + 4;
    x.strokeStyle = 'rgba(40,36,40,.8)'; x.lineWidth = 1.1; x.beginPath();
    for (let k = 0; k <= 40; k++){ const px = F[0] + 6 + (F[2] - 12)*k/40, py = by + Math.sin(Math.PI*k/40)*12; k ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke();
    for (let k = 0; k < nb; k++){ const px = F[0] + 6 + (F[2] - 12)*(k + .5)/nb, py = by + Math.sin(Math.PI*(k + .5)/nb)*12 + 6, on = k < ns;
      if (on){ const rg = x.createRadialGradient(px, py, 0, px, py, 22); rg.addColorStop(0, 'rgba(255,244,222,.95)'); rg.addColorStop(1, 'rgba(255,244,222,0)'); x.fillStyle = rg; x.beginPath(); x.arc(px, py, 22, 0, 7); x.fill(); }
      x.fillStyle = on ? '#FFF6E6' : 'rgba(90,85,90,.9)'; x.beginPath(); x.arc(px, py, 3.6, 0, 7); x.fill(); }
    // 간판판에 칠한 이름
    x.font = '900 15px "Source Han Serif K VF","Noto Serif KR",serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const nm = mine ? `${d.name} (나의 꿈)` : d.name, fy = F[1] + F[3]/2 + 1;
    x.fillStyle = sh.dark ? 'rgba(0,0,0,.35)' : 'rgba(255,255,255,.35)'; x.fillText(nm, sx + 1, fy + 1);
    x.fillStyle = sh.dark ? 'rgba(232,228,224,.9)' : 'rgba(58,52,56,.88)'; x.fillText(nm, sx, fy);
    // 직접 만든 간판: 이어 올린 벽에 쇠 받침으로 고정
    if (si){ const [ww, hh] = SD, cy = F[1] - 10 - hh/2, a = Math.sin(t*.6 + rnd(d.key)()*6)*.004;
      x.fillStyle = 'rgba(0,0,0,.12)'; x.beginPath(); x.ellipse(sx + 3, cy + 6, ww*.46, hh*.46, 0, 0, 7); x.fill();
      x.save(); x.translate(sx, cy); x.rotate(a); x.shadowColor = 'rgba(0,0,0,.28)'; x.shadowBlur = 10; x.shadowOffsetY = 5; x.drawImage(si, -ww/2, -hh/2, ww, hh); x.restore();
    }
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
      drawShop(x, d, sx, t, !d, i);
    }
    // 길
    const pg = x.createLinearGradient(0, GROUND, 0, B0); pg.addColorStop(0, '#9e999e'); pg.addColorStop(.4, '#bdb8bd'); pg.addColorStop(1, '#dedade'); x.fillStyle = pg; x.fillRect(L0, GROUND, VW, B0 - GROUND);
    const ds = x.createLinearGradient(0, GROUND, 0, GROUND + 50); ds.addColorStop(0, 'rgba(20,18,20,.35)'); ds.addColorStop(1, 'rgba(20,18,20,0)'); x.fillStyle = ds; x.fillRect(L0, GROUND, VW, 50);
    x.fillStyle = '#6f6a6f'; x.fillRect(L0, GROUND, VW, 5);
    x.strokeStyle = 'rgba(160,154,160,.35)'; x.lineWidth = 1;
    for (let k = -14; k <= 14; k++){ const bx = 665 + k*120 - (cam.x % 120); x.beginPath(); x.moveTo(bx, GROUND + 6); x.lineTo(665 + (bx - 665)*2.6, B0 + 40); x.stroke(); }
    [GROUND + 40, GROUND + 100, GROUND + 180].forEach(y => { x.beginPath(); x.moveTo(L0, y); x.lineTo(R0v, y); x.stroke(); });
    // 다시 그려야 하는 것: 발자국은 길 위라 가게에서 그렸던 걸 덮지 않게 길 다음에 한 번 더
    for (let i = Math.max(0, first); i <= last; i++){ const d = W.dreams[i]; if (!d) continue; const sx = i*SHOP + SHOP/2 - cam.x + 665, Dg = shopGeo(shopOf(d, i), sx).D, dx = Dg[0] + Dg[2]/2 - 36;
      const nf = Math.min(10, W.seen[d.key] || 0), fr = rnd(d.key + 'f');
      for (let k = 0; k < nf; k++){ const fx = dx + 30 + (fr() - .5)*150, fy = GROUND + 30 + fr()*70; x.fillStyle = 'rgba(120,112,118,.22)';
        x.beginPath(); x.ellipse(fx, fy, 5, 9, -.3, 0, 7); x.fill(); x.beginPath(); x.ellipse(fx + 12, fy - 9, 5, 9, -.3, 0, 7); x.fill(); } }
    // 가로등 (앞쪽, 조금 빠른 시차)
    for (let i = Math.max(0, first); i <= last + 1; i += 1){ if (i % 2) continue; const lx = i*SHOP - cam.x + 665; if (lx < L0 - 50 || lx > R0v + 50) continue;
      x.fillStyle = '#363236'; x.fillRect(lx - 3, GROUND - 300, 6, 330); x.fillRect(lx - 3, GROUND - 300, 40, 5); x.fillRect(lx - 6, GROUND + 24, 12, 6);
      const rg = x.createRadialGradient(lx + 36, GROUND - 290, 0, lx + 36, GROUND - 290, 60); rg.addColorStop(0, 'rgba(255,250,240,.85)'); rg.addColorStop(1, 'rgba(255,250,240,0)'); x.fillStyle = rg; x.beginPath(); x.arc(lx + 36, GROUND - 290, 60, 0, 7); x.fill(); }
    // 꿈 친구들: 함께 걷는 여행자들 (머리 위엔 그 사람의 간판)
    let nearTok = null;
    for (const pr of W.peers){ const tx = pr.state.x; pr.pos = pr.pos == null ? tx : pr.pos + (tx - pr.pos)*.08; const px = pr.pos - cam.x + 665; pr.sx = px;
      if (px < L0 - 60 || px > R0v + 60) continue; const near = Math.abs(px - 665) < 230; if (near) nearTok = pr.state.tok;
      drawCharacter(x, 'ghost', px, GROUND + 22, t, { look: pr.state.look, name: pr.state.name, head: peerHead(pr.state), vel: tx - pr.pos, glow: near || hoverPeer === pr.state.tok });
      if (near){ x.font = '700 12px "Source Han Serif K VF","Noto Serif KR",serif'; x.textAlign = 'center'; x.fillStyle = `rgba(152,125,141,${.6 + Math.sin(t*3)*.3})`; x.fillText('마주쳤습니다', px, GROUND + 70); } }
    // 가까이 다가가면 그 사람의 꿈으로 들어갈 수 있게 열림 (한 번 만날 때마다 한 번)
    if (nearTok && nearTok !== metTok && !drag){ metTok = nearTok; const pr = W.peers.find(q => q.state.tok === nearTok); if (pr && !openKey) openWave(pr); }
    if (!nearTok && metTok){ metTok = null; }
    drawCharacter(x, 'ghost', 665, GROUND + 34, t, { look: S.look, name: S.name || '나', me: true, head: myHead(), vel: cam.tx - cam.x });
    // 주고받은 감정 간판이 머리 위에 떠오름
    waves = waves.filter(w => now - w.t < 4200);
    for (const w of waves){ const k = (now - w.t)/4200, im = img(`assets/sg/${w.emo}.png`); if (!im) continue;
      let wx = 665, wy = GROUND - 120; if (w.from){ const pr = W.peers.find(q => q.state.tok === w.from); if (pr && pr.sx != null){ wx = pr.sx; } }
      if (w.fly){ const pr = W.peers.find(q => q.state.tok === w.to); const ex = pr && pr.sx != null ? pr.sx : 665 + 300, e = Math.min(1, k*2.2); wx = 665 + (ex - 665)*(1 - Math.pow(1 - e, 3)); wy = GROUND - 120 - Math.sin(e*Math.PI)*60; }
      const a = k < .1 ? k*10 : k > .8 ? (1 - k)*5 : 1, sz = 140*(1 + (k < .12 ? (1 - k/.12)*.3 : 0));
      x.globalAlpha = a; x.drawImage(im, wx - sz/2, wy - sz - 20 - k*30, sz, sz*im.height/im.width); x.globalAlpha = 1; }
    // 안개
    const fg = x.createLinearGradient(0, GROUND - 120, 0, B0); fg.addColorStop(0, 'rgba(255,255,255,0)'); fg.addColorStop(.5, 'rgba(255,255,255,.18)'); fg.addColorStop(1, 'rgba(255,255,255,.55)'); x.fillStyle = fg; x.fillRect(L0, GROUND - 120, VW, B0 - GROUND + 120);
    const side = x.createLinearGradient(L0, 0, R0v, 0); side.addColorStop(0, 'rgba(255,255,255,.75)'); side.addColorStop(.18, 'rgba(255,255,255,0)'); side.addColorStop(.82, 'rgba(255,255,255,0)'); side.addColorStop(1, 'rgba(255,255,255,.75)'); x.fillStyle = side; x.fillRect(L0, T0, VW, VH);
    // 전구를 켜면 반짝
    sparks = sparks.filter(s => now - s.t < 1300);
    for (const s of sparks){ const k = (now - s.t)/1300, sx = s.x - cam.x + 665, rg = x.createRadialGradient(sx, GROUND - 270, 0, sx, GROUND - 270, 60 + 260*k);
      rg.addColorStop(0, `rgba(255,248,232,${.7*(1 - k)})`); rg.addColorStop(1, 'rgba(255,248,232,0)'); x.fillStyle = rg; x.fillRect(sx - 340, GROUND - 610, 680, 680); }
  }
  // ── 나만의 캐릭터: 꿈 속 작은 정령. 몸은 흑백, 머리 위에는 가장 많이 다녀온 감정 간판의 조각 ──
  const ELN = { seollem:1, jeulgeoum:1, huimang:1, pyeonan:1, oeroum:1, bunno:1, geurium:1, buran:1 };
  const ME = { tok: Math.random().toString(36).slice(2, 10) };
  // 머리 위 간판: 직접 만든 간판, 없으면 거리의 첫 간판
  const firstEmo = () => (S.mems || []).map(o => o.emo).find(e => ELN[e]) || (S.visits || []).find(v => ELN[v]) || '';
  function myHead(){ if (S.hung) return S.hung; const e = firstEmo(); return e ? img(`assets/sg/${e}.png`) : null; }
  function peerHead(st){ const d = st.key && W.dreams.find(q => q.key === st.key), u = d && safeUrl(d.sign); if (u) return img(u);
    return typeof st.sg === 'string' && ELN[st.sg] ? img(`assets/sg/${st.sg}.png`) : null; }
  function myKey(){ return keptKey || ([...W.dreams].reverse().find(d => d.uid === W.uid) || {}).key || ''; }
  let waves = [], hoverPeer = null, metTok = null;
  function peerAt(sx, sy){ for (const pr of W.peers){ if (pr.sx != null && Math.abs(sx - pr.sx) < 46 && sy > GROUND - 150 && sy < GROUND + 40) return pr; } return null; }
  // 다른 여행자를 누르면 감정 간판을 골라 건넴
  function openWave(pr){ const box = $('#wave'); box.dataset.tok = pr.state.tok; box.querySelector('b').textContent = String(pr.state.name || '여행자').slice(0, 12); box._pr = pr;
    const r = cv.getBoundingClientRect(); box.style.left = Math.max(10, Math.min(innerWidth - 380, (pr.sx - 665)*KK + innerWidth/2 - 180)) + 'px'; box.style.top = ((GROUND - 330 - 450)*KK + innerHeight/2) + 'px';
    box.classList.add('on'); Snd.paper(); }
  function closeWave(){ $('#wave').classList.remove('on'); }
  function sendWave(emo){ const tok = $('#wave').dataset.tok; closeWave(); if (!W.room) return;
    waves.push({ emo, t: performance.now(), fly: true, to: tok }); Snd.stamp();
    try { W.room.emit('wave', { to: tok, from: ME.tok, emo, name: String(S.name || '여행자').slice(0, 12) }).catch(() => {}); } catch(e) {} }
  function gotWave(d){ if (!d || typeof d.emo !== 'string' || !ELN[d.emo]) return; const mine = d.to === ME.tok;
    waves.push({ emo: d.emo, t: performance.now(), from: d.from });
    if (mine){ const m = $('#waveMsg'); m.textContent = `${String(d.name || '여행자').slice(0, 12)}님이 ${emoName(d.emo)} 간판을 건넸습니다`; m.classList.add('on'); clearTimeout(gotWave._t); gotWave._t = setTimeout(() => m.classList.remove('on'), 4200); Snd.stamp(); } }
  $('#wave').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.e) sendWave(b.dataset.e); else if (b.id === 'waveVisit'){ const pr = $('#wave')._pr; closeWave(); if (pr) visitPeer(pr); } else closeWave(); });
  // ── 다른 사람의 꿈에 들어가기: 그 사람의 간판으로 다시 빚은 꿈 ──
  const nearestEmo = (v, a) => MP.EMO.reduce((b, e) => Math.hypot(e.v - v, (e.a - a)*1.4) < Math.hypot(b.v - v, (b.a - a)*1.4) ? e : b).id;
  function dreamOf(d){ // 직접 만든 간판이 있으면 그 간판의 감정 자리에서, 없으면 그 사람 거리의 첫 간판
    const sign = safeUrl(d.sign);
    if (sign){ let emo = d.signEmo; if (!ELN[emo]){ const p = (d.pts || []).find(q => q[2] === '#987D8D') || (d.pts || [])[d.pts ? d.pts.length - 1 : 0]; emo = p ? nearestEmo(+p[0] || 0, +p[1] || 0) : ''; }
      return { emo: ELN[emo] ? emo : (d.first || (d.visits || []).find(v => ELN[v]) || 'seollem'), sign }; }
    return { emo: ELN[d.first] ? d.first : ((d.visits || []).find(v => ELN[v]) || 'seollem'), sign: '' }; }
  function visitPeer(pr){ const d = pr.state.key && W.dreams.find(q => q.key === pr.state.key);
    if (d) visitDream(d); else visitDream({ name: pr.state.name, first: pr.state.sg, visits: [] }); }
  async function visitDream(d){
    const v = dreamOf(d); closePanel(); closeWave(); run = false;
    try { sessionStorage.setItem('mp_visit', JSON.stringify({ sign: v.sign, seed: String(d.key || d.name || '') })); } catch(e) {}
    S.visiting = { name: String(d.name || '여행자').slice(0, 12), key: d.key || '' };
    if (d.key && W.shared){ markSeen(d); }
    await fadeTo('s08', 'white', 600, 400); enter08({ id: v.emo }, true);
    const m = $('#visitWho'); m.textContent = `${S.visiting.name}의 꿈`; m.classList.add('on');
  }
  window.__backToAlley = async () => { const k = S.visiting && S.visiting.key; S.visiting = null; $('#visitWho').classList.remove('on'); try { sessionStorage.removeItem('mp_visit'); } catch(e) {}
    await fadeTo('s12', 'white', 600, 300); setMode('world'); await startWorld(k || undefined); if (!run){ run = true; requestAnimationFrame(frame); } };
  $('#pVisit').addEventListener('click', () => { const d = W.dreams.find(q => q.key === openKey); if (d) visitDream(d); });
  function hitTest(sx, sy){ if (sy < GROUND - 560 || sy > GROUND + 40) return null; const i = Math.floor((sx - 665 + cam.x)/SHOP), d = W.dreams[i]; return d ? d.key : null; }
  const stageXY = e => [(e.clientX - innerWidth/2)/KK + 665, (e.clientY - innerHeight/2)/KK + 450];
  let drag = null, lastPres = 0;
  cv.addEventListener('pointerdown', e => { const [sx, sy] = stageXY(e); drag = { sx, cx: cam.tx, moved: false, lx: sx }; cv.setPointerCapture(e.pointerId); cam.vx = 0; });
  cv.addEventListener('pointermove', e => { const [sx, sy] = stageXY(e);
    if (drag){ const dx = sx - drag.sx; if (Math.abs(dx) > 5){ drag.moved = true; cv.classList.add('drag'); hideGuide('#hint12b'); }
      if (drag.moved){ cam.tx = drag.cx - dx; cam.vx = -(sx - drag.lx)*.7; drag.lx = sx; } }
    else { const pp = peerAt(sx, sy); hoverPeer = pp ? pp.state.tok : null; const h = pp ? null : hitTest(sx, sy); if (h !== hover){ hover = h; tip(h); } cv.classList.toggle('hov', !!h || !!pp); }
    presence(); });
  function presence(){ const now = performance.now(); if (W.room && now - lastPres > 150){ lastPres = now; try { W.room.presence({ x: Math.round(cam.x), y: 0, name: String(S.name || '여행자').slice(0, 12), tok: ME.tok, look: S.look, key: myKey(), sg: firstEmo() }).catch(() => {}); } catch(e) {} } }
  cv.addEventListener('pointerup', e => { const [sx, sy] = stageXY(e); const was = drag; drag = null; cv.classList.remove('drag'); if (was && !was.moved){ const pp = peerAt(sx, sy); if (pp){ openWave(pp); return; } closeWave(); const h = hitTest(sx, sy); if (h) openPanel(h); else closePanel(); } });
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
    if (!rs.length){ const p = document.createElement('p'); p.className = 'none'; p.textContent = '아직 나눈 이야기가 없습니다'; box.appendChild(p); }
    rs.slice(-30).forEach(r => { const p = document.createElement('p'), b = document.createElement('b'), i = document.createElement('i'), own = r.uid && r.uid === d.uid; p.className = own ? 'host' : ''; b.textContent = (r.name || '여행자') + (own ? ' (가게 주인)' : ''); i.textContent = ago(r.at); p.appendChild(b); p.appendChild(i); p.appendChild(document.createElement('br')); p.appendChild(document.createTextNode(r.text)); box.appendChild(p); });
    $('#pNotice').textContent = !W.shared ? '지금은 이 기기 안의 골목입니다. 함께 쓰는 저장소가 열린 곳에서는 다른 여행자들의 가게와 이야기가 함께 보입니다.'
      : !W.writable ? '이 페이지에서 보기 권한만 있어, 전구를 켜거나 이야기를 남길 수 없습니다.' : '';
    $('#pWrite').style.display = W.shared && !W.writable ? 'none' : '';
  }
  function ago(at){ if (!at) return ''; const m = Math.floor((Date.now() - at)/60000); return m < 1 ? '방금' : m < 60 ? `${m}분 전` : m < 1440 ? `${Math.floor(m/60)}시간 전` : `${Math.floor(m/1440)}일 전`; }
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
    else { const m = loadMap('mp_stars4'); m[key] = !on; saveMap('mp_stars4', m); W.stars[key] = !on ? [W.uid] : []; }
    paintPanel();
  });
  function markSeen(d){
    if (d.uid === W.uid) return;
    if (W.shared){ writeMine('seen', b => { const ids = new Set(b.ids || []); if (ids.has(d.key)) return b; ids.add(d.key); return { ids: [...ids].slice(-500) }; }); }
  }
  async function send(){
    const key = openKey, v = $('#pInput').value.trim().slice(0, 60); if (!key || !v) return; $('#pInput').value = ''; Snd.click();
    const item = { to: key, text: v, name: (S.name || '여행자').slice(0, 12), at: Date.now(), uid: W.uid };
    if (W.shared) await writeMine('replies', b => ({ items: [...(b.items || []), item].slice(-80) }));
    else { const m = loadMap('mp_replies4'); (m[key] = m[key] || []).push(item); saveMap('mp_replies4', m); W.replies = m; }
    paintPanel(); const sc = $('#pScroll'); sc.scrollTop = sc.scrollHeight;
  }
  $('#pSend').addEventListener('click', send);
  $('#pInput').addEventListener('keydown', e => { if (e.key === 'Enter') send(); });

  function refresh(){
    const n = W.dreams.length, live = W.peers.length;
    $('#kCnt').textContent = live ? `지금 ${live + 1}명이 함께 골목을 걷습니다` : '지금은 혼자 골목을 걷습니다';
    $('#kLive').textContent = live ? '다른 여행자를 만나면 그 사람의 꿈에 들어갈 수 있습니다' : '다른 이들의 꿈 간판을 만나봅니다';
    paintPanel();
  }

  // ── 맡기기 ──
  let pending = null, keptKey = null;
  function setMode(m){ $('#kWrite').classList.toggle('off', m !== 'write'); $('#kWorld').classList.toggle('off', m !== 'world'); cv.classList.toggle('off', m !== 'world'); $('#fx12').classList.toggle('off', m !== 'world'); $('#kGlow').classList.toggle('off', m === 'world'); }
  async function startWorld(focusKey){
    await W.ready; if (W.shared) subscribe(); else localState(); refresh(); presence();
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
        land: (MP.LANDS.find(l => l.id === S.land) || {}).name || '', weather: S.weather ? S.weather.name : '', visits: ids.slice(0, 20), pts, note: '',
        first: (S.mems || []).map(o => o.emo).find(Boolean) || '', signEmo: S.hung && Gen.state ? MP.EMO.reduce((b, e) => Math.hypot(e.v - Gen.state.v, (e.a - Gen.state.a)*1.4) < Math.hypot(b.v - Gen.state.v, (b.a - Gen.state.a)*1.4) ? e : b).id : '', look: S.look };
      const big = document.querySelector('#rec11'); rec.src = big.toDataURL('image/jpeg', .86);
      pending._rec = shrink(big, 320); pending._sign = S.hung ? shrink(S.hung, 220, 'image/png') : null;
      $('#kNote').value = ''; $('#kCount').textContent = '0 / 40';
      $('#kInfo').innerHTML = `${esc(pending.name)}, 입장 번호 ${String(pending.no).padStart(4,'0')}<br>${pending.date}   잠든 시각 ${pending.slept}   깨어난 시각 ${pending.woke}<br>${ids.length ? '들어간 꿈 ' + ids.map(emoName).join(', ') : '들어간 꿈이 없습니다'}`;
      setMode('write');
    }
    await fadeTo('s12', 'white', 600, 150);
    if (!keptKey) setTimeout(() => $('#kNote').focus({ preventScroll: true }), 300);
  }
  $('#keep11').addEventListener('click', () => { hideGuide('#hint11b'); openKeep(); });
  $('#kNote').addEventListener('input', e => { $('#kCount').textContent = `${e.target.value.length} / 40`; });
  $('#kNote').addEventListener('keydown', e => { if (e.key === 'Enter') $('#kSave').click(); });

  // 보관하기: 여정표가 빛으로 작아지며 꿈 세계로 날아가 하나의 별자리가 됨
  $('#kSave').addEventListener('click', async () => {
    if (!pending || keptKey) return; const btn = $('#kSave'); btn.disabled = true;
    pending.note = $('#kNote').value.trim().slice(0, 40);
    await W.ready;
    const entry = { ...pending }; delete entry._rec; delete entry._sign; entry.night = +S.slept;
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

// ═════ 모든 장면의 '뒤로' ═════
$('#back2').addEventListener('click', async e => { e.stopPropagation(); await fadeTo('s01', 'white', 600, 200); window.__eyeReset(); });
$('#back2').addEventListener('pointerdown', e => e.stopPropagation());
const sync3 = () => { $('#back3').textContent = $('#paper').classList.contains('flip') ? '← 안내서로' : '← 초대장으로'; };
$('#fold').addEventListener('click', () => setTimeout(sync3, 0));
$('#back3').addEventListener('click', async () => {
  if ($('#paper').classList.contains('flip')){ $('#paper').classList.remove('flip'); sync3(); return; }
  await fadeTo('s02', 'white', 600, 200); window.__envReset(); });
$('#backC').addEventListener('click', async () => { charRun = false; entering = false;
  $('#stamp').classList.remove('on'); $('#paper').classList.remove('fold'); $('#paper').classList.add('flip'); sync3();
  await fadeTo('s03', 'white', 600, 200); });
const sync5 = () => { $('#back5').textContent = SP.mode === 'land' ? '← 기억 다시 고르기' : '← 꿈 정령으로'; };
$('#next5').addEventListener('click', () => setTimeout(sync5, 0));
$('#back7').addEventListener('click', () => setTimeout(sync5, 900));
$('#back5').addEventListener('click', async () => {
  if (SP.mode === 'land'){ start05(); SP.camT -= 3; sync5(); return; }
  SP.run = false; await fadeTo('sChar', 'white', 600, 200); startChar(); });
$('#charGo').addEventListener('click', () => setTimeout(sync5, 1100));
$('#back11').addEventListener('click', async () => { await fadeTo('s07', 'white', 600, 200); Street.start(); Snd.street(true); });

}
