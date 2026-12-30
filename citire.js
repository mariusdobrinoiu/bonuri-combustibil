/* Scoate data, totalul, litrii si benzinaria din textul citit de pe un bon fiscal romanesc. */
const BRANDURI = [[/ROMPETROL/, 'Rompetrol'], [/LUK[O0][I1L][L1I]?/, 'Lukoil'], [/S[O0]CAR/, 'Socar'], [/GAZPR[O0]M|\bNIS PETR[O0]L/, 'Gazprom'], [/\bM[O0]L\b/, 'MOL'], [/\bAVIA\b/, 'Avia'], [/\bSHELL\b/, 'Shell'], [/\bOSCAR\b/, 'Oscar']];

function parseBon(text, azi) {
  const L = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().split('\n')
    .map(s => s.replace(/(\d)\s*([.,])\s*(?=\d)/g, '$1$2').replace(/(\d)[O](?=[\d.,])/g, '$10').replace(/([.,]\d*)O/g, '$10').replace(/\s+/g, ' ').trim()).filter(Boolean);
  const val = s => +s.replace(',', '.');
  const bani = s => [...s.matchAll(/(?<![\d.,])(\d{1,3}(?:[.,]\d{3})*|\d+)[.,](\d{2})(?![\d.,])/g)].map(m => +(m[1].replace(/[.,]/g, '') + '.' + m[2]));
  const out = { date: null, lei: null, lit: null, st: null };

  // cantitate x pret; pretul carburantului e intre 3 si 20 lei/l
  let prod = null;
  for (const s of L) {
    const m = s.match(/(\d{1,4}[.,]\d{1,3})\s*([A-Z1]{0,6})\.?\s*[X*×]\s*(\d{1,4}[.,]\d{1,4})/);
    if (!m) continue;
    let a = val(m[1]), b = val(m[3]);
    const pret = v => v >= 3 && v <= 20, litri = /^(L|1|LT|LITR.*)$/.test(m[2]);
    if (!pret(b) && pret(a) && !litri) [a, b] = [b, a];
    if (pret(b) && a >= 1 && (litri || a > 3) && (!prod || a * b > prod.lit * prod.pret)) prod = { lit: a, pret: b };
  }
  if (prod) out.lit = prod.lit;
  else for (const s of L) { const m = s.match(/(?<![\d.,])(\d{1,3}[.,]\d{2,3})\s*(L|LT|LITRI)\b/); if (m && val(m[1]) >= 1) { out.lit = val(m[1]); break } }

  const cauta = re => { for (let i = 0; i < L.length; i++) if (re.test(L[i]) && !/SUB\s*TOTAL|TVA|T\.V\.A|TAXE|REDUCER|DISCOUNT|PUNCTE/.test(L[i])) {
    const n = bani(L[i]); if (n.length) return n[n.length - 1];
    const u = L[i + 1] && !/TVA|REST/.test(L[i + 1]) ? bani(L[i + 1]) : []; if (u.length) return u[u.length - 1] } return null };
  out.lei = cauta(/T[O0]TA[L1I]/) ?? cauta(/\bCARD\b|NUMERAR|\bCASH\b/);
  if (prod) {
    const calc = prod.lit * prod.pret, ap = L.flatMap(bani).find(n => Math.abs(n - calc) <= .03);
    if (out.lei == null && ap != null) out.lei = ap;
  }
  if (out.lei != null && !(out.lei > 0)) out.lei = null;

  const lim = new Date(azi + 'T12:00'), veche = new Date(lim); veche.setFullYear(veche.getFullYear() - 3);
  const zile = [];
  for (const s of L) for (const m of s.matchAll(/(?<!\d)(?:(\d{1,2})[-./ ](\d{1,2})[-./ ](20\d\d|\d\d)|(20\d\d)[-./](\d{1,2})[-./](\d{1,2}))(?!\d)/g)) {
    const [d, l, a] = m[1] ? [+m[1], +m[2], +m[3]] : [+m[6], +m[5], +m[4]], an = a < 100 ? 2000 + a : a, t = new Date(an, l - 1, d, 12);
    if (t.getMonth() === l - 1 && t.getDate() === d && t <= lim && t >= veche) zile.push({ p: /DATA/.test(s) ? 0 : 1, v: `${an}-${String(l).padStart(2, '0')}-${String(d).padStart(2, '0')}` });
  }
  zile.sort((a, b) => a.p - b.p); if (zile.length) out.date = zile[0].v;

  const tot = L.join('\n');
  for (const [re, n] of BRANDURI) if (re.test(tot)) { out.st = n; break }
  if (!out.st) { // OMV si Petrom au aceeasi firma pe bon
    const rest = tot.replace(/[O0]MV\s*PETR[O0]M/g, '');
    const o = /\b[O0]MV\b/.test(rest), p = /PETR[O0]M\b/.test(rest);
    out.st = o && !p ? 'OMV' : p && !o ? 'Petrom' : /[O0]MV\s*PETR[O0]M/.test(tot) || o && p ? 'OMV Petrom' : null;
  }
  if (!out.st) { const f = L.slice(0, 6).find(s => /\bS\.?\s?R\.?\s?L\b|\bS\.?\s?A\.?$/.test(s)); if (f) out.st = f.replace(/^S\.?\s?C\.?\s+/, '').replace(/\s*\bS\.?\s?(R\.?\s?L|A)\b.*$/, '').replace(/[^A-Z0-9 &.-]/g, '').trim().slice(0, 40) || null }
  return out;
}

let motor = null, stins;
async function citesteText(img, progres) {
  clearTimeout(stins);
  const b = new URL('ocr/', document.baseURI).href;
  try {
    motor ||= (async () => {
      if (!window.Tesseract) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = b + 'tesseract.min.js'; s.onload = ok; s.onerror = () => { s.remove(); no(Error('retea')) }; document.head.append(s) });
      const w = await Tesseract.createWorker('ron', 1, { workerPath: b + 'worker.min.js', corePath: b, langPath: b.slice(0, -1), workerBlobURL: false, cacheMethod: 'none', logger: m => { if (m.status === 'recognizing text') motor?.p?.(m.progress) } });
      await w.setParameters({ tessedit_pageseg_mode: '6', preserve_interword_spaces: '1' });
      return w;
    })();
    motor.p = progres;
    const w = await motor, r = await w.recognize(img);
    stins = setTimeout(() => { motor?.then(w => w.terminate()); motor = null }, 60000); // elibereaza memoria telefonului
    return r.data.text;
  } catch (e) { motor?.then(w => w.terminate()).catch(() => {}); motor = null; throw e }
}
