// ΖΩΝΕΣ-ΛΕΙΤ-01: ζώνη λειτουργίας από την άρθρωση και σύγκρουση ζώνης. Συνθετικά δεδομένα (όχι του έργου).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  tomiMeTrigona,
  zoniApoArthrosi, vresSygkrouseisZonon, kyrtoPerivlima, vathosEpikalypsis, evrimataZonon,
  KANONAS_ZONI_STEREO, KANONAS_ZONI_ZONI, EIDOS_ZONIS, PROEPILOGES_ZONON,
} from '../../public/v3/zones_leitourgias.js';

// Συνθετικό ψυγείο 0,60 × 0,60, μπροστινή όψη στο z = 0,60· πόρτα πάχους 5 εκ., ύψους 1,80, μεντεσές δεξιά (x = 0,60),
// ανοίγει 90° προς τα +z (εκεί που κάθεται κάποιος στην τραπεζαρία).
const koufari = { id: 'ΨΥΓΕΙΟ', bb: [0, 0, 0, 0.6, 1.8, 0.6] };
const porta = {
  id: 'ΠΟΡΤΑ-ΨΥΓΕΙΟΥ', bb: [0, 0, 0.6, 0.6, 1.8, 0.65],
  arthrosi: { typos: 'peristrofi', axonas: { simeio: [0.6, 0, 0.65], katefthynsi: [0, 1, 0] }, oria: { kato: 0, pano: Math.PI / 2 } },
};
const karekla = { id: 'ΚΑΡΕΚΛΑ', bb: [0.45, 0, 0.85, 0.85, 0.9, 1.25] };
const zoniPortas = () => ({ ...zoniApoArthrosi(porta).zoni, agnoei: ['ΨΥΓΕΙΟ'] });

test('η ζώνη της πόρτας είναι το τεταρτοκύκλιο μπροστά από το ψυγείο', () => {
  const r = zoniApoArthrosi(porta);
  assert.equal(r.ok, true);
  const [x0, y0, z0, x1, y1, z1] = r.zoni.bb;
  // ακτίνα = πλάτος φύλλου (η γωνία του πάχους βγαίνει ελάχιστα πέρα από το 0)· ο μεντεσές μένει στο x = 0,60
  assert.ok(Math.abs(x0 - 0) < 0.01 && Math.abs(x1 - 0.6) < 1e-9, `x ${x0}..${x1}`);
  assert.ok(Math.abs(z0 - 0.6) < 0.01 && Math.abs(z1 - 1.25) < 0.01, `z ${z0}..${z1}`);
  assert.ok(Math.abs(y0) < 1e-9 && Math.abs(y1 - 1.8) < 1e-9, `y ${y0}..${y1}`);
});

test('ψυγείο με καρέκλα μέσα στο τόξο = 1 σύγκρουση ζώνης· χωρίς την καρέκλα = 0', () => {
  const r = vresSygkrouseisZonon([zoniPortas()], [koufari, karekla]);
  assert.equal(r.length, 1);
  assert.deepEqual([r[0].zoni, r[0].me, r[0].kanonas], ['ΠΟΡΤΑ-ΨΥΓΕΙΟΥ', 'ΚΑΡΕΚΛΑ', KANONAS_ZONI_STEREO]);
  assert.ok(r[0].vathos > 0.1);
  assert.equal(vresSygkrouseisZonon([zoniPortas()], [koufari]).length, 0);
});

test('καρέκλα στη γωνία του κουτιού αλλά έξω από το τόξο = 0 (όχι ψευδής σύγκρουση από το κουτί)', () => {
  const gonia = { id: 'ΓΩΝΙΑ', bb: [0.0, 0, 1.15, 0.08, 0.9, 1.3] };   // μέσα στο κουτί της ζώνης, έξω από τον κύκλο
  assert.equal(vresSygkrouseisZonon([zoniPortas()], [gonia]).length, 0);
});

test('στερεό πάνω από το ύψος της ζώνης δεν μετρά· επαφή ως την ανοχή δεν μετρά', () => {
  const rafi = { id: 'ΡΑΦΙ', bb: [0.3, 1.8, 0.7, 0.5, 2.1, 0.9] };
  assert.equal(vresSygkrouseisZonon([zoniPortas()], [rafi]).length, 0);
  const akri = { id: 'ΑΚΡΗ', bb: [0.3, 0, 1.25 - PROEPILOGES_ZONON.anoxi / 2, 0.4, 0.9, 1.5] };
  assert.equal(vresSygkrouseisZonon([zoniPortas()], [akri]).length, 0);
});

test('δύο πόρτες που ανοίγουν η μία πάνω στην άλλη = σύγκρουση ζώνης × ζώνης', () => {
  const apenanti = {
    id: 'ΠΟΡΤΑ-Β', bb: [0, 0, 1.4, 0.6, 1.8, 1.45],
    arthrosi: { typos: 'peristrofi', axonas: { simeio: [0.6, 0, 1.4], katefthynsi: [0, 1, 0] }, oria: { kato: -Math.PI / 2, pano: 0 } },
  };
  const zb = zoniApoArthrosi(apenanti);
  assert.equal(zb.ok, true);
  const r = vresSygkrouseisZonon([zoniPortas(), zb.zoni], []);
  assert.equal(r.length, 1);
  assert.equal(r[0].kanonas, KANONAS_ZONI_ZONI);
});

test('συρτάρι (ολίσθηση): ζώνη έλξης μπροστά του', () => {
  const syrtari = {
    id: 'ΣΥΡΤΑΡΙ', bb: [0, 0.2, 0, 0.5, 0.4, 0.5],
    arthrosi: { typos: 'olisthisi', axonas: { simeio: [0, 0, 0], katefthynsi: [0, 0, 1] }, oria: { kato: 0, pano: 0.45 } },
  };
  const z = zoniApoArthrosi(syrtari);
  assert.equal(z.ok, true);
  assert.ok(Math.abs(z.zoni.bb[5] - 0.95) < 1e-9);
  const skampo = { id: 'ΣΚΑΜΠΟ', bb: [0.1, 0, 0.7, 0.4, 0.45, 1.0] };
  assert.equal(vresSygkrouseisZonon([{ ...z.zoni }], [skampo]).length, 1);
});

test('χωρίς άρθρωση ή χωρίς κουτί: όχι ζώνη, με λόγο (τίποτα δεν μαντεύεται)', () => {
  assert.equal(zoniApoArthrosi({ id: 'Χ', bb: porta.bb }).ok, false);
  assert.equal(zoniApoArthrosi({ id: 'Χ', bb: null, arthrosi: porta.arthrosi }).ok, false);
});

test('κυρτό περίβλημα και SAT', () => {
  const h = kyrtoPerivlima([[0, 0], [1, 0], [1, 1], [0, 1], [0.5, 0.5], [0.5, 0]]);
  assert.equal(h.length, 4);
  assert.ok(Math.abs(vathosEpikalypsis(h, [[0.8, 0.2], [2, 0.2], [2, 0.6], [0.8, 0.6]]) - 0.2) < 1e-9);
  assert.equal(vathosEpikalypsis(h, [[1.1, 0], [2, 0], [2, 1], [1.1, 1]]), 0);
});

test('ευρήματα: ξεχωριστό είδος από τη σκληρή σύγκρουση', () => {
  const ev = evrimataZonon(vresSygkrouseisZonon([zoniPortas()], [karekla]));
  assert.equal(ev.length, 1);
  assert.equal(ev[0].eidos, EIDOS_ZONIS);
  assert.match(ev[0].t, /ΚΑΡΕΚΛΑ/);
});

test('tomiMeTrigona: τομή, επαφή, ζώνη ολόκληρη μέσα στο στερεό, ζώνη σε οπή, κενή είσοδος', () => {
  const kouti = ([x0, y0, z0, x1, y1, z1]) => {
    const k = i => [i & 1 ? x1 : x0, i & 2 ? y1 : y0, i & 4 ? z1 : z0];
    return [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]]
      .flatMap(([a, b, c, d]) => [a, b, c, a, c, d]).flatMap(k);
  };
  const zoni = { polygono: [[0, 0], [1, 0], [1, 1], [0, 1]], y: [0, 1] };
  const r = tomiMeTrigona(zoni, kouti([0.8, 0.2, 0.3, 2, 0.6, 0.7]));
  assert.ok(Math.abs(r.vathos - 0.2) < 1e-9 && Math.abs(r.dy - 0.4) < 1e-9, JSON.stringify(r));
  assert.equal(tomiMeTrigona(zoni, kouti([1, 0, 0, 2, 1, 1])), null, 'επαφή');
  assert.equal(tomiMeTrigona(zoni, kouti([3, -1, -1, 4, 2, 2])), null, 'η ημιευθεία κόβει δύο φορές, πάνω στη διαγώνιο της όψης');
  // συμμετρικό γύρω από τη ζώνη: το κέντρο πέφτει πάνω στη διαγώνιο της όψης
  assert.deepEqual(tomiMeTrigona(zoni, kouti([-1, -1, -1, 2, 2, 2])), { vathos: 0.5, dy: 1 });
  assert.equal(tomiMeTrigona(zoni, [...kouti([-2, -2, -2, 3, 3, 3]), ...kouti([-1, -1, -1, 2, 2, 2])]), null, 'κοίλο στερεό');
  for (const k of [[0.995, 0, 0, 2, 1, 1], [0, 0.995, 0, 1, 2, 1]]) {
    assert.equal(tomiMeTrigona(zoni, kouti(k), { anoxi: 0.01 }), null, 'μισό εκατοστό μέσα στην ανοχή');
    assert.ok(tomiMeTrigona(zoni, kouti(k), { anoxi: 0.001 }), 'το ίδιο με μικρότερη ανοχή');
  }
  assert.equal(tomiMeTrigona(zoni, []), null);
  assert.equal(tomiMeTrigona(null, kouti([0, 0, 0, 1, 1, 1])), null);
});
