// ΜΕΛ-ΜΙΑ-ΠΗΓΗ (#466): το στυλ προβολής «Σχηματικό» του v3 (styl_provolis.js). Μόνο συνθετικά στοιχεία πλέγματος.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STYL, SXHMATIKO_PROEPILOGI, parametroiSxhmatikou, xromaSxhmatikou } from '../../public/v3/styl_provolis.js';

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
