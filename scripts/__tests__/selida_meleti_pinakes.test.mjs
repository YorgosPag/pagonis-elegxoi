// «▤ Πίνακες» στην ΑΛΗΘΙΝΗ σελίδα μελέτης (public/meleti.html), σε Chromium, με το δικό της dock() και το αληθινό 3D
// πλαίσιο (meleti3d_selida.js → fylla_kinitou.js). Στα 390 px, με ανοιχτό 3D, το #tdockb κρύβεται και η γραμμή των φύλλων
// δείχνει «Πίνακες»· το κλικ ανοίγει το συρτάρι #tpanel μέσα στο #stage και το #tclose το κλείνει, με πραγματικά κλικ (CDP:
// αποτυγχάνουν αν άλλο στοιχείο σκεπάζει τον στόχο). Στα 1200 px η γραμμή δεν φαίνεται και το #tdockb φαίνεται.
// Η μελέτη είναι ΣΥΝΘΕΤΙΚΗ (καμία πραγματική εγγραφή έργου στο repo), στη μορφή του meleti-fortotis.js: { json, sha256 }.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 180_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const AKINITO = 'K-QQ-2.03', KLEIDI = 'meletes/kolokytha/K-QQ-2_03';
const GRAMMI = '#stage .v3-fylla-grammi', PROXY = `${GRAMMI} [data-proxy]`;

/** Ελάχιστη συνθετική μελέτη (ίδια μορφή με του meleti_dedomena.test.mjs): δύο χώροι, τέσσερις τοίχοι. */
function synthetiki() {
  const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const rooms = [
    { id: 'ΣΑΛΟΝΙ_ΚΟΥΖΙΝΑ', name: 'ΣΑΛΟΝΙ Σ', p: R(1000, 2000, 1500, 2400), fill: '#fff4cc', area: 20, lab: [1250, 2200], zwnh: 'ημέρας', hk: '2,70', hn: '' },
    { id: 'Σ-01', name: 'Δωμάτιο Σ', p: R(1500, 2000, 1800, 2400), fill: '#e3f2fd', area: 12, lab: [1650, 2200], zwnh: 'νύχτας', hk: '2,70', hn: '' },
  ];
  const walls = [R(980, 1980, 1920, 2000), R(980, 2400, 1920, 2420), R(980, 2000, 1000, 2400), R(1900, 2000, 1920, 2400)].map(p => ({ m: 'ΤΟΙΧΟΣ', p }));
  return {
    ekdosh: '01', arithmos: 'Σ-ΚΜ-01', hmeromhnia: '01/01/2000', etaireia: { eponymia: 'Συνθετική' }, parallagh: '', summary: {}, res: [],
    hier: [['ΕΡΓΟ', 'Συνθετικό'], ['ΟΡΟΦΟΣ', '1ος · στάθμη +9,99'], ['ΑΚΙΝΗΤΟ', 'Σ-1.01 (Σ1) — δοκιμή'], ['ΕΜΒΑΔΟΝ', '32 τ.μ.']],
    fields: [], L: 900, walls, etics: [], beams: [], balc: [1000, 1700, 1400, 1980], parapets: [], oikodomikh_x: 990,
    mat: { 'ΤΟΙΧΟΣ': { fc: '#ccc', hc: '#999', t: 'τοίχος', n: '' } }, rooms, epipla: [], zwnes: [], diadromh: [], portes_syskeywn: [],
    fylla_ntoulapas: [], ragues: [], symvola: [], krisimes: [], metopes: [], metopes_elegxos: [], themata: [], anoigmata: [], lintels: [],
    koufwmata: [], apofash: [], walls3d: walls.map(w => ({ ...w, y1: 270 })), geo: { lat: 40, lon: 23, vorras_deg: 0, sygklisi_deg: 0, strofi_deg: 0 }, evrimata: [],
  };
}

/** Ανοίγει τη meleti.html (μετά τη «σύνδεση» της σελίδας ελέγχων) στο πλάτος `platos` και πατά «3D». */
async function anoixeMeleti(platos) {
  const vasi = pseytikiVasi(), json = JSON.stringify(synthetiki());
  vasi[KLEIDI] = { json, sha256: createHash('sha256').update(json).digest('hex') };
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi, platos, ypsos: 800 });
  try {
    const origin = await s.trexe('return location.origin;');
    await s.cdp('Page.navigate', { url: `${origin}/meleti.html?ergo=kolokytha&akinito=${encodeURIComponent(AKINITO)}` });
    await s.perimene(`location.pathname === '/meleti.html' && window.MELETI3D && document.readyState === 'complete' && !document.getElementById('load')`,
      'η μελέτη φόρτωσε (μετά τη σύνδεση)');
    await s.klik('#v3');
    await s.perimene(`document.querySelector('${GRAMMI}')`, 'το 3D της μελέτης άνοιξε (γραμμή φύλλων μέσα στο #stage)');
    return s;
  } catch (e) { await s.kleise(); throw e; }
}

const orato = sel => `(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false;
  const b = e.getBoundingClientRect(), st = getComputedStyle(e); return b.width > 0 && b.height > 0 && st.display !== 'none' && st.visibility !== 'hidden'; })()`;

test('Πίνακες στα 390 px: το #tdockb κρύβεται, η γραμμή ανοίγει / κλείνει το συρτάρι στο #stage', EPILOGES, async () => {
  const s = await anoixeMeleti(390);
  try {
    // 1. με ανοιχτό 3D: το κουμπί της σελίδας κρύβεται, η γραμμή δείχνει «Πίνακες»
    await s.perimene(`!${orato('#tdockb')} && ${orato(PROXY)}`, 'το #tdockb κρυφό και το «Πίνακες» της γραμμής ορατό');
    assert.equal(await s.trexe(`return document.querySelector('${PROXY}').textContent.trim();`), 'Πίνακες');
    assert.equal(await s.trexe(`return document.getElementById('tpanel').closest('#stage') !== null;`), false, 'το συρτάρι ξεκινά κλειστό');

    // 2. κλικ στο «Πίνακες»: το #tpanel μπαίνει στο #stage και το #tclose πατιέται (κανένα στοιχείο δεν το σκεπάζει)
    await s.klik(PROXY);
    await s.perimene(`document.getElementById('tpanel').parentElement === document.getElementById('stage') && ${orato('#tpanel')}`,
      'το #tpanel άνοιξε μέσα στο #stage');
    assert.equal(await s.trexe(`return document.getElementById('tdockb').getAttribute('aria-pressed');`), 'true');
    await s.perimene(orato('#tclose'), 'το #tclose ορατό');

    // 3. κλικ στο #tclose: το συρτάρι κλείνει και η γραμμή πατιέται ξανά (και ξαναανοίγει το συρτάρι)
    await s.klik('#tclose');
    await s.perimene(`document.getElementById('tpanel').closest('#stage') === null`, 'το συρτάρι έκλεισε');
    assert.equal(await s.trexe(`return document.getElementById('tdockb').getAttribute('aria-pressed');`), 'false');
    assert.equal(await s.trexe(`return ${orato('#tdockb')};`), false, 'το #tdockb μένει κρυφό όσο φαίνεται το 3D');
    await s.klik(PROXY);
    await s.perimene(`document.getElementById('tpanel').parentElement === document.getElementById('stage')`, 'η γραμμή ξαναάνοιξε το συρτάρι');
    await s.klik('#tclose');
    await s.perimene(`document.getElementById('tpanel').closest('#stage') === null`, 'το συρτάρι έκλεισε ξανά');
  } finally { await s.kleise(); }
});

test('Πίνακες στα 1200 px: η γραμμή δεν φαίνεται, το #tdockb φαίνεται', EPILOGES, async () => {
  const s = await anoixeMeleti(1200);
  try {
    await s.perimene(orato('#tdockb'), 'το #tdockb ορατό στο φαρδύ πλάτος');
    assert.equal(await s.trexe(`return ${orato(GRAMMI)};`), false, 'η γραμμή των φύλλων κρυφή');
    assert.equal(await s.trexe(`return ${orato(PROXY)};`), false);
  } finally { await s.kleise(); }
});

// ΣΧΕΔ-ΕΝΙΑΙΟ-15 (ADR-0017): αποκλειόμενες επιλογές = μία ενιαία ομάδα .k-seg· οι δύο ομάδες δεν ακουμπούν ούτε με κουμπιά αφής.
for (const platos of [1200, 390]) {
  test(`3D μελέτης ${platos} px: «στυλ» και «προβολή» ενιαίες ομάδες, η μία κάτω από την άλλη`, EPILOGES, async () => {
    const s = await anoixeMeleti(platos);
    try {
      const metra = () => s.trexe(`const [a, b] = ['styl', 'provoli'].map(k => document.querySelector('.meleti-v3-' + k)), r = a.getBoundingClientRect(), q = b.getBoundingClientRect();
        const st = document.getElementById('stage').getBoundingClientRect(), k = [...a.children, ...b.children];
        return { keno: q.top - r.bottom, mesa: Math.min(r.left, q.left) >= st.left && Math.max(r.right, q.right) <= st.right,
          seg: k.length === 4 && k.every(x => x.classList.contains('k-seg-epilogi')) && getComputedStyle(a).borderTopWidth === '1px',
          mia: [a, b].every(o => new Set([...o.children].map(x => Math.round(x.getBoundingClientRect().top))).size === 1), patimena: k.filter(x => x.getAttribute('aria-pressed') === 'true').length };`);
      const m = await metra();
      assert.ok(m.keno >= 4, `κενό ανάμεσα στις ομάδες: ${m.keno}`);
      assert.deepEqual({ ...m, keno: 0 }, { keno: 0, mesa: true, seg: true, mia: true, patimena: 2 });
      await s.trexe(`document.querySelectorAll('.meleti-v3-omades .k-seg-epilogi').forEach(b => { b.style.minHeight = '44px'; });`);
      assert.ok((await metra()).keno >= 4, 'και με κουμπιά αφής 44 px');
      await s.trexe(`document.querySelectorAll('.meleti-v3-omades .k-seg-epilogi').forEach(b => { b.style.minHeight = ''; }); document.getElementById('stage').scrollIntoView();`);
      if (process.env.EIKONA) writeFileSync(`${process.env.EIKONA}_${platos}.png`, await s.eikona());
      await s.klik('[data-provoli="prooptiki"]');
      assert.deepEqual(await s.trexe(`return ['prooptiki', 'orthografiki'].map(k => document.querySelector('[data-provoli="' + k + '"]').getAttribute('aria-pressed'));`), ['true', 'false']);
    } finally { await s.kleise(); }
  });
}
