// node test/citire.test.js
const assert = require('assert'), { parseBon, combina } = require('../citire.js');
const bon = (q, v = '338,77') => `OMV PETROM MARKETING SRL\nCIF RO11201891\n${q}\nMOTORINA   ${v} A\nTOTAL LEI  ${v}\nTVA A 21%  58,79\nCARD  ${v}\nDATA: 12-12-2026`;
const lit = [
  ['45,23 L X 7,49', 45.23], ['45,23 l x 7,49', 45.23], ['45,23 1 X 7,49', 45.23], ['45,23 | X 7,49', 45.23], ['45,23 I x 7,49', 45.23],
  ['45,231 X 7,49', 45.23], ['45,2301 X 7,49', 45.23], ['45.230L X 7.490', 45.23], ['45,23 L % 7,49', 45.23], ['45,23 L 7,49', 45.23],
  ['45,23 L', 45.23], ['4523 L X 7,49', 45.23], ['7,49 X 45,23 L', 45.23], ['45,23 L\nX 7,49 LEI/L', 45.23], ['CANT 45,23 l', 45.23],
  ['45,23 L X 7,4#', 45.23], ['MOTORINA', null],
];
for (const [q, e] of lit) { const r = parseBon(bon(q), '2026-12-30'); assert.deepStrictEqual([q, r.lit, r.lei, r.date, !!r.calculat], [q, e, 338.77, '2026-12-12', false]) }
let r = parseBon(bon('4#,## L X 7,49'), '2026-12-30'); assert.deepStrictEqual([r.lit, r.calculat], [45.23, true]);
r = parseBon('LUKOIL\n7,50 L X 7,50\nMOTORINA 56,25\nTOTAL 56,25', '2026-12-30'); assert.strictEqual(r.lit, 7.5);
r = parseBon('ROMPETROL\n38,41 l x 7,259\nEFIX 95\n278,82 B\nAPA PLATA 0,5L\n2,000 BUC X 5,50\n11,00 B\nTOTAL 289,82', '2026-12-30'); assert.deepStrictEqual([r.lit, r.lei], [38.41, 289.82]);
r = parseBon('MAGAZIN SRL\nAPA PLATA 0,5L\n2,000 BUC X 5,50\n11,00\nTOTAL 11,00', '2026-12-30'); assert.strictEqual(r.lit, null);
for (const q of ['35.3504 L x 8.99', '35.3504 L X B.99=', '35.3504 l x 8.99', '35.3504L x 8.99', '35.3504Lx8.99', '35.35041 x 8.99', '35.3504 1 x 8.99', '35.3504 | x 8.99', '353504 L x 8.99', '3535041 x 8.99', '35.3504 L x 899', '35.3504 L x B.99', '35.3504 L', '35 .3504 L x 8. 99'])
  for (const t of [`EFIX MOTORINA  317.80 A\n${q}`, `EFIX MOTORINA\n${q}\n317.80 A`, `EFIX MOTORINA\n${q}   317.80 A`]) {
    const r = parseBon(`ROMPETROL DOWNSTREAM SRL\n${t}\nTOTAL 317.80\nTVA 55.16\nCARD 317.80\n28-12-2026 14:22`, '2026-12-30');
    assert.deepStrictEqual([t, r.lit, r.lei, r.date, r.st], [t, 35.3504, 317.8, '2026-12-28', 'Rompetrol']) }
const data = [
  ['12-12-2026 14:22', '2026-12-12'], ['DATA:12.12.2026ORA:14:22', '2026-12-12'], ['DATA 12/12/26', '2026-12-12'], ['12 - 12 - 2026  14:22:31', '2026-12-12'],
  ['I2-l2-2O26 14:22', '2026-12-12'], ['2026-12-12\n14:22', '2026-12-12'], ['BF 0123 Z 0456', null], ['31-02-2026 10:00', null],
];
for (const [q, e] of data) { const t = 'PETROM\n45,23 L X 7,49\nMOTORINA 338,77\nTOTAL 338,77\nCARD 338,77\n' + q; assert.deepStrictEqual([q, parseBon(t, '2026-12-30').date], [q, e]) }
assert.strictEqual(parseBon('PETROM\nPROMOTIE DIN 01.11.2026\nTOTAL 338,77\nCARD 338,77\n12-12-2026 14:22', '2026-12-30').date, '2026-12-12');
// data, ora si codurile sunt inventate, in formatul Rompetrol: valoarea pe acelasi rand cu litrii, data si in ID BF
const rp = (q, d, id) => `ROMPETROL DOWNSTREAM SRL\nEFIX BENZINA 95\n${q}\nSUBTOTAL  317.80\nTOTAL LEI  317.80\nCARD  317.80\nREST 0.00\nID BF: ${id}\n${d}\nTD:00111111`;
r = combina([rp('35.3504 L X 8.99= 317.80 A', 'DATA: 17-12-2026 ORA: 10:20:30', '111111111120261217102030' + '00010002')], '2026-12-30');
assert.deepStrictEqual([r.lit, r.lei, r.date, r.proba, r.dubiu, r.veche], [35.3504, 317.8, '2026-12-17', true, false, false]);
r = combina([rp('35.3504 L X 8-99= 3I7.8p A', 'DATA: 1#-#2-2#26', '111111111120261217102030' + '00010002')], '2026-12-30');
assert.deepStrictEqual([r.lit, r.lei, r.date], [35.3504, 317.8, '2026-12-17']);
r = combina(['TOTAL LEI 311.60', 'TOTAL LEI 37.80', 'TOTAL LEI 1.80'].map(t => rp('35.3504 L X 8.99= 317.80 A', '', '').replace(/TOTAL LEI  317.80/, t)), '2026-12-30');
assert.deepStrictEqual([r.lei, r.leiSigur], [317.8, true]);
r = combina(['LUKOIL\n40,00 L X 7,50\nMOTORINA 300,00\nCAFEA 12,50\nSUBTOTAL 312,50\nTOTAL 312,50\nNUMERAR 350,00\nREST 37,50'], '2026-12-30'); assert.deepStrictEqual([r.lei, r.lit], [312.5, 40]);
r = combina(['LUKOIL\n40,00 L X 7,50\nMOTORINA 300,00\nREDUCERE -10,00\nTOTAL 290,00\nCARD 290,00'], '2026-12-30'); assert.strictEqual(r.lei, 290);
for (const [d, id, e, dub] of [['DATA: 1712-2026 IRA', '#1 2 25121710203000010002', '2026-12-17', false], ['DATA: 1#+3#26', '12025121710203000010002', '2026-12-17', true], ['DATA: 17-12-2026', '', '2026-12-17', false]]) {
  r = combina([rp('35.3504 L X 8.99= 317.80 A', d, id)], '2026-12-30'); assert.deepStrictEqual([d, r.date, r.dubiu], [d, e, dub]) }
assert.strictEqual(combina([rp('35.3504 L X 8.99= 317.80 A', '', '111111111120251220102030' + '00010002')], '2026-01-05').date, '2025-12-20');
r = combina([1, 2].map(() => 'OMV\n40,00 L X 7,50\nMOTORINA 300,00\nTOTAL 300,08\nCARD 3#0,00'), '2026-12-30'); assert.strictEqual(r.lei, 300);
r = combina(['OMV\n40,00 L X 7,50\nMOTORINA 300,00\nCAFEA 8,00\nSUBTOTAL 308,00\nTOTAL 308,00\nCARD 308,00'], '2026-12-30'); assert.strictEqual(r.lei, 308);
// fontul OMV: 9 se citeste 0, 8 sau 3 (cifre inventate: 49,1906 x 7,95 = 391,07)
for (const q of ['40,1806 L X 7,85', '49,1006 L X 7,95', '48, 1806 L X 7,85', '49,1906 L X 7,96']) {
  r = combina([`S.C. OMV PETROM MARKETING S.R.L.\nOMV 5 TEST\n* 2 OMV MAXXMOTION 95\n${q}   391,07 A\nTOTAL: 391,07\nCARTE CREDIT 391,07\n2026.12.11 08:10:20`], '2026-12-30');
  assert.deepStrictEqual([q, r.lit, r.lei, r.proba, r.corectat, r.st, r.date], [q, 49.1906, 391.07, true, true, 'OMV', '2026-12-11']) }
r = combina([rp('5.3504 L X 8.99= 317.80', '', ''), rp('35.3504 L X 8.99= 317.80', '17-12-2026 10:20', '')], '2026-12-30');
assert.deepStrictEqual([r.lit, r.proba, r.date], [35.3504, true, '2026-12-17']);
console.log('toate testele au trecut');
