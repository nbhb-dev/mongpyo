// 몽표 夢標 꿈 일기장
// 몽표에서 꾼 하룻밤이 한 펼침면이 되고, 그날 모은 조각(고른 기억, 꿈 간판, 기록)을 붙여 둡니다.
// 테이프로 붙여 두지 않은 조각은 시간이 지나며 조금씩 흐려집니다.
'use strict';
const $ = s => document.querySelector(s);
const wait = ms => new Promise(r => setTimeout(r, ms));

const OBJ = { clock:'자명종', bear:'곰인형', ferris:'관람차', horse:'회전목마 말', carousel:'회전목마', keys:'열쇠 꾸러미', door:'나무 문', postbox:'우체통', phone:'다이얼 전화', frame:'액자', bench:'벤치', train:'지하철', map:'지도', traffic:'신호등', lock:'자물쇠', sneakers:'새 운동화', bouquet:'꽃다발', balloons:'풍선', icecream:'아이스크림', plane:'종이비행기', sprout:'새싹 화분', mug:'따뜻한 머그잔', umbrella:'접힌 우산', matches:'성냥갑', camera:'필름 카메라', cassette:'카세트테이프', hourglass:'모래시계' };
const EMO = { seollem:'설렘', jeulgeoum:'즐거움', huimang:'희망', pyeonan:'편안함', oeroum:'외로움', bunno:'분노', geurium:'그리움', buran:'불안' };
const FADE_START = 40e3, FADE_LEN = 240e3;   // 붙이고 40초 뒤부터 4분에 걸쳐 흐려짐

// ── 그날 밤들: 몽표(같은 주소 아래)가 남긴 기록을 읽음. 없으면 예시 한 밤 ──
let nights = [];
try { nights = JSON.parse(localStorage.getItem('mp_nights') || '[]').filter(n => n && n.key).sort((a, b) => a.key - b.key); } catch(e) {}
const EXAMPLE = !nights.length;
if (EXAMPLE) nights = [{ key: 1, example: true, name: '', no: 0, date: '', slept: '', woke: '', weather: '', land: '',
  mems: ['clock', 'ferris', 'carousel', 'door', 'phone', 'bench'], visits: ['seollem', 'jeulgeoum', 'geurium'], mine: '', note: '' }];
let cur = nights.length - 1;

// ── 저장: 밤마다 붙인 조각 ──
let pages = {}; try { pages = JSON.parse(localStorage.getItem('mpd_pages') || '{}'); } catch(e) {}
const save = () => { try { localStorage.setItem('mpd_pages', JSON.stringify(pages)); } catch(e) {} };
const P = () => (pages[nights[cur].key] ||= []);

// ── 무대 맞춤 (1440×900, 요소 위치는 그대로) ──
const stage = $('#stage'); let K = 1;
function fit(){ K = Math.min(innerWidth/1440, innerHeight/900); stage.style.transformOrigin = '50% 50%'; stage.style.transform = `translate(-50%,-50%) scale(${K})`; }
addEventListener('resize', fit); fit();
const toStage = e => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left)/K, (e.clientY - r.top)/K]; };
const BOOK = { x: 200, y: 52, w: 1040, h: 680 };

// ── 질감: 고운 필름 그레인 ──
{ const fr = [0, 1, 2].map(() => { const c = document.createElement('canvas'); c.width = c.height = 300; const x = c.getContext('2d'), d = x.createImageData(300, 300);
    for (let i = 0; i < d.data.length; i += 4){ const v = 128 + (Math.random() + Math.random() - 1)*60; d.data[i] = d.data[i+1] = d.data[i+2] = v; d.data[i+3] = 255; } x.putImageData(d, 0, 0); return c.toDataURL(); });
  let gi = 0; const g = $('#grain'); g.style.backgroundImage = `url(${fr[0]})`; setInterval(() => { gi = (gi + 1) % 3; g.style.backgroundImage = `url(${fr[gi]})`; }, 90);
  const st = document.createElement('style'); st.textContent = `.page::after{background-image:url(${fr[1]})}`; document.head.appendChild(st); }

// ── 소리: 종이와 테이프 (파일 없이 합성) ──
const Snd = { on: true, ctx: null,
  ac(){ if (!this.ctx){ try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch(e) {} } if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); return this.ctx; },
  noise(dur, f0, f1, q, g){ if (!this.on) return; const c = this.ac(); if (!c) return; const n = c.sampleRate*dur, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random()*2 - 1)*Math.pow(1 - i/n, 1.6);
    const s = c.createBufferSource(), f = c.createBiquadFilter(), v = c.createGain(); s.buffer = b; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, c.currentTime); f.frequency.exponentialRampToValueAtTime(f1, c.currentTime + dur);
    v.gain.value = g; s.connect(f).connect(v).connect(c.destination); s.start(); },
  tone(fr, dur, g){ if (!this.on) return; const c = this.ac(); if (!c) return; const o = c.createOscillator(), v = c.createGain(); o.type = 'sine'; o.frequency.value = fr;
    v.gain.setValueAtTime(0, c.currentTime); v.gain.linearRampToValueAtTime(g, c.currentTime + .01); v.gain.exponentialRampToValueAtTime(.0001, c.currentTime + dur); o.connect(v).connect(c.destination); o.start(); o.stop(c.currentTime + dur); },
  page(){ this.noise(.55, 900, 2600, .7, .5); },
  place(){ this.noise(.09, 600, 300, 1.2, .35); this.tone(392, .5, .025); },
  tape(){ this.noise(.32, 2400, 5200, 1.4, .3); },
  pick(){ this.noise(.06, 1800, 1200, 2, .2); },
  bell(){ this.tone(784, 1.4, .03); this.tone(1175, 1.8, .015); }
};
$('#soundBtn').addEventListener('click', () => { Snd.on = !Snd.on; $('#soundBtn').textContent = Snd.on ? '소리 켬' : '소리 끔'; });

// ── 입장권 (1사이트 입장권의 결) ──
function ticketHTML(n){
  const no = n.example ? '0000' : String(n.no || 0).padStart(4, '0');
  return `<div class="tk"><h4>夢標 입장권</h4><p class="no">입장 번호 ${no}</p><hr>
    <dl><dt>여행자 이름</dt><dd>${esc(n.name || (n.example ? '예시 여행자' : '이름 없는 여행자'))}</dd><dt>날짜</dt><dd>${esc(n.date || '')}</dd>
    <dt>잠든 시각</dt><dd>${esc(n.slept || '')}</dd><dt>깨어난 시각</dt><dd>${esc(n.woke || '')}</dd><dt>꿈의 날씨</dt><dd>${esc(n.weather || '')}</dd></dl>
    <div class="perf"></div><p class="dest">목적지<b>꿈의 세계${n.land ? `, ${esc(n.land)}` : ''}</b></p><img class="stamp" src="assets/stamp.png" alt=""></div>`;
}
function ticketEl(n, w){ const t = document.createElement('div'); t.className = 'ticket'; const k = w/300; t.style.width = w + 'px'; t.style.height = (518*k) + 'px';
  t.innerHTML = `<div class="in" style="transform:scale(${k})">${ticketHTML(n)}</div>`; return t; }
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));

// ── 펼침면 그리기 ──
function renderNight(){
  const n = nights[cur];
  $('#nDate').textContent = n.example ? '예시 밤' : n.date;
  $('#nTitle').textContent = n.example ? '어느 밤의 꿈' : `${n.name || '이름 없는 여행자'}의 밤`;
  const meta = [['잠든 시각', n.slept], ['깨어난 시각', n.woke], ['꿈의 날씨', n.weather], ['다녀간 곳', n.land], ['들어간 꿈 간판', (n.visits || []).map(v => EMO[v]).filter(Boolean).join(', ')]].filter(r => r[1]);
  $('#nMeta').innerHTML = meta.map(([a, b]) => `<span>${a}</span><b>${esc(b)}</b>`).join('');
  $('#nNote').innerHTML = n.example ? '몽표에서 꿈을 꾸고 오면<br>그날 밤의 조각이 이곳에 생깁니다' : (n.note ? `“${esc(n.note)}”` : '');
  $('#nEx').textContent = n.example ? '예시' : '';
  $('#pageNo').textContent = n.example ? '' : `No.${String(n.no || 0).padStart(4, '0')}`;
  $('#navPrev').disabled = cur <= 0; $('#navNext').disabled = cur >= nights.length - 1;
  $('#who').textContent = nights.some(x => x.name) ? `${[...nights].reverse().find(x => x.name).name}의 꿈` : '';
  renderPocket(); renderTray(); renderLayer();
}

// 입장권 주머니: 지금까지의 밤마다 한 장
function renderPocket(){
  const box = $('#stubs'); box.innerHTML = ''; const real = nights.filter(n => !n.example), list = real.slice(-6);
  $('#pocketEmpty').textContent = real.length ? '' : '아직 받은 입장권이 없습니다';
  list.forEach((n, i) => { const s = document.createElement('div'); s.className = 'stub'; const r = (i - (list.length - 1)/2)*5;
    s.style.left = (98 + (i - (list.length - 1)/2)*34) + 'px'; s.style.setProperty('--r', r + 'deg'); s.style.transform = `rotate(${r}deg)`; s.style.zIndex = i;
    s.appendChild(ticketEl(n, 132)); s.addEventListener('click', e => { e.stopPropagation(); openTickets(nights.indexOf(n), s); }); box.appendChild(s); });
}

// ── 조각 서랍 ──
let cat = 'all';
function pieces(n){
  const L = [];
  (n.mems || []).forEach(id => OBJ[id] && L.push({ pid: 'm:' + id, cat: 'mem', kind: 'img', src: `assets/obj/${id}.png`, w: 130, label: OBJ[id] }));
  if (n.mine) L.push({ pid: 'mine', cat: 'sign', kind: 'img', src: n.mine, w: 170, label: '내가 만든 간판' });
  (n.visits || []).forEach(id => EMO[id] && L.push({ pid: 'e:' + id, cat: 'sign', kind: 'img', src: `assets/emo/${id}.png`, w: 160, label: EMO[id] }));
  if (n.note) L.push({ pid: 'note', cat: 'rec', kind: 'slip', text: n.note, date: n.date, w: 210, label: '한 줄 기록' });
  if (!n.example) L.push({ pid: 'ticket', cat: 'rec', kind: 'ticket', w: 120, label: '입장권' });
  ['w', 'm', 'd'].forEach(t => L.push({ pid: 'tape:' + t, cat: 'tape', kind: 'tape', tape: t, w: 150, label: '테이프', many: true }));
  return L;
}
function pieceNode(pc, inTray){
  if (pc.kind === 'img'){ const im = new Image(); im.src = pc.src; im.alt = pc.label; im.draggable = false; if (!inTray){ im.style.maxWidth = pc.w + 'px'; im.style.maxHeight = (pc.h || pc.w*1.15) + 'px'; } return im; }
  if (pc.kind === 'slip'){ const d = document.createElement('div'); d.className = 'slip'; d.innerHTML = `${esc(pc.text)}<i>${esc(pc.date || '')}</i>`; return d; }
  if (pc.kind === 'tape'){ const d = document.createElement('div'); d.className = `tape ${pc.tape}`; return d; }
  if (pc.kind === 'ticket') return ticketEl(nights[cur], inTray ? 132 : pc.w);
}
function renderTray(){
  const box = $('#items'); box.innerHTML = ''; const used = new Set(P().map(s => s.pid));
  pieces(nights[cur]).filter(pc => cat === 'all' || pc.cat === cat).forEach(pc => {
    const it = document.createElement('div'); it.className = 'it' + (!pc.many && used.has(pc.pid) ? ' used' : ''); it.title = pc.label; it.appendChild(pieceNode(pc, true));
    it.addEventListener('pointerdown', e => startNew(e, pc, it)); box.appendChild(it); });
}
$('#cats').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; cat = b.dataset.c; document.querySelectorAll('#cats button').forEach(x => x.classList.toggle('on', x === b)); renderTray(); });
$('#items').addEventListener('wheel', e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)){ $('#items').scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });

// ── 붙인 조각 ──
const layer = $('#layer'); let sel = null, zTop = 10;
function pieceOf(s){ return pieces(nights[cur]).find(p => p.pid === s.pid) || (s.pid.startsWith('tape:') ? { pid: s.pid, kind: 'tape', tape: s.pid.slice(5), w: 150 } : null); }
function renderLayer(){
  layer.innerHTML = ''; sel = null; hideTools();
  P().forEach(s => { const pc = pieceOf(s); if (pc) layer.appendChild(makeSt(s, pc)); zTop = Math.max(zTop, s.z || 0); });
  pins(); fadeTick(true);
  $('#hintTray').innerHTML = '<b>붙이는 법</b>아래 조각을 끌어 페이지에 붙입니다<br>테이프로 붙여 두지 않은 조각은 조금씩 흐려집니다';
  $('#hintTray').classList.toggle('off', !document.body.classList.contains('open') || P().length > 0);
}
function makeSt(s, pc){
  const el = document.createElement('div'); el.className = 'st' + (pc.kind === 'tape' ? ' tp' : ''); el.appendChild(pieceNode(pc, false));
  const hd = document.createElement('div'); hd.className = 'hd'; el.appendChild(hd); el._s = s; place(el);
  el.addEventListener('pointerdown', e => { if (e.target === hd) startTurn(e, el); else startMove(e, el); });
  return el;
}
function place(el){ const s = el._s; el.style.transform = `translate(${s.x}px,${s.y}px) translate(-50%,-50%) rotate(${s.r}deg) scale(${s.k})`; el.style.zIndex = el.classList.contains('tp') ? 900 + (s.z || 0) : (s.z || 0); }

// 서랍에서 꺼내 붙이기
function startNew(e, pc, it){
  e.preventDefault(); Snd.ac(); Snd.pick(); const g = $('#ghost'); g.innerHTML = ''; const n = pieceNode(pc, false); g.appendChild(n);
  const r0 = (Math.random() - .5)*14; g.style.transform = `rotate(${r0}deg)`; g.style.opacity = '.92';
  const mv = ev => { const [x, y] = toStage(ev); g.style.left = (x - g.offsetWidth/2) + 'px'; g.style.top = (y - g.offsetHeight/2) + 'px'; };
  mv(e);
  const up = ev => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); g.innerHTML = '';
    const [x, y] = toStage(ev), bx = x - BOOK.x, by = y - BOOK.y;
    if (bx < 10 || by < 10 || bx > BOOK.w - 10 || by > BOOK.h - 10) return;
    const s = { pid: pc.pid, x: bx, y: by, r: r0, k: 1, z: ++zTop, at: Date.now() };
    P().push(s); save(); const el = makeSt(s, pc); layer.appendChild(el); select(el);
    pc.kind === 'tape' ? Snd.tape() : Snd.place(); pins(); renderTray(); $('#hintTray').classList.add('off'); };
  addEventListener('pointermove', mv); addEventListener('pointerup', up);
}
// 옮기기
function startMove(e, el){
  e.preventDefault(); e.stopPropagation(); select(el); const s = el._s, [x0, y0] = toStage(e), sx = s.x, sy = s.y; el.classList.add('drag'); let moved = false;
  const mv = ev => { const [x, y] = toStage(ev); if (Math.hypot(x - x0, y - y0) > 3) moved = true; s.x = Math.max(0, Math.min(BOOK.w, sx + x - x0)); s.y = Math.max(0, Math.min(BOOK.h, sy + y - y0)); place(el); showTools(el); };
  const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); el.classList.remove('drag'); if (moved){ save(); pins(); if (el.classList.contains('tp')) Snd.tape(); } };
  addEventListener('pointermove', mv); addEventListener('pointerup', up);
}
// 모서리를 끌어 돌리고 키우기
function startTurn(e, el){
  e.preventDefault(); e.stopPropagation(); const s = el._s, cx = BOOK.x + s.x, cy = BOOK.y + s.y, [x0, y0] = toStage(e), a0 = Math.atan2(y0 - cy, x0 - cx), d0 = Math.hypot(x0 - cx, y0 - cy), r0 = s.r, k0 = s.k;
  el.classList.add('drag');
  const mv = ev => { const [x, y] = toStage(ev); s.r = r0 + (Math.atan2(y - cy, x - cx) - a0)*180/Math.PI; s.k = Math.max(.35, Math.min(2.6, k0*Math.hypot(x - cx, y - cy)/d0)); place(el); showTools(el); };
  const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); el.classList.remove('drag'); save(); pins(); };
  addEventListener('pointermove', mv); addEventListener('pointerup', up);
}
layer.addEventListener('wheel', e => { const el = e.target.closest('.st'); if (!el) return; e.preventDefault(); select(el); const s = el._s;
  if (e.shiftKey) s.r += e.deltaY > 0 ? 4 : -4; else s.k = Math.max(.35, Math.min(2.6, s.k*(e.deltaY > 0 ? .95 : 1.05))); place(el); showTools(el); clearTimeout(el._w); el._w = setTimeout(() => { save(); pins(); }, 300); }, { passive: false });

function select(el){ if (sel && sel !== el) sel.classList.remove('sel'); sel = el; el.classList.add('sel'); showTools(el); }
function showTools(el){ const t = $('#tools'), s = el._s, r = el.getBoundingClientRect(), br = $('#book').getBoundingClientRect(); t.style.display = 'flex';
  t.style.left = ((r.left - br.left)/K + r.width/K/2) + 'px'; t.style.top = Math.max(-26, (r.top - br.top)/K - 30) + 'px'; t.style.transform = 'translateX(-50%)'; }
function hideTools(){ $('#tools').style.display = 'none'; }
document.addEventListener('pointerdown', e => { if (!e.target.closest('.st, #tools') && sel){ sel.classList.remove('sel'); sel = null; hideTools(); } });
$('#tools').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !sel) return; const s = sel._s, L = P();
  if (b.dataset.a === 'up'){ s.z = ++zTop; place(sel); }
  if (b.dataset.a === 'down'){ const mn = Math.min(...L.map(o => o.z || 0)); s.z = mn - 1; place(sel); }
  if (b.dataset.a === 'del'){ L.splice(L.indexOf(s), 1); sel.remove(); sel = null; hideTools(); Snd.pick(); renderTray(); }
  save(); pins(); });
addEventListener('keydown', e => { if ((e.key === 'Delete' || e.key === 'Backspace') && sel){ e.preventDefault(); $('#tools [data-a=del]').click(); } });

// ── 테이프로 붙잡은 조각은 흐려지지 않음 ──
function pins(){
  const els = [...layer.children], tapes = els.filter(e => e.classList.contains('tp'));
  els.forEach(el => { if (el.classList.contains('tp')) return; const r = el.getBoundingClientRect();
    const was = el._s.pin; el._s.pin = tapes.some(t => { const q = t.getBoundingClientRect();
      const ix = Math.min(r.right, q.right) - Math.max(r.left, q.left), iy = Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top);
      return ix > 10*K && iy > 6*K; });
    if (el._s.pin && !was){ el._s.held = Date.now(); Snd.bell(); }
    if (!el._s.pin && was) el._s.at = Date.now() - FADE_START; });
  save(); fadeTick();
}
function fadeTick(instant){
  const now = Date.now();
  [...layer.children].forEach(el => { if (el.classList.contains('tp')) return; const s = el._s;
    const f = s.pin ? 0 : Math.max(0, Math.min(1, (now - (s.at || now) - FADE_START)/FADE_LEN));
    if (instant) el.style.transition = 'none';
    el.style.opacity = (1 - f*.72).toFixed(3); el.style.filter = f ? `blur(${(f*3.2).toFixed(2)}px) grayscale(${(f*.8).toFixed(2)})` : '';
    if (instant) requestAnimationFrame(() => el.style.transition = ''); });
}
setInterval(fadeTick, 1000);

// ── 꺼내 보는 입장권 ──
let tIdx = 0, tFrom = null;
function openTickets(i, stub){
  tFrom = stub; const real = nights.filter(n => !n.example); tIdx = real.indexOf(nights[i]); const wrap = $('#tWrap'); wrap.innerHTML = '';
  real.forEach((n, j) => { const t = ticketEl(n, 300); t.style.left = '570px'; t.style.top = '191px'; t.dataset.j = j;
    t.addEventListener('click', e => { e.stopPropagation(); +t.dataset.j === tIdx ? closeTickets() : (tIdx = +t.dataset.j, layoutTickets(), Snd.pick()); }); wrap.appendChild(t); });
  // 주머니 자리에서 출발
  const sr = stub.getBoundingClientRect(), str = stage.getBoundingClientRect(), sx = (sr.left - str.left)/K, sy = (sr.top - str.top)/K;
  [...wrap.children].forEach(t => { t.style.transition = 'none'; t.style.transform = `translate(${sx - 570}px,${sy - 191}px) scale(.44)`; t.style.opacity = +t.dataset.j === tIdx ? 1 : 0; });
  stub.style.visibility = 'hidden'; $('#tview').classList.add('on'); Snd.page();
  requestAnimationFrame(() => requestAnimationFrame(() => { [...wrap.children].forEach(t => t.style.transition = ''); layoutTickets(); }));
}
function layoutTickets(){
  [...$('#tWrap').children].forEach(t => { const d = +t.dataset.j - tIdx, ad = Math.abs(d);
    t.style.transform = d ? `translate(${d*330}px,${ad*26}px) rotate(${d*6}deg) scale(${Math.max(.6, .82 - (ad - 1)*.1)})` : 'translate(0,0) scale(1)';
    t.style.opacity = ad > 2 ? 0 : d ? .62 : 1; t.style.zIndex = 10 - ad; t.style.filter = d ? 'drop-shadow(0 4px 8px rgba(120,90,110,.12)) blur(.6px)' : ''; });
  const n = $('#tWrap').children.length; $('#tPrev').disabled = tIdx <= 0; $('#tNext').disabled = tIdx >= n - 1;
}
function closeTickets(){
  const wrap = $('#tWrap'), t = wrap.children[tIdx], real = nights.filter(n => !n.example), stubs = [...$('#stubs').children], list = real.slice(-6);
  const back = stubs[list.indexOf(real[tIdx])] || tFrom;
  if (t && back){ const sr = back.getBoundingClientRect(), str = stage.getBoundingClientRect(); t.style.transform = `translate(${(sr.left - str.left)/K - 570}px,${(sr.top - str.top)/K - 191}px) scale(.44)`; }
  [...wrap.children].forEach(o => { if (o !== t) o.style.opacity = 0; });
  $('#tview').classList.remove('on'); Snd.pick();
  setTimeout(() => { stubs.forEach(s => s.style.visibility = ''); wrap.innerHTML = ''; }, 800);
}
$('#tview .veil').addEventListener('click', closeTickets);
$('#tPrev').addEventListener('click', () => { if (tIdx > 0){ tIdx--; layoutTickets(); Snd.pick(); } });
$('#tNext').addEventListener('click', () => { if (tIdx < $('#tWrap').children.length - 1){ tIdx++; layoutTickets(); Snd.pick(); } });
addEventListener('keydown', e => { if (!$('#tview').classList.contains('on')) return; if (e.key === 'ArrowLeft') $('#tPrev').click(); if (e.key === 'ArrowRight') $('#tNext').click(); if (e.key === 'Escape') closeTickets(); });

// ── 표지 열기와 덮기, 밤 넘기기 ──
const leaf = $('#leaf'), ease = 'cubic-bezier(.6,.02,.2,1)';
let busy = false;
async function turn(from, to, dur){ leaf.style.transition = 'none'; leaf.style.transform = `rotateY(${from}deg)`; leaf.getBoundingClientRect();
  leaf.style.transition = `transform ${dur}ms ${ease}`; leaf.style.transform = `rotateY(${to}deg)`;
  const sh = leaf.querySelector('.shade'); sh.style.transition = `opacity ${dur/2}ms`; sh.style.opacity = .9; setTimeout(() => sh.style.opacity = 0, dur/2);
  await wait(dur); }
leaf.addEventListener('click', openBook);
async function openBook(){
  if (busy || document.body.classList.contains('open')) return; busy = true; Snd.ac(); Snd.page();
  $('#hintCover').classList.add('off'); document.body.classList.add('open');
  await turn(0, -180, 1500); leaf.classList.remove('cover'); leaf.style.visibility = 'hidden'; $('#cover').style.display = 'none';
  $('#hintTray').classList.toggle('off', P().length > 0); busy = false;
}
$('#closeBtn').addEventListener('click', async () => {
  if (busy) return; busy = true; hideTools(); if (sel){ sel.classList.remove('sel'); sel = null; }
  $('#hintTray').classList.add('off'); $('#cover').style.display = ''; leaf.style.visibility = ''; Snd.page();
  await turn(-180, 0, 1400); document.body.classList.remove('open'); leaf.classList.add('cover'); $('#hintCover').classList.remove('off'); busy = false; });
async function flip(dir){
  const ni = cur + dir; if (busy || ni < 0 || ni >= nights.length) return; busy = true; hideTools(); Snd.page();
  $('#cover').style.display = 'none'; leaf.style.visibility = ''; layer.style.opacity = 0; $('#night').style.opacity = 0;
  const p = turn(dir > 0 ? 0 : -180, dir > 0 ? -180 : 0, 1300);
  await wait(650); cur = ni; renderNight(); layer.style.opacity = 1; $('#night').style.opacity = 1;
  await p; leaf.style.visibility = 'hidden'; busy = false;
}
$('#navPrev').addEventListener('click', () => flip(-1));
$('#navNext').addEventListener('click', () => flip(1));

renderNight();
