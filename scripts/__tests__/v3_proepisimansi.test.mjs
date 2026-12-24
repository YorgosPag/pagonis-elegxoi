// ΣΕΛ-ΔΙΑΤ (#679): η κοινή, καθαρή λογική προ-επισήμανσης (χωρίς εισαγωγές· η σύνδεση με τη σελίδα: v3_sel_diat).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { proepisimansi, kleidiStoxou, ENTASI_POLLON } from '../../public/v3/proepisimansi.js';

const katagrafi = () => { const l = []; const f = s => { l.push(s); return true; }; f.l = l; return f; };

test('kleidiStoxou: ένα ή πολλά στοιχεία, ανεξάρτητα από σειρά και διπλά', () => {
  assert.equal(kleidiStoxou({ orofos: '1', id: 4 }), '1#4');
  assert.equal(kleidiStoxou({ orofos: 1, ids: [9, 2, 9] }), '1#2,9');
  assert.equal(kleidiStoxou({ orofos: 1, ids: [] }), '');
  assert.equal(kleidiStoxou(null), '');
});

test('perase φωτίζει μία φορά, fyge σβήνει μία φορά', () => {
  const fotise = katagrafi(), P = proepisimansi({ fotise });
  assert.equal(P.perase({ orofos: '1', ids: [1, 2] }), true);
  assert.equal(P.perase({ orofos: '1', ids: [2, 1] }), false);   // ίδιος στόχος: κανένα νέο μήνυμα
  assert.equal(P.fyge(), true);
  assert.equal(P.fyge(), false);
  assert.deepEqual(fotise.l, [{ orofos: '1', ids: [1, 2] }, null]);
});

test('καμία νέα προ-επισήμανση όσο κινείται η κάμερα', () => {
  let kin = true;
  const fotise = katagrafi(), P = proepisimansi({ fotise, kineitai: () => kin });
  assert.equal(P.perase({ orofos: '1', id: 3 }), false);
  assert.deepEqual(fotise.l, []);
  kin = false;
  assert.equal(P.perase({ orofos: '1', id: 3 }), true);
  assert.equal(P.trexon(), '1#3');
});

test('άρνηση του 3D (fotise → false) δεν κρατά στόχο', () => {
  const P = proepisimansi({ fotise: s => (s ? false : true) });
  assert.equal(P.perase({ orofos: '1', id: 3 }), false);
  assert.equal(P.trexon(), '');
});

test('κενός στόχος = έξοδος', () => {
  const fotise = katagrafi(), P = proepisimansi({ fotise });
  P.perase({ orofos: '2', id: 0 });
  P.perase(null);
  assert.deepEqual(fotise.l, [{ orofos: '2', id: 0 }, null]);
});

test('ελαφριά απόχρωση για πολλά στοιχεία', () => {
  assert.ok(ENTASI_POLLON > 0 && ENTASI_POLLON < 1);
});

test('akyrose (#690): το 3D πήρε τον φωτισμό → η ίδια γραμμή ξαναφωτίζει, χωρίς σβήσιμο', () => {
  const fotise = katagrafi(), P = proepisimansi({ fotise });
  P.perase({ orofos: '1', id: 3 });
  P.akyrose();                                   // π.χ. ο δείκτης πέρασε πάνω από το 3D και άλλαξε τον φωτισμό
  assert.equal(P.trexon(), '');
  assert.equal(P.fyge(), false);                 // τίποτα να σβήσει: ο φωτισμός είναι πλέον του 3D
  assert.equal(P.perase({ orofos: '1', id: 3 }), true);
  assert.deepEqual(fotise.l, [{ orofos: '1', id: 3 }, { orofos: '1', id: 3 }]);
});

test('ev (#690/#696): κάθε γεγονός perasma της μηχανής ακυρώνει την προ-επισήμανση· lyse αποσυνδέει', () => {
  const akr = {}, ev = { on: (t, f) => { (akr[t] ??= []).push(f); return () => { akr[t] = akr[t].filter(g => g !== f); }; } };
  const fotise = katagrafi(), P = proepisimansi({ fotise, ev });
  assert.equal(akr.perasma.length, 1);
  P.perase({ orofos: '1', id: 3 });
  akr.perasma.forEach(f => f({ orofos: '1', id: 7 }));   // ο δείκτης πέρασε πάνω από άλλο στοιχείο στο 3D
  assert.equal(P.trexon(), '');
  assert.equal(P.perase({ orofos: '1', id: 3 }), true, 'η ίδια γραμμή ξαναφωτίζει');
  P.lyse();
  assert.equal(akr.perasma.length, 0);
  assert.doesNotThrow(() => proepisimansi({ fotise }).lyse(), 'χωρίς ev: τίποτα');
});

test('pyrinas (#696): δίνει το ev της μηχανής στο proepisimansi', () => {
  const src = readFileSync(new URL('../../public/v3/pyrinas.js', import.meta.url), 'utf8');
  assert.match(src, /proepisimansi\(\{[^}]*\bev\b[^}]*\}\)/);
});

test('καθαρό module: καμία εισαγωγή (φορτώνεται και χωρίς το 3D)', () => {
  const src = readFileSync(new URL('../../public/v3/proepisimansi.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /^\s*import\b/m);
});

test('δέντρο και κάτοψη δεν φορτώνουν τη σύνδεση του πίνακα (sel_diat / mesa_akinito)', () => {
  for (const f of ['dentro.js', 'perasma_katopsis.js']) {
    const src = readFileSync(new URL(`../../public/v3/${f}`, import.meta.url), 'utf8');
    assert.doesNotMatch(src, /sel_diat|mesa_akinito|proepisimansi/, f);
  }
});
