/* Gaseste hartia intr-o poza. Lucreaza pe o copie mica; intoarce conturul convex (in pixeli mici), scara si aria. */
function conturHartie(c, marime) {
  const k = Math.min(1, marime / Math.max(c.width, c.height)), s = document.createElement('canvas'); s.width = Math.max(1, Math.round(c.width * k)); s.height = Math.max(1, Math.round(c.height * k));
  const w = s.width, h = s.height, x = s.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data, N = w * h, g = new Uint8Array(N), H = Array(256).fill(0); let tot = 0;
  // culoarea hartiei = cele mai luminoase zone; fata de ea, lemnul e colorat chiar si cand hartia e in umbra
  const mn = i => Math.min(d[4 * i], d[4 * i + 1], d[4 * i + 2]), M = Array(256).fill(0); for (let i = 0; i < N; i++) M[mn(i)]++;
  let nr = 0, pr = 255; while (pr > 1 && (nr += M[pr]) < N * .08) pr--;
  const al = [0, 0, 0]; let na = 0; for (let i = 0; i < N; i++) if (mn(i) >= pr) { al[0] += d[4 * i]; al[1] += d[4 * i + 1]; al[2] += d[4 * i + 2]; na++ }
  const f = al.map(v => 220 / (v / (na || 1) || 1));
  for (let i = 0; i < N; i++) { const r = d[4 * i] * f[0], v = d[4 * i + 1] * f[1], b = d[4 * i + 2] * f[2], a = Math.min(r, v, b), z = Math.max(r, v, b); g[i] = Math.max(0, Math.min(255, a - 1.2 * Math.max(0, z - a - 10))); H[g[i]]++; tot += g[i] }
  let wb = 0, sb = 0, best = -1, th = 128;
  for (let t = 0; t < 256; t++) { wb += H[t]; sb += t * H[t]; const wf = N - wb; if (!wb || !wf) continue; const v = wb * wf * (sb / wb - (tot - sb) / wf) ** 2; if (v > best) { best = v; th = t } }
  th *= .82; // hartia in umbra ramane hartie
  // subtiaza cu 1 px, ca petele luminoase din jur sa nu se lipeasca de hartie
  const m = new Uint8Array(N); for (let y = 0; y < h; y++) for (let u = 0; u < w; u++) { const i = y * w + u; m[i] = g[i] > th && (!u || g[i - 1] > th) && (u === w - 1 || g[i + 1] > th) && (!y || g[i - w] > th) && (y === h - 1 || g[i + w] > th) ? 1 : 0 }
  let top = null; const st = [];
  for (let q = 0; q < N; q++) {
    if (m[q] !== 1) continue; const px = []; m[q] = 2; st.push(q);
    while (st.length) { const i = st.pop(), u = i % w; px.push(i); if (u && m[i - 1] === 1) { m[i - 1] = 2; st.push(i - 1) } if (u < w - 1 && m[i + 1] === 1) { m[i + 1] = 2; st.push(i + 1) } if (i >= w && m[i - w] === 1) { m[i - w] = 2; st.push(i - w) } if (i < N - w && m[i + w] === 1) { m[i + w] = 2; st.push(i + w) } }
    if (!top || px.length > top.length) top = px;
  }
  if (!top) return null;
  const a = new Map; for (const i of top) { const u = i % w, y = (i - u) / w, r = a.get(y); if (!r) a.set(y, [u, u]); else { if (u < r[0]) r[0] = u; if (u > r[1]) r[1] = u } }
  const P = []; for (const [y, [l, r]] of a) P.push([l - 1, y - 1], [r + 2, y - 1], [l - 1, y + 2], [r + 2, y + 2]);
  P.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const cr = (o, p, q) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]), jum = L => { const o = []; for (const p of L) { while (o.length > 1 && cr(o[o.length - 2], o[o.length - 1], p) <= 0) o.pop(); o.push(p) } o.pop(); return o };
  const hull = [...jum(P), ...jum([...P].reverse())], arie = Math.abs(hull.reduce((s, p, i) => { const q = hull[(i + 1) % hull.length]; return s + p[0] * q[1] - q[0] * p[1] }, 0)) / 2;
  return { hull, k, w, h, n: top.length, arie };
}
/* Reduce conturul la 4 laturi, prelungind vecinii laturii care adauga cea mai mica arie. Colturile taiate dispar primele. */
function patruColturi(hull) {
  const P = hull.map(p => [...p]);
  while (P.length > 4) {
    let bi = -1, ba = 1e18, bp;
    for (let i = 0; i < P.length; i++) {
      const n = P.length, a = P[(i + n - 1) % n], b = P[i], c = P[(i + 1) % n], d = P[(i + 2) % n], ux = b[0] - a[0], uy = b[1] - a[1], vx = c[0] - d[0], vy = c[1] - d[1], z = ux * vy - uy * vx;
      if (Math.abs(z) < 1e-9) continue; const t = ((c[0] - b[0]) * vy - (c[1] - b[1]) * vx) / z, s = ((c[0] - b[0]) * uy - (c[1] - b[1]) * ux) / z;
      if (t < 0 || s < 0) continue; const p = [b[0] + ux * t, b[1] + uy * t], ar = Math.abs((c[0] - b[0]) * (p[1] - b[1]) - (c[1] - b[1]) * (p[0] - b[0])) / 2;
      if (ar < ba) { ba = ar; bi = i; bp = p }
    }
    if (bi < 0) return null; const j = (bi + 1) % P.length; P[bi] = bp; P.splice(j, 1);
  }
  if (P.length < 4) return null;
  // ordinea: stanga sus, dreapta sus, dreapta jos, stanga jos
  const cx = P.reduce((s, p) => s + p[0], 0) / 4, cy = P.reduce((s, p) => s + p[1], 0) / 4; P.sort((a, b) => Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx));
  let i0 = 0; P.forEach((p, i) => { if (p[0] + p[1] < P[i0][0] + P[i0][1]) i0 = i }); return [0, 1, 2, 3].map(i => P[(i0 + i) % 4]);
}
/* Albeste numai ce e in afara conturului hartiei; in interior nu se sterge nimic. */
function albesteFundal(raw, sc) {
  const r = conturHartie(raw, 700); if (!r || r.arie < r.w * r.h * .6 || r.n < r.arie * .6) return sc;
  const x = sc.getContext('2d'), k = sc.width / r.w, ky = sc.height / r.h, cx = r.w / 2, cy = r.h / 2; x.save(); x.fillStyle = '#fff'; x.beginPath(); x.rect(0, 0, sc.width, sc.height);
  r.hull.forEach((p, i) => { const l = Math.hypot(p[0] - cx, p[1] - cy) || 1, X = (p[0] - 2.5 * (p[0] - cx) / l) * k, Y = (p[1] - 2.5 * (p[1] - cy) / l) * ky; i ? x.lineTo(X, Y) : x.moveTo(X, Y) }); x.closePath(); x.fill('evenodd'); x.restore(); return sc;
}
