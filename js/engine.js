/* Tactical animation engine — draws one frame of a play on a 1920x1080 canvas.
   Pitch coordinates are in metres: x 0..105 (own goal -> opponent goal, attacking to the right),
   y 0..68 (top touchline -> bottom touchline). Attacking right, the team's RIGHT flank is the BOTTOM (y high). */
window.PB = (function () {
  const W = 1920, H = 1080;
  const VIEW = { x: 36, y: 124, w: 1848, h: 800 };
  const CAP = { x: 36, y: 940, w: 1848, h: 124 };

  const CAMERAS = {
    // the frame is 16:9, so a camera only zooms when it is short in height (a strip of the pitch)
    // For any other framing, the editor's «⛶ Ζουμ» tool draws a custom camera rectangle.
    full:        { x: -4, y: -3,   w: 113, h: 74,   name: 'Ολόκληρο γήπεδο' },
    bottom:      { x: -4, y: 30,   w: 113, h: 43.5, name: 'Κάτω πλευρά (όλο το μήκος)' },
    top:         { x: -4, y: -5.5, w: 113, h: 43.5, name: 'Πάνω πλευρά (όλο το μήκος)' },
    leftBottom:  { x: -4, y: 39,   w: 74,  h: 32,   name: 'Αριστερό μέρος – κάτω' },
    leftTop:     { x: -4, y: -3,   w: 74,  h: 32,   name: 'Αριστερό μέρος – πάνω' },
    rightBottom: { x: 35, y: 39,   w: 74,  h: 32,   name: 'Δεξί μέρος – κάτω' },
    rightTop:    { x: 35, y: -3,   w: 74,  h: 32,   name: 'Δεξί μέρος – πάνω' },
    // older names, kept so that phase files made with earlier versions still open the same way
    rightFlank:      { x: 28, y: 30, w: 81, h: 40, hidden: true },
    rightBuildUp:    { x: -4, y: 28, w: 70, h: 42, hidden: true },
    rightFlankFinal: { x: 58, y: 26, w: 51, h: 44, hidden: true }
  };

  const COLORS = {
    bg1: '#0a1611', bg2: '#10241a', out: '#153b28', grassA: '#1e5838', grassB: '#1b5033',
    line: 'rgba(255,255,255,0.82)', run: '#6fd6ff', pass: '#ffffff', dribble: '#ffcf3f', gold: '#ffcf3f', accent: '#1fb35a'
  };
  const FONT = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOut = t => 1 - (1 - t) * (1 - t);

  function camObj(c) {
    if (!c) return null;
    if (typeof c === 'string') return CAMERAS[c] || CAMERAS.full;
    return c;
  }

  // keep the camera over the pitch: never show more off-pitch area than needed
  const BOUND = { x0: -4, x1: 109, y0: -5.5, y1: 73.5 };
  function fitAxis(c, vis, a, b) { return vis >= b - a ? (a + b) / 2 : clamp(c, a + vis / 2, b - vis / 2); }
  function view(cam) {
    const s = Math.min(VIEW.w / cam.w, VIEW.h / cam.h);
    const cx = fitAxis(cam.x + cam.w / 2, VIEW.w / s, BOUND.x0, BOUND.x1);
    const cy = fitAxis(cam.y + cam.h / 2, VIEW.h / s, BOUND.y0, BOUND.y1);
    const mx = VIEW.x + VIEW.w / 2, my = VIEW.y + VIEW.h / 2;
    return {
      s,
      toS: (x, y) => [mx + (x - cx) * s, my + (y - cy) * s],
      toW: (sx, sy) => [cx + (sx - mx) / s, cy + (sy - my) / s]
    };
  }

  /* ---------- state resolution (steps only store what changes) ---------- */
  function resolve(pb) {
    const out = [];
    let pos = {}, ball = null, cam = CAMERAS.full;
    pb.steps.forEach(s => {
      pos = Object.assign({}, pos);
      for (const k in (s.positions || {})) pos[k] = s.positions[k].slice();
      if (s.ball !== undefined && s.ball !== null) ball = s.ball;
      if (s.camera) cam = camObj(s.camera);
      out.push({ positions: pos, ball, camera: cam });
    });
    return out;
  }

  // intro card length in seconds (0 when the scene has none or it is switched off)
  function cardLen(pb) { return pb.card && pb.card.show !== false ? (pb.card.duration ?? 4) : 0; }

  // pb.holdScale (0..1) shortens the still moments: the pause after each move and the short lead-in
  // before it. The opening picture keeps up to 3s (its caption sets up the play) and the last step
  // up to 2.5s, so the video neither rushes the start nor ends abruptly.
  function timeline(pb) {
    const card = cardLen(pb);
    const k = pb.holdScale > 0 ? Math.min(pb.holdScale, 1) : 1;
    let t = card;
    const last = pb.steps.length - 1;
    const steps = pb.steps.map((s, i) => {
      const intro = i === 0 ? 0 : (s.intro ?? 0.6) * Math.max(k, 0.5);
      const move = i === 0 ? 0 : (s.duration ?? 1.6);
      const base = s.hold ?? 2.5;
      const floor = i === 0 ? 3 : i === last ? 2.5 : 0;
      const hold = Math.max(base * k, Math.min(base, floor));
      const o = { start: t, intro, move, hold, len: intro + move + hold };
      t += o.len;
      return o;
    });
    return { steps, total: t, card };
  }

  /* ---------- arrows ---------- */
  function endpoint(v, positions) {
    if (typeof v === 'string') { const p = positions[v]; return p ? p.slice() : null; }
    return v ? v.slice() : null;
  }
  function arrowGeom(ar, prev, cur) {
    const A = endpoint(ar.from, prev.positions), B = endpoint(ar.to, cur.positions);
    if (!A || !B) return null;
    const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1;
    const c = ar.curve || 0;
    return { A, B, C: [(A[0] + B[0]) / 2 - (dy / L) * c, (A[1] + B[1]) / 2 + (dx / L) * c] };
  }
  function bez(g, t) {
    const u = 1 - t;
    return [u * u * g.A[0] + 2 * u * t * g.C[0] + t * t * g.B[0], u * u * g.A[1] + 2 * u * t * g.C[1] + t * t * g.B[1]];
  }
  function arrowPolyline(ar, g, p) {
    if (!g) return null;
    const N = 64, pts = [], cum = [0];
    for (let k = 0; k <= N; k++) pts.push(bez(g, k / N));
    for (let k = 1; k <= N; k++) cum.push(cum[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
    const L = cum[N];
    const s0 = typeof ar.from === 'string' ? 1.3 : 0, s1 = typeof ar.to === 'string' ? 1.7 : 0;
    if (L - s0 - s1 < 0.6) return null;
    const end = s0 + (L - s0 - s1) * clamp(p, 0, 1);
    const at = d => {
      let k = 1; while (k < N && cum[k] < d) k++;
      const seg = cum[k] - cum[k - 1] || 1, t = (d - cum[k - 1]) / seg;
      return [lerp(pts[k - 1][0], pts[k][0], t), lerp(pts[k - 1][1], pts[k][1], t)];
    };
    const out = [];
    for (let d = s0; ; d += 0.25) { const dd = Math.min(d, end); out.push(at(dd)); if (dd >= end) break; }
    if (out.length < 2) return null;
    if (ar.type === 'dribble') {
      const base = out.map(q => q.slice());
      for (let i = 0; i < out.length; i++) {
        const a = base[Math.max(0, i - 1)], b = base[Math.min(base.length - 1, i + 1)];
        const tx = b[0] - a[0], ty = b[1] - a[1], tl = Math.hypot(tx, ty) || 1;
        const d = i * 0.25, taper = Math.min(1, (base.length - 1 - i) * 0.25 / 1.5, d / 1.0);
        const off = Math.sin((d / 3.2) * Math.PI * 2) * 0.4 * taper;
        out[i] = [base[i][0] - (ty / tl) * off, base[i][1] + (tx / tl) * off];
      }
    }
    return out;
  }

  /* ---------- frame computation ---------- */
  function computeFrame(pb, res, i, mt, ap, capA) {
    i = clamp(i, 0, pb.steps.length - 1);
    const prev = res[Math.max(0, i - 1)], cur = res[i], step = pb.steps[i];
    const e = ease(mt);
    const paths = {};
    for (const ar of (step.arrows || [])) {
      if ((ar.type === 'run' || ar.type === 'dribble') && typeof ar.from === 'string' && ar.from === ar.to && ar.curve) {
        const g = arrowGeom(ar, prev, cur); if (g) paths[ar.from] = g;
      }
    }
    const posAt = (id, ee) => {
      const a = prev.positions[id] || cur.positions[id], b = cur.positions[id] || a;
      if (!a) return null;
      if (paths[id] && i > 0) return bez(paths[id], ee);
      return [lerp(a[0], b[0], ee), lerp(a[1], b[1], ee)];
    };
    const positions = {};
    for (const p of pb.players) { const q = posAt(p.id, e); if (q) positions[p.id] = q; }

    const holder = (id, q) => (q ? [q[0] + 1.3, q[1] + 1.0] : null);
    let ball = null, ballScale = 1, ballLift = 0;
    const pbBall = prev.ball, cbBall = cur.ball;
    if (cbBall !== null && cbBall !== undefined) {
      if (typeof pbBall === 'string' && pbBall === cbBall) {
        ball = holder(cbBall, positions[cbBall]);
      } else {
        const [ta, tb] = step.ballTiming || [0.1, 0.85];
        const bt = clamp((mt - ta) / Math.max(0.001, tb - ta), 0, 1);
        let start;
        if (typeof pbBall === 'string') start = holder(pbBall, posAt(pbBall, ease(Math.min(mt, ta))));
        else start = pbBall ? pbBall.slice() : null;
        const end = typeof cbBall === 'string' ? holder(cbBall, positions[cbBall]) : cbBall.slice();
        if (!start) ball = end;
        else if (!end) ball = start;
        else {
          const k = step.ballLoft ? bt : easeOut(bt);
          ball = [lerp(start[0], end[0], k), lerp(start[1], end[1], k)];
          if (step.ballLoft) { ballLift = Math.sin(Math.PI * bt); ballScale = 1 + 0.7 * ballLift; }
        }
      }
    }
    const ca = prev.camera, cb = cur.camera;
    const camera = { x: lerp(ca.x, cb.x, e), y: lerp(ca.y, cb.y, e), w: lerp(ca.w, cb.w, e), h: lerp(ca.h, cb.h, e) };
    return { i, mt, ap, capA: capA ?? 1, positions, ball, ballScale, ballLift, camera, prev, cur, step };
  }

  function frameAt(pb, res, tl, t) {
    if (t < tl.card) {
      // the card sits over the first step and fades out during its last 0.6s
      const f = computeFrame(pb, res, 0, 1, 0, 0);
      f.card = { t, alpha: clamp((tl.card - t) / 0.6, 0, 1) };
      return f;
    }
    let i = 0;
    while (i < tl.steps.length - 1 && t >= tl.steps[i + 1].start) i++;
    const s = tl.steps[i], local = Math.max(0, t - s.start);
    let ap, mt;
    if (i === 0) { mt = 1; ap = clamp(local / 0.6, 0, 1); }
    else if (local < s.intro) { mt = 0; ap = s.intro > 0 ? local / s.intro : 1; }
    else { ap = 1; mt = s.move > 0 ? clamp((local - s.intro) / s.move, 0, 1) : 1; }
    return computeFrame(pb, res, i, mt, ap, i === 0 && !tl.card ? 1 : clamp(local / 0.35, 0, 1));
  }

  /* ---------- drawing helpers ---------- */
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function wrap(ctx, text, maxW) {
    const lines = [];
    for (const para of String(text).split('\n')) {
      let line = '';
      for (const word of para.split(/\s+/)) {
        const test = line ? line + ' ' + word : word;
        if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = word; } else line = test;
      }
      lines.push(line);
    }
    return lines;
  }
  function ellipsize(ctx, text, maxW) {
    if (ctx.measureText(text).width <= maxW) return text;
    while (text.length && ctx.measureText(text + '…').width > maxW) text = text.slice(0, -1);
    return text + '…';
  }

  function drawPitch(ctx, v) {
    ctx.fillStyle = COLORS.out; ctx.fillRect(VIEW.x, VIEW.y, VIEW.w, VIEW.h);
    for (let k = 0; k < 20; k++) {
      const [x0, y0] = v.toS(k * 5.25, 0);
      ctx.fillStyle = k % 2 ? COLORS.grassB : COLORS.grassA;
      ctx.fillRect(x0, y0, 5.25 * v.s + 0.5, 68 * v.s);
    }
    const lw = clamp(v.s * 0.12, 1.5, 4);
    ctx.strokeStyle = COLORS.line; ctx.lineWidth = lw; ctx.setLineDash([]);
    const R = (x, y, w, h) => { const [a, b] = v.toS(x, y); ctx.strokeRect(a, b, w * v.s, h * v.s); };
    const Ln = (x1, y1, x2, y2) => { const [a, b] = v.toS(x1, y1), [c, d] = v.toS(x2, y2); ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke(); };
    const Arc = (x, y, r, a0, a1) => { const [a, b] = v.toS(x, y); ctx.beginPath(); ctx.arc(a, b, r * v.s, a0, a1); ctx.stroke(); };
    const Dot = (x, y) => { const [a, b] = v.toS(x, y); ctx.beginPath(); ctx.arc(a, b, Math.max(2.5, v.s * 0.25), 0, 7); ctx.fillStyle = COLORS.line; ctx.fill(); };
    R(0, 0, 105, 68); Ln(52.5, 0, 52.5, 68); Arc(52.5, 34, 9.15, 0, Math.PI * 2); Dot(52.5, 34);
    R(0, 13.84, 16.5, 40.32); R(88.5, 13.84, 16.5, 40.32); R(0, 24.84, 5.5, 18.32); R(99.5, 24.84, 5.5, 18.32);
    Dot(11, 34); Dot(94, 34);
    const th = Math.acos((16.5 - 11) / 9.15);
    Arc(11, 34, 9.15, -th, th); Arc(94, 34, 9.15, Math.PI - th, Math.PI + th);
    Arc(0, 0, 1, 0, Math.PI / 2); Arc(105, 0, 1, Math.PI / 2, Math.PI); Arc(0, 68, 1, -Math.PI / 2, 0); Arc(105, 68, 1, Math.PI, Math.PI * 1.5);
    for (const gx of [-2, 105]) {
      const [a, b] = v.toS(gx, 30.34);
      ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(a, b, 2 * v.s, 7.32 * v.s); ctx.strokeRect(a, b, 2 * v.s, 7.32 * v.s);
    }
    const g = ctx.createRadialGradient(VIEW.x + VIEW.w / 2, VIEW.y + VIEW.h / 2, VIEW.h * 0.3, VIEW.x + VIEW.w / 2, VIEW.y + VIEW.h / 2, VIEW.w * 0.62);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.32)');
    ctx.fillStyle = g; ctx.fillRect(VIEW.x, VIEW.y, VIEW.w, VIEW.h);
  }

  function drawZone(ctx, v, z, alpha, selected) {
    const x0 = Math.min(z.x, z.x + z.w), y0 = Math.min(z.y, z.y + z.h), w = Math.abs(z.w), h = Math.abs(z.h);
    const [x, y] = v.toS(x0, y0), sw = w * v.s, sh = h * v.s;
    const col = z.color || COLORS.gold;
    ctx.save();
    ctx.beginPath();
    if (z.shape === 'ellipse') ctx.ellipse(x + sw / 2, y + sh / 2, sw / 2, sh / 2, 0, 0, Math.PI * 2);
    else ctx.rect(x, y, sw, sh);
    ctx.globalAlpha = alpha * 0.2; ctx.fillStyle = col; ctx.fill();
    ctx.globalAlpha = alpha * 0.95; ctx.strokeStyle = col; ctx.lineWidth = selected ? 4 : 2.5; ctx.setLineDash([12, 8]); ctx.stroke();
    if (z.label) {
      ctx.setLineDash([]);
      ctx.font = `700 24px ${FONT}`;
      const tw = ctx.measureText(z.label).width;
      const lx = z.shape === 'ellipse' ? x + sw / 2 - tw / 2 - 10 : x + 8, ly = z.shape === 'ellipse' ? y - 40 : y + 8;
      ctx.globalAlpha = alpha; ctx.fillStyle = 'rgba(0,0,0,0.65)'; rr(ctx, lx, ly, tw + 20, 34, 8); ctx.fill();
      ctx.fillStyle = col; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(z.label, lx + 10, ly + 18);
    }
    ctx.restore();
  }

  function drawArrow(ctx, v, ar, pts, alpha, selected) {
    if (!pts || pts.length < 2) return;
    const col = ar.color || COLORS[ar.type] || '#fff';
    const lw = clamp(v.s * 0.26, 3.5, 7);
    const sp = pts.map(p => v.toS(p[0], p[1]));
    const n = sp.length, [x2, y2] = sp[n - 1], [x1, y1] = sp[Math.max(0, n - 4)];
    const ang = Math.atan2(y2 - y1, x2 - x1), hs = lw * 3.4;
    const body = sp.slice(); body[n - 1] = [x2 - Math.cos(ang) * hs * 0.7, y2 - Math.sin(ang) * hs * 0.7];
    const dash = ar.type === 'run' ? [lw * 2.4, lw * 1.9] : [];
    ctx.save();
    ctx.globalAlpha = alpha; ctx.lineCap = ar.type === 'run' ? 'butt' : 'round'; ctx.lineJoin = 'round';
    const path = () => { ctx.beginPath(); ctx.moveTo(body[0][0], body[0][1]); for (let k = 1; k < n; k++) ctx.lineTo(body[k][0], body[k][1]); };
    if (selected) { path(); ctx.setLineDash([]); ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = lw + 14; ctx.stroke(); }
    path(); ctx.setLineDash(dash); ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = lw + 4; ctx.stroke();
    path(); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - Math.cos(ang - 0.42) * hs, y2 - Math.sin(ang - 0.42) * hs);
    ctx.lineTo(x2 - Math.cos(ang + 0.42) * hs, y2 - Math.sin(ang + 0.42) * hs);
    ctx.closePath();
    ctx.fillStyle = col; ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 2; ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function playerRadius(v) { return clamp(v.s * 1.2, 18, 36); }

  function drawPlayer(ctx, v, p, pos, team, o) {
    const [x, y] = v.toS(pos[0], pos[1]), r = playerRadius(v);
    ctx.save();
    if (o.ghost) {
      ctx.globalAlpha = 0.4; ctx.setLineDash([5, 5]); ctx.strokeStyle = team.color; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); ctx.restore(); return;
    }
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(x + 3, y + r * 0.45, r * 0.95, r * 0.55, 0, 0, 7); ctx.fill();
    if (p.highlight) {
      const pulse = Math.sin((o.time || 0) * 4) * 0.5 + 0.5;
      ctx.save(); ctx.shadowColor = COLORS.gold; ctx.shadowBlur = 18 + pulse * 14;
      ctx.strokeStyle = COLORS.gold; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, r + 6 + pulse * 3, 0, 7); ctx.stroke(); ctx.restore();
    }
    ctx.fillStyle = team.color; ctx.strokeStyle = team.stroke || '#fff'; ctx.lineWidth = Math.max(2.5, r * 0.14);
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke();
    if (p.label) {
      const fs = p.label.length > 2 ? r * 0.62 : r * 0.82;
      ctx.font = `800 ${fs}px ${FONT}`; ctx.fillStyle = team.text || '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(p.label, x, y + fs * 0.06);
    }
    if (p.name) {
      const fs = Math.max(16, r * 0.66);
      ctx.font = `700 ${fs}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const tw = ctx.measureText(p.name).width, by = y + r + 8;
      ctx.fillStyle = p.highlight ? COLORS.gold : 'rgba(0,0,0,0.62)';
      rr(ctx, x - tw / 2 - 9, by, tw + 18, fs + 10, (fs + 10) / 2); ctx.fill();
      ctx.fillStyle = p.highlight ? '#111' : '#fff'; ctx.fillText(p.name, x, by + (fs + 10) / 2 + 1);
    }
    if (o.selected) {
      ctx.setLineDash([6, 5]); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(x, y, r + 14, 0, 7); ctx.stroke();
    }
    ctx.restore();
  }

  function drawBall(ctx, v, b, scale, lift) {
    const [x, y] = v.toS(b[0], b[1]);
    const r = clamp(v.s * 0.55, 8, 16) * scale;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.ellipse(x + 2 + lift * r * 1.2, y + r * 0.6 + lift * r * 1.4, r * 0.9, r * 0.5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#111'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#222'; ctx.beginPath();
    for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * Math.PI * 2 / 5; ctx[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r * 0.38, y + Math.sin(a) * r * 0.38); }
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // the overlay's own words; the app passes them in the coach's language (render option `labels`)
  const LABELS = { step: 'STEP', pass: 'Pass', run: 'Off-ball run', dribble: 'Carry' };
  function drawHeader(ctx, pb, f, labels) {
    const L = Object.assign({}, LABELS, labels);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, COLORS.bg2); g.addColorStop(1, COLORS.bg1);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = COLORS.accent; ctx.fillRect(36, 30, 8, 72);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.font = `800 44px ${FONT}`; ctx.fillStyle = '#fff';
    ctx.fillText(ellipsize(ctx, pb.title || '', 1180), 62, 70);
    ctx.font = `500 26px ${FONT}`; ctx.fillStyle = '#8fd3aa';
    ctx.fillText(ellipsize(ctx, pb.subtitle || '', 1180), 62, 104);

    ctx.textAlign = 'right';
    ctx.font = `800 24px ${FONT}`;
    const badge = `${L.step} ${f.i + 1} / ${pb.steps.length}`;
    const bw = ctx.measureText(badge).width + 28;
    ctx.fillStyle = COLORS.accent; rr(ctx, W - 36 - bw, 30, bw, 38, 19); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillText(badge, W - 50, 57);

    const items = [['pass', L.pass], ['run', L.run], ['dribble', L.dribble]];
    ctx.font = `600 20px ${FONT}`;
    let x = W - 36;
    for (let k = items.length - 1; k >= 0; k--) {
      const [type, label] = items[k];
      const tw = ctx.measureText(label).width;
      ctx.fillStyle = '#cfe9da'; ctx.fillText(label, x, 104);
      x -= tw + 10;
      ctx.save(); ctx.strokeStyle = COLORS[type]; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.setLineDash(type === 'run' ? [8, 6] : []);
      ctx.beginPath();
      if (type === 'dribble') { for (let q = 0; q <= 40; q++) ctx.lineTo(x - 40 + q, 97 + Math.sin(q / 40 * Math.PI * 4) * 4); }
      else { ctx.moveTo(x - 40, 97); ctx.lineTo(x, 97); }
      ctx.stroke(); ctx.restore();
      x -= 40 + 28;
    }
  }

  function drawCaption(ctx, text, alpha) {
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.05)'; rr(ctx, CAP.x, CAP.y, CAP.w, CAP.h, 16); ctx.fill();
    ctx.fillStyle = COLORS.gold; rr(ctx, CAP.x, CAP.y, 8, CAP.h, 4); ctx.fill();
    if (text) {
      ctx.globalAlpha = alpha;
      let fs = 32, lh = 42;
      ctx.font = `600 ${fs}px ${FONT}`;
      let lines = wrap(ctx, text, CAP.w - 80);
      if (lines.length > 2) { fs = 27; lh = 34; ctx.font = `600 ${fs}px ${FONT}`; lines = wrap(ctx, text, CAP.w - 80).slice(0, 3); }
      ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      const y0 = CAP.y + CAP.h / 2 - ((lines.length - 1) * lh) / 2;
      lines.forEach((l, k) => ctx.fillText(l, CAP.x + 40, y0 + k * lh));
    }
    ctx.restore();
  }

  /* Intro card: title, scene line, teams. c.t = seconds into the card (drives the entrance), c.alpha = fade-out. */
  function drawCard(ctx, pb, c) {
    const card = pb.card || {};
    const a = c.alpha, T = c.t;
    const enter = d => easeOut(clamp((T - d) / 0.55, 0, 1));
    const el = (d, fn) => { const e = enter(d); if (e <= 0) return; ctx.save(); ctx.globalAlpha = a * e; ctx.translate(0, (1 - e) * 28); fn(); ctx.restore(); };
    ctx.save();
    ctx.globalAlpha = a;
    const g = ctx.createRadialGradient(W * 0.68, H * 0.45, 80, W * 0.6, H * 0.5, W * 0.75);
    g.addColorStop(0, '#174a2e'); g.addColorStop(0.55, '#0d2618'); g.addColorStop(1, '#060f0a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // faint touchline + halfway markings for a pitch feel
    ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.lineWidth = 4;
    ctx.strokeRect(1060, 120, 1000, 840); ctx.beginPath(); ctx.arc(1060, 540, 190, -Math.PI / 2, Math.PI / 2); ctx.stroke();
    if (card.number) {
      ctx.font = `900 820px ${FONT}`; ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
      ctx.strokeStyle = 'rgba(255,207,63,0.13)'; ctx.lineWidth = 6; ctx.strokeText(card.number, W - 110, H - 140);
    }
    ctx.fillStyle = COLORS.gold; ctx.fillRect(0, 0, 14, H);
    ctx.restore();

    const L = 150;
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    el(0.1, () => {
      ctx.fillStyle = COLORS.gold; ctx.fillRect(L, 318, 70, 6);
      if (card.kicker) {
        ctx.font = `800 32px ${FONT}`; if ('letterSpacing' in ctx) ctx.letterSpacing = '4px';
        ctx.fillText(card.kicker, L + 92, 333);
        if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
      }
    });
    ctx.font = `800 86px ${FONT}`;
    const tLines = [];
    for (const part of String(card.title || pb.title || '').split('\n')) tLines.push(...wrap(ctx, part, 1500));
    el(0.3, () => {
      ctx.font = `800 86px ${FONT}`; ctx.fillStyle = '#fff';
      tLines.forEach((l, k) => ctx.fillText(l, L, 450 + k * 104));
    });
    const yText = 450 + (tLines.length - 1) * 104 + 90;
    if (card.text) el(0.6, () => {
      ctx.font = `500 38px ${FONT}`; ctx.fillStyle = '#a9dcbf';
      wrap(ctx, card.text, 1300).slice(0, 3).forEach((l, k) => ctx.fillText(l, L, yText + k * 52));
    });
    if (card.teams !== false) el(0.9, () => {
      const y = H - 120;
      let x = L;
      ctx.font = `700 30px ${FONT}`; ctx.textBaseline = 'middle';
      const team = (t) => {
        ctx.fillStyle = t.color; ctx.strokeStyle = t.stroke || '#fff'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(x + 14, y, 14, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.fillText(t.name, x + 40, y + 2); x += 40 + ctx.measureText(t.name).width;
      };
      team(pb.teams.home);
      ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillText('–', x + 18, y + 2); x += 56;
      team(pb.teams.away);
      if (pb.brand) {
        ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.font = `700 28px ${FONT}`;
        ctx.fillText(pb.brand, W - 110, y + 2);
      }
    });
  }

  function render(ctx, pb, f, o) {
    o = o || {};
    const teams = pb.teams;
    drawHeader(ctx, pb, f, o.labels);
    const v = view(f.camera);
    ctx.save();
    rr(ctx, VIEW.x, VIEW.y, VIEW.w, VIEW.h, 18); ctx.clip();
    drawPitch(ctx, v);
    (f.step.zones || []).forEach((z, k) => drawZone(ctx, v, z, f.ap, o.sel && o.sel.kind === 'zone' && o.sel.idx === k));
    if (o.ghosts && f.i > 0) {
      for (const p of pb.players) {
        const a = f.prev.positions[p.id], b = f.cur.positions[p.id];
        if (a && b && Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.4) drawPlayer(ctx, v, p, a, teams[p.team], { ghost: true });
      }
    }
    (f.step.arrows || []).forEach((ar, k) => {
      const pts = arrowPolyline(ar, arrowGeom(ar, f.prev, f.cur), f.ap);
      drawArrow(ctx, v, ar, pts, 1, o.sel && o.sel.kind === 'arrow' && o.sel.idx === k);
    });
    if (o.draft) {
      if (o.draft.kind === 'zone') drawZone(ctx, v, o.draft.zone, 1, true);
      else { const ar = o.draft.arrow; drawArrow(ctx, v, ar, arrowPolyline(ar, { A: ar.from, B: ar.to, C: [(ar.from[0] + ar.to[0]) / 2, (ar.from[1] + ar.to[1]) / 2] }, 1), 0.8); }
    }
    const order = pb.players.slice().sort((a, b) => (a.team === 'away' ? 0 : 1) - (b.team === 'away' ? 0 : 1) || (a.highlight ? 1 : 0) - (b.highlight ? 1 : 0));
    for (const p of order) {
      const pos = f.positions[p.id];
      if (pos) drawPlayer(ctx, v, p, pos, teams[p.team], { time: o.time, selected: o.sel && o.sel.kind === 'player' && o.sel.id === p.id });
    }
    if (f.ball) drawBall(ctx, v, f.ball, f.ballScale, f.ballLift);
    if (pb.brand) {
      ctx.font = `700 22px ${FONT}`; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom'; ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.fillText(pb.brand, VIEW.x + VIEW.w - 20, VIEW.y + VIEW.h - 14);
    }
    ctx.restore();
    drawCaption(ctx, f.step.caption, f.capA);
    if (f.card) drawCard(ctx, pb, f.card);
    return v;
  }

  return { W, H, VIEW, CAMERAS, cardLen, resolve, timeline, computeFrame, frameAt, render, view, arrowGeom, arrowPolyline, playerRadius };
})();
