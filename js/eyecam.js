// 몽표 — 카메라 (선택 기능): 01 눈 감기 인식 + 07 간판에 손 대기 인식
// MediaPipe Face/Hand Landmarker. 카메라는 한 번 켜면 계속 켜 둔 채로 거리에서도 다시 씀 (화면에는 보이지 않음)
// 카메라를 막는 화면(예: claude.ai 링크 미리보기)에서는 안내 문구만 뜸
window.Cam = (() => {
  const VER = '0.10.14', CDN = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VER}`;
  const FACE = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
  const HAND = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
  const video = document.createElement('video');
  video.muted = true; video.playsInline = true; video.setAttribute('aria-hidden', 'true');
  video.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:0;pointer-events:none;z-index:-1';
  document.body.appendChild(video);
  let stream = null, lib = null, fs = null, face = null, hand = null;
  const ok = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);

  async function open(){
    if (stream) return stream;
    stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' }, audio: false });
    video.srcObject = stream; await video.play().catch(() => {});
    return stream;
  }
  async function vision(){ if (!lib){ lib = await import(`${CDN}/vision_bundle.mjs`); fs = await lib.FilesetResolver.forVisionTasks(`${CDN}/wasm`); } return lib; }
  async function make(Cls, model, extra){
    const opt = d => Object.assign({ baseOptions: { modelAssetPath: model, delegate: d }, runningMode: 'VIDEO' }, extra);
    try { return await Cls.createFromOptions(fs, opt('GPU')); } catch (e){ return await Cls.createFromOptions(fs, opt('CPU')); }
  }
  async function faceModel(){ if (!face){ const L = await vision(); face = await make(L.FaceLandmarker, FACE, { outputFaceBlendshapes: true, numFaces: 1 }); } return face; }
  async function handModel(){ if (!hand){ const L = await vision(); hand = await make(L.HandLandmarker, HAND, { numHands: 1 }); } return hand; }

  // 프레임마다 fn(결과) — stop() 함수를 돌려줌
  function each(model, fn){
    let on = true, lastT = -1;
    const loop = () => { if (!on) return;
      if (video.readyState >= 2 && video.currentTime !== lastT){ lastT = video.currentTime; try { fn(model.detectForVideo(video, performance.now())); } catch (e){} }
      requestAnimationFrame(loop); };
    loop(); return () => { on = false; };
  }
  const errText = err => err && err.name === 'NotAllowedError' ? '카메라 권한을 허용해 주세요 (주소창 왼쪽 자물쇠)' : '이 화면에서는 카메라를 쓸 수 없어요';
  return { ok, open, faceModel, handModel, each, errText, get on(){ return !!stream; } };
})();

// ── 01: 두 눈을 2초 감으면 꿈으로 ──
{
  const btn = document.querySelector('#camBtn'), msg = document.querySelector('#msg01');
  const HOLD = 2000, THRESH = .5;
  let running = false;
  if (!Cam.ok) btn.hidden = true;
  btn.addEventListener('click', async e => {
    e.stopPropagation(); if (running) return; running = true;
    btn.textContent = '카메라를 켜는 중…';
    try { await Cam.open(); } catch (err){ btn.textContent = Cam.errText(err); running = false; return; }
    let lm;
    try { lm = await Cam.faceModel(); }
    catch (err){ console.warn('eyecam', err); btn.textContent = '눈 인식을 불러오지 못했어요 · 화면을 길게 눌러 주세요'; running = false; return; }
    btn.textContent = '눈을 2초 동안 감아 보세요';
    if (msg) msg.textContent = '화면을 길게 누르거나, 눈을 2초 동안 감아 보세요';
    let closedSince = 0;
    const stop = Cam.each(lm, r => {
      if (window.__eyeDone){ stop(); btn.hidden = true; return; }
      const bs = r.faceBlendshapes && r.faceBlendshapes[0] ? r.faceBlendshapes[0].categories : null; if (!bs) return;
      const get = n => (bs.find(c => c.categoryName === n) || { score: 0 }).score;
      const closed = get('eyeBlinkLeft') > THRESH && get('eyeBlinkRight') > THRESH, now = performance.now();
      if (closed){ if (!closedSince) closedSince = now; const k = Math.min(1, (now - closedSince)/HOLD); window.__eyeGauge && window.__eyeGauge(k); if (k >= 1) window.__eyeFinish && window.__eyeFinish(); }
      else if (closedSince){ closedSince = 0; window.__eyeGauge && window.__eyeGauge(0); }
    });
  });
}
