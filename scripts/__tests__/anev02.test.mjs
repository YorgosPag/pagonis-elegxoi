import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { diadromiPigis, leipoun, elegxeKaiPeta, fortose, fortoseKoumpia, symplirose } from '../viewer_filakas.mjs';
import { paragomenaXorisAdeia } from '../elegxos_paragogo.mjs';

const DOM = new URL('../../public/v3/apaitoumena_dom.json', import.meta.url);
const KOUMPIA = new URL('../../public/v3/koumpia_viewer.json', import.meta.url);
const INDEX = readFileSync(new URL('../../public/index.html', import.meta.url), 'utf8');

test('φύλακας: το public/index.html του repository έχει όλα όσα χρειάζεται ο viewer', () => {
  assert.deepEqual(leipoun(INDEX, fortose(DOM)), []);
});

test('φύλακας: ΕΛΕΓΧΟΙ.html χωρίς το κουμπί «Ρεαλιστική» ⇒ σταματά με σαφές μήνυμα', () => {
  const xoris = INDEX.replace(/<button data-e="realistiki"[^>]*>[^<]*<\/button>/, '');
  assert.deepEqual(leipoun(xoris, fortose(DOM)), ['data-e="realistiki"']);
  assert.throws(() => elegxeKaiPeta(xoris, fortose(DOM)), /η σελίδα δεν ανέβηκε: λείπει το data-e="realistiki"/);
});

test('φύλακας: χωρίς το δοχείο της εργαλειοθήκης ⇒ σταματά', () => {
  assert.throws(() => elegxeKaiPeta(INDEX.replace('id="v3emf"', 'id="x"'), fortose(DOM)), /id="v3emf"/);
});

test('CI: αλλαγή του index.html χωρίς «paragogi» αποτυγχάνει, με την ετικέτα περνά', () => {
  assert.deepEqual(paragomenaXorisAdeia(['public/index.html', 'README.md'], ['selida']), ['public/index.html']);
  assert.deepEqual(paragomenaXorisAdeia(['public/meleti.html'], []), ['public/meleti.html']);
  assert.deepEqual(paragomenaXorisAdeia(['public/index.html'], ['selida', 'paragogi']), []);
  assert.deepEqual(paragomenaXorisAdeia(['public/v3/emfanisi.js'], []), []);
});

// ΑΝΕΒ-02 Φάση 1: τα κουμπιά του viewer μπαίνουν από το repository όταν λείπουν από το ΕΛΕΓΧΟΙ.html
const XORIS_REAL = INDEX.replace(/<button data-e="realistiki"[^>]*>[^<]*<\/button>/, '');

test('κουμπιά viewer: ΕΛΕΓΧΟΙ.html χωρίς «Ρεαλιστική» ⇒ βγαίνει ίδιο byte προς byte με το public/index.html', () => {
  assert.notEqual(XORIS_REAL, INDEX);
  const { html, mpikan } = symplirose(XORIS_REAL, fortoseKoumpia(KOUMPIA));
  assert.equal(html, INDEX);
  assert.deepEqual(mpikan, ['data-e="realistiki"']);
  assert.doesNotThrow(() => elegxeKaiPeta(html, fortose(DOM)));   // ο φύλακας περνά, άρα γίνεται deploy
});

test('κουμπιά viewer: όταν το ΕΛΕΓΧΟΙ.html το έχει ήδη, τίποτα δεν αλλάζει (ούτε διπλό)', () => {
  const { html, mpikan } = symplirose(INDEX, fortoseKoumpia(KOUMPIA));
  assert.equal(html, INDEX);
  assert.deepEqual(mpikan, []);
});

test('κουμπιά viewer: νέο κουμπί μόνο από το repository, χωρίς αλλαγή στο ΕΛΕΓΧΟΙ.html', () => {
  const neo = { an_leipei: 'data-e="dokimi"', meta: '>Σύρμα</button>', vale: '<button data-e="dokimi">Δοκιμή</button>' };
  const { html } = symplirose(INDEX, [neo]);
  assert.ok(html.includes('>Σύρμα</button><button data-e="dokimi">Δοκιμή</button>'));
});

test('κουμπιά viewer: χωρίς το σημείο εισαγωγής ⇒ σταματά με σαφές μήνυμα', () => {
  const xoris = XORIS_REAL.replace('>Σύρμα</button>', '>Συρμα</button>');
  assert.throws(() => symplirose(xoris, fortoseKoumpia(KOUMPIA)), /η σελίδα δεν ανέβηκε: το σημείο «>Σύρμα<\/button>» για το data-e="realistiki" βρέθηκε 0 φορές/);
});

// Σύνδεση dedomena3d: ο viewer διαβάζει και αντίγραφο της πηγής (--pigi), ώστε η δουλειά να μη φτάνει στο _CLAUDE πριν το merge
test('viewer: πηγή χωρίς --pigi = ΕΛΕΓΧΟΙ.html του φακέλου· με --pigi = το αντίγραφο· --pigi χωρίς αρχείο σταματά', () => {
  const enosi = (a, b) => `${a}/${b}`;
  assert.equal(diadromiPigis([], 'F:/ergo', enosi), 'F:/ergo/ΕΛΕΓΧΟΙ.html');
  // υπάρχον αρχείο .html → αυτό (αληθινό αρχείο στον δίσκο, όχι ψεύτικος έλεγχος)
  const fak = mkdtempSync(join(tmpdir(), 'pigi-')), arxeio = join(fak, 'ΕΛΕΓΧΟΙ.html');
  try {
    writeFileSync(arxeio, '<!DOCTYPE html>');
    assert.equal(diadromiPigis(['--pigi', arxeio], 'F:/ergo', enosi), arxeio);
    // αρχείο που δεν υπάρχει → σφάλμα, ΟΧΙ η προεπιλογή του φακέλου
    assert.throws(() => diadromiPigis(['--pigi', join(fak, 'λείπει.html')], 'F:/ergo', enosi), /δεν υπάρχει/);
    // φάκελος με κατάληξη .html δεν είναι αρχείο
    assert.throws(() => diadromiPigis(['--pigi', fak + '.html'], 'F:/ergo', enosi), /δεν υπάρχει/);
    // όχι .html → σφάλμα, ακόμη κι αν υπάρχει
    writeFileSync(join(fak, 'pigi.txt'), 'x');
    assert.throws(() => diadromiPigis(['--pigi', join(fak, 'pigi.txt')], 'F:/ergo', enosi), /\.html/);
  } finally { rmSync(fak, { recursive: true, force: true }); }
  assert.throws(() => diadromiPigis(['--pigi'], 'F:/ergo', enosi), /--pigi/);
  assert.throws(() => diadromiPigis(['--pigi', '--allo'], 'F:/ergo', enosi), /--pigi/);
});
