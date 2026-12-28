// Άνοιγμα χωρίς πάγωμα, στην αληθινή σελίδα σε Chromium: όσο στήνεται η σελίδα (X.trexe) κανείς δεν ζητά μέτρα του DOM. Κάθε τέτοια
// ανάγνωση ανάμεσα σε αλλαγές αναγκάζει τον φυλλομετρητή να διατάξει όλη τη σελίδα εκείνη τη στιγμή. Και στο άνοιγμα με «3D» η κάτοψη
// SVG δεν στήνεται ώσπου να ζητηθεί, και τότε βγαίνει ίδια.
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { PROEPILOGI } from '../../public/proepilogi.js';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 240_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const antikatastasi = (k, apo, se) => { assert.equal(k.split(apo).length, 2, `μία φορά: «${apo}»`); return k.replace(apo, () => se); };

/** Κάθε ιδιότητα ή κλήση που δίνει μέτρα διάταξης, με τον χρόνο της, μόνο όσο το __metra είναι ανοιχτό. */
const METRITIS = `<script>{
  window.__anagnoseis = []; let anoixto = false, mesa = 0, t0 = 0;
  const metra = (onoma, f) => function (...a) {
    if (!anoixto || mesa) return f.apply(this, a);
    mesa++; const t = performance.now();
    try { return f.apply(this, a); } finally { mesa--; __anagnoseis.push([onoma, (this && (this.id || this.className?.baseVal || this.className || this.tagName)) || '', Math.round(performance.now() - t)]); }
  };
  const typoi = [[Element, ['clientWidth', 'clientHeight', 'clientTop', 'clientLeft', 'scrollTop', 'scrollLeft', 'scrollWidth', 'scrollHeight', 'getBoundingClientRect', 'getClientRects', 'scrollIntoView']],
    [HTMLElement, ['offsetWidth', 'offsetHeight', 'offsetTop', 'offsetLeft', 'offsetParent', 'innerText', 'focus']],
    [SVGGraphicsElement, ['getBBox', 'getCTM', 'getScreenCTM']], [SVGTextContentElement, ['getComputedTextLength', 'getExtentOfChar', 'getSubStringLength', 'getNumberOfChars']],
    [Range, ['getBoundingClientRect', 'getClientRects']], [Document, ['elementFromPoint', 'elementsFromPoint']]];
  for (const [T, l] of typoi) for (const k of l) {
    const d = Object.getOwnPropertyDescriptor(T.prototype, k); if (!d) continue;
    if (typeof d.value === 'function') d.value = metra(k, d.value); else if (d.get) d.get = metra(k, d.get);
    Object.defineProperty(T.prototype, k, d);
  }
  window.__metra = nai => { anoixto = nai; if (nai) t0 = performance.now(); else window.__trexeMs = Math.round(performance.now() - t0); };
  window.__makria = []; new PerformanceObserver(l => { for (const e of l.getEntries()) __makria.push(Math.round(e.duration)); }).observe({ type: 'longtask', buffered: true });
}</script>`;

/** palio: η κάτοψη στήνεται πάντα και το ύψος της μπάρας διαβάζεται μετά από κάθε σχεδίαση, όπως πριν. */
const allagi = palio => (p, k) => {
  if (p === '/fortotis.js') return antikatastasi(k, '  X.trexe();\n', '  window.__metra(true); X.trexe(); window.__metra(false);\n');
  if (p !== '/index.html') return k;
  k = k.replace('<head>', () => `<head>${METRITIS}`);
  if (!palio) return k;
  k = antikatastasi(k, 'gEkkremei = !katopsiFainetai();', 'gEkkremei = false;');
  k = antikatastasi(k, 'if (!TK || !katopsiFainetai()) return;', '');
  return antikatastasi(k, 'try { tabs(); } catch (e) {} info();', "try { tabs(); document.documentElement.style.setProperty('--barh', document.querySelector('.bar').offsetHeight + 'px'); } catch (e) {} info();");
};

/** Κάτοψη με όσες γραμμές έχει ένας πλήρης όροφος: 12.000 μικρά κομμάτια σε έξι διαδρομές. */
function megaliKatopsi({ xoris3d = false } = {}) {
  const vasi = pseytikiVasi(), e = vasi[`erga/${PROEPILOGI}`], K = JSON.parse(e.katopsi), N = JSON.parse(e.elegxoi.nok);
  const s = arxi => Array.from({ length: 2000 }, (_, i) => { const x = -5 + ((i + arxi) % 100) * 0.1, y = Math.floor(i / 100) * 0.5; return [x, y, x + 0.05, y, x + 0.05, y + 0.3, x, y + 0.3]; });
  K.layers.push({ id: 'model', name: 'Μοντέλο', sw: '#777', key: 'μ', z: 2 });
  for (const f of Object.values(K.floors)) f.model = ['S', 'X', 'H'].flatMap((c, i) => [0, 1].map(j => ({ l: `ΕΠΙΠΕΔΟ_${j}`, c, rgb: '#555555', s: s(i + j) })));
  for (const o of Object.values(N.V.m.orofoi)) o.lista = { t: 'Λίστα', items: [{ a: 'Πρώτο', m: '1,00', st: 'ok', c: 'Εντάξει', l: 'dom', i: 0 }] };
  e.katopsi = JSON.stringify(K); e.elegxoi.nok = JSON.stringify(N);
  if (xoris3d) delete vasi[`montela/${PROEPILOGI}/index`];
  return vasi;
}
const lathi = s => s.konsola.filter(k => !/GPU stall|GL Driver|GPU-process/i.test(k));
const G = `document.querySelector('#g')`;

async function anoigma({ palio = false, query = '' }) {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: megaliKatopsi(), query, allagi: allagi(palio) });
  try {
    await s.perimene(query ? `document.body.classList.contains('prov-3d') && document.querySelector('#v3msg').hidden` : `!document.querySelector('#prov').hidden && ${G}.querySelector('path')`);
    const r = await s.trexe(`return { anagnoseis: __anagnoseis, trexe: __trexeMs, stoixeia: ${G}.querySelectorAll('*').length, makria: __makria.slice().sort((a, b) => b - a).slice(0, 5) };`);
    if (query) {   // άλλη επιλογή όσο η κάτοψη δεν υπάρχει, και μετά η κάτοψη
      await s.trexe(`document.querySelector('#slist button').click();`);
      await s.klik('#prov [data-p="katopsi"]');
      r.epilogi = await s.trexe(`return [...${G}.querySelectorAll('path.sel')].map(e => e.dataset.k + e.dataset.i);`);
      await s.trexe(`${G}.querySelectorAll('.sel').forEach(e => e.classList.remove('sel', 'selg'));`);
    }
    await s.perimene(`getComputedStyle(document.documentElement).getPropertyValue('--barh') === document.querySelector('.bar').offsetHeight + 'px'`, 'το ύψος της μπάρας');
    await s.perimene(`document.querySelector('.plate.k2').style.getPropertyValue('--k2h') === document.querySelector('#k2bar').offsetHeight + 'px'`, 'το ύψος των εργαλείων της κάτοψης');
    r.katopsi = (await s.trexe(`return ${G}.innerHTML;`));
    r.lathi = lathi(s);
    return r;
  } finally { await s.kleise(); }
}

test('άνοιγμα: καμία αναγκαστική διάταξη στο στήσιμο, η κάτοψη στήνεται όταν ζητηθεί', EPILOGES, async t => {
  const prin = await anoigma({ palio: true, query: '?provoli=3d' }), meta = await anoigma({ query: '?provoli=3d' }), katopsi = await anoigma({});
  for (const [o, r] of [['πριν, 3D', prin], ['μετά, 3D', meta], ['μετά, κάτοψη', katopsi]]) t.diagnostic(`${o}: στήσιμο ${r.trexe} ms, αναγνώσεις διάταξης ${r.anagnoseis.length} (${r.anagnoseis.reduce((a, x) => a + x[2], 0)} ms) ${JSON.stringify(r.anagnoseis.slice(0, 8))}, στοιχεία κάτοψης ${r.stoixeia}, μεγαλύτερες εργασίες ${r.makria}`);
  assert.ok(prin.anagnoseis.length > 0, 'ο μετρητής βλέπει τον παλιό τρόπο');
  assert.deepEqual(meta.anagnoseis, []); assert.deepEqual(katopsi.anagnoseis, []);
  assert.ok(prin.stoixeia > 0 && katopsi.stoixeia > 0); assert.equal(meta.stoixeia, 0, 'στο 3D η κάτοψη δεν στήθηκε');
  assert.equal(meta.katopsi, katopsi.katopsi, 'η κάτοψη που στήθηκε αργότερα είναι ίδια');
  assert.deepEqual(meta.epilogi, ['dom0'], 'η επιλογή που έγινε στο 3D φαίνεται στην κάτοψη');
  for (const r of [prin, meta, katopsi]) assert.deepEqual(r.lathi, []);
});

test('σύνδεσμος «3D» σε έργο χωρίς μοντέλο: η κάτοψη φαίνεται', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: megaliKatopsi({ xoris3d: true }), query: '?provoli=3d', allagi: allagi(false) });
  try {
    await s.perimene(`${G}.querySelector('path')`, 'η κάτοψη στήθηκε', 10_000);   // πριν από το όριο των 15''
    assert.equal(await s.trexe(`return document.body.classList.contains('prov-3d') || document.querySelector('#prov').hidden === false;`), false);
  } finally { await s.kleise(); }
});
