// ADR-0026: 3D από πολλά κτίρια (ένα IFC το καθένα) ⇒ η μελέτη συγκρίνεται με το IFC του δικού της κτιρίου
// (pigi.ktiria), και το πεδίο φτάνει ακέραιο ως τη σελίδα. Μόνο συνθετικά δεδομένα, χωρίς WebGL.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { pigesMontelou } from '../../public/montela_piges.js';
import { akinitaApoXorous, ktirioAkinitou } from '../../public/v3/lista_akiniton.js';
import { plaisioMeleti3d } from '../../public/v3/meleti3d_selida.js';
import { elegxosEkdosis } from '../../public/v3/stroseis_meletis.js';
import { emploutiseOla } from '../glb_arthroseis.mjs';
import { etoimase } from '../montela_etoimasia.mjs';
import { pseytikiGlbArthroseis, pseytikiGlbKlasi, stisimoGlb } from './glb_pseytiko.mjs';

const S1 = '1'.repeat(64), S2 = '2'.repeat(64), S3 = '3'.repeat(64);
const PIGI = Object.freeze({ eggrafo: 'PROTO.ifc', sha256: S1, ktiria: [
  { ktirio: 'K', arxeio: 'PROTO.ifc', sha256: S1 }, { ktirio: 'B', arxeio: 'DEYTERO.ifc', sha256: S2 }] });
const elegxos = (sha, ktirio, ktiria = PIGI.ktiria) => elegxosEkdosis({ ifc: 'MELETI.ifc', sha256_ifc: sha }, { pigi: { ...PIGI, ktiria } }, ktirio);
const fakeloi = [];
after(() => { for (const f of fakeloi) rmSync(f, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); });

test('δύο κτίρια σωστά ⇒ «ίδια» και στα δύο, με λατινικό ή ελληνικό γράμμα', () => {
  for (const [sha, k] of [[S1, 'K'], [S1, 'Κ'], [S2, 'B'], [S2, 'Β'], [S2.toUpperCase(), ' β ']]) assert.equal(elegxos(sha, k).katastasi, 'idia', k);
  const ellinika = [{ ktirio: 'Κ', sha256: S1 }, { ktirio: 'Β', sha256: S2 }];
  assert.equal(elegxos(S2, 'B', ellinika).katastasi, 'idia', 'ελληνικό στη λίστα, λατινικό στον κωδικό');
});

test('άλλαξε ένα κτίριο ⇒ «άλλη» μόνο σε αυτό, και το μήνυμα δείχνει το δικό του αρχείο', () => {
  const ktiria = [PIGI.ktiria[0], { ktirio: 'B', arxeio: 'DEYTERO.ifc', sha256: S3 }];
  assert.equal(elegxos(S1, 'K', ktiria).katastasi, 'idia');
  const r = elegxos(S2, 'B', ktiria);
  assert.equal(r.katastasi, 'alli');
  assert.match(r.minima, /από αυτή του 3D \(DEYTERO\.ifc, sha256 333333333333…\)/);
  assert.doesNotMatch(r.minima, /PROTO/);
});

test('μελέτη με το sha256 του άλλου κτιρίου ⇒ «άλλη», ποτέ «ίδια»', () => {
  assert.equal(elegxos(S1, 'B').katastasi, 'alli', 'ούτε από το pigi.sha256');
  assert.equal(elegxos(S2, 'K').katastasi, 'alli');
});

test('κτίριο εκτός λίστας, άγνωστο, διπλό ή άκυρη εγγραφή ⇒ «άγνωστη», ακόμη κι αν ταιριάζει το pigi.sha256', () => {
  const k1 = { ktirio: 'K', arxeio: 'PROTO.ifc', sha256: S1 };
  for (const [onoma, ktirio, ktiria] of [
    ['εκτός λίστας', 'C'], ['κενό κτίριο', ''], ['χωρίς κτίριο', undefined],
    ['διπλό', 'K', [k1, { ...k1, sha256: S2 }]], ['διπλό με ίδιο sha', 'K', [k1, k1]], ['διπλό ελληνικό / λατινικό', 'K', [k1, { ...k1, ktirio: 'Κ' }]],
    ['άκυρο sha', 'K', [{ ...k1, sha256: 'όχι' }]], ['χωρίς sha', 'K', [{ ktirio: 'K' }]], ['κενό όνομα', '', [{ ...k1, ktirio: '' }]],
    ['κενή λίστα', 'K', []], ['null', 'K', null], ['όχι λίστα', 'K', { K: S1 }], ['σκουπίδια', 'K', [null, 7, 'K']],
  ]) {
    const r = elegxosEkdosis({ ifc: 'MELETI.ifc', sha256_ifc: S1 }, { pigi: { ...PIGI, ktiria: ktiria === undefined ? PIGI.ktiria : ktiria } }, ktirio);
    assert.equal(r.katastasi, 'agnosti', onoma);
    assert.match(r.minima, /^Δεν επιβεβαιώνεται η έκδοση: .*MELETI\.ifc/, onoma);
  }
});

test('παλιά μορφή χωρίς pigi.ktiria ⇒ ακριβώς ίδιο αποτέλεσμα, με ή χωρίς κτίριο', () => {
  for (const pigi of [{ eggrafo: 'PROTO.ifc', sha256: S1 }, { eggrafo: 'PROTO.ifc' }, undefined]) {
    for (const sha of [S1, S2, 'άκυρο', undefined]) {
      assert.deepEqual(elegxosEkdosis({ sha256_ifc: sha }, { pigi }, 'B'), elegxosEkdosis({ sha256_ifc: sha }, { pigi }));
    }
  }
  assert.equal(elegxosEkdosis({ sha256_ifc: S1 }, { pigi: { sha256: S1 } }, 'B').katastasi, 'idia');
  assert.equal(elegxosEkdosis({ sha256_ifc: S2 }, { pigi: { sha256: S1 } }, 'B').katastasi, 'alli');
});

test('το κτίριο του ακινήτου: πεδίο του IFC, αλλιώς ο κωδικός· ίδιο με τη λίστα ακινήτων', () => {
  assert.equal(ktirioAkinitou({ kod: 'B-QQ-1.01', ktirio: 'Κ' }, 'B-QQ-1.01'), 'Κ');
  assert.equal(ktirioAkinitou(undefined, 'B-QQ-1.01'), 'B');
  assert.equal(ktirioAkinitou(undefined, 'X'), '');
  const f = { kod: 'B-QQ-1.01', zoni: 'B-QQ-1.01', ifc: 'IfcSpace.INTERNAL', f: '1', ktirio: 'Κ' };
  assert.equal(akinitaApoXorous([f])[0].ktirio, ktirioAkinitou(f, f.kod));
});

function psevtikoDoc() {
  return { createElement: tag => ({ tag, children: [], hidden: false, style: {}, attrs: {}, textContent: '', dataset: {},
    append(...x) { this.children.push(...x); }, setAttribute(k, v) { this.attrs[k] = v; } }) };
}
async function ekdosiSelidas({ kwd, sha, xoros = {} }) {
  const doc = psevtikoDoc();
  const p = plaisioMeleti3d(doc, { goneas: doc.createElement('div'), kwd, meleti: { paragogi: { ifc: 'MELETI.ifc', sha256_ifc: sha } }, three: async () => ({}),
    anoixe: async () => ({ ok: true, v3: {}, euretirio: { pigi: PIGI }, xoroiFeats: [{ kod: 'K-QQ-9.99', ifc: 'IfcSpace', ktirio: 'K' }, { kod: kwd, ifc: 'IfcSpace.INTERNAL', ...xoros }] }) });
  await p.deixe(true);
  return p.ekdosi()?.katastasi;
}

test('η σελίδα μελέτης δίνει το κτίριο του δικού της ακινήτου', async () => {
  assert.equal(await ekdosiSelidas({ kwd: 'B-QQ-1.01', sha: S2 }), 'idia', 'από τον κωδικό');
  assert.equal(await ekdosiSelidas({ kwd: 'B-QQ-1.01', sha: S1 }), 'alli', 'το sha του άλλου κτιρίου');
  assert.equal(await ekdosiSelidas({ kwd: 'X-QQ-1.01', sha: S2, xoros: { ktirio: 'Β' } }), 'idia', 'από το πεδίο του IFC');
  assert.equal(await ekdosiSelidas({ kwd: 'X-QQ-1.01', sha: S2 }), 'agnosti');
});

test('το pigi.ktiria μένει ίδιο: εμπλουτισμός → ανέβασμα → ανάγνωση από τη βάση', async () => {
  const f = mkdtempSync(join(tmpdir(), 'ktiria-'));
  fakeloi.push(f);
  const s = stisimoGlb(f, { pigi: PIGI, xoroi: true });
  const trexe = (_, [, , onoma, eisodos, ifc, exodos]) => {
    (onoma === 'glb-klasi' ? pseytikiGlbKlasi : pseytikiGlbArthroseis)(eisodos, exodos, { ifc });
    return { status: 0, stdout: '', stderr: '' };
  };
  const { stadia } = emploutiseOla(s.m, s.rythm, {}, s.tmp, { trexe });
  assert.deepEqual(stadia.map(x => x.onoma).slice(0, 2), ['glb-arthroseis', 'glb-klasi']);
  for (const { fakelos, onoma } of stadia) {
    assert.deepEqual(JSON.parse(readFileSync(join(fakelos, 'montelo_3d_index.json'), 'utf8')).pigi, PIGI, onoma);
    const { dedomena } = etoimase(fakelos);
    const ix = await pigesMontelou({ db: {}, ref: (_, p) => p, ergo: 'dokimi',
      get: async p => ({ exists: () => p === 'montela/dokimi/index', val: () => dedomena.index }) }).index();
    assert.deepEqual(ix.pigi, PIGI, onoma);
    assert.equal(elegxosEkdosis({ sha256_ifc: S2 }, ix, 'B').katastasi, 'idia', onoma);
  }
});
