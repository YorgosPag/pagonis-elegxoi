// ΣΤΑΤ-01: σύνδεσμος που ανοίγει το 3D πάνω σε στοιχεία (#stoixeio=<GlobalId>,…): ανάγνωση, γραφή, και τι κάνει ο viewer. Χωρίς WebGL.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { MINIMATA, ORIO_STOIXEION, deixeStoixeia, diavaseSyndesmoStoixeiou, ftiaxeSyndesmoStoixeiou } from '../../public/v3/syndesmos_stoixeiou.js';
import { gid } from './statika_fantastika.mjs';

const [A, B, C] = [gid(1), gid(2), gid(3)];
const hash = (...g) => new URL(ftiaxeSyndesmoStoixeiou('dokimi', g), 'https://paradeigma.example').hash;

test('ο σύνδεσμος πηγαίνει και ξαναδιαβάζεται, και με $ και _ μέσα στο GlobalId', () => {
  const u = new URL(ftiaxeSyndesmoStoixeiou('dokimi', [A, B, A]), 'https://paradeigma.example');
  assert.deepEqual([u.pathname, u.searchParams.get('ergo'), u.searchParams.get('provoli')], ['/', 'dokimi', '3d']);
  assert.deepEqual(diavaseSyndesmoStoixeiou(u.hash), [A, B]);
  assert.equal(u.search.includes('stoixeio'), false, 'τα στοιχεία μένουν στο #, δεν πάνε στον server');
  assert.deepEqual(diavaseSyndesmoStoixeiou(`#orofos=2&stoixeio=${A}`), [A], 'και χωρίς κωδικοποίηση του $');
});

test('άκυρα: χωρίς στοιχείο null, άκυρο στοιχείο κενή λίστα, και πάνω όριο', () => {
  for (const g of [[], [''], [null], ['x'], [`4${A.slice(1)}`], [`${A}x`], [`${A}"><script>`]]) assert.equal(ftiaxeSyndesmoStoixeiou('dokimi', g), null);
  for (const h of [null, undefined, '', '#', '#thema=1']) assert.equal(diavaseSyndesmoStoixeiou(h), null);
  assert.deepEqual(diavaseSyndesmoStoixeiou('#stoixeio=kati'), []);
  const polla = Array.from({ length: ORIO_STOIXEION + 5 }, (_, i) => gid(i));
  assert.equal(diavaseSyndesmoStoixeiou(hash(...polla)).length, ORIO_STOIXEION);
  assert.ok(ftiaxeSyndesmoStoixeiou('dokimi', polla).length < 2000);
});

/** Ψεύτικος viewer: το μοντέλο φορτώνει μόνο με orofos(null, 'all'), όπως ο αληθινός. exei: GlobalId → όροφοι όπου υπάρχει. */
function viewer(exei, { sfalma = false } = {}) {
  const k = [], akroates = {};
  let fortothike = false;
  return { k, akroates, v3: {
    on(t, f) { akroates[t] = f; return () => { delete akroates[t]; }; },
    async orofos(id, leitourgia) { k.push(['orofos', id, leitourgia]); await null; if (sfalma) akroates.sfalma?.(new Error('δίκτυο')); fortothike ||= leitourgia === 'all'; },
    minima: (keimeno, o) => k.push(['minima', keimeno, o]),
    epilogi: { vres: g => (fortothike ? (exei[g] ?? []).map(orofos => ({ orofos, id: g })) : []), async polla(l, tropos, apo) { k.push(['polla', l, tropos, apo]); }, estiasi: () => k.push(['estiasi']), monoAuto: () => k.push(['monoAuto']) },
  } };
}
const kliseis = k => k.map(x => x[0]).filter(x => x !== 'orofos');

test('βρίσκει το στοιχείο σε όποιον όροφο είναι, το απομονώνει ώστε να φαίνεται και μέσα από τοίχους, και εστιάζει', async () => {
  const { v3, k, akroates } = viewer({ [A]: ['1', '2'] }), provoli = [];
  assert.equal(await deixeStoixeia(v3, hash(A), { prosorini: t => provoli.push(t) }), 1);
  assert.deepEqual(k[0], ['orofos', null, 'all'], 'πρώτα όλοι οι όροφοι, αλλιώς το «δεν βρέθηκε» θα ήταν ψέμα');
  assert.deepEqual(k.find(x => x[0] === 'polla'), ['polla', [{ orofos: '1', id: A }, { orofos: '2', id: A }], 'nea', 'syndesmos']);
  assert.deepEqual(kliseis(k), ['polla', 'monoAuto', 'estiasi']);
  assert.deepEqual(provoli, ['xray']);
  akroates.oratotita({ kryfa: 5, mono: { orofos: '1', id: A } });
  assert.deepEqual(provoli, ['xray'], 'όσο είναι απομονωμένο');
  akroates.oratotita({ kryfa: 0, mono: null });
  assert.deepEqual(provoli, ['xray', null], '«Δείξε όλα»: γυρίζει η προβολή του χρήστη');
  assert.equal(akroates.oratotita, undefined, 'μία φορά: δεν πειράζει επόμενη απομόνωση του χρήστη');
});

test('στοιχείο σε έναν όροφο: μένει μόνο αυτός, πριν από την επιλογή· σε πολλούς μένουν όλοι', async () => {
  const enas = viewer({ [A]: ['0'], [B]: ['0'] }), polloi = viewer({ [A]: ['0'], [B]: ['1'] });
  const eipe = [];
  await deixeStoixeia(enas.v3, hash(A, B), { neosOrofos: o => eipe.push(o) });
  assert.deepEqual(eipe, ['0'], 'το μαθαίνει η σελίδα: τίτλος και κάτοψη στον ίδιο όροφο');
  assert.deepEqual(enas.k.map(x => x.slice(0, 3)).filter(x => x[0] === 'orofos').at(-1), ['orofos', '0', 'one']);
  assert.ok(enas.k.findIndex(x => x[2] === 'one') < enas.k.findIndex(x => x[0] === 'polla'), 'η αλλαγή ορόφου σβήνει την επιλογή');
  await deixeStoixeia(polloi.v3, hash(A, B), { neosOrofos: o => eipe.push(o) });
  assert.equal(eipe.length, 1);
  assert.equal(polloi.k.some(x => x[2] === 'one'), false);
});

test('ό,τι δεν βρίσκεται γράφεται, ποτέ σιωπή· το μήνυμα μένει ως την επόμενη ενέργεια', async () => {
  const kanena = viewer({});
  assert.equal(await deixeStoixeia(kanena.v3, hash(A)), 0);
  assert.deepEqual(kanena.k.at(-1), ['minima', MINIMATA.kanena, { xronos: 0 }]);
  const merika = viewer({ [B]: ['1'] });
  assert.equal(await deixeStoixeia(merika.v3, hash(A, B, C)), 1);
  assert.deepEqual(kliseis(merika.k), ['polla', 'monoAuto', 'estiasi', 'minima'], 'μετά την επιλογή, που σβήνει το προηγούμενο μήνυμα');
  assert.equal(merika.k.at(-1)[1], MINIMATA.merika(1, 3));
  const akyros = viewer({ [A]: ['1'] });
  assert.equal(await deixeStoixeia(akyros.v3, '#stoixeio=kati'), 0);
  assert.deepEqual(akyros.k, [['minima', MINIMATA.akyros, { xronos: 0 }]]);
  const diktyo = viewer({}, { sfalma: true });
  await deixeStoixeia(diktyo.v3, hash(A));
  assert.equal(diktyo.k.at(-1)[1], MINIMATA.sfalma, 'όροφος που δεν φόρτωσε δεν λέγεται «δεν υπάρχει στο μοντέλο»');
});

test('στοιχείο σε κλειστό επίπεδο που δεν έχει κατέβει: κατεβαίνει μόνο όταν λείπει κάτι, και μετά βρίσκεται', async () => {
  const exei = { [A]: ['1'] }, a = viewer(exei);
  let lipseis = 0;
  a.v3.fortoseOkna = async () => { lipseis++; exei[B] = ['diktya']; return true; };
  assert.equal(await deixeStoixeia(a.v3, hash(A)), 1);
  assert.equal(lipseis, 0, 'όλα βρέθηκαν: καμία επιπλέον λήψη');
  assert.equal(await deixeStoixeia(a.v3, hash(B)), 1);
  assert.equal(lipseis, 1);
  const b = viewer({});
  b.v3.fortoseOkna = async () => { throw new Error('δίκτυο'); };
  await deixeStoixeia(b.v3, hash(A));
  assert.equal(b.k.at(-1)[1], MINIMATA.sfalma, 'λήψη που απέτυχε δεν λέγεται «δεν υπάρχει»');
});

test('ο στόχος του συνδέσμου κάνει την εστίαση και παίρνει όλο το hash· θέση που δεν ταιριάζει γράφεται', async () => {
  const a = viewer({ [A]: ['1'] }), h = `${hash(A)}&kouti=0,0,0,1,1,1`;
  let ektos = false;
  a.v3.stoxos = { syndesmos(x) { a.k.push(['stoxos', x]); return { simadi: !ektos, ektos }; } };
  await deixeStoixeia(a.v3, h);
  assert.deepEqual(kliseis(a.k), ['polla', 'monoAuto', 'stoxos'], 'μία εστίαση, μετά την απομόνωση');
  assert.deepEqual(a.k.at(-1), ['stoxos', h]);
  ektos = true;
  await deixeStoixeia(a.v3, h);
  assert.deepEqual(a.k.at(-1), ['minima', MINIMATA.ektos, { xronos: 0 }]);
});

test('χωρίς τέτοιο hash δεν αγγίζει τίποτα, και viewer που έκλεισε δεν παίρνει εντολές', async () => {
  const a = viewer({ [A]: ['1'] });
  assert.equal(await deixeStoixeia(a.v3, '#thema=1'), null);
  assert.deepEqual(a.k, []);
  const b = viewer({ [A]: ['1'] });
  await deixeStoixeia(b.v3, hash(A), { zei: () => false });
  assert.deepEqual(kliseis(b.k), []);
});

test('ο viewer το διαβάζει μόνος του, άρα δουλεύει σε κάθε σελίδα με 3D', () => {
  assert.match(readFileSync(new URL('../../public/v3/pyrinas.js', import.meta.url), 'utf8'), /v3\.syndesmos = \(hash, o\) => \(diavaseSyndesmoAkinitou\(hash\) === null \? deixeStoixeia : deixeAkinito\)\(v3, hash, \{\s*zei: \(\) => !katastrafike, prosorini: /);
  assert.match(readFileSync(new URL('../../public/v3/pyrinas.js', import.meta.url), 'utf8'), /if \(r\.syndesmos !== false\) v3\.syndesmos\(canvas\.ownerDocument\?\.defaultView\?\.location\?\.hash\);/);
});

test('κανένα στατικό import: το αρχείο το φορτώνουν και τα script που ανεβάζουν, χωρίς τον viewer', () => {
  assert.doesNotMatch(readFileSync(new URL('../../public/v3/syndesmos_stoixeiou.js', import.meta.url), 'utf8'), /^\s*import\s*[{*'"\w]/m);
});
