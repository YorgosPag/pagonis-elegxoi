// ADR-0005: το μητρώο πηγών της σελίδας παράγεται από το μητρώο του pagonis-bim και κρατά μόνο επίσημη ταυτότητα.
// Μόνο συνθετικά δεδομένα: φανταστικοί κωδικοί, αριθμοί ΦΕΚ και url.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { taftotita, paragogi, sha256, EXODOS } from '../piges_kanonon.mjs';
import { PIGES_KANONON } from '../../public/v3/piges_kanonon.js';
import { xorisPigi } from '../../public/v3/pigi_kanona.js';

const FEK = JSON.stringify({
  kwdikos: 'FEK-B-2-2002', titlos: 'ΥΑ 2/2002 Δοκιμαστικός κανονισμός', foreas: 'Εθνικό Τυπογραφείο', ekdosi: '2002',
  syntomografies: ['Δοκιμαστικός κανονισμός', ' '],
  keimeno: { url: 'https://example.org/fek/2.pdf', sha256: 'a'.repeat(64), antigrafo: 'piges/FEK-B-2-2002/keimeno.pdf' },
  praxi_isxyos: { fek: { arithmos: '2222', teuxos: 'B', imerominia: '2002-02-02' }, arxeio: { antigrafo: 'piges/FEK-B-2-2002/fek.pdf' } },
});
const XORIS_FEK = JSON.stringify({ kwdikos: 'AAA-1', titlos: 'Οδηγός', keimeno: { url: 'http://example.org/x.pdf' } });

test('κρατά μόνο επίσημη ταυτότητα: ΦΕΚ, δημόσιο url, συντομογραφίες, sha256 της πηγής', () => {
  assert.deepEqual(taftotita(FEK), {
    kodikos: 'FEK-B-2-2002', titlos: 'ΥΑ 2/2002 Δοκιμαστικός κανονισμός', foreas: 'Εθνικό Τυπογραφείο', ekdosi: '2002',
    fek: 'ΦΕΚ Β΄ 2222/2002', imerominia: '2002-02-02', url: 'https://example.org/fek/2.pdf',
    syntomografies: ['Δοκιμαστικός κανονισμός'], sha256_pigis: sha256(FEK),
  });
  const x = taftotita(XORIS_FEK);
  assert.equal(x.fek, null);
  assert.equal(x.url, null, 'μόνο https');
  assert.deepEqual(x.syntomografies, []);
  assert.equal(taftotita(FEK.replace(/,/g, ',\r\n')).sha256_pigis, taftotita(FEK.replace(/,/g, ',\n')).sha256_pigis, 'CRLF = LF');
  assert.throws(() => taftotita('{"titlos":"x"}'), /kwdikos/);
});

test('η έξοδος δεν έχει τοπικά αντίγραφα ή διαδρομές, και είναι σταθερή', () => {
  const k = paragogi([{ onoma: 'b.json', keimeno: FEK }, { onoma: 'a.json', keimeno: XORIS_FEK }]);
  assert.doesNotMatch(k, /antigrafo|piges\/|[A-Z]:\\|Shared/);
  assert.equal(k, paragogi([{ onoma: 'a.json', keimeno: XORIS_FEK }, { onoma: 'b.json', keimeno: FEK }]));
  assert.ok(k.indexOf('AAA-1') < k.indexOf('FEK-B-2-2002'), 'σειρά κατά κωδικό');
});

test('το μητρώο της σελίδας είναι παραγόμενο, χωρίς διαδρομές, και δένει με τον έλεγχο κανόνων', () => {
  const k = readFileSync(EXODOS, 'utf8');
  assert.match(k, /^\/\/ ΠΑΡΑΓΟΜΕΝΟ από scripts\/piges_kanonon\.mjs/);
  assert.doesNotMatch(k, /antigrafo|[A-Z]:\\|Shared|_CLAUDE/);
  assert.ok(PIGES_KANONON.length > 0);
  for (const p of PIGES_KANONON) {
    assert.match(p.sha256_pigis, /^[0-9a-f]{64}$/);
    assert.ok(p.url === null || p.url.startsWith('https://'));
    assert.ok(Object.isFrozen(p) && Object.isFrozen(p.syntomografies));
  }
  assert.deepEqual(xorisPigi([{ pou: 's', keimeno: 'Δοκιμαστικός κανονισμός άρθρο 1' }],
    [{ kodikos: 'x', syntomografies: taftotita(FEK).syntomografies }]), []);
});
