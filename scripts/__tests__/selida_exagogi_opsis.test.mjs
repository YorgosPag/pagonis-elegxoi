// ΣΥΓ-07 (#367) στην ΑΛΗΘΙΝΗ σελίδα, σε Chromium, με ψεύτικα δεδομένα: PNG ×1/×2/×4 και επαναφορά του καμβά, PDF με
// πινακίδα, κουμπί «Εξαγωγή» με πληκτρολόγιο. Τη λογική χωρίς browser την ελέγχει το v3_exagogi_opsis.test.mjs.
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 180_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const FORTOSE = `window.__v3 && document.querySelector('#v3msg').hidden && __v3.oratoiOrofoi().length`;
const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;") : k);
const MENOU = '[role=dialog][aria-label="Εξαγωγή όψης"]';

test('εξαγωγή όψης: PNG ×1/×2/×4, PDF A4/A3, BCF ίδιο, κουμπί και Esc', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi(), query: '?provoli=3d', allagi });
  try {
    await s.perimene(FORTOSE);
    // η αρχική κάμερα (V3-ΠΡΟΕΠ-01) και το πάνελ πρέπει να έχουν ησυχάσει πριν το στιγμιότυπο αναφοράς
    await s.stathero('#v3');
    await s.trexe(`let p = '', idia = 0; for (let i = 0; i < 180 && idia < 5; i++) { await new Promise(r => requestAnimationFrame(r)); const k = __v3.stigmiotypo(); idia = k === p ? idia + 1 : 0; p = k; }`);
    const r = await s.trexe(`const c = document.querySelector('#v3'), arxiko = [c.width, c.height], bcf = __v3.stigmiotypo();
      const png = [];
      for (const k of [1, 2, 4]) { const p = await __v3.exagogi.png(k); png.push([p.platos, p.ypsos]); }
      return { arxiko, png, meta: [c.width, c.height], idioBcf: __v3.stigmiotypo() === bcf };`);
    const [w, h] = r.arxiko;
    assert.deepEqual(r.png[0], [w, h]);
    assert.ok(Math.abs(r.png[1][0] - 2 * w) <= 2, `×2: ${r.png[1]} από ${r.arxiko}`);
    assert.ok(r.png[2][0] >= r.png[1][0] && r.png[2][0] <= 4 * w + 4, `×4: ${r.png[2]}`);
    assert.deepEqual(r.meta, r.arxiko, 'ο καμβάς γύρισε στο αρχικό μέγεθος');
    assert.equal(r.idioBcf, true, 'το στιγμιότυπο του BCF δεν άλλαξε');

    const pdf = await s.trexe(`const a = await __v3.exagogi.pdf('A4'), b = await __v3.exagogi.pdf('A3');
      const arxi = x => new TextDecoder('latin1').decode(x.bytes.slice(0, 8));
      return { onoma: a.onoma, arxi: [arxi(a), arxi(b)], megethi: [a.bytes.length, b.bytes.length], pedia: Object.fromEntries(a.pedia.flat()) };`);
    assert.match(pdf.onoma, /^opsi_3d_\d{4}-\d\d-\d\d_\d{4}\.pdf$/);
    assert.deepEqual(pdf.arxi, ['%PDF-1.4', '%PDF-1.4']);
    assert.ok(pdf.megethi.every(n => n > 20_000), String(pdf.megethi));
    assert.ok(pdf.pedia['Τίτλος'] && pdf.pedia['Ημερομηνία έκδοσης'] && pdf.pedia['Έκδοση μοντέλου'] && pdf.pedia['Προβολή']);

    // κουμπί → μενού με την εστίαση → λήψη → Esc κλείνει και γυρίζει στο κουμπί
    await s.trexe(`window.__lipseis = []; HTMLAnchorElement.prototype.click = function () { __lipseis.push(this.download); };
      document.querySelector('.v3-grammi-epilogis .v3-exagogi').click();`);
    assert.equal(await s.trexe(`return document.querySelector('${MENOU}').contains(document.activeElement);`), true);
    await s.trexe(`document.activeElement.click();`);
    await s.perimene('__lipseis.length === 1', 'λήψη PNG');
    for (const type of ['rawKeyDown', 'keyUp']) await s.cdp('Input.dispatchKeyEvent', { type, key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    assert.deepEqual(await s.trexe(`return [document.querySelector('${MENOU}').hidden, document.activeElement.className];`), [true, 'v3-exagogi']);
    assert.deepEqual(s.konsola.filter(k => !/GPU stall|GL Driver/.test(k)), []);
  } finally { await s.kleise(); }
});

// ΕΞΑΓ-ΟΨΗ-02 (#621): τα στιγμιότυπα μετρούσαν ως «κίνηση» (apodosi.js) και σε αργό υπολογιστή έσβηναν τις ακμές από την
// εικόνα. Τα όρια αλλάζουν ώστε ΚΑΘΕ υπολογιστής να μετρά ως αργός: το τεστ δεν εξαρτάται από την ταχύτητα.
const argos = (p, k) => (p === '/v3/apodosi.js'
  ? k.replace('SYNEXEIA_MS = 120', 'SYNEXEIA_MS = 1e9').replace('ORIO_AKMON_FPS = 50', 'ORIO_AKMON_FPS = 1e9') : allagi(p, k));

test('ΕΞΑΓ-ΟΨΗ-02: πολλά στιγμιότυπα στη σειρά δεν μετρούν ως κίνηση (οι ακμές μένουν)', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi(), query: '?provoli=3d', allagi: argos });
  try {
    await s.perimene(FORTOSE);
    await s.stathero('#v3');
    const r = await s.trexe(`const ora = ms => new Promise(ok => setTimeout(ok, ms));
      let p = '', idia = 0;   // ησυχία: ίδια εικόνα 3 φορές, με κενό μεγαλύτερο από το STOP_MS
      for (let i = 0; i < 20 && idia < 3; i++) { await ora(400); const k = __v3.stigmiotypo(); idia = k === p ? idia + 1 : 0; p = k; }
      const ola = Array.from({ length: 14 }, () => __v3.stigmiotypo());
      return { isyxase: idia >= 3, allaxe: ola.findIndex(x => x !== p) };`);
    assert.equal(r.isyxase, true, 'η εικόνα ησύχασε πριν από τη μέτρηση');
    assert.equal(r.allaxe, -1, `η εικόνα άλλαξε στο στιγμιότυπο ${r.allaxe + 1}`);
  } finally { await s.kleise(); }
});
