// Πακέτο που αντικαθιστά στοιχεία του κτιρίου (ADR-0028, antikatastasi.js): λογική και ορατότητα, χωρίς browser. Φανταστικά δεδομένα.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';

const { KatastasiStoixeion, KANALI } = await import('../../public/v3/ylika.js');
const { oratotita } = await import('../../public/v3/oratotita.js');
const { antikatastasi } = await import('../../public/v3/antikatastasi.js');
const { kanonesXromatos } = await import('../../public/v3/kanones_xromatos.js');
const { egkyraSynoda, meSynoda, xorisOkna } = await import('../../public/v3/synodeutika.js');
const { orofoiOratoi } = await import('../../public/v3/logiki.js');
const { euretirioSelidas } = await import('../../public/v3/selides_3d.js');

const LY = 'ΠΑΚΕΤΟ_ΕΠΙΦΑΝΕΙΑ', SK = 'ΠΑΚΕΤΟ_ΣΚΕΛΕΤΟΣ', PAK = ['e', 'sk'];
const KTIRIO = [{ ly: 'ΤΟΙΧΟΙ', gid: 'a' }, { ly: 'ΤΟΙΧΟΙ', gid: 'b' }, { ly: 'ΤΟΙΧΟΙ', gid: ['c', 'x'] }, { ly: 'ΤΟΙΧΟΙ' }];
const FEATS = { 0: KTIRIO, 1: [{ ly: 'ΤΟΙΧΟΙ', gid: 'd' }, { ly: 'ΤΟΙΧΟΙ', gid: 'z' }], e: [{ ly: LY, gid: 'p1' }, { ly: LY, gid: 'p2' }], sk: [{ ly: SK, gid: 'q1' }] };

/** Δύο όροφοι και δύο οκνά πακέτα για τα ίδια στοιχεία. fortose() δημοσιεύει όπως ο πυρήνας, orofos() αλλάζει τι είναι στην οθόνη. */
function neo({ antik = ['a', 'b', 'c', 'd'], arxika = { [LY]: ['0'], [SK]: [] } } = {}) {
  const SEIRA = ['0', '1', 'e', 'sk'], gegonota = [];
  const synoda = egkyraSynoda([{ paketo: 'e', me: ['0'], epipeda: [LY], antikathista: antik }, { paketo: 'sk', me: ['0'], epipeda: [SK], antikathista: antik }], SEIRA);
  const ctx = { SEIRA, synoda, FL: new Map(), vathos: ['0', '1'], anaFortosi: [], zitaSxediasi() {}, ev: { emit: (t, d) => gegonota.push([t, d]) }, r: { arxikaEpipeda: arxika } };
  ctx.oratoiOrofoi = () => xorisOkna(ctx.vathos, synoda);
  ctx.oratoi = () => meSynoda(ctx.oratoiOrofoi(), synoda, SEIRA, s => ctx.FL.has(s.paketo));
  ctx.antikatastasi = antikatastasi(ctx);
  ctx.oratotita = oratotita(ctx);
  const fortose = (...ids) => ids.forEach(id => {
    const feats = FEATS[id], r = { id, feats, kat: new KatastasiStoixeion(feats.length), group: { visible: true }, meshes: feats.map((_, i) => ({ visible: true, userData: { ids: [i] } })) };
    ctx.FL.set(id, r); ctx.anaFortosi.forEach(f => f(r));
  });
  const orofos = (...ids) => { ctx.vathos = ids; ctx.oratotita.arxika(); for (const r of ctx.FL.values()) r.group.visible = ctx.oratoi().includes(r.id); ctx.oratotita.antikatastasi(); };
  const kryfa = id => FEATS[id].map((_, i) => +ctx.FL.get(id).kat.get(i, KANALI.kryfo)).join('');
  return { ctx, api: ctx.oratotita.api, fortose, orofos, kryfa, gegonota };
}

test('κρύβονται στο ίδιο βήμα που μπαίνει το πακέτο, όχι όσο κατεβαίνει· ενωμένο στοιχείο μόνο με όλα τα GlobalId του', () => {
  const t = neo();
  t.fortose('0');
  t.ctx.FL.set('e', { id: 'e', feats: [], meshes: [], kat: null, group: { visible: true } });   // κατεβαίνει
  assert.equal(t.ctx.oratotita.antikatastasi(), false);
  assert.equal(t.kryfa('0'), '0000', 'όσο κατεβαίνει, το κτίριο είναι ολόκληρο');
  t.ctx.FL.delete('e');   // απέτυχε
  assert.equal(t.ctx.oratotita.antikatastasi(), false);
  t.fortose('e');
  assert.equal(t.kryfa('0'), '1100', 'το «c» είναι ενωμένο με το «x», που δεν είναι στη λίστα');
  assert.deepEqual(t.ctx.FL.get('0').meshes.map(o => o.visible), [false, false, true, true], 'ούτε στην κάρτα γραφικών');
  t.fortose('1');
  assert.equal(t.kryfa('1'), '10', 'και όροφος που ήρθε μετά το πακέτο');
  const u = neo({ antik: ['c', 'x'] }); u.fortose('0', 'e');
  assert.equal(u.kryfa('0'), '0010');
});

test('χωρίς το πεδίο δεν αλλάζει τίποτα', () => {
  assert.deepEqual(egkyraSynoda([{ paketo: 'e', me: ['0'] }], ['0', 'e']), [{ paketo: 'e', me: ['0'] }]);
  const t = neo({ antik: undefined });
  t.ctx.synoda.forEach(s => { delete s.antikathista; });
  t.ctx.antikatastasi = antikatastasi(t.ctx);
  t.fortose('0', '1', 'e', 'sk');
  assert.deepEqual([t.kryfa('0'), t.ctx.antikatastasi.ananeosi(), t.api.katastasi().kryfa], ['0000', false, 0]);
});

test('κλείνει το πακέτο → γυρίζουν· με δύο πακέτα μένουν κρυφά όσο φαίνεται έστω ένα', () => {
  const t = neo(); t.fortose('0', '1', ...PAK);
  assert.deepEqual([t.kryfa('0'), t.kryfa('sk')], ['1100', '1']);
  t.api.vale({ ly: SK }, true); t.api.vale({ ly: LY }, false);
  assert.equal(t.kryfa('0'), '1100', 'φαίνεται ο σκελετός');
  t.api.vale({ ly: SK }, false);
  assert.deepEqual([t.kryfa('0'), t.kryfa('1')], ['0000', '00']);
  t.api.vale({ orofos: 'e', id: 0 }, true);
  assert.equal(t.kryfa('0'), '1100', 'φτάνει ένα ορατό στοιχείο του πακέτου');
});

test('το πακέτο φεύγει με τον όροφό του → ο άλλος όροφος είναι ολόκληρος', () => {
  const t = neo(); t.fortose('0', '1', 'e');
  t.orofos('1');
  assert.equal(t.kryfa('1'), '00');
  t.orofos('0', '1');
  assert.deepEqual([t.kryfa('0'), t.kryfa('1')], ['1100', '10']);
});

test('«Ως εδώ» με ένα πακέτο ανά όροφο: πάνω από τον όροφο δεν μένει κομμάτι του, και κάθε πακέτο κρύβει μόνο τα δικά του', () => {
  const SEIRA = ['0', '1', '2', '3', 'd_0', 'd_1', 'd_2', 'd_3'], synoda = egkyraSynoda(['0', '1', '2', '3'].map(o => ({ paketo: `d_${o}`, me: [o], epipeda: [LY], antikathista: [`g${o}`] })), SEIRA);
  const ctx = { SEIRA, synoda, FL: new Map() };
  for (const id of SEIRA) ctx.FL.set(id, { id, feats: [{ ly: LY, gid: id.startsWith('d_') ? `p${id}` : `g${id}` }], meshes: [], kat: new KatastasiStoixeion(1), group: { visible: true } });
  const a = antikatastasi(ctx), kryfoi = () => SEIRA.slice(0, 4).filter(id => ctx.FL.get(id).kat.get(0, KANALI.kryfo));
  const deixe = (orofos, leitourgia) => {
    const v = meSynoda(xorisOkna(orofoiOratoi(SEIRA, orofos, leitourgia), synoda), synoda, SEIRA, () => true);
    for (const r of ctx.FL.values()) r.group.visible = v.includes(r.id);
    a.ananeosi();
    return [v.filter(id => id.startsWith('d_')), kryfoi()];
  };
  assert.deepEqual(deixe('2', 'upto'), [['d_0', 'd_1', 'd_2'], ['0', '1', '2']]);
  assert.deepEqual(deixe('1', 'one'), [['d_1'], ['1']]);
  assert.deepEqual(deixe('0', 'all'), [['d_0', 'd_1', 'd_2', 'd_3'], ['0', '1', '2', '3']]);
});

test('η επιλογή του χρήστη τηρείται από κάτω, και δεν μετρά ως «Κρυμμένα» ούτε στην όψη BCF', () => {
  const t = neo(); t.fortose('0', '1', 'e');
  assert.equal(t.api.katastasi().kryfa, 0);
  assert.equal(t.api.komvos({ ly: 'ΤΟΙΧΟΙ' }), 'true', 'το επίπεδο δεν γίνεται «μερικώς»');
  assert.equal(t.api.komvos({ orofos: '0', id: 0 }), 'false', 'το στοιχείο μόνο του λέει ότι δεν φαίνεται');
  assert.ok(!t.api.katastasi().visibility.exceptions.some(e => e.ifc_guid === 'a'));
  t.api.vale({ ly: 'ΤΟΙΧΟΙ' }, false);
  assert.equal(t.api.katastasi().kryfa, 6);
  t.api.vale({ ly: LY }, false);
  assert.equal(t.kryfa('0'), '1111', 'το έκρυψε ο χρήστης: κρυφό και χωρίς το πακέτο');
  t.api.vale({}, true);
  assert.equal(t.kryfa('0').slice(2), '00');
});

test('απομόνωση στοιχείου που αντικαθίσταται το δείχνει· «Δείξε όλα» ξαναφέρνει το πακέτο', () => {
  const t = neo(); t.fortose('0', '1', 'e');
  t.api.monoAuto({ orofos: '0', id: 0 });
  assert.deepEqual([t.kryfa('0'), t.kryfa('e')], ['0111', '11']);
  t.api.vale({}, true);
  assert.deepEqual([t.kryfa('0'), t.kryfa('e')], ['1100', '00']);
  t.api.monoAuto({ orofos: 'e', id: 0 });
  assert.deepEqual([t.kryfa('0'), t.kryfa('e')], ['1111', '01'], 'απομόνωση στοιχείου του πακέτου');
});

test('«δείξε» σε ένα στοιχείο που αντικαθίσταται κλείνει το επίπεδο του πακέτου', () => {
  const t = neo(); t.fortose('0', '1', 'e');
  assert.deepEqual(t.ctx.antikatastasi.epipedaPano({ orofos: '0', id: 0 }), [LY]);
  assert.deepEqual(t.ctx.antikatastasi.epipedaPano({ orofos: '0', id: 3 }), []);
  t.api.vale({ orofos: '0', id: 0 }, true);
  assert.deepEqual([t.kryfa('0'), t.kryfa('e'), t.api.komvos({ ly: LY })], ['0000', '11', 'false']);
});

test('αλλαγή → γεγονός «oratotita», ώστε να φύγει από την επιλογή ό,τι κρύφτηκε· χωρίς αλλαγή κανένα', () => {
  const t = neo(); t.fortose('0');
  t.gegonota.length = 0; t.fortose('e');
  assert.deepEqual(t.gegonota.map(([g]) => g), ['oratotita']);
  t.gegonota.length = 0; t.orofos('0', '1');
  assert.deepEqual(t.gegonota, []);
});

test('κανόνας απόκρυψης πιάνει και στοιχείο που αντικαθίσταται: μένει κρυφό όταν κλείσει το πακέτο', () => {
  const t = neo(); t.ctx.ev.on = () => () => {};
  const k = kanonesXromatos(t.ctx);
  t.fortose('0', 'e');
  k.api.vale({ onoma: 'δοκιμή', kanones: [{ etiketa: 'τοίχοι', krypse: true, synthikes: [{ idiotita: 'Μοντέλο.Επίπεδο', telestis: 'isa', timi: 'ΤΟΙΧΟΙ' }] }] });
  const mazi = t.kryfa('0');
  t.api.vale({ ly: LY }, false);
  assert.deepEqual([mazi, t.kryfa('0')], ['1111', '1111']);
});

test('οι σελίδες περνούν το πεδίο: ίδιο ευρετήριο στο τελειωμένο κτίριο, έξω από τη σελίδα που δεν δείχνει το πακέτο', () => {
  const ix = { orofoi: [{ id: '0' }, { id: 'e' }, { id: 'k' }], layers: {}, synoda: [{ paketo: 'e', me: ['0'], epipeda: [LY], antikathista: ['a'] }, { paketo: 'k', me: ['0'], epipeda: ['ΚΑΛΟΥΠΙ_ΠΛΑΚΑΖ'], antikathista: ['b'] }] };
  assert.deepEqual(euretirioSelidas(ix, 'teleiomeno').synoda.map(s => s.antikathista), [['a']]);
  const d = { ...ix, synoda: [{ ...ix.synoda[0], epipeda: ['ΔΙΑΚΟΣΜΗΤΙΚΑ_ΣΚΕΛΕΤΟΣ_Β'] }] };
  for (const s of ['teleiomeno', 'kataskevi']) assert.deepEqual(euretirioSelidas(d, s).synoda, d.synoda, 'διακοσμητικά όψεων: και στις δύο');
  assert.deepEqual(euretirioSelidas(ix, 'kataskevi').synoda.map(s => s.antikathista), [['b']]);
});
