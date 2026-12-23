// ΚΕΛΥΦΟΣ (#117 / #172): ο φορτωτής δίνει στη σελίδα μόνο όνομα + email του χρήστη που είναι ήδη συνδεδεμένος.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { stoixeiaXristi } from '../../public/arxeia.js';

test('stoixeiaXristi: μόνο displayName και email, κομμένα· τίποτε άλλο από τον χρήστη', () => {
  const x = stoixeiaXristi({ uid: 'u1', displayName: ' Γιώργος Π. ', email: 'g@example.com', photoURL: 'p', phoneNumber: '+30' });
  assert.deepEqual({ ...x }, { onoma: 'Γιώργος Π.', email: 'g@example.com' });
  assert.deepEqual(Object.keys(x), ['onoma', 'email']);
  assert.ok(Object.isFrozen(x));
});

test('stoixeiaXristi: χωρίς όνομα / email ⇒ κενό· χωρίς χρήστη ⇒ null', () => {
  assert.deepEqual({ ...stoixeiaXristi({ email: 'a@b.gr' }) }, { onoma: '', email: 'a@b.gr' });
  assert.deepEqual({ ...stoixeiaXristi({ displayName: null, email: 5 }) }, { onoma: '', email: '' });
  assert.equal(stoixeiaXristi(null), null);
  assert.equal(stoixeiaXristi(undefined), null);
});

test('fortotis.js: X.xristis γράφεται πριν από το X.trexe(), από τον χρήστη του auth (καμία νέα πηγή δεδομένων)', () => {
  const k = readFileSync(new URL('../../public/fortotis.js', import.meta.url), 'utf8');
  const xekina = k.slice(k.indexOf('function xekina('), k.indexOf('\n}\n', k.indexOf('function xekina(')));
  assert.ok(xekina.indexOf('X.xristis = xristisMeMitroo(stoixeiaXristi(xristis), mitroo)') > 0);
  assert.ok(xekina.indexOf('X.xristis = xristisMeMitroo(stoixeiaXristi(xristis), mitroo)') < xekina.indexOf('X.trexe()'));
  assert.match(k, /xekina\(apotelesma\.val\(\), xristis, await diavaseMitroo\(db\)\)/);   // ΟΜΑΔΑ-01: + μητρώο μελών
  assert.equal((k.match(/stoixeiaXristi\(/g) || []).length, 1, 'μία μόνο κλήση');
  assert.doesNotMatch(k, /localStorage|sessionStorage|document\.cookie|sendBeacon/, 'τα στοιχεία δεν αποθηκεύονται ούτε στέλνονται πουθενά');
});
