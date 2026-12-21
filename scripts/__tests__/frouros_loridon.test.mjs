import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { aporripse, apetyxe, apotypoma, arxiki, cli, katagrapse, ORIA } from '../frouros_loridon.mjs';

const K = { ergaleio: 'Read', eisodos: { file_path: 'a' } };

test('τα όρια διαβάζονται από το oria_loridon.json', () => {
  assert.equal(ORIA.idiaKlisi.proeidopoiisi, 3);
  assert.equal(ORIA.idiaKlisi.stop, 5);
  assert.equal(ORIA.idiaApotyxia.stop, 3);
});

test('το αποτύπωμα εξαρτάται από εργαλείο και είσοδο', () => {
  assert.equal(apotypoma('Read', { a: 1 }), apotypoma('Read', { a: 1 }));
  assert.notEqual(apotypoma('Read', { a: 1 }), apotypoma('Read', { a: 2 }));
  assert.notEqual(apotypoma('Read', { a: 1 }), apotypoma('Edit', { a: 1 }));
});

test('ίδια κλήση: μήνυμα στην 3η, όχι στη 2η, και όχι ξανά μετά το stop', () => {
  let k = arxiki(); const m = [];
  for (let i = 0; i < 5; i++) { const r = katagrapse(k, K); k = r.katastasi; m.push(r.minyma); }
  assert.deepEqual(m.map(Boolean), [false, false, true, true, false]);
});

test('άλλη κλήση ανάμεσα μηδενίζει τη σειρά', () => {
  let k = arxiki();
  k = katagrapse(k, K).katastasi; k = katagrapse(k, K).katastasi;
  k = katagrapse(k, { ergaleio: 'Bash', eisodos: { command: 'ls' } }).katastasi;
  assert.equal(katagrapse(k, K).katastasi.idia, 1);
});

test('άρνηση πριν από την 5η ίδια κλήση', () => {
  let k = arxiki();
  for (let i = 0; i < 3; i++) k = katagrapse(k, K).katastasi;
  assert.equal(aporripse(k, K), null);          // η 4η περνά
  k = katagrapse(k, K).katastasi;
  assert.match(aporripse(k, K), /4 φορές/);      // η 5η αρνείται
  assert.equal(aporripse(k, { ergaleio: 'Read', eisodos: { file_path: 'b' } }), null);
});

test('ίδια αποτυχία 3 φορές ⇒ όριο επαναλήψεων και άρνηση· επιτυχία τη σβήνει', () => {
  const B = { ergaleio: 'Bash', eisodos: { command: 'npm test' } };
  let k = arxiki(); let r;
  for (let i = 0; i < 3; i++) { r = katagrapse(k, { ...B, apetyxe: true }); k = r.katastasi; }
  assert.match(r.minyma, /όριο επαναλήψεων/);
  assert.match(aporripse(k, B), /απέτυχε 3 φορές/);
  k = katagrapse(k, K).katastasi;                         // άλλη κλήση σπάει τη σειρά
  k = katagrapse(k, { ...B, apetyxe: false }).katastasi;
  assert.equal(aporripse(k, B), null);
});

test('αναγνώριση αποτυχίας από την απάντηση του εργαλείου', () => {
  assert.equal(apetyxe({ tool_response: { is_error: true } }), true);
  assert.equal(apetyxe({ tool_response: { exit_code: 1 } }), true);
  assert.equal(apetyxe({ tool_response: { exit_code: 0 } }), false);
  assert.equal(apetyxe({ tool_response: 'κείμενο' }), false);
  assert.equal(apetyxe({}), false);
});

test('cli: meta + prin μέσω αρχείου κατάστασης, και άγνωστη λωρίδα ⇒ τίποτα', () => {
  process.env.PAGONIS_FROUROS_FAKELOS = mkdtempSync(join(tmpdir(), 'frouros-'));
  const e = { tool_name: 'Read', tool_input: { file_path: 'x' } };
  let out;
  for (let i = 0; i < 3; i++) out = cli(['meta', 'Β'], e).exodos;
  assert.match(out.hookSpecificOutput.additionalContext, /3 φορές/);
  cli(['meta', 'Β'], e);
  assert.equal(cli(['prin', 'Β'], e).exodos.hookSpecificOutput.permissionDecision, 'deny');
  assert.equal(cli(['prin', 'Α'], e).exodos, null);
  assert.equal(cli(['prin', 'Χ'], e).exodos, null);
});
