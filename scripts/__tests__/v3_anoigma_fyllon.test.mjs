// ΑΝΟΙΓ-ΣΥΓΧ-01 (#534): μία κατάσταση «Άνοιγμα / Κλείσιμο φύλλων», πάντα εφαρμοσμένη σε ό,τι χτίζεται. Χωρίς browser, χωρίς THREE.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DIARKEIA_MS, ETIKETES, elegktisAnoigmatos, omalo, thesiKinitou } from '../../public/v3/anoigma_fyllon.js';

// Ψεύτικο Object3D: μόνο rotation και position.set, όσα αγγίζει το thesiKinitou.
const obj = () => ({ rotation: { x: 0, y: 0, z: 0 }, position: { x: 0, y: 0, z: 0, set(x, y, z) { Object.assign(this, { x, y, z }); } } });
/** Τα κινητά όπως τα γεμίζει το stroseisMeletis: φύλλο κουφώματος (ry), ανακλινόμενο ντουλάπι (rx), συρτάρι (pos). */
function xtise(kinita) {
  const fyllo = { o: obj(), k: 'ry', c: 0.5, v: 0.5 + Math.PI / 2 };
  fyllo.o.rotation.y = fyllo.c;
  const ntoulapi = { o: obj(), k: 'rx', v: -Math.PI / 2 };
  const syrtari = { o: obj(), k: 'pos', v: { x: 40, z: 0 } };
  kinita.push(fyllo, ntoulapi, syrtari);
  return { fyllo, ntoulapi, syrtari };
}
const anoixto = ({ fyllo, ntoulapi, syrtari }) =>
  Math.abs(fyllo.o.rotation.y - fyllo.v) < 1e-9 && Math.abs(ntoulapi.o.rotation.x - ntoulapi.v) < 1e-9 && syrtari.o.position.x === 40;
const kleisto = ({ fyllo, ntoulapi, syrtari }) =>
  Math.abs(fyllo.o.rotation.y - fyllo.c) < 1e-9 && ntoulapi.o.rotation.x === 0 && syrtari.o.position.x === 0;
/** Τρέχει τον βρόχο ως το τέλος, με καρέ των 16 ms· επιστρέφει πόσα καρέ κινήθηκαν. */
function treXe(a, t0 = 1000) { let n = 0, t = t0; while (a.vima(t)) { n++; t += 16; if (n > 1000) throw new Error('ατέρμων'); } return n; }

test('το σφάλμα του #534: πάτημα «Άνοιγμα» ΠΡΙΝ το χτίσιμο → μετά το χτίσιμο όλα ανοιχτά και η ετικέτα «Κλείσιμο»', () => {
  const kinita = [];
  const a = elegktisAnoigmatos({ kinita });
  assert.equal(a.etiketa(), ETIKETES.anoigma);
  assert.equal(a.enallagi(), 1);                     // πάτημα, δεν υπάρχει ακόμη 3D (κανένας βρόχος)
  assert.equal(a.etiketa(), ETIKETES.kleisimo);
  const k = xtise(kinita);                           // χτίζεται το stroseis3
  assert.equal(a.metaXtisimo(), 1);
  assert.ok(anoixto(k), 'όλα ανοιχτά');
  assert.equal(a.kineitai, false);
  // ένα πάτημα → όλα κλειστά, κουφώματα και ντουλάπια μαζί
  a.enallagi();
  assert.equal(a.etiketa(), ETIKETES.anoigma);
  assert.ok(treXe(a) > 0);
  assert.ok(kleisto(k), 'όλα κλειστά');
});

test('ένα πάτημα «Άνοιγμα» → όλα ανοιχτά (κουφώματα και ντουλάπια μαζί)· και πάλι πίσω', () => {
  const kinita = [];
  const a = elegktisAnoigmatos({ kinita });
  const k = xtise(kinita);
  a.metaXtisimo();
  assert.ok(kleisto(k));
  a.enallagi();
  const n = treXe(a);
  assert.ok(anoixto(k));
  assert.ok(Math.abs(n - DIARKEIA_MS / 16) <= 2, `≈ ${DIARKEIA_MS} ms (${n} καρέ)`);
  a.enallagi(); treXe(a);
  assert.ok(kleisto(k));
});

test('κινητά που χτίζονται ΕΝΩ είναι ανοιχτό (νέα προβολή) παίρνουν την τρέχουσα κατάσταση, όχι κλειστά', () => {
  const kinita = [];
  const a = elegktisAnoigmatos({ kinita });
  const k1 = xtise(kinita);
  a.enallagi(); treXe(a);
  const k2 = xtise(kinita);                          // π.χ. το v3 μετά το παλιό 3D
  assert.ok(kleisto(k2));
  a.metaXtisimo();
  assert.ok(anoixto(k1) && anoixto(k2));
  a.enallagi(); treXe(a);                            // «Κλείσιμο» κλείνει ΟΛΑ, δεν ανοίγει κανένα
  assert.ok(kleisto(k1) && kleisto(k2));
});

test('δύο βρόχοι στο ίδιο καρέ (παλιό 3D + v3) δεν διπλασιάζουν την ταχύτητα· η μέγιστη απόσταση καρέ κόβεται', () => {
  const a = elegktisAnoigmatos({ kinita: [] });
  a.enallagi();
  a.vima(0); a.vima(16); const p = a.proodos; a.vima(16);
  assert.equal(a.proodos, p);
  a.vima(10_000);                                    // καρτέλα στο παρασκήνιο: βήμα το πολύ 100 ms
  assert.ok(a.proodos < 1);
});

test('otanThesi (φύλλα του IFC) παίρνει την ίδια ομαλή τιμή σε κάθε εφαρμογή και στο metaXtisimo', () => {
  const times = [];
  const a = elegktisAnoigmatos({ kinita: [], otanThesi: e => times.push(e) });
  a.enallagi();
  a.metaXtisimo();
  assert.deepEqual(times, [1]);
  a.enallagi(); a.vima(0);
  assert.equal(times.at(-1), omalo(a.proodos));
  assert.ok(times.at(-1) < 1 && times.at(-1) > 0.9);
});

test('thesiKinitou: οι τέσσερις μορφές του OPN', () => {
  const q = { o: obj(), k: 'rz', v: 2 };
  thesiKinitou(q, 0.5); assert.equal(q.o.rotation.z, 1);
  const p = { o: obj(), k: 'pos', v: { x: 4, z: -6 } };
  thesiKinitou(p, 0.5); assert.deepEqual([p.o.position.x, p.o.position.y, p.o.position.z], [2, 0, -3]);
  assert.equal(omalo(0), 0); assert.equal(omalo(1), 1); assert.equal(omalo(0.5), 0.5);
});
