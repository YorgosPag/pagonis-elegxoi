// ΣΥΓ-05 (#364): κάναβος και ετικέτες· καθαρή λογική σε συνθετικά δεδομένα (χωρίς three.js και browser).
import test from 'node:test';
import assert from 'node:assert/strict';

const { ypografiEpipedon, ypopsifies, epilexeEtiketes, xromataEtiketas, ELAXISTI_ANTITHESI } = await import('../../public/v3/kanavos.js');
const { antithesi } = await import('../../public/v3/karfitses.js');

const INDEX = {
  kanavos: [
    { onoma: 'A', arxi: [0, 0, 0], telos: [10, 0, 0] },
    { onoma: 'B', arxi: null, telos: [10, 5, 0] },
    { onoma: 'C', arxi: [0, 0, 0], telos: null },
    { onoma: 'D', arxi: [0, 6, 0], telos: [10, 6, 0], orofos: '2' },
  ],
  orofoi: [
    { id: '1', onoma: 'Ισόγειο', perigrafi: 'Καταστήματα', bbox: [0, 0, 0, 10, 3, 6] },
    { id: '2', onoma: 'Α΄ όροφος', bbox: [0, 3, 0, 10, 6, 6] },
  ],
  xoroi: [{ guid: 'g1', onoma: 'Σαλόνι', thesi: [2, 1, 3], orofos: '1' }],
};

test('άξονας με arxi ή telos = null δεν σχεδιάζεται', () => {
  const o = ypopsifies(INDEX).filter(u => u.eidos === 'kanavos').map(u => u.onoma);
  assert.deepEqual(o, ['A', 'D']);
});

test('όροφος που δεν φαίνεται κρύβει τον άξονα, τον όροφο και τους χώρους του', () => {
  const ora = new Set(['1']);
  const u = ypopsifies(INDEX, { orato: id => ora.has(id) });
  assert.deepEqual(u.map(x => x.onoma), ['A', 'Ισόγειο', 'Σαλόνι']);
  assert.equal(u.find(x => x.eidos === 'orofos').keimeno, 'Ισόγειο · Καταστήματα');
});

test('χωρίς δεδομένα ή με σκουπίδια: καμία υποψήφια, κανένα σφάλμα', () => {
  for (const x of [null, undefined, 5, {}, { kanavos: 'x', orofoi: 3 }, { orofoi: [{ id: '1', bbox: [1, 2] }] }]) assert.deepEqual(ypopsifies(x), []);
});

test('οι άξονες IFC (Z πάνω) γίνονται άξονες 3D (Y πάνω, Y_ifc → −Z)', () => {
  const [a] = ypopsifies({ kanavos: [{ onoma: 'A', arxi: [1, 2, 3], telos: [4, 5, 6] }] });
  assert.deepEqual(a.grammi[0], [1, 3, -2]);
  assert.deepEqual(a.grammi[1], [4, 6, -5]);
});

const proboli = (x, y, mprosta = true) => () => ({ x, y, mprosta });
const ola = { W: 400, H: 300, metro: () => 40, ypsos: 14 };   // πλάτος 52, ύψος 20

test('πρώτα ο κάναβος, μετά όροφοι, μετά χώροι· η ετικέτα με τη χαμηλότερη προτεραιότητα χάνει στην επικάλυψη', () => {
  const u = [
    { eidos: 'xoros', keimeno: 'X', theseis: [[0, 0, 0]] },
    { eidos: 'orofos', keimeno: 'O', theseis: [[0, 0, 0]] },
    { eidos: 'kanavos', keimeno: 'K', theseis: [[0, 0, 0]] },
  ];
  const e = epilexeEtiketes(u, { ...ola, proboli: proboli(200, 150) });
  assert.deepEqual(e.map(x => x.keimeno), ['K']);
});

test('καμία επικάλυψη: ό,τι επιλέγεται δεν τέμνεται, ό,τι απορρίπτεται τέμνει κάποιο επιλεγμένο', () => {
  const u = Array.from({ length: 30 }, (_, i) => ({ eidos: 'xoros', keimeno: `x${i}`, theseis: [[i * 7, (i * 13) % 50, 0]] }));
  const pr = ([x, y]) => ({ x: 60 + x, y: 40 + y, mprosta: true });
  const e = epilexeEtiketes(u, { ...ola, proboli: pr });
  assert.ok(e.length > 0 && e.length < u.length);
  const tomi = (a, b) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2;
  for (let i = 0; i < e.length; i++) for (let j = i + 1; j < e.length; j++) assert.ok(!tomi(e[i], e[j]), `${e[i].keimeno} ~ ${e[j].keimeno}`);
  const kept = new Set(e.map(x => x.keimeno));
  for (const x of u.filter(x => !kept.has(x.keimeno))) {
    const p = pr(x.theseis[0]), s = { x: p.x, y: p.y, w: 52, h: 20 };
    assert.ok(e.some(k => tomi(s, k)) , `${x.keimeno} απορρίφθηκε χωρίς λόγο`);
  }
});

test('πίσω από την κάμερα, έξω από τον καμβά ή κομμένο από τομή: κρυφό', () => {
  const u = [{ eidos: 'kanavos', keimeno: 'A', theseis: [[0, 0, 0]] }];
  assert.equal(epilexeEtiketes(u, { ...ola, proboli: proboli(200, 150, false) }).length, 0, 'πίσω από την κάμερα');
  assert.equal(epilexeEtiketes(u, { ...ola, proboli: proboli(-5, 150) }).length, 0, 'έξω αριστερά');
  assert.equal(epilexeEtiketes(u, { ...ola, proboli: proboli(200, 295) }).length, 0, 'κομμένη από τον καμβά κάτω');
  assert.equal(epilexeEtiketes(u, { ...ola, proboli: () => null }).length, 0, 'χωρίς προβολή');
  assert.equal(epilexeEtiketes(u, { ...ola, proboli: proboli(200, 150), krymmeno: () => true }).length, 0, 'κομμένη από τομή');
  assert.equal(epilexeEtiketes(u, { ...ola, proboli: proboli(200, 150) }).length, 1);
});

test('άξονας: ετικέτα και στα δύο άκρα', () => {
  const [a] = ypopsifies({ kanavos: [{ onoma: 'A', arxi: [0, 0, 0], telos: [50, 0, 0] }] });
  const e = epilexeEtiketes([a], { ...ola, proboli: ([x]) => ({ x: 60 + x * 6, y: 100, mprosta: true }) });
  assert.equal(e.length, 2);
});

test('αντίθεση ≥ 4,5:1 σε φωτεινό και σκοτεινό θέμα, και όταν το θέμα δίνει κακά χρώματα', () => {
  for (const x of [{ fonto: '#ffffff', melani: '#1a1a1a' }, { fonto: '#101418', melani: '#e8eaed' }, { fonto: '#777777', melani: '#808080' }, { fonto: 'κακό', melani: null }, undefined]) {
    const c = xromataEtiketas(x);
    assert.ok(antithesi(c.melani, c.fonto) >= ELAXISTI_ANTITHESI, JSON.stringify(x));
  }
  assert.deepEqual(xromataEtiketas({ fonto: '#ffffff', melani: '#1a1a1a' }), { fonto: '#ffffff', melani: '#1a1a1a' }, 'καλά χρώματα μένουν ως έχουν');
});

test('η υπογραφή τομής αλλάζει όταν αλλάζει ή μετακινείται το επίπεδο (αλλιώς οι ετικέτες δεν ξαναϋπολογίζονται με σταθερή κάμερα)', () => {
  const p = (nx, ny, nz, c) => ({ normal: { x: nx, y: ny, z: nz }, constant: c });
  assert.equal(ypografiEpipedon(), '');
  assert.equal(ypografiEpipedon([]), '');
  assert.notEqual(ypografiEpipedon([p(0, 1, 0, 2)]), ypografiEpipedon([p(0, 1, 0, 3)]), 'μετακίνηση');
  assert.notEqual(ypografiEpipedon([p(0, 1, 0, 2)]), ypografiEpipedon([p(1, 0, 0, 2)]), 'αλλαγή κατεύθυνσης');
  assert.notEqual(ypografiEpipedon([p(0, 1, 0, 2)]), ypografiEpipedon([]), 'αφαίρεση');
  assert.equal(ypografiEpipedon([p(0, 1, 0, 2)]), ypografiEpipedon([p(0, 1, 0, 2)]), 'ίδιο = ίδια υπογραφή');
});

test('η υπογραφή κατάστασης του κάναβου περιλαμβάνει τα επίπεδα τομής (σύνδεση)', async () => {
  const { readFile } = await import('node:fs/promises');
  const src = await readFile(new URL('../../public/v3/kanavos.js', import.meta.url), 'utf8');
  assert.match(src, /ypografiEpipedon\(ctx\.renderer\??\.clippingPlanes\)/, 'η ypografiEpipedon πρέπει να μπαίνει στην υπογραφή του cache');
});
