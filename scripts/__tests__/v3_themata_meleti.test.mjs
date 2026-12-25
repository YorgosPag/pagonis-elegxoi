// ΜΕΛ-ΘΕΜ-01 (#490): τα θέματα της μελέτης έχουν ΙΔΙΟ σχήμα με του κτιρίου και ΚΟΙΝΟ module (χωρίς δικό τους αντίγραφο).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { themaDiorthosis, egkyroThema3d, STYL_THEMATON } from '../../public/v3/themata_bcf.js';
import { guidsXoron, aforaAkinito, themataAkinitou, anoixtaThemata, neoThemaMeletis, grapseThemaEntolis } from '../../public/v3/themata_meleti.js';

const G1 = '2O2Fr$t4X7Zf8NOew3FLOH', G2 = '1aB2cD3eF4gH5iJ6kL7mN8', G3 = '0xYz9wV8uT7sR6qP5oN4mL';
const opsi = { v: 1, onoma: 'Θέμα', gramma: null, orofos: '5', leitourgia: 'upto',
  tomi: { orizontia: true, ypsos: 1.2, anapodiOrizontias: false, katheti: null, metra: null, anapodi: false, kouti: null },
  oria: { min: [0, 0, 0], max: [10, 3, 10] }, apostasi_stoxou: 12,
  bcf: { perspective_camera: { camera_view_point: { x: 1, y: -2, z: 3 }, camera_direction: { x: 0, y: 1, z: 0 }, camera_up_vector: { x: 0, y: 0, z: 1 }, field_of_view: 50, aspect_ratio: 1.5 },
    clipping_planes: [{ location: { x: 0, y: 0, z: 1.2 }, direction: { x: 0, y: 0, z: 1 } }], components: { visibility: { default_visibility: true, exceptions: [] } } } };
const baseArg = { titlos: 'Ρωγμή', entoli: 'Επισκευή', stoixeia: [G1], opsi, stigmiotypo: null, syggrafeas: 'Γιώργος', ypefthynos: 'Α', typos: 'Πρόβλημα', sovarotita: 'Σημαντικό' };

test('θέμα μελέτης: ίδιο σχήμα με του κτιρίου + akinito + styl', () => {
  const kt = themaDiorthosis(baseArg);
  const me = neoThemaMeletis({ ...baseArg, kwd: 'K-QQ-1.01', styl: 'realistiko' });
  assert.ok(kt && me);
  assert.ok(egkyroThema3d(me), 'έγκυρο για το κοινό σχήμα');
  assert.equal(me.akinito, 'K-QQ-1.01'); assert.equal(me.styl, 'realistiko');
  assert.equal(kt.styl, undefined);
  const k = o => Object.keys(o).filter(x => !['akinito', 'styl'].includes(x)).sort();
  assert.deepEqual(k(me), k(kt));
  assert.deepEqual(Object.keys(me.thema).sort(), Object.keys(kt.thema).sort());
  assert.deepEqual(egkyroThema3d(JSON.parse(JSON.stringify(me))), me, 'round-trip JSON');
});

test('άκυρη όψη απορρίπτεται· οι δύο όψεις ισχύουν', () => {
  assert.deepEqual([...STYL_THEMATON], ['sxhmatiko', 'realistiko']);
  assert.equal(neoThemaMeletis({ ...baseArg, kwd: 'K-QQ-1.01', styl: 'x' }) && egkyroThema3d({ ...neoThemaMeletis({ ...baseArg, kwd: 'A', styl: 'sxhmatiko' }), styl: 'x' }), null);
  assert.ok(neoThemaMeletis({ ...baseArg, kwd: 'A', styl: 'sxhmatiko' }));
});

test('χωρίς IfcGuid δεν γίνεται θέμα', () => {
  assert.equal(neoThemaMeletis({ ...baseArg, stoixeia: ['όχι-guid'], kwd: 'A' }), null);
});

test('guidsXoron: μοναδικά, μόνο έγκυρα GlobalId', () => {
  assert.deepEqual(guidsXoron([{ gid: G1 }, { gid: G1 }, { gid: 'xx' }, {}, { gid: G2 }]).sort(), [G1, G2].sort());
  assert.deepEqual(guidsXoron(null), []);
});

test('φίλτρο ακινήτου: κωδικός ή χώρος του ακινήτου· ανοιχτά = όχι «Κλειστό»', () => {
  const a = neoThemaMeletis({ ...baseArg, kwd: 'K-QQ-1.01', stoixeia: [G3], styl: 'sxhmatiko' });         // γράφτηκε από τη μελέτη
  const b = themaDiorthosis({ ...baseArg, stoixeia: [G1] });                                             // γράφτηκε στο κτίριο, χώρος του ακινήτου
  const c = themaDiorthosis({ ...baseArg, stoixeia: [G2] });                                             // άλλο ακίνητο
  const o = { kwd: 'K-QQ-1.01', guids: [G1] };
  assert.ok(aforaAkinito(a, o)); assert.ok(aforaAkinito(b, o)); assert.ok(!aforaAkinito(c, o));
  assert.equal(themataAkinitou([a, b, c], o).length, 2);
  const kleisto = { ...a, thema: { ...a.thema, katastasi: 'Κλειστό' } };
  assert.equal(anoixtaThemata([kleisto, b]).length, 1);
});

test('κοινό module: η μελέτη δεν έχει δικό της αντίγραφο σχήματος / αποθήκης / λίστας', () => {
  const s = readFileSync(new URL('../../public/v3/themata_meleti.js', import.meta.url), 'utf8');
  for (const m of ['themata_bcf.js', 'themata_vasi.js', 'lista_thematon.js', 'prosarmogeas_v3.js']) assert.ok(s.includes(`./${m}`), m);
  assert.ok(!/function\s+(egkyroThema3d|themaDiorthosis|apothikiThematon|listaThematonUI)\b/.test(s));
  assert.ok(!/localStorage\./.test(s), 'η αποθήκη είναι η κοινή (apothikiThematon)');
});

// ΕΠΙΛ-ΘΕΜ-02 (#578): «Αίτημα εφαρμογής» — εγγραφή του θέματος εντολής όπως το apothikefse.
const apothiki = (koini, apotelesma) => {
  const grammena = [];
  return { koini, grammena, prosthese: async t => { grammena.push(t); if (apotelesma instanceof Error) throw apotelesma; return apotelesma; } };
};
const ftiaxe = st => (st === 'xalasmeno' ? null : { st });

test('τοπική αποθήκη: αποτυχία εγγραφής ⇒ false (όχι ψευδές «Γράφτηκε»)', async () => {
  assert.equal(await grapseThemaEntolis(apothiki(false, false), ftiaxe, null), false);
  assert.equal(await grapseThemaEntolis(apothiki(false, null), ftiaxe, null), false);
  assert.equal(await grapseThemaEntolis(apothiki(false, new Error('γεμάτη')), ftiaxe, null), false);
  assert.equal(await grapseThemaEntolis(apothiki(false, true), ftiaxe, null), true);
  assert.equal(await grapseThemaEntolis(apothiki(true, false), ftiaxe, null), false, 'και στην κοινή');
  assert.equal(await grapseThemaEntolis(apothiki(true, 'id-1'), ftiaxe, null), true);
});

test('άκυρο θέμα με στιγμιότυπο ⇒ ξανά χωρίς στιγμιότυπο· άκυρο και χωρίς ⇒ τίποτα', async () => {
  const A = apothiki(false, true);
  assert.equal(await grapseThemaEntolis(A, ftiaxe, 'xalasmeno'), true);
  assert.deepEqual(A.grammena, [{ st: null }]);
  const B = apothiki(false, true);
  assert.equal(await grapseThemaEntolis(B, ftiaxe, 'kalo'), true);
  assert.deepEqual(B.grammena, [{ st: 'kalo' }], 'έγκυρο με εικόνα: μένει η εικόνα');
  const C = apothiki(false, true);
  assert.equal(await grapseThemaEntolis(C, () => null, 'kalo'), false);
  assert.deepEqual(C.grammena, [], 'καμία εγγραφή');
});

test('ADR-0017 (εισιτήριο 658): το πάνελ θεμάτων παίρνει τα tokens του koino.css (όχι τα ανύπαρκτα --text/--border)', () => {
  const kod = readFileSync(new URL('../../public/v3/themata_meleti.js', import.meta.url), 'utf8');
  assert.doesNotMatch(kod, /var\(--(text|border)\b/);
  assert.doesNotMatch(kod, /var\(--[a-z0-9-]+,\s*#/i, 'καμία εφεδρική τιμή hex μέσα στο var()');
  assert.match(kod, /color:var\(--ink\);border:1px solid var\(--line\)/);
});
