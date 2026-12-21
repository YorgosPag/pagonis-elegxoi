// PDF του κελύφους σε Chromium, πάνω στην αληθινή σελίδα ελέγχων: η αναφορά (κεφαλίδα + σύνοψη από τον πίνακα ελέγχων)
// φαίνεται μόνο στο χαρτί, κανένα κουμπί / μενού / μπάρα δεν τυπώνεται, το 3D μπαίνει ως εικόνα, η σελίδα είναι A4.
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 180_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const allagi = (p, k) => (p === '/index.html' ? k.replace('</head>', '<link rel="stylesheet" href="ektyposi.css"></head>') : k);

test('αναφορά A4: κεφαλίδα + σύνοψη, χωρίς χειρισμούς, 3D ως εικόνα· μετά την εκτύπωση η σελίδα ξανά όπως ήταν', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi(), allagi });
  try {
    await s.perimene(`document.querySelector('#ovt table')`);
    const prin = await s.trexe(`
      const { ektyposi, synopsiApoPinaka } = await import('./ektyposi.js');
      // ένας καμβάς στην προβολή, όπως το 3D (το WebGL δεν τυπώνεται: μπαίνει εικόνα στη θέση του)
      const c = document.createElement('canvas'); c.width = 40; c.height = 20; c.id = 'dokimi3d'; document.querySelector('.plate').append(c);
      window.__t = ektyposi(document, { onoma: 'Δοκιμή', ekdosi: 'Έκδοση 45.0.0', titlos: 'Αναφορά ελέγχων', anoixe: ['#ovd'],
        elegxoi: () => synopsiApoPinaka(document.getElementById('ovt')), kamvas: c, stigmiotypo: () => c.toDataURL('image/png'),
        tora: () => new Date(2026, 11, 21, 9, 5) });
      return { ovd: document.getElementById('ovd').open, elegxoi: synopsiApoPinaka(document.getElementById('ovt')) };`);
    assert.ok(prin.elegxoi.length >= 1, JSON.stringify(prin.elegxoi));
    assert.ok(prin.elegxoi.every(e => e.katastaseis.length >= 3), 'οικόπεδο + 2 όροφοι ανά έλεγχο');

    // οθόνη: τίποτα δεν φαίνεται από την αναφορά
    await s.trexe('window.__t.proetoimase(); return true;');
    assert.equal(await s.trexe(`return getComputedStyle(document.querySelector('.k-typ')).display;`), 'none');

    await s.cdp('Emulation.setEmulatedMedia', { media: 'print' });
    const r = await s.trexe(`
      const fanero = e => e && getComputedStyle(e).display !== 'none' && e.getClientRects().length > 0;
      const typ = document.querySelector('.k-typ');
      const koumpia = [...document.querySelectorAll('button')].filter(b => !b.closest('table') && fanero(b)).map(b => b.id || b.textContent.trim().slice(0, 20));
      return { typ: fanero(typ), meta: typ.querySelector('.k-typ-meta').textContent, ergo: typ.querySelector('.k-typ-ergo').textContent,
        grammes: typ.querySelectorAll('.k-typ-synopsi tbody tr').length, synolo: typ.querySelector('.k-typ-synolo th').textContent,
        kefalides: [...typ.querySelectorAll('.k-typ-synopsi thead th')].map(t => t.textContent),
        koumpia, bar: fanero(document.querySelector('.bar')), pedia: [...document.querySelectorAll('input')].some(fanero),
        kamvas: fanero(document.getElementById('dokimi3d')), eikona: fanero(document.querySelector('.k-typ-3d')),
        eikonaMeta: document.querySelector('.k-typ-3d')?.previousElementSibling?.id, ovd: document.getElementById('ovd').open,
        katastaseis: [...document.querySelectorAll('#ovt td > button')].filter(fanero).length };`);
    assert.equal(r.typ, true);
    assert.equal(r.meta, '21/12/2026 09:05 · Έκδοση 45.0.0');
    assert.equal(r.ergo, 'Δοκιμή');
    assert.equal(r.grammes, prin.elegxoi.length + 1, 'μία γραμμή ανά έλεγχο + σύνολο');
    assert.equal(r.synolo, 'Σύνολο');
    assert.deepEqual(r.kefalides, ['Έλεγχος', '✗ Δεν περνά', '! Προσοχή', '✓ Εντάξει', 'i Πληροφορία', '– Χωρίς στοιχεία']);
    assert.deepEqual(r.koumpia, [], 'κανένα κουμπί στο χαρτί');
    assert.equal(r.bar, false);
    assert.equal(r.pedia, false);
    assert.deepEqual([r.kamvas, r.eikona, r.eikonaMeta], [false, true, 'dokimi3d'], 'το 3D ως εικόνα, στη θέση του καμβά');
    assert.equal(r.ovd, true, 'ο πίνακας ελέγχων ανοίγει για το χαρτί');
    assert.ok(r.katastaseis > 0, 'οι καταστάσεις του πίνακα μένουν ως κείμενο');

    // A4: 595 × 842 pt (210 × 297 mm)
    const pdf = Buffer.from((await s.cdp('Page.printToPDF', { preferCSSPageSize: true, printBackground: true })).data, 'base64').toString('latin1');
    const mb = /\/MediaBox\s*\[\s*0 0 ([\d.]+) ([\d.]+)\s*\]/.exec(pdf);
    assert.ok(mb, 'MediaBox');
    assert.ok(Math.abs(Number(mb[1]) - 595.28) < 1 && Math.abs(Number(mb[2]) - 841.89) < 1, `${mb[1]} × ${mb[2]}`);

    // μετά: η αναφορά φεύγει, το #ovd ξανά όπως ήταν
    await s.cdp('Emulation.setEmulatedMedia', { media: '' });
    const meta = await s.trexe(`window.__t.katharise(); return { typ: !!document.querySelector('.k-typ'), eikona: !!document.querySelector('.k-typ-3d'), ovd: document.getElementById('ovd').open };`);
    assert.deepEqual(meta, { typ: false, eikona: false, ovd: prin.ovd });
    assert.deepEqual(s.konsola.filter(k => !/GPU stall|GL Driver|GPU-process/i.test(k)), []);
  } finally { await s.kleise(); }
});
