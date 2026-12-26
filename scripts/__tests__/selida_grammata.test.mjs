// ΣΧΕΔ-ΕΝΙΑΙΟ-37 (ADR-0020, σημείο 1), στις αληθινές σελίδες: τέσσερα μεγέθη, δύο βάρη, δικά μας αρχεία γραμμάτων, τίποτα κομμένο.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { anoixeMeleti } from './selida_meleti_ypodoxi.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 120_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };

test('τα αρχεία γραμμάτων: WOFF2 στο public/grammata με την άδειά τους, όσα δηλώνει το koino.css· καμία σελίδα δεν ζητά από τη Google', () => {
  const css = readFileSync(`${PUBLIC}/koino.css`, 'utf8');
  const dilomena = [...css.matchAll(/@font-face\{[^}]*url\(grammata\/([\w-]+\.woff2)\)[^}]*font-display:swap/g)].map(m => m[1]).sort();
  assert.deepEqual(readdirSync(`${PUBLIC}/grammata`).sort(), ['OFL.txt', ...dilomena]);
  assert.equal(dilomena.length, 4);
  for (const f of dilomena) assert.equal(readFileSync(`${PUBLIC}/grammata/${f}`).toString('latin1', 0, 4), 'wOF2', f);
  assert.match(readFileSync(`${PUBLIC}/grammata/OFL.txt`, 'utf8'), /SIL OPEN FONT LICENSE Version 1\.1/);
  for (const f of readdirSync(PUBLIC).filter(x => /\.(html|css|js)$/.test(x))) {
    assert.doesNotMatch(readFileSync(`${PUBLIC}/${f}`, 'utf8'), /fonts\.(googleapis|gstatic)\.com/, f);
  }
});

/** Μέγεθος, βάρος και οικογένεια κάθε στοιχείου με δικό του κείμενο (και των κλειστών μενού)· εκτός: σχέδια SVG και καμβάς. */
const METRISI = `
  await document.fonts.ready;
  const lathi = new Set(), komena = [];
  for (const e of document.querySelectorAll('body *')) {
    if (e.closest('svg,script,style,noscript,option')) continue;
    const pedio = /^(SELECT|TEXTAREA)$/.test(e.tagName) || (e.tagName === 'INPUT' && !/^(range|checkbox|radio|file|color)$/.test(e.type));
    if (!pedio && ![...e.childNodes].some(n => n.nodeType === 3 && n.data.trim())) continue;
    const c = getComputedStyle(e), px = parseFloat(c.fontSize), poio = (e.id ? '#' + e.id : e.tagName + '.' + e.className) + ' ';
    if (px === 0) continue; // στο κινητό μένει μόνο το εικονίδιο
    if (![12, 14, 16, 17].includes(px) && !(px === 15 && e.matches('.k-kelyfos-onoma'))) lathi.add(poio + c.fontSize);
    if (!['400', '600'].includes(c.fontWeight)) lathi.add(poio + 'βάρος ' + c.fontWeight);
    if (!/^("?Inter|ui-monospace)/.test(c.fontFamily)) lathi.add(poio + c.fontFamily);
    if (!pedio && e.checkVisibility() && e.clientWidth > 1 && /hidden|clip/.test(c.overflowX) && e.scrollWidth > e.clientWidth + 1) komena.push(poio + e.textContent.trim().slice(0, 40));
  }
  return { lathi: [...lathi], komena, plataini: document.documentElement.scrollWidth > innerWidth,
    fortomena: [...document.fonts].filter(f => f.status === 'loaded').length, ellinika: document.fonts.check('600 14px Inter', 'Έλεγχοι'),
    xena: performance.getEntriesByType('resource').map(r => r.name).filter(n => /fonts\\.|woff/.test(n) && !n.startsWith(location.origin + '/grammata/')) };`;

for (const platos of [1400, 390]) {
  for (const [onoma, anoixe, etoimo] of [
    ['Κάτοψη', () => anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi({ klasi: true }), platos }), '#layers .k-ep-k'],
    ['3D', () => anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi({ klasi: true }), platos, query: '?provoli=3d' }), '#v3layers .k-ep-k'],
    ['μελέτη', () => anoixeMeleti(platos), '#layers .k-ep-k'],
  ]) {
    test(`${platos} px, ${onoma}: 12 / 14 / 16 / 17 px, βάρη 400 / 600, Inter από τη δική μας σελίδα, τίποτα κομμένο`, EPILOGES, async () => {
      const s = await anoixe();
      try {
        await s.perimene(`document.querySelector('${etoimo}')`, 'η προβολή: ' + onoma);
        const r = await s.trexe(METRISI);
        assert.deepEqual(r.lathi, []);
        assert.deepEqual(r.komena, []);
        assert.equal(r.plataini, false, 'η σελίδα δεν κυλά οριζόντια');
        assert.ok(r.fortomena >= 2 && r.ellinika, 'φορτώθηκαν ελληνικά και λατινικά');
        assert.deepEqual(r.xena, []);
      } finally { await s.kleise(); }
    });
  }
}
