/* Clientul de pe bon: nume si CUI/CIF. CUI-ul romanesc are cifra de control, deci o citire gresita se poate depista. */
function cuiCifre(s) { return String(s || '').toUpperCase().replace(/^\s*R[O0Q]\s*/, '').replace(/\D/g, '') }
function cuiValid(s) {
  const c = cuiCifre(s); if (!/^[1-9]\d{3,9}$/.test(c)) return false;
  const a = c.slice(0, -1).padStart(9, '0'); let t = 0; for (let i = 0; i < 9; i++) t += a[i] * '753217532'[i];
  return t * 10 % 11 % 10 === +c.slice(-1);
}
function curataNume(s) {
  return s.replace(/[|_*"~]/g, ' ').replace(/\s+/g, ' ').replace(/\bS\s?[.,]?\s?R\s?[.,]?\s?L\b\s?[.,]*.*$/, 'S.R.L.').replace(/\bS\s?[.,]\s?A\s?[.,]*\s*$/, 'S.A.').replace(/^[^A-Z0-9]+|[^A-Z0-9.)]+$/g, '').slice(0, 60);
}
/* texte: citirile aceluiasi bon; cunoscuti: [{cl, cui}] din bonurile salvate */
function citesteClient(texte, cunoscuti = []) {
  const voturi = new Map, nume = []; let scris = false;
  const vot = (c, p) => voturi.set(c, (voturi.get(c) || 0) + p), stiut = new Set(cunoscuti.map(k => cuiCifre(k.cui)));
  for (const t of texte) {
    const L = t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().split('\n').map(s => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
    L.forEach((s, i) => {
      const m = s.match(/(?:[LI1]\s?[LI1]?ENT|CUMPARATOR|BENEFICIAR)(?![A-Z])\s*(.*)$/); if (!m) return;
      const inainte = s.slice(0, m.index), rest = m[1], eCui = /C\.?\s?[UI1L]\.?\s?[IF1L]/.test(inainte + ' ' + rest.slice(0, 22)) || /^\W*R[O0Q]\s?\d/.test(rest);
      if (eCui) {
        scris = true;
        const q = [rest, L[i + 1] || ''].map(z => z.match(/(?:R[O0Q]\s?)?([\dOQDISBZ$?]{4,10})\W*$/)).find(z => z && (z[1].match(/\d/g) || []).length >= 4); if (!q) return;
        const c = q[1].replace(/[OQD]/g, '0').replace(/I/g, '1').replace(/[S$]/g, '5').replace(/B/g, '8').replace(/[Z?]/g, '2');
        if (cuiValid(c)) return vot(c, stiut.has(c) ? 4 : 2);
        const v = new Set; for (let j = 0; j < c.length; j++) for (const x of CONFUZ_CUI[c[j]] || '') { const z = c.slice(0, j) + x + c.slice(j + 1); if (cuiValid(z)) v.add(z) }
        const k = [...v].filter(z => stiut.has(z)); if (k.length === 1) vot(k[0], 3); else for (const z of v) vot(z, .9 / v.size);
      } else {
        const n = curataNume(rest.replace(/^[\s:;.,]+/, '')); if (/[A-Z]{3}/.test(n) && !/^(COPIE|EXEMPLAR|FIDEL|CARD)/.test(n)) { nume.push(n); scris = true }
      }
    });
  }
  const o = [...voturi].sort((a, b) => b[1] - a[1]), cui = o.length && o[0][1] >= .9 && !(o[1] && o[1][1] > o[0][1] * .6) ? o[0][0] : null;
  // numele: vot pe fiecare cuvant, intre citirile cu acelasi numar de cuvinte
  let cl = null; const k = cui && cunoscuti.find(x => cuiCifre(x.cui) === cui && x.cl);
  if (k) cl = k.cl; else if (nume.length) {
    const g = new Map; for (const n of nume) { const w = n.split(' '); g.set(w.length, [...(g.get(w.length) || []), w]) }
    const b = [...g.values()].sort((a, b) => b.length - a.length)[0];
    cl = b[0].map((_, i) => { const m = new Map; for (const w of b) m.set(w[i], (m.get(w[i]) || 0) + 1); return [...m].sort((a, b) => b[1] - a[1])[0][0] }).join(' ');
  }
  return { cui: cui && 'RO' + cui, cl, scris };
}
const CONFUZ_CUI = { 0: '8963', 1: '74', 2: '7', 3: '895', 4: '1', 5: '6398', 6: '580', 7: '12', 8: '03695', 9: '0835' };
if (typeof module !== 'undefined') module.exports = { cuiValid, citesteClient, curataNume };
