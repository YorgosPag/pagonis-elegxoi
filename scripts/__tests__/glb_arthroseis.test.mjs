// Δοκιμές του ΑΝΕΒ-ΑΡΘ-01 (scripts/glb_arthroseis.mjs + montela.mjs): αρθρώσεις μετά το glb-klasi, έλεγχος της εξόδου,
// υποχώρηση ένα βήμα τη φορά, κοινό όριο χρόνου. Χωρίς Python, χωρίς σύνδεση, μόνο συνθετικά GLB (glb_pseytiko.mjs).
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, test } from 'node:test';

import { elegxosEkdosis } from '../../public/v3/stroseis_meletis.js';
import {
  ORIO_EMPLOUTISMOU_MS, SIMA_XORIS_ARTHROSEIS, emploutiseOla, minymaStadiou, orismataArthroseon,
} from '../glb_arthroseis.mjs';
import { ORIO_GLB_KLASI_MS, SIMA_XORIS_KLASI, emploutise } from '../glb_klasi.mjs';
import { etoimase } from '../montela_etoimasia.mjs';
import { ARTH, diavaseGlb, pseytikiGlbArthroseis, pseytikiGlbKlasi, stisimoGlb } from './glb_pseytiko.mjs';

const sha = b => createHash('sha256').update(b).digest('hex');
const GEO = 'a'.repeat(64);
const fakeloi = [];
afterEach(() => { for (const f of fakeloi.splice(0)) rmSync(f, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); });
const stisimo = (epil = {}) => {
  const f = mkdtempSync(join(tmpdir(), 'glba-'));
  fakeloi.push(f);
  return stisimoGlb(f, { pigi: { eggrafo: 'GEO.ifc', sha256: GEO }, xoroi: true, ...epil });
};
const index = f => JSON.parse(readFileSync(join(f, 'montelo_3d_index.json'), 'utf8'));
const onomata = r => r.stadia.map(s => s.onoma);

/** Στη θέση του trexeMeOrio: `klasi` / `arthroseis` = επιλογές των ψεύτικων εντολών ή συνάρτηση που δίνει το αποτέλεσμα. */
function runner(kliseis, { klasi = {}, arthroseis = {} } = {}) {
  return (entoli, orismata, orio, ep) => {
    const [, , onoma, eisodos, ifc, exodos] = orismata;
    kliseis.push({ onoma, entoli, orismata, orio, ep });
    const e = onoma === 'glb-klasi' ? klasi : arthroseis;
    if (typeof e === 'function') return e();
    (onoma === 'glb-klasi' ? pseytikiGlbKlasi : pseytikiGlbArthroseis)(eisodos, exodos, { ifc, ...e });
    return { status: 0, stdout: '', stderr: '' };
  };
}

describe('ΑΝΕΒ-ΑΡΘ-01: glb-arthroseis μετά το glb-klasi', () => {
  test('με ρύθμιση: arth στα extras, η αναφορά στα δεδομένα της βάσης, ίδια γεωμετρία, η είσοδος δεν αλλάζει', () => {
    const s = stisimo(), k = [], prin = s.fotografia();
    const r = emploutiseOla(s.m, s.rythm, { fyllo: '^Φ', klironomia: ['IfcShadingDevice'], rolos_komvou: ['Κ1', 'Κ2'] }, s.tmp, { trexe: runner(k) });
    assert.deepEqual(onomata(r), ['glb-arthroseis', 'glb-klasi', 'arxiko']);
    assert.match(r.minymata[1], /^✓ glb-arthroseis: άρθρωση σε 1\/5 στοιχεία \(σε \d+,\d''\)$/);
    assert.deepEqual(s.fotografia(), prin);
    assert.deepEqual(k.map(x => x.onoma), ['glb-klasi', 'glb-arthroseis']);
    assert.deepEqual(k[1].orismata.slice(3), [r.stadia[1].fakelos, s.ifc, r.stadia[0].fakelos,
      '--fyllo=^Φ', '--klironomia', 'IfcShadingDevice', '--rolos-komvou', 'Κ1', 'Κ2']);
    assert.equal(k[1].entoli, s.rythm.python);
    assert.ok(k[1].ep.env.PYTHONPATH.startsWith(s.R));
    const { dedomena } = etoimase(r.stadia[0].fakelos, { meArthroseis: true });
    assert.deepEqual(JSON.parse(dedomena.anafora_arthroseis).provlimata, []);
    const st = diavaseGlb(Buffer.from(JSON.parse(dedomena.st).b64, 'base64'));
    assert.deepEqual(st.js.meshes[0].extras.features[0].arth, ARTH);
    assert.equal(st.js.meshes[0].extras.features[0].ifc, 'IfcRailing.NOTDEFINED', 'μένουν και τα πεδία του glb-klasi');
    assert.deepEqual(st.bin, diavaseGlb(readFileSync(join(s.m, 'montelo_3d_st.glb'))).bin);
  });

  test('χωρίς το κλειδί: ίδια bytes με το σκέτο glb-klasi, μία κλήση· χωρίς "glb_klasi" το κλειδί δεν κάνει τίποτα', () => {
    const s = stisimo(), k = [];
    const r = emploutiseOla(s.m, s.rythm, null, s.tmp, { trexe: runner(k) });
    assert.deepEqual(onomata(r), ['glb-klasi', 'arxiko']);
    assert.equal(k.length, 1);
    const s2 = stisimo(), m = emploutise(s2.m, s2.rythm, s2.tmp, { trexe: runner([]) });
    assert.deepEqual(etoimase(r.stadia[0].fakelos).dedomena, etoimase(m.fakelos).dedomena);
    assert.deepEqual(emploutiseOla(s.m, null, null, s.tmp), { stadia: [{ onoma: 'arxiko', fakelos: s.m }], minymata: [] });
    const mono = emploutiseOla(s.m, null, {}, s.tmp, { trexe: runner(k) });
    assert.deepEqual(onomata(mono), ['arxiko']);
    assert.match(mono.minymata.join(), /ισχύει μόνο μαζί με το "glb_klasi"/);
    assert.ok(!mono.minymata.join().includes(SIMA_XORIS_ARTHROSEIS));
    assert.equal(k.length, 1);
  });

  test('IFC εμπλουτισμού άλλο από της γεωμετρίας ⇒ ίδιο pigi.sha256, η έκδοση της μελέτης «ίδια»', () => {
    const s = stisimo();
    const r = emploutiseOla(s.m, s.rythm, {}, s.tmp, { trexe: runner([]) });
    for (const { fakelos } of r.stadia.slice(0, 2)) {
      const ix = index(fakelos);
      assert.deepEqual(ix.pigi, { eggrafo: 'GEO.ifc', sha256: GEO });
      assert.deepEqual(ix.pigi_ifc, { arxeio: 'model.ifc', sha256: sha(readFileSync(s.ifc)) });
      assert.equal(elegxosEkdosis({ sha256_ifc: GEO }, ix).katastasi, 'idia');
    }
    assert.deepEqual(index(r.stadia[0].fakelos).pedia, ['arth']);
  });

  test('index χωρίς pigi.sha256 ⇒ μένει κενό και η μελέτη «δεν επιβεβαιώνεται», ακόμη κι αν ταιριάζει το IFC του εμπλουτισμού', () => {
    const s = stisimo({ pigi: { eggrafo: 'GEO.ifc' } });
    const r = emploutiseOla(s.m, s.rythm, {}, s.tmp, { trexe: runner([]) });
    const ix = index(r.stadia[0].fakelos);
    assert.deepEqual(ix.pigi, { eggrafo: 'GEO.ifc' });
    assert.equal(elegxosEkdosis({ sha256_ifc: ix.pigi_ifc.sha256 }, ix).katastasi, 'agnosti');
    assert.match(r.minymata[0], /pigi\.sha256/);
  });

  test('provlimata > 0 ⇒ ανεβαίνει, προειδοποίηση με πλήθος, χωρίς το σήμα της νέας δοκιμής', () => {
    const s = stisimo(), p = { gid: 'G7', onoma: 'x', provlima: 'y' };
    const r = emploutiseOla(s.m, s.rythm, {}, s.tmp, { trexe: runner([], { arthroseis: { provlimata: [p, p] } }) });
    assert.equal(onomata(r)[0], 'glb-arthroseis');
    assert.match(r.minymata[1], /⚠ 2 στοιχεία με ασυνεπή δεδομένα άρθρωσης/);
    assert.ok(!r.minymata.join('\n').includes(SIMA_XORIS_ARTHROSEIS));
  });

  test('3D-ΚΟΥΦ-02: τα αναλυτικά κουφώματα δεν περνούν από τις εντολές και ανεβαίνουν ίδια από κάθε στάδιο', () => {
    const s = stisimo(), K = 'montelo_3d_0_konta.glb', ix = index(s.m), eidan = [];
    writeFileSync(join(s.m, K), 'konta-glb');
    ix.orofoi[0].koufomata_konta = { arxeio: K, sha256: sha('konta-glb'), bytes: 9 };
    writeFileSync(join(s.m, 'montelo_3d_index.json'), JSON.stringify(ix));
    const trexe = runner([]);
    const r = emploutiseOla(s.m, s.rythm, {}, s.tmp, { trexe: (e, o, ...alla) => { eidan.push(existsSync(join(o[3], K))); return trexe(e, o, ...alla); } });
    assert.deepEqual(eidan, [false, false]);
    assert.deepEqual(onomata(r), ['glb-arthroseis', 'glb-klasi', 'arxiko']);
    for (const f of r.stadia) assert.equal(Buffer.from(JSON.parse(etoimase(f.fakelos).dedomena.konta_0).b64, 'base64').toString(), 'konta-glb', f.onoma);
  });

  const lathos = (o = {}) => () => ({ status: null, stdout: '', stderr: '', ...o });
  for (const [ti, arthroseis, re] of [
    ['κωδικός 2', lathos({ status: 2, stderr: '✗ glb-arthroseis: κακό IFC' }), /κακό IFC/],
    ['λήξη ορίου', lathos({ signal: 'SIGTERM', error: Object.assign(new Error('ETIMEDOUT'), { code: 'ETIMEDOUT' }) }), /η εντολή απέτυχε/],
    ['αλλαγμένο BIN', { xalase: 'bin' }, /\(BIN\) δεν έμεινε ίδια/],
    ['άλλη σειρά gid', { xalase: 'seira' }, /πλήθος ή σειρά GlobalId/],
    ['λιγότερα στοιχεία', { xalase: 'leipei' }, /πλήθος ή σειρά GlobalId/],
    ['λάθος sha256 ορόφου', { xalase: 'sha:montelo_3d_st.glb' }, /montelo_3d_st\.glb: το sha256/],
    ['λάθος sha256 χώρων', { xalase: 'sha:montelo_3d_xoroi.glb' }, /montelo_3d_xoroi\.glb: το sha256/],
    ['καμία αναφορά', { xalase: 'anafora' }, /glb_arthroseis\.json/],
    ['καμία έξοδος', lathos({ status: 0 }), /./],
  ]) {
    test(`αποτυχία (${ti}) ⇒ ανεβαίνει η έξοδος του glb-klasi, με το σήμα των αρθρώσεων μόνο`, () => {
      const s = stisimo();
      const r = emploutiseOla(s.m, s.rythm, {}, s.tmp, { trexe: runner([], { arthroseis }) });
      assert.deepEqual(onomata(r), ['glb-klasi', 'arxiko']);
      assert.match(r.minymata[1], re);
      assert.ok(r.minymata[1].includes(SIMA_XORIS_ARTHROSEIS));
      assert.ok(!r.minymata.join('\n').includes(SIMA_XORIS_KLASI));
      assert.ok(etoimase(r.stadia[0].fakelos).dedomena.st);
    });
  }

  test('αποτυχία του glb-klasi ⇒ αρχικά GLB, οι αρθρώσεις δεν δοκιμάζονται', () => {
    const s = stisimo(), k = [];
    const r = emploutiseOla(s.m, s.rythm, {}, s.tmp, { trexe: runner(k, { klasi: lathos({ status: 2 }) }) });
    assert.deepEqual(r.stadia, [{ onoma: 'arxiko', fakelos: s.m }]);
    assert.deepEqual(k.map(x => x.onoma), ['glb-klasi']);
    assert.ok(r.minymata[0].includes(SIMA_XORIS_KLASI));
  });

  test('κοινό όριο 2\'30\'\' για τις δύο εντολές: η δεύτερη παίρνει ό,τι απομένει· εξάντληση ⇒ δεν ξεκινά', () => {
    assert.equal(ORIO_EMPLOUTISMOU_MS, 150_000);
    for (const [diarkeia, menei] of [[100_000, 50_000], [150_000, null]]) {
      const s = stisimo(), k = [];
      let ora = 0;
      const vasi = runner(k);
      const trexe = (...x) => { const r = vasi(...x); if (x[1][2] === 'glb-klasi') ora += diarkeia; return r; };
      const r = emploutiseOla(s.m, s.rythm, {}, s.tmp, { trexe, tora: () => ora });
      assert.equal(k[0].orio, Math.min(ORIO_GLB_KLASI_MS, ORIO_EMPLOUTISMOU_MS));
      if (menei) assert.equal(k[1].orio, menei);
      else {
        assert.equal(k.length, 1);
        assert.equal(onomata(r)[0], 'glb-klasi');
        assert.match(r.minymata[1], /εξάντλησε το κοινό όριο των 150''/);
      }
    }
  });

  test('μήνυμα ανά στάδιο όταν δεν περνά το etoimase: το σωστό σήμα στο καθένα', () => {
    assert.ok(minymaStadiou('glb-arthroseis', 'x').includes(SIMA_XORIS_ARTHROSEIS));
    assert.ok(!minymaStadiou('glb-arthroseis', 'x').includes(SIMA_XORIS_KLASI));
    assert.ok(minymaStadiou('glb-klasi', 'x').includes(SIMA_XORIS_KLASI));
  });

  test('ρυθμίσεις: ό,τι λείπει = προεπιλογή της εντολής· λάθος τύπος ή άγνωστο πεδίο ⇒ σαφές σφάλμα', () => {
    assert.deepEqual(orismataArthroseon({}), []);
    assert.deepEqual(orismataArthroseon({ klironomia: [] }), ['--klironomia'], 'κενή λίστα = καμία κληρονομιά');
    for (const x of [true, [], 'x', { fyllo: 5 }, { klironomia: 'IfcDoor' }, { rolos_komvou: ['--ifc'] }, { filo: 'x' }]) {
      assert.throws(() => orismataArthroseon(x), /glb_arthroseis/, JSON.stringify(x));
    }
  });
});
