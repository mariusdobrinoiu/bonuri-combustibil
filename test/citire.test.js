// node test/citire.test.js
const assert = require('assert'), { parseBon } = require('../citire.js');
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
console.log('toate testele au trecut');
