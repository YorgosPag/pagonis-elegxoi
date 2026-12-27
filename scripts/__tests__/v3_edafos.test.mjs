// ΕΔΑΦ-01 (ADR-0027): το έδαφος συνοδεύει το ισόγειο και το υπόγειο, χωριστά φίλτρα φυσικού / διαμορφωμένου, αρχική
// κατάσταση ανά όροφο και επιλογή του χρήστη που τηρείται. Αληθινό oratotita.js, φανταστικά δεδομένα, χωρίς browser.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import './v3_three.mjs';

const { KatastasiStoixeion, KANALI } = await import('../../public/v3/ylika.js');
const { oratotita } = await import('../../public/v3/oratotita.js');
const { orofoiOratoi } = await import('../../public/v3/logiki.js');
const { orofoiFantasmatos } = await import('../../public/v3/fantasmata.js');
const { anaforaLoipon, onomaEpipedou, taxinomise } = await import('../../public/v3/taxinomisi_epipedon.js');
const S = await import('../../public/v3/synodeutika.js');

const SEIRA = ['-1', 'ed', '0', '1', '2'];
const FYS = 'ΕΔΑΦΟΣ_ΦΥΣΙΚΟ', FYS_I = 'ΕΔΑΦΟΣ_ΙΣΟΥΨΕΙΣ_ΦΥΣΙΚΟΥ', DIA = 'ΕΔΑΦΟΣ_ΔΙΑΜΟΡΦΩΜΕΝΟ', DIA_I = 'ΕΔΑΦΟΣ_ΙΣΟΥΨΕΙΣ_ΔΙΑΜΟΡΦΩΜΕΝΟΥ';
const FEATS = id => (id === 'ed' ? [{ ly: FYS, gid: 'fys' }, { ly: DIA, gid: 'dia' }, { ly: FYS_I }, { ly: DIA_I }] : [{ ly: 'ΦΕΡΩΝ', gid: `k${id}` }, { ly: 'ΤΟΙΧΟΠΟΙΙΕΣ', gid: `t${id}` }]);

/** Όπως ο πυρήνας: αλλαγή ορόφου = αρχική κατάσταση, μετά φόρτωση όσων λείπουν. */
function neo({ orofos = '0', leitourgia = 'one', synoda = S.SYNODA, r } = {}) {
  const syn = S.egkyraSynoda(synoda, SEIRA), gegonota = [];
  const ctx = {
    SEIRA, r, FL: new Map(), orofos, leitourgia, anaFortosi: [], zitaSxediasi() {}, ev: { emit: (t, d) => gegonota.push([t, d]) },
    oratoi: () => S.meSynoda(orofoiOratoi(SEIRA, ctx.orofos, ctx.leitourgia), syn, SEIRA),
  };
  const o = oratotita(ctx);
  const pigaine = (id, l = ctx.leitourgia) => {
    ctx.orofos = id; ctx.leitourgia = l; o.arxika();
    for (const x of ctx.oratoi()) if (!ctx.FL.has(x)) {
      const feats = FEATS(x), rec = { id: x, feats, kat: new KatastasiStoixeion(feats.length), meshes: [{ visible: true, userData: { ids: feats.map((_, i) => i) } }] };
      ctx.FL.set(x, rec); ctx.anaFortosi.forEach(f => f(rec));
    }
  };
  /** Ποια επίπεδα του εδάφους φαίνονται. */
  const edafos = () => { const rec = ctx.FL.get('ed'); return ctx.oratoi().includes('ed') && rec ? rec.feats.filter((_, i) => !rec.kat.get(i, KANALI.kryfo)).map(f => f.ly) : []; };
  pigaine(orofos);
  return { ctx, o, api: o.api, pigaine, edafos, gegonota };
}

test('το έδαφος φαίνεται μαζί με το ισόγειο και το υπόγειο, σε κάθε λειτουργία, και με κανέναν άλλο όροφο μόνο του', () => {
  const oratoi = (id, l) => S.meSynoda(orofoiOratoi(SEIRA, id, l), S.egkyraSynoda(S.SYNODA, SEIRA), SEIRA);
  assert.deepEqual(oratoi('0', 'one'), ['ed', '0']);
  assert.deepEqual(oratoi('-1', 'one'), ['-1', 'ed']);
  assert.deepEqual(oratoi('-1', 'upto'), ['-1', 'ed']);
  assert.deepEqual(oratoi('0', 'upto'), ['-1', 'ed', '0'], 'όχι δύο φορές');
  assert.deepEqual(oratoi('2', 'one'), ['2']);
  assert.deepEqual(oratoi('2', 'all'), SEIRA);
});

test('συνοδά: δεδομένα, όχι κώδικας· ό,τι δεν υπάρχει στο ευρετήριο αγνοείται', () => {
  assert.deepEqual(S.egkyraSynoda(S.SYNODA, ['0', '1']), [], 'μοντέλο χωρίς πακέτο εδάφους: καμία αλλαγή');
  assert.deepEqual(S.egkyraSynoda([{ paketo: 'x', me: [0, 9] }, { paketo: 'ed' }, null], ['x', '0', 'ed']), [{ paketo: 'x', me: ['0'] }]);
  assert.deepEqual(S.egkyraSynoda('λάθος', SEIRA), []);
  assert.deepEqual(neo({ synoda: [] }).ctx.oratoi(), ['0'], 'σελίδα μελέτης: μόνο ο όροφος');
});

test('αρχικά: στο ισόγειο ανοιχτό το διαμορφωμένο και κλειστό το φυσικό· στο υπόγειο κλειστά και τα δύο', () => {
  const { edafos, pigaine, api } = neo();
  assert.deepEqual(edafos(), [DIA, DIA_I]);
  assert.deepEqual([api.komvos({ ly: FYS }), api.komvos({ ly: DIA })], ['false', 'true'], 'τα κουμπιά λένε ό,τι φαίνεται');
  pigaine('-1'); assert.deepEqual(edafos(), []);
  pigaine('0'); assert.deepEqual(edafos(), [DIA, DIA_I]);
  pigaine('2', 'all'); assert.deepEqual(edafos(), [DIA, DIA_I]);
});

test('η επιλογή του χρήστη τηρείται όταν αλλάζει όροφο και λειτουργία, και πριν ακόμη φορτώσει το έδαφος', () => {
  const { edafos, pigaine, api } = neo();
  api.vale({ ly: FYS }, true); api.vale({ ly: DIA }, false);
  for (const [id, l] of [['-1', 'one'], ['2', 'one'], ['0', 'one'], ['0', 'upto'], ['1', 'all']]) {
    pigaine(id, l);
    assert.deepEqual(edafos(), { '-1': [FYS], 2: [] }[id] ?? [FYS, DIA_I], `${id} ${l}`);
  }
  const b = neo({ orofos: '2' });
  assert.equal(b.api.komvos({ ly: FYS }), 'false', 'αφόρτωτο: η αρχική κατάσταση');
  b.api.vale({ ly: FYS }, true);
  b.pigaine('0');
  assert.deepEqual(b.edafos(), [FYS, DIA, DIA_I]);
});

test('αλλαγή ενός μόνο στοιχείου από το δέντρο δεν χάνεται στην αλλαγή ορόφου', () => {
  const { edafos, pigaine, api } = neo();
  api.vale({ orofos: 'ed', id: 0 }, true);
  pigaine('1'); pigaine('0');
  assert.deepEqual(edafos(), [FYS, DIA, DIA_I]);
});

test('«Κρυμμένα»: ό,τι είναι κλειστό από προεπιλογή δεν μετρά· ό,τι έκλεισε ο χρήστης μετρά', () => {
  const { o, api, pigaine, gegonota } = neo();
  assert.equal(o.kryfa(), 0);
  pigaine('-1'); assert.equal(o.kryfa(), 0);
  pigaine('0');
  api.vale({ ly: DIA }, false); assert.equal(o.kryfa(), 1);
  assert.equal(gegonota.at(-1)[1].kryfa, 1);
});

test('«Δείξε όλα»: ξαναφαίνεται ό,τι έκρυψε ο χρήστης, το φυσικό μένει κλειστό εκτός αν το άνοιξε ο ίδιος', () => {
  const { o, api, edafos } = neo();
  api.vale({ ly: DIA }, false); api.vale({ ly: 'ΦΕΡΩΝ' }, false);
  api.vale({}, true);
  assert.deepEqual([edafos(), o.kryfa()], [[DIA, DIA_I], 0]);
  api.vale({ ly: FYS }, true);
  o.monoAuto({ orofos: '0', id: 0 });
  assert.deepEqual(edafos(), []);
  api.vale({}, true);
  assert.deepEqual([edafos(), o.kryfa()], [[FYS, DIA, DIA_I], 0]);
});

test('απομόνωση και «Κανένα»: η αλλαγή ορόφου δεν ξαναδείχνει το έδαφος', () => {
  const { o, api, edafos, pigaine } = neo();
  o.monoAuto({ orofos: '0', id: 0 });
  pigaine('-1'); pigaine('0'); assert.deepEqual(edafos(), []);
  api.vale({}, true); api.vale({}, false);
  pigaine('-1'); pigaine('0'); assert.deepEqual(edafos(), []);
});

test('όψη BCF: γράφει το φυσικό κρυφό και ξανανοίγει ίδια, μαζί με τις ισοϋψείς που δεν έχουν GlobalId', () => {
  const a = neo({ leitourgia: 'all' }), v = a.api.katastasi().visibility;
  assert.deepEqual(v, { default_visibility: true, exceptions: [{ ifc_guid: 'fys' }] });
  a.api.vale({ ly: FYS }, true);
  a.api.orise(v);
  assert.deepEqual(a.edafos(), [DIA, DIA_I]);
  // όψη άλλου ορόφου, και μετά ισόγειο: το έδαφος ήταν έξω από την όψη, άρα στην αρχική του κατάσταση
  const b = neo({ orofos: '2' });
  b.api.orise({ default_visibility: true, exceptions: [] });
  b.pigaine('0');
  assert.deepEqual(b.edafos(), [DIA, DIA_I]);
});

test('αρχική κατάσταση από παράμετρο: άλλος πίνακας, άλλη εικόνα', () => {
  assert.deepEqual(neo({ r: { arxikaEpipeda: { [DIA]: [] } } }).edafos(), [FYS, FYS_I, DIA_I]);
});

test('ΟΜΑΔ-03: εκσκαφές και Η/Μ κλειστά από το πρόθεμα· το ακριβές όνομα νικά το πρόθεμα', () => {
  const a = S.arxikaEpipeda({ ...S.ARXIKA_EPIPEDA, ΗΜ_ΟΜΒΡΙΑ: ['0'] });
  assert.deepEqual(['ΕΚΣΚΑΦΗ_ΥΠΟΓΕΙΟ_Α', 'ΣΤΡΩΣΗ_ΣΚΥΡΑ_Β', 'ΕΠΙΧΩΣΗ_ΔΙΑΜΟΡΦΩΣΗ', 'ΗΜ_ΝΕΟ', 'ΗΜ_ΟΜΒΡΙΑ', 'ΣΤΑΘΜΕΥΣΗ_ΘΕΣΕΙΣ'].map(l => a.kleisto(l, ['0'])),
    [true, true, true, true, false, false]);
});

test('ΟΜΑΔ-03: οκνό πακέτο: ούτε το «Όλο» το ζητά, μόνο ένα ανοιχτό επίπεδό του, και μόνο στους ορόφους του', () => {
  const seira = ['0', 'hm', '1', '2'], syn = S.egkyraSynoda([{ paketo: 'hm', me: ['0', '1'], epipeda: ['ΗΜ_ΟΜΒΡΙΑ'] }], seira);
  const oratoi = (id, l, thelei) => S.meSynoda(S.xorisOkna(orofoiOratoi(seira, id, l), syn), syn, seira, () => thelei);
  assert.deepEqual([oratoi('2', 'all', false), oratoi('2', 'all', true)], [['0', '1', '2'], seira]);
  assert.deepEqual([oratoi('1', 'one', false), oratoi('1', 'one', true), oratoi('2', 'one', true)], [['1'], ['hm', '1'], ['2']]);
});

test('ΟΜΑΔ-03: ανοιχτό / κλειστό επίπεδο πριν κατέβει το πακέτο του· στην όψη δεν μετρά ως άγνωστο', () => {
  const { ctx, o, api } = neo();
  ctx.synoda = [{ paketo: '2', me: ['0'], epipeda: ['ΗΜ_ΟΜΒΡΙΑ'] }];
  assert.equal(o.anoixto('ΗΜ_ΟΜΒΡΙΑ'), false);
  api.vale({ ly: 'ΗΜ_ΟΜΒΡΙΑ' }, true); assert.equal(o.anoixto('ΗΜ_ΟΜΒΡΙΑ'), true);
  assert.deepEqual(api.katastasi().afortotoi, ['-1', '1']);
  o.monoAuto({ orofos: '0', id: 0 }); assert.equal(o.anoixto('ΗΜ_ΟΜΒΡΙΑ'), false, 'σε απομόνωση δεν κατεβαίνει τίποτα');
});

test('ομάδα «Έδαφος» με ελληνικά ονόματα, όχι στα «Λοιπά»', () => {
  const ola = [DIA_I, FYS, 'ΦΕΡΩΝ', DIA, FYS_I];
  assert.deepEqual(anaforaLoipon(ola), []);
  const g = taxinomise(ola).find(x => x.id === 'G');
  assert.equal(g.titlos, 'Ε. Έδαφος');
  assert.deepEqual(g.epipeda.map(onomaEpipedou), ['Φυσικό έδαφος', 'Ισοϋψείς φυσικού', 'Διαμορφωμένο έδαφος', 'Ισοϋψείς διαμορφωμένου']);
});

test('ο αχνός όροφος «ακριβώς από πάνω / κάτω» προσπερνά το πακέτο του εδάφους', () => {
  const s = S.xorisSynoda(SEIRA, S.egkyraSynoda(S.SYNODA, SEIRA));
  assert.deepEqual([orofoiFantasmatos(s, '-1', 'one', 'panw'), orofoiFantasmatos(s, '0', 'one', 'kato')], [['0'], ['-1']]);
});

test('η σελίδα μελέτης ζητά ρητά viewer χωρίς συνοδά πακέτα', () => {
  const k = readFileSync(new URL('../../public/v3/meleti3d.js', import.meta.url), 'utf8');
  assert.match(k, /dimiourgia\(canvas, \{[^\n]*\bsynoda: \[\]/);
});
