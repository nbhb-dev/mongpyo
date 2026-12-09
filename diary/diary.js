// 몽표 夢標 꿈 일기장
// 하룻밤이 한 펼침면이 되고, 그날 꿈에서 가져온 조각들이 책 양옆 안개 속을 떠다닙니다.
// 붙이고, 테이프로 붙잡고, 그리거나 손글씨로 적습니다. 테이프로 붙잡지 않은 것은 조금씩 흐려집니다.
// 종이가 얇아서 지난 밤에 붙인 것이 뒤집힌 채 희미하게 비쳐 보입니다.
'use strict';
const $ = s => document.querySelector(s);
const wait = ms => new Promise(r => setTimeout(r, ms));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 9);
const Q = new URLSearchParams(location.search), EMBED = Q.has('embed');

const OBJ = { clock:'자명종', bear:'곰인형', ferris:'관람차', horse:'회전목마 말', carousel:'회전목마', keys:'열쇠 꾸러미', door:'나무 문', postbox:'우체통', phone:'다이얼 전화', frame:'액자', bench:'벤치', train:'지하철', map:'지도', traffic:'신호등', lock:'자물쇠', sneakers:'새 운동화', bouquet:'꽃다발', balloons:'풍선', icecream:'아이스크림', plane:'종이비행기', sprout:'새싹 화분', mug:'따뜻한 머그잔', umbrella:'접힌 우산', matches:'성냥갑', camera:'필름 카메라', cassette:'카세트테이프', hourglass:'모래시계' };
const EMO = { seollem:'설렘', jeulgeoum:'즐거움', huimang:'희망', pyeonan:'편안함', oeroum:'외로움', bunno:'분노', geurium:'그리움', buran:'불안' };
const TAPES = ['w', 'v', 'm', 'd', 's', 'g', 'l', 'st', 'e1', 'e2', 'e3', 'e4', 'e5', 'e6'];
const INKS = ['#5b4a54', '#987D8D', '#E39BC4', '#F0B27E', '#8FC98A', '#8E98D6', '#7FC4C4', '#E5806B'];
const FADE_START = 40e3, FADE_LEN = 240e3;   // 붙이고 40초 뒤부터 4분에 걸쳐 흐려짐 (전시용으로 빠르게)

// ── 그날 밤들 ──
let nights = [];
try { nights = JSON.parse(localStorage.getItem('mp_nights') || '[]').filter(n => n && n.key).sort((a, b) => a.key - b.key); } catch(e) {}
if (!nights.length) nights = [{ key: 1, example: true, name: '', no: 0, date: '', slept: '', woke: '', weather: '', land: '',
  mems: ['clock', 'ferris', 'carousel', 'door', 'phone', 'bench'], visits: ['seollem', 'jeulgeoum', 'geurium'], mine: '', note: '' }];
let cur = nights.length - 1;
{ const want = +Q.get('night'); const i = nights.findIndex(n => n.key === want); if (i >= 0) cur = i; }

let pages = {}; try { pages = JSON.parse(localStorage.getItem('mpd_pages2') || '{}'); } catch(e) {}
const save = () => { try { localStorage.setItem('mpd_pages2', JSON.stringify(pages)); } catch(e) {} };
const P = (i = cur) => (pages[nights[i].key] ||= []);

// ── 무대 ──
const stage = $('#stage'); let K = 1;
function fit(){ K = Math.min(innerWidth/1440, innerHeight/900); stage.style.transformOrigin = '50% 50%'; stage.style.transform = `translate(-50%,-50%) scale(${K})`; }
addEventListener('resize', fit); fit();
const toStage = e => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left)/K, (e.clientY - r.top)/K]; };
const BOOK = { x: 200, y: 52, w: 1040, h: 680 };
const toBook = e => { const [x, y] = toStage(e); return [x - BOOK.x, y - BOOK.y]; };

// 그레인
{ const fr = [0, 1, 2].map(() => { const c = document.createElement('canvas'); c.width = c.height = 300; const x = c.getContext('2d'), d = x.createImageData(300, 300);
    for (let i = 0; i < d.data.length; i += 4){ const v = 128 + (Math.random() + Math.random() - 1)*60; d.data[i] = d.data[i+1] = d.data[i+2] = v; d.data[i+3] = 255; } x.putImageData(d, 0, 0); return c.toDataURL(); });
  let gi = 0; const g = $('#grain'); g.style.backgroundImage = `url(${fr[0]})`; setInterval(() => { gi = (gi + 1) % 3; g.style.backgroundImage = `url(${fr[gi]})`; }, 90);
  const st = document.createElement('style'); st.textContent = `.page::after{background-image:url(${fr[1]})}`; document.head.appendChild(st); }

// ── 소리 ──
const Snd = { on: true, ctx: null,
  ac(){ if (!this.ctx){ try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch(e) {} } if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); return this.ctx; },
  noise(dur, f0, f1, q, g){ if (!this.on) return; const c = this.ac(); if (!c) return; const n = c.sampleRate*dur, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random()*2 - 1)*Math.pow(1 - i/n, 1.6);
    const s = c.createBufferSource(), f = c.createBiquadFilter(), v = c.createGain(); s.buffer = b; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, c.currentTime); f.frequency.exponentialRampToValueAtTime(f1, c.currentTime + dur);
    v.gain.value = g; s.connect(f).connect(v).connect(c.destination); s.start(); },
  tone(fr, dur, g){ if (!this.on) return; const c = this.ac(); if (!c) return; const o = c.createOscillator(), v = c.createGain(); o.type = 'sine'; o.frequency.value = fr;
    v.gain.setValueAtTime(0, c.currentTime); v.gain.linearRampToValueAtTime(g, c.currentTime + .01); v.gain.exponentialRampToValueAtTime(.0001, c.currentTime + dur); o.connect(v).connect(c.destination); o.start(); o.stop(c.currentTime + dur); },
  page(){ this.noise(.55, 900, 2600, .7, .5); }, place(){ this.noise(.09, 600, 300, 1.2, .35); this.tone(392, .5, .025); },
  tape(){ this.noise(.32, 2400, 5200, 1.4, .3); }, pick(){ this.noise(.06, 1800, 1200, 2, .2); }, bell(){ this.tone(784, 1.4, .03); this.tone(1175, 1.8, .015); },
  scratch(){ this.noise(.05, 3200, 2600, 3, .05); }
};
$('#soundBtn').addEventListener('click', () => { Snd.on = !Snd.on; $('#soundBtn').textContent = Snd.on ? '소리 켬' : '소리 끔'; });

// ── 입장권 ──
function ticketHTML(n){
  const no = n.example ? '0000' : String(n.no || 0).padStart(4, '0');
  return `<div class="tk"><h4>夢標 입장권</h4><p class="no">입장 번호 ${no}</p><hr>
    <dl><dt>여행자 이름</dt><dd>${esc(n.name || (n.example ? '예시 여행자' : '이름 없는 여행자'))}</dd><dt>날짜</dt><dd>${esc(n.date || '')}</dd>
    <dt>잠든 시각</dt><dd>${esc(n.slept || '')}</dd><dt>깨어난 시각</dt><dd>${esc(n.woke || '')}</dd><dt>꿈의 날씨</dt><dd>${esc(n.weather || '')}</dd></dl>
    <div class="perf"></div><p class="dest">목적지<b>꿈의 세계${n.land ? `, ${esc(n.land)}` : ''}</b></p><img class="stamp" src="assets/stamp.png" alt=""></div>`;
}
function ticketEl(n, w){ const t = document.createElement('div'); t.className = 'ticket'; const k = w/300; t.style.width = w + 'px'; t.style.height = (518*k) + 'px';
  t.innerHTML = `<div class="in" style="transform:scale(${k})">${ticketHTML(n)}</div>`; return t; }

// ── 조각 ──
function pieces(i = cur){
  const n = nights[i], L = [];
  (n.mems || []).forEach(id => OBJ[id] && L.push({ pid: 'm:' + id, kind: 'img', src: `assets/obj/${id}.png`, w: 130, label: OBJ[id] }));
  if (n.mine) L.push({ pid: 'mine', kind: 'img', src: n.mine, w: 170, label: '내가 만든 간판' });
  (n.visits || []).forEach(id => EMO[id] && L.push({ pid: 'e:' + id, kind: 'img', src: `assets/emo/${id}.png`, w: 160, label: EMO[id] }));
  if (n.note) L.push({ pid: 'note', kind: 'slip', text: n.note, date: n.date, w: 210, label: '한 줄 기록' });
  if (!n.example) L.push({ pid: 'ticket', kind: 'ticket', w: 120, label: '입장권' });
  return L;
}
function pieceOf(s, i = cur){
  if (s.pid.startsWith('tape')) return { kind: 'tape', tape: s.tape || 'w' };
  if (s.pid.startsWith('draw')) return { kind: 'draw' };
  if (s.pid.startsWith('text')) return { kind: 'text' };
  return pieces(i).find(p => p.pid === s.pid);
}
function pieceNode(pc, s, ni = cur, small){
  if (pc.kind === 'img'){ const im = new Image(); im.src = pc.src; im.alt = pc.label; im.draggable = false; if (!small){ im.style.maxWidth = pc.w + 'px'; im.style.maxHeight = (pc.w*1.15) + 'px'; } return im; }
  if (pc.kind === 'slip'){ const d = document.createElement('div'); d.className = 'slip'; d.innerHTML = `${esc(pc.text)}<i>${esc(pc.date || '')}</i>`; return d; }
  if (pc.kind === 'tape'){ const d = document.createElement('div'); d.className = `tape ${pc.tape}`; return d; }
  if (pc.kind === 'ticket') return ticketEl(nights[ni], small ? 70 : pc.w);
  if (pc.kind === 'draw'){ const { pts, col, w, bw, bh } = s; const ns = 'http://www.w3.org/2000/svg', sv = document.createElementNS(ns, 'svg');
    sv.setAttribute('width', bw); sv.setAttribute('height', bh); sv.setAttribute('viewBox', `${-bw/2} ${-bh/2} ${bw} ${bh}`); sv.style.overflow = 'visible'; sv.style.display = 'block';
    pts.forEach(line => { const p = document.createElementNS(ns, 'path'); p.setAttribute('d', smoothPath(line)); p.setAttribute('fill', 'none'); p.setAttribute('stroke', col); p.setAttribute('stroke-width', w);
      p.setAttribute('stroke-linecap', 'round'); p.setAttribute('stroke-linejoin', 'round'); sv.appendChild(p); }); return sv; }
  if (pc.kind === 'text'){ const d = document.createElement('div'); d.className = 'hand'; d.textContent = s.text; d.style.fontSize = s.fs + 'px'; d.style.color = s.col; return d; }
}
function smoothPath(L){ if (L.length < 2) return `M${L[0][0]},${L[0][1]} l.1,0`; let d = `M${L[0][0]},${L[0][1]}`;
  for (let i = 1; i < L.length - 1; i++){ const mx = (L[i][0] + L[i+1][0])/2, my = (L[i][1] + L[i+1][1])/2; d += ` Q${L[i][0]},${L[i][1]} ${mx},${my}`; }
  const e = L[L.length - 1]; return d + ` L${e[0]},${e[1]}`; }

// ── 펼침면 ──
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
  const named = [...nights].reverse().find(x => x.name); $('#who').textContent = named ? `${named.name}의 꿈` : '';
  renderPocket(); renderFloat(); renderLayer(); renderGhost();
}
// 얇은 종이 너머로 지난 밤이 뒤집힌 채 비침
function renderGhost(){ const g = $('#ghostL'); g.innerHTML = ''; if (cur <= 0) return;
  P(cur - 1).forEach(s => { const pc = pieceOf(s, cur - 1); if (!pc) return; const el = document.createElement('div'); el.className = 'st'; el.style.pointerEvents = 'none';
    el.appendChild(pieceNode(pc, s, cur - 1)); el.style.transform = `translate(${BOOK.w - s.x}px,${s.y}px) translate(-50%,-50%) rotate(${-s.r}deg) scale(${-s.k},${s.k})`; g.appendChild(el); }); }

function renderPocket(){
  const box = $('#stubs'); box.innerHTML = ''; const real = nights.filter(n => !n.example), list = real.slice(-6);
  $('#pocketEmpty').textContent = real.length ? '' : '아직 받은 입장권이 없습니다';
  list.forEach((n, i) => { const s = document.createElement('div'); s.className = 'stub'; const r = (i - (list.length - 1)/2)*5;
    s.style.left = (98 + (i - (list.length - 1)/2)*34) + 'px'; s.style.setProperty('--r', r + 'deg'); s.style.transform = `rotate(${r}deg)`; s.style.zIndex = i;
    s.appendChild(ticketEl(n, 132)); s.addEventListener('click', e => { e.stopPropagation(); openTickets(real.indexOf(n), s); }); box.appendChild(s); });
}

// 책 양옆 안개 속을 떠다니는 그날의 조각
function renderFloat(){
  const box = $('#float'); box.innerHTML = ''; const used = new Set(P().map(s => s.pid)), L = pieces();
  const slots = (side, k, n) => { const top = 130, bot = 690, y = n > 1 ? top + (bot - top)*k/(n - 1) : 400; return [side ? 1262 + (k % 2)*48 : 36 + ((k + 1) % 2)*48, y]; };
  const left = L.filter((_, i) => i % 2 === 0), right = L.filter((_, i) => i % 2 === 1);
  [[left, 0], [right, 1]].forEach(([arr, side]) => arr.forEach((pc, k) => {
    const el = document.createElement('div'); el.className = 'fp' + (used.has(pc.pid) ? ' used' : ''); el.title = pc.label;
    const [x, y] = slots(side, k, arr.length), sz = pc.kind === 'img' ? (pc.pid.startsWith('m:') ? 84 : 92) : 0;
    el.style.left = x + 'px'; el.style.top = (y - 40) + 'px'; el.style.setProperty('--w', sz + 'px');
    el.style.setProperty('--d', (5 + Math.random()*4).toFixed(1) + 's'); el.style.setProperty('--dl', (-Math.random()*6).toFixed(1) + 's');
    el.style.setProperty('--dx', ((Math.random() - .5)*16).toFixed(1) + 'px'); el.style.setProperty('--dy', (-8 - Math.random()*12).toFixed(1) + 'px');
    el.style.setProperty('--r0', ((Math.random() - .5)*10).toFixed(1) + 'deg'); el.style.setProperty('--r1', ((Math.random() - .5)*10).toFixed(1) + 'deg');
    el.appendChild(pieceNode(pc, null, cur, true)); el.addEventListener('pointerdown', e => startNew(e, { pid: pc.pid }, pieceNode(pc, null), pc.kind)); box.appendChild(el); }));
}

// ── 아래 도구 ──
let mode = 'piece', inkCol = INKS[0], drawW = 3.5, writeFs = 34;
function renderOpts(){
  const o = $('#opts'); o.innerHTML = '';
  document.body.classList.toggle('pen', mode === 'draw' || mode === 'write');
  if (mode === 'piece'){ o.innerHTML = '<p class="note">양옆에 떠다니는 조각을 끌어 페이지에 붙입니다</p>'; }
  if (mode === 'tape'){ TAPES.forEach(t => { const b = document.createElement('div'); b.className = 'tp'; b.innerHTML = `<div class="tape ${t}"></div>`;
      b.addEventListener('pointerdown', e => { const n = document.createElement('div'); n.className = `tape ${t}`; startNew(e, { pid: 'tape:' + uid(), tape: t }, n, 'tape'); }); o.appendChild(b); }); }
  if (mode === 'draw' || mode === 'write'){
    INKS.forEach(c => { const b = document.createElement('button'); b.type = 'button'; b.className = 'sw' + (c === inkCol ? ' on' : ''); b.setAttribute('aria-label', '펜 색');
      b.innerHTML = `<svg width="34" height="20" viewBox="0 0 34 20"><path d="M3,13 C9,4 14,17 20,9 S29,6 31,10" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/></svg>`;
      b.addEventListener('click', () => { inkCol = c; renderOpts(); }); o.appendChild(b); });
    const sep = document.createElement('span'); sep.className = 'sep'; o.appendChild(sep);
    const sizes = mode === 'draw' ? [['가늘게', 2], ['보통', 3.5], ['굵게', 6]] : [['작게', 26], ['보통', 34], ['크게', 46]];
    sizes.forEach(([l, v]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'sz' + ((mode === 'draw' ? drawW : writeFs) === v ? ' on' : ''); b.textContent = l;
      b.addEventListener('click', () => { if (mode === 'draw') drawW = v; else writeFs = v; renderOpts(); }); o.appendChild(b); });
    const tip = document.createElement('p'); tip.className = 'note'; tip.style.marginLeft = '10px'; tip.textContent = mode === 'draw' ? '페이지 위에 그립니다' : '페이지를 누른 곳에 손글씨로 적습니다'; o.appendChild(tip);
  }
}
$('#modes').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; commitInk(); commitWrite(); mode = b.dataset.m;
  document.querySelectorAll('#modes button').forEach(x => x.classList.toggle('on', x === b)); deselect(); renderOpts(); });

// ── 붙인 것들 ──
const layer = $('#layer'); let sel = null, zTop = 10;
function renderLayer(){
  layer.innerHTML = ''; sel = null; hideTools();
  P().forEach(s => { const pc = pieceOf(s); if (pc){ layer.appendChild(makeSt(s, pc)); zTop = Math.max(zTop, s.z || 0); } });
  pins(true);
  $('#hintTray').innerHTML = '<b>붙이는 법</b>양옆에 떠다니는 조각을 끌어 붙입니다<br>테이프로 붙잡지 않은 것은 조금씩 흐려집니다';
  $('#hintTray').classList.toggle('off', !document.body.classList.contains('open') || P().length > 0);
}
function makeSt(s, pc){
  const el = document.createElement('div'); el.className = 'st' + (pc.kind === 'tape' ? ' tp' : ''); el.appendChild(pieceNode(pc, s));
  const hd = document.createElement('div'); hd.className = 'hd'; el.appendChild(hd); el._s = s; place(el);
  el.addEventListener('pointerdown', e => { if (mode === 'draw' || mode === 'write') return; if (e.target === hd) startTurn(e, el); else startMove(e, el); });
  return el;
}
function place(el){ const s = el._s; el.style.transform = `translate(${s.x}px,${s.y}px) translate(-50%,-50%) rotate(${s.r}deg) scale(${s.k})`; el.style.zIndex = el.classList.contains('tp') ? 900 + (s.z || 0) : (s.z || 0); }
function addSt(s, kind){ P().push(s); save(); const el = makeSt(s, pieceOf(s)); layer.appendChild(el); kind === 'tape' ? Snd.tape() : Snd.place(); pins(); $('#hintTray').classList.add('off'); return el; }

function startNew(e, base, node, kind){
  e.preventDefault(); Snd.ac(); Snd.pick(); const g = $('#ghost'); g.innerHTML = ''; g.appendChild(node);
  const r0 = (Math.random() - .5)*14; g.style.transform = `rotate(${r0}deg)`; g.style.opacity = '.92';
  const mv = ev => { const [x, y] = toStage(ev); g.style.left = (x - g.offsetWidth/2) + 'px'; g.style.top = (y - g.offsetHeight/2) + 'px'; };
  mv(e);
  const up = ev => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); g.innerHTML = '';
    const [bx, by] = toBook(ev); if (bx < 10 || by < 10 || bx > BOOK.w - 10 || by > BOOK.h - 10) return;
    const el = addSt({ ...base, x: bx, y: by, r: r0, k: 1, z: ++zTop, at: Date.now() }, kind); select(el); renderFloat(); };
  addEventListener('pointermove', mv); addEventListener('pointerup', up);
}
function startMove(e, el){
  e.preventDefault(); e.stopPropagation(); select(el); const s = el._s, [x0, y0] = toStage(e), sx = s.x, sy = s.y; el.classList.add('drag'); let moved = false;
  const mv = ev => { const [x, y] = toStage(ev); if (Math.hypot(x - x0, y - y0) > 3) moved = true; s.x = Math.max(0, Math.min(BOOK.w, sx + x - x0)); s.y = Math.max(0, Math.min(BOOK.h, sy + y - y0)); place(el); showTools(el); };
  const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); el.classList.remove('drag'); if (moved){ save(); pins(); if (el.classList.contains('tp')) Snd.tape(); } };
  addEventListener('pointermove', mv); addEventListener('pointerup', up);
}
function startTurn(e, el){
  e.preventDefault(); e.stopPropagation(); const s = el._s, cx = BOOK.x + s.x, cy = BOOK.y + s.y, [x0, y0] = toStage(e), a0 = Math.atan2(y0 - cy, x0 - cx), d0 = Math.hypot(x0 - cx, y0 - cy), r0 = s.r, k0 = s.k;
  el.classList.add('drag');
  const mv = ev => { const [x, y] = toStage(ev); s.r = r0 + (Math.atan2(y - cy, x - cx) - a0)*180/Math.PI; s.k = Math.max(.3, Math.min(3, k0*Math.hypot(x - cx, y - cy)/d0)); place(el); showTools(el); };
  const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); el.classList.remove('drag'); save(); pins(); };
  addEventListener('pointermove', mv); addEventListener('pointerup', up);
}
layer.addEventListener('wheel', e => { const el = e.target.closest('.st'); if (!el || mode === 'draw' || mode === 'write') return; e.preventDefault(); select(el); const s = el._s;
  if (e.shiftKey) s.r += e.deltaY > 0 ? 4 : -4; else s.k = Math.max(.3, Math.min(3, s.k*(e.deltaY > 0 ? .95 : 1.05))); place(el); showTools(el); clearTimeout(el._w); el._w = setTimeout(() => { save(); pins(); }, 300); }, { passive: false });

function select(el){ if (sel && sel !== el) sel.classList.remove('sel'); sel = el; el.classList.add('sel'); showTools(el); }
function deselect(){ if (sel){ sel.classList.remove('sel'); sel = null; } hideTools(); }
function showTools(el){ const t = $('#tools'), r = el.getBoundingClientRect(), br = $('#book').getBoundingClientRect(); t.style.display = 'flex';
  t.style.left = ((r.left - br.left)/K + r.width/K/2) + 'px'; t.style.top = Math.max(-26, (r.top - br.top)/K - 30) + 'px'; t.style.transform = 'translateX(-50%)'; }
function hideTools(){ $('#tools').style.display = 'none'; }
document.addEventListener('pointerdown', e => { if (!e.target.closest('.st, #tools')) deselect(); });
$('#tools').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !sel) return; const s = sel._s, L = P();
  if (b.dataset.a === 'up'){ s.z = ++zTop; place(sel); }
  if (b.dataset.a === 'down'){ s.z = Math.min(...L.map(o => o.z || 0)) - 1; place(sel); }
  if (b.dataset.a === 'del'){ L.splice(L.indexOf(s), 1); sel.remove(); sel = null; hideTools(); Snd.pick(); renderFloat(); }
  save(); pins(); });
addEventListener('keydown', e => { if (document.activeElement && document.activeElement.id === 'writeBox') return; if ((e.key === 'Delete' || e.key === 'Backspace') && sel){ e.preventDefault(); $('#tools [data-a=del]').click(); } });

// ── 그리기 펜: 잠깐 멈출 때까지 그은 선들이 한 조각이 됨 ──
const ink = $('#ink'), icv = $('#inkCv'), ix = icv.getContext('2d'); ix.setTransform(2, 0, 0, 2, 0, 0);
let lines = [], curLine = null, inkTimer = 0;
function drawLive(){ ix.clearRect(0, 0, BOOK.w, BOOK.h); ix.strokeStyle = inkCol; ix.lineWidth = drawW; ix.lineCap = ix.lineJoin = 'round';
  [...lines, curLine].filter(Boolean).forEach(L => { ix.beginPath(); ix.moveTo(L[0][0], L[0][1]); for (let i = 1; i < L.length - 1; i++){ ix.quadraticCurveTo(L[i][0], L[i][1], (L[i][0] + L[i+1][0])/2, (L[i][1] + L[i+1][1])/2); } const e = L[L.length - 1]; ix.lineTo(e[0], e[1] + .01); ix.stroke(); }); }
function commitInk(){ clearTimeout(inkTimer); if (!lines.length) return; const all = lines.flat(); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  all.forEach(([x, y]) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); });
  const cx = (x0 + x1)/2, cy = (y0 + y1)/2, pad = drawW + 2;
  const s = { pid: 'draw:' + uid(), x: cx, y: cy, r: 0, k: 1, z: ++zTop, at: Date.now(), col: inkCol, w: drawW, bw: Math.max(4, x1 - x0 + pad*2), bh: Math.max(4, y1 - y0 + pad*2),
    pts: lines.map(L => L.map(([x, y]) => [Math.round((x - cx)*10)/10, Math.round((y - cy)*10)/10])) };
  lines = []; ix.clearRect(0, 0, BOOK.w, BOOK.h); addSt(s, 'draw'); }
ink.addEventListener('pointerdown', e => {
  if (mode === 'write'){ e.preventDefault(); const [x, y] = toBook(e); openWrite(x, y); return; }
  if (mode !== 'draw') return; e.preventDefault(); clearTimeout(inkTimer); Snd.ac(); ink.setPointerCapture(e.pointerId); curLine = [toBook(e)]; drawLive();
});
ink.addEventListener('pointermove', e => { if (!curLine) return; const p = toBook(e), l = curLine[curLine.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) < 1.5) return; curLine.push(p); if (Math.random() < .25) Snd.scratch(); drawLive(); });
ink.addEventListener('pointerup', () => { if (!curLine) return; lines.push(curLine); curLine = null; drawLive(); inkTimer = setTimeout(commitInk, 1300); });

// ── 글씨 펜: 누른 곳에 손글씨로 ──
let wbox = null;
function openWrite(x, y){
  commitWrite(); const t = document.createElement('textarea'); t.id = 'writeBox'; t.rows = 1; t.spellcheck = false; t.maxLength = 80;
  Object.assign(t.style, { left: (BOOK.x + x) + 'px', top: (BOOK.y + y - writeFs*.6) + 'px', fontSize: writeFs + 'px', color: inkCol, width: '80px', height: (writeFs*1.2) + 'px' });
  t._at = [x, y]; stage.appendChild(t); wbox = t; setTimeout(() => t.focus(), 0);
  const grow = () => { const m = document.createElement('span'); m.className = 'hand'; m.style.cssText = `position:absolute;visibility:hidden;font-size:${writeFs}px`; m.textContent = t.value + ' '; stage.appendChild(m);
    t.style.width = Math.max(80, m.offsetWidth + 20) + 'px'; t.style.height = Math.max(writeFs*1.2, m.offsetHeight + 4) + 'px'; m.remove(); };
  t.addEventListener('input', grow);
  t.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing){ e.preventDefault(); commitWrite(); } if (e.key === 'Escape'){ t.value = ''; commitWrite(); } });
  t.addEventListener('blur', () => setTimeout(commitWrite, 0));
}
function commitWrite(){ const t = wbox; if (!t) return; wbox = null; const v = t.value.replace(/\s+$/, ''), [x, y] = t._at, w = t.offsetWidth, h = t.offsetHeight; t.remove();
  if (!v.trim()) return; addSt({ pid: 'text:' + uid(), x: x + w/2 - 10, y: y - writeFs*.6 + h/2, r: (Math.random() - .5)*4, k: 1, z: ++zTop, at: Date.now(), text: v, col: inkCol, fs: writeFs }, 'text'); }

// ── 테이프로 붙잡은 것은 흐려지지 않음 ──
function pins(instant){
  const els = [...layer.children], tapes = els.filter(e => e.classList.contains('tp'));
  els.forEach(el => { if (el.classList.contains('tp')) return; const r = el.getBoundingClientRect(), was = el._s.pin;
    el._s.pin = tapes.some(t => { const q = t.getBoundingClientRect(), ixx = Math.min(r.right, q.right) - Math.max(r.left, q.left), iy = Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top); return ixx > 10*K && iy > 6*K; });
    if (!instant && el._s.pin && !was) Snd.bell();
    if (!el._s.pin && was) el._s.at = Date.now() - FADE_START; });
  save(); fadeTick(instant);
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

// ── 입장권: 주머니에서 꺼내면 지난 밤들이 안개 속 뒤쪽으로 겹겹이 ──
const tview = $('#tview'); let tIdx = 0, tReal = [];
function openTickets(i, stub){
  tReal = nights.filter(n => !n.example); tIdx = i; const wrap = $('#tWrap'); wrap.innerHTML = '';
  tReal.forEach((n, j) => { const t = ticketEl(n, 300); t.style.left = '570px'; t.style.top = '230px'; t.dataset.j = j;
    t.addEventListener('click', e => { e.stopPropagation(); +t.dataset.j === tIdx ? closeTickets() : (tIdx = +t.dataset.j, layoutTickets(), Snd.pick()); }); wrap.appendChild(t); });
  const sr = stub.getBoundingClientRect(), str = stage.getBoundingClientRect(), sx = (sr.left - str.left)/K, sy = (sr.top - str.top)/K;
  [...wrap.children].forEach(t => { t.style.transition = 'none'; t.style.transform = `translate(${sx - 570}px,${sy - 230}px) scale(.44)`; t.style.opacity = +t.dataset.j === tIdx ? 1 : 0; });
  stub.style.visibility = 'hidden'; tview.classList.add('on'); Snd.page();
  requestAnimationFrame(() => requestAnimationFrame(() => { [...wrap.children].forEach(t => t.style.transition = ''); layoutTickets(); }));
}
function layoutTickets(){
  [...$('#tWrap').children].forEach(t => { const d = tIdx - +t.dataset.j;   // 지난 밤일수록 뒤로, 위로 멀어짐
    if (d < 0){ t.style.transform = `translate(0,${220 + (-d)*40}px) scale(${1 + (-d)*.06})`; t.style.opacity = 0; t.style.filter = 'blur(6px)'; t.style.zIndex = 20; return; }
    t.style.transform = d ? `translate(${(d % 2 ? 1 : -1)*d*30}px,${-d*72}px) scale(${Math.max(.5, 1 - d*.1)}) rotate(${(d % 2 ? 1 : -1)*d*2.5}deg)` : 'translate(0,0) scale(1)';
    t.style.opacity = d > 4 ? 0 : d ? Math.max(.15, .62 - d*.12) : 1; t.style.filter = d ? `blur(${1 + d*1.2}px)` : 'drop-shadow(0 10px 22px rgba(120,90,110,.22))'; t.style.zIndex = 10 - d; });
  $('#tPrev').disabled = tIdx <= 0; $('#tNext').disabled = tIdx >= tReal.length - 1;
}
function closeTickets(){
  const wrap = $('#tWrap'), t = wrap.children[tIdx], stubs = [...$('#stubs').children], list = tReal.slice(-6), back = stubs[list.indexOf(tReal[tIdx])] || stubs[stubs.length - 1];
  if (t && back){ const sr = back.getBoundingClientRect(), str = stage.getBoundingClientRect(); back.style.visibility = 'hidden'; t.style.transform = `translate(${(sr.left - str.left)/K - 570}px,${(sr.top - str.top)/K - 230}px) scale(.44)`; t.style.filter = ''; }
  [...wrap.children].forEach(o => { if (o !== t) o.style.opacity = 0; });
  tview.classList.remove('on'); Snd.pick();
  setTimeout(() => { stubs.forEach(s => s.style.visibility = ''); wrap.innerHTML = ''; }, 900);
}
$('#tview .veil').addEventListener('click', closeTickets);
$('#tPrev').addEventListener('click', () => { if (tIdx > 0){ tIdx--; layoutTickets(); Snd.pick(); } });
$('#tNext').addEventListener('click', () => { if (tIdx < tReal.length - 1){ tIdx++; layoutTickets(); Snd.pick(); } });
tview.addEventListener('wheel', e => { e.preventDefault(); if (tview._w) return; tview._w = setTimeout(() => tview._w = 0, 350); (e.deltaY > 0 ? $('#tPrev') : $('#tNext')).click(); }, { passive: false });
addEventListener('keydown', e => { if (!tview.classList.contains('on')) return; if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') $('#tPrev').click(); if (e.key === 'ArrowRight' || e.key === 'ArrowUp') $('#tNext').click(); if (e.key === 'Escape') closeTickets(); });

// ── 표지, 덮기, 넘기기 ──
const leaf = $('#leaf'), ease = 'cubic-bezier(.6,.02,.2,1)'; let busy = false;
async function turn(from, to, dur){ leaf.style.transition = 'none'; leaf.style.transform = `rotateY(${from}deg)`; leaf.getBoundingClientRect();
  leaf.style.transition = `transform ${dur}ms ${ease}`; leaf.style.transform = `rotateY(${to}deg)`;
  const sh = leaf.querySelector('.shade'); sh.style.transition = `opacity ${dur/2}ms`; sh.style.opacity = .9; setTimeout(() => sh.style.opacity = 0, dur/2); await wait(dur); }
leaf.addEventListener('click', openBook);
async function openBook(){
  if (busy || document.body.classList.contains('open')) return; busy = true; Snd.ac(); Snd.page();
  $('#hintCover').classList.add('off'); document.body.classList.add('open'); renderOpts();
  await turn(0, -180, 1500); leaf.classList.remove('cover'); leaf.style.visibility = 'hidden'; $('#cover').style.display = 'none';
  $('#hintTray').classList.toggle('off', P().length > 0); busy = false;
}
async function closeBook(){
  if (busy || !document.body.classList.contains('open')) return; busy = true; commitInk(); commitWrite(); deselect();
  mode = 'piece'; document.querySelectorAll('#modes button').forEach(x => x.classList.toggle('on', x.dataset.m === 'piece')); document.body.classList.remove('pen');
  $('#hintTray').classList.add('off'); $('#cover').style.display = ''; leaf.style.visibility = ''; Snd.page();
  layer.style.opacity = 0; $('#ghostL').style.opacity = 0;   // 붙인 것들은 표지가 덮이기 전에 먼저 사라짐
  document.body.classList.add('closing'); await turn(-180, 0, 1400); document.body.classList.remove('open', 'closing'); layer.style.opacity = ''; $('#ghostL').style.opacity = '';
  leaf.classList.add('cover'); $('#hintCover').classList.remove('off'); busy = false; }
$('#closeBtn').addEventListener('click', closeBook);
async function flip(dir){
  const ni = cur + dir; if (busy || ni < 0 || ni >= nights.length) return; busy = true; commitInk(); commitWrite(); deselect(); Snd.page();
  $('#cover').style.display = 'none'; leaf.style.visibility = ''; layer.style.opacity = 0; $('#ghostL').style.opacity = 0; $('#night').style.opacity = 0;
  const p = turn(dir > 0 ? 0 : -180, dir > 0 ? -180 : 0, 1300);
  await wait(650); cur = ni; renderNight(); layer.style.opacity = ''; $('#ghostL').style.opacity = ''; $('#night').style.opacity = 1;
  await p; leaf.style.visibility = 'hidden'; busy = false; }
$('#navPrev').addEventListener('click', () => flip(-1));
$('#navNext').addEventListener('click', () => flip(1));

// 몽표 안(나의 가게)에서 열렸을 때
if (EMBED){ $('#toDream').style.display = 'none'; $('#toAlley').style.display = ''; $('#toAlley').addEventListener('click', async () => { await closeBook(); parent.postMessage('diary:close', '*'); }); }

renderNight(); renderOpts();
