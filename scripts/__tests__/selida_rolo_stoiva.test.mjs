// Στοίβα παραμετρικού ρολού στην ΑΛΗΘΙΝΗ σελίδα, σε Chromium: συνθετικό ρολό στο 0, 50 και 100 % με τα κουμπιά «Ρολά».
// Ελέγχονται τα αντίτυπα, τα εικονοστοιχεία, οι ακμές και η τομή: τίποτα δεν μένει στη θέση της κλειστής κουρτίνας.
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, klasiko3D, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 120_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;") : k);

/** Η στοίβα, η χαμηλότερη ακμή της και τα κομμένα στοιχεία του ορόφου 1 + τα εικονοστοιχεία που αλλάζουν αν κρυφτεί. */
const VOITHOI = `
  window.__rec = () => __v3.eswteriko.FL.get('1');
  window.__stoiva = () => __rec().meshes.find(o => o.isInstancedMesh);
  window.__id = () => { const g = __stoiva().geometry; return Math.round((g.getAttribute('fid') || g.getAttribute('_feature_id_0')).getX(0)); };
  window.__akmi = () => { const a = __rec().akmes.geometry, p = a.getAttribute('position').array, f = a.getAttribute('fid').array, id = __id();
    let y = null; for (let i = 0; i < f.length; i++) if (Math.round(f[i]) === id && (y === null || p[3 * i + 1] < y)) y = p[3 * i + 1]; return y; };
  window.__eikona = () => new Promise(ok => { __v3.sxediase(); requestAnimationFrame(() => requestAnimationFrame(() => {
    const gl = __v3.eswteriko.renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, b = new Uint8Array(w * h * 4);
    __v3.sxediase(); requestAnimationFrame(() => { gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b); ok(b); }); })); });
  window.__pixel = async () => { const s = __stoiva(), a = await __eikona(); s.visible = false; const b = await __eikona(); s.visible = true; __v3.sxediase();
    let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 12) n++; return n; };`;

test('ρολό με παραμέτρους: στοίβα στο 0, 50 και 100 %, με ακμές και τομή στη θέση της', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi({ rolo: 'stoiva' }), query: '?provoli=3d', allagi });
  try {
    await s.perimene(`window.__v3 && document.querySelector('#v3msg').hidden && __v3.stoixeia('1').length`);
    await klasiko3D(s);
    await s.trexe('return __v3.omalaEtoima();');
    await s.trexe(VOITHOI);
    await s.perimene(`!document.querySelector('#kinRola').hidden && __stoiva() && __rec().akmes`, 'στοίβα, ακμές και κουμπιά «Ρολά»');
    // Οριζόντια τομή του ορόφου (+1,00): περνά από την κλειστή κουρτίνα (0,20–2,20), όχι από τη μισάνοιχτη (1,20–2,20).
    await s.trexe('__v3.tomi.orise({ orizontia: true, ypsos: null });');
    const thesi = async (t, plithos, komeno) => {
      await s.klik(`#kinRola [data-t="${t}"]`);
      // Ακμές και τομή ανανεώνονται όταν ηρεμήσει η εικόνα: περιμένουμε την κατάσταση, όχι χρόνο.
      await s.perimene(`__stoiva().count === ${plithos} && __rec().gemisma.kommenaOla.has(__id()) === ${komeno}
        && (${plithos} ? Math.abs(__akmi() - (2.2 - ${plithos} * 0.1)) < 0.001 : __akmi() === null)`, `ρολό στο ${t}: αντίτυπα, ακμές, τομή`)
        .catch(async e => { e.message += ` · βρέθηκαν ${JSON.stringify(await s.trexe('return { plithos: __stoiva().count, akmi: __akmi(), komeno: __rec().gemisma.kommenaOla.has(__id()) };'))}`; throw e; });
    };
    await thesi(0, 20, true);
    await thesi('0.5', 10, false);
    await thesi(1, 0, false);
    await thesi(0, 20, true);
    // Εικόνα χωρίς τομή: μισό ρολό δείχνει λιγότερα, ανοιχτό τίποτα.
    // Σε αργή μηχανή η προσαρμογή επιδόσεων (apodosi.js) σβήνει τις ακμές στα συνεχόμενα καρέ: θα έπεφτε ανάμεσα στις δύο λήψεις.
    await s.trexe('__v3.apodosi.prosarmogi(false);');
    await s.trexe('__v3.tomi.orise({ orizontia: false });'); await s.trexe('__v3.kamera.iso();');
    await new Promise(r => setTimeout(r, 1200));
    const n = {};
    for (const [t, plithos] of [['0', 20], ['0.5', 10], ['1', 0]]) {
      await s.klik(`#kinRola [data-t="${t}"]`);
      // Και οι ακμές στη θέση τους: αλλιώς η ανανέωσή τους θα έπεφτε ανάμεσα στις δύο λήψεις.
      await s.perimene(`__stoiva().count === ${plithos} && (${plithos} ? Math.abs(__akmi() - (2.2 - ${plithos} * 0.1)) < 0.001 : __akmi() === null)`, `εικόνα στο ${t}: ακμές στη θέση τους`);
      n[t] = await s.trexe('return await __pixel();');
    }
    assert.ok(n['0'] > n['0.5'] && n['0.5'] > 0, `εικονοστοιχεία: ${JSON.stringify(n)}`);
    assert.equal(n['1'], 0, 'ανοιχτό: η στοίβα δεν ζωγραφίζει τίποτα');
  } finally { await s.kleise(); }
});
