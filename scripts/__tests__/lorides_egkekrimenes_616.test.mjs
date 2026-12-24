// #616: «ΕΓΚΡΙΘΗΚΕ, αλλά … Δεν ξεκινά» δεν είναι εφικτή δουλειά (ούτε ΝΕΑ ΔΟΥΛΕΙΑ στο anamoni, ούτε «Εφικτό τώρα» στο hook Stop).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { allagi, egkekrimenes, eikona, ergoLoridas } from '../lorides.mjs';
import { aplo, efiktiKatastasi } from '../synexeia_loridas.mjs';

// Η γραμμή όπως είναι στη ΣΕΙΡΑ_ΛΩΡΙΔΩΝ.md (24/12/2026).
const SYG = '| — | ΣΥΓ-10…13 | Ενιαίο μοντέλο (federated) · συγκρούσεις · 4D · σημειακό νέφος | «ΣΥΓ-3D — ✅ ΕΓΚΡΙΘΗΚΕ» | ΕΓΚΡΙΘΗΚΕ, αλλά **περιμένει προϋποθέσεις** (IFC μηχανικών · χρονοπρόγραμμα · νέφος). Δεν ξεκινά |';
const seira = (...g) => ['## ΛΩΡΙΔΑ Β (elegxoi)', '| # | Κωδικός | Τι | Προδιαγραφή | Κατάσταση |', '|---|---|---|---|---|', ...g].join('\n');

test('η γραμμή «ΕΓΚΡΙΘΗΚΕ, αλλά … Δεν ξεκινά» δεν μετρά ως εγκεκριμένη', () => {
  assert.deepEqual(egkekrimenes(seira(SYG), 'Β'), []);
  const e = ergoLoridas({ seira: seira(SYG), L: 'Β' });
  assert.equal(e.efikto, false);
  assert.deepEqual(e.ti, []);
});

test('δεν βγαίνει «ΝΕΑ ΔΟΥΛΕΙΑ» όταν αλλάζει μόνο το κείμενό της', () => {
  const prin = eikona({ seira: seira(SYG.replace('Δεν ξεκινά', 'Όχι ακόμη')), L: 'Β' });
  assert.equal(allagi(prin, eikona({ seira: seira(SYG), L: 'Β' }), 'YorgosPag/pagonis-elegxoi'), null);
});

test('σκέτο «ΕΓΚΡΙΘΗΚΕ» (και με ημερομηνία) μένει εφικτό, δίπλα στη μπλοκαρισμένη', () => {
  const ok = '| 9 | ΥΛ-02 | υλικά | «ΥΛ» | ΕΓΚΡΙΘΗΚΕ (24/12) |';
  assert.deepEqual(egkekrimenes(seira(SYG, ok), 'Β'), [ok]);
  assert.equal(ergoLoridas({ seira: seira(SYG, ok), L: 'Β' }).ti.length, 1);
});

test('efiktiKatastasi', () => {
  assert.ok(efiktiKatastasi('ΕΓΚΡΙΘΗΚΕ (Αλλαγή χρώματος)'), 'το «αλλα» μόνο ως ολόκληρη λέξη');
  for (const k of ['ΕΓΚΡΙΘΗΚΕ', 'ΕΓΚΡΙΘΗΚΕ (24/12)', 'ΣΕ ΕΞΕΛΙΞΗ', 'ΣΕ ΕΞΕΛΙΞΗ — PR #5']) assert.ok(efiktiKatastasi(k), k);
  for (const k of ['ΕΓΚΡΙΘΗΚΕ, αλλά **περιμένει προϋποθέσεις**. Δεν ξεκινά', 'ΕΓΚΡΙΘΗΚΕ — Δεν ξεκινά', 'ΕΓΚΡΙΘΗΚΕ (αναμονή IFC)',
    'ΑΝΑΜΟΝΗ ΓΙΩΡΓΟΥ', 'ΕΓΙΝΕ', '', null,
    // #628: κεφαλαία / χωρίς τόνους / άλλος ρηματικός τύπος
    'ΕΓΚΡΙΘΗΚΕ — ΑΝΑΜΟΝΗ ΓΙΩΡΓΟΥ', 'ΕΓΚΡΙΘΗΚΕ — ΔΕΝ ΞΕΚΙΝΑ', 'ΕΓΚΡΙΘΗΚΕ, ΑΛΛΑ …', 'ΕΓΚΡΙΘΗΚΕ (περιμένουμε IFC)', 'ΕΓΚΡΙΘΗΚΕ — Δεν **ξεκινά**']) assert.ok(!efiktiKatastasi(k), String(k));
  assert.ok(!efiktiKatastasi('ΣΕ ΕΞΕΛΙΞΗ', /^ΕΓΚΡΙΘΗΚΕ/));
});

test('aplo: NFD χωρίς τόνους, πεζά, τελικό σίγμα', () => {
  assert.equal(aplo('ΑΝΑΜΟΝΉ Γιώργος'), 'αναμονη γιωργοσ');
  assert.equal(aplo(null), '');
});
