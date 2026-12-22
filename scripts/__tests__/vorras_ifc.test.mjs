// ΚΑΤ-ΒΟΡ-IFC (#365): ο βορράς από το `voras` του dedomena_3d_index.json (ΣΥΓ-Δ), στη σύμβαση της σελίδας
// (μοίρες από το +y της κάτοψης, δεξιόστροφα). Τα voras φτιάχνονται εδώ με τον ΙΔΙΟ τύπο με το pagonis-bim
// (dedomena3d/exagogi.py, voras()): gonia_moires = atan2(-x, y), από τον +Y, αριστερόστροφα.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHash } from 'node:crypto';
import { eggrafiIfc, gwniaVorra, gwniaVorraIfc } from '../../public/arxeia.js';

const DEG = 180 / Math.PI;
/** Όπως το exagogi.voras(): (x, y) = διάνυσμα του βορρά στο επίπεδο του IFC. */
const voras = (pigi, x, y) => ({ pigi, dianysma_ifc: [x, y], gonia_moires: Math.atan2(-x, y) * DEG });
const konta = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} ≠ ${b}`);
// Το IfcMapConversion του έργου (το ίδιο με το v3_vorras.test.mjs) και η θέση του IfcSite.
const XA = 0.9999939239743115, XO = -0.0034859739612870424;
/** Ανεξάρτητα, όπως στο v3_vorras.test.mjs: αζιμούθιο κανάβου + σύγκλιση ΤΜ87 στη θέση του έργου. */
function vorrasApoIfc() {
  const lat = 40.6834313 / DEG, dlon = (22.9111928 - 24) / DEG;
  return -(Math.atan2(-XO, XA) * DEG + Math.atan(Math.tan(dlon) * Math.sin(lat)) * DEG);
}
const ERGO = { geoanafora: { crs: 'EPSG:2100', x_tetmimeni: XA, x_tetagmeni: XO }, oikopedo: { geo_platos: 40.6834313, geo_mikos: 22.9111928 } };

test('TrueNorth: βέλος = −gonia_moires, ως ΑΝΤΙΘΕΤΟ πρόσημο (το IFC μετρά αριστερόστροφα, η σελίδα δεξιόστροφα)', () => {
  // TrueNorth (−sin 20°, cos 20°) = ο βορράς 20° αριστερόστροφα από το +Y ⇒ στη σελίδα −20°.
  const r = gwniaVorraIfc({ voras: voras('TrueNorth', -Math.sin(20 / DEG), Math.cos(20 / DEG)) });
  assert.deepEqual({ ...r, deg: Math.round(r.deg * 1e9) / 1e9 }, { deg: -20, pigi: 'TrueNorth', kanavos: false });
  konta(gwniaVorraIfc({ voras: voras('TrueNorth', 1, 0) }).deg, 90);   // βορράς στον +X = 90° δεξιόστροφα
  // ίδια σύμβαση με τη μεταβατική πηγή: geo.vorras_deg είναι ήδη «αριστερόστροφα»
  konta(gwniaVorraIfc({ voras: { pigi: 'TrueNorth', gonia_moires: -0.5101 } }).deg, gwniaVorra({ vorras_deg: -0.5101 }));
});

test('MapConversion σε ΕΓΣΑ 87 με θέση IfcSite: βορράς κανάβου + σύγκλιση ΤΜ87 = ο σημερινός +0,51° (0,1°)', () => {
  const r = gwniaVorraIfc({ ...ERGO, voras: voras('MapConversion', XO, XA) });
  assert.equal(r.kanavos, false);
  konta(r.deg, vorrasApoIfc(), 1e-9);
  konta(r.deg, 0.5101, 0.1);
  // χωρίς τη σύγκλιση θα ήταν ~−0,2°: η διόρθωση μετρά, όχι στρογγύλεμα
  assert.ok(Math.abs(r.deg - -voras('MapConversion', XO, XA).gonia_moires) > 0.5);
});

test('MapConversion χωρίς ΕΓΣΑ 87 ή χωρίς θέση: βορράς ΚΑΝΑΒΟΥ, με τη σημαία kanavos', () => {
  const v = voras('MapConversion', XO, XA);
  for (const ix of [{ voras: v }, { ...ERGO, voras: v, geoanafora: { crs: 'EPSG:32634' } }, { ...ERGO, voras: v, oikopedo: { geo_platos: null, geo_mikos: null } },
    { ...ERGO, voras: v, oikopedo: { geo_platos: 0, geo_mikos: 0 } }]) {
    const r = gwniaVorraIfc(ix);
    assert.equal(r.kanavos, true, JSON.stringify(ix));
    konta(r.deg, -v.gonia_moires);
  }
});

test('axonas_Y: το IFC δεν έχει βορρά ⇒ deg null (κανένα βέλος, ποτέ 0)· χωρίς voras ⇒ null (εφεδρεία στη μελέτη)', () => {
  assert.deepEqual(gwniaVorraIfc({ voras: voras('axonas_Y', 0, 1) }), { deg: null, pigi: 'axonas_Y', kanavos: false });
  assert.equal(gwniaVorraIfc({ voras: { pigi: 'TrueNorth', gonia_moires: 'x' } }).deg, null);
  for (const ix of [null, undefined, {}, { voras: null }, { voras: 'TrueNorth' }]) assert.equal(gwniaVorraIfc(ix), null);
});

test('eggrafiIfc: {sha, json} → αντικείμενο μόνο με σωστό sha256 (ίδιος έλεγχος με το v3, χωρίς να φορτωθεί το v3)', async () => {
  const json = JSON.stringify({ voras: { pigi: 'TrueNorth', gonia_moires: 3 } }), sha = createHash('sha256').update(json).digest('hex');
  assert.deepEqual(await eggrafiIfc({ sha, json }), JSON.parse(json));
  await assert.rejects(eggrafiIfc({ sha: '0'.repeat(64), json }), /sha256/);
  await assert.rejects(eggrafiIfc({ sha, json: json + ' ' }), /sha256/);
  for (const e of [null, {}, { sha: 'x', json }, { sha, json: 3 }]) await assert.rejects(eggrafiIfc(e), /μορφή/);
  const n = 'null';
  await assert.rejects(eggrafiIfc({ sha: createHash('sha256').update(n).digest('hex'), json: n }), /αντικείμενο/);
});
