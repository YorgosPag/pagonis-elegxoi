// ΕΙΚ-01: μητρώο εντολών της κοινής γραμμής εργαλείων — ένα μέρος για όνομα / εικονίδιο / συντόμευση.
// Καθαρή λογική (χωρίς DOM): η λειτουργία στην πραγματική σελίδα ελέγχεται από το CI (selida_*).
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const M = await import('../../public/v3/mitroo_entolon.js');
const { EIKONIDIA, TABLER_EKDOSI } = await import('../../public/v3/eikonidia/sprite.js');
const { ftiaxeSprite } = await import('../eikonidia_sprite.mjs');
const FAK = new URL('../../public/v3/eikonidia/', import.meta.url);
const ev = (key, code, extra = {}) => ({ key, code, target: { tagName: 'DIV' }, ...extra });

test('το μητρώο είναι έγκυρο: κάθε εντολή έχει εικονίδιο στο sprite, καμία διπλή συντόμευση', () => {
  assert.deepEqual(M.elegxosMitroou(M.MITROO, EIKONIDIA), []);
});

test('ο έλεγχος πιάνει διπλό γράμμα, άγνωστο εικονίδιο, Shift+γράμμα εργαλείου, εντολή χωρίς κουμπί', () => {
  const x = (id, extra) => ({ id, onoma: id, eikonidio: 'map', etiketa: 'panta', epiloges: ['#a'], perigrafi: '', syntomefsi: null, ...extra });
  const slot = (pigi, gramma = 'Q', ekstra = {}) => ({ gramma, pigi, ...ekstra });
  assert.equal(M.elegxosMitroou([x('a', { syntomefsi: slot('grammi') }), x('b', { syntomefsi: slot('grammi') })], EIKONIDIA).length, 1);
  assert.equal(M.elegxosMitroou([x('a', { eikonidio: 'den-yparxei' })], EIKONIDIA).length, 1);
  assert.equal(M.elegxosMitroou([x('a', { syntomefsi: slot('grammi', 'Q', { shift: true }) })], EIKONIDIA).length, 1);
  assert.equal(M.elegxosMitroou([x('a', { epiloges: [], syntomefsi: slot('grammi') })], EIKONIDIA).length, 1);
  assert.equal(M.elegxosMitroou([x('a'), x('a')], EIKONIDIA).length, 1, 'διπλό id');
});

test('το sprite είναι ακριβώς η έξοδος της εντολής από τα .svg (δεν χειρο-αλλάζει)', () => {
  const src = readFileSync(new URL('sprite.js', FAK), 'utf8');
  assert.equal(src, ftiaxeSprite(fileURLToPath(FAK)), 'τρέξε: node scripts/eikonidia_sprite.mjs');
  assert.match(TABLER_EKDOSI, /^\d+\.\d+\.\d+$/);
  assert.equal(readFileSync(new URL('VERSION.txt', FAK), 'utf8').trim(), TABLER_EKDOSI);
  assert.match(readFileSync(new URL('LICENSE', FAK), 'utf8'), /MIT License/);
});

test('κάθε .svg του φακέλου χρησιμοποιείται από το μητρώο, τις εντολές των σχεδίων, τη γραμμή ή τα εικονίδια IFC (μόνο όσα χρειάζονται)', async () => {
  // κάθε όνομα εικονιδίου γραμμένο ως 'όνομα' σε κάποιο αρχείο του v3 (π.χ. ilios_ui.js: 'sun') μετρά ως χρήση
  const V3 = new URL('../../public/v3/', import.meta.url);
  const grammi = readdirSync(V3).filter(f => f.endsWith('.js')).map(f => readFileSync(new URL(f, V3), 'utf8')).join('\n');
  const { OLA_TA_EIKONIDIA } = await import('../../public/v3/eikonidia_ifc.js'); // ΕΙΚ-02: κλάσεις IFC / επίπεδα / μάτι
  const { ENTOLES_SXEDION } = await import('../../public/sxedia.js');
  const xrisi = new Set([...[...M.MITROO, ...ENTOLES_SXEDION].map(x => x.eikonidio), ...OLA_TA_EIKONIDIA, 'chevron-down']);
  for (const o of readdirSync(FAK).filter(f => f.endsWith('.svg')).map(f => f.slice(0, -4))) {
    assert.ok(xrisi.has(o) || grammi.includes(`'${o}'`), `αχρησιμοποίητο εικονίδιο: ${o}`);
  }
});

test('συντομεύσεις: ένα γράμμα για εργαλείο, ελληνικό πληκτρολόγιο με e.code, ποτέ Alt / ⌘ / κρατημένο', () => {
  const id = e => M.entoliPliktrou(e)?.id ?? null;
  assert.equal(id(ev('m', 'KeyM')), 'metrisi');
  assert.equal(id(ev('μ', 'KeyM')), 'metrisi', 'ελληνικό');
  assert.equal(id(ev('μ', '')), 'metrisi', 'ελληνικό χωρίς code');
  assert.equal(id(ev('t', 'KeyT')), 'thema');
  assert.equal(id(ev('k', 'KeyK', { ctrlKey: true })), 'paleta');
  assert.equal(id(ev('k', 'KeyK')), null, 'Ctrl+K μόνο με Ctrl');
  assert.equal(id(ev('M', 'KeyM', { shiftKey: true })), null, 'Shift+γράμμα = επίπεδο, όχι εργαλείο');
  assert.equal(id(ev('m', 'KeyM', { altKey: true })), null);
  assert.equal(id(ev('m', 'KeyM', { metaKey: true })), null);
  assert.equal(id(ev('m', 'KeyM', { repeat: true })), null);
  assert.equal(id(ev('f', 'KeyF')), null, 'το F το έχει ήδη το ploigisi.js (pigi allo)');
});

test('καμία συντόμευση όταν γράφεις σε πεδίο κειμένου (WCAG 2.1.4)', () => {
  for (const target of [{ tagName: 'INPUT' }, { tagName: 'TEXTAREA' }, { tagName: 'SELECT' }, { tagName: 'DIV', isContentEditable: true }]) {
    assert.equal(M.entoliPliktrou({ key: 'm', code: 'KeyM', target }), null, target.tagName);
    assert.equal(M.entoliPliktrou({ key: 'k', code: 'KeyK', ctrlKey: true, target }), null, `Ctrl+K στο ${target.tagName}`);
  }
});

test('tooltip «Όνομα · Συντόμευση» + μία πρόταση, και κείμενο συντόμευσης', () => {
  const t = M.tooltip(M.vresEntoli('metrisi'));
  assert.equal(t.titlos, 'Μέτρηση · M');
  assert.ok(t.perigrafi.length > 5);
  assert.equal(M.tooltip(M.vresEntoli('dipla')).titlos, 'Κάτοψη + 3D');
  assert.equal(M.keimenoSyntomefsis({ gramma: 'K', ctrl: true }), 'Ctrl+K');
  assert.equal(M.keimenoSyntomefsis({ gramma: 'H', shift: true }), 'Shift+H');
  assert.equal(M.ariaSyntomefsis(M.vresEntoli('krypse').syntomefsi), 'H Control+H');
  assert.equal(M.ariaSyntomefsis({ gramma: 'K', ctrl: true }), 'Control+K');
  assert.equal(M.ariaSyntomefsis(null), '');
});

test('ετικέτες: προεπιλογή «Πάντα», αυτόματα «Συμπαγής» κάτω από 1400 px, η επιλογή του χρήστη κερδίζει', () => {
  assert.equal(M.tropoEtiketon({ platos: 1920 }), 'panta');
  assert.equal(M.tropoEtiketon({ platos: 1399 }), 'syntomi');
  assert.equal(M.tropoEtiketon({ platos: 1400 }), 'panta');
  assert.equal(M.tropoEtiketon({ epilogi: 'panta', platos: 800 }), 'panta');
  assert.equal(M.tropoEtiketon({ epilogi: 'syntomi', platos: 2500 }), 'syntomi');
  assert.equal(M.tropoEtiketon({ epilogi: 'ασυναρτησία', platos: 800 }), 'syntomi');
  // ADR-0017, σημείο 9: κάτω από 768 px καμία ορατή ετικέτα, ούτε με αποθηκευμένη επιλογή «Πάντα»
  assert.equal(M.tropoEtiketon({ epilogi: 'panta', platos: 767 }), 'syntomi');
  assert.equal(M.tropoEtiketon({ epilogi: 'panta', platos: 768 }), 'panta');
  assert.equal(M.allagiEtiketon('panta'), 'syntomi');
  assert.equal(M.keimenoDiakopti('panta'), 'Ετικέτες: Πάντα');
  assert.equal(M.keimenoDiakopti('syntomi'), 'Ετικέτες: Συμπαγής');
});

test('παλέτα: αναζήτηση με ή χωρίς τόνους, ανά όνομα ή περιγραφή', () => {
  assert.ok(M.filtraPaletas(M.MITROO, 'μετρηση').some(x => x.id === 'metrisi'));
  assert.ok(M.filtraPaletas(M.MITROO, 'Μέτρηση').some(x => x.id === 'metrisi'));
  assert.equal(M.filtraPaletas(M.MITROO, 'ξξξξξ').length, 0);
  assert.equal(M.filtraPaletas(M.MITROO, '').length, M.MITROO.length);
});
