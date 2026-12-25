// ΠΑΡ-01, ομάδα «διάσταση» του public/v3: κάθε module έχει τις σχεδιαστικές του τιμές σε ένα παγωμένο PROEPILOGES_…,
// οι παλιές σταθερές είναι ίδιες με τις προεπιλογές, και κάθε παράμετρος που δίνεται αλλάζει το αποτέλεσμα (μετρά).
import './v3_three.mjs';
import assert from 'node:assert/strict';
import { test } from 'node:test';

const mesa = await import('../../public/v3/mesa.js');
const akinito = await import('../../public/v3/akinito.js');
const akmes = await import('../../public/v3/akmes.js');
const diax = await import('../../public/v3/diaxoristis.js');
const karf = await import('../../public/v3/karfitses.js');
const xartis = await import('../../public/v3/mikros_xartis.js');
const ploigisi = await import('../../public/v3/ploigisi.js');
const { KLEISTO } = await import('../../public/v3/filtro_thematon.js');
const { kameres, valeAnalogia } = await import('../../public/v3/kamera.js');
const THREE = await import('three');

test('προεπιλογές: παγωμένες, και οι παλιές σταθερές ίδιες με αυτές', () => {
  const zeygi = [
    [mesa.PROEPILOGES_MESA, { ypsosMatiou: mesa.YPSOS_MATIOU, apoToixo: mesa.APO_TOIXO, perithorio: mesa.PERITHORIO, taxytita: mesa.TAXYTITA, megistiKlisi: mesa.MEGISTI_KLISI, aktinaSomatos: mesa.AKTINA_SOMATOS }],
    [akinito.PROEPILOGES_AKINITOU, { perithorio: akinito.PERITHORIO, kato: akinito.KATO, panoOrofis: akinito.PANO_OROFIS, epafi: akinito.EPAFI, megistiProexoxi: akinito.MEGISTI_PROEXOXI }],
    [akmes.PROEPILOGES_AKMON, { goniaAkmis: akmes.GONIA_AKMIS, pyknotitaMax: akmes.PYKNOTITA_MAX, goniaKampylis: akmes.GONIA_KAMPYLIS }],
    [diax.PROEPILOGES_DIAXORISTI, { elaxisto: diax.ELAXISTO, arxiko: diax.ARXIKO, vima: diax.VIMA }],
    [karf.PROEPILOGES_KARFITSON, { klimakaKleistou: karf.KLIMAKA_KLEISTOU, adiafaneiaKleistou: karf.ADIAFANEIA_KLEISTOU, elaxistiEktasiOmadas: karf.ELAXISTI_EKTASI_OMADAS }],
    [xartis.PROEPILOGES_XARTI, { megethos: xartis.MEGETHOS, eikona: xartis.EIKONA, perithorio: xartis.PERITHORIO, vima: xartis.VIMA }],
    [ploigisi.PROEPILOGES_PLOIGISIS, { elaxistiApostasi: ploigisi.ELAXISTI_APOSTASI, megistoZoom: ploigisi.MEGISTO_ZOOM }],
  ];
  for (const [P, palies] of zeygi) {
    assert.ok(Object.isFrozen(P));
    for (const [k, v] of Object.entries(palies)) assert.equal(P[k], v, k);
    for (const v of Object.values(P)) assert.ok(Number.isFinite(v) && v > 0);
  }
  assert.equal(diax.MEGISTO, 1 - diax.ELAXISTO);
});

test('μέσα: απόσταση από τον τοίχο, ακτίνα σώματος, πάχος τοίχου και κάτω όριο σώματος μετρούν', () => {
  const bb = [0, 0, 0, 6, 3, 4];                                          // μακρύς άξονας Χ
  assert.equal(mesa.simeioMesa({ bb }).thesi[0], mesa.APO_TOIXO);
  assert.equal(mesa.simeioMesa({ bb, apoToixo: 0.5 }).thesi[0], 0.5);

  const L = 6, xoroi = [[0, L, -8, 5, L + 2.9, -3]];
  const toixos = { ifc: 'IfcWall', bb: [5, L, -8, 5.2, L + 2.9, -3] };
  const e = mesa.empodiaApoFeats([toixos], L);
  assert.equal(mesa.epitrepetai(4.85, -7, xoroi, mesa.PERITHORIO, e), false, 'σώμα 0,2 μ.: ακουμπά τον τοίχο');
  assert.equal(mesa.epitrepetai(4.85, -7, xoroi, mesa.PERITHORIO, e, 0.1), true, 'σώμα 0,1 μ.: χωρά');
  assert.deepEqual(mesa.kinise(4.7, -7, 0.1, 0, xoroi, mesa.PERITHORIO, e), [4.7, -7]);
  assert.deepEqual(mesa.kinise(4.7, -7, 0.1, 0, xoroi, mesa.PERITHORIO, e, 0.1), [4.8, -7]);

  const fardys = { ifc: 'IfcWall', bb: [0, L, -8, 3, L + 2.9, -5] };      // κουτί Γ: πλευρές > 0,6 μ.
  assert.equal(mesa.empodiaApoFeats([fardys], L).toixoi.length, 0);
  assert.equal(mesa.empodiaApoFeats([fardys], L, undefined, { paxosToixou: 3.5 }).toixoi.length, 1);
  const kraspedo = { ifc: 'IfcWall', bb: [0, L, -8, 0.2, L + 0.15, -3] };  // 0,15 μ. πάνω από το δάπεδο
  assert.equal(mesa.empodiaApoFeats([kraspedo], L).toixoi.length, 0);
  assert.equal(mesa.empodiaApoFeats([kraspedo], L, undefined, { katoSomatos: 0.1 }).toixoi.length, 1);
});

test('ακίνητο: κάτω από τη στάθμη και μέγιστο περιθώριο μετρούν, και περνούν από την απομόνωση', async () => {
  const feats = [{ ifc: 'IfcSpace', bb: [0, 6, -8, 5, 8.9, -3] }];
  const k = o => akinito.koutiAkinitou({ feats, xoroi: [0], stathmi: 6, perithorio: 0, ...o });
  assert.equal(k().min[1], 6 - akinito.KATO);
  assert.equal(k({ kato: 1 }).min[1], 5);
  assert.equal(k({ perithorio: 12 }), null);
  assert.ok(k({ perithorio: 12, megistoPerithorio: 20 }));

  const v3 = {
    euretirio: { orofoi: [{ id: '1', stathmes: { L: 6, tomi: 7 } }] },
    orofos: async () => {}, stoixeia: () => feats, tomi: { orizontia: () => {}, kouti: () => {} },
  };
  const r = await akinito.apomonoseAkinito(v3, { orofos: '1', einaiTouAkinitou: () => true, parametroi: { kato: 1 } });
  assert.equal(r.ok, true);
  assert.equal(r.kouti.min[1], 5, 'η παράμετρος φτάνει στο κουτί');
});

test('ακμές: μέγιστη πυκνότητα και γωνία καμπύλης μετρούν', () => {
  const thesi = [], deiktes = [];
  for (let i = 0; i < 8; i++) thesi.push(i & 1, (i >> 1) & 1, (i >> 2) & 1);
  for (const [a, b, c, d] of [[0, 2, 3, 1], [4, 5, 7, 6], [0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5]]) deiktes.push(a, b, c, a, c, d);
  const args = [Float32Array.from(thesi), Uint32Array.from(deiktes), new Int32Array(8)];
  const a = akmes.akmesStoixeion(...args);
  assert.equal(Math.max(...a.pyknotita), akmes.PYKNOTITA_MAX);
  const b = akmes.akmesStoixeion(...args, undefined, {}, { pyknotitaMax: 0.1 });
  assert.equal(Math.max(...b.pyknotita), Math.fround(0.1));

  // ημικύλινδρος 8 τμημάτων (βήμα 22,5°): με όριο καμπύλης 10° οι ραφές του δεν είναι πια καμπύλη
  const N = 8, t = [], d = [], s = (x, y, z) => t.push(x, y, z) / 3 - 1;
  const tox = z => Array.from({ length: N + 1 }, (_, i) => s(Math.cos(Math.PI * i / N), Math.sin(Math.PI * i / N), z));
  const p = tox(0), q = tox(2);
  for (let i = 0; i < N; i++) d.push(p[i], p[i + 1], q[i + 1], p[i], q[i + 1], q[i]);
  d.push(p[0], q[0], q[N], p[0], q[N], p[N]);
  const k0 = s(0, 0, 0), k2 = s(0, 0, 2);
  for (let i = 0; i < N; i++) { d.push(k0, p[i + 1], p[i]); d.push(k2, q[i], q[i + 1]); }
  const kyl = [Float32Array.from(t), Uint32Array.from(d), new Int32Array(t.length / 3)];
  assert.ok(akmes.maskaKampylon(...kyl) instanceof Uint8Array);
  assert.equal(akmes.maskaKampylon(...kyl, {}, { goniaKampylis: 10 }), null);
  const prin = akmes.akmesStoixeion(...kyl).fid.length, meta = akmes.akmesStoixeion(...kyl, undefined, {}, { goniaKampylis: 10 }).fid.length;
  assert.ok(meta > prin, `${meta} > ${prin}`);
});

test('διαχωριστής: ελάχιστο, αρχικό και βήμα μετρούν', () => {
  const P = { elaxisto: 0.05, arxiko: 0.6, vima: 0.1 };
  assert.equal(diax.periorise(0.1), diax.ELAXISTO);
  assert.equal(diax.periorise(0.1, P), 0.1);
  assert.equal(diax.periorise('x', P), 0.6);
  assert.equal(diax.apoPliktro(0.5, 'Home', undefined, P), 0.05);
  assert.equal(diax.apoPliktro(0.5, 'End', undefined, P), 0.95);
  assert.equal(diax.apoPliktro(0.3, 'Enter', undefined, P), 0.6);
});

test('καρφίτσες: κλίμακα / αδιαφάνεια κλειστού και ύψος πάνω από τα στοιχεία μετρούν', () => {
  assert.deepEqual(karf.opsiKarfitsas(KLEISTO, 20), { m: Math.round(20 * karf.KLIMAKA_KLEISTOU), adiafaneia: karf.ADIAFANEIA_KLEISTOU });
  assert.deepEqual(karf.opsiKarfitsas(KLEISTO, 20, { klimakaKleistou: 0.5, adiafaneiaKleistou: 0.3 }), { m: 10, adiafaneia: 0.3 });
  const bb = [[0, 0, 0, 2, 3, 2]];
  assert.ok(Math.abs(karf.thesiKarfitsas(bb)[1] - (3 + karf.PROEPILOGES_KARFITSON.ypsosPanoApoStoixeia)) < 1e-12);
  assert.equal(karf.thesiKarfitsas(bb, 1)[1], 4);
});

test('μικρός χάρτης: ελάχιστη διάσταση, ύψος τομής και πολλαπλασιαστής Shift μετρούν', () => {
  const mikro = [0, 0, 0, 0.5, 1, 0.5];
  assert.equal(xartis.oriaXarti(mikro, 100, 0).s, xartis.PROEPILOGES_XARTI.elaxisto / 100);
  assert.equal(xartis.oriaXarti(mikro, 100, 0, 2).s, 2 / 100);
  const fo = { bbox: [0, 3, 0, 1, 6, 1] };
  assert.equal(xartis.ypsosTomis(fo), 3 + xartis.PROEPILOGES_XARTI.katoApoTomi);
  assert.equal(xartis.ypsosTomis(fo, 2), 5);
  const e = { key: 'ArrowUp', shiftKey: true };
  assert.deepEqual(xartis.vimaPliktrou(e), [0, -xartis.PROEPILOGES_XARTI.epiShift * xartis.VIMA]);
  assert.deepEqual(xartis.vimaPliktrou(e, { epiShift: 10, vima: 2 }), [0, -20]);
});

test('πλοήγηση: το ελάχιστο παράθυρο ζουμ σε εικονοστοιχεία μετρά', () => {
  const B = { left: 0, top: 0, width: 800, height: 600 };
  const k = kameres(); valeAnalogia(k, B.width / B.height);
  const c = k.prooptiki; c.position.set(0, 0, 10); c.lookAt(0, 0, 0); c.updateMatrixWorld();
  const rect = { x0: 100, y0: 100, x1: 104, y1: 104 };                    // 4 × 4 px
  assert.equal(ploigisi.opsiParathyrou(c, new THREE.Vector3(), rect, B), null);
  assert.ok(ploigisi.opsiParathyrou(c, new THREE.Vector3(), rect, B, null, { ...ploigisi.PROEPILOGES_PLOIGISIS, parathyroPx: 2 }));
});
