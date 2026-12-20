import { test } from 'node:test';
import assert from 'node:assert/strict';
import { apofasiElegxouClaude, grammesElegxouClaude, minimaEtoimo } from '../telegram_pr_minima.mjs';

const SHA = 'a'.repeat(40), SHA2 = 'b'.repeat(40);
const sx = (ap, sha, o = {}) => ({
  body: `<!-- elegxos-claude apofasi=${ap} sha=${sha} -->\nΧωρίς ευρήματα.\nΚαι άλλο.`,
  created_at: '2026-12-20T10:00:00Z', html_url: 'https://x/1', author_association: 'OWNER', ...o,
});

test('dekto για το τρέχον sha: απόφαση, σύνοψη, σύνδεσμος', () => {
  const a = apofasiElegxouClaude([sx('dekto', SHA)], SHA);
  assert.deepEqual(a, { eidos: 'dekto', url: 'https://x/1', synopsi: 'Χωρίς ευρήματα.' });
  const t = grammesElegxouClaude(a).join('\n');
  assert.match(t, /✅ Έλεγχος Claude: ΔΕΚΤΟ/);
  assert.match(t, /href="https:\/\/x\/1"/);
  assert.match(t, /Χωρίς ευρήματα/);
});

test('allages για το τρέχον sha', () => {
  const a = apofasiElegxouClaude([sx('allages', SHA)], SHA);
  assert.equal(a.eidos, 'allages');
  assert.match(grammesElegxouClaude(a)[0], /✏️ Έλεγχος Claude: ΑΛΛΑΓΕΣ/);
});

test('σήμανση για παλιό sha ⇒ «αφορά παλιό commit», όχι ΔΕΚΤΟ', () => {
  const a = apofasiElegxouClaude([sx('dekto', SHA2)], SHA);
  assert.equal(a.eidos, 'palio');
  const t = grammesElegxouClaude(a).join('\n');
  assert.match(t, /παλιό commit/);
  assert.doesNotMatch(t, /ΔΕΚΤΟ/);
});

test('χωρίς σχόλιο ελέγχου · σχόλιο μη μέλους ⇒ «δεν βρέθηκε»', () => {
  assert.equal(apofasiElegxouClaude([], SHA).eidos, 'kanena');
  assert.equal(apofasiElegxouClaude([sx('dekto', SHA, { author_association: 'NONE' })], SHA).eidos, 'kanena');
  assert.match(grammesElegxouClaude({ eidos: 'kanena' })[0], /δεν βρέθηκε/);
});

test('νεότερο σχόλιο υπερισχύει· το μήνυμα «έτοιμο» περιέχει την απόφαση', () => {
  const a = apofasiElegxouClaude([sx('allages', SHA), sx('dekto', SHA, { created_at: '2026-12-20T11:00:00Z', html_url: 'https://x/2' })], SHA);
  assert.equal(a.eidos, 'dekto');
  const m = minimaEtoimo({
    n: 5, pr: { title: 'Τ', body: 'Closes #1', html_url: 'https://pr' }, sha: SHA, giati: null, claude: a,
    elegxoi: { katastasi: 'prasino', n: 2, kokkina: [], trexoun: [] },
  });
  assert.match(m, /ΔΕΚΤΟ/);
  assert.match(m, /όλοι πράσινοι/);
});

test('επικεφαλίδα ανά κατάσταση ελέγχου Claude (#114)', () => {
  const base = { n: 5, pr: { title: 'Τ', body: 'Closes #1', html_url: 'https://pr' }, sha: SHA, elegxoi: { katastasi: 'prasino', n: 2, kokkina: [], trexoun: [] } };
  const ep = claude => minimaEtoimo({ ...base, giati: null, claude }).split('\n')[0];
  assert.match(ep({ eidos: 'dekto', url: 'https://x' }), /^✅.*έτοιμο για έγκριση/);
  assert.match(ep({ eidos: 'kanena' }), /^🔎.*αναμένεται έλεγχος Claude/);
  assert.match(ep(null), /^🔎/);
  const allages = minimaEtoimo({ ...base, giati: 'λόγος', claude: { eidos: 'allages', url: 'https://x' } }).split('\n')[0];
  assert.match(allages, /^✏️.*ζητήθηκαν αλλαγές — μην εγκρίνεις/);
  assert.doesNotMatch(allages, /έτοιμο για έγκριση/);
});
