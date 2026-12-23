// ΜΕΛ-ΜΙΑ-ΠΗΓΗ (#466): το στυλ προβολής «Σχηματικό» του v3 (styl_provolis.js). Μόνο συνθετικά στοιχεία πλέγματος.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STYL, SXHMATIKO_PROEPILOGI, ELAXISTO_FOS, parametroiSxhmatikou, xromaSxhmatikou, emfanisiStyl, allaxeFota } from '../../public/v3/styl_provolis.js';

const P = parametroiSxhmatikou();

test('δύο στυλ: «Σχηματικό» και «Ρεαλιστικό / IFC»', () => {
  assert.deepEqual(STYL, ['sxhmatiko', 'realistiko']);
});

test('η παλέτα του παλιού σχηματικού ανά κατηγορία (ίδια χρώματα με το walls3d / beams της μελέτης)', () => {
  assert.equal(xromaSxhmatikou({ layer: 'ΦΕΡΩΝ', yliko: 'ΦΕΡ_ΣΚΥΡΟΔΕΜΑ' }, false, P), '#5a5a5a');
  assert.equal(xromaSxhmatikou({ layer: 'ΦΕΡΩΝ', yliko: 'ΦΕΡ_ΔΟΚΟΣ' }, false, P), '#7d7d7d');
  assert.equal(xromaSxhmatikou({ layer: 'ΤΟΙΧΟΠΟΙΙΕΣ', yliko: 'ΤΟΙΧ_ΤΟΥΒΛΟ' }, false, P), '#f1e2d2');
  assert.equal(xromaSxhmatikou({ layer: 'ΤΟΙΧΟΠΟΙΙΕΣ', yliko: 'ΤΟΙΧ_BLOCK' }, false, P), '#e6c9a8');
  assert.equal(xromaSxhmatikou({ layer: 'ΣΕΝΑΖ_ΠΡΕΚΙΑ', yliko: 'Χ' }, false, P), '#d9c6b0');
  assert.equal(xromaSxhmatikou({ layer: 'ΚΑΓΚΕΛΑ', yliko: 'ΜΕΤ_' }, false, P), '#b0bec5');
});

test('τόνοι και πεζά δεν αλλάζουν την κατηγορία', () => {
  assert.equal(xromaSxhmatikou({ layer: 'τοιχοποιίες', yliko: '' }, false, P), '#f1e2d2');
});

test('άγνωστη κατηγορία → «allo»· τζάμι → χρώμα τζαμιού', () => {
  assert.equal(xromaSxhmatikou({ layer: 'ΚΑΤΙ', yliko: 'ΑΛΛΟ' }, false, P), P.allo);
  assert.equal(xromaSxhmatikou({ layer: 'ΤΖΑΜΙΑ', yliko: '' }, true, P), P.tzami.xroma);
  assert.equal(xromaSxhmatikou(undefined, false, P), P.allo);
});

test('κάθε τιμή είναι παράμετρος: χρώματα, ακμές, διαφάνειες, φώτα', () => {
  const p = parametroiSxhmatikou({
    kanones: [{ pedio: 'layer', re: 'ΤΟΙΧ', xroma: '#123456' }], allo: '#abcdef',
    akmes: { xroma: '#000000', adiafaneia: 0.8 }, tzami: { adiafaneia: 2 }, fota: [1, 1, 1],
  });
  assert.equal(xromaSxhmatikou({ layer: 'ΤΟΙΧΟΠΟΙΙΕΣ' }, false, p), '#123456');
  assert.equal(xromaSxhmatikou({ layer: 'ΦΕΡΩΝ' }, false, p), '#abcdef');
  assert.equal(p.akmes.adiafaneia, 0.8);
  assert.equal(p.tzami.adiafaneia, 1, 'η αδιαφάνεια μένει στο [0, 1]');
  assert.equal(p.tzami.xroma, SXHMATIKO_PROEPILOGI.tzami.xroma, 'ό,τι δεν δόθηκε μένει από την προεπιλογή');
  assert.deepEqual(p.fota, [1, 1, 1]);
});

test('οι προεπιλογές δεν αλλάζουν από τις παραμέτρους μιας κλήσης', () => {
  parametroiSxhmatikou({ akmes: { adiafaneia: 0.1 } });
  assert.equal(parametroiSxhmatikou().akmes.adiafaneia, SXHMATIKO_PROEPILOGI.akmes.adiafaneia);
});

test('οι κανόνες μένουν ως έχουν: `\\d` δεν γίνεται `\\D` (χωρίς toUpperCase), πεζά με τη σημαία i', () => {
  const p = parametroiSxhmatikou({ kanones: [{ pedio: 'layer', re: '^ΟΡΟΦΟΣ_\\d+$', xroma: '#123456' }] });
  assert.equal(xromaSxhmatikou({ layer: 'ΟΡΟΦΟΣ_2' }, false, p), '#123456');
  assert.equal(xromaSxhmatikou({ layer: 'όροφος_12' }, false, p), '#123456');
  assert.equal(xromaSxhmatikou({ layer: 'ΟΡΟΦΟΣ_Α' }, false, p), p.allo);
});

test('λάθος regex: ο κανόνας παραλείπεται και αναφέρεται (akyroi), οι υπόλοιποι δουλεύουν', () => {
  const p = parametroiSxhmatikou({ kanones: [{ pedio: 'layer', re: '([', xroma: '#000000' }, { pedio: 'layer', re: 'ΤΟΙΧ', xroma: '#abcdef' }] });
  assert.equal(p.kanones.length, 1);
  assert.equal(p.akyroi.length, 1);
  assert.equal(xromaSxhmatikou({ layer: 'ΤΟΙΧΟΣ' }, false, p), '#abcdef');
});

test('το στυλ και ο φωτισμός: Ήλιος → ρεαλιστική, Νύχτα → σκίαση, σε κάθε στυλ', () => {
  assert.equal(emfanisiStyl('sxhmatiko'), 'skiasi');
  assert.equal(emfanisiStyl('realistiko'), 'realistiki');
  for (const s of STYL) {
    assert.equal(emfanisiStyl(s, 'ilios'), 'realistiki');
    assert.equal(emfanisiStyl(s, 'nyxta'), 'skiasi');
  }
});

test('τα φώτα του στυλ είναι πολλαπλασιαστές πάνω στην τωρινή κατάσταση (π.χ. Νύχτα), όχι απόλυτες τιμές', () => {
  const nyxta = [{ intensity: 0.1 }, { intensity: 0 }, { intensity: 0 }];
  const logoi = allaxeFota(nyxta, null, [1.15, 0.45, 0.45]);   // ρεαλιστικό → σχηματικό
  assert.deepEqual(logoi, [1.15, 0.45, 0.45]);
  assert.ok(Math.abs(nyxta[0].intensity - 0.115) < 1e-9 && nyxta[1].intensity === 0, 'η Νύχτα μένει σκοτεινή');
  const piso = allaxeFota(nyxta, [1.15, 0.45, 0.45], null);    // σχηματικό → ρεαλιστικό: ακριβώς πίσω
  assert.ok(Math.abs(nyxta[0].intensity - 0.1) < 1e-9);
  assert.ok(Math.abs(piso[1] - 1 / 0.45) < 1e-9);
  const p = parametroiSxhmatikou({ fota: [0, 0, 0] });
  assert.deepEqual(p.fota, [ELAXISTO_FOS, ELAXISTO_FOS, ELAXISTO_FOS], 'κανένα φως στο 0: η αντιστροφή να μένει δυνατή');
});
