// ΣΥΓ-07 (#367): η καθαρή λογική της εξαγωγής όψης — όριο μεγέθους, επαναφορά του καμβά, έγκυρο PDF, πινακίδα, κλίμακα.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { apotypomaMontelou, apotypose, klimakaStoOrio, pdfMeEikona, pediaPinakidas, provoliKaiKlimaka } from '../../public/v3/exagogi_opsis.js';

test('κλίμακα εικόνας: όση ζητήθηκε, αλλά ποτέ πάνω από το όριο της κάρτας', () => {
  assert.equal(klimakaStoOrio(1000, 800, 4, 16384), 4);
  assert.equal(klimakaStoOrio(2100, 1500, 4, 4096), 4096 / 2100);
  assert.equal(klimakaStoOrio(800, 3000, 2, 4096), 4096 / 3000);
});

test('αποτύπωση: ×1 χωρίς αλλαγή μεγέθους · ×4 με όριο, και ο καμβάς γυρίζει στο αρχικό', () => {
  const zitithikan = [];
  let pr = 1.5;
  const canvas = { width: 1500, height: 900, toDataURL: () => `${canvas.width}x${canvas.height}` };
  const gl = { MAX_RENDERBUFFER_SIZE: 'r', MAX_VIEWPORT_DIMS: 'v', getParameter: k => (k === 'v' ? [8192, 8192] : 3000),
    get drawingBufferWidth() { return canvas.width; }, get drawingBufferHeight() { return canvas.height; } };
  const renderer = { capabilities: { maxTextureSize: 8192 }, getContext: () => gl, getPixelRatio: () => pr,
    setPixelRatio(n) { zitithikan.push(n); pr = n; canvas.width = Math.floor(1000 * n); canvas.height = Math.floor(600 * n); } };
  const ctx = { renderer, canvas };
  let karei = 0;
  assert.equal(apotypose(ctx, () => karei++), '1500x900');
  assert.deepEqual([zitithikan.length, karei], [0, 1]);
  assert.equal(apotypose(ctx, () => karei++, 'image/png', 4), '3000x1800');
  assert.deepEqual([pr, canvas.width, canvas.height, karei], [1.5, 1500, 900, 3]);
  assert.throws(() => apotypose(ctx, () => { throw new Error('χάθηκε'); }, 'image/png', 2), /χάθηκε/);
});

test('PDF 1.4: κάθε θέση του xref δείχνει στο αντικείμενό της, το startxref στον πίνακα, η εικόνα αυτούσια', () => {
  const jpeg = new Uint8Array([255, 216, 0, 10, 13, 200, 255, 217]);
  const pdf = Buffer.from(pdfMeEikona(jpeg, 20, 10, [297, 210]));
  const s = pdf.toString('latin1');
  assert.ok(s.startsWith('%PDF-1.4\n') && s.endsWith('%%EOF\n'));
  const xref = Number(/startxref\n(\d+)\n/.exec(s)[1]);
  assert.equal(s.slice(xref, xref + 9), 'xref\n0 6\n');
  const theseis = [...s.slice(xref).matchAll(/(\d{10}) 00000 n /g)].map(m => Number(m[1]));
  assert.equal(theseis.length, 5);
  theseis.forEach((t, i) => assert.equal(s.slice(t, t + 8), `${i + 1} 0 obj\n`));
  assert.match(s, /\/MediaBox \[0 0 841\.89 595\.28\]/);
  assert.match(s, /\/Width 20 \/Height 10 .*\/DCTDecode \/Length 8 /);
  assert.ok(pdf.includes(Buffer.from(jpeg)));
});

test('πινακίδα ISO 7200 και κλίμακα: μόνο σε κάτοψη / όψη', () => {
  const k = (kateythynsi, prooptiki = false) => provoliKaiKlimaka({ prooptiki, kateythynsi, oratoYpsos: 20, ypsosMm: 160 });
  assert.equal(k({ x: 0, y: -1, z: 0 }, true).klimaka, 'Χωρίς κλίμακα');
  assert.deepEqual(k({ x: 0, y: -1, z: 0 }), { provoli: 'Ορθογραφική κάτοψη', klimaka: '1:125 (εκτύπωση 100 %)' });
  assert.equal(k({ x: -1, y: 0, z: 0 }).provoli, 'Ορθογραφική όψη');
  assert.equal(k({ x: 0.577, y: -0.577, z: 0.577 }).klimaka, 'Χωρίς κλίμακα');
  const pedia = pediaPinakidas({ titlos: 'Τ', ypotitlos: 'Υ', ekdosi: 'abc', provoli: 'Π', klimaka: 'Κ', imerominia: '2026-12-22' }).flat();
  assert.deepEqual(pedia.map(p => p[0]), ['Τίτλος', 'Συμπληρωματικός τίτλος', 'Τύπος εγγράφου', 'Έκδοση μοντέλου', 'Προβολή', 'Κλίμακα', 'Ημερομηνία έκδοσης', 'Φύλλο']);
});

test('έκδοση μοντέλου: αλλάζει όταν αλλάξει ένας όροφος · «—» όταν λείπει sha256', async () => {
  const a = await apotypomaMontelou([{ id: 1, sha256: 'a' }, { id: 2, sha256: 'b' }]);
  assert.match(a, /^[0-9a-f]{12}$/);
  assert.notEqual(await apotypomaMontelou([{ id: 1, sha256: 'a' }, { id: 2, sha256: 'c' }]), a);
  assert.equal(await apotypomaMontelou([{ id: 1, sha256: 'a' }, { id: 2 }]), '—');
});

test('ΠΑΡ-01: η ανοχή άξονα (~2.6°) χωρίζει ορθογραφική από αξονομετρική', () => {
  const k = y => provoliKaiKlimaka({ prooptiki: false, kateythynsi: { x: Math.sqrt(1 - y * y), y, z: 0 }, oratoYpsos: 20, ypsosMm: 160 }).provoli;
  assert.equal(k(Math.cos(2 * Math.PI / 180)), 'Ορθογραφική κάτοψη', '2° από τον κατακόρυφο: μέσα στην ανοχή');
  assert.equal(k(Math.cos(3 * Math.PI / 180)), 'Αξονομετρική', '3° από τον κατακόρυφο: έξω από την ανοχή');
});
