/* Scoate data, totalul, litrii si benzinaria din textul citit de pe un bon fiscal romanesc. */
const BRANDURI = [[/ROMPETROL/, 'Rompetrol'], [/LUK[O0][I1L][L1I]?/, 'Lukoil'], [/S[O0]CAR/, 'Socar'], [/GAZPR[O0]M|\bNIS PETR[O0]L/, 'Gazprom'], [/\bM[O0]L\b/, 'MOL'], [/\bAVIA\b/, 'Avia'], [/\bSHELL\b/, 'Shell'], [/\bOSCAR\b/, 'Oscar']];

function parseBon(text, azi) {
  const L = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().split('\n')
    .map(s => s.replace(/(\d)(?=ORA)/g, '$1 ').replace(/(\d)-(?=\d\d\s*=)/g, '$1.').replace(/(?<![A-Z.,])([BSOIZ])(?=[.,]\d{2})/g, m => '85012'['BSOIZ'.indexOf(m)]).replace(/(\d)\s*([.,])\s*(?=\d)/g, '$1$2').replace(/(\d)[O](?=[\d.,])/g, '$10').replace(/([.,]\d*)O/g, '$10').replace(/\s+/g, ' ').trim()).filter(Boolean);
  const val = s => +s.replace(',', '.');
  const bani = s => [...s.matchAll(/(?<![\d.,])(\d{1,3}(?:[.,]\d{3})*|\d+)[.,](\d{2})(?![\d.,])/g)].map(m => +(m[1].replace(/[.,]/g, '') + '.' + m[2]));
  const out = { date: null, lei: null, lit: null, st: null };

  /* Litrii stau deasupra valorii: "45,23 l x 7,49", iar sub ei 338,77. "l" se citeste des 1, I, | sau !,
     asa ca proba sigura e litri x pret = o valoare de pe bon. Pretul carburantului: 3-20 lei/l. */
  const FARA = /TVA|T\.V\.A|TOTAL|CARD|NUMERAR|REST|DATA|\bORA\b|C\.?I\.?F|COD FISCAL|PUNCTE|\bBUC/;
  const pretOk = v => v >= 3 && v <= 20, rot = v => Math.round(v * 10000) / 10000;
  const valori = [...new Set(L.flatMap(bani))].filter(v => v >= 10);
  const numere = s => [...s.matchAll(/(?<![\d.,])(\d{1,3})[.,](\d{1,5})(?![\d.,])|(?<![\d.,])(\d{3,7})(?![\d.,])/g)].map(m => {
    const dupa = s.slice(m.index + m[0].length), v = [];
    if (m[3]) for (const t of /1$/.test(m[3]) ? [m[3], m[3].slice(0, -1)] : [m[3]]) v.push([+t / 100, 1], [+t / 1000, 1], [+t / 10000, 1]); // virgula pierduta
    else {
      v.push([+(m[1] + '.' + m[2]), 0]);
      if (m[2].length > 2 && /[1]$/.test(m[2])) v.push([+(m[1] + '.' + m[2].slice(0, -1)), 1]); // "l" lipit, citit 1
    }
    return { v, l: /^\s*(?:[L1I|!\]\[]|LT|LITR[A-Z]*)(?![A-WYZ0-9])/.test(dupa), L: /^\s*(?:L|LT|LITR[A-Z]*)(?![A-WYZ0-9])/.test(dupa) };
  });
  const N = L.map(s => FARA.test(s) ? [] : numere(s));
  out.perechi = L.flatMap(s => [...s.matchAll(/(?<![\d.,])(\d{1,3}[.,]\d{2,4})\s*[L1I|!\]\[]?\s*[X*×%]\s*(\d{1,2}[.,]\d{2,3})(?!\d)/g)].map(m => [m[1].replace(',', '.'), m[2].replace(',', '.')]));
  let bun = null;
  for (let i = 0; i < L.length; i++) {
    const jos = [...N[i].map(n => [n, 0]), ...(N[i + 1] || []).map(n => [n, 2])];
    for (const q of N[i]) for (const [r, dist] of jos) if (r !== q) for (const [a, x] of q.v) for (const [b, y] of r.v) {
      if (!pretOk(b) || a < 1 || a > 999) continue;
      const c = valori.find(v => Math.abs(v - a * b) <= .02 + a * .0006); if (c == null) continue;
      const scor = (q.L ? 4 : q.l ? 3 : 0) - (r.L ? 3 : 0) - dist - (x && !q.l ? -1 : x) - y + (a > b ? .5 : 0) - (Math.abs(c - a * b) > .0051 ? 2 : 0) + (c * 2 >= Math.max(...valori) ? 2 : 0);
      if (!bun || scor > bun.scor || scor === bun.scor && c > bun.c) bun = { scor, a, b, c };
    }
  }
  if (bun) { out.lit = rot(bun.a); out.proba = true }
  if (out.lit == null) for (const strict of [true, false]) { // fara proba: numarul marcat cu L
    for (let i = 0; i < L.length && out.lit == null; i++) for (const n of N[i]) {
      const a = n.v[0][0]; if (n.v[0][1] || !(strict ? n.L : n.l) || a < 2 || a > 999 || valori.includes(a) && /\bLEI/.test(L[i])) continue;
      if (strict || /[X*×%]/.test(L[i])) { out.lit = rot(/\.\d{4}1$/.test(String(a)) ? Math.floor(a * 1e4) / 1e4 : a); break }
    }
  }
  if (out.lit == null) for (let i = 0; i < L.length; i++) { // cantitatea e stearsa, dar pretul si valoarea se vad
    const m = L[i].match(/[X*×]\s*(\d{1,2}[.,]\d{2,4})(?!\d)/); if (!m || FARA.test(L[i]) || /BUC/.test(L[i]) || !pretOk(val(m[1]))) continue;
    const v = [L[i], L[i + 1] || '', L[i + 2] || ''].filter(s => !FARA.test(s)).flatMap(bani).find(v => v >= 30);
    if (v) { out.lit = Math.round(v / val(m[1]) * 100) / 100; out.calculat = true; break }
  }

  const cauta = re => { for (let i = 0; i < L.length; i++) if (re.test(L[i]) && !/SUB\s*TOTAL|TVA|T\.V\.A|TAXE|REDUCER|DISCOUNT|PUNCTE/.test(L[i])) {
    const n = bani(L[i]); if (n.length) return n[n.length - 1];
    const u = L[i + 1] && !/TVA|REST/.test(L[i + 1]) ? bani(L[i + 1]) : []; if (u.length) return u[u.length - 1] } return null };
  out.lei = cauta(/T[O0]TA[L1I]/) ?? cauta(/\bCARD\b|NUMERAR|\bCASH\b/);
  if (out.lei == null && bun) out.lei = bun.c;
  if (out.lei != null && !(out.lei > 0)) out.lei = null;

  const lim = new Date(azi + 'T12:00'), veche = new Date(lim); veche.setFullYear(veche.getFullYear() - 3);
  // data e de obicei jos, langa ora; literele confundate cu cifre se corecteaza doar in grupuri care arata a data
  const zile = [], cif = t => +t.replace(/[OQD]/g, '0').replace(/[IL|!]/g, '1').replace(/S/g, '5').replace(/B/g, '8').replace(/Z/g, '2');
  const ora = /(?<!\d)[0-2]?\d\s?[:;]\s?[0-5]\d(?!\d)|\bORA\b/, C = '[\\dOQDIL|!SBZ]';
  const reData = new RegExp(`(?<![A-Z\\d.,])(?:(${C}{1,2})\\s?[-./ ]\\s?(${C}{1,2})\\s?[-./ ]\\s?(2${C}{3}|2\\d)|(2${C}{3})\\s?[-./]\\s?(${C}{1,2})\\s?[-./]\\s?(${C}{1,2}))(?!\\d|[.,]\\d)`, 'g');
  L.forEach((s, i) => {
    for (const m of s.replace(/DATA(?=[\d:])/g, 'DATA ').matchAll(reData)) {
      if ((m[0].match(/\d/g) || []).length < 4) continue;
      const sep = m[0].match(/[-./]/g) || []; if (sep.length === 1 || sep.length > 1 && sep[0] !== sep[1]) continue; // o liniuta pierduta: nu ghici
      const [d, l, a] = (m[1] ? [m[1], m[2], m[3]] : [m[6], m[5], m[4]]).map(cif), an = a < 100 ? 2000 + a : a, t = new Date(an, l - 1, d, 12);
      if (t.getMonth() !== l - 1 || t.getDate() !== d || t > lim || t < veche) continue;
      const scor = 2 * i / L.length + (/\bDATA\b/.test(s) ? 2 : 0) + (ora.test(s) ? 2 : ora.test(L[i + 1] || '') || ora.test(L[i - 1] || '') ? 1 : 0) - (lim - t > 150 * 864e5 ? 3 : 0) - (/VALABIL|EXPIR|AUTORIZ|PROMO/.test(s) ? 5 : 0);
      zile.push({ scor, rand: i, v: `${an}-${String(l).padStart(2, '0')}-${String(d).padStart(2, '0')}` });
    }
  });
  const pune = (an, l, d, scor, dedus) => { const t = new Date(an, l - 1, d, 12); if (t.getMonth() !== l - 1 || t.getDate() !== d || t > lim || t < veche) return false;
    zile.push({ scor: scor - (lim - t > 150 * 864e5 ? 3 : 0), dedus, v: `${an}-${String(l).padStart(2, '0')}-${String(d).padStart(2, '0')}` }); return true };
  // pe randul DATA se accepta si liniute pierdute: 1912-2026
  L.forEach((s, i) => { if (!/DATA/.test(s)) return; const m = s.replace(/.*?DATA/, '').match(/(?<!\d)([0-3]\d)[^\dA-Z]?([01]\d)[^\dA-Z]?(20\d\d)(?!\d)/); if (m && !zile.some(z => z.rand === i)) pune(+m[3], +m[2], +m[1], 3) });
  /* Codul ID BF: seria casei (10 cifre), AAAALLZZHHMMSS, nr. Z (4), nr. bon (4). Anul e adesea sub stampila:
     daca iese vechi sau ilizibil, se deduce cel mai recent an posibil. */
  L.forEach((s, i) => { const m = s.replace(/(\d) (?=\d)/g, '$1').match(/(\d{0,4})(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])([01]\d|2[0-3])[0-5]\d[0-5]\d\d{8}(?!\d)/); if (!m) return;
    const l = +m[2], d = +m[3], an = /^20\d\d$/.test(m[1]) ? +m[1] : 0, t = an && new Date(an, l - 1, d, 12);
    if (t && t <= lim && lim - t <= 150 * 864e5) return void pune(an, l, d, 3 + 2 * i / L.length);
    const y = lim.getFullYear(); if (!pune(y, l, d, 2.5, true)) pune(y - 1, l, d, 2.5, true) });
  out.zile = zile; out.bani = L.flatMap(bani); out.val = bun?.c ?? null;
  out.alte = L.flatMap((s, i) => /SUB\s*T[O0]TA|\bCARD\b/.test(s) && !/AUTORIZ|TVA/.test(s) ? bani(s).slice(-1) : []);
  zile.sort((a, b) => b.scor - a.scor); if (zile.length) { out.date = zile[0].v; out.veche = lim - new Date(out.date + 'T12:00') > 150 * 864e5 }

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

/* Litri x pret trebuie sa dea o valoare de pe bon. Daca nu da, incearca cifrele care se confunda la citire (9 cu 8, 0, 3...)
   si intoarce varianta cu cele mai putine inlocuiri; daca doua variante sunt la fel de bune, nu alege. */
const CONFUZ = { 0: '8963', 1: '74', 2: '7', 3: '895', 4: '1', 5: '6398', 6: '580', 7: '12', 8: '03695', 9: '0835' };
function corecteazaLitri(perechi, valori) {
  const cost = (a, b) => { if (a.length !== b.length) return 99; let c = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) { if (!CONFUZ[a[i]]?.includes(b[i])) return 99; c++ } return c };
  const g = new Map;
  for (const [q, pr] of perechi) {
    const [qi, qz] = q.split('.'), k = 10 ** qz.length, lung = qi.length + qz.length, P = new Set([pr]);
    for (let i = 0; i < pr.length; i++) for (const c of CONFUZ[pr[i]] || '') P.add(pr.slice(0, i) + c + pr.slice(i + 1));
    for (const p of P) { if (+p < 3 || +p > 20) continue;
      for (const v of valori) for (let n = Math.ceil((v - .0051) / +p * k); n <= (v + .0051) / +p * k; n++) {
        const s = String(n).padStart(lung, '0'), c = cost(qi + qz, s) + cost(pr.replace('.', ''), p.replace('.', '')); if (c > 4) continue;
        const l = n / k, x = g.get(l) || { l, v, c, nr: 0 }; x.c = Math.min(x.c, c); x.nr++; g.set(l, x) } }
  }
  const o = [...g.values()].sort((a, b) => a.c - b.c || b.nr - a.nr);
  return o.length && !(o[1] && o[1].c === o[0].c && o[1].nr === o[0].nr) ? o[0] : null;
}

/* Pune cap la cap mai multe citiri ale aceluiasi bon: valorile confirmate si data votata castiga. */
function combina(texte, azi) {
  const p = texte.map(t => parseBon(t, azi)), u = texte.length > 1 ? parseBon(texte.join('\n'), azi) : p[0], tot = [...p, u];
  const calc = p.filter(x => x.calculat), l = tot.find(x => x.proba) || calc.find((x, i) => calc.some((y, j) => j !== i && y.lit === x.lit)) || p.find(x => x.lit != null && !x.calculat), out = { lit: l?.lit ?? null, proba: !!l?.proba, calculat: !!l?.calculat };
  const voturi = (lista) => { const m = new Map; for (const [v, s] of lista) m.set(v, (m.get(v) || 0) + s); return [...m].sort((a, b) => b[1] - a[1]) };
  /* Totalul apare de mai multe ori pe bon (valoare, subtotal, total, card): o cifra citita gresit pierde la vot.
     Nu poate fi mai mic decat valoarea carburantului, decat daca bonul are o reducere. */
  const deCate = v => p.reduce((s, x) => s + x.bani.filter(b => b === v).length, 0), min = tot.find(x => x.val)?.val ?? 0, red = /REDUCER|DISCOUNT/i.test(texte.join(' '));
  const cand = p.flatMap(x => [[x.lei, 1], [x.val, .1], ...x.alte.map(v => [v, .5])]).filter(([v]) => v != null && v > 0 && (red || v >= min - .05));
  out.lei = voturi(cand.concat([...new Set(cand.map(x => x[0]))].map(v => [v, deCate(v) * .5])))[0]?.[0] ?? (min || null);
  // totalul difera de valoarea carburantului printr-o singura cifra usor de confundat si apare mai rar: e aceeasi suma
  if (min && out.lei != null && out.lei !== min && deCate(min) >= deCate(out.lei)) {
    const a = out.lei.toFixed(2), b = min.toFixed(2), dif = [...a].map((x, i) => [x, b[i]]).filter(([x, y]) => x !== y);
    if (a.length === b.length && dif.length === 1 && CONFUZ[dif[0][0]]?.includes(dif[0][1])) out.lei = min;
  }
  if (!out.proba) {
    const nr = new Map; for (const v of p.flatMap(x => x.bani)) if (v >= 10) nr.set(v, (nr.get(v) || 0) + 1);
    const c = corecteazaLitri(p.flatMap(x => x.perechi), [...nr].filter(([, n]) => n > 1).map(([v]) => v));
    if (c) { out.lit = c.l; out.proba = true; out.calculat = false; out.corectat = c.c > 0 }
  }
  out.leiSigur = out.lei != null && deCate(out.lei) > 1;
  out.st = voturi(p.filter(x => x.st).map(x => [x.st, 1]))[0]?.[0] ?? null;
  const z = voturi(p.flatMap(x => x.zile.map(q => [q.v, q.scor])));
  out.date = z[0]?.[0] ?? null; out.dataSigura = p.reduce((s, x) => s + x.zile.filter(q => q.v === out.date).length, 0) > 1; out.dubiu = z.length > 1 && z[1][1] > z[0][1] * .5 || !!z.length && p.every(x => x.zile.every(q => q.v !== out.date || q.dedus));
  out.veche = !!out.date && new Date(azi + 'T12:00') - new Date(out.date + 'T12:00') > 150 * 864e5;
  return out;
}

let motor = null, stins;
async function citesteText(img, progres, mod = '6') {
  clearTimeout(stins);
  const b = new URL('ocr/', document.baseURI).href;
  try {
    motor ||= (async () => {
      if (!window.Tesseract) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = b + 'tesseract.min.js'; s.onload = ok; s.onerror = () => { s.remove(); no(Error('retea')) }; document.head.append(s) });
      const w = await Tesseract.createWorker('ron', 1, { workerPath: b + 'worker.min.js', corePath: b, langPath: b.slice(0, -1), workerBlobURL: false, cacheMethod: 'none', logger: m => { if (m.status === 'recognizing text') motor?.p?.(m.progress) } });
      return w;
    })();
    motor.p = progres;
    const w = await motor; await w.setParameters({ tessedit_pageseg_mode: mod, preserve_interword_spaces: '1' });
    const r = await w.recognize(img);
    stins = setTimeout(() => { motor?.then(w => w.terminate()); motor = null }, 60000); // elibereaza memoria telefonului
    return r.data.text;
  } catch (e) { motor?.then(w => w.terminate()).catch(() => {}); motor = null; throw e }
}

if (typeof module !== 'undefined') module.exports = { parseBon, combina };
