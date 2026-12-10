// 몽표 — GitHub 페이지에서 '함께 쓰는 꿈 세계'를 여는 연결 (Firebase Realtime Database + 익명 로그인)
// Claude 아티팩트 안에서는 아무것도 하지 않음 (그쪽은 플랫폼이 같은 기능을 줌).
// js/firebase-config.js 의 window.MONGPYO_FIREBASE 가 비어 있으면 꺼진 채로, 사이트는 혼자 모드로 동작함.
(() => {
  const CFG = window.MONGPYO_FIREBASE;
  const onPages = /github\.io$/.test(location.hostname) || /[?&]net=1\b/.test(location.search);
  if (window.claude || !onPages || !CFG || !CFG.apiKey || !CFG.databaseURL) return;

  const V = '10.14.1', base = `https://www.gstatic.com/firebasejs/${V}/`;
  const boot = (async () => {
    const [{ initializeApp }, A, D] = await Promise.all([import(base + 'firebase-app.js'), import(base + 'firebase-auth.js'), import(base + 'firebase-database.js')]);
    const app = initializeApp(CFG), auth = A.getAuth(app), rdb = D.getDatabase(app);
    const cred = auth.currentUser ? { user: auth.currentUser } : await A.signInAnonymously(auth);
    return { D, rdb, uid: cred.user.uid };
  })();
  boot.catch(() => {});

  const clean = v => JSON.parse(JSON.stringify(v ?? null));            // undefined 제거
  const key = k => String(k).replace(/[.#$\[\]\/]/g, '_');               // RTDB 키에 못 쓰는 글자
  const NS = 's2_';                                                       // 저장 공간 세대 (바꾸면 꿈 보관소가 처음부터)
  const snapOf = obj => { const docs = Object.entries(obj || {}).map(([id, v]) => ({ id, data: () => v, exists: true })); return { docs, size: docs.length, empty: !docs.length }; };

  // ── db: 아티팩트 db 와 같은 모양 (collection / doc / add / set / get / where / orderBy / limit / onSnapshot) ──
  function query(F, name, q = { where: [], order: null, lim: 0 }){
    const ref = () => F.D.ref(F.rdb, 'db/' + NS + key(name));
    const apply = obj => { let rows = Object.entries(obj || {});
      for (const [f, op, val] of q.where) rows = rows.filter(([, v]) => { const x = v && v[f]; return op === '<=' ? x <= val : op === '<' ? x < val : op === '>=' ? x >= val : op === '>' ? x > val : op === '==' ? x === val : true; });
      if (q.order){ const [f, dir] = q.order; rows.sort((a, b) => ((a[1] && a[1][f]) > (b[1] && b[1][f]) ? 1 : -1) * (dir === 'desc' ? -1 : 1)); }
      if (q.lim) rows = rows.slice(0, q.lim);
      return snapOf(Object.fromEntries(rows)); };
    return {
      where: (f, op, val) => query(F, name, { ...q, where: [...q.where, [f, op, val]] }),
      orderBy: (f, dir = 'asc') => query(F, name, { ...q, order: [f, dir] }),
      limit: n => query(F, name, { ...q, lim: n }),
      get: async () => apply((await F.D.get(ref())).val()),
      onSnapshot(fn, err){ const off = F.D.onValue(ref(), s => fn(apply(s.val())), e => err && err(e)); return off; },
      add: async obj => { const r = F.D.push(ref()); await F.D.set(r, clean(obj)); return { id: r.key }; },
      doc: id => { const r = () => F.D.ref(F.rdb, 'db/' + NS + key(name) + '/' + key(id));
        return { id, get: async () => { const s = await F.D.get(r()); return { id, exists: s.exists(), data: () => s.val() }; },
          set: async obj => F.D.set(r(), clean(obj)), update: async obj => F.D.update(r(), clean(obj)), delete: async () => F.D.remove(r()) }; }
    };
  }
  const dbNS = F => Object.freeze({ collection: n => query(F, n), doc: p => { const i = p.lastIndexOf('/'); return query(F, p.slice(0, i)).doc(p.slice(i + 1)); } });

  // ── room: 지금 함께 있는 사람들 (presence) + 순간 신호 (emit / on) ──
  function roomNS(F){
    const conn = Math.random().toString(36).slice(2, 10), pRef = F.D.ref(F.rdb, 'room/presence/' + conn), t0 = Date.now();
    let mine = null, joined = false;
    const join = () => { if (joined) return; joined = true; F.D.onDisconnect(pRef).remove(); };
    return Object.freeze({
      presence: async patch => { join(); mine = { ...(mine || {}), ...clean(patch) }; await F.D.set(pRef, { s: mine, uid: F.uid, at: F.D.serverTimestamp() }); },
      onPeers(fn){ return F.D.onValue(F.D.ref(F.rdb, 'room/presence'), s => { const v = s.val() || {};
        fn({ peers: Object.entries(v).filter(([, p]) => p && p.s).map(([id, p]) => ({ id, isMe: id === conn, kind: 'viewer', presence: p.s })) }); }); },
      emit: async (topic, data) => { const r = F.D.push(F.D.ref(F.rdb, 'room/ev/' + key(topic))); await F.D.set(r, { d: clean(data), from: conn, at: Date.now() });
        setTimeout(() => F.D.remove(r).catch(() => {}), 20000); },
      on(topic, fn){ const q = F.D.query(F.D.ref(F.rdb, 'room/ev/' + key(topic)), F.D.orderByChild('at'), F.D.startAt(t0));
        return F.D.onChildAdded(q, s => { const v = s.val(); if (v) fn({ data: v.d, isMe: v.from === conn, sameTab: v.from === conn }); }); }
    });
  }

  const userNS = F => Object.freeze({ id: async () => F.uid, can: async () => true });
  const cache = {};
  window.claude = Object.freeze({ use: name => cache[name] || (cache[name] = boot.then(F =>
    name === 'db' ? dbNS(F) : name === 'room' ? roomNS(F) : name === 'user' ? userNS(F) : null).catch(() => null)) });
})();
