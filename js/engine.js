/* Correção de frases digitadas: normalização e alinhamento palavra a palavra. */
(function (g) {
  'use strict';
  const norm = s => String(s).toLowerCase().replace(/[‘’]/g, "'")
    .replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();

  function lev(a, b) {
    const m = a.length, n = b.length;
    if (!m) return n;
    if (!n) return m;
    let p = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) {
      const c = [i];
      for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      p = c;
    }
    return p[n];
  }

  const subCost = (t, u) => (t === u ? 0 : (t.length >= 4 && lev(t, u) <= 1 ? 0.5 : 1));

  // T = palavras da frase, U = palavras digitadas. Devolve {ops, acc} com acc entre 0 e 1.
  function align(T, U) {
    const m = T.length, n = U.length;
    const D = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = 1; i <= m; i++) D[i][0] = i;
    for (let j = 1; j <= n; j++) D[0][j] = j;
    for (let i = 1; i <= m; i++)
      for (let j = 1; j <= n; j++)
        D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + subCost(T[i - 1], U[j - 1]));
    const ops = [];
    let i = m, j = n;
    while (i > 0 || j > 0) {
      if (i > 0 && j > 0 && D[i][j] === D[i - 1][j - 1] + subCost(T[i - 1], U[j - 1])) {
        const c = subCost(T[i - 1], U[j - 1]);
        ops.push({ k: c === 0 ? 'ok' : c === 0.5 ? 'near' : 'wrong', t: T[i - 1], u: U[j - 1] });
        i--; j--;
      } else if (i > 0 && D[i][j] === D[i - 1][j] + 1) { ops.push({ k: 'missing', t: T[i - 1] }); i--; }
      else { ops.push({ k: 'extra', u: U[j - 1] }); j--; }
    }
    ops.reverse();
    let pts = 0;
    ops.forEach(o => { if (o.k === 'ok') pts += 1; else if (o.k === 'near') pts += 0.5; });
    return { ops, acc: m ? pts / m : 0 };
  }

  g.EA = { norm, lev, align };
  if (typeof module !== 'undefined') module.exports = g.EA;
})(typeof window !== 'undefined' ? window : globalThis);
