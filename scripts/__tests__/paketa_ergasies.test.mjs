// Αποκωδικοποίηση των κομματιών του μοντέλου 3D (ADR-0042) και σειρά φόρτωσης των ορόφων, χωρίς browser.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { test } from 'node:test';
import { apokodikopoiise } from '../../public/paketa_ergasies.js';
import { seiraFortosis } from '../../public/v3/seira_fortosis.js';

const hash = b => createHash('sha256').update(b).digest('hex');
const kommati = (x, json) => { const b = Buffer.from(x); return { sha: hash(b), keimeno: JSON.stringify({ sha: hash(b), gz: gzipSync(b).toString('base64'), ...(json ? { json: 1 } : {}) }) }; };

test('κομμάτι: bytes, κείμενο, και παλιό κλειδί με σκέτο base64', async () => {
  const g = kommati([0, 1, 2, 250, 255]), j = kommati('{"α":1}', true);
  const x = await apokodikopoiise(g.keimeno);
  assert.deepEqual([x.sha, [...x.u]], [g.sha, [0, 1, 2, 250, 255]]);
  assert.deepEqual(await apokodikopoiise(j.keimeno), { sha: j.sha, json: '{"α":1}' });
  const p = await apokodikopoiise(JSON.stringify({ sha: 's', b64: 'AQID' }));
  assert.deepEqual([p.sha, [...p.u]], ['s', [1, 2, 3]]);
  assert.deepEqual(await apokodikopoiise('{"sha":"s","json":"κείμενο"}'), { sha: 's', json: 'κείμενο' }, 'χωρίς gz και b64: όπως είναι');
});

test('σειρά φόρτωσης: ο τρέχων, οι διπλανοί, στο τέλος όσα δεν είναι όροφοι', () => {
  const O = ['0', '1', '2', '3', 'st'];
  assert.deepEqual(seiraFortosis(['edafos', '0', '1', '2', '3', 'st'], '2', O), ['2', '1', '3', '0', 'st', 'edafos']);
  assert.deepEqual(seiraFortosis(['0', '1'], undefined, O), ['0', '1']);
  assert.deepEqual(seiraFortosis([], '1', O), []);
});
