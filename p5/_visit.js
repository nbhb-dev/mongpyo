// 다른 사람의 꿈에 방문할 때: 이 감정 꿈의 그래픽을 그 사람이 직접 만든 간판의 색과 결로 다시 빚음
(function(){
  let v = null; try { if (/[?&]visit=1/.test(location.search)) v = JSON.parse(sessionStorage.getItem('mp_visit') || 'null'); } catch(e) {}
  if (!v || !v.sign || typeof p5 === 'undefined') return;
  const signP = new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = v.sign; });
  const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };
  // 그 사람 간판의 색으로 꿈의 공기를 살짝 물들임
  signP.then(sign => { if (!sign) return; try { const c = document.createElement('canvas'); c.width = c.height = 24; const g = c.getContext('2d'); g.drawImage(sign, sign.naturalWidth*.2, sign.naturalHeight*.2, sign.naturalWidth*.6, sign.naturalHeight*.6, 0, 0, 24, 24);
    const d = g.getImageData(0, 0, 24, 24).data; let r = 0, gg = 0, b = 0, n = 0; for (let i = 0; i < d.length; i += 4){ if (d[i+3] < 100) continue; const sat = Math.max(d[i], d[i+1], d[i+2]) - Math.min(d[i], d[i+1], d[i+2]); const w = 1 + sat/40; r += d[i]*w; gg += d[i+1]*w; b += d[i+2]*w; n += w; }
    if (!n) return; const col = `rgb(${r/n|0},${gg/n|0},${b/n|0})`, t = document.createElement('div');
    t.style.cssText = `position:fixed;inset:0;pointer-events:none;z-index:5;mix-blend-mode:multiply;opacity:.28;background:radial-gradient(ellipse at 30% 30%,${col},transparent 65%),radial-gradient(ellipse at 75% 75%,${col},transparent 60%)`;
    (document.body || document.documentElement).appendChild(t); } catch(e) {} });
  const orig = p5.prototype.loadImage;
  p5.prototype.loadImage = async function(path, ...rest){
    const img = await orig.call(this, path, ...rest), sign = await signP;
    try {
      const c = img.canvas; if (!sign || !c) return img;
      const x = c.getContext('2d'), base = String(path).replace(/_hot/, ''), r1 = hash(v.seed + base), r2 = hash(base + v.seed);
      // 간판 가운데의 색 있는 부분에서 한 조각을 떼어 와 이 그래픽의 모양 안에 입힘
      const sw = sign.naturalWidth, sh = sign.naturalHeight, side = Math.min(sw, sh)*(.32 + r1*.22);
      const sx = sw*.5 - side/2 + (r1 - .5)*sw*.28, sy = sh*.5 - side/2 + (r2 - .5)*sh*.28;
      x.save(); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = /_hot/.test(path) ? .7 : .82;
      x.drawImage(sign, sx, sy, side, side, 0, 0, c.width, c.height); x.restore();
      if (img.setModified) img.setModified(true);
    } catch(e) {}
    return img;
  };
})();
