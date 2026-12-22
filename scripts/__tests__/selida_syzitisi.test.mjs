// ΘΕΜ-01 (#61) σημ. 5: συζήτηση θέματος (BCF Comment) πάνω στην ΑΛΗΘΙΝΗ σελίδα (Chromium, ψεύτικα δεδομένα) + έλεγχοι πηγής.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';
import { themaDiorthosis } from '../../public/v3/themata_bcf.js';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
// Η σελίδα ανοίγει με την προβολή 3D: όσο φορτώνει, η σελίδα ξαναστήνει τη διάταξη (πάνελ, κουμπιά που εμφανίζονται)
// και ό,τι είναι στο τέλος του body μετακινείται. Τα κλικ γίνονται ΜΟΝΟ αφού τελειώσει η φόρτωση (ίδια συνθήκη με τα άλλα τεστ 3D).
const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;") : k);
const FORTOSE = `window.__v3 && document.querySelector('#v3msg').hidden && __v3.oratoiOrofoi().length`;
const EPILOGES = { timeout: 180_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const G1 = '2O2Fr$t4X7Zf8NOew3FLOH';
const opsi = () => ({
  v: 1, onoma: 'Θέμα', gramma: null, orofos: '5', leitourgia: 'upto',
  tomi: { orizontia: true, ypsos: 1.2, anapodiOrizontias: false, katheti: null, metra: null, anapodi: false, kouti: null },
  oria: { min: [0, 0, 0], max: [10, 3, 10] }, apostasi_stoxou: 12,
  bcf: {
    orthogonal_camera: { camera_view_point: { x: 1, y: -2, z: 3 }, camera_direction: { x: 0, y: 0, z: -1 }, camera_up_vector: { x: 0, y: 1, z: 0 }, view_to_world_scale: 8, aspect_ratio: 1.5 },
    clipping_planes: [], components: { visibility: { default_visibility: true, exceptions: [] } },
  },
});
const THEMA3D = {
  ...themaDiorthosis({ titlos: 'Διόρθωση', stoixeia: [G1], opsi: opsi(), syggrafeas: 'Γιώργος', ypefthynos: 'Α',
    guid: '3f2b8c1e-5d4a-4b6f-9a7e-0c1d2e3f4a5b', guidOpsis: '9d8c7b6a-5f4e-4d3c-8b2a-1f0e9d8c7b6a', dimiourgia: '2026-12-20T10:00:00.000Z' }),
  sxolia: [{ guid: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee', syggrafeas: 'Ηλέκτρα', imerominia: '2026-12-20T09:30:00Z', keimeno: 'Δες <b>εδώ</b>', opsi: null }],
};

test('syzitisi.js: καμία καθολική μεταβλητή του φυλλομετρητή, και μπαίνει στη λίστα αρχείων του πακέτου', () => {
  const src = readFileSync(resolve(PUBLIC, 'v3/syzitisi.js'), 'utf8').replace(/\/\/.*$/gm, '');
  for (const g of ['document', 'window', 'localStorage', 'location', 'navigator', 'globalThis', 'self']) {
    assert.ok(!new RegExp(`(?<![\\w.$])${g}(?![\\w$])`).test(src), `βρέθηκε ${g}`);
  }
  const pk = JSON.parse(readFileSync(resolve(PUBLIC, 'v3/package.json'), 'utf8'));
  assert.equal(pk.exports['./*'], './*.js');   // ΠΑΚΕΤΟ-01: κάθε module εξάγεται μέσω του wildcard
  assert.ok(pk.files.includes('*.js'));
});

test('συζήτηση: λίστα σχολίων (κείμενο, όχι HTML), αποστολή με κουμπί και Ctrl+Enter, κενό / χωρίς σύνδεση', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi(), query: '?provoli=3d', allagi });
  const sxolia = () => s.trexe(`return [...document.querySelectorAll('#dok .v3-syzitisi-sxolio')].map(g => [g.querySelector('#dok .v3-syzitisi-poios').textContent, g.querySelector('#dok .v3-syzitisi-pote').textContent, g.querySelector('#dok .v3-syzitisi-periexomeno').textContent]);`);
  const minima = () => s.trexe(`return document.querySelector('#dok .v3-syzitisi-minima').textContent;`);
  try {
    await s.perimene(FORTOSE, 'η προβολή 3D φόρτωσε (η διάταξη της σελίδας δεν αλλάζει πια)');
    await s.trexe(`document.getElementById('dok')?.removeAttribute('id'); const d = document.createElement('div'); d.id = 'dok'; d.style.cssText = 'position:fixed;inset:90px 20px 20px auto;width:640px;overflow:auto;z-index:2147483000;background:#fff'; document.body.append(d);
      const m = await import('/v3/syzitisi.js');
      window.__allages = [];
      window.__ui = m.syzitisiUI(d, { syggrafeas: 'Γιώργος', allagi: t => __allages.push(t) });`);
    assert.equal(await minima(), 'Διάλεξε πρώτα ένα θέμα.');
    assert.equal(await s.trexe(`return document.querySelector('#dok .v3-syzitisi-apostoli').disabled;`), true);

    await s.trexe(`__ui.ananeosi(${JSON.stringify(THEMA3D)});`);
    // η ώρα φαίνεται στην τοπική ζώνη της συσκευής (ανεξάρτητος υπολογισμός μέσα στη σελίδα)
    const topiki = await s.trexe(`const d = new Date('2026-12-20T09:30:00Z'), p = n => String(n).padStart(2, '0');
      return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());`);
    assert.deepEqual(await sxolia(), [['Ηλέκτρα', topiki, 'Δες <b>εδώ</b>']], 'το <b> μένει κείμενο');
    assert.equal(await s.trexe(`return document.querySelectorAll('#dok .v3-syzitisi-periexomeno b').length;`), 0);

    // κενό σχόλιο: μήνυμα, καμία αλλαγή
    await s.klik('#dok .v3-syzitisi-apostoli');
    assert.equal(await minima(), 'Γράψε πρώτα το σχόλιο.');
    assert.equal(await s.trexe(`return __allages.length;`), 0);

    // αποστολή με κουμπί
    await s.trexe(`const p = document.querySelector('#dok .v3-syzitisi-keimeno'); p.value = '  Εγκρίνω τη διόρθωση  '; p.dispatchEvent(new Event('input'));`);
    await s.klik('#dok .v3-syzitisi-apostoli');
    assert.equal((await sxolia()).length, 2);
    assert.deepEqual((await sxolia())[1].slice(0, 1).concat((await sxolia())[1][2]), ['Γιώργος', 'Εγκρίνω τη διόρθωση']);
    assert.equal(await s.trexe(`return document.querySelector('#dok .v3-syzitisi-keimeno').value;`), '', 'το πεδίο αδειάζει');
    assert.equal(await s.trexe(`return __allages.length;`), 1);
    assert.equal(await s.trexe(`return __allages[0].sxolia.length;`), 2, 'η σελίδα παίρνει το νέο θέμα με όλα τα σχόλια');
    assert.equal(await s.trexe(`return __ui.thema().sxolia.length;`), 2);

    // Ctrl+Enter στέλνει· απλό Enter όχι
    await s.trexe(`const p = document.querySelector('#dok .v3-syzitisi-keimeno'); p.value = 'Δεύτερο'; p.focus();
      p.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));`);
    assert.equal((await sxolia()).length, 2, 'το απλό Enter δεν στέλνει');
    await s.trexe(`document.querySelector('#dok .v3-syzitisi-keimeno').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', ctrlKey: true, bubbles: true, cancelable: true }));`);
    assert.equal((await sxolia()).length, 3, 'Ctrl+Enter στέλνει');

    // πολύ μεγάλο σχόλιο (πάνω από το όριο) δεν περνά και το κείμενο μένει
    await s.trexe(`const p = document.querySelector('#dok .v3-syzitisi-keimeno'); p.removeAttribute('maxlength'); p.value = 'α'.repeat(4001);
      document.querySelector('#dok .v3-syzitisi-apostoli').click();`);
    assert.equal((await sxolia()).length, 3);
    assert.equal(await minima(), 'Το σχόλιο δεν στάλθηκε: δεν είναι έγκυρο.');
    assert.equal(await s.trexe(`return document.querySelector('#dok .v3-syzitisi-keimeno').value.length;`), 4001, 'το κείμενο δεν χάνεται');

    // χωρίς σύνδεση: η φόρμα κλειστή
    await s.trexe(`__ui.katastrofi(); document.getElementById('dok')?.removeAttribute('id'); const d = document.createElement('div'); d.id = 'dok'; d.style.cssText = 'position:fixed;inset:90px 20px 20px auto;width:640px;overflow:auto;z-index:2147483000;background:#fff'; document.body.append(d);
      window.__ui = (await import('/v3/syzitisi.js')).syzitisiUI(d, { syggrafeas: '  ' }); __ui.ananeosi(${JSON.stringify(THEMA3D)});`);
    assert.equal(await minima(), 'Χωρίς σύνδεση δεν γράφεις σχόλιο.');
    assert.equal(await s.trexe(`return document.querySelector('#dok .v3-syzitisi-keimeno').disabled;`), true);
    // άκυρο θέμα = κανένα θέμα
    await s.trexe(`__ui.ananeosi({ v: 1 });`);
    assert.equal(await s.trexe(`return __ui.thema();`), null);
  } finally { await s.kleise(); }
});
