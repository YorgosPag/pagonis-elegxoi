import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { aporripse, apetyxe, apotypoma, arxiki, athroismaTokens, cli, grammiKostous, katagrapse, katagrapseGegonos, metra, ORIA } from '../frouros_loridon.mjs';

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

const L = 60_000;

test('σύμπτυξη σε κύκλο: 5 μέσα σε 60′ ⇒ στοπ· παλιά γεγονότα δεν μετρούν', () => {
  let k = arxiki(); let r;
  for (const t of [0, 10 * L, 20 * L, 30 * L]) { r = katagrapseGegonos(k, 'symptyxi', t); k = r.katastasi; assert.equal(r.minyma, null); }
  r = katagrapseGegonos(k, 'symptyxi', 40 * L);
  assert.match(r.minyma, /5 γεγονότα/);
  assert.equal(r.katastasi.stop, 'frouros-symptyxi');
  // η πρώτη βγαίνει εκτός παραθύρου στο 61′: μένουν 4 ⇒ κανένα νέο στοπ
  const r2 = katagrapseGegonos({ ...arxiki(), gegonota: { symptyxi: [0, 10 * L, 20 * L, 30 * L], sfalmaApi: [] } }, 'symptyxi', 61 * L);
  assert.equal(r2.minyma, null);
  assert.equal(r2.katastasi.stop, null);
});

test('σφάλμα API: 2 σε 30′ ⇒ στοπ', () => {
  let r = katagrapseGegonos(arxiki(), 'sfalmaApi', 0);
  assert.equal(r.minyma, null);
  r = katagrapseGegonos(r.katastasi, 'sfalmaApi', 5 * L);
  assert.equal(r.katastasi.stop, 'frouros-sfalmaApi');
});

test('σε στοπ αρνείται κάθε κλήση, και το xekina (νέο μήνυμα) τη λύνει· το meta κρατά το στοπ', () => {
  process.env.PAGONIS_FROUROS_FAKELOS = mkdtempSync(join(tmpdir(), 'frouros-'));
  const e = { tool_name: 'Bash', tool_input: { command: 'ls' } };
  cli(['sfalma', 'Β'], { tora: 0 });
  cli(['sfalma', 'Β'], { tora: L });
  assert.equal(cli(['prin', 'Β'], e).exodos.hookSpecificOutput.permissionDecision, 'deny');
  cli(['meta', 'Β'], e);
  assert.match(cli(['prin', 'Β'], e).exodos.hookSpecificOutput.permissionDecisionReason, /σε στοπ/);
  cli(['xekina', 'Β'], {});
  assert.equal(cli(['prin', 'Β'], e).exodos, null);
});

test('οι νέοι φρουροί είναι δεμένοι στα hooks και τα όρια στο json', async () => {
  const { readFileSync } = await import('node:fs');
  const s = JSON.parse(readFileSync(join(import.meta.dirname, '..', '..', '.claude', 'settings.json'), 'utf8'));
  const c = ev => JSON.stringify(s.hooks[ev]);
  assert.match(c('SessionStart'), /frouros_loridon.mjs\\" symptyxi B/);
  assert.match(c('StopFailure'), /frouros_loridon.mjs\\" sfalma B/);
  assert.match(c('UserPromptSubmit'), /frouros_loridon.mjs\\" xekina B/);
  assert.equal(ORIA.symptyxi.stop, 5);
  assert.equal(ORIA.symptyxi.parathyro_lepta, 60);
  assert.equal(ORIA.sfalmaApi.stop, 2);
});

test('προϋπολογισμός: μήνυμα στο 80% και στο 100% (μία φορά το καθένα), όχι στοπ λωρίδας', () => {
  let k = arxiki(); const m = [];
  for (let i = 0; i < 600; i++) { const r = metra(k, 'klisis'); k = r.katastasi; if (r.minyma) m.push([i + 1, r.minyma]); }
  assert.deepEqual(m.map(x => x[0]), [480, 600]);
  assert.match(m[0][1], /80%/);
  assert.match(m[1][1], /σπάσε το εισιτήριο/);
  assert.equal(k.stop, null);
  assert.equal(metra(k, 'klisis').minyma, null);
});

test('προϋπολογισμός: 8 συμπτύξεις εξαντλούν τη δουλειά, και το όριο έρχεται μόνο από το json', () => {
  let k = arxiki(); let r;
  for (let i = 0; i < 8; i++) { r = metra(k, 'symptyxeis'); k = r.katastasi; }
  assert.match(r.minyma, /εξαντλήθηκε/);
  assert.equal(ORIA.proypologismos.klisis, 600);
  assert.equal(ORIA.proypologismos.symptyxeis, 8);
});

test('tokens από transcript και γραμμή κόστους', () => {
  const t = [
    JSON.stringify({ message: { usage: { input_tokens: 10, output_tokens: 5, cache_creation_input_tokens: 100 } } }),
    'σκουπίδια "usage"',
    JSON.stringify({ message: { usage: { input_tokens: 1, output_tokens: 2 } } }),
    JSON.stringify({ type: 'user' }),
  ].join('\n');
  assert.equal(athroismaTokens(t), 118);
  assert.equal(grammiKostous({ klisis: 7, symptyxeis: 1 }, 118), 'Κόστος: 7 κλήσεις · 1 συμπτύξεις · ~118 tokens');
});

test('cli: το xekina δεν μηδενίζει τον προϋπολογισμό, το nea-douleia ναι, το kostos τυπώνει γραμμή', () => {
  process.env.PAGONIS_FROUROS_FAKELOS = mkdtempSync(join(tmpdir(), 'frouros-'));
  const e = { tool_name: 'Read', tool_input: { file_path: 'x' } };
  cli(['meta', 'Β'], e); cli(['meta', 'Β'], { ...e, tool_input: { file_path: 'y' } });
  cli(['xekina', 'Β'], {});
  assert.match(cli(['kostos', 'Β'], {}).grammi, /^Κόστος: 2 κλήσεις · 0 συμπτύξεις · ~0 tokens$/);
  cli(['nea-douleia', 'Β'], {});
  assert.match(cli(['kostos', 'Β'], {}).grammi, /^Κόστος: 0 κλήσεις/);
});
