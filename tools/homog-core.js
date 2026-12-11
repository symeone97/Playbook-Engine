/* Πυρήνας homography: ελάχιστα τετράγωνα για τον πίνακα H (8 άγνωστοι, h33 = 1) που στέλνει pixel -> μέτρα.
   Δουλεύει και στο Node (require) και στον browser (window.Homog). */
(function (root) {
  function solve(A, b) {
    const n = A[0].length, M = Array.from({ length: n }, () => new Array(n + 1).fill(0));
    for (let r = 0; r < A.length; r++) for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) M[i][j] += A[r][i] * A[r][j];
      M[i][n] += A[r][i] * b[r];
    }
    for (let i = 0; i < n; i++) {
      let p = i; for (let k = i + 1; k < n; k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k;
      [M[i], M[p]] = [M[p], M[i]];
      for (let k = 0; k < n; k++) if (k !== i) { const f = M[k][i] / M[i][i]; for (let j = i; j <= n; j++) M[k][j] -= f * M[i][j]; }
    }
    return M.map((row, i) => row[n] / row[i]);
  }

  function fit(cal) {
    const s = 1 / 1000, A = [], b = [];
    for (const [px, py, X, Y] of cal) {
      const u = px * s, v = py * s;
      if (X !== null && X !== undefined) { A.push([u, v, 1, 0, 0, 0, -u * X, -v * X]); b.push(X); }
      if (Y !== null && Y !== undefined) { A.push([0, 0, 0, u, v, 1, -u * Y, -v * Y]); b.push(Y); }
    }
    if (A.length < 8) {
      // code FEW_POINTS: measure.html shows this in the chosen language
      const e = new Error('Χρειάζονται περισσότερα σημεία αναφοράς (τουλάχιστον 8 εξισώσεις).'); e.code = 'FEW_POINTS'; throw e;
    }
    const h = solve(A, b);
    const map = (px, py) => {
      const u = px * s, v = py * s, w = h[6] * u + h[7] * v + 1;
      return [(h[0] * u + h[1] * v + h[2]) / w, (h[3] * u + h[4] * v + h[5]) / w];
    };
    const residuals = cal.map(([px, py, X, Y]) => { const [x, y] = map(px, py); return { X, Y, x, y }; });
    return { map, residuals };
  }

  /* Χρήσιμα σημεία του γηπέδου (μέτρα), στα ελληνικά και στα αγγλικά. */
  const LANDMARKS = [
    ['Γραμμή κέντρου', 'x = 52.5'],
    ['Κύκλος κέντρου: πάνω / κάτω στη γραμμή κέντρου', '(52.5, 24.85) / (52.5, 43.15)'],
    ['Κύκλος κέντρου: αριστερή / δεξιά άκρη', '(43.35, 34) / (61.65, 34)'],
    ['Πλάγιες γραμμές', 'y = 0 (μακρινή), y = 68 (κοντινή)'],
    ['Μεγάλη περιοχή (δεξιά εστία)', 'x = 88.5, από y = 13.84 έως 54.16'],
    ['Μικρή περιοχή (δεξιά εστία)', 'x = 99.5, από y = 24.84 έως 43.16'],
    ['Μεγάλη περιοχή (αριστερή εστία)', 'x = 16.5, από y = 13.84 έως 54.16'],
    ['Μικρή περιοχή (αριστερή εστία)', 'x = 5.5, από y = 24.84 έως 43.16'],
    ['Πέναλτι', '(11, 34) / (94, 34)'],
    ['Δοκάρια', 'y = 30.34 και y = 37.66 στη γραμμή τέρματος']
  ];

  const LANDMARKS_EN = [
    ['Halfway line', 'x = 52.5'],
    ['Centre circle: top / bottom on the halfway line', '(52.5, 24.85) / (52.5, 43.15)'],
    ['Centre circle: left / right edge', '(43.35, 34) / (61.65, 34)'],
    ['Touchlines', 'y = 0 (far), y = 68 (near)'],
    ['Penalty area (right goal)', 'x = 88.5, from y = 13.84 to 54.16'],
    ['Goal area (right goal)', 'x = 99.5, from y = 24.84 to 43.16'],
    ['Penalty area (left goal)', 'x = 16.5, from y = 13.84 to 54.16'],
    ['Goal area (left goal)', 'x = 5.5, from y = 24.84 to 43.16'],
    ['Penalty spots', '(11, 34) / (94, 34)'],
    ['Goalposts', 'y = 30.34 and y = 37.66 on the goal line']
  ];

  const api = { fit, LANDMARKS, LANDMARKS_EN };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Homog = api;
})(typeof window !== 'undefined' ? window : globalThis);
