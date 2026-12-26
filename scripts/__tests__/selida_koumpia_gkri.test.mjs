// ΣΧΕΔ-ΕΝΙΑΙΟ-25 (ADR-0017, σημείο 1): στην ΑΛΗΘΙΝΗ σελίδα ελέγχων κανένα κουμπί που φτιάχνουν τα modules δεν μένει με το γκρι
// ντύσιμο του browser. Όσα γράφονται μέσα στο index.html ανήκουν στο ADR-0020 και λείπουν από εδώ.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const skip = vresChromium() ? false : 'δεν βρέθηκε Chromium· ορίστε CHROME_BIN';
const KOUMPIA = ['#v3-etiketes-k', '#v3-paleta-k', '.v3-exagogi-epilogi', '.v3-syzitisi-apostoli'];

test('σελίδα ελέγχων: ετικέτες, παλέτα, επιλογές εξαγωγής και «Αποστολή» με τη μορφή του koino.css', { skip, timeout: 120_000 }, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi(), platos: 1500, ypsos: 900 });
  try {
    await s.perimene(`document.querySelector('#v3-paleta-k .v3-eik')`, 'η γραμμή εργαλείων συνδέθηκε');
    await s.klik('[data-p="3d"]');
    await s.perimene(`document.querySelector('#v3msg').hidden && document.querySelector('.v3-exagogi-epilogi') && document.querySelector('.v3-syzitisi-apostoli')`);
    const m = await s.trexe(`const d = document.createElement('button'); document.body.append(d);
      const morfi = b => { const c = getComputedStyle(b); return [c.backgroundColor, c.borderTopStyle, c.borderTopColor].join(' '); }, browser = morfi(d); d.remove();
      return ${JSON.stringify(KOUMPIA)}.map(sel => { const k = [...document.querySelectorAll(sel)];
        return [sel, k.length > 0, k.filter(b => morfi(b) === browser || getComputedStyle(b).borderTopLeftRadius === '0px').length]; });`);
    assert.deepEqual(m, KOUMPIA.map(sel => [sel, true, 0]), '[κουμπί, υπάρχει, πόσα γκρι]');
    const [e, p] = await s.trexe(`return ['#v3-etiketes-k', '#v3-paleta-k'].map(q => { const r = document.querySelector(q).getBoundingClientRect(); return { pano: r.top, ypsos: r.height, apo: r.left, eos: r.right }; });`);
    assert.ok(Math.abs(e.ypsos - p.ypsos) < 1 && Math.abs(e.pano - p.pano) < 1 && p.apo - e.eos >= 3, `ίδιο ύψος, ίδια σειρά, κενό: ${JSON.stringify([e, p])}`);
    // Ο τίτλος του ορόφου στο 3D φαίνεται ολόκληρος: η γραμμή «Επιλογή» ξεκινά κάτω από αυτόν.
    const keno = await s.trexe(`return document.querySelector('.v3-grammi-epilogis').getBoundingClientRect().top - document.querySelector('#v3name').getBoundingClientRect().bottom;`);
    assert.ok(keno >= 0, `η γραμμή «Επιλογή» σκεπάζει τον τίτλο κατά ${-keno} px`);
    await s.klik('.v3-exagogi');
    await s.perimene(`!document.querySelector('.v3-exagogi-menou').hidden`, 'το μενού εξαγωγής άνοιξε');
    if (process.env.EIKONA) writeFileSync(process.env.EIKONA, await s.eikona());
  } finally { await s.kleise(); }
});
