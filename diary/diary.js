// 몽표 夢標 꿈 일기장
// 책상 위에 일기장이 놓여 있고, 그 둘레에 그날 꿈에서 가져온 조각, 다녀온 간판의 그래픽 조각, 테이프, 펜이 흩어져 있습니다.
// 붙이고, 테이프로 붙잡고, 그리고, 씁니다. 테이프로 붙잡지 않은 것은 조금씩 흐려집니다.
// 종이가 얇아서 지난 밤에 붙인 것이 뒤집힌 채 희미하게 비쳐 보입니다.
'use strict';
const $ = s => document.querySelector(s);
const wait = ms => new Promise(r => setTimeout(r, ms));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 9);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const Q = new URLSearchParams(location.search), EMBED = Q.has('embed');
function rnd(seed){ let h = 2166136261; for (const ch of String(seed)){ h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 1e6)/1e6; }; }

const OBJ = { clock:'자명종', bear:'곰인형', ferris:'관람차', horse:'회전목마 말', carousel:'회전목마', keys:'열쇠 꾸러미', door:'나무 문', postbox:'우체통', phone:'다이얼 전화', frame:'액자', bench:'벤치', train:'지하철', map:'지도', traffic:'신호등', lock:'자물쇠', sneakers:'새 운동화', bouquet:'꽃다발', balloons:'풍선', icecream:'아이스크림', plane:'종이비행기', sprout:'새싹 화분', mug:'따뜻한 머그잔', umbrella:'접힌 우산', matches:'성냥갑', camera:'필름 카메라', cassette:'카세트테이프', hourglass:'모래시계',
  blossom:'벚꽃 가지', gift:'리본 선물 상자', balloonhouse:'하늘로 떠오르는 집', starjar:'별을 담은 병', lantern:'등불', moonladder:'달에 걸친 사다리', dandelion:'민들레 홀씨', cotton:'솜사탕', pillow:'폭신한 베개', cloudchair:'구름 안락의자', teapot:'찻주전자', mooncup:'달이 뜬 찻잔', letter:'봉인된 편지', musicbox:'오르골', shell:'소라 껍데기', chair:'빈 의자', streetlamp:'가로등', skywhale:'하늘을 헤엄치는 고래', mirror:'금 간 거울', meltwatch:'녹아내리는 시계', stairs:'끝없는 계단', yarn:'엉킨 실타래', kettle:'끓어오르는 주전자', volcano:'병 속의 화산' };
const EMO = { seollem:'설렘', jeulgeoum:'즐거움', huimang:'희망', pyeonan:'편안함', oeroum:'외로움', bunno:'분노', geurium:'그리움', buran:'불안' };
const ELS = { seollem:[1,2,3,4,5,6,7], jeulgeoum:[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16], huimang:[1,2,3], pyeonan:[1,2,3,4,5,6,7,8], oeroum:[1], bunno:[1,2,3,4,5,6], geurium:[1,2,3,4,6], buran:[1,2,3,4,5,6,7,8,9] };
const DESK_TAPES = ['w', 'd', 's', 'g', 'e1', 'e2', 'e4', 'e6', 'st', 'l'], ROLLS = [['m', 'rgba(201,174,189,.75)'], ['e3', 'rgba(195,232,190,.85)'], ['v', 'rgba(226,218,228,.9)']];
const INKS = ['#5b4a54', '#987D8D', '#E39BC4', '#F0B27E', '#8FC98A', '#8E98D6', '#7FC4C4', '#E5806B'];
const FADE_START = 40e3, FADE_LEN = 240e3;   // 붙이고 40초 뒤부터 4분에 걸쳐 흐려짐 (전시용으로 빠르게)
const DAYS = ['일', '월', '화', '수', '목', '금', '토'];

// ── 그날 밤들 ──
let nights = [];
try { nights = JSON.parse(localStorage.getItem('mp_nights') || '[]').filter(n => n && n.key).sort((a, b) => a.key - b.key); } catch(e) {}
if (!nights.length) nights = [{ key: 1, example: true, name: '', no: 0, date: '', slept: '', woke: '', weather: '', land: '',
  mems: ['clock', 'ferris', 'carousel', 'door', 'phone', 'bench'], visits: ['seollem', 'jeulgeoum', 'geurium'], mine: '', note: '' }];
let cur = nights.length - 1;
{ const want = +Q.get('night'); const i = nights.findIndex(n => n.key === want); if (i >= 0) cur = i; }
let pages = {}; try { pages = JSON.parse(localStorage.getItem('mpd_pages3') || '{}'); } catch(e) {}
const save = () => { try { localStorage.setItem('mpd_pages3', JSON.stringify(pages)); } catch(e) {} };
const P = (i = cur) => (pages[nights[i].key] ||= []);

// ── 무대 ──
const stage = $('#stage'); let K = 1;
function fit(){ K = Math.min(innerWidth/1440, innerHeight/900); stage.style.transformOrigin = '50% 50%'; stage.style.transform = `translate(-50%,-50%) scale(${K})`; }
addEventListener('resize', fit); fit();
const toStage = e => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left)/K, (e.clientY - r.top)/K]; };
const BOOK = { x: 200, y: 64, w: 1040, h: 680 };
const toBook = e => { const [x, y] = toStage(e); return [x - BOOK.x, y - BOOK.y]; };
const isOpen = () => document.body.classList.contains('open');

// 그레인
{ const fr = [0, 1, 2].map(() => { const c = document.createElement('canvas'); c.width = c.height = 300; const x = c.getContext('2d'), d = x.createImageData(300, 300);
    for (let i = 0; i < d.data.length; i += 4){ const v = 128 + (Math.random() + Math.random() - 1)*60; d.data[i] = d.data[i+1] = d.data[i+2] = v; d.data[i+3] = 255; } x.putImageData(d, 0, 0); return c.toDataURL(); });
  let gi = 0; const g = $('#grain'); g.style.backgroundImage = `url(${fr[0]})`; setInterval(() => { gi = (gi + 1) % 3; g.style.backgroundImage = `url(${fr[gi]})`; }, 90);
  document.querySelectorAll('.page .tex').forEach(t => t.style.backgroundImage = `url(${fr[1]})`); }

// ── 소리 ──
const Snd = { on: true, ctx: null,
  ac(){ if (!this.ctx){ try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch(e) {} } if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); return this.ctx; },
  noise(dur, f0, f1, q, g){ if (!this.on) return; const c = this.ac(); if (!c) return; const n = c.sampleRate*dur, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random()*2 - 1)*Math.pow(1 - i/n, 1.6);
    const s = c.createBufferSource(), f = c.createBiquadFilter(), v = c.createGain(); s.buffer = b; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, c.currentTime); f.frequency.exponentialRampToValueAtTime(f1, c.currentTime + dur);
    v.gain.value = g; s.connect(f).connect(v).connect(c.destination); s.start(); },
  tone(fr, dur, g){ if (!this.on) return; const c = this.ac(); if (!c) return; const o = c.createOscillator(), v = c.createGain(); o.type = 'sine'; o.frequency.value = fr;
    v.gain.setValueAtTime(0, c.currentTime); v.gain.linearRampToValueAtTime(g, c.currentTime + .01); v.gain.exponentialRampToValueAtTime(.0001, c.currentTime + dur); o.connect(v).connect(c.destination); o.start(); o.stop(c.currentTime + dur); },
  page(){ this.noise(.7, 700, 2400, .6, .45); }, board(){ this.noise(.25, 300, 160, .8, .5); this.noise(.5, 1200, 2600, .6, .2); },
  place(){ this.noise(.09, 600, 300, 1.2, .35); this.tone(392, .5, .025); },
  tape(){ this.noise(.32, 2400, 5200, 1.4, .3); }, pick(){ this.noise(.06, 1800, 1200, 2, .2); }, bell(){ this.tone(784, 1.4, .03); this.tone(1175, 1.8, .015); },
  scratch(){ this.noise(.05, 3200, 2600, 3, .05); }
};
$('#soundBtn').addEventListener('click', () => { Snd.on = !Snd.on; $('#soundBtn').textContent = Snd.on ? '소리 켬' : '소리 끔'; });

// ── 입장권 ──
function ticketEl(n, w){ const t = document.createElement('div'); t.className = 'ticket'; const k = w/300; t.style.width = w + 'px'; t.style.height = (518*k) + 'px';
  const no = n.example ? '0000' : String(n.no || 0).padStart(4, '0');
  t.innerHTML = `<div class="in" style="transform:scale(${k})"><div class="tk"><h4>夢標 입장권</h4><p class="no">입장 번호 ${no}</p><hr>
    <dl><dt>여행자 이름</dt><dd>${esc(n.name || (n.example ? '예시 여행자' : '이름 없는 여행자'))}</dd><dt>날짜</dt><dd>${esc(n.date || '')}</dd>
    <dt>잠든 시각</dt><dd>${esc(n.slept || '')}</dd><dt>깨어난 시각</dt><dd>${esc(n.woke || '')}</dd><dt>꿈의 날씨</dt><dd>${esc(n.weather || '')}</dd></dl>
    <div class="perf"></div><p class="dest">목적지<b>꿈의 세계${n.land ? `, ${esc(n.land)}` : ''}</b></p><img class="stamp" src="assets/stamp.png" alt=""></div></div>`;
  return t; }

// ── 조각 ──
// once: 한 번만 붙일 수 있는 그날의 조각 / 나머지(간판 그래픽 조각, 테이프)는 여러 번
function pieces(i = cur){
  const n = nights[i], L = [];
  (n.mems || []).forEach(id => OBJ[id] && L.push({ pid: 'm:' + id, kind: 'img', src: `assets/obj/${id}.png`, w: 130, dw: 76, label: OBJ[id], once: true }));
  if (n.mine) L.push({ pid: 'mine', kind: 'img', src: n.mine, w: 170, dw: 84, label: '내가 만든 간판', once: true });
  (n.visits || []).forEach(id => EMO[id] && L.push({ pid: 'e:' + id, kind: 'img', src: `assets/emo/${id}.png`, w: 160, dw: 80, label: EMO[id], once: true }));
  if (!n.example) L.push({ pid: 'ticket', kind: 'ticket', w: 120, dw: 66, label: '입장권', once: true });
  if (n.note) L.push({ pid: 'note', kind: 'slip', text: n.note, date: n.date, w: 210, label: '한 줄 기록', once: true });
  // 다녀온 간판에 있던 그래픽 조각들
  const r = rnd(n.key + 'el'), ems = (n.visits || []).filter(id => ELS[id]);
  ems.forEach(id => { const pool = ELS[id].slice(); for (let k = 0; k < Math.min(3, pool.length); k++){ const j = Math.floor(r()*pool.length), num = pool.splice(j, 1)[0], nn = String(num).padStart(2, '0');
    L.push({ pid: `g:${id}_${nn}`, kind: 'img', src: `assets/el/${id}_${nn}.png`, w: 90, dw: 54, label: `${EMO[id]}의 조각` }); } });
  return L;
}
function pieceOf(s, i = cur){
  if (s.pid.startsWith('tape')) return { kind: 'tape', tape: s.tape || 'w' };
  if (s.pid.startsWith('draw')) return { kind: 'draw' };
  if (s.pid.startsWith('text')) return { kind: 'text' };
  if (s.pid.startsWith('g:')){ const nm = s.pid.slice(2); return { kind: 'img', src: `assets/el/${nm}.png`, w: 90, label: '' }; }
  return pieces(i).find(p => p.pid === s.pid);
}
function pieceNode(pc, s, ni = cur, deskW){
  if (pc.kind === 'img'){ const im = new Image(); im.src = pc.src; im.alt = pc.label || ''; im.draggable = false; const w = deskW || pc.w; im.style.maxWidth = w + 'px'; im.style.maxHeight = (w*1.15) + 'px'; return im; }
  if (pc.kind === 'slip'){ const d = document.createElement('div'); d.className = 'slip'; d.innerHTML = `${esc(pc.text)}<i>${esc(pc.date || '')}</i>`; return d; }
  if (pc.kind === 'tape'){ const d = document.createElement('div'); d.className = `tape ${pc.tape}`; return d; }
  if (pc.kind === 'ticket') return ticketEl(nights[ni], deskW || pc.w);
  if (pc.kind === 'draw'){ const { pts, col, w, bw, bh } = s; const ns = 'http://www.w3.org/2000/svg', sv = document.createElementNS(ns, 'svg');
    sv.setAttribute('width', bw); sv.setAttribute('height', bh); sv.setAttribute('viewBox', `${-bw/2} ${-bh/2} ${bw} ${bh}`); sv.style.overflow = 'visible'; sv.style.display = 'block';
    pts.forEach(line => { const p = document.createElementNS(ns, 'path'); p.setAttribute('d', smoothPath(line)); p.setAttribute('fill', 'none'); p.setAttribute('stroke', col); p.setAttribute('stroke-width', w);
      p.setAttribute('stroke-linecap', 'round'); p.setAttribute('stroke-linejoin', 'round'); sv.appendChild(p); }); return sv; }
  if (pc.kind === 'text'){ const d = document.createElement('div'); d.className = 'hand'; d.textContent = s.text; d.style.fontSize = s.fs + 'px'; d.style.color = s.col; return d; }
}
function smoothPath(L){ if (L.length < 2) return `M${L[0][0]},${L[0][1]} l.1,0`; let d = `M${L[0][0]},${L[0][1]}`;
  for (let i = 1; i < L.length - 1; i++){ const mx = (L[i][0] + L[i+1][0])/2, my = (L[i][1] + L[i+1][1])/2; d += ` Q${L[i][0]},${L[i][1]} ${mx},${my}`; }
  const e = L[L.length - 1]; return d + ` L${e[0]},${e[1]}`; }

// ── 펼침면: 그날의 기록은 손글씨로 ──
function renderNight(){
  const n = nights[cur];
  if (n.example){ $('#nDate').innerHTML = '어느 밤'; $('#nTitle').textContent = '예시로 펼쳐 둔 페이지'; }
  else { const [y, m, d] = (n.date || '').split('.').map(Number), wd = y ? DAYS[new Date(y, m - 1, d).getDay()] : '';
    $('#nDate').innerHTML = `${y || ''}. ${m || ''}. ${d || ''}<small>${wd ? wd + '요일' : ''}</small>`; $('#nTitle').textContent = `${n.name || '이름 없는 여행자'}의 꿈`; }
  const meta = [['잠든 시각', n.slept], ['깨어난 시각', n.woke], ['꿈의 날씨', n.weather], ['다녀간 곳', n.land], ['들어간 간판', (n.visits || []).map(v => EMO[v]).filter(Boolean).join(', ')]].filter(r => r[1]);
  $('#nMeta').innerHTML = meta.map(([a, b]) => `<p><span>${a}</span>${esc(String(b).replace(/ : /g, ':'))}</p>`).join('');
  $('#nNote').innerHTML = n.example ? '몽표에서 꿈을 꾸고 오면<br>그날 밤의 조각이 책상 위에 놓입니다' : (n.note ? `“${esc(n.note)}”` : '');
  $('#nEx').textContent = n.example ? '예시' : '';
  $('#pageNo').textContent = n.example ? '' : `No.${String(n.no || 0).padStart(4, '0')}`;
  $('#navPrev').disabled = cur <= 0; $('#navNext').disabled = cur >= nights.length - 1;
  const named = [...nights].reverse().find(x => x.name); $('#who').textContent = named ? `${named.name}의 꿈` : '';
  renderDesk(); renderLayer(); renderGhost();
}
function renderGhost(){ const g = $('#ghostL'); g.innerHTML = ''; if (cur <= 0) return;
  P(cur - 1).forEach(s => { const pc = pieceOf(s, cur - 1); if (!pc) return; const el = document.createElement('div'); el.className = 'st'; el.style.pointerEvents = 'none';
    el.appendChild(pieceNode(pc, s, cur - 1)); el.style.transform = `translate(${BOOK.w - s.x}px,${s.y}px) translate(-50%,-50%) rotate(${-s.r}deg) scale(${-s.k},${s.k})`; g.appendChild(el); }); }

// ── 책상 위 ──
function renderDesk(){
  const box = $('#desk'); box.innerHTML = ''; const used = new Set(P().map(s => s.pid)), L = pieces(), r = rnd(nights[cur].key + 'desk');
  // 양옆에 그날의 조각과 간판 그래픽 조각
  const slots = []; for (let row = 0; row < 7; row++) for (const side of [0, 1]) for (const col of [0, 1]) slots.push([side ? 1266 + col*84 : 14 + col*86, 96 + row*92 + (col ? 40 : 0)]);
  const order = slots.map((s, i) => [s, r()]).sort((a, b) => a[1] - b[1]).map(a => a[0]);
  const big = L.filter(p => p.kind === 'slip'), rest = L.filter(p => p.kind !== 'slip');
  rest.slice(0, order.length).forEach((pc, i) => { const [x, y] = order[i]; addDesk(pc, x + (r() - .5)*14, y + (r() - .5)*14, (r() - .5)*26, used); });
  big.forEach(pc => addDesk(pc, 1262, 770, -4 + r()*3, used, 150));
  // 테이프: 흩어진 조각들과 롤
  DESK_TAPES.forEach((t, i) => { const el = deskEl(); el.appendChild(Object.assign(document.createElement('div'), { className: `tape ${t}` }));
    el.style.left = (250 + (i % 5)*74 + (r() - .5)*18) + 'px'; el.style.top = (800 + Math.floor(i/5)*44 + (r() - .5)*12) + 'px'; el.style.transform = `rotate(${(r() - .5)*40}deg) scale(.62)`; el.style.transformOrigin = '0 0';
    el.addEventListener('pointerdown', e => startNew(e, { pid: 'tape:' + uid(), tape: t }, Object.assign(document.createElement('div'), { className: `tape ${t}` }), 'tape')); box.appendChild(el); });
  ROLLS.forEach(([t, c], i) => { const el = deskEl(); const d = document.createElement('div'); d.className = 'roll'; d.style.setProperty('--rc', c); el.appendChild(d);
    el.style.left = (640 + i*80) + 'px'; el.style.top = (792 + (i % 2)*18) + 'px'; el.style.transform = `scale(${.78 - i*.06})`;
    el.addEventListener('pointerdown', e => startNew(e, { pid: 'tape:' + uid(), tape: t }, Object.assign(document.createElement('div'), { className: `tape ${t}` }), 'tape')); box.appendChild(el); });
  renderPens();
}
function deskEl(){ const el = document.createElement('div'); el.className = 'desk'; return el; }
function addDesk(pc, x, y, rot, used, w){
  const el = deskEl(); el.title = pc.label; el.appendChild(pieceNode(pc, null, cur, w || pc.dw));
  el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.transform = `rotate(${rot}deg)`; if (pc.once && used.has(pc.pid)) el.classList.add('gone');
  el.addEventListener('pointerdown', e => { if (!isOpen()) return; if (pc.once) el.classList.add('gone');
    startNew(e, { pid: pc.pid }, pieceNode(pc, null), pc.kind, ok => { if (!ok && pc.once) el.classList.remove('gone'); }); });
  $('#desk').appendChild(el);
}

// ── 펜: 그리기, 쓰기 ──
let mode = '', inkCol = INKS[0], drawW = 3.5, writeFs = 36;
function penSVG(kind){ return kind === 'draw'
  ? `<svg width="190" height="34" viewBox="0 0 190 34"><path d="M6,17 L26,9 L26,25 Z" fill="#E9E0E5"/><path d="M6,17 L13,14.2 L13,19.8 Z" fill="${inkCol}"/><rect x="26" y="8" width="120" height="18" rx="3" fill="#C7B3BF"/><rect x="26" y="8" width="120" height="6" rx="3" fill="rgba(255,255,255,.35)"/><rect x="146" y="7" width="38" height="20" rx="5" fill="#A98C9D"/><rect x="62" y="8" width="2" height="18" fill="rgba(90,60,80,.18)"/></svg>`
  : `<svg width="190" height="34" viewBox="0 0 190 34"><path d="M4,17 L22,11.5 L22,22.5 Z" fill="${inkCol}"/><rect x="22" y="10" width="34" height="14" rx="2" fill="#D9CED5"/><rect x="56" y="9" width="96" height="16" rx="8" fill="#F1ECEF"/><rect x="56" y="9" width="96" height="5" rx="3" fill="rgba(255,255,255,.7)"/><rect x="132" y="6" width="44" height="22" rx="6" fill="#987D8D"/><rect x="150" y="2" width="5" height="22" rx="2" fill="#B9A2B0"/></svg>`; }
function renderPens(){
  document.querySelectorAll('#desk .pen').forEach(p => p.remove());
  [['draw', '그리기', 920, 800, -4], ['write', '쓰기', 950, 848, 3]].forEach(([m, label, x, y, rot]) => {
    const p = document.createElement('div'); p.className = 'pen' + (mode === m ? ' on' : ''); p.style.left = x + 'px'; p.style.top = y + 'px'; p.style.rotate = rot + 'deg';
    p.innerHTML = penSVG(m) + `<p>${label}</p>`; p.addEventListener('click', () => setMode(mode === m ? '' : m)); $('#desk').appendChild(p); });
  const o = $('#inks'); o.innerHTML = '';
  INKS.forEach(c => { const b = document.createElement('button'); b.type = 'button'; b.className = 'sw' + (c === inkCol ? ' on' : ''); b.setAttribute('aria-label', '펜 색');
    b.innerHTML = `<svg width="34" height="20" viewBox="0 0 34 20"><path d="M3,13 C9,4 14,17 20,9 S29,6 31,10" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/></svg>`;
    b.addEventListener('click', () => { inkCol = c; renderPens(); }); o.appendChild(b); });
  const sep = document.createElement('span'); sep.className = 'sep'; o.appendChild(sep);
  (mode === 'write' ? [['작게', 28], ['보통', 36], ['크게', 50]] : [['가늘게', 2], ['보통', 3.5], ['굵게', 6]]).forEach(([l, v]) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'sz' + ((mode === 'write' ? writeFs : drawW) === v ? ' on' : ''); b.textContent = l;
    b.addEventListener('click', () => { if (mode === 'write') writeFs = v; else drawW = v; renderPens(); }); o.appendChild(b); });
  o.style.left = '640px'; o.style.top = '764px';
}
function setMode(m){ commitInk(); commitWrite(); mode = m; document.body.classList.toggle('inking', !!m); deselect(); renderPens();
  if (m){ $('#hintPage').innerHTML = m === 'draw' ? '<b>그리기</b>페이지 위에 그립니다<br>펜을 다시 누르면 내려놓습니다' : '<b>쓰기</b>페이지를 누른 곳에 손글씨로 적습니다<br>펜을 다시 누르면 내려놓습니다';
    $('#hintPage').classList.remove('off'); clearTimeout(setMode._t); setMode._t = setTimeout(() => $('#hintPage').classList.add('off'), 2600); } }
addEventListener('keydown', e => { if (e.key === 'Escape' && mode && !wbox) setMode(''); });

// ── 붙인 것들 ──
const layer = $('#layer'); let sel = null, zTop = 10;
function renderLayer(){
  layer.innerHTML = ''; sel = null; hideTools();
  P().forEach(s => { const pc = pieceOf(s); if (pc){ layer.appendChild(makeSt(s, pc)); zTop = Math.max(zTop, s.z || 0); } });
  pins(true);
  $('#hintPage').innerHTML = '<b>붙이는 법</b>책상 위의 조각을 끌어 페이지에 붙입니다<br>테이프로 붙잡지 않은 것은 조금씩 흐려집니다';
  $('#hintPage').classList.toggle('off', !isOpen() || P().length > 0);
}
function makeSt(s, pc){
  const el = document.createElement('div'); el.className = 'st' + (pc.kind === 'tape' ? ' tp' : ''); el.appendChild(pieceNode(pc, s));
  const hd = document.createElement('div'); hd.className = 'hd'; el.appendChild(hd); el._s = s; place(el);
  el.addEventListener('pointerdown', e => { if (mode) return; if (e.target === hd) startTurn(e, el); else startMove(e, el); });
  return el;
}
function place(el){ const s = el._s; el.style.transform = `translate(${s.x}px,${s.y}px) translate(-50%,-50%) rotate(${s.r}deg) scale(${s.k})`; el.style.zIndex = el.classList.contains('tp') ? 900 + (s.z || 0) : (s.z || 0); }
function addSt(s, kind){ P().push(s); save(); const el = makeSt(s, pieceOf(s)); layer.appendChild(el); kind === 'tape' ? Snd.tape() : Snd.place(); pins(); $('#hintPage').classList.add('off'); return el; }
function removeSt(el){ const L = P(), s = el._s; L.splice(L.indexOf(s), 1); el.remove(); if (sel === el){ sel = null; hideTools(); } save(); pins(); renderDesk(); Snd.pick(); }

function startNew(e, base, node, kind, done){
  e.preventDefault(); Snd.ac(); Snd.pick(); const g = $('#ghost'); g.innerHTML = ''; g.appendChild(node);
  const r0 = (Math.random() - .5)*14; g.style.transform = `rotate(${r0}deg)`; g.style.opacity = '.95';
  const mv = ev => { const [x, y] = toStage(ev); g.style.left = (x - g.offsetWidth/2) + 'px'; g.style.top = (y - g.offsetHeight/2) + 'px'; };
  mv(e);
  const up = ev => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); g.innerHTML = '';
    const [bx, by] = toBook(ev), ok = isOpen() && bx > 10 && by > 10 && bx < BOOK.w - 10 && by < BOOK.h - 10;
    if (done) done(ok); if (!ok) return;
    const el = addSt({ ...base, x: bx, y: by, r: r0, k: 1, z: ++zTop, at: Date.now() }, kind); select(el); };
  addEventListener('pointermove', mv); addEventListener('pointerup', up);
}
// 페이지 밖 책상으로 끌어내면 다시 책상 위로
function startMove(e, el){
  e.preventDefault(); e.stopPropagation(); select(el); const s = el._s, [x0, y0] = toStage(e), sx = s.x, sy = s.y; el.classList.add('drag'); let moved = false, out = false;
  layer.style.overflow = 'visible';
  const mv = ev => { const [x, y] = toStage(ev); if (Math.hypot(x - x0, y - y0) > 3) moved = true; s.x = sx + x - x0; s.y = sy + y - y0;
    out = s.x < -30 || s.y < -30 || s.x > BOOK.w + 30 || s.y > BOOK.h + 30; el.style.opacity = out ? .45 : ''; place(el); showTools(el); };
  const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); el.classList.remove('drag'); layer.style.overflow = '';
    if (out){ removeSt(el); return; } s.x = clamp(s.x, 0, BOOK.w); s.y = clamp(s.y, 0, BOOK.h); place(el);
    if (moved){ save(); pins(); if (el.classList.contains('tp')) Snd.tape(); } };
  addEventListener('pointermove', mv); addEventListener('pointerup', up);
}
function startTurn(e, el){
  e.preventDefault(); e.stopPropagation(); const s = el._s, cx = BOOK.x + s.x, cy = BOOK.y + s.y, [x0, y0] = toStage(e), a0 = Math.atan2(y0 - cy, x0 - cx), d0 = Math.hypot(x0 - cx, y0 - cy), r0 = s.r, k0 = s.k;
  el.classList.add('drag');
  const mv = ev => { const [x, y] = toStage(ev); s.r = r0 + (Math.atan2(y - cy, x - cx) - a0)*180/Math.PI; s.k = clamp(k0*Math.hypot(x - cx, y - cy)/d0, .3, 3); place(el); showTools(el); };
  const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); el.classList.remove('drag'); save(); pins(); };
  addEventListener('pointermove', mv); addEventListener('pointerup', up);
}
layer.addEventListener('wheel', e => { const el = e.target.closest('.st'); if (!el || mode) return; e.preventDefault(); select(el); const s = el._s;
  if (e.shiftKey) s.r += e.deltaY > 0 ? 4 : -4; else s.k = clamp(s.k*(e.deltaY > 0 ? .95 : 1.05), .3, 3); place(el); showTools(el); clearTimeout(el._w); el._w = setTimeout(() => { save(); pins(); }, 300); }, { passive: false });
function select(el){ if (sel && sel !== el) sel.classList.remove('sel'); sel = el; el.classList.add('sel'); showTools(el); }
function deselect(){ if (sel){ sel.classList.remove('sel'); sel = null; } hideTools(); }
function showTools(el){ const t = $('#tools'), r = el.getBoundingClientRect(), br = $('#book').getBoundingClientRect(); t.style.display = 'flex';
  t.style.left = ((r.left - br.left)/K + r.width/K/2) + 'px'; t.style.top = Math.max(-26, (r.top - br.top)/K - 30) + 'px'; t.style.transform = 'translateX(-50%)'; }
function hideTools(){ $('#tools').style.display = 'none'; }
document.addEventListener('pointerdown', e => { if (!e.target.closest('.st, #tools')) deselect(); });
$('#tools').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !sel) return; const s = sel._s, L = P();
  if (b.dataset.a === 'up'){ s.z = ++zTop; place(sel); }
  if (b.dataset.a === 'down'){ s.z = Math.min(...L.map(o => o.z || 0)) - 1; place(sel); }
  if (b.dataset.a === 'del'){ removeSt(sel); return; }
  save(); pins(); });
addEventListener('keydown', e => { if (wbox) return; if ((e.key === 'Delete' || e.key === 'Backspace') && sel){ e.preventDefault(); removeSt(sel); } });

// ── 그리기: 잠깐 멈출 때까지 그은 선들이 한 조각이 됨 ──
const ink = $('#ink'), ix = $('#inkCv').getContext('2d'); ix.setTransform(2, 0, 0, 2, 0, 0);
let lines = [], curLine = null, inkTimer = 0;
function drawLive(){ ix.clearRect(0, 0, BOOK.w, BOOK.h); ix.strokeStyle = inkCol; ix.lineWidth = drawW; ix.lineCap = ix.lineJoin = 'round';
  [...lines, curLine].filter(Boolean).forEach(L => { ix.beginPath(); ix.moveTo(L[0][0], L[0][1]); for (let i = 1; i < L.length - 1; i++) ix.quadraticCurveTo(L[i][0], L[i][1], (L[i][0] + L[i+1][0])/2, (L[i][1] + L[i+1][1])/2); const e = L[L.length - 1]; ix.lineTo(e[0], e[1] + .01); ix.stroke(); }); }
function commitInk(){ clearTimeout(inkTimer); if (!lines.length) return; const all = lines.flat(); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  all.forEach(([x, y]) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); });
  const cx = (x0 + x1)/2, cy = (y0 + y1)/2, pad = drawW + 2;
  const s = { pid: 'draw:' + uid(), x: cx, y: cy, r: 0, k: 1, z: ++zTop, at: Date.now(), col: inkCol, w: drawW, bw: Math.max(4, x1 - x0 + pad*2), bh: Math.max(4, y1 - y0 + pad*2),
    pts: lines.map(L => L.map(([x, y]) => [Math.round((x - cx)*10)/10, Math.round((y - cy)*10)/10])) };
  lines = []; ix.clearRect(0, 0, BOOK.w, BOOK.h); addSt(s, 'draw'); }
ink.addEventListener('pointerdown', e => {
  if (mode === 'write'){ e.preventDefault(); const [x, y] = toBook(e); openWrite(x, y); return; }
  if (mode !== 'draw') return; e.preventDefault(); clearTimeout(inkTimer); Snd.ac(); ink.setPointerCapture(e.pointerId); curLine = [toBook(e)]; drawLive(); });
ink.addEventListener('pointermove', e => { if (!curLine) return; const p = toBook(e), l = curLine[curLine.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) < 1.5) return; curLine.push(p); if (Math.random() < .25) Snd.scratch(); drawLive(); });
ink.addEventListener('pointerup', () => { if (!curLine) return; lines.push(curLine); curLine = null; drawLive(); inkTimer = setTimeout(commitInk, 1300); });

// ── 쓰기: 누른 곳에 손글씨로 ──
let wbox = null;
function openWrite(x, y){
  commitWrite(); const t = document.createElement('textarea'); t.id = 'writeBox'; t.rows = 1; t.spellcheck = false; t.maxLength = 80;
  Object.assign(t.style, { left: (BOOK.x + x) + 'px', top: (BOOK.y + y - writeFs*.6) + 'px', fontSize: writeFs + 'px', color: inkCol, width: '80px', height: (writeFs*1.25) + 'px' });
  t._at = [x, y]; stage.appendChild(t); wbox = t; setTimeout(() => t.focus(), 0);
  const grow = () => { const m = document.createElement('span'); m.className = 'hand'; m.style.cssText = `position:absolute;visibility:hidden;font-size:${writeFs}px`; m.textContent = t.value + ' '; stage.appendChild(m);
    t.style.width = Math.max(80, m.offsetWidth + 20) + 'px'; t.style.height = Math.max(writeFs*1.25, m.offsetHeight + 4) + 'px'; m.remove(); };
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
    el._s.pin = tapes.some(t => { const q = t.getBoundingClientRect(), a = Math.min(r.right, q.right) - Math.max(r.left, q.left), b = Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top); return a > 10*K && b > 6*K; });
    if (!instant && el._s.pin && !was) Snd.bell();
    if (!el._s.pin && was) el._s.at = Date.now() - FADE_START; });
  save(); fadeTick(instant);
}
function fadeTick(instant){
  const now = Date.now();
  [...layer.children].forEach(el => { if (el.classList.contains('tp')) return; const s = el._s;
    const f = s.pin ? 0 : clamp((now - (s.at || now) - FADE_START)/FADE_LEN, 0, 1);
    if (instant) el.style.transition = 'none';
    el.style.opacity = (1 - f*.72).toFixed(3); el.style.filter = f ? `blur(${(f*3.2).toFixed(2)}px) grayscale(${(f*.8).toFixed(2)})` : '';
    if (instant) requestAnimationFrame(() => el.style.transition = ''); });
}
setInterval(fadeTick, 1000);

// ── 넘어가는 종이: 띠 여러 장을 이어 붙여 휘게 함 ──
const N = 16, SW = 520/N, curl = $('#curl'), strips = [];
{ let parent = curl;
  for (let i = 0; i < N; i++){ const s = document.createElement('div'); s.className = 'strip'; s.style.width = SW + 'px'; s.style.left = (i ? SW : 0) + 'px';
    s.innerHTML = `<div class="sf" style="width:${SW + .6}px"><div class="dt" style="left:${56 - i*SW}px;width:430px"></div><div class="sh"></div></div><div class="sb" style="width:${SW + .6}px"><div class="dt" style="left:${-(520 - (i + 1)*SW) + 34}px;width:430px"></div><div class="sh"></div></div>`;
    parent.appendChild(s); strips.push(s); parent = s; } }
const sm = t => t*t*(3 - 2*t);
// p: 0이면 오른쪽에 놓임, 1이면 왼쪽으로 넘어감. 가장자리가 먼저 들리고 가운데가 둥글게 휨
function setCurl(p){
  const lift = Math.sin(Math.PI*clamp(p, 0, 1)), base = -180*sm(clamp(p*1.06 - .03, 0, 1)), bend = 62*lift + (p < .08 ? p*260 : 0)*0;
  let acc = 0, wsum = 0; const w = strips.map((_, i) => Math.pow(i/(N - 1), 1.7)); w.forEach(v => wsum += v);
  strips.forEach((s, i) => { const rel = i === 0 ? base : -bend*w[i]/wsum*(N/6); acc += rel; s.style.transform = `rotateY(${rel}deg)`;
    const a = acc*Math.PI/180, lit = Math.cos(a), shF = clamp(.42*(1 - Math.abs(lit)) + (lit < 0 ? .1 : 0), 0, .5);
    s.children[0].lastChild.style.background = `rgba(90,60,80,${(shF*.55).toFixed(3)})`;
    s.children[1].lastChild.style.background = `rgba(90,60,80,${(shF*.4).toFixed(3)})`; });
}
let busy = false;
function animCurl(from, to, dur){ return new Promise(res => { const t0 = performance.now(); const step = now => { const k = clamp((now - t0)/dur, 0, 1), e = k < .5 ? 2*k*k : 1 - Math.pow(-2*k + 2, 2)/2;
  setCurl(from + (to - from)*e); if (k < 1) requestAnimationFrame(step); else res(); }; requestAnimationFrame(step); }); }
async function flip(dir, fromP){
  const ni = cur + dir; if (busy || ni < 0 || ni >= nights.length) return false; busy = true; commitInk(); commitWrite(); deselect(); Snd.page();
  curl.style.visibility = 'visible'; layer.style.opacity = 0; $('#ghostL').style.opacity = 0; $('#night').style.opacity = 0;
  const a = dir > 0 ? (fromP ?? 0) : (fromP ?? 1), b = dir > 0 ? 1 : 0;
  const half = animCurl(a, b, 1300*Math.abs(b - a) + 200);
  await wait(650*Math.abs(b - a)); cur = ni; renderNight(); layer.style.opacity = ''; $('#ghostL').style.opacity = ''; $('#night').style.opacity = 1;
  await half; curl.style.visibility = 'hidden'; busy = false; return true;
}
$('#navPrev').addEventListener('click', () => flip(-1));
$('#navNext').addEventListener('click', () => flip(1));
// 모서리를 잡아 넘기기 (오른쪽 모서리는 다음 밤으로, 왼쪽 모서리는 지난 밤으로)
const bookEl = $('#book'); let peel = 0;
bookEl.addEventListener('pointermove', e => { if (busy || !isOpen() || mode || drag) return; const [x, y] = toBook(e);
  const near = cur < nights.length - 1 && x > BOOK.w - 70 && y > BOOK.h - 110 && !e.target.closest('.st');
  if (near && !peel){ peel = 1; curl.style.visibility = 'visible'; animCurl(0, .05, 260); bookEl.style.cursor = 'grab'; }
  if (!near && peel){ peel = 0; animCurl(.05, 0, 220).then(() => { if (!peel && !busy) curl.style.visibility = 'hidden'; }); bookEl.style.cursor = ''; } });
let drag = null;
bookEl.addEventListener('pointerdown', e => { if (busy || !isOpen() || mode || e.target.closest('.st, #tools')) return; const [x, y] = toBook(e);
  const fwd = x > BOOK.w - 110 && cur < nights.length - 1, back = x < 110 && cur > 0; if (!fwd && !back) return;
  e.preventDefault(); drag = { dir: fwd ? 1 : -1, x0: x, p: fwd ? 0 : 1 }; curl.style.visibility = 'visible'; setCurl(drag.p); Snd.pick();
  if (fwd){ layer.style.opacity = .0; } });
addEventListener('pointermove', e => { if (!drag) return; const [x] = toBook(e), d = (x - drag.x0)/(BOOK.w*.9);
  drag.p = drag.dir > 0 ? clamp(-d, 0, 1) : clamp(1 - d, 0, 1); setCurl(drag.p); if (drag.dir < 0){ $('#night').style.opacity = drag.p > .95 ? 1 : 0; layer.style.opacity = drag.p > .95 ? '' : 0; } });
addEventListener('pointerup', async () => { if (!drag) return; const d = drag; drag = null; peel = 0; bookEl.style.cursor = '';
  const done = d.dir > 0 ? d.p > .28 : d.p < .72;
  if (done) await flip(d.dir, d.p);
  else { busy = true; await animCurl(d.p, d.dir > 0 ? 0 : 1, 420); curl.style.visibility = 'hidden'; layer.style.opacity = ''; $('#night').style.opacity = 1; busy = false; } });

// ── 표지: 단단한 하드커버가 경첩처럼 열리고 닫힘 ──
const cover = $('#cover');
function swing(from, to, dur){ return new Promise(res => { const t0 = performance.now(); const step = now => { const k = clamp((now - t0)/dur, 0, 1), e = k < .5 ? 4*k*k*k : 1 - Math.pow(-2*k + 2, 3)/2;
  const a = from + (to - from)*e; cover.style.transform = `rotateY(${a}deg)`; cover.style.zIndex = a < -90 ? 1 : 35; if (k < 1) requestAnimationFrame(step); else res(); }; requestAnimationFrame(step); }); }
cover.addEventListener('click', openBook);
async function openBook(){
  if (busy || isOpen()) return; busy = true; Snd.ac(); Snd.board(); $('#hintCover').classList.add('off');
  document.body.classList.add('open'); await swing(0, -180, 1500);
  cover.style.visibility = 'hidden'; $('#hintPage').classList.toggle('off', P().length > 0); renderPens(); busy = false;
}
async function closeBook(){
  if (busy || !isOpen()) return; busy = true; commitInk(); commitWrite(); deselect(); if (mode) setMode('');
  $('#hintPage').classList.add('off'); cover.style.visibility = ''; Snd.board();
  document.body.classList.add('closing'); await swing(-180, 0, 1400); document.body.classList.remove('open', 'closing'); $('#hintCover').classList.remove('off'); busy = false; }
$('#closeBtn').addEventListener('click', closeBook);

if (EMBED){ const b = $('#back'); b.textContent = '꿈 보관소로 돌아가기'; b.removeAttribute('href'); b.removeAttribute('target'); b.addEventListener('click', async e => { e.preventDefault(); await closeBook(); parent.postMessage('diary:close', '*'); }); }

renderNight();
