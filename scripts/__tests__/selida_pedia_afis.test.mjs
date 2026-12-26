// ΣΧΕΔ-ΕΝΙΑΙΟ-24 (ADR-0017): στις ΑΛΗΘΙΝΕΣ σελίδες, σε κινητό με αφή, κάθε πεδίο έχει γράμματα ≥ 16 px (αλλιώς το Safari του iPhone
// μεγεθύνει μόνο του τη σελίδα) και, όταν φαίνεται, ύψος ≥ 44 px· με ποντίκι μένει όπως ήταν.
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida } from './selida_chromium.mjs';
import { anoixeMeleti, EPILOGES } from './selida_meleti_ypodoxi.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
async function anoixeElegxous() {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi(), platos: 390, ypsos: 844 });
  try {
    await s.perimene(`document.querySelector('.v3bar .k-perissotera')`, 'η γραμμή εργαλείων συνδέθηκε');
    await s.klik('[data-p="3d"]');
    await s.perimene(`!document.querySelector('#v3p').hidden && document.querySelector('#v3msg').hidden && document.querySelector('.v3-exagogi')`);
    return s;
  } catch (e) { await s.kleise(); throw e; }
}
// Και τα κρυφά: το μέγεθος των γραμμάτων ισχύει και πριν ανοίξει το πάνελ τους.
const metra = s => s.trexe(`const p = [...document.querySelectorAll('input, select, textarea')].filter(b => !['checkbox', 'radio', 'range', 'file', 'color', 'hidden'].includes(b.type));
  const onoma = b => b.id || b.getAttribute('aria-label') || b.className, px = b => parseFloat(getComputedStyle(b).fontSize);
  return { plithos: p.length, mikra: p.filter(b => px(b) < 16).map(b => onoma(b) + ' ' + px(b)),
    xamila: p.filter(b => b.checkVisibility({ visibilityProperty: true }) && b.getBoundingClientRect().height < 43.5).map(onoma),
    kylisi: document.documentElement.scrollWidth - document.documentElement.clientWidth };`);

for (const [selida, anoixe, elaxista] of [['ελέγχων', anoixeElegxous, 20], ['μελέτης', () => anoixeMeleti(390), 4]]) {
  test(`σελίδα ${selida} 390 px: πεδία με γράμματα ≥ 16 px στην αφή· με ποντίκι ίδια με πριν`, EPILOGES, async () => {
    const s = await anoixe();
    try {
      await s.perimene(`document.querySelectorAll('input:not([type=checkbox]), select, textarea').length >= ${elaxista}`, 'τα πεδία μπήκαν');
      const prin = await metra(s);
      assert.ok(prin.mikra.length > 0, 'με ποντίκι μένουν μικρά');
      await s.cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
      await s.perimene(`matchMedia('(pointer: coarse)').matches`, 'οθόνη αφής');
      const m = await metra(s);
      assert.ok(m.plithos >= elaxista, `πεδία: ${m.plithos}`);
      assert.deepEqual({ mikra: m.mikra, xamila: m.xamila }, { mikra: [], xamila: [] });
      assert.ok(m.kylisi <= Math.max(0, prin.kylisi), `οριζόντια κύλιση ${prin.kylisi} → ${m.kylisi} px`);
    } finally { await s.kleise(); }
  });
}
