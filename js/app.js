/* UI: playback, editor (drag players, draw arrows/zones), save/load, PNG + video export. */
(function () {
  const { W, H } = PB;
  const STORE = 'playbook-engine-v1';
  const canvas = document.getElementById('stage');
  const ctx = canvas.getContext('2d');
  canvas.width = W; canvas.height = H;

  const clone = o => JSON.parse(JSON.stringify(o));
  const $ = id => document.getElementById(id);
  const r1 = v => Math.round(v * 10) / 10;
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // Examples register themselves in scenes/*.js; each one autosaves under its own key.
  // Bumping an example's `version` in its file replaces the saved copy with the file.
  // The coach's own phases («Οι φάσεις μου») live only in this browser: an index plus one saved copy each.
  const EXAMPLES = window.SCENES || [];
  const CUR_KEY = STORE + ':current', MY_KEY = STORE + ':my-scenes', NEW_KEY = STORE + ':new-defaults', WELCOME_KEY = STORE + ':welcomed';
  let mine = (() => { try { return JSON.parse(localStorage.getItem(MY_KEY)) || []; } catch (e) { return []; } })();
  const writeMine = () => { try { localStorage.setItem(MY_KEY, JSON.stringify(mine)); } catch (e) {} };
  const allScenes = () => [...mine.map(m => ({ key: m.key, name: m.name, user: true })), ...EXAMPLES];
  let sceneKey = localStorage.getItem(CUR_KEY);
  if (!allScenes().some(s => s.key === sceneKey)) sceneKey = allScenes().length ? allScenes()[0].key : null;
  const sceneDef = () => allScenes().find(s => s.key === sceneKey);
  // no phase at all yet (first visit, or the last one was deleted): a welcome screen, nothing to edit
  const isEmpty = () => !sceneDef();
  const storeKey = () => STORE + ':' + sceneKey;
  function load() {
    if (isEmpty()) return null;
    try {
      const s = localStorage.getItem(storeKey()); if (!s) return null;
      const o = JSON.parse(s), d = sceneDef();
      return d.user || o.base === d.version ? o.data : null;
    } catch (e) { return null; }
  }
  function save() {
    const d = sceneDef(); if (!d) return;
    try { localStorage.setItem(storeKey(), JSON.stringify({ base: d.user ? 'user' : d.version, data: pb })); }
    catch (e) { toast('Γέμισε η μνήμη του browser: κράτα .json και σβήσε παλιές φάσεις'); }
  }

  // a light team colour gets dark numbers and outline, a dark one white
  function teamStyle(color) {
    const n = parseInt(String(color).slice(1), 16) || 0, lum = 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
    const ink = lum > 160 ? '#1b1b1b' : '#ffffff';
    return { color, stroke: ink, text: ink };
  }
  const blankScene = () => buildScene({ title: 'Νέα φάση', homeName: '', awayName: '', homeColor: '#13a052', awayColor: '#c8102e', homeForm: 'none', awayForm: 'none', brand: '' });
  const plain = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
  function buildScene(o) {
    const home = o.homeName.trim() || 'Ομάδα μας', away = o.awayName.trim() || 'Αντίπαλος', title = o.title.trim() || 'Νέα φάση';
    const players = [], positions = {};
    window.formationPositions(o.homeForm).forEach(({ label, pos }) => { const id = 'h' + label; players.push({ id, team: 'home', label, name: '' }); positions[id] = pos; });
    // the opponent mirrors: attacks left, in its own half
    window.formationPositions(o.awayForm).forEach(({ label, pos }) => { const id = 'a' + label; players.push({ id, team: 'away', label, name: '' }); positions[id] = [105 - pos[0], 68 - pos[1]]; });
    return {
      title, subtitle: `${home} – ${away}`, brand: o.brand.trim(), holdScale: 0.6,
      teams: { home: { name: home, ...teamStyle(o.homeColor) }, away: { name: away, ...teamStyle(o.awayColor) } },
      card: { show: true, duration: 4, number: '', kicker: plain(`${home} – ${away}`), title, text: '' },
      players,
      steps: [{ caption: '', camera: 'full', hold: 3, ball: positions.h1 ? 'h1' : [52.5, 34], positions, arrows: [], zones: [] }]
    };
  }

  function welcomeScene() {
    const s = blankScene();
    s.title = ''; s.subtitle = '';
    s.card = { show: true, teams: false, duration: 4, kicker: 'PLAYBOOK', title: 'Φτιάξε την πρώτη σου φάση',
      text: 'Πάτα «＋ Νέα» για ομάδες και σχηματισμούς, ή άνοιξε μια φάση από αρχείο .json (☰ → Αρχείο).' };
    return s;
  }
  function freshPb() {
    const d = sceneDef();
    return load() || (!d ? welcomeScene() : d.user ? blankScene() : clone(d.data));
  }
  let pb = freshPb();
  // a saved copy from before the intro card existed gets the scene's card, keeping the user's edits
  function ensureCard() {
    const d = sceneDef();
    if (!d || d.user) return;
    if (!pb.card && d.data.card) pb.card = clone(d.data.card);
    // likewise the pause setting, for saved copies made before it existed
    if (pb.holdScale === undefined && d.data.holdScale !== undefined) pb.holdScale = d.data.holdScale;
  }
  ensureCard();
  let res, tl;
  function recompute() { res = PB.resolve(pb); tl = PB.timeline(pb); }
  recompute();

  const st = { mode: 'play', t: 0, playing: false, speed: 1, loop: false, step: 0, tool: 'move', sel: null, drag: null, draft: null, recording: null };
  const history = [];
  function snapshot() { return JSON.stringify(pb); }
  function pushHistory(snap) { history.push(snap); if (history.length > 200) history.shift(); }
  function mutate(fn, opts) {
    pushHistory(snapshot());
    fn();
    afterChange(opts);
  }
  function afterChange(opts) {
    recompute(); save(); markEdited();
    if (!opts || opts.panel !== false) refreshPanel(); else refreshAttention();
  }
  function undo() {
    if (!history.length) return toast('Τίποτα για αναίρεση');
    pb = JSON.parse(history.pop());
    st.step = Math.min(st.step, pb.steps.length - 1); st.sel = null;
    afterChange();
  }

  function toast(msg) {
    const t = $('toast'); t.textContent = msg; t.classList.add('show');
    // longer messages stay up longer, so they can be read
    clearTimeout(toast._h); toast._h = setTimeout(() => t.classList.remove('show'), Math.max(1800, msg.length * 55));
  }

  /* ---------------- frames ---------------- */
  function editFrame() { return PB.computeFrame(pb, res, st.step, 1, 1, 1); }
  function currentFrame() {
    if (st.mode === 'edit') return editFrame();
    // standing still at the very start: show the intro card fully drawn, not its empty first frame
    const t = !st.playing && st.t === 0 && tl.card ? Math.max(0, Math.min(2.5, tl.card - 0.7)) : st.t;
    return PB.frameAt(pb, res, tl, Math.min(t, tl.total - 1e-6));
  }

  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (isEmpty()) { st.t = 0; st.playing = false; }   // the welcome card stays put
    if (st.mode === 'play' && st.playing) {
      st.t += dt * (st.recording ? 1 : st.speed);
      if (st.t >= tl.total) {
        if (st.loop && !st.recording) st.t = 0;
        else { st.t = tl.total; st.playing = false; onPlayEnd(); }
      }
    }
    const f = currentFrame();
    PB.render(ctx, pb, f, st.mode === 'edit'
      ? { time: now / 1000, sel: st.sel, ghosts: true, draft: st.draft }
      : { time: now / 1000 });
    updateBar(f);
    requestAnimationFrame(loop);
  }

  function updateBar(f) {
    $('btnPlay').textContent = st.playing ? '❚❚' : '▶';
    if (st.mode === 'play') {
      if (document.activeElement !== $('scrub')) $('scrub').value = Math.round((st.t / tl.total) * 1000);
      $('stepLabel').textContent = `${f.card ? 'Εισαγωγή' : `Βήμα ${f.i + 1}/${pb.steps.length}`} · ${st.t.toFixed(1)}s`;
    } else {
      $('stepLabel').textContent = `Βήμα ${st.step + 1}/${pb.steps.length}`;
    }
  }

  /* ---------------- mode / transport ---------------- */
  function setMode(m) {
    if (st.recording) return;
    if (m === st.mode) return;
    if (m === 'edit' && isEmpty()) return openNew();
    if (m === 'edit') { st.step = currentFrame().i; st.playing = false; }
    else { st.t = tl.steps[st.step].start; st.sel = null; st.draft = null; }
    st.mode = m;
    document.body.classList.toggle('edit', m === 'edit');
    document.body.classList.toggle('play', m === 'play');
    $('scrub').disabled = m === 'edit';
    refreshPanel();
  }
  function gotoStep(i) {
    i = Math.max(0, Math.min(pb.steps.length - 1, i));
    if (st.mode === 'edit') { st.step = i; st.sel = null; refreshPanel(); }
    else { st.t = tl.steps[i].start; }
  }
  document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => setMode(b.dataset.mode));
  $('btnPlay').onclick = () => {
    if (st.recording) return;
    if (isEmpty()) return openNew();
    if (st.mode === 'edit') setMode('play');
    if (st.t >= tl.total - 0.01) st.t = 0;
    st.playing = !st.playing;
  };
  $('btnRestart').onclick = () => { if (st.recording) return; if (st.mode === 'edit') gotoStep(0); else { st.t = 0; } };
  $('btnPrev').onclick = () => {
    if (st.recording) return;
    if (st.mode === 'edit') return gotoStep(st.step - 1);
    const f = currentFrame();
    const into = st.t - tl.steps[f.i].start;
    gotoStep(into > 0.6 ? f.i : f.i - 1);
  };
  $('btnNext').onclick = () => { if (st.recording) return; gotoStep((st.mode === 'edit' ? st.step : currentFrame().i) + 1); };
  $('scrub').oninput = e => { if (st.recording) return; st.t = (e.target.value / 1000) * tl.total; };
  $('speed').onchange = e => st.speed = parseFloat(e.target.value);
  $('loop').onchange = e => st.loop = e.target.checked;

  /* ---------------- canvas interaction (edit mode) ---------------- */
  function pointer(e) {
    const r = canvas.getBoundingClientRect();
    const sx = (e.clientX - r.left) * W / r.width, sy = (e.clientY - r.top) * H / r.height;
    const f = editFrame(), v = PB.view(f.camera);
    const w = v.toW(sx, sy);
    return { sx, sy, w: [r1(w[0]), r1(w[1])], v, f };
  }
  function hitPlayerAt(positions, P, extra = 6) {
    const rad = PB.playerRadius(P.v) + extra;
    let best = null, bd = Infinity;
    for (const p of pb.players) {
      const q = positions[p.id]; if (!q) continue;
      const [x, y] = P.v.toS(q[0], q[1]); const d = Math.hypot(x - P.sx, y - P.sy);
      if (d < rad && d < bd) { bd = d; best = p.id; }
    }
    return best;
  }
  function hitBall(P) {
    if (!P.f.ball) return false;
    const [x, y] = P.v.toS(P.f.ball[0], P.f.ball[1]);
    return Math.hypot(x - P.sx, y - P.sy) < 18;
  }
  function hitArrow(P) {
    const arrows = P.f.step.arrows || [];
    const tol = 14 / P.v.s;
    for (let k = arrows.length - 1; k >= 0; k--) {
      const pts = PB.arrowPolyline(arrows[k], PB.arrowGeom(arrows[k], P.f.prev, P.f.cur), 1);
      if (pts && pts.some(q => Math.hypot(q[0] - P.w[0], q[1] - P.w[1]) < tol)) return k;
    }
    return -1;
  }
  function hitZone(P) {
    const zones = P.f.step.zones || [];
    for (let k = zones.length - 1; k >= 0; k--) {
      const z = zones[k];
      const x0 = Math.min(z.x, z.x + z.w), y0 = Math.min(z.y, z.y + z.h);
      if (P.w[0] >= x0 && P.w[0] <= x0 + Math.abs(z.w) && P.w[1] >= y0 && P.w[1] <= y0 + Math.abs(z.h)) return k;
    }
    return -1;
  }
  const curStep = () => pb.steps[st.step];

  // Pointer events: same code for mouse, finger and stylus. A finger gets a bigger hit area.
  let touchExtra = 6, activePointer = null, lastTap = { t: 0, id: null };
  canvas.addEventListener('pointerdown', e => {
    if (st.mode !== 'edit' || e.button !== 0 || activePointer !== null) return;
    activePointer = e.pointerId;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    touchExtra = e.pointerType === 'mouse' ? 6 : 18;
    const P = pointer(e);
    const step = curStep();
    // double tap on a player (touch has no reliable dblclick) = give them the ball
    if (e.pointerType !== 'mouse') {
      const tapId = hitPlayerAt(P.f.positions, P, touchExtra);
      const now = performance.now();
      if (tapId && tapId === lastTap.id && now - lastTap.t < 350) {
        lastTap = { t: 0, id: null };
        mutate(() => { step.ball = tapId; }); toast('Η μπάλα δόθηκε στον παίκτη');
        return;
      }
      lastTap = { t: now, id: tapId };
    }
    if (st.tool === 'move') {
      if (hitBall(P)) { st.drag = { kind: 'ball', before: snapshot(), moved: false }; return; }
      const pid = hitPlayerAt(P.f.positions, P, touchExtra);
      if (pid) { st.sel = { kind: 'player', id: pid }; st.drag = { kind: 'player', id: pid, before: snapshot(), moved: false }; refreshPanel(); return; }
      const ak = hitArrow(P);
      if (ak >= 0) { st.sel = { kind: 'arrow', idx: ak }; refreshPanel(); return; }
      const zk = hitZone(P);
      if (zk >= 0) { st.sel = { kind: 'zone', idx: zk }; refreshPanel(); return; }
      st.sel = null; refreshPanel();
    } else if (st.tool === 'erase') {
      const ak = hitArrow(P);
      if (ak >= 0) return mutate(() => step.arrows.splice(ak, 1));
      const zk = hitZone(P);
      if (zk >= 0) return mutate(() => step.zones.splice(zk, 1));
    } else if (st.tool === 'zone' || st.tool === 'camera') {
      const cam = st.tool === 'camera';
      st.draft = { kind: 'zone', camera: cam, start: P.w, zone: { shape: 'rect', x: P.w[0], y: P.w[1], w: 0, h: 0, label: cam ? 'Ζουμ' : '', color: cam ? '#6fd6ff' : '#ffcf3f' } };
    } else {
      // arrow tools: snap start to a player (where they stood before this step, or where they are now)
      const fromId = (st.step > 0 && hitPlayerAt(P.f.prev.positions, P, touchExtra)) || hitPlayerAt(P.f.positions, P, touchExtra);
      const start = fromId ? (P.f.prev.positions[fromId] || P.f.positions[fromId]) : P.w;
      st.draft = { kind: 'arrow', fromId, arrow: { type: st.tool, from: start.slice(), to: start.slice() } };
    }
  });

  window.addEventListener('pointermove', e => {
    if (st.mode !== 'edit' || e.pointerId !== activePointer) return;
    if (!st.drag && !st.draft) return;
    const P = pointer(e);
    const step = curStep();
    if (st.drag) {
      if (!st.drag.moved) { pushHistory(st.drag.before); st.drag.moved = true; }
      if (st.drag.kind === 'player') {
        step.positions = step.positions || {};
        step.positions[st.drag.id] = P.w;
      } else {
        step.ball = P.w;
      }
      recompute();
    } else if (st.draft.kind === 'zone') {
      const z = st.draft.zone; z.w = r1(P.w[0] - st.draft.start[0]); z.h = r1(P.w[1] - st.draft.start[1]);
    } else {
      st.draft.arrow.to = P.w;
    }
  });

  window.addEventListener('pointercancel', e => {
    if (e.pointerId !== activePointer) return;
    activePointer = null; st.draft = null;
    if (st.drag) { const d = st.drag; st.drag = null; if (d.moved) afterChange(); }
  });
  window.addEventListener('pointerup', e => {
    if (e.pointerId !== activePointer) return;
    activePointer = null;
    if (st.mode !== 'edit') return;
    const step = curStep();
    if (st.drag) {
      const d = st.drag; st.drag = null;
      if (d.kind === 'ball' && d.moved) {
        const P = pointer(e);
        const pid = hitPlayerAt(PB.computeFrame(pb, res, st.step, 1, 1, 1).positions, P, touchExtra + 8);
        if (pid) step.ball = pid;
      }
      if (d.moved) afterChange();
      return;
    }
    if (!st.draft) return;
    const dr = st.draft; st.draft = null;
    const P = pointer(e);
    if (dr.kind === 'zone' && dr.camera) {
      // «⛶ Ζουμ»: the drawn rectangle becomes this step's camera (and the next steps', until one changes it)
      const z = dr.zone;
      if (Math.abs(z.w) < 8 || Math.abs(z.h) < 5) return toast('Σύρε ένα μεγαλύτερο ορθογώνιο');
      mutate(() => { step.camera = { x: Math.min(z.x, z.x + z.w), y: Math.min(z.y, z.y + z.h), w: Math.abs(z.w), h: Math.abs(z.h) }; });
      setTool('move');
      toast('Ζουμ σε αυτό το βήμα · επαναφορά: Κάμερα → Ολόκληρο γήπεδο');
      return;
    }
    if (dr.kind === 'zone') {
      const z = dr.zone;
      if (Math.abs(z.w) < 1.5 || Math.abs(z.h) < 1.5) return;
      const nz = { shape: 'rect', x: Math.min(z.x, z.x + z.w), y: Math.min(z.y, z.y + z.h), w: Math.abs(z.w), h: Math.abs(z.h), label: '', color: '#ffcf3f' };
      mutate(() => { step.zones = step.zones || []; step.zones.push(nz); st.sel = { kind: 'zone', idx: step.zones.length - 1 }; });
      return;
    }
    const ar = dr.arrow;
    if (Math.hypot(ar.to[0] - ar.from[0], ar.to[1] - ar.from[1]) < 1.2) return;
    mutate(() => {
      step.arrows = step.arrows || [];
      step.positions = step.positions || {};
      const toId = hitPlayerAt(P.f.positions, P, touchExtra);
      let na;
      if (ar.type === 'pass') {
        na = { type: 'pass', from: dr.fromId || ar.from, to: toId && toId !== dr.fromId ? toId : ar.to };
        step.ball = typeof na.to === 'string' ? na.to : na.to.slice();
      } else if (dr.fromId) {
        // drawing a run from a player moves that player to the arrow's end in this step
        step.positions[dr.fromId] = ar.to.slice();
        step.arrows = step.arrows.filter(a => !(a.type !== 'pass' && a.from === dr.fromId && a.to === dr.fromId));
        na = { type: ar.type, from: dr.fromId, to: dr.fromId };
        if (ar.type === 'dribble') step.ball = dr.fromId;
      } else {
        na = { type: ar.type, from: ar.from, to: ar.to };
      }
      step.arrows.push(na);
      st.sel = { kind: 'arrow', idx: step.arrows.length - 1 };
    });
  });

  canvas.addEventListener('dblclick', e => {
    if (st.mode !== 'edit') return;
    const P = pointer(e);
    const pid = hitPlayerAt(P.f.positions, P);
    if (pid) mutate(() => { curStep().ball = pid; }), toast('Η μπάλα δόθηκε στον παίκτη');
  });

  window.addEventListener('keydown', e => {
    const tag = (document.activeElement && document.activeElement.tagName) || '';
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); if (st.mode === 'edit') undo(); return; }
    if (e.key === ' ') { e.preventDefault(); $('btnPlay').click(); }
    else if (e.key === 'ArrowLeft') $('btnPrev').click();
    else if (e.key === 'ArrowRight') $('btnNext').click();
    else if ((e.key === 'Delete' || e.key === 'Backspace') && st.mode === 'edit' && st.sel) { e.preventDefault(); deleteSelection(); }
    else if (st.mode === 'edit') {
      const map = { v: 'move', p: 'pass', r: 'run', d: 'dribble', z: 'zone', e: 'erase', c: 'camera' };
      if (map[e.key.toLowerCase()]) setTool(map[e.key.toLowerCase()]);
    }
  });

  function deleteSelection() {
    const s = st.sel, step = curStep();
    if (!s) return;
    if (s.kind === 'arrow') mutate(() => step.arrows.splice(s.idx, 1));
    else if (s.kind === 'zone') mutate(() => step.zones.splice(s.idx, 1));
    else if (s.kind === 'player') {
      if (!confirm('Διαγραφή παίκτη από όλη τη φάση;')) return;
      mutate(() => {
        pb.players = pb.players.filter(p => p.id !== s.id);
        for (const stp of pb.steps) {
          if (stp.positions) delete stp.positions[s.id];
          if (stp.ball === s.id) stp.ball = null;
          stp.arrows = (stp.arrows || []).filter(a => a.from !== s.id && a.to !== s.id);
        }
      });
    }
    st.sel = null; refreshPanel();
  }

  function setTool(t) {
    st.tool = t; st.draft = null;
    document.body.className = document.body.className.replace(/\btool-\w+/g, '').trim() + ' tool-' + t;
    refreshPanel();
  }

  /* ---------------- steps ---------------- */
  function addStep() {
    mutate(() => {
      pb.steps.splice(st.step + 1, 0, { caption: '', duration: 1.6, hold: 2.5, positions: {}, arrows: [], zones: [] });
      st.step++; st.sel = null;
    });
  }
  function deleteStep() {
    if (pb.steps.length < 2) return toast('Χρειάζεται τουλάχιστον ένα βήμα');
    if (!confirm(`Διαγραφή βήματος ${st.step + 1};`)) return;
    mutate(() => {
      const i = st.step, gone = pb.steps[i], next = pb.steps[i + 1];
      if (next) {
        // keep the following step's picture unchanged
        next.positions = Object.assign({}, gone.positions || {}, next.positions || {});
        if (next.ball === undefined || next.ball === null) next.ball = gone.ball;
        if (!next.camera) next.camera = gone.camera;
      }
      pb.steps.splice(i, 1);
      st.step = Math.max(0, Math.min(i, pb.steps.length - 1)); st.sel = null;
    });
  }

  /* ---------------- players ---------------- */
  function addPlayer(team) {
    mutate(() => {
      let n = 1; while (pb.players.some(p => p.id === team + '_' + n)) n++;
      const id = team + '_' + n;
      pb.players.push({ id, team, label: '', name: '' });
      const at = team === 'home' ? [50, 34] : [60, 34];
      pb.steps[0].positions = pb.steps[0].positions || {};
      pb.steps[0].positions[id] = at.slice();
      st.sel = { kind: 'player', id };
    });
  }

  /* ---------------- export ---------------- */
  function download(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  const slug = () => (pb.title || 'playbook').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'playbook';

  function switchScene(key, opts) {
    if (st.recording || key === sceneKey) return;
    if (!opts || !opts.noSave) save();
    sceneKey = key;
    if (key) localStorage.setItem(CUR_KEY, key); else localStorage.removeItem(CUR_KEY);
    sceneSel.value = key || '';
    pb = freshPb();
    ensureCard();
    history.length = 0;
    Object.assign(st, { t: 0, step: 0, sel: null, playing: false, drag: null, draft: null });
    recompute();
    if (isEmpty()) setMode('play');
    refreshPanel();
  }
  const sceneSel = $('sceneSel');
  function fillSceneSel() {
    const opt = s => `<option value="${esc(s.key)}">${esc(s.name)}</option>`;
    sceneSel.innerHTML = (isEmpty() ? '<option value="">— Καμία φάση ακόμα —</option>' : '') +
      (mine.length ? `<optgroup label="Οι φάσεις μου">${mine.map(opt).join('')}</optgroup>` : '') +
      (EXAMPLES.length ? `<optgroup label="Παραδείγματα">${EXAMPLES.map(opt).join('')}</optgroup>` : '');
    sceneSel.value = sceneKey || '';
  }
  fillSceneSel();
  sceneSel.onchange = e => { switchScene(e.target.value); e.target.blur(); };

  /* ---------------- the coach's own phases ---------------- */
  // Each entry of `mine` may carry savedAt (last edit) and backedUpAt (last .json download), both in ms.
  // They live only in the index, never in the phase file, so the .json format stays as it was.
  function storeMine(data, meta) {
    const key = 'my-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    try { localStorage.setItem(STORE + ':' + key, JSON.stringify({ base: 'user', data })); }
    catch (e) { alert('Δεν χωράει άλλη φάση στη μνήμη του browser. Κράτα .json από παλιές φάσεις και σβήσ\' τες.'); return null; }
    const now = Date.now(), m = { key, name: data.title || 'Φάση', savedAt: now };
    if (meta && meta.backedUp) m.backedUpAt = now;   // opened from a file: that file is the copy
    mine.unshift(m); writeMine();
    askPersist();
    return key;
  }
  function addMyScene(data, meta) {
    save();                       // keep the phase we are leaving
    const key = storeMine(data, meta); if (!key) return false;
    switchScene(key, { noSave: true });
    fillSceneSel();
    return true;
  }

  /* ---------------- keeping phases safe ---------------- */
  const myEntry = () => mine.find(m => m.key === sceneKey);
  const needsBackup = m => !!m && (!m.backedUpAt || (m.savedAt || 0) > m.backedUpAt);
  function markEdited() {
    const m = myEntry(); if (!m) return;
    m.savedAt = Date.now(); writeMine();
    askPersist();
  }
  function markBackedUp(entries) {
    const now = Date.now();
    entries.forEach(m => { m.backedUpAt = now; }); writeMine();
  }
  // Ask the browser to keep this site's storage instead of clearing it when space runs low
  // (Chrome decides silently, Firefox may ask once). Once per visit is enough.
  let persistAsked = false;
  function askPersist() {
    if (persistAsked) return; persistAsked = true;
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persisted().then(p => p || navigator.storage.persist()).catch(() => {}); } catch (e) {}
  }
  function readMine(m) {
    if (m.key === sceneKey) return pb;
    try { const o = JSON.parse(localStorage.getItem(STORE + ':' + m.key)); return o && o.data; } catch (e) { return null; }
  }
  // one file with all of «Οι φάσεις μου»: for a new phone, a new browser, or just peace of mind
  function saveAllJson() {
    save();
    const scenes = mine.map(readMine).filter(Boolean);
    if (!scenes.length) return toast('Δεν έχεις ακόμα δικές σου φάσεις');
    const file = { app: 'playbook-engine', kind: 'backup', version: 1, exportedAt: new Date().toISOString(), scenes };
    const day = new Date().toISOString().slice(0, 10);
    download(new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' }), `playbook-backup-${day}.json`);
    markBackedUp(mine); refreshPanel();
    toast(`Αντίγραφο ${scenes.length} φάσεων: φύλαξε το αρχείο κάπου ασφαλές`);
  }
  const fmtDate = ms => new Date(ms).toLocaleString('el-GR', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isInstalled = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  function backupNote() {
    const m = myEntry(); if (!m) return '';
    if (!needsBackup(m)) return `<div class="hint">✓ Υπάρχει αντίγραφο σε αρχείο (${fmtDate(m.backedUpAt)}).</div>`;
    const head = m.backedUpAt
      ? `<b>⚠ Έχεις αλλαγές μετά το τελευταίο αντίγραφο</b> (${fmtDate(m.backedUpAt)}).`
      : '<b>⚠ Αυτή η φάση δεν έχει αντίγραφο.</b> Υπάρχει μόνο σε αυτόν τον browser: αν καθαριστεί το ιστορικό ή αλλάξεις συσκευή, χάνεται.';
    return `<div class="hint warn">${head}<div class="row" style="margin:8px 0 0"><button data-act="saveJson">💾 Κράτα αντίγραφο τώρα</button></div></div>`;
  }
  function refreshAttention() {
    $('btnPanel').classList.toggle('attn', needsBackup(myEntry()));
  }
  function renameMine(name) {
    const m = mine.find(q => q.key === sceneKey); if (!m) return;
    m.name = name.trim() || 'Φάση'; writeMine();
    const o = [...sceneSel.options].find(q => q.value === sceneKey); if (o) o.textContent = m.name;
  }
  function duplicateScene() {
    const copy = clone(pb);
    copy.title = (pb.title || 'Φάση') + ' (αντίγραφο)';
    if (addMyScene(copy)) toast('Έγινε αντίγραφο στις «Οι φάσεις μου»');
  }
  function deleteScene() {
    const d = sceneDef(); if (!d.user) return;
    if (!confirm(`Διαγραφή της φάσης «${d.name}»;\nΔεν αναιρείται. Αν τη χρειάζεσαι, κράτα πρώτα αντίγραφο .json.`)) return;
    localStorage.removeItem(storeKey());
    mine = mine.filter(m => m.key !== d.key); writeMine();
    const next = allScenes().length ? allScenes()[0].key : null;
    switchScene(next, { noSave: true });
    fillSceneSel();
    toast('Η φάση διαγράφηκε');
  }

  // «Νέα φάση»: τίτλος, ομάδες, σχηματισμοί → οι παίκτες στήνονται μόνοι τους
  const dlg = $('newDlg'), form = $('newForm'), field = n => form.elements.namedItem(n);
  function formationOptions(noneLabel) {
    const groups = {};
    for (const [k, f] of Object.entries(window.FORMATIONS)) if (f.lines) (groups[f.group] = groups[f.group] || []).push(k);
    return Object.entries(groups).map(([g, ks]) => `<optgroup label="${esc(g)}">${ks.map(k => `<option value="${esc(k)}">${esc(k)}</option>`).join('')}</optgroup>`).join('') +
      `<option value="none">${esc(noneLabel)}</option>`;
  }
  field('homeForm').innerHTML = formationOptions('Χωρίς παίκτες (τους βάζω ένα-ένα)');
  field('awayForm').innerHTML = formationOptions('Χωρίς αντίπαλο');
  function openNew() {
    if (st.recording) return;
    let d = {}; try { d = JSON.parse(localStorage.getItem(NEW_KEY)) || {}; } catch (e) {}
    form.reset();
    for (const n of ['homeName', 'homeColor', 'homeForm', 'awayName', 'awayColor', 'awayForm', 'brand']) if (d[n] !== undefined) field(n).value = d[n];
    if (!d.homeForm) { field('homeForm').value = '4-4-2'; field('awayForm').value = '4-4-2'; }
    setSheet(false);
    dlg.returnValue = '';   // Esc keeps the last value: without this, Esc after an earlier «Δημιουργία» would create a phase
    dlg.showModal();
    field('title').focus();
  }
  dlg.addEventListener('close', () => {
    if (dlg.returnValue !== 'ok') return;
    const o = Object.fromEntries(new FormData(form));
    const { title, ...remember } = o;
    try { localStorage.setItem(NEW_KEY, JSON.stringify(remember)); } catch (e) {}
    if (addMyScene(buildScene(o))) { setMode('edit'); toast('Στήσε τους παίκτες και πάτα «+ Νέο βήμα»'); }
  });
  $('btnNew').onclick = openNew;
  // «Άκυρο» is not a submit button, so Enter in the title field means «Δημιουργία»
  $('newCancel').onclick = () => dlg.close('cancel');

  function renderStatic(i) {
    const f = PB.computeFrame(pb, res, i, 1, 1, 1);
    PB.render(ctx, pb, f, { time: 0.4 });
  }
  function pngCurrent() {
    const f = currentFrame();
    PB.render(ctx, pb, f, { time: 0.4 });
    canvas.toBlob(b => download(b, `${slug()}-step-${String(f.i + 1).padStart(2, '0')}.png`), 'image/png');
  }
  async function pngAll() {
    if (tl.card) {
      const f = PB.frameAt(pb, res, tl, Math.min(2.5, tl.card - 0.7));
      PB.render(ctx, pb, f, { time: 0.4 });
      download(await new Promise(r => canvas.toBlob(r, 'image/png')), `${slug()}-step-00-intro.png`);
      await new Promise(r => setTimeout(r, 350));
    }
    for (let i = 0; i < pb.steps.length; i++) {
      renderStatic(i);
      const b = await new Promise(r => canvas.toBlob(r, 'image/png'));
      download(b, `${slug()}-step-${String(i + 1).padStart(2, '0')}.png`);
      await new Promise(r => setTimeout(r, 350));
    }
    toast(`Κατέβηκαν ${pb.steps.length} εικόνες`);
  }
  function pickMime() {
    const c = ['video/mp4;codecs=avc1.640028', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
    return c.find(m => window.MediaRecorder && MediaRecorder.isTypeSupported(m));
  }
  function recordVideo() {
    const mime = pickMime();
    if (!mime) return alert('Ο browser δεν υποστηρίζει εγγραφή βίντεο. Δοκίμασε Chrome ή Edge.');
    if (st.mode === 'edit') setMode('play');
    // phones/tablets: 30 fps keeps the recording smooth on weaker hardware
    const stream = canvas.captureStream(matchMedia('(pointer: coarse)').matches ? 30 : 60);
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 16e6 });
    const chunks = [];
    rec.ondataavailable = e => e.data.size && chunks.push(e.data);
    rec.onstop = () => {
      const ext = mime.startsWith('video/mp4') ? 'mp4' : 'webm';
      download(new Blob(chunks, { type: mime.split(';')[0] }), `${slug()}.${ext}`);
      st.recording = null; refreshPanel(); toast('Το βίντεο κατέβηκε');
    };
    st.recording = rec; st.t = 0; st.playing = true;
    rec.start(250);
    refreshPanel();
  }
  function onPlayEnd() {
    if (st.recording) { const rec = st.recording; setTimeout(() => rec.state !== 'inactive' && rec.stop(), 700); }
  }
  function saveJson() {
    download(new Blob([JSON.stringify(pb, null, 2)], { type: 'application/json' }), `${slug()}.json`);
    const m = myEntry();
    if (m) { markBackedUp([m]); refreshPanel(); }
  }
  const isPhase = d => !!(d && d.players && d.steps && d.teams);
  // a backup made with «Αντίγραφο όλων»: every phase not already here comes back; nothing here is overwritten
  function restoreBackup(list) {
    const have = new Set(mine.map(readMine).filter(Boolean).map(d => JSON.stringify(d)));
    const fresh = list.filter(d => isPhase(d) && !have.has(JSON.stringify(d)));
    if (!fresh.length) return toast('Όλες οι φάσεις του αρχείου υπάρχουν ήδη εδώ');
    save();
    let first = null;
    for (const d of fresh.slice().reverse()) {      // reversed, so the list keeps the backup's order
      if (!d.title) d.title = 'Φάση';
      const key = storeMine(d, { backedUp: true }); if (!key) break;
      first = key;
    }
    if (first) { switchScene(first, { noSave: true }); fillSceneSel(); }
    const skipped = list.length - fresh.length;
    toast(`Επανήλθαν ${fresh.length} φάσεις στις «Οι φάσεις μου»` + (skipped ? ` (${skipped} υπήρχαν ήδη)` : ''));
  }
  $('fileIn').onchange = e => {
    const file = e.target.files[0]; if (!file) return;
    file.text().then(txt => {
      try {
        let data = JSON.parse(txt);
        if (data && data.kind === 'backup' && Array.isArray(data.scenes)) return restoreBackup(data.scenes);
        if (data && data.data && data.data.steps) data = data.data;   // also accept a saved-copy wrapper
        if (!isPhase(data)) throw new Error('δεν είναι αρχείο φάσης του Playbook');
        if (!data.title) data.title = file.name.replace(/\.json$/i, '');
        // an opened file becomes a new phase of mine: nothing already here gets overwritten.
        // The file itself is a copy, so the phase starts out backed up.
        if (addMyScene(data, { backedUp: true })) toast('Προστέθηκε στις «Οι φάσεις μου»: ' + data.title);
      } catch (err) { alert('Μη έγκυρο αρχείο: ' + err.message); }
    });
    e.target.value = '';
  };

  /* ---------------- side panel ---------------- */
  const ARROW_NAMES = { pass: 'Πάσα', run: 'Κίνηση', dribble: 'Ντρίμπλα' };
  const pname = id => {
    if (typeof id !== 'string') return '•';
    const p = pb.players.find(q => q.id === id);
    return p ? (p.name || p.label || p.id) : id;
  };

  function playPanel() {
    const install = installPrompt ? '<button data-act="install">⤓ Εγκατάσταση εφαρμογής</button>' : '';
    if (isEmpty()) return `
      <h3>Καλώς ήρθες</h3>
      <div class="hint">Εδώ φτιάχνεις τακτικές φάσεις βήμα-βήμα και τις βγάζεις σε βίντεο ή εικόνες.<br><br>
        <b>1.</b> «＋ Νέα φάση»: τίτλος, ομάδες, χρώματα, σχηματισμοί.<br>
        <b>2.</b> Στήνεις τους παίκτες και ζωγραφίζεις πάσες, κινήσεις, ντρίμπλες, ένα βήμα τη φορά.<br>
        <b>3.</b> «▶ Αναπαραγωγή» και «🎬 Εγγραφή βίντεο».</div>
      <div class="stack" style="margin-top:10px">
        <button data-act="newScene">＋ Νέα φάση</button>
        <button data-act="loadJson">📂 Άνοιγμα φάσης από αρχείο (.json)</button>
        <button data-act="measure">📐 Μέτρηση θέσεων από βίντεο</button>
        ${install}
      </div>
      <div class="hint">Οι φάσεις σου αποθηκεύονται αυτόματα σε αυτή τη συσκευή. Για να στείλεις μια φάση σε άλλον, κατέβασέ τη σε .json.</div>`;
    const rec = st.recording, user = sceneDef().user;
    return `
      <h3>Φάση</h3>
      <div class="hint"><b>${esc(pb.title)}</b><br>${esc(pb.subtitle)}<br>${pb.steps.length} βήματα · ${tl.total.toFixed(1)}s</div>
      <div class="row" style="margin-top:8px">
        <button data-act="newScene">＋ Νέα φάση</button>
        <button data-act="dupScene" title="Αντίγραφο στις «Οι φάσεις μου»">⧉ Αντίγραφο</button>
        ${user ? '<button data-act="delScene" class="danger">🗑 Διαγραφή</button>' : ''}
      </div>
      ${user ? '' : !mine.length ? `<div class="hint"><b>Καλώς ήρθες!</b> Αυτή είναι μια έτοιμη φάση-παράδειγμα: πάτα <b>▶</b> για να τη δεις.<br><br>
        Για τη δική σου φάση πάτα <b>«＋ Νέα φάση»</b>: τίτλος, ομάδες, σχηματισμοί, και μετά ζωγραφίζεις πάσες και κινήσεις βήμα-βήμα.<br><br>
        Για να αλλάξεις το παράδειγμα, πάτα «⧉ Αντίγραφο».</div>`
        : '<div class="hint">Αυτό είναι παράδειγμα. Για να το κάνεις δικό σου, πάτα «⧉ Αντίγραφο».</div>'}
      ${backupNote()}
      <h3>Παύσεις ανάμεσα στις κινήσεις</h3>
      <div class="row"><select data-gf="holdScale">${[[1, 'Κανονικές (100%)'], [0.6, 'Μικρότερες (60%)'], [0.4, 'Σύντομες (40%)'], [0.25, 'Ελάχιστες (25%)']]
        .map(([v, n]) => `<option value="${v}" ${(pb.holdScale ?? 1) === v ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
      <div class="hint">Πόση ώρα μένουν ακίνητοι οι παίκτες μετά από κάθε κίνηση. Ισχύει και για το βίντεο. Οι λεζάντες θέλουν χρόνο για διάβασμα: στο «Ελάχιστες» κράτα τες σύντομες.</div>
      <h3>Εξαγωγή</h3>
      <div class="stack">
        <button data-act="video" ${rec ? 'disabled' : ''}>🎬 Εγγραφή βίντεο (1920×1080)</button>
        ${rec ? '<div class="rec">● Εγγραφή σε εξέλιξη — μην αλλάξεις καρτέλα και μην κλειδώσεις την οθόνη</div>' : ''}
        <button data-act="png" ${rec ? 'disabled' : ''}>🖼 PNG τρέχοντος καρέ</button>
        <button data-act="pngAll" ${rec ? 'disabled' : ''}>🗂 PNG όλων των βημάτων</button>
      </div>
      <h3>Αρχείο</h3>
      <div class="stack">
        <button data-act="saveJson">💾 Αποθήκευση φάσης (.json)</button>
        ${mine.length ? `<button data-act="saveAll">🗄 Αντίγραφο όλων των φάσεων μου (${mine.length})</button>` : ''}
        <button data-act="loadJson">📂 Άνοιγμα φάσης ή αντιγράφου από αρχείο (.json)</button>
        ${user ? '' : '<button data-act="reset" class="danger">↺ Επαναφορά παραδείγματος στην αρχική</button>'}
      </div>
      <div class="hint">Οι φάσεις σου αποθηκεύονται αυτόματα μόνο σε αυτή τη συσκευή. Με το .json κρατάς αντίγραφο ή τη στέλνεις σε άλλον προπονητή: εκείνος την ανοίγει με «Άνοιγμα από αρχείο».<br><br>
        Το «Αντίγραφο όλων» βγάζει όλες τις φάσεις σου σε ένα αρχείο. Σε νέο κινητό ή υπολογιστή, το ανοίγεις με «Άνοιγμα από αρχείο» και επανέρχονται όλες.</div>
      ${isIOS && !isInstalled ? '<div class="hint warn"><b>iPhone / iPad:</b> πρόσθεσε την εφαρμογή στην αρχική οθόνη (Κοινοποίηση → «Προσθήκη στην οθόνη Αφετηρίας»). Αλλιώς το Safari μπορεί να σβήσει τις φάσεις σου αν δεν ανοίξεις την εφαρμογή για μερικές μέρες.</div>' : ''}
      <h3>Εργαλεία</h3>
      <div class="stack">
        <button data-act="measure">📐 Μέτρηση θέσεων από βίντεο</button>
        ${install}
      </div>
      <h3>Συντομεύσεις</h3>
      <div class="hint">Space: play/pause · ← →: βήματα<br>Σε κινητό/tablet: διπλό άγγιγμα σε παίκτη = του δίνεις τη μπάλα.</div>`;
  }

  function editPanel() {
    const step = curStep();
    const preset = typeof step.camera === 'string' && PB.CAMERAS[step.camera] && !PB.CAMERAS[step.camera].hidden;
    const camKey = preset ? step.camera : (step.camera ? 'custom' : '');
    const camOpts = [['', '— όπως το προηγούμενο —'], ...Object.entries(PB.CAMERAS).filter(([, c]) => !c.hidden).map(([k, c]) => [k, c.name])];
    if (camKey === 'custom') camOpts.push(['custom', 'Προσαρμοσμένη']);
    const tools = [['move', '✥ Μετακίνηση', 'V'], ['pass', '➝ Πάσα', 'P'], ['run', '⇢ Κίνηση', 'R'], ['dribble', '〰 Ντρίμπλα', 'D'], ['zone', '▭ Ζώνη', 'Z'], ['erase', '⌫ Σβήσιμο', 'E']];
    const sel = st.sel;
    let selHtml = '';
    if (sel && sel.kind === 'player') {
      const p = pb.players.find(q => q.id === sel.id);
      if (p) selHtml = `
        <h3>Παίκτης</h3>
        <div class="row"><label>Σήμα</label><input type="text" maxlength="4" data-pf="label" value="${esc(p.label)}" placeholder="π.χ. RB, 8"></div>
        <div class="row"><label>Όνομα</label><input type="text" data-pf="name" value="${esc(p.name)}" placeholder="π.χ. Silva"></div>
        <div class="row"><label>Ομάδα</label><select data-pf="team"><option value="home" ${p.team === 'home' ? 'selected' : ''}>${esc(pb.teams.home.name)}</option><option value="away" ${p.team === 'away' ? 'selected' : ''}>${esc(pb.teams.away.name)}</option></select></div>
        <div class="row"><label>Highlight</label><input type="checkbox" data-pf="highlight" ${p.highlight ? 'checked' : ''}> <span style="color:var(--mut)">χρυσό δαχτυλίδι</span></div>
        <div class="row"><button data-act="giveBall">⚽ Δώσε μπάλα</button><button data-act="delSel" class="danger">Διαγραφή</button></div>`;
    }
    const arrows = (step.arrows || []).map((a, k) => `
      <div class="item ${sel && sel.kind === 'arrow' && sel.idx === k ? 'sel' : ''}">
        <select data-af="type" data-idx="${k}" style="width:92px">${Object.entries(ARROW_NAMES).map(([t, n]) => `<option value="${t}" ${a.type === t ? 'selected' : ''}>${n}</option>`).join('')}</select>
        <span class="name" data-act="selArrow" data-idx="${k}">${esc(pname(a.from))} → ${esc(pname(a.to))}</span>
        <input type="range" min="-12" max="12" step="0.5" value="${a.curve || 0}" data-af="curve" data-idx="${k}" title="Καμπύλη">
        <button data-act="delArrow" data-idx="${k}" class="danger">×</button>
      </div>`).join('') || '<div class="hint">Κανένα βέλος. Διάλεξε Πάσα / Κίνηση / Ντρίμπλα και σύρε πάνω στο γήπεδο.</div>';
    const zones = (step.zones || []).map((z, k) => `
      <div class="item ${sel && sel.kind === 'zone' && sel.idx === k ? 'sel' : ''}">
        <input type="text" data-zf="label" data-idx="${k}" value="${esc(z.label)}" placeholder="Ετικέτα ζώνης">
        <select data-zf="shape" data-idx="${k}" style="width:74px"><option value="rect" ${z.shape !== 'ellipse' ? 'selected' : ''}>▭</option><option value="ellipse" ${z.shape === 'ellipse' ? 'selected' : ''}>◯</option></select>
        <input type="color" data-zf="color" data-idx="${k}" value="${z.color || '#ffcf3f'}">
        <button data-act="delZone" data-idx="${k}" class="danger">×</button>
      </div>`).join('');

    const start = pb.steps.length === 1 ? `
      <div class="hint" style="margin-bottom:12px"><b>Πώς φτιάχνεις τη φάση</b><br>
        1. Σύρε τους παίκτες στη θέση που ξεκινά η φάση. Διπλό κλικ (ή διπλό άγγιγμα) σε παίκτη = του δίνεις τη μπάλα.<br>
        2. Γράψε από κάτω τι συμβαίνει (λεζάντα).<br>
        3. Πάτα «+ Νέο βήμα μετά» και ζωγράφισε πάσες, κινήσεις, ντρίμπλες. Κάθε βήμα = μία κίνηση.<br>
        4. «▶ Αναπαραγωγή» για να το δεις, και ☰ → «Εγγραφή βίντεο».</div>` : '';
    return `${start}
      <h3>Βήματα</h3>
      <div class="chips">${pb.steps.map((_, i) => `<button data-act="goStep" data-idx="${i}" class="${i === st.step ? 'on' : ''}">${i + 1}</button>`).join('')}</div>
      <div class="row"><button data-act="addStep">+ Νέο βήμα μετά</button><button data-act="delStep" class="danger">Διαγραφή βήματος</button><button data-act="undo" title="Ctrl+Z">↶</button></div>

      <h3>Βήμα ${st.step + 1}</h3>
      <textarea data-sf="caption" placeholder="Τι συμβαίνει σε αυτό το βήμα (εμφανίζεται κάτω στο βίντεο)">${esc(step.caption)}</textarea>
      <div class="row" style="margin-top:8px"><label>Κάμερα</label><select data-sf="camera">${camOpts.map(([k, n]) => `<option value="${k}" ${k === camKey ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select><button data-act="tool" data-tool="camera" class="${st.tool === 'camera' ? 'on' : ''}" title="Σύρε ορθογώνιο πάνω στο γήπεδο (C)" style="white-space:nowrap">⛶ Ζουμ</button></div>
      ${st.tool === 'camera' ? '<div class="hint" style="margin-bottom:8px">Σύρε ένα ορθογώνιο γύρω από το κομμάτι του γηπέδου που θες να φαίνεται σε αυτό το βήμα.</div>' : ''}
      ${st.step > 0 ? `<div class="row"><label>Κίνηση (s)</label><input type="number" min="0.2" max="10" step="0.1" data-sf="duration" value="${step.duration ?? 1.6}"></div>` : ''}
      <div class="row"><label>Παύση (s)</label><input type="number" min="0" max="20" step="0.1" data-sf="hold" value="${step.hold ?? 2.5}"></div>
      ${st.step > 0 ? `<div class="row"><label>Ψηλή μπάλα</label><input type="checkbox" data-sf="ballLoft" ${step.ballLoft ? 'checked' : ''}> <span style="color:var(--mut)">σέντρα / μπαλιά στον αέρα</span></div>` : ''}

      <h3>Εργαλεία</h3>
      <div class="grid">${tools.map(([t, n, k]) => `<button data-act="tool" data-tool="${t}" class="${st.tool === t ? 'on' : ''}" title="${k}">${n}</button>`).join('')}</div>
      <div class="hint" style="margin-top:8px">
        <b>Μετακίνηση:</b> σύρε παίκτες/μπάλα. Διπλό κλικ σε παίκτη = του δίνεις τη μπάλα.<br>
        <b>Κίνηση/Ντρίμπλα:</b> σύρε από παίκτη προς τα πού πάει — μετακινείται αυτόματα.<br>
        <b>Πάσα:</b> σύρε από παίκτη σε παίκτη (ή σε κενό χώρο).<br>
        Τα διάφανα κυκλάκια δείχνουν πού ήταν οι παίκτες στο προηγούμενο βήμα.
      </div>

      <h3>Βέλη βήματος</h3>${arrows}
      ${zones ? `<h3>Ζώνες βήματος</h3>${zones}` : ''}
      ${selHtml}

      <h3>Παίκτες</h3>
      <div class="row"><button data-act="addHome">+ ${esc(pb.teams.home.name)}</button><button data-act="addAway">+ ${esc(pb.teams.away.name)}</button></div>

      <h3>Εισαγωγική κάρτα</h3>
      <div class="row"><label>Εμφάνιση</label><input type="checkbox" data-kf="show" ${pb.card && pb.card.show !== false ? 'checked' : ''}> <span style="color:var(--mut)">στην αρχή του βίντεο</span></div>
      <div class="row"><label>Επικεφαλίδα</label><input type="text" data-kf="kicker" value="${esc(pb.card?.kicker)}" placeholder="π.χ. ΟΜΑΔΑ Α – ΟΜΑΔΑ Β · 22:41"></div>
      <div class="row"><label>Τίτλος</label><textarea data-kf="title" style="min-height:58px" placeholder="Αλλαγή γραμμής = νέα γραμμή στην κάρτα">${esc(pb.card?.title)}</textarea></div>
      <div class="row"><label>Κείμενο</label><textarea data-kf="text" style="min-height:58px">${esc(pb.card?.text)}</textarea></div>
      <div class="row"><label>Διάρκεια (s)</label><input type="number" min="1" max="15" step="0.5" data-kf="duration" value="${pb.card?.duration ?? 4}"></div>

      <h3>Γενικά</h3>
      <div class="row"><label>Τίτλος</label><input type="text" data-gf="title" value="${esc(pb.title)}"></div>
      <div class="row"><label>Υπότιτλος</label><input type="text" data-gf="subtitle" value="${esc(pb.subtitle)}"></div>
      <div class="row"><label>Υπογραφή</label><input type="text" data-gf="brand" value="${esc(pb.brand)}"></div>
      <div class="row"><label>Ομάδα 1</label><input type="text" data-tf="home.name" value="${esc(pb.teams.home.name)}"><input type="color" data-tf="home.color" value="${pb.teams.home.color}"></div>
      <div class="row"><label>Ομάδα 2</label><input type="text" data-tf="away.name" value="${esc(pb.teams.away.name)}"><input type="color" data-tf="away.color" value="${pb.teams.away.color}"></div>`;
  }

  function refreshPanel() {
    const P = $('panel');
    const scroll = P.scrollTop;
    const head = `<div id="sheetHead"><b>${st.mode === 'edit' ? 'Επεξεργασία' : 'Εξαγωγή & αρχεία'}</b><button data-act="closeSheet">✕</button></div>`;
    P.innerHTML = head + (st.mode === 'edit' ? editPanel() : playPanel());
    P.scrollTop = scroll;
    document.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === st.mode));
    refreshQuick();
    refreshAttention();
  }

  // phones/tablets: the drawing tools sit next to the pitch, so drawing a pass needs no trip to the panel
  const QUICK_TOOLS = [
    ['move', '✥', 'Μετακίνηση', 'Σύρε παίκτες ή μπάλα · διπλό άγγιγμα σε παίκτη = του δίνεις τη μπάλα'],
    ['pass', '➝', 'Πάσα', 'Πάσα: σύρε από παίκτη σε παίκτη (ή σε κενό χώρο)'],
    ['run', '⇢', 'Κίνηση', 'Κίνηση χωρίς μπάλα: σύρε από τον παίκτη προς τα πού πάει'],
    ['dribble', '〰', 'Ντρίμπλα', 'Ντρίμπλα: σύρε από τον παίκτη με τη μπάλα προς τα πού πάει'],
    ['zone', '▭', 'Ζώνη', 'Ζώνη: σύρε ένα ορθογώνιο πάνω στο γήπεδο'],
    ['erase', '⌫', 'Σβήσιμο', 'Σβήσιμο: άγγιξε ένα βέλος ή μια ζώνη']
  ];
  function refreshQuick() {
    $('quickTools').innerHTML = st.mode !== 'edit' ? '' :
      QUICK_TOOLS.map(([t, icon, name]) => `<button data-qt="${t}" class="${st.tool === t ? 'on' : ''}" title="${name}" aria-label="${name}">${icon}</button>`).join('') +
      '<span class="sep"></span><button data-qa="undo" title="Αναίρεση" aria-label="Αναίρεση">↶</button>' +
      '<button data-qa="addStep" class="txt" title="Νέο βήμα μετά από αυτό">＋ Βήμα</button>';
  }
  $('quickTools').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || st.mode !== 'edit') return;
    if (b.dataset.qt) { setTool(b.dataset.qt); toast(QUICK_TOOLS.find(q => q[0] === b.dataset.qt)[3]); }
    else if (b.dataset.qa === 'undo') undo();
    else if (b.dataset.qa === 'addStep') { addStep(); toast(`Βήμα ${st.step + 1}: ζωγράφισε τι αλλάζει`); }
  });

  const panel = $('panel');
  panel.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const idx = +b.dataset.idx, step = curStep();
    switch (b.dataset.act) {
      case 'video': recordVideo(); break;
      case 'png': pngCurrent(); break;
      case 'pngAll': pngAll(); break;
      case 'saveJson': saveJson(); break;
      case 'saveAll': saveAllJson(); break;
      case 'closeSheet': setSheet(false); break;
      case 'measure': location.href = 'tools/measure.html'; break;
      case 'install': if (installPrompt) { installPrompt.prompt(); installPrompt = null; refreshPanel(); } break;
      case 'loadJson': $('fileIn').click(); break;
      case 'newScene': openNew(); break;
      case 'dupScene': duplicateScene(); break;
      case 'delScene': deleteScene(); break;
      case 'reset':
        if (confirm('Να χαθούν οι αλλαγές σου σε αυτή τη φάση και να επανέλθει η αρχική; (Κράτα πρώτα .json αν τις χρειάζεσαι)'))
          mutate(() => { pb = clone(sceneDef().data); st.t = 0; st.step = 0; });
        break;
      case 'goStep': gotoStep(idx); break;
      case 'addStep': addStep(); break;
      case 'delStep': deleteStep(); break;
      case 'undo': undo(); break;
      case 'tool':
        setTool(b.dataset.tool);
        if (matchMedia('(max-width: 1100px)').matches) {   // small screens: straight back to the pitch to draw
          setSheet(false);
          const q = QUICK_TOOLS.find(x => x[0] === b.dataset.tool);
          toast(q ? q[3] : 'Ζουμ: σύρε ένα ορθογώνιο γύρω από ό,τι θες να φαίνεται');
        }
        break;
      case 'selArrow': st.sel = { kind: 'arrow', idx }; refreshPanel(); break;
      case 'delArrow': mutate(() => step.arrows.splice(idx, 1)); st.sel = null; break;
      case 'delZone': mutate(() => step.zones.splice(idx, 1)); st.sel = null; break;
      case 'delSel': deleteSelection(); break;
      case 'giveBall': mutate(() => { step.ball = st.sel.id; }); break;
      case 'addHome': addPlayer('home'); break;
      case 'addAway': addPlayer('away'); break;
    }
  });

  // live edits: record one history entry per focus, don't rebuild the panel while typing
  let editSnap = null;
  panel.addEventListener('focusin', e => { if (e.target.matches('input,textarea,select')) editSnap = snapshot(); });
  function liveEdit(e, final) {
    const t = e.target, d = t.dataset, step = curStep();
    const val = t.type === 'checkbox' ? t.checked : t.value;
    let structural = false;
    if (d.sf) {
      if (d.sf === 'camera') { if (val === 'custom') return; if (val) step.camera = val; else delete step.camera; structural = true; }
      else if (d.sf === 'duration' || d.sf === 'hold') { const n = parseFloat(val); if (!isNaN(n)) step[d.sf] = n; }
      else step[d.sf] = val;
    } else if (d.af) {
      const a = step.arrows[+d.idx]; if (!a) return;
      if (d.af === 'curve') a.curve = parseFloat(val); else { a.type = val; structural = true; }
    } else if (d.zf) {
      const z = step.zones[+d.idx]; if (!z) return; z[d.zf] = val;
    } else if (d.pf) {
      const p = pb.players.find(q => q.id === st.sel.id); if (!p) return;
      p[d.pf] = val; if (d.pf === 'team') structural = true;
    } else if (d.kf) {
      pb.card = pb.card || {};
      if (d.kf === 'duration') { const n = parseFloat(val); if (!isNaN(n)) pb.card.duration = n; }
      else pb.card[d.kf] = val;
    } else if (d.gf) {
      if (d.gf === 'holdScale') { pb.holdScale = parseFloat(val); structural = true; }
      else pb[d.gf] = val;
      if (d.gf === 'title' && sceneDef().user) renameMine(val);
    } else if (d.tf) {
      const [team, key] = d.tf.split('.');
      if (key === 'color') Object.assign(pb.teams[team], teamStyle(val)); else pb.teams[team][key] = val;
    } else return;
    if (editSnap && editSnap !== snapshot()) { pushHistory(editSnap); editSnap = snapshot(); }
    afterChange({ panel: final && structural });
  }
  panel.addEventListener('input', e => liveEdit(e, false));
  panel.addEventListener('change', e => liveEdit(e, true));

  // Android/desktop Chrome offer an install prompt; iOS installs from Share → Add to Home Screen.
  let installPrompt = null;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; if (st.mode === 'play') refreshPanel(); });

  // small screens: the side panel becomes a sheet toggled from the bar
  const setSheet = open => { document.body.classList.toggle('sheet-open', open); $('btnPanel').classList.toggle('on', open); };
  $('btnPanel').onclick = () => setSheet(!document.body.classList.contains('sheet-open'));

  setTool('move');
  setMode('play');
  refreshPanel();
  requestAnimationFrame(loop);
  if (isEmpty()) openNew();   // no phase and no example at all: straight to «Νέα φάση»
  else if (!mine.length && !localStorage.getItem(WELCOME_KEY)) {
    // first visit: the example is on screen; say what it is and where to start
    try { localStorage.setItem(WELCOME_KEY, '1'); } catch (e) {}
    setTimeout(() => !mine.length && toast('Καλώς ήρθες! Πάτα ▶ για να δεις ένα παράδειγμα, ή «＋ Νέα» για τη δική σου φάση.'), 600);
  }

  window.__pb = { get data() { return pb; }, st };
})();
