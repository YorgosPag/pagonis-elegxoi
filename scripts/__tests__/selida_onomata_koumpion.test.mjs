// ADR-0017, «Τύπος πλήκτρων / οργάνωση εντολών», στις δύο αληθινές σελίδες σε Chromium:
//   1. κάθε κουμπί έχει ορατή λέξη ή αριθμό, αλλιώς όνομα (aria-label) ή tooltip (title)·
//   2. κάθε ομάδα «μία επιλογή από πολλές» (ακριβώς ένα πατημένο) είναι .k-seg, αλλιώς είναι δηλωμένη στο OMADES με λόγο.
// Ελέγχονται όσα κουμπιά υπάρχουν στο DOM μετά το άνοιγμα του 3D, και τα κρυφά. Πάνελ που φτιάχνονται αργότερα (κάρτα στοιχείου,
// παράθυρο απομόνωσης) τα ελέγχει το selida_koumpia_panel.test.mjs.
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida } from './selida_chromium.mjs';
import { anoixeMeleti, EPILOGES } from './selida_meleti_ypodoxi.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');

/** Κουμπιά χωρίς όνομα όσο είναι άδεια και κρυφά: id → λόγος. */
const ADEIA = { ver: 'κρυφό και άδειο ώσπου να φορτωθεί η έκδοση, μετά έχει κείμενο' };

/** Ομάδες με ένα πατημένο κουμπί χωρίς .k-seg, ανά σελίδα: id ή πρώτη κλάση → λόγος. Οι «εκκρεμεί» μόνο λιγοστεύουν. */
const OMADES = {
  elegxoi: {
    prov: 'εκκρεμεί: Κάτοψη / 3D / Κάτοψη + 3D',
    platos: 'εκκρεμεί: Πάνελ / Πλήρης οθόνη',
    ypovathro: 'εκκρεμεί: Κανένα / Από κάτω / Από πάνω',
    v3axnos: 'ανεξάρτητοι διακόπτες: αχνός όροφος, πάνω, κάτω',
  },
  meleti: { views: 'εκκρεμεί: Κάτοψη / 3D / Αναπτύγματα' },
};
const ANOTATO_EKKREMON = 4;

/** Τρέχει στη σελίδα. Μενού και καρτέλες έχουν δικό τους σχήμα (role menu / tablist), όχι .k-seg. */
const METRISI = `
  const onoma = p => p.id || p.classList[0] || p.tagName.toLowerCase();
  const xoris = [...document.querySelectorAll('button')]
    .filter(b => !/[\\p{L}\\d]/u.test(b.textContent) && !b.getAttribute('aria-label')?.trim() && !b.title.trim())
    .map(b => b.id || b.className || b.outerHTML.slice(0, 120));
  const goneis = new Set([...document.querySelectorAll('button[aria-pressed], button[aria-checked]')].map(b => b.parentElement));
  const omades = [...goneis].filter(p => !p.closest('.k-seg, [role="menu"], [role="tablist"]'))
    .filter(p => { const k = [...p.children].filter(b => b.matches('button[aria-pressed], button[aria-checked]'));
      return k.length > 1 && k.filter(b => (b.getAttribute('aria-pressed') ?? b.getAttribute('aria-checked')) === 'true').length === 1; })
    .map(onoma).sort();
  return { plithos: document.querySelectorAll('button').length, xoris, omades };`;

/** Ένα κουμπί μόνο με σύμβολο και μία ομάδα χωρίς .k-seg: ο έλεγχος πρέπει να πιάσει και τα δύο. */
const PARAVASEIS = `document.body.insertAdjacentHTML('beforeend',
  '<div id="dokimi-omada"><button aria-pressed="true">Α</button><button aria-pressed="false">Β</button></div><button id="dokimi-symvolo">×</button>');`;

const SELIDES = {
  elegxoi: async () => {
    const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi(), query: '?provoli=3d', platos: 1400 });
    try {
      await s.perimene(`document.querySelector('.v3bar .k-perissotera') && document.querySelector('#v3msg').hidden`, 'το 3D άνοιξε');
      return s;
    } catch (e) { await s.kleise(); throw e; }
  },
  meleti: async () => {
    const s = await anoixeMeleti(1500);
    try {
      await s.perimene(`document.querySelector('.v3-fylla-grammi [data-proxy] .v3-eik')`, 'το μητρώο στόλισε τα κουμπιά');
      return s;
    } catch (e) { await s.kleise(); throw e; }
  },
};

for (const [selida, anoixe] of Object.entries(SELIDES)) {
  test(`σελίδα ${selida}: κάθε κουμπί έχει όνομα, κάθε «μία από πολλές» είναι .k-seg ή δηλωμένη`, EPILOGES, async () => {
    const s = await anoixe();
    try {
      const m = await s.trexe(METRISI);
      assert.ok(m.plithos > 40, `βρέθηκαν τα κουμπιά (${m.plithos})`);
      assert.deepEqual(m.xoris.filter(k => !Object.hasOwn(ADEIA, k)), [], 'κουμπί μόνο με σύμβολο ή εικονίδιο: βάλε aria-label ή title');
      assert.deepEqual(m.omades, Object.keys(OMADES[selida]).sort(),
        'νέα ομάδα «μία από πολλές»: κάνε την .k-seg (ADR-0017)· αν έγινε ήδη .k-seg, βγάλε την από το OMADES');
      await s.trexe(PARAVASEIS);
      const p = await s.trexe(METRISI);
      assert.ok(p.xoris.includes('dokimi-symvolo') && p.omades.includes('dokimi-omada'), 'ο έλεγχος πιάνει τις δοκιμαστικές παραβάσεις');
    } finally { await s.kleise(); }
  });
}

test('OMADES: κάθε γραμμή έχει λόγο, οι εκκρεμείς μόνο λιγοστεύουν', () => {
  const logoi = Object.values(OMADES).flatMap(o => Object.values(o));
  for (const l of logoi) assert.match(l, /^(εκκρεμεί|ανεξάρτητοι διακόπτες): .{10,}/);
  assert.equal(logoi.filter(l => l.startsWith('εκκρεμεί')).length, ANOTATO_EKKREMON, 'μία λιγότερη; κατέβασε και το ANOTATO_EKKREMON');
});
