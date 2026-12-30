// node test/client.test.js  (firme inventate)
const assert = require('assert'), { cuiValid, citesteClient } = require('../client.js');
assert(cuiValid('RO12345674')); assert(!cuiValid('12345678')); assert(!cuiValid(''));
const N = 'FIRMA EXEMPLU S.R.L.', bon = (c, n) => `BENZINARIE TEST SRL\nCIF: RO11201891\n${c}\nTOTAL 100,00\n${n}\nVISA`;
for (const [c, n] of [['CIF CLIENT: RO12345674', 'CLIENT: FIRMA EXEMPLU S.R.L.'], ['CIF CI IENT RO12345674', 'LIENT: FIRMA EXEMPLU S.R.L. |'], ['CLIENT C.U.I./C.I.F.:     RO12345674', 'NUME CLIENT:FIRMA EXEMPLU S. R. L.'], ['CLIENT C.U. 1, /C.LF.:   R012345674 |', 'NUME CLIENT:FIRMA EXEMPLU S.R.L'], ['CIF CLIENT:\n12345674', 'CLIENT: FIRMA EXEMPLU SRL']]) {
  const r = citesteClient([bon(c, n)]); assert.deepStrictEqual([c, r.cui, r.cl], [c, 'RO12345674', N]) }
let r = citesteClient([bon('CIF CLIENT: RO123456Z4', '')]); assert.strictEqual(r.cui, null);
r = citesteClient([bon('CIF CLIENT: RO12845674', 'CLIENT: F1RMA')], [{ cl: N, cui: 'RO12345674' }]); assert.deepStrictEqual([r.cui, r.cl], ['RO12345674', N]);
r = citesteClient(['FIRMA EXEMPLU', 'F1RMA EXEMPLU', 'FIRMA EXENPLU'].map(n => bon('CIF CLIENT: RO12345674', 'CLIENT: ' + n + ' S.R.L.'))); assert.strictEqual(r.cl, N);
r = citesteClient(['PETROM SRL\nCIF RO11201891\nTOTAL 10,00\nCOPIE CLIENT']); assert.deepStrictEqual([r.cui, r.cl], [null, null]);
console.log('client: toate testele au trecut');
