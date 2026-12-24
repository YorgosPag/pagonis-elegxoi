// ΜΕΛ-3D (#65), φάση 2: το άνοιγμα του 3D της μελέτης (ψεύτικος v3, χωρίς WebGL).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { anoixeMeleti3d } from '../../public/v3/meleti3d.js';
import { PERITHORIO } from '../../public/v3/akinito.js';

const feats = [
  { ifc: 'IfcSpace', akinito: 'A', bb: [0, 6, -8, 5, 8.9, -3] },
  { ifc: 'IfcSpace', akinito: 'B', bb: [9, 6, -8, 14, 8.9, -3] },
  { ifc: 'IfcSlab', bb: [-1, 9.0, -9, 15, 9.2, 0] },
];
const euretirio = { orofoi: [{ id: '2', onoma: 'Β', stathmes: { L: 6 }, bbox: [0, 6, -9, 15, 9.2, 0] }, { id: '3', stathmes: { L: 9.2 } }] };
const touA = f => f.akinito === 'A';

function psevtikos(log) {
  return (canvas, r) => {
    log.push(['dimiourgia', r.orofos, r.leitourgia]);
    return {
      euretirio: r.euretirio,
      orofos: async (id, m) => { log.push(['orofos', id, m]); },
      stoixeia: () => feats,
      tomi: { orizontia: v => log.push(['orizontia', v]), kouti: (on, k) => log.push(['kouti', on, k]) },
      katastrofi: () => log.push(['katastrofi']),
    };
  };
}

test('ανοίγει τον όροφο «Μόνο», κουτί τομής γύρω από το ακίνητο, χωρίς οριζόντια τομή', async () => {
  const log = [];
  const a = await anoixeMeleti3d({}, { euretirio, fortosi: async () => null, orofos: 2, einaiTouAkinitou: touA, dimiourgia: psevtikos(log) });
  assert.equal(a.ok, true);
  assert.equal(a.xoroi, 1, 'μόνο ο χώρος του ακινήτου');
  assert.deepEqual(a.kouti.min, [-PERITHORIO, 5.5, -8 - PERITHORIO]);
  assert.equal(a.kouti.max[1], 9.0, 'κάτω παρειά πλάκας οροφής');
  assert.deepEqual(log.find(x => x[0] === 'dimiourgia'), ['dimiourgia', '2', 'one']);
  assert.ok(log.some(x => x[0] === 'orizontia' && x[1] === false));
  assert.ok(log.some(x => x[0] === 'kouti' && x[1] === true));
  assert.ok(!log.some(x => x[0] === 'katastrofi'));
});

test('διακόπτης οροφής: ξανακουτί με την πλάκα οροφής', async () => {
  const a = await anoixeMeleti3d({}, { euretirio, fortosi: async () => null, orofos: '2', einaiTouAkinitou: touA, dimiourgia: psevtikos([]) });
  const b = await a.diakoptis(true);
  assert.equal(b.ok, true);
  assert.ok(b.kouti.max[1] > a.kouti.max[1]);
});

test('αποτυχίες: ποτέ μισό 3D (καταστροφή του viewer) και μήνυμα για τον άνθρωπο', async () => {
  const log = [];
  const xoris = await anoixeMeleti3d({}, { euretirio, fortosi: async () => null, orofos: 2, einaiTouAkinitou: () => false, dimiourgia: psevtikos(log) });
  assert.equal(xoris.ok, false);
  assert.match(xoris.minima, /χώρους/);
  assert.ok(log.some(x => x[0] === 'katastrofi'));
  assert.equal((await anoixeMeleti3d({}, { euretirio, orofos: 9, einaiTouAkinitou: touA, dimiourgia: psevtikos([]) })).ok, false, 'άγνωστος όροφος');
  assert.equal((await anoixeMeleti3d({}, { euretirio, orofos: 2, dimiourgia: psevtikos([]) })).ok, false, 'χωρίς κριτήριο');
  const pesmeno = await anoixeMeleti3d({}, { euretirio, orofos: 2, einaiTouAkinitou: touA, dimiourgia: () => { throw new Error('WebGL2'); } });
  assert.match(pesmeno.minima, /WebGL2/);
  const fortosiPefti = psevtikos([]);
  const a = await anoixeMeleti3d({}, { euretirio, orofos: 2, einaiTouAkinitou: touA, dimiourgia: (c, r) => ({ ...fortosiPefti(c, r), orofos: async () => { throw new Error('sha256'); } }) });
  assert.equal(a.ok, false);
  assert.match(a.minima, /sha256/);
});

test('αρχική επιλογή orofi: true σέβεται την πλάκα οροφής από την αρχή', async () => {
  const a = await anoixeMeleti3d({}, { euretirio, orofos: 2, einaiTouAkinitou: touA, orofi: true, dimiourgia: psevtikos([]) });
  assert.ok(a.kouti.max[1] > 9.2);
});

// #525: χωρίς εγχυμένη dimiourgia (όπως στην πραγματική σελίδα μελέτης), η μελέτη χρησιμοποιεί του pyrinas.js —
// άρα παίρνει ίδια γραμμή επιλογής με το κουμπί «Απομόνωση» και το μήνυμα 3D που σβήνει μόνο του, σε κάθε προβολή
// (Σχηματικό / Ρεαλιστικό), όπως και η σελίδα ελέγχων· βλ. grammi_epilogis.js και pyrinas.js (ctx.grammiEpilogis).
test('#525: χωρίς r.dimiourgia η μελέτη χρησιμοποιεί του pyrinas.js (ίδια γραμμή επιλογής, ίδιο κουμπί «Απομόνωση»)', () => {
  const p = readFileSync(new URL('../../public/v3/meleti3d.js', import.meta.url), 'utf8');
  assert.match(p, /const dimiourgia = r\.dimiourgia \|\| \(await import\('\.\/pyrinas\.js'\)\)\.dimiourgia;/);
});
