// 몽표 — 소리 (모두 코드로 만든 소리, 외부 파일 없음). 첫 클릭 때 켜짐
//   · 꿈 배경음(패드) · 버튼/종이/도장 같은 효과음
//   · 배경(들판·숲길·도시·바다·구름 위)마다 그 공간의 소리 — 배경 고를 때 미리 들리고, 간판 거리에서 깔림
//   · 꿈(간판 안)마다 다른 배경 음악 — app.js 의 DREAM_BGM 을 false 로 하면 꺼짐
window.Snd = (() => {
  let ac = null, master = null, pad = null, verb = null, landBus = null, on = true;
  try { on = localStorage.getItem('mp_sound') !== 'off'; } catch(e) {}
  function ensure(){
    if (ac) { if (ac.state === 'suspended') ac.resume().catch(()=>{}); return true; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    try { ac = new AC(); } catch(e) { return false; }
    master = ac.createGain(); master.gain.value = on ? 1 : 0; master.connect(ac.destination);
    makeVerb(); startPad();
    landBus = ac.createGain(); landBus.gain.value = 0; landBus.connect(master);
    if (wantLand) setLandMode(wantLand.mode);
    return true;
  }
  function noiseBuf(sec, white){ const b = ac.createBuffer(1, Math.floor(ac.sampleRate*sec), ac.sampleRate), d = b.getChannelData(0); let l = 0;
    for (let i = 0; i < d.length; i++){ const w = Math.random()*2-1; if (white) d[i] = w*.5; else { l = (l + .02*w)/1.02; d[i] = l*3.5; } } return b; }
  // 넓은 공간감 (잔향)
  function makeVerb(){
    verb = ac.createConvolver(); const len = ac.sampleRate*3.2, b = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++){ const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random()*2-1) * Math.pow(1 - i/len, 2.6); }
    verb.buffer = b; const g = ac.createGain(); g.gain.value = .55; verb.connect(g); g.connect(master);
  }
  // 잔잔한 꿈 배경음: 겹친 사인파 + 천천히 숨 쉬는 음량
  function startPad(){
    pad = ac.createGain(); pad.gain.value = .045; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
    pad.connect(lp); lp.connect(master);
    [220, 277.18, 329.63, 440, 554.37].forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain();
      o.type = 'sine'; o.frequency.value = f; o.detune.value = (i%2 ? 4 : -4); g.gain.value = .25/(i+1);
      l.frequency.value = .05 + i*.02; lg.gain.value = .12/(i+1); l.connect(lg); lg.connect(g.gain);
      o.connect(g); g.connect(pad); o.start(); l.start(); });
  }
  const env = (g, t, a, peak, d) => { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
  function tone(f, peak = .08, d = .35, type = 'sine', at = 0, f2){ if (!ensure()) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); env(g, t, .008, peak, d); o.connect(g); g.connect(master); o.start(t); o.stop(t + d + .05); }
  function noise(freq, q, peak, d, type = 'bandpass'){ if (!ensure()) return; const t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf(Math.max(.2, d + .1)); f.type = type; f.frequency.value = freq; f.Q.value = q; env(g, t, .01, peak, d); s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + d + .1); }

  // ── 공용 악기 (목적지 dest, 잔향 보냄 wet) ──
  const mtof = m => 440 * Math.pow(2, (m - 69)/12);
  function out(dest, wet){ const g = ac.createGain(); g.connect(dest); if (wet){ const s = ac.createGain(); s.gain.value = wet; g.connect(s); s.connect(verb); } return g; }
  function blip(dest, f, t, vol, d, { type = 'sine', f2, a = .006, wet = .3 } = {}){
    const o = ac.createOscillator(), g = out(dest, wet); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d*.8);
    env(g, t, a, vol, d); o.connect(g); o.start(t); o.stop(t + a + d + .05); }
  function bell(dest, f, t, vol, d = 2.2, wet = .5){ blip(dest, f, t, vol, d, { wet }); blip(dest, f*2.76, t, vol*.25, d*.5, { wet }); blip(dest, f*5.4, t, vol*.08, d*.25, { wet }); }
  function swell(dest, t, { freq = 600, f2, q = .7, vol = .1, a = 2, d = 3, type = 'bandpass', wet = 0 } = {}){
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = out(dest, wet); s.buffer = noiseBuf(a + d + .3);
    f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t); if (f2){ f.frequency.linearRampToValueAtTime(f2, t + a); f.frequency.linearRampToValueAtTime(freq, t + a + d); }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.linearRampToValueAtTime(0, t + a + d);
    s.connect(f); f.connect(g); s.start(t); s.stop(t + a + d + .2); }
  // 계속 깔리는 소리: 필터 거친 잡음 + 느린 일렁임
  function bed(dest, { freq, q = .7, type = 'bandpass', vol, lfo = .08, depth = .5, sweep = 0, white = false }){
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain();
    s.buffer = noiseBuf(5, white); s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = vol;
    l.frequency.value = lfo; lg.gain.value = vol*depth; l.connect(lg); lg.connect(g.gain);
    if (sweep){ const l2 = ac.createOscillator(), lg2 = ac.createGain(); l2.frequency.value = lfo*.6; lg2.gain.value = sweep; l2.connect(lg2); lg2.connect(f.frequency); l2.start(); }
    s.connect(f); f.connect(g); g.connect(dest); s.start(); l.start(); }

  // ── 배경마다 그 공간의 소리 ─────────────────
  const R = (a, b) => a + Math.random()*(b - a);
  const LAND = {
    // 들판: 풀잎 스치는 바람 + 풀벌레 + 가끔 먼 새
    field: {
      beds: [{ freq: 520, q: .5, vol: .16, lfo: .07, depth: .6 }, { freq: 5200, type: 'highpass', vol: .012, lfo: .2, depth: .4, white: true }],
      events: [
        { rate: .7, fn: (d, t) => { const f = R(4200, 5200), n = 3 + (Math.random()*4|0); for (let i = 0; i < n; i++) blip(d, f, t + i*.065, .010, .03, { wet: .15 }); } },
        { rate: .07, fn: (d, t) => { const f = R(2400, 3000); blip(d, f, t, .02, .12, { f2: f*1.35 }); blip(d, f*1.1, t + .18, .016, .1, { f2: f*1.4 }); } }
      ] },
    // 숲길: 나뭇잎 바람 + 시냇물 + 여러 새 + 먼 뻐꾸기
    forest: {
      beds: [{ freq: 2400, q: .8, vol: .05, lfo: .13, depth: .7 }, { freq: 380, q: .6, vol: .09, lfo: .05, depth: .5 }, { freq: 1700, q: 2.2, vol: .035, lfo: 1.7, depth: .35, white: true }],
      events: [
        { rate: .4, fn: (d, t) => { const f = R(2600, 4200), n = 2 + (Math.random()*5|0), up = Math.random() < .5; for (let i = 0; i < n; i++) blip(d, f*(1 + (up ? i : -i)*.04), t + i*R(.08, .13), .018, .07, { f2: f*R(1.15, 1.4), wet: .4 }); } },
        { rate: .03, fn: (d, t) => { blip(d, 740, t, .03, .28, { a: .03, wet: .6 }); blip(d, 587, t + .36, .03, .4, { a: .03, wet: .6 }); } },
        { rate: 1.2, fn: (d, t) => blip(d, R(500, 900), t, .006, .05, { f2: R(1100, 1600), wet: .1 }) }
      ] },
    // 도시: 먼 웅성거림 + 낮은 전기 소리 + 가끔 지나가는 차 + 먼 종소리
    city: {
      beds: [{ freq: 260, type: 'lowpass', q: .5, vol: .2, lfo: .04, depth: .3 }, { freq: 1100, q: .9, vol: .018, lfo: .3, depth: .6 }],
      tones: [[55, .01], [110, .004]],
      events: [
        { rate: .08, fn: (d, t) => swell(d, t, { freq: 300, f2: R(800, 1100), q: 1, vol: .07, a: R(1.6, 2.4), d: R(2, 3), wet: .2 }) },
        { rate: .02, fn: (d, t) => { bell(d, 659.25, t, .02, 2.5, .7); bell(d, 830.6, t + .5, .016, 2.5, .7); } },
        { rate: .05, fn: (d, t) => { for (let i = 0; i < 4; i++) blip(d, 1975, t + i*.5, .006, .06, { wet: .5 }); } }
      ] },
    // 바다: 밀려왔다 빠지는 파도 + 거품 + 가끔 갈매기
    sea: {
      beds: [{ freq: 480, type: 'lowpass', q: .4, vol: .07, lfo: .1, depth: .4 }, { freq: 3800, type: 'highpass', vol: .01, lfo: .12, depth: .7, white: true }],
      events: [
        { every: [6, 9.5], fn: (d, t) => { const a = R(2.2, 3.2); swell(d, t, { freq: 260, f2: R(1200, 1700), q: .4, vol: R(.2, .28), a, d: R(3.5, 5), type: 'lowpass' }); swell(d, t + a*.8, { freq: 2600, f2: 4200, q: .5, vol: .05, a: .6, d: 2.6, type: 'highpass' }); } },
        { rate: .035, fn: (d, t) => { const n = 2 + (Math.random()*2|0); for (let i = 0; i < n; i++) blip(d, R(1300, 1550), t + i*.42, .016, .32, { f2: R(850, 1000), a: .03, type: 'triangle', wet: .7 }); } }
      ] },
    // 구름 위: 높고 가벼운 바람 + 반짝이는 바람 종 + 가끔 휘익
    sky: {
      beds: [{ freq: 1100, q: .5, vol: .1, lfo: .05, depth: .5, sweep: 500 }, { freq: 300, type: 'lowpass', q: .4, vol: .06, lfo: .03, depth: .4 }],
      events: [
        { rate: .28, fn: (d, t) => { const sc = [1567.98, 1760, 2093, 2349.3, 2637]; const n = 1 + (Math.random()*3|0); for (let i = 0; i < n; i++) bell(d, sc[Math.random()*sc.length|0], t + i*R(.12, .3), .012, 2.8, .8); } },
        { rate: .05, fn: (d, t) => swell(d, t, { freq: 500, f2: R(2200, 3000), q: .8, vol: .07, a: 1.2, d: 1.8, wet: .3 }) }
      ] }
  };
  const lands = {}; let landCur = null, landTimer = 0, wantLand = null;
  function makeLand(id){
    const L = LAND[id], g = ac.createGain(); g.gain.value = 0; g.connect(landBus);
    L.beds.forEach(b => bed(g, b));
    (L.tones || []).forEach(([f, v]) => { const o = ac.createOscillator(), og = ac.createGain(); o.frequency.value = f; og.gain.value = v; o.connect(og); og.connect(g); o.start(); });
    const ev = L.events.map(e => ({ ...e, next: ac.currentTime + (e.every ? R(.5, 2) : R(.2, 1.5)/Math.max(e.rate, .01)) }));
    return lands[id] = { g, ev };
  }
  function landTick(){
    if (!ac || !landCur) return; const L = lands[landCur]; if (!L) return; const now = ac.currentTime;
    for (const e of L.ev){ if (e.next < now - 1) e.next = now; while (e.next < now + .3){ e.fn(L.g, Math.max(now, e.next)); e.next += e.every ? R(e.every[0], e.every[1]) : -Math.log(1 - Math.random())/e.rate; } }
  }
  function setLand(id){
    if (!LAND[id]) return; if (!ac){ wantLand = { id, mode: wantLand ? wantLand.mode : 0 }; return; }
    if (!lands[id]) makeLand(id);
    for (const k in lands) lands[k].g.gain.setTargetAtTime(k === id ? 1 : 0, ac.currentTime, .9);
    landCur = id; if (!landTimer) landTimer = setInterval(landTick, 120);
  }
  // mode: 0 꺼짐 · 1 배경 고르는 중(조금 작게) · 2 간판 거리
  function setLandMode(mode){
    if (wantLand) wantLand.mode = mode;
    if (!ac || !landBus) return;
    if (wantLand && wantLand.id && !landCur) setLand(wantLand.id);
    landBus.gain.setTargetAtTime([0, .65, 1][mode], ac.currentTime, mode ? 1 : .6);
  }

  // 따뜻한 건반 소리 (사인 + 배음 조금, 부드럽게 사라짐)
  function warm(dest, f, t, vol, d = 2.5, wet = .55){ blip(dest, f, t, vol, d, { a: .02, wet }); blip(dest, f*2, t, vol*.18, d*.5, { a: .02, wet }); }
  // 낮은 쿵 (북)
  function kick(dest, t, vol, f = 90){ blip(dest, f*1.6, t, vol, .26, { f2: f*.45, a: .003, wet: .08 }); }
  // 잡음 타격 (탁 · 치익)
  function hit(dest, t, { freq = 1800, q = 1, vol = .08, dur = .12, type = 'bandpass' } = {}){
    const sN = ac.createBufferSource(), f = ac.createBiquadFilter(), g = out(dest, .15); sN.buffer = noiseBuf(dur + .1, true);
    f.type = type; f.frequency.value = freq; f.Q.value = q; env(g, t, .002, vol, dur); sN.connect(f); f.connect(g); sN.start(t); sN.stop(t + dur + .1); }
  // 거친 소리용 일그러뜨림 → 필터 → 목적지
  function drive(dest, amt, lp){ const w = ac.createWaveShaper(), n = 1024, cv = new Float32Array(n);
    for (let i = 0; i < n; i++){ const x = i/(n - 1)*2 - 1; cv[i] = Math.tanh(x*amt); } w.curve = cv; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp;
    const g = ac.createGain(); g.gain.value = .5; w.connect(f); f.connect(g); g.connect(dest); return w; }
  function grit(dest, f, t, vol, d, cut){ const o = ac.createOscillator(), o2 = ac.createOscillator(), fl = ac.createBiquadFilter(), g = ac.createGain();
    o.type = 'sawtooth'; o2.type = 'square'; o.frequency.value = f; o2.frequency.value = f*1.007; fl.type = 'lowpass'; fl.frequency.setValueAtTime(cut*1.6, t); fl.frequency.exponentialRampToValueAtTime(Math.max(120, cut*.5), t + d);
    env(g, t, .004, vol, d); o.connect(fl); o2.connect(fl); fl.connect(g); g.connect(dest); o.start(t); o2.start(t); o.stop(t + d + .05); o2.stop(t + d + .05); }

  // ── 꿈(간판 안)마다 다른 배경 음악 ─────────────
  // 화음(미디 번호) · 빠르기 · 악기 구성으로 감정마다 다르게. 한 마디 = 4박
  const BGM = {
    // 설렘: 반짝이는 장조, 위로 올라가는 오르골 아르페지오
    seollem:   { bpm: 92, chords: [[57,61,64,71],[54,57,61,64],[50,54,57,61],[52,56,59,64]], pad: .022,
      beat: (d, b, t, c, s) => { const n = [0,1,2,3,2,1,2,3][(b*2)%8]; bell(d, mtof(c[n % c.length] + 24), t, .03, 1.4, .45); bell(d, mtof(c[(n + 1) % c.length] + 24), t + s/2, .022, 1.2, .45); } },
    // 즐거움: 통통 튀는 장조, 경쾌한 뜯는 소리 + 베이스
    jeulgeoum: { bpm: 116, chords: [[48,52,55,60],[53,57,60,65],[55,59,62,67],[57,60,64,69]], pad: .012,
      beat: (d, b, t, c, s) => { blip(d, mtof(c[0] - 12), t, b % 2 ? .03 : .05, .25, { type: 'triangle', wet: .1 });
        const p = [0,2,1,3]; for (let k = 0; k < 2; k++) blip(d, mtof(c[p[(b*2 + k) % 4]] + 12), t + k*s/2, .03, .18, { type: 'triangle', wet: .25 });
        if (Math.random() < .25) bell(d, mtof(c[Math.random()*c.length|0] + 36), t + s*.75, .012, .6, .5); } },
    // 희망: 밝게 열린 화음, 천천히 위로 오르는 음
    huimang:   { bpm: 70, chords: [[50,57,62,66],[52,59,64,68],[47,54,59,62],[55,62,67,71]], pad: .028,
      beat: (d, b, t, c, s) => { const i = b % 4; bell(d, mtof(c[i] + 12 + (i === 3 ? 12 : 0)), t, .028, 2.2, .6); if (b % 4 === 3) bell(d, mtof(c[3] + 24), t + s/2, .02, 2.6, .7); } },
    // 편안함: 따뜻하고 낮은 화음, 아주 드문드문
    // 편안함: 요람처럼 느리게 오가는 따뜻한 낮은 음 (자장가)
    pyeonan:   { bpm: 58, chords: [[41,53,57,60,64],[45,52,55,60],[46,53,57,62],[48,55,60,64]], pad: .03, padLp: 600,
      beat: (d, b, t, c, s) => { const rock = [0, 2, 3, 2][b % 4];
        warm(d, mtof(c[rock] + 12), t, rock ? .026 : .034, 3.2);
        if (b % 4 === 0) warm(d, mtof(c[0]), t, .03, 4.5);
        if (b % 8 === 6 && Math.random() < .7) warm(d, mtof(c[c.length - 1] + 12), t + s*.5, .018, 3); } },
    // 외로움: 텅 빈 넓은 곳 — 낮게 숨 쉬는 한 음 위로, 혼자 부르는 두 음이 울리고, 한참 뒤 아주 멀리서 희미하게 되돌아옴
    oeroum:    { bpm: 48, gain: 1.3, chords: [[45,52]], pad: .016, padLp: 500,
      beat: (d, b, t, c, s) => { const ph = b % 16;
        if (ph === 0){ warm(d, mtof(76), t, .04, 4, .9); warm(d, mtof(71), t + s*1.2, .034, 5, .9); }
        if (ph === 8 && Math.random() < .8){ warm(d, mtof(76), t, .011, 4, 1); warm(d, mtof(71), t + s*1.2, .009, 5, 1); }   // 멀리서 대답 없는 메아리
        if (ph === 12 && Math.random() < .35) warm(d, mtof(Math.random() < .5 ? 69 : 72), t, .016, 4, .95); } },
    // 그리움: 어둑한 단조, 오래 끄는 선율이 메아리처럼 몇 번 되돌아옴
    geurium:   { bpm: 56, chords: [[38,50,53,57],[34,50,53,57],[31,50,55,58],[33,49,52,57]], pad: .024, padLp: 650,
      mel: [[69, 67, 65, 64], [65, 64, 62, 60], [62, 64, 65, 67], [64, 61, 57, 0]],
      beat: (d, b, t, c, s) => { const bar = Math.floor(b/4) % 4, n = BGM.geurium.mel[bar][b % 4];
        if (n && (b % 2 === 0 || Math.random() < .55)){ const f = mtof(n), g = b % 2 ? .02 : .03;
          warm(d, f, t, g, 2.6, .7); warm(d, f, t + .52, g*.4, 2, .85); warm(d, f, t + 1.04, g*.16, 2, .9); }
        if (b % 4 === 0) warm(d, mtof(c[0] + 12), t, .022, 4); } },
    // 분노: 거칠게 몰아치는 낮은 베이스 + 쿵 · 탁 박자 + 날카롭게 부딪히는 화음, 점점 열리는 필터
    bunno:     { bpm: 128, gain: .25, chords: [[38,39,45],[38,39,45],[36,37,43],[41,42,48]], pad: .018, padType: 'sawtooth', padLp: 380,
      setup: st => { st.dist = drive(st.bus, 6, 900); },
      beat: (d, b, t, c, s, st) => { const bar = Math.floor(b/4), open = 500 + 1400*((b % 16)/16);
        kick(d, t, b % 4 === 0 ? .32 : .22);
        if (b % 2) hit(d, t, { freq: 1900, q: .9, vol: .09, dur: .12 });
        for (let k = 0; k < 2; k++) grit(st.dist, mtof(c[0] - 12 + (k && b % 4 === 3 ? 1 : 0)), t + k*s/2, .06, s*.42, open);
        if (b % 4 === 0 || (b % 4 === 2 && bar % 2)) c.forEach(m => grit(st.dist, mtof(m + 12), t + (b % 4 ? s/2 : 0), .028, .22, open + 800));
        if (b % 16 === 15) swell(d, t, { freq: 400, f2: 5000, q: .6, vol: .08, a: s*.9, d: .4, type: 'highpass' }); } },
    // 불안: 고르지 않은 째깍 소리, 점점 빨라졌다 멈칫하는 심장, 서로 어긋나 맥놀이하는 높은 음, 밑에서 꿈틀대는 낮은 소리
    buran:     { bpm: 92, gain: .5, chords: [[60,66],[61,67],[59,65],[60,66]], pad: .012, tremolo: 7.5,
      setup: st => { [[880, 886.5], [1318.5, 1312]].forEach(([f1, f2]) => [f1, f2].forEach(f => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.value = .006; o.connect(g); g.connect(st.bus); o.start(); st.padNodes.push(o); }));
        st.rum = setInterval(() => { if (bgmCur === st) swell(st.bus, ac.currentTime, { freq: 90, f2: 220, q: 1.5, vol: .12, a: R(2, 4), d: R(2, 4), type: 'lowpass' }); }, 6500); },
      beat: (d, b, t, c, s) => { const cyc = b % 32, speed = 1 + cyc/16;
        // 째깍: 가끔 건너뛰거나 두 번 침
        if (Math.random() > .12){ blip(d, 3200, t, .02, .02, { type: 'square', wet: .05 }); if (Math.random() < .2) blip(d, 3600, t + s*.27, .014, .02, { type: 'square', wet: .05 }); }
        blip(d, 2600, t + s/2 + R(-.03, .03), .012, .02, { type: 'square', wet: .05 });
        // 심장: 32박마다 점점 빨라졌다가 멈칫
        if (cyc < 30){ const per = s * 2 / speed; for (let k = 0; k * per < s - .01; k++){ const tt = t + k*per; kick(d, tt, .16, 60); kick(d, tt + .17, .1, 52); } }
        // 반음씩 미끄러져 내려가는 핑
        if (Math.random() < .3){ const f = mtof(c[Math.random()*c.length|0] + 24); blip(d, f, t + R(0, s), .022, 1.2, { f2: f*.94, wet: .8 }); } } }
  };
  let bgmCur = null;
  function bgm(id){
    if (!ensure()) return; bgmStop(); const C = BGM[id]; if (!C) return;
    const now = ac.currentTime, bus = ac.createGain(); bus.gain.setValueAtTime(0, now); bus.gain.linearRampToValueAtTime(1.3 * (C.gain || 1), now + 2.5); bus.connect(master);
    pad.gain.setTargetAtTime(0, now, .8);                 // 꿈 밖의 배경음은 잠시 낮춤
    const spb = 60 / C.bpm, st = { id, bus, beat: 0, t0: now + .3, padNodes: [], chordIdx: -1 };
    // 화음 패드
    const padG = ac.createGain(); padG.gain.value = C.pad; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = C.padLp || 1400;
    padG.connect(lp); lp.connect(bus); const ps = ac.createGain(); ps.gain.value = .5; lp.connect(ps); ps.connect(verb);
    if (C.tremolo){ const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = C.tremolo; lg.gain.value = C.pad*.6; l.connect(lg); lg.connect(padG.gain); l.start(); st.padNodes.push(l); }
    st.padG = padG; st.spb = spb; st.C = C; if (C.setup) C.setup(st);
    st.timer = setInterval(() => bgmTick(st), 60); bgmCur = st; bgmTick(st);
  }
  function setChord(st, chord, t){
    for (const o of st.voices || []) { o.g.gain.setTargetAtTime(0, t, .5); o.o.stop(t + 3); }
    st.voices = chord.map((m, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = st.C.padType || (i ? 'sine' : 'triangle');
      o.frequency.value = mtof(m); o.detune.value = R(-6, 6); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1/chord.length, t + 1.2);
      o.connect(g); g.connect(st.padG); o.start(t); return { o, g }; });
  }
  function bgmTick(st){
    if (bgmCur !== st) return; const C = st.C, spb = st.spb;
    while (st.t0 + st.beat*spb < ac.currentTime + .25){
      const t = st.t0 + st.beat*spb, ci = Math.floor(st.beat/4) % C.chords.length, c = C.chords[ci];
      if (st.beat % 4 === 0) setChord(st, c, t);
      C.beat(st.bus, st.beat, t, c, spb, st);
      st.beat++;
    }
  }
  function bgmStop(){
    if (!bgmCur || !ac) return; const st = bgmCur, now = ac.currentTime; bgmCur = null; clearInterval(st.timer); clearInterval(st.rum);
    st.bus.gain.cancelScheduledValues(now); st.bus.gain.setValueAtTime(st.bus.gain.value, now); st.bus.gain.linearRampToValueAtTime(0, now + 1.4);
    setTimeout(() => { try { st.bus.disconnect(); (st.voices || []).forEach(v => v.o.stop()); st.padNodes.forEach(n => n.stop()); } catch(e) {} }, 1800);
    pad.gain.setTargetAtTime(.045, now, 1.2);
  }

  const api = {
    unlock: ensure,
    click(){ tone(988, .05, .12, 'sine', 0, 740); },
    hover(){ tone(1320, .018, .08); },
    paper(){ noise(2600, .7, .18, .35); },
    stamp(){ tone(110, .35, .25, 'sine', 0, 60); noise(500, 1, .25, .12, 'lowpass'); },
    pick(){ tone(784, .05, .4); tone(1175, .035, .5, 'sine', .06); },
    step(){ noise(380 + Math.random()*120, 1.2, .1, .09, 'lowpass'); },
    gauge(){ tone(660, .03, .6, 'sine', 0, 990); },
    enter(){ [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(f, .05, 1.4, 'sine', i*.11)); },
    wake(){ [1046.5, 783.99, 659.25, 523.25].forEach((f, i) => tone(f, .045, 1.2, 'sine', i*.14)); },
    // 배경의 소리: land(id) 로 어떤 배경인지, street(true/false) 로 간판 거리에서 켜고 끔, preview(true/false) 로 배경 고를 때 미리 듣기
    land(id){ if (!wantLand) wantLand = { id, mode: 0 }; wantLand.id = id; if (ac) setLand(id); },
    preview(onP){ setLandMode(onP ? 1 : 0); },
    street(onStreet){ setLandMode(onStreet ? 2 : 0); },
    bgm, bgmStop,
    get on(){ return on; },
    toggle(){ on = !on; try { localStorage.setItem('mp_sound', on ? 'on' : 'off'); } catch(e) {} ensure(); if (master) master.gain.setTargetAtTime(on ? 1 : 0, ac.currentTime, .1); return on; }
  };
  addEventListener('pointerdown', ensure, { capture: true });
  addEventListener('keydown', ensure, { capture: true });
  return api;
})();
