// ΣΧΕΔ-ΕΝΙΑΙΟ-22 (ADR-0017, WCAG 2.5.5): στις ΑΛΗΘΙΝΕΣ σελίδες, σε κινητό με αφή, τα κουμπιά των modules και του μητρώου είναι ≥ 44 × 44 px
// και δεν πέφτουν το ένα πάνω στο άλλο· με ποντίκι μένουν όπως ήταν.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida } from './selida_chromium.mjs';
import { anoixeMeleti, EPILOGES } from './selida_meleti_ypodoxi.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
// Όσα κουμπιά ντύνουν τα modules. Έξω: ό,τι ντύνει μόνη της η σελίδα και τα μενού «Επίπεδα» / «Στρώσεις» (ADR-0019).
const KOUMPIA = '[data-entoli], .k-btn, .k-menou-koumpi, .k-seg-epilogi, .k-kelyfos-logariasmos, .v3-ea button, [aria-label="Επιλογή στο 3D"] :is(button, select)';

async function anoixeElegxous() {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi(), platos: 390, ypsos: 844 });
  try {
    await s.perimene(`document.querySelector('.v3bar .k-perissotera')`, 'η γραμμή εργαλείων συνδέθηκε');
    await s.klik('[data-p="3d"]');
    await s.perimene(`!document.querySelector('#v3p').hidden && document.querySelector('#v3msg').hidden && document.querySelector('.v3-exagogi')`);
    return s;
  } catch (e) { await s.kleise(); throw e; }
}
const metra = s => s.trexe(`const k = [...document.querySelectorAll(${JSON.stringify(KOUMPIA)})].filter(b => b.checkVisibility({ visibilityProperty: true, opacityProperty: true }));
  const onoma = b => b.id || b.getAttribute('aria-label') || b.textContent.trim() || b.className, r = k.map(b => b.getBoundingClientRect());
  const pano = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
  return { plithos: k.length, mikra: k.filter((b, i) => r[i].width < 43.5 || r[i].height < 43.5).map(onoma),
    epikalypsi: k.flatMap((a, i) => k.slice(i + 1).filter((b, j) => !a.contains(b) && !b.contains(a) && pano(r[i], r[i + 1 + j])).map(b => onoma(a) + ' / ' + onoma(b))),
    kathetaGrammis: (g => g ? g.scrollHeight - g.clientHeight : 0)(document.querySelector('.v3-fylla-grammi')),
    kylisi: document.documentElement.scrollWidth - document.documentElement.clientWidth };`);

for (const [selida, anoixe, dokimi] of [['ελέγχων', anoixeElegxous, '.v3-exagogi'], ['μελέτης', () => anoixeMeleti(390), '.v3-ea-piso']]) {
  test(`σελίδα ${selida} 390 px: κουμπιά ≥ 44 px στην αφή, χωρίς επικάλυψη· με ποντίκι ίδια με πριν`, EPILOGES, async () => {
    const s = await anoixe();
    try {
      await s.perimene(`document.querySelector('[data-entoli] .v3-eik') && document.querySelector('${dokimi}')`, 'τα κουμπιά στολίστηκαν');
      const ypsos = () => s.trexe(`return document.querySelector('${dokimi}').getBoundingClientRect().height;`);
      const prin = await metra(s);
      assert.ok(await ypsos() < 44, 'με ποντίκι μικρότερο');
      await s.cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
      await s.perimene(`matchMedia('(pointer: coarse)').matches`, 'οθόνη αφής');
      const m = await metra(s);
      if (process.env.EIKONA) writeFileSync(`${process.env.EIKONA}_${selida}.png`, await s.eikona());
      assert.ok(m.plithos > 8, `κουμπιά: ${m.plithos}`);
      assert.deepEqual({ mikra: m.mikra, epikalypsi: m.epikalypsi }, { mikra: [], epikalypsi: [] });
      assert.equal(m.kathetaGrammis, 0, 'η κάτω γραμμή του 3D χωρίς κάθετη κύλιση');
      assert.ok(m.kylisi <= Math.max(0, prin.kylisi), `οριζόντια κύλιση ${prin.kylisi} → ${m.kylisi} px`);
    } finally { await s.kleise(); }
  });
}
