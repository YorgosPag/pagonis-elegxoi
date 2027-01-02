// ΣΥΓΧ-ΡΟΛΟΙ-01: ώρα της τελευταίας αλλαγής με ψεύτικο ρολόι. Όλος ο γύρος, με αληθινά αρχεία: sygxronismos.test.mjs.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { keimenoDiaforas, kleidiAllagis, oraAllagis } from '../ora_allagis.mjs';

const LEPTO = 60_000, ORIO = 2 * LEPTO, ARXI = Date.UTC(2030, 0, 1, 12);
function neo() {
  let t = ARXI;
  return { metra: oraAllagis({ orio: ORIO, tora: () => t }), perase: ms => { t += ms; } };
}
const a = (arxeio, diafora) => ({ arxeio, ms: ARXI + diafora });

test('ώρες στο παρελθόν ή λίγο μπροστά: η νεότερη, όπως είναι, χωρίς προειδοποίηση', () => {
  const { metra } = neo();
  assert.deepEqual(metra([a('x', -5 * LEPTO), a('y', -LEPTO)]), { neotero: ARXI - LEPTO, mellon: null });
  assert.deepEqual(metra([a('x', -5 * LEPTO), a('y', ORIO)]), { neotero: ARXI + ORIO, mellon: null }, 'ακριβώς στο όριο');
});

test('πάνω από το όριο: μετρά ως «τώρα» από την πρώτη φορά που φάνηκε, άρα η ησυχία έρχεται', () => {
  const { metra, perase } = neo(), arxeia = [a('x', -5 * LEPTO), a('y', 180 * LEPTO)];
  assert.deepEqual(metra(arxeia), { neotero: ARXI, mellon: { arxeio: 'y', ms: ARXI + 180 * LEPTO, diafora: 180 * LEPTO, alla: 0 } });
  perase(30_000);
  assert.equal(metra(arxeia).neotero, ARXI, 'δεν ανανεώνεται σε κάθε μέτρηση: πέρασαν 30 δευτερόλεπτα ησυχίας');
  perase(179 * LEPTO);
  assert.equal(metra(arxeia).neotero, ARXI, 'και όταν η ώρα του πλησιάσει, δεν γυρίζει σε αυτήν');
});

test('ξαναγράφεται με νέα ώρα στο μέλλον: η αναμονή ξαναρχίζει· κανονική αλλαγή άλλου αρχείου μετράει κι αυτή', () => {
  const { metra, perase } = neo();
  metra([a('y', 180 * LEPTO)]); perase(20_000);
  assert.equal(metra([a('y', 180 * LEPTO + 20_000)]).neotero, ARXI + 20_000);
  perase(20_000);
  assert.equal(metra([a('y', 180 * LEPTO + 20_000), a('x', 35_000)]).neotero, ARXI + 35_000);
});

test('πολλά αρχεία στο μέλλον: αναφέρεται το πιο μακρινό και πόσα ακόμη· το κλειδί αλλάζει με την ώρα', () => {
  const { mellon } = neo().metra([a('x', 5 * LEPTO), a('y', 60 * LEPTO), a('z', 10 * LEPTO), a('w', 0)]);
  assert.deepEqual([mellon.arxeio, mellon.alla], ['y', 2]);
  assert.notEqual(kleidiAllagis(a('y', 1)), kleidiAllagis(a('y', 2)));
});

test('κείμενο διαφοράς', () => {
  assert.deepEqual([3, 1, 60, 61, 185].map(l => keimenoDiaforas(l * LEPTO)), ['3 λεπτά', '1 λεπτό', '1 ώρα', '1 ώρα και 1 λεπτό', '3 ώρες και 5 λεπτά']);
});
