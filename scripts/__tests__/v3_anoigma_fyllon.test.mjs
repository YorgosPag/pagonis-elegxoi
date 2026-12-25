// ΑΝΟΙΓ-ΣΥΓΧ-01 (#534): μία κατάσταση «Άνοιγμα / Κλείσιμο φύλλων», πάντα εφαρμοσμένη σε ό,τι χτίζεται. Χωρίς browser, με το πραγματικό three του vendor.
import './v3_three.mjs';
import assert from 'node:assert/strict';
import { test } from 'node:test';

const THREE = await import('three');
const { DIARKEIA_MS, ETIKETES, arthrosiKinitou, elegktisAnoigmatos, omalo, thesiKinitou } = await import('../../public/v3/anoigma_fyllon.js');

const obj = () => new THREE.Object3D();
/** Τοπικός πίνακας του αντικειμένου, όπως θα τον έβγαζε ο renderer από position / quaternion / scale. */
const topikos = o => { o.updateMatrix(); return [...o.matrix.elements]; };
const apoklisi = (a, b) => Math.max(...a.map((x, i) => Math.abs(x - b[i])));
/** Ο τύπος πριν από το ADR-0014: γράφει κατευθείαν γωνία / θέση. Μέτρο σύγκρισης, όχι κώδικας της σελίδας. */
function palia(q, e) {
  if (q.k === 'ry') q.o.rotation.y = q.c + (q.v - q.c) * e;
  else if (q.k === 'rz') q.o.rotation.z = q.v * e;
  else if (q.k === 'rx') q.o.rotation.x = q.v * e;
  else q.o.position.set(q.v.x * e, 0, q.v.z * e);
}
/** Κινητά της σελίδας σε συνθετικές θέσεις: κάθε είδος, και οι δύο φορές, c ≠ 0 και θέση ≠ 0 όπου τα έχει η σελίδα. */
const deigmata = () => [
  ...[[0.7, 0.7 + Math.PI / 2], [-2.9, -2.9 - Math.PI / 2], [Math.PI, Math.PI / 2]].map(([c, v]) => {
    const o = obj(); o.position.set(120, 5, -340); o.rotation.y = c; return { o, k: 'ry', c, v };
  }),
  ...['rx', 'rz'].flatMap(k => [1, -1].map(f => { const o = obj(); o.position.set(-60, 85, 210); return { o, k, v: f * Math.PI / 2 }; })),
  ...[[40, 0], [-40, 0], [0, -55], [0, 55]].map(([x, z]) => ({ o: obj(), k: 'pos', v: new THREE.Vector3(x, 0, z) })),
];
/** Τα κινητά όπως τα γεμίζει το stroseisMeletis: φύλλο κουφώματος (ry), ανακλινόμενο ντουλάπι (rx), συρτάρι (pos). */
function xtise(kinita) {
  const fyllo = { o: obj(), k: 'ry', c: 0.5, v: 0.5 + Math.PI / 2 };
  fyllo.o.rotation.y = fyllo.c;
  const ntoulapi = { o: obj(), k: 'rx', v: -Math.PI / 2 };
  const syrtari = { o: obj(), k: 'pos', v: { x: 40, z: 0 } };
  kinita.push(fyllo, ntoulapi, syrtari);
  return { fyllo, ntoulapi, syrtari };
}
/** Είναι το αντικείμενο στραμμένο κατά `rad` γύρω από τον άξονα; (οι γωνίες Euler δεν είναι μοναδικές, η στροφή είναι) */
const strofi = (o, axonas, rad) => o.quaternion.angleTo(
  new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(axonas === 'x' ? 1 : 0, axonas === 'y' ? 1 : 0, 0), rad)) < 1e-6;
const anoixto = ({ fyllo, ntoulapi, syrtari }) =>
  strofi(fyllo.o, 'y', fyllo.v) && strofi(ntoulapi.o, 'x', ntoulapi.v) && Math.abs(syrtari.o.position.x - 40) < 1e-9;
const kleisto = ({ fyllo, ntoulapi, syrtari }) =>
  strofi(fyllo.o, 'y', fyllo.c) && strofi(ntoulapi.o, 'x', 0) && syrtari.o.position.x === 0;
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

test('thesiKinitou: ίδια θέση με τον προηγούμενο τύπο, για κάθε είδος κινητού και σε κάθε άνοιγμα', () => {
  const neo = deigmata(), prin = deigmata();
  for (const e of [0, 0.5, 1, 0.25]) {
    neo.forEach((q, i) => {
      thesiKinitou(q, e); palia(prin[i], e);
      const d = apoklisi(topikos(q.o), topikos(prin[i].o));
      assert.ok(d < 1e-6, `${q.k} #${i}, e = ${e}: απόκλιση ${d}`);
    });
  }
});

test('thesiKinitou: μετά από 50 τυχαίες θέσεις το κλείσιμο επαναφέρει ΑΚΡΙΒΩΣ την αρχική θέση', () => {
  const kinita = deigmata(), arxika = kinita.map(q => topikos(q.o));
  let s = 7;
  const tyxaio = () => (s = (s * 16807) % 2147483647) / 2147483647;   // σταθερός σπόρος: ίδιο τεστ κάθε φορά
  for (let n = 0; n < 50; n++) { const e = tyxaio(); kinita.forEach(q => thesiKinitou(q, e)); }
  kinita.forEach((q, i) => {
    assert.ok(apoklisi(topikos(q.o), arxika[i]) > 0.01, `${q.k} #${i}: κινήθηκε`);
    thesiKinitou(q, 0);
    assert.deepEqual(topikos(q.o), arxika[i], `${q.k} #${i}`);
  });
});

test('arthrosiKinitou: περιστροφή v − c στην αρχική θέση, ολίσθηση με το πρόσημο στην κατεύθυνση', () => {
  const o = obj(); o.position.set(3, 1, -2);
  const { arthrosi: f } = arthrosiKinitou({ o, k: 'ry', c: 0.5, v: 0.2 });
  assert.equal(f.typos, 'peristrofi');
  assert.deepEqual(f.axonas, { simeio: [3, 1, -2], katefthynsi: [0, 1, 0] });
  assert.ok(Math.abs(f.oria.kato + 0.3) < 1e-12 && f.oria.pano === 0);
  const { arthrosi: s } = arthrosiKinitou({ o: obj(), k: 'pos', v: { x: 0, z: -6 } });
  assert.equal(s.typos, 'olisthisi');
  assert.equal(s.axonas.katefthynsi[2], -1);
  assert.deepEqual(s.oria, { kato: 0, pano: 6 });
});

test('μηδενική διαδρομή: ακίνητο χωρίς σφάλμα· άκυρο κινητό: ακίνητο με αιτία, τα υπόλοιπα κινούνται', t => {
  const warn = t.mock.method(console, 'warn', () => {});
  for (const q of [{ o: obj(), k: 'pos', v: { x: 0, z: 0 } }, { o: obj(), k: 'ry', c: 0, v: 0 }, { o: obj(), k: 'rx', v: 0 }]) {
    const prin = topikos(q.o);
    thesiKinitou(q, 1);
    assert.equal(apoklisi(topikos(q.o), prin), 0, q.k);
  }
  assert.equal(warn.mock.callCount(), 0);
  const akyro = { o: obj(), k: 'allo', v: 1 }, syrtari = { o: obj(), k: 'pos', v: { x: 4, z: 0 } };
  const a = elegktisAnoigmatos({ kinita: [akyro, syrtari] });
  a.enallagi(); a.metaXtisimo(); a.efarmose();
  assert.deepEqual(akyro.o.position.toArray(), [0, 0, 0]);
  assert.equal(syrtari.o.position.x, 4);
  assert.equal(warn.mock.callCount(), 1, 'μία φορά ανά κινητό, όχι σε κάθε καρέ');
});

test('omalo: 0, 0,5 και 1 μένουν στη θέση τους', () => {
  assert.equal(omalo(0), 0); assert.equal(omalo(1), 1); assert.equal(omalo(0.5), 0.5);
});
