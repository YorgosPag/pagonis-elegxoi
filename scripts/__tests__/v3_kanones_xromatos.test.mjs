// ΣΥΓ-02: χρωματισμός και φίλτρα κατά κανόνα (kanones_xromatos.js), κανάλι χρώματος στη GPU (ylika.js) και υπόμνημα
// (ypomnima_ui.js), χωρίς browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';

const THREE = await import('three');
const { KatastasiStoixeion, KANALI, PALETA_KANONON, meKatastasi } = await import('../../public/v3/ylika.js');
const { oratotita } = await import('../../public/v3/oratotita.js');
const K = await import('../../public/v3/kanones_xromatos.js');
const { ypomnimaUI } = await import('../../public/v3/ypomnima_ui.js');
const { antithesi } = await import('../../public/v3/karfitses.js');
const M = await import('../../public/v3/index.js');
const { sygkrisiOrofon } = await import('../../public/v3/onomata_ifc.js');

const GID = c => c.repeat(22);   // GlobalId 22 χαρακτήρων
const kanonas = (etiketa, idiotita, timi, xroma, extra = {}) => ({ etiketa, synthikes: [{ idiotita, telestis: 'isa', timi }], xroma, ...extra });

// ─── στοιχείο των κανόνων ──────────────────────────────────────────────────────────────────────────────────────────

test('στοιχείο από τα πεδία του GLB: βασικά + ομάδα «Μοντέλο», χωρίς κενά πεδία', () => {
  const s = K.stoixeioKanonon({ ifc: 'IfcWall', typos: 'Τοίχος 25', n: 'Τ1', kod: 'W-01', ly: 'ΦΕΡΩΝ', mat: 'Σκυρόδεμα' }, { orofos: '1', onomaOrofou: 'Α΄ όροφος' });
  assert.deepEqual(s, { klasi: 'IfcWall', onoma: 'Τ1', typos: 'Τοίχος 25', psets: { Μοντέλο: { Επίπεδο: 'ΦΕΡΩΝ', Υλικό: 'Σκυρόδεμα', Όροφος: 'Α΄ όροφος', Κωδικός: 'W-01' } } });
  const k = K.stoixeioKanonon({ kod: 'X' }, {});
  assert.deepEqual(k, { klasi: undefined, onoma: 'X', typos: undefined, psets: { Μοντέλο: { Κωδικός: 'X' } } });
});

test('στοιχείο: τα δεδομένα ΣΥΓ-Δ υπερισχύουν (μία πηγή, Κ-099), gid λίστα, και τα πρόσθετα της σελίδας', () => {
  const dedomena = new Map([['1', { stoixeia: { [GID('b')]: { klasi: 'IfcSlab', onoma: 'Πλάκα', psets: { Pset_SlabCommon: { IsExternal: false } }, qtos: { Q: { Area: 12 } } } } }]]);
  const f = { ifc: 'IfcBuildingElementProxy', gid: [GID('a'), GID('b')], ly: 'ΦΕΡΩΝ' };
  const s = K.stoixeioKanonon(f, { orofos: '1', dedomena, prosthetes: (x, o) => ({ Ακίνητο: { Κωδικός: `Δ-${o}` }, Μοντέλο: { Επίπεδο: 'ΨΕΜΑ' } }) });
  assert.equal(s.klasi, 'IfcSlab');
  assert.equal(s.onoma, 'Πλάκα');
  assert.deepEqual(s.psets.Pset_SlabCommon, { IsExternal: false });
  assert.deepEqual(s.qtos, { Q: { Area: 12 } });
  assert.deepEqual(s.psets.Ακίνητο, { Κωδικός: 'Δ-1' });
  assert.equal(s.psets.Μοντέλο.Επίπεδο, 'ΦΕΡΩΝ', 'η σελίδα δεν γράφει πάνω στην ομάδα του μοντέλου');
  const allos = K.stoixeioKanonon(f, { orofos: '2', dedomena });
  assert.equal(allos.klasi, 'IfcSlab', 'GlobalId σε άλλο όροφο: βρίσκεται');
  assert.equal(K.stoixeioKanonon(f, { orofos: '1', prosthetes: () => { throw new Error('x'); } }).klasi, 'IfcBuildingElementProxy', 'σφάλμα της σελίδας: δεν σπάει');
});

// ─── σύνολα ────────────────────────────────────────────────────────────────────────────────────────────────────────

test('σύνολο: άκυροι κανόνες πετιούνται, όριο 15, ο πρώτος κανόνας κερδίζει, «Λοιπά»', () => {
  assert.equal(K.egkyroSynolo(null), null);
  assert.equal(K.egkyroSynolo({ kanones: [{ synthikes: [], xroma: '#ff0000' }, kanonas('α', 'klasi', 'IfcWall', 'κόκκινο')] }), null, 'χωρίς συνθήκη / χωρίς έγκυρο χρώμα');
  const s = K.egkyroSynolo({ onoma: ' Δοκιμή ', ypoloipa: 'xxx', kanones: [kanonas('Τοίχοι', 'klasi', 'IfcWall', '#FF0000'), kanonas('', 'Μοντέλο.Επίπεδο', 'ΦΕΡΩΝ', '#00ff00'), kanonas('Κρυφά', 'klasi', 'IfcSpace', null, { krypse: true })] });
  assert.equal(s.onoma, 'Δοκιμή'); assert.equal(s.ypoloipa, 'kanena');
  assert.deepEqual(s.kanones.map(k => [k.etiketa, k.xroma, k.krypse]), [['Τοίχοι', '#ff0000', false], ['Μοντέλο.Επίπεδο ΦΕΡΩΝ', '#00ff00', false], ['Κρυφά', null, true]]);
  const polloi = K.egkyroSynolo({ kanones: Array.from({ length: 20 }, (_, i) => kanonas(`${i}`, 'klasi', `C${i}`, '#123456')) });
  assert.equal(polloi.kanones.length, K.MEGISTOI_KANONES);
  assert.equal(K.MEGISTOI_KANONES, PALETA_KANONON - 1);

  const toixos = K.stoixeioKanonon({ ifc: 'IfcWall', ly: 'ΦΕΡΩΝ' }), plaka = K.stoixeioKanonon({ ifc: 'IfcSlab', ly: 'ΦΕΡΩΝ' }), xoros = K.stoixeioKanonon({ ifc: 'IfcSpace' }), allo = K.stoixeioKanonon({ ifc: 'IfcDoor' });
  assert.deepEqual([toixos, plaka, xoros, allo].map(x => K.kanonasStoixeiou(x, s)), [0, 1, 2, -1], 'ο τοίχος ταιριάζει και στο «ΦΕΡΩΝ», αλλά κερδίζει ο πρώτος');
  assert.deepEqual(K.apotelesma(toixos, s), { kanonas: 0, thesi: 1, krypse: false });
  assert.deepEqual(K.apotelesma(xoros, s), { kanonas: 2, thesi: 0, krypse: true });
  assert.deepEqual(K.apotelesma(allo, s), { kanonas: -1, thesi: 0, krypse: false });
  assert.deepEqual(K.apotelesma(allo, { ...s, ypoloipa: 'gkri' }), { kanonas: -1, thesi: K.THESI_LOIPON, krypse: false });
  assert.deepEqual(K.apotelesma(allo, { ...s, ypoloipa: 'krypse' }), { kanonas: -1, thesi: 0, krypse: true });
  const i = K.egkyroSynolo({ kanones: [{ etiketa: 'Ή', syndesmos: 'i', xroma: '#000000', synthikes: [{ idiotita: 'klasi', telestis: 'isa', timi: 'IfcDoor' }, { idiotita: 'klasi', telestis: 'isa', timi: 'IfcSpace' }] }] });
  assert.deepEqual([allo, xoros, toixos].map(x => K.kanonasStoixeiou(x, i)), [0, 0, -1]);

  const p = K.paletaSynolou(s);
  assert.equal(p.length, PALETA_KANONON);
  assert.deepEqual([p[0], p[1], p[PALETA_KANONON - 1]], ['#ff0000', '#00ff00', K.XROMA_LOIPON]);
  const { ana, loipa } = K.aksiologisi([toixos, plaka, xoros, allo, allo], s);
  assert.deepEqual([ana, loipa], [[1, 1, 1], 2]);
  assert.deepEqual(K.ypomnima(s, { ana, loipa }).map(g => [g.thesi, g.etiketa, g.plithos]), [[0, 'Τοίχοι', 1], [1, 'Μοντέλο.Επίπεδο ΦΕΡΩΝ', 1], [2, 'Κρυφά', 1], [-1, 'Λοιπά', 2]]);
  assert.deepEqual(K.ypomnima(null), []);
});

test('παλέτα: 15 διαφορετικά χρώματα, το γκρι των «Λοιπών» διαφέρει, κάθε χρώμα ξεχωρίζει από το χαρτί ή το μελάνι', () => {
  assert.equal(new Set(K.PALETA).size, K.MEGISTOI_KANONES);
  assert.ok(!K.PALETA.includes(K.XROMA_LOIPON));
  // στα 3D οι επιφάνειες σκιάζονται· στο υπόμνημα το δείγμα έχει περίγραμμα μελανιού, άρα αρκεί 3:1 με ένα από τα δύο (WCAG 1.4.11)
  for (const x of K.PALETA) assert.ok(Math.max(antithesi(x, '#ffffff'), antithesi(x, '#1a1a1a')) >= 3, x);
});

test('σύνολο ανά τιμή: κατά πλήθος, πάνω από 15 → γκρι «Λοιπά», χρώματα της σελίδας, λίστα τιμών = η πρώτη', () => {
  const st = [...Array(3).fill('IfcWall'), ...Array(2).fill('IfcSlab'), 'IfcDoor'].map(ifc => K.stoixeioKanonon({ ifc }));
  st.push(K.stoixeioKanonon({ ifc: ['IfcDoor', 'IfcWall'] }), K.stoixeioKanonon({}));
  const s = K.synoloKataTimi(st, 'klasi', { onoma: 'Κλάση IFC' });
  assert.deepEqual(s.kanones.map(k => k.etiketa), ['IfcWall', 'IfcDoor', 'IfcSlab'], 'ισοπαλία 2-2: αλφαβητικά');
  assert.deepEqual(s.kanones.map(k => k.xroma), K.PALETA.slice(0, 3));
  assert.equal(s.ypoloipa, 'kanena');
  assert.deepEqual(K.aksiologisi(st, s), { ana: [4, 1, 2], loipa: 1 }, 'το στοιχείο με [IfcDoor, IfcWall] μετρά στο IfcDoor για τη σειρά, αλλά βάφεται από τον πρώτο κανόνα που ταιριάζει (IfcWall)');
  const polla = Array.from({ length: 20 }, (_, i) => K.stoixeioKanonon({ ifc: `C${String(i).padStart(2, '0')}` }));
  const p = K.synoloKataTimi(polla, 'klasi');
  assert.equal(p.kanones.length, 15); assert.equal(p.ypoloipa, 'gkri');
  const polisi = K.synoloKataTimi(['Διαθέσιμο', 'Πωλήθηκε', 'Πωλήθηκε'].map(x => ({ psets: { Ακίνητο: { 'Κατάσταση πώλησης': x } } })), 'Ακίνητο.Κατάσταση πώλησης', { xromata: { 'πωληθηκε': '#c00000', Διαθέσιμο: 'όχι χρώμα' } });
  assert.deepEqual(polisi.kanones.map(k => [k.etiketa, k.xroma]), [['Πωλήθηκε', '#c00000'], ['Διαθέσιμο', K.PALETA[1]]]);
  const log = K.synoloKataTimi([{ psets: { P: { E: true } } }, { psets: { P: { E: false } } }], 'P.E');
  assert.deepEqual(log.kanones.map(k => k.etiketa).sort((a, b) => a.localeCompare(b, 'el')), ['Ναι', 'Όχι']);
  assert.deepEqual(K.aksiologisi([{ psets: { P: { E: true } } }], log).loipa, 0, 'λογική τιμή: ο κανόνας ταιριάζει');
  assert.equal(K.synoloKataTimi([], 'klasi'), null, 'καμία τιμή = κανένα σύνολο');
});

test('URL: σύνολο → κείμενο → ίδιο σύνολο· χαλασμένο / τεράστιο = null', () => {
  const s = K.egkyroSynolo({ onoma: 'Πώληση & «ΔΟΚΙΜΗ»', ypoloipa: 'gkri', kanones: [kanonas('Α', 'Ακίνητο.Κωδικός', 'Α1', '#0072b2'), { etiketa: 'Β', syndesmos: 'i', krypse: true, synthikes: [{ idiotita: 'qto.Εμβαδό', telestis: 'megalytero', timi: '12,5' }, { idiotita: 'klasi', telestis: 'yparxei' }] }] });
  const t = K.synoloSeKeimeno(s);
  assert.match(t, /^[A-Za-z0-9%\-_.!~*'()]+$/, 'ασφαλές για URL');
  assert.deepEqual(K.synoloApoKeimeno(t), s);
  assert.equal(K.synoloApoKeimeno('%7Bxx'), null);
  assert.equal(K.synoloApoKeimeno(''), null);
  assert.equal(K.synoloApoKeimeno('a'.repeat(K.ORIO_KEIMENOU + 1)), null);
  assert.equal(K.synoloSeKeimeno({ kanones: [] }), null);
});

test('αποθηκευμένα σύνολα: αποθήκη της σελίδας, ίδιο όνομα = αντικατάσταση, χαλασμένη αποθήκη = άδεια', () => {
  const mnimi = new Map(), apothiki = { getItem: k => mnimi.get(k) ?? null, setItem: (k, v) => mnimi.set(k, v) };
  const a = K.neaSynola({ apothiki }), akoustike = [];
  a.on(l => akoustike.push(l.length));
  assert.equal(a.apothikefse({ onoma: 'Τοίχοι', kanones: [kanonas('Τ', 'klasi', 'IfcWall', '#000000')] }).onoma, 'Τοίχοι');
  a.apothikefse({ onoma: 'τοιχοι', kanones: [kanonas('Τ', 'klasi', 'IfcWall', '#ffffff')] });
  assert.equal(a.lista().length, 1); assert.equal(a.pare('ΤΟΙΧΟΙ').kanones[0].xroma, '#ffffff');
  assert.equal(a.apothikefse({ onoma: 'Χ', kanones: [] }), null);
  assert.equal(K.neaSynola({ apothiki }).lista().length, 1, 'διαβάζεται ξανά από την αποθήκη');
  const l = a.lista(); l[0].kanones[0].xroma = '#999999';
  assert.equal(a.pare('Τοίχοι').kanones[0].xroma, '#ffffff', 'αντίγραφα, όχι η εσωτερική κατάσταση');
  assert.ok(a.diagrafi('Τοίχοι')); assert.ok(!a.diagrafi('Τοίχοι'));
  assert.deepEqual(akoustike, [1, 1, 0]);
  mnimi.set(K.KLEIDI_SYNOLON, '{χαλασμένο');
  assert.deepEqual(K.neaSynola({ apothiki }).lista(), []);
  assert.deepEqual(K.neaSynola({ apothiki: { getItem() { throw new Error('απαγορεύεται'); } } }).lista(), []);
});

// ─── ο ελεγκτής πάνω σε ψεύτικο πυρήνα ───────────────────────────────────────────────────────────────────────────

const FEATS = o => [{ ifc: 'IfcWall', ly: 'ΦΕΡΩΝ', kod: `W${o}` }, { ifc: 'IfcSlab', ly: 'ΦΕΡΩΝ', kod: `S${o}` }, { ifc: 'IfcSpace', ly: 'ΧΩΡΟΙ', kod: `A${o}` }, { ifc: 'IfcDoor', ly: 'ΚΟΥΦΩΜΑΤΑ', kod: `D${o}` }];
function neo({ oratoi = ['0', '1', '2'] } = {}) {
  const gegonota = [], akroates = new Map();
  const ctx = {
    FL: new Map(), anaFortosi: [], kare: 0, zitaSxediasi() { ctx.kare++; }, flo: id => ({ id, onoma: `Όροφος ${id}` }) /* όπως ο πυρήνας: αντικείμενο */, oratoi: () => oratoi,
    ev: { emit: (t, d) => { gegonota.push([t, d]); (akroates.get(t) || []).forEach(f => f(d)); }, on: (t, f) => { akroates.set(t, [...(akroates.get(t) || []), f]); return () => akroates.set(t, akroates.get(t).filter(x => x !== f)); } },
  };
  ctx.oratotita = oratotita(ctx);
  const k = K.kanonesXromatos(ctx);
  const fortose = (id, feats = FEATS(id)) => {
    const r = { id, feats, kat: new KatastasiStoixeion(feats.length), meshes: [{ visible: true, userData: { ids: feats.map((_, i) => i) } }] };
    ctx.FL.set(id, r); ctx.anaFortosi.forEach(f => f(r));
    return r;
  };
  const xromata = id => ctx.FL.get(id).feats.map((_, i) => ctx.FL.get(id).kat.xroma(i)).join('');
  const kryfa = id => ctx.FL.get(id).feats.map((_, i) => (ctx.FL.get(id).kat.get(i, KANALI.kryfo) ? 1 : 0)).join('');
  const teleftaio = () => gegonota.filter(([t]) => t === 'kanones').at(-1)?.[1];
  return { ctx, k, api: k.api, fortose, xromata, kryfa, gegonota, teleftaio, set oratoi(v) { oratoi = v; } };
}
const SYNOLO = { onoma: 'Δοκιμή', kanones: [kanonas('Τοίχοι', 'klasi', 'IfcWall', '#ff0000'), kanonas('Φέρων', 'Μοντέλο.Επίπεδο', 'ΦΕΡΩΝ', '#00ff00'), kanonas('Χώροι', 'klasi', 'IfcSpace', null, { krypse: true })] };

test('ελεγκτής: χρώμα στο κανάλι A και στην παλέτα του ορόφου, απόκρυψη μέσω της κοινής ορατότητας, γεγονός με υπόμνημα', () => {
  const t = neo();
  const r0 = t.fortose('0');
  assert.equal(t.xromata('0'), '0000', 'χωρίς σύνολο: κανένα χρώμα');
  const s = t.api.vale(SYNOLO);
  assert.equal(s.kanones.length, 3);
  assert.equal(t.xromata('0'), '1200');
  assert.equal(t.kryfa('0'), '0010');
  assert.equal('#' + r0.kat.uniforms.uPaleta.value[0].getHexString(), '#ff0000');
  assert.equal('#' + r0.kat.uniforms.uPaleta.value[1].getHexString(), '#00ff00');
  assert.equal(r0.kat.uniforms.uPaleta.value.length, PALETA_KANONON);
  assert.equal(r0.kat.ekdosiKryfon > 0, true, 'η απόκρυψη περνά από το κανάλι «κρυφό»');
  assert.deepEqual(t.teleftaio().ypomnima.map(g => [g.etiketa, g.plithos]), [['Τοίχοι', 1], ['Φέρων', 1], ['Χώροι', 1], ['Λοιπά', 1]]);
  assert.ok(t.gegonota.some(([e]) => e === 'oratotita'), 'η ορατότητα το λέει σε δέντρο / σελίδα');
  assert.equal(t.api.vale({ kanones: [] }), null, 'άκυρο: δεν αλλάζει τίποτα');
  assert.equal(t.xromata('0'), '1200');
});

test('ελεγκτής: όροφος που φορτώνει μετά, πλήθη μόνο στους ορατούς ορόφους, στοιχεία κανόνα για την επιλογή', () => {
  const t = neo();
  t.fortose('0');
  t.api.vale({ ...SYNOLO, ypoloipa: 'gkri' });
  t.fortose('1');
  const r1 = t.ctx.FL.get('1');
  assert.deepEqual(r1.feats.map((_, i) => r1.kat.xroma(i)), [1, 2, 0, K.THESI_LOIPON]);
  assert.equal(t.kryfa('1'), '0010');
  assert.deepEqual(t.api.ypomnima().map(g => g.plithos), [2, 2, 2, 2]);
  t.oratoi = ['1'];
  assert.deepEqual(t.api.ypomnima().map(g => g.plithos), [1, 1, 1, 1], 'ο όροφος 0 δεν φαίνεται');
  assert.deepEqual(t.api.stoixeiaKanona(0), [{ orofos: '1', id: 0 }]);
  assert.deepEqual(t.api.stoixeiaKanona(-1), [{ orofos: '1', id: 3 }]);
  t.ctx.ev.emit('orofoi', {});
  assert.deepEqual(t.teleftaio().ypomnima.map(g => g.plithos), [1, 1, 1, 1], 'αλλαγή ορόφων = νέο υπόμνημα');
});

test('ελεγκτής: «Καθάρισε» ξαναδείχνει ΜΟΝΟ όσα έκρυψε ο κανόνας· ό,τι έκρυψε ο χρήστης μένει κρυφό', () => {
  const t = neo();
  t.fortose('0');
  t.ctx.oratotita.vale([{ orofos: '0', id: 3 }], false);   // ο χρήστης κρύβει την πόρτα
  t.api.vale({ ...SYNOLO, ypoloipa: 'krypse' });
  assert.equal(t.kryfa('0'), '0011');
  t.ctx.oratotita.vale([{ orofos: '0', id: 2 }], true);    // ο χρήστης ξαναδείχνει τον χώρο
  t.api.vale({ onoma: 'Χωρίς απόκρυψη', kanones: [kanonas('Τοίχοι', 'klasi', 'IfcWall', '#ff0000')] });
  assert.equal(t.kryfa('0'), '0001', 'η πόρτα ήταν κρυφή από τον χρήστη πριν από τον κανόνα');
  assert.equal(t.xromata('0'), '1000');
  t.api.katharise();
  assert.deepEqual([t.xromata('0'), t.kryfa('0'), t.api.synolo(), t.api.ypomnima()], ['0000', '0001', null, []]);
});

test('ελεγκτής: έτοιμα σύνολα από το GLB και από τη σελίδα (μία πηγή)· δεδομένα ΣΥΓ-Δ· διαθέσιμες ιδιότητες· καταστροφή', () => {
  const t = neo();
  t.fortose('0'); t.fortose('1');
  assert.deepEqual(t.api.etoimo('klasi').kanones.map(k => k.etiketa), ['Πόρτα', 'Πλάκα', 'Χώρος', 'Τοίχος']);
  assert.deepEqual(t.api.etoimo('orofos').kanones.map(k => k.etiketa), ['Όροφος 0', 'Όροφος 1']);
  assert.deepEqual(t.api.etoimo('epipedo').kanones.map(k => [k.etiketa, t.api.ypomnima()[0].plithos]).slice(0, 1), [['ΦΕΡΩΝ', 4]]);
  assert.equal(t.api.etoimo('polisi'), null, 'χωρίς τα δεδομένα της σελίδας: τίποτα');
  assert.equal(t.api.etoimo('δεν υπάρχει'), null);
  t.api.prosthetes((f, o) => (f.ifc === 'IfcSpace' ? { Ακίνητο: { Κωδικός: f.kod, 'Κατάσταση πώλησης': o === '0' ? 'Πωλήθηκε' : 'Διαθέσιμο' } } : null));
  const p = t.api.etoimo('polisi', { xromata: { Πωλήθηκε: '#c00000' } });
  assert.deepEqual(p.kanones.map(k => [k.etiketa, k.xroma]), [['Διαθέσιμο', K.PALETA[0]], ['Πωλήθηκε', '#c00000']]);
  assert.equal(t.xromata('0'), '0020');
  assert.deepEqual(t.api.etoimo('diamerisma').kanones.map(k => k.etiketa), ['A0', 'A1']);
  t.api.vale({ onoma: 'Pset', kanones: [{ etiketa: 'Εξωτερικά', xroma: '#0072b2', synthikes: [{ idiotita: 'Pset_WallCommon.IsExternal', telestis: 'isa', timi: 'ναι' }] }] });
  assert.equal(t.xromata('0'), '0000', 'χωρίς ΣΥΓ-Δ δεν υπάρχει Pset');
  t.ctx.FL.get('0').feats[0].gid = GID('w');
  t.api.dedomena(new Map([['0', { stoixeia: { [GID('w')]: { klasi: 'IfcWall', psets: { Pset_WallCommon: { IsExternal: true } } } } }]]));
  assert.equal(t.xromata('0'), '1000', 'με ΣΥΓ-Δ: ο κανόνας σε Pset δουλεύει χωρίς άλλη αλλαγή');
  const d = t.api.diathesimes().map(x => x.diadromi);
  assert.ok(['klasi', 'Μοντέλο.Επίπεδο', 'Ακίνητο.Κατάσταση πώλησης', 'Pset_WallCommon.IsExternal'].every(x => d.includes(x)), d.join());
  const prin = t.ctx.anaFortosi.length;
  t.k.katastrofi();
  assert.equal(t.ctx.anaFortosi.length, prin - 1);
});

test('ελεγκτής: όνομα ορόφου από το αντικείμενο του πυρήνα· σειρά ορόφων κατά στάθμη από τη σελίδα (seiraOrofon)', () => {
  const t = neo();
  t.fortose('0'); t.fortose('1'); t.fortose('2');
  assert.deepEqual(t.api.etoimo('orofos').kanones.map(k => k.etiketa), ['Όροφος 0', 'Όροφος 1', 'Όροφος 2'], 'ποτέ «[object Object]»');
  t.api.seiraOrofon(sygkrisiOrofon({ orofoi: [{ id: '2', onoma: 'Όροφος 2', bbox: [0, 0, -3, 1, 1, 0] }, { id: '1', onoma: 'Όροφος 1', bbox: [0, 0, 0, 1, 1, 3] }, { id: '0', onoma: 'Όροφος 0', bbox: [0, 0, 3, 1, 1, 6] }] }));
  assert.deepEqual(t.api.etoimo('orofos').kanones.map(k => k.etiketa), ['Όροφος 2', 'Όροφος 1', 'Όροφος 0'], 'κατά στάθμη από τη σελίδα, όχι αλφαβητικά');
  t.api.seiraOrofon(null);
  assert.deepEqual(t.api.etoimo('orofos').kanones.map(k => k.etiketa), ['Όροφος 0', 'Όροφος 1', 'Όροφος 2']);
  t.api.seiraOrofon('όχι συνάρτηση');
  assert.deepEqual(t.api.etoimo('orofos').kanones.map(k => k.etiketa), ['Όροφος 0', 'Όροφος 1', 'Όροφος 2']);
});

// ─── shader ────────────────────────────────────────────────────────────────────────────────────────────────────────

function metaglotisi(epiloges = {}) {
  const kat = new KatastasiStoixeion(4), m = meKatastasi(new THREE.MeshLambertMaterial(), kat, { value: new THREE.Color() }, epiloges);
  const sh = { uniforms: {}, vertexShader: THREE.ShaderLib.lambert.vertexShader, fragmentShader: THREE.ShaderLib.lambert.fragmentShader };
  m.onBeforeCompile(sh);
  return { sh, kat, m };
}

test('shader: παλέτα 16 χρωμάτων, χρώμα κανόνα μετά το χρώμα επιπέδου / χαρτιού, όχι στις ακμές ούτε στο X-ray', () => {
  const { sh, kat } = metaglotisi();
  assert.match(sh.fragmentShader, /uniform vec3 uPaleta\[16\];/);
  assert.equal(sh.uniforms.uPaleta, kat.uniforms.uPaleta, 'το uniform ανήκει στον όροφο (ίδιο αντικείμενο)');
  const f = sh.fragmentShader, xarti = f.indexOf('diffuseColor.rgb = uXarti.rgb'), xroma = f.indexOf('diffuseColor.rgb = uPaleta[v3xr - 1]');
  assert.ok(xarti > 0 && xroma > xarti, 'ο κανόνας μετά το χρώμα του επιπέδου / χαρτιού');
  assert.match(f, /uXarti\.w < 1\.5 && v3kat\.a < 0\.002\) outgoingLight = uXarti\.rgb/, '«Γραμμές»: το στοιχείο με κανόνα δεν γίνεται χαρτί');
  assert.equal((f.match(/texelFetch\(uKat/g) || []).length, 1, 'καμία επιπλέον ανάγνωση της υφής (καρέ/″)');
  for (const e of [{ uPx: { value: 1 } }, { monoKryfa: true }]) {
    const x = metaglotisi(e).sh.fragmentShader;
    assert.ok(!x.includes('uPaleta[v3xr - 1]'), JSON.stringify(Object.keys(e)));
    assert.ok(!x.includes('v3kat.a < 0.002'));
  }
});

test('κατάσταση: valeXroma γράφει μόνο το κανάλι A, 0…16, χωρίς να αγγίζει τα κρυφά', () => {
  const k = new KatastasiStoixeion(3), ekd = k.ekdosiKryfon;
  k.tex.needsUpdate = false;
  const v0 = k.tex.version;
  k.valeXroma(1, 5);
  assert.equal(k.xroma(1), 5); assert.equal(k.data[1 * 4 + KANALI.xroma], 5);
  assert.ok(k.tex.version > v0, 'ανεβαίνει στη GPU');
  k.valeXroma(1, 17); assert.equal(k.xroma(1), 0, 'εκτός παλέτας = κανένα');
  k.valeXroma(2, 1.5); assert.equal(k.xroma(2), 0);
  k.valeXroma(9, 3); assert.equal(k.xroma(9), 0);
  assert.equal(k.ekdosiKryfon, ekd, 'οι σκιές δεν ξαναϋπολογίζονται για ένα χρώμα');
  assert.equal(k.get(1, KANALI.kryfo), false);
});

// ─── υπόμνημα ────────────────────────────────────────────────────────────────────────────────────────────────────

function eggrafo() {
  const doc = {};
  doc.createElement = tag => {
    const e = new EventTarget();
    Object.assign(e, { tagName: tag.toUpperCase(), style: {}, dataset: {}, attrs: {}, paidia: [], goneas: null, textContent: '', title: '', ownerDocument: doc, disabled: false, value: '', id: '', htmlFor: '', label: '' });
    e.setAttribute = (k, v) => { e.attrs[k] = String(v); };
    e.getAttribute = k => e.attrs[k] ?? null;
    e.append = (...p) => { for (const x of p) { if (x.goneas) x.remove(); x.goneas = e; e.paidia.push(x); } };
    e.replaceChildren = (...p) => { for (const x of [...e.paidia]) x.remove(); e.append(...p); };
    e.remove = () => { if (e.goneas) e.goneas.paidia = e.goneas.paidia.filter(x => x !== e); e.goneas = null; };
    if (tag === 'select') {
      let timi = '';
      Object.defineProperty(e, 'options', { get: () => e.paidia.flatMap(x => (x.tagName === 'OPTGROUP' ? x.paidia : [x])) });
      Object.defineProperty(e, 'value', { get: () => timi, set: v => { timi = e.options.some(o => o.value === v) ? v : ''; } });
    }
    return e;
  };
  return doc;
}
const ola = e => [e, ...e.paidia.flatMap(ola)];
// κλάση ανάμεσα στις κλάσεις του στοιχείου (π.χ. «v3-ids-xromatismos k-btn k-btn--pykno», ADR-0017)
const vres = (e, cls) => ola(e).filter(x => String(x.className).split(/\s+/).includes(cls));

test('υπόμνημα: επιλογή έτοιμου, γραμμές με δείγμα + κείμενο + πλήθος, κλικ = επιλογή στοιχείων, «Καθάρισε», καταστροφή', () => {
  const t = neo(), doc = eggrafo(), d = doc.createElement('div'), epilogis = [];
  t.fortose('0');
  const v3 = { kanones: t.api, on: t.ctx.ev.on, epilogi: { polla: l => epilogis.push(l) } };
  const mnimi = new Map(), synola = K.neaSynola({ apothiki: { getItem: k => mnimi.get(k) ?? null, setItem: (k, v) => mnimi.set(k, v) } });
  const ui = ypomnimaUI(d, v3, { synola });
  const r = d.paidia[0];
  assert.equal(r.tagName, 'SECTION'); assert.equal(r.getAttribute('aria-label'), 'Χρωματισμός κατά κανόνα');
  const [epilogi] = vres(r, 'v3-ypomnima-synolo'), [etiketa] = vres(r, 'v3-ypomnima-etiketa'), [katharise] = vres(r, 'v3-ypomnima-katharise');
  assert.equal(etiketa.htmlFor, epilogi.id, 'ορατή ετικέτα συνδεδεμένη με τη λίστα (WCAG 1.3.1 / 4.1.2)');
  assert.deepEqual(epilogi.options.map(o => o.value), ['', ...K.ETOIMA.map(e => `e:${e.id}`)]);
  assert.equal(vres(r, 'v3-ypomnima-kanonas').length, 0);
  assert.ok(katharise.disabled);

  epilogi.value = 'e:klasi'; epilogi.dispatchEvent(new Event('change'));
  const b = vres(r, 'v3-ypomnima-kanonas');
  assert.deepEqual(b.map(x => vres(x, 'v3-ypomnima-keimeno')[0].textContent), ['Πόρτα', 'Πλάκα', 'Χώρος', 'Τοίχος', 'Λοιπά']);
  assert.deepEqual(b.map(x => vres(x, 'v3-ypomnima-plithos')[0].textContent), ['1', '1', '1', '1', '0']);
  assert.ok(b.every(x => x.tagName === 'BUTTON' && x.type === 'button'), 'εγγενή κουμπιά: Tab / Enter / Space (WCAG 2.1.1)');
  assert.ok(vres(r, 'v3-ypomnima-deigma').every(x => x.getAttribute('aria-hidden') === 'true' && /var\(--ink/.test(x.style.cssText)));
  assert.ok(b[4].disabled, '«Λοιπά» με 0 στοιχεία');
  b[3].dispatchEvent(new Event('click'));
  assert.deepEqual(epilogis, [[{ orofos: '0', id: 0 }]]);
  assert.ok(/var\(--ink/.test(r.style.cssText) && /var\(--paper/.test(r.style.cssText), 'χρώματα από τα tokens (φωτεινό / σκοτεινό θέμα)');

  epilogi.value = 'e:polisi'; epilogi.dispatchEvent(new Event('change'));
  assert.equal(vres(r, 'v3-ypomnima-minima')[0].textContent, 'Δεν υπάρχουν δεδομένα για αυτόν τον χρωματισμό.');
  assert.equal(vres(r, 'v3-ypomnima-minima')[0].getAttribute('role'), 'status');
  assert.equal(t.api.synolo(), null);

  synola.apothikefse({ onoma: 'Κρυφοί χώροι', kanones: [kanonas('Χώροι', 'klasi', 'IfcSpace', null, { krypse: true })] });
  assert.ok(epilogi.options.some(o => o.value === 's:Κρυφοί χώροι'), 'τα αποθηκευμένα μπαίνουν στη λίστα');
  epilogi.value = 's:Κρυφοί χώροι'; epilogi.dispatchEvent(new Event('change'));
  assert.equal(vres(r, 'v3-ypomnima-keimeno')[0].textContent, 'Χώροι (κρυφά)');
  assert.equal(t.kryfa('0'), '0010');
  katharise.dispatchEvent(new Event('click'));
  assert.deepEqual([epilogi.value, t.kryfa('0'), vres(r, 'v3-ypomnima-kanonas').length], ['', '0000', 0]);

  ui.katastrofi();
  assert.equal(d.paidia.length, 0);
  t.api.etoimo('klasi');   // κανένας ακροατής πια: δεν σκάει
});

test('ΦΩΣ-ΑΕΡΑΣ-01: τα σχήματα χώρων στο ίδιο μενού· οι γραμμές φιλτράρουν χώρους· με άλλον χρωματισμό κλείνουν', () => {
  const t = neo(), doc = eggrafo(), d = doc.createElement('div'), log = [];
  t.fortose('0');
  const fosAeras = { sximata: () => [{ id: 'ola', onoma: 'Όλα' }], vale: id => log.push(`vale:${id}`), katharise: () => log.push('katharise'), filtro: k => log.push(`filtro:${k}`) };
  ypomnimaUI(d, { kanones: t.api, on: t.ctx.ev.on, epilogi: { polla: () => log.push('polla') }, fosAeras });
  const r = d.paidia[0], [epilogi] = vres(r, 'v3-ypomnima-synolo'), minima = () => vres(r, 'v3-ypomnima-minima')[0].textContent, grammes = () => vres(r, 'v3-ypomnima-kanonas');
  assert.ok(epilogi.paidia.some(g => g.label === 'Χώροι: φωτισμός και αερισμός'));
  epilogi.value = 'f:ola'; epilogi.dispatchEvent(new Event('change'));
  assert.deepEqual([log.splice(0), minima()], [['vale:ola'], 'Φόρτωση χώρων…']);
  t.ctx.ev.emit('fos_aeras', { sxima: 'ola', ypomnima: [{ thesi: 'ektos', etiketa: 'Εκτός ορίου', xroma: '#d32f2f', plithos: 1, krypse: false }], sfalma: null });
  assert.deepEqual([minima(), grammes().length, grammes()[0].title], ['', 1, 'δείξε μόνο: Εκτός ορίου (1 χώρος)']);
  grammes()[0].dispatchEvent(new Event('click'));
  assert.deepEqual(log.splice(0), ['filtro:ektos']);
  epilogi.value = 'e:klasi'; epilogi.dispatchEvent(new Event('change'));
  assert.deepEqual([log.splice(0), grammes().length > 1], [['katharise'], true]);
  // κλείσιμο ή αποτυχία από το 3D: η λίστα γυρίζει στο «Κανένας» και το σφάλμα διαβάζεται
  epilogi.value = 'f:ola'; t.api.katharise();
  t.ctx.ev.emit('fos_aeras', { sxima: null, ypomnima: [], sfalma: 'δίκτυο' });
  assert.deepEqual([epilogi.value, minima(), grammes().length], ['', 'δίκτυο', 0]);
});

test('index.js: τα exports του ΣΥΓ-02', () => {
  for (const x of ['kanonesXromatos', 'ETOIMA_KANONON', 'egkyroSynolo', 'neaSynolaKanonon', 'synoloSeKeimeno', 'synoloApoKeimeno', 'synoloKataTimi', 'ypomnimaUI']) assert.equal(typeof M[x] === 'undefined', false, x);
});
