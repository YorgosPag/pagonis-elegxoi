// ΗΛΙΟΣ-3D (#450): θέση ήλιου (NOAA), θερινή ώρα, βορράς από τα δεδομένα, URL, αποκλεισμός Ήλιος / Νύχτα.
// Καθαρές συναρτήσεις του public/v3/ilios.js, χωρίς browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';

const I = await import('../../public/v3/ilios.js');

// Θεσσαλονίκη (Λευκός Πύργος). Τιμές αναφοράς: εξισώσεις του NOAA Solar Calculator (Meeus), γεωμετρικό ύψος.
const THES = { lat: 40.6401, lon: 22.9444 };
const NOAA = [
  ['2026-06-21T09:00:00Z', 125.47, 64.46],
  ['2026-06-21T11:00:00Z', 202.37, 71.68],
  ['2026-06-21T16:00:00Z', 283.81, 20.50],
  ['2026-12-21T07:00:00Z', 133.14, 10.01],
  ['2026-12-21T10:00:00Z', 173.32, 25.63],
  ['2026-03-20T12:00:00Z', 210.60, 45.03],
  ['2026-09-23T06:30:00Z', 112.48, 23.87],
  ['2025-01-15T13:45:00Z', 224.69, 14.55],
];
const kontaGwnia = (a, b, an = 0.5) => Math.abs(((a - b + 540) % 360) - 180) <= an;

test('θέση ήλιου: Θεσσαλονίκη, ±0,5° από το NOAA', () => {
  for (const [t, az, el] of NOAA) {
    const p = I.thesiIliou(Date.parse(t), THES);
    assert.ok(kontaGwnia(p.az, az), `${t}: αζιμούθιο ${p.az} ≠ ${az}`);
    assert.ok(Math.abs(p.el - el) <= 0.5, `${t}: ύψος ${p.el} ≠ ${el}`);
  }
});

test('θέση ήλιου: μεσάνυχτα κάτω από τον ορίζοντα, μεσημέρι στον νότο', () => {
  assert.ok(I.thesiIliou(Date.parse('2026-06-21T22:00:00Z'), THES).el < 0);
  const m = I.thesiIliou(Date.parse('2026-06-21T10:28:00Z'), THES);   // ηλιακό μεσημέρι ≈ 13:28 θερινής ώρας
  assert.ok(kontaGwnia(m.az, 180, 3), `μεσημέρι: ${m.az}`);
  assert.ok(Math.abs(m.el - (90 - 40.64 + 23.44)) < 0.5);
});

test('θερινή ώρα ΕΕ: τελευταία Κυριακή Μαρτίου / Οκτωβρίου 01:00 UTC', () => {
  assert.equal(I.teleftaiaKyriaki(2026, 2), 29);
  assert.equal(I.teleftaiaKyriaki(2026, 9), 25);
  assert.equal(I.ofsetEllados(Date.parse('2026-03-29T00:59:00Z')), 2);
  assert.equal(I.ofsetEllados(Date.parse('2026-03-29T01:00:00Z')), 3);
  assert.equal(I.ofsetEllados(Date.parse('2026-10-25T00:59:00Z')), 3);
  assert.equal(I.ofsetEllados(Date.parse('2026-10-25T01:00:00Z')), 2);
  assert.equal(I.ofsetEllados(Date.parse('2026-01-10T12:00:00Z')), 2);
  // ζώνη ως παράμετρος
  assert.equal(I.ofsetEllados(Date.parse('2026-07-01T12:00:00Z'), { xeimonas: 1, therini: 2 }), 2);
});

test('τοπική ώρα ↔ UTC', () => {
  assert.equal(I.apoTopiki('2026-06-21T14:00'), Date.parse('2026-06-21T11:00:00Z'));
  assert.equal(I.apoTopiki('2026-12-21T12:00'), Date.parse('2026-12-21T10:00:00Z'));
  assert.equal(I.seTopiki(Date.parse('2026-06-21T11:00:00Z')), '2026-06-21T14:00');
  assert.equal(I.seTopiki(Date.parse('2026-12-21T10:00:00Z')), '2026-12-21T12:00');
  for (const k of ['', 'x', '2026-02-30T10:00', '2026-13-01T10:00', '2026-06-21T24:00', '2026-06-21 14:00', null]) assert.equal(I.apoTopiki(k), null, String(k));
  // κάθε ώρα της ημέρας πάει και έρχεται (και τις ημέρες της αλλαγής)
  for (const d of ['2026-03-29', '2026-06-21', '2026-10-25', '2026-12-21'])
    for (const h of [0, 5, 12, 23]) { const s = `${d}T${String(h).padStart(2, '0')}:30`; assert.equal(I.seTopiki(I.apoTopiki(s)), s); }
});

test('βορράς από τα δεδομένα: κατεύθυνση στη σκηνή', () => {
  const k = (az, el, v) => { const d = I.kateythynsiSkinis({ az, el }, v); return [d.x, d.y, d.z].map(x => Math.round(x * 1e6) / 1e6 + 0); };
  // χωρίς στροφή: ο βορράς είναι το +y της κάτοψης = −z της σκηνής, η ανατολή το +x
  assert.deepEqual(k(0, 0, 0), [0, 0, -1]);
  assert.deepEqual(k(90, 0, 0), [1, 0, 0]);
  assert.deepEqual(k(180, 0, 0), [0, 0, 1]);
  assert.deepEqual(k(0, 90, 0), [0, 1, 0]);
  // ο βορράς 90° δεξιόστροφα (στο +x της κάτοψης): ο ήλιος από βορρά έρχεται από το +x
  assert.deepEqual(k(0, 0, 90), [1, 0, 0]);
  assert.deepEqual(k(90, 0, -90), [0, 0, -1]);
  const d = I.kateythynsiSkinis({ az: 123, el: 37 }, 17);
  assert.ok(Math.abs(Math.hypot(d.x, d.y, d.z) - 1) < 1e-12);
});

test('θέση έργου από το IfcSite του ευρετηρίου· τίποτα σκληρό', () => {
  assert.deepEqual(I.geoApoIndex({ oikopedo: { geo_platos: 40.6834313, geo_mikos: 22.9111928 } }), { lat: 40.6834313, lon: 22.9111928 });
  for (const ix of [null, {}, { oikopedo: {} }, { oikopedo: { geo_platos: 40 } }, { oikopedo: { geo_platos: 'α', geo_mikos: 22 } }, { oikopedo: { geo_platos: 95, geo_mikos: 22 } }])
    assert.equal(I.geoApoIndex(ix), null, JSON.stringify(ix));
});

test('ανατολή / δύση: θερινό ηλιοστάσιο στη Θεσσαλονίκη', () => {
  const ad = I.anatoliDysi('2026-06-21', THES);
  // NOAA (γεωμετρικό ύψος 0°): ανατολή 06:03, δύση 20:58 θερινής ώρας
  const lepta = ms => { const s = I.seTopiki(ms).slice(11).split(':').map(Number); return s[0] * 60 + s[1]; };
  assert.ok(Math.abs(lepta(ad.anatoli) - (6 * 60 + 3)) <= 2, I.seTopiki(ad.anatoli));
  assert.ok(Math.abs(lepta(ad.dysi) - (20 * 60 + 58)) <= 2, I.seTopiki(ad.dysi));
  assert.equal(I.anatoliDysi('2026-06-21', { lat: 80, lon: 0 }), null);   // πολική ημέρα
  assert.equal(I.anatoliDysi('2026-06-21', null), null);
});

test('URL: ?ilios=… / ?nyxta=1, το υπόλοιπο URL μένει', () => {
  assert.deepEqual(I.fotismosApoUrl('?ilios=2026-06-21T14:00'), { tropos: 'ilios', stigmi: '2026-06-21T14:00' });
  assert.deepEqual(I.fotismosApoUrl('?nyxta=1&tab=3d'), { tropos: 'nyxta', stigmi: null });
  assert.deepEqual(I.fotismosApoUrl('?ilios=1'), { tropos: 'ilios', stigmi: null });
  assert.deepEqual(I.fotismosApoUrl('?ilios=σκουπίδι'), { tropos: 'kanoniko', stigmi: null });
  assert.deepEqual(I.fotismosApoUrl(''), { tropos: 'kanoniko', stigmi: null });
  // και τα δύο: αποκλείονται, κερδίζει ο ήλιος
  assert.deepEqual(I.fotismosApoUrl('?nyxta=1&ilios=2026-12-21T09:00'), { tropos: 'ilios', stigmi: '2026-12-21T09:00' });
  const h = 'https://x.web.app/?tab=3d&nyxta=1#k';
  const u = I.urlMeFotismo(h, { tropos: 'ilios', stigmi: '2026-06-21T14:00' });
  assert.equal(new URL(u).searchParams.get('ilios'), '2026-06-21T14:00');
  assert.equal(new URL(u).searchParams.get('nyxta'), null);
  assert.equal(new URL(u).searchParams.get('tab'), '3d');
  assert.equal(new URL(u).hash, '#k');
  assert.deepEqual(I.fotismosApoUrl(new URL(I.urlMeFotismo(u, { tropos: 'nyxta' })).search), { tropos: 'nyxta', stigmi: null });
  const k = new URL(I.urlMeFotismo(u, { tropos: 'kanoniko' }));
  assert.equal(k.searchParams.has('ilios') || k.searchParams.has('nyxta'), false);
});

test('αποκλεισμός Ήλιος / Νύχτα', () => {
  assert.equal(I.epomenosTropos('kanoniko', 'ilios'), 'ilios');
  assert.equal(I.epomenosTropos('ilios', 'ilios'), 'kanoniko');
  assert.equal(I.epomenosTropos('ilios', 'nyxta'), 'nyxta');
  assert.equal(I.epomenosTropos('nyxta', 'ilios'), 'ilios');
  assert.equal(I.epomenosTropos('nyxta', 'nyxta'), 'kanoniko');
  assert.equal(I.epomenosTropos('ilios', 'x'), 'kanoniko');
});

test('κάτω από τον ορίζοντα: καμία ένταση (καμία σκιά), ένδειξη', () => {
  assert.equal(I.entasiIliou(-3), 0);
  assert.equal(I.entasiIliou(0), 0);
  assert.ok(I.entasiIliou(5) > 0 && I.entasiIliou(5) < I.entasiIliou(60));
  assert.equal(I.entasiIliou(60), I.PROEPILOGES.ilios.entasi);
  assert.equal(I.entasiIliou(60, { entasi: 3, entasiXamila: 1 }), 3);
  assert.equal(I.endeixiIliou({ az: 173.32, el: 25.63 }), 'ύψος 25,6° · αζιμούθιο 173,3°');
  assert.match(I.endeixiIliou({ az: 10, el: -4 }), /κάτω από τον ορίζοντα$/);
});

test('προεπιλογές: παράμετροι, παγωμένες', () => {
  assert.ok(Object.isFrozen(I.PROEPILOGES) && Object.isFrozen(I.PROEPILOGES.nyxta) && Object.isFrozen(I.PROEPILOGES.meleti));
  assert.deepEqual(I.ETOIMES.map(e => e.md), ['06-21', '12-21', '03-20', '09-22']);
  for (const e of I.ETOIMES) assert.notEqual(I.apoTopiki(`2026-${e.md}T12:00`), null);
});
