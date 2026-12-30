/* Reface randurile unui bon curbat: leaga literele din aproape in aproape, apoi aseaza fiecare rand drept,
   pe o pagina alba, fara vecini, stampila, cod de bare sau sigla. Primeste imaginea "scanata" (text aproape negru). */
function refaRanduri(c, prag) {
  const w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data, et = new Int32Array(w * h), buc = [], st = [];
  for (let s = 0; s < et.length; s++) {
    if (et[s] || d[4 * s] >= prag) continue;
    const id = buc.length + 1, b = { id, x0: w, x1: 0, y0: h, y1: 0, n: 0 }; et[s] = id; st.push(s);
    while (st.length) {
      const i = st.pop(), x = i % w, y = (i - x) / w; b.n++;
      if (x < b.x0) b.x0 = x; if (x > b.x1) b.x1 = x; if (y < b.y0) b.y0 = y; if (y > b.y1) b.y1 = y;
      for (let v = Math.max(0, y - 1); v <= Math.min(h - 1, y + 1); v++) for (let u = Math.max(0, x - 1); u <= Math.min(w - 1, x + 1); u++) { const j = v * w + u; if (!et[j] && d[4 * j] < prag) { et[j] = id; st.push(j) } }
    }
    b.w = b.x1 - b.x0 + 1; b.h = b.y1 - b.y0 + 1; b.x = (b.x0 + b.x1) / 2; b.y = (b.y0 + b.y1) / 2; buc.push(b);
  }
  const in_ = buc.filter(b => b.h > w * .015 && b.h < w * .08 && b.w < b.h * 1.6 && b.w > b.h * .08).map(b => b.h).sort((a, b) => a - b);
  if (in_.length < 40) return null;
  const H = in_[in_.length >> 1];
  const lit = buc.filter(b => b.h > H * .6 && b.h < H * 2.2 && b.w < H * 3.5 && b.n > H * .8).sort((a, b) => a.x0 - b.x0);
  const lant = [];
  for (const b of lit) {
    let best = null, bd = 1e9;
    for (const l of lant) {
      const u = l[l.length - 1], gol = b.x0 - u.x1; if (gol < -H * .4 || gol > H * 2.6) continue;
      const k = l[Math.max(0, l.length - 6)], m = l.length > 2 ? Math.max(-.15, Math.min(.15, (u.y - k.y) / (u.x - k.x || 1))) : 0;
      const mx = m * (b.x - u.x), dy = Math.min(Math.abs(b.y - u.y - mx), Math.abs(b.y0 - u.y0 - mx), Math.abs(b.y1 - u.y1 - mx)), hh = Math.max(b.h, u.h) / Math.min(b.h, u.h);
      if (dy > H * .42 || hh > 1.55) continue;
      const q = dy * 2 + Math.max(0, gol) * .3; if (q < bd) { bd = q; best = l }
    }
    if (best) best.push(b); else lant.push([b]);
  }
  // o virgula lipita de cifra coboara centrul literei: se masoara de la varful ei
  for (const l of lant) { const hs = l.map(b => b.h).sort((a, b) => a - b), hm = hs[(hs.length - 1) >> 1]; for (const b of l) if (b.h > hm * 1.12) b.y = b.y0 + hm / 2 }
  // dreapta fiecarui lant: y = a + m*x
  const fit = l => { const n = l.length, X = l.reduce((s, b) => s + b.x, 0) / n, Y = l.reduce((s, b) => s + b.y, 0) / n; let p = 0, q = 0; for (const b of l) { p += (b.x - X) * (b.y - Y); q += (b.x - X) ** 2 } return { X, Y, m: n > 3 && q ? p / q : null } };
  let L = lant.map(l => ({ l, ...fit(l), x0: l[0].x0, x1: Math.max(...l.map(b => b.x1)), h: l.map(b => b.h).sort((a, b) => a - b)[l.length >> 1] })).filter(o => o.l.length > 1 || o.h > H * .8);
  const lungi = L.filter(o => o.m != null && o.x1 - o.x0 > H * 5);
  for (const o of L) if (o.m == null || o.x1 - o.x0 < H * 4) { const v = lungi.map(q => [Math.abs(q.Y - o.Y), q.m]).sort((a, b) => a[0] - b[0]).slice(0, 5).map(q => q[1]).sort((a, b) => a - b); o.m = v.length ? v[v.length >> 1] : 0 }
  // uneste stanga si dreapta aceluiasi rand (TOTAL LEI ....... 317.80)
  L.sort((a, b) => a.x0 - b.x0); const R = [];
  for (const o of L) {
    let best = null, bd = 1e9;
    for (const r of R) { const u = r[r.length - 1]; if (o.x0 < u.x1) continue; const mx = (u.x1 + o.x0) / 2, dy = Math.abs(u.Y + u.m * (mx - u.X) - o.Y - o.m * (mx - o.X)); if (dy < Math.min(u.h, o.h) * .6 && dy < bd) { bd = dy; best = r } }
    if (best) best.push(o); else R.push([o]);
  }
  R.sort((a, b) => a[0].Y + a[0].m * (w / 2 - a[0].X) - b[0].Y - b[0].m * (w / 2 - b[0].X));
  // punctele, virgulele si liniutele merg la lantul in banda caruia cad
  const al = new Map; R.forEach((r, i) => r.forEach(o => o.l.forEach(b => al.set(b.id, [i, o]))));
  for (const b of buc) {
    if (al.has(b.id) || b.n < 4 || b.h > H * .7 || b.w > H * 1.3) continue;
    let bd = 1e9, t; R.forEach((r, i) => r.forEach(o => { if (b.x < o.x0 - H || b.x > o.x1 + H) return; const dy = Math.abs(b.y - o.Y - o.m * (b.x - o.X)); if (dy < o.h * .65 && dy < bd) { bd = dy; t = [i, o] } })); if (t) al.set(b.id, t);
  }
  const P = Math.round(H * 2.4), top = [], o = document.createElement('canvas'); let y = H; for (const r of R) { const k = Math.max(P, Math.max(...r.map(q => q.h)) * 1.7); top.push(y + k / 2); y += k }
  o.width = w + 2 * P; o.height = Math.ceil(y + H); const x = o.getContext('2d'), I = x.createImageData(o.width, o.height), D = I.data; D.fill(255);
  for (const b of buc) {
    const t = al.get(b.id); if (!t) continue; const [i, q] = t;
    // vecinii gri ai literei se copiaza si ei, ca marginile sa ramana netede
    for (let v = Math.max(0, b.y0 - 1); v <= Math.min(h - 1, b.y1 + 1); v++) for (let u = Math.max(0, b.x0 - 1); u <= Math.min(w - 1, b.x1 + 1); u++) {
      const j = v * w + u; if (et[j] && et[j] !== b.id) continue;
      const Y = Math.round(v - (q.Y + q.m * (b.x - q.X)) + top[i]), z = 4 * (Y * o.width + u + P); if (Y < 0 || Y >= o.height) continue;
      const g = d[4 * j]; if (g < D[z]) D[z] = D[z + 1] = D[z + 2] = g;
    }
  }
  // literele lipite de stampila: din petele mari se pastreaza doar fasia randului
  for (const b of buc) {
    if (al.has(b.id) || b.h < H * .7 && b.w < H * 1.3) continue;
    R.forEach((r, i) => {
      const s0 = r[0].x0, s1 = r[r.length - 1].x1; if (b.x1 < s0 || b.x0 > s1) return;
      for (let u = Math.max(s0, b.x0); u <= Math.min(s1, b.x1); u++) {
        let q = r[0], e = 1e9; for (const o of r) { const z = u < o.x0 ? o.x0 - u : u > o.x1 ? u - o.x1 : 0; if (z < e) { e = z; q = o } }
        const m = Math.round(q.Y + q.m * (u - q.X)), hb = Math.round(q.h * .56);
        for (let v = Math.max(0, m - hb); v <= Math.min(h - 1, m + hb); v++) { const j = v * w + u; if (et[j] !== b.id) continue; const Y = Math.round(top[i] + v - m), z = 4 * (Y * o.width + u + P); if (Y >= 0 && Y < o.height && d[4 * j] < D[z]) D[z] = D[z + 1] = D[z + 2] = d[4 * j] }
      }
    });
  }
  x.putImageData(I, 0, 0); return o;
}
