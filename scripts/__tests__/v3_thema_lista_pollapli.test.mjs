// ΘΕΜ-ΠΙΝΕΖΑ (#231), συμπληρώματα 21/12/2026: εντολή διόρθωσης στη λίστα θεμάτων («Αντιγραφή», «Από προηγούμενο»),
// επισήμανση του επιλεγμένου θέματος, πολλαπλή επιλογή στην κάτοψη (Ctrl+κλικ / παράθυρο). Μόνο η καθαρή λογική.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { neoEpilegmeno, prosfataKeimena, syntomoKeimeno } from '../../public/v3/lista_thematon.js';
import { themaApoEvrima } from '../../public/v3/themata.js';
import { piasmenoStinKatopsi, eidosParathyrou, orthogonio, syndyasmos } from '../../public/v3/logiki.js';
import { keimenoStoixeion } from '../../public/v3/grigoro_thema.js';

let n = 0;
const thema = (perigrafi, dimiourgia) => themaApoEvrima({
  eidos: 'ΣΥΓΚΡΟΥΣΗ', titlos: 'Τοίχος', kanonas: { kodikos: 'ΣΥΓΚ-01', arthro: 'Άρθρο' }, ypefthynos: 'S', syggrafeas: 'Δοκιμή',
  perigrafi, dimiourgia, guid: `3f2b8c1e-4a5d-4e6f-8a7b-9c0d1e2f3a${(n++).toString(16).padStart(2, '0')}`,
});

test('syntomoKeimeno: 2 γραμμές, «…» μόνο όταν κόπηκε κάτι · κενό / null → κενό', () => {
  assert.deepEqual(syntomoKeimeno('Α\nΒ\nΓ'), { keimeno: 'Α\nΒ…', perikopike: true });
  assert.deepEqual(syntomoKeimeno('Α\r\nΒ'), { keimeno: 'Α\nΒ', perikopike: false });
  assert.deepEqual(syntomoKeimeno('  μία  '), { keimeno: 'μία', perikopike: false });
  assert.deepEqual(syntomoKeimeno('x'.repeat(300)), { keimeno: `${'x'.repeat(240)}…`, perikopike: true });
  assert.deepEqual(syntomoKeimeno('Α\nΒ\nΓ', { grammes: 1 }), { keimeno: 'Α…', perikopike: true });
  for (const k of [null, undefined, '', '   ', 42]) assert.deepEqual(syntomoKeimeno(k), { keimeno: '', perikopike: false });
});

test('prosfataKeimena: μοναδικά, το πιο πρόσφατο πρώτο, χωρίς κενά / άκυρα, όριο', () => {
  const t = [
    thema('Μετακίνηση τοίχου 10 εκ.', '2026-12-20T10:00:00+02:00'),
    thema(null, '2026-12-21T09:00:00+02:00'),
    thema('Αλλαγή πάχους', '2026-12-21T08:00:00+02:00'),
    thema('Μετακίνηση  τοίχου 10 εκ. ', '2026-12-21T07:00:00+02:00'),   // ίδιο με άλλα κενά
    { titlos: 'άκυρο', perigrafi: 'Δεν μετράει' },
  ];
  assert.deepEqual(prosfataKeimena(t), ['Αλλαγή πάχους', 'Μετακίνηση  τοίχου 10 εκ.']);
  assert.deepEqual(prosfataKeimena(t, { orio: 1 }), ['Αλλαγή πάχους']);
  assert.deepEqual(prosfataKeimena(null), []);
});

test('neoEpilegmeno: μόνο guid που υπάρχει στη λίστα· αλλιώς κανένα (Esc / αποεπιλογή = null)', () => {
  const t = [thema('a', '2026-12-20T10:00:00+02:00'), thema('b', '2026-12-20T10:00:00+02:00')];
  assert.equal(neoEpilegmeno(t, t[1].guid), t[1].guid);
  assert.equal(neoEpilegmeno(t, 'δεν-υπάρχει'), null);
  assert.equal(neoEpilegmeno(t, null), null);
  assert.equal(neoEpilegmeno([], t[0].guid), null);
});

test('piasmenoStinKatopsi: window = ολόκληρο μέσα, crossing = τέμνει (bb του 3D: x, ύψος, −y)', () => {
  const bb = [1, 0, -3, 2, 3, -2];   // κάτοψη: x 1..2, y 2..3
  const mesa = orthogonio({ x: 0, y: 1 }, { x: 4, y: 4 }), miso = orthogonio({ x: 1.5, y: 0 }, { x: 4, y: 4 }), exo = orthogonio({ x: 5, y: 5 }, { x: 6, y: 6 });
  assert.equal(piasmenoStinKatopsi(bb, mesa, 'window'), true);
  assert.equal(piasmenoStinKatopsi(bb, miso, 'window'), false);
  assert.equal(piasmenoStinKatopsi(bb, miso, 'crossing'), true);
  assert.equal(piasmenoStinKatopsi(bb, exo, 'crossing'), false);
  assert.equal(piasmenoStinKatopsi([1, 0, 2, 2, 3, 3], mesa, 'window'), false, 'το y της κάτοψης είναι −z');
});

test('piasmenoStinKatopsi: ό,τι αρχίζει πάνω από το ύψος τομής (πρέκι) δεν πιάνεται · άκυρο bb όχι', () => {
  const r = { x0: 0, y0: 0, x1: 10, y1: 10 };
  assert.equal(piasmenoStinKatopsi([1, 2.2, -3, 2, 2.5, -2], r, 'crossing', 1.2), false);
  assert.equal(piasmenoStinKatopsi([1, 1.2, -3, 2, 2.5, -2], r, 'crossing', 1.2), true);
  assert.equal(piasmenoStinKatopsi(null, r, 'crossing'), false);
  assert.equal(piasmenoStinKatopsi([1, 0, -3, 2, NaN, -2], r, 'crossing'), false);
});

test('πολλαπλή επιλογή στην κάτοψη: Ctrl+κλικ εναλλάσσει, το παράθυρο προσθέτει, φορά σύρσης = είδος', () => {
  let s = syndyasmos([], ['1:4'], 'nea');
  s = syndyasmos(s, ['1:7'], 'enallagi');
  assert.deepEqual(s, ['1:4', '1:7']);
  s = syndyasmos(s, ['1:4'], 'enallagi');
  assert.deepEqual(s, ['1:7']);
  assert.deepEqual(syndyasmos(s, ['1:7', '1:9'], 'prosthesi'), ['1:7', '1:9']);
  assert.equal(eidosParathyrou(10, 50), 'window');
  assert.equal(eidosParathyrou(50, 10), 'crossing');
});

test('keimenoStoixeion: «N στοιχεία» από μοναδικά GlobalId', () => {
  assert.equal(keimenoStoixeion([]), '');
  assert.equal(keimenoStoixeion(null), '');
  assert.equal(keimenoStoixeion(['a']), '1 στοιχείο');
  assert.equal(keimenoStoixeion(['a', 'b', 'a', '', null]), '2 στοιχεία');
});
