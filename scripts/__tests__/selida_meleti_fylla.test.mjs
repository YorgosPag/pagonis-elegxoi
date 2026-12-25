// Τα φύλλα στην ΑΛΗΘΙΝΗ meleti.html (Chromium): με το 3D του IFC το κουμπί «Άνοιγμα φύλλων» (#opn) δεν φαίνεται και η ομάδα
// «Φύλλα» (#kinFylla) δέχεται τον ελεγκτή του kiniseis_ui.js με «Ποια» και «Λειτουργία». Χωρίς το 3D του IFC το #opn μένει.
// Η υποδοχή δεν έχει μοντέλο IFC: ο ελεγκτής είναι συνθετικός (ADR-0007).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { anoixeMeleti, EPILOGES } from './selida_meleti_ypodoxi.mjs';

const orato = sel => `(() => { const e = document.querySelector('${sel}'); return !!e && getComputedStyle(e).display !== 'none'; })()`;

test('μελέτη με 3D του IFC: #opn κρυφό, μία ομάδα «Πόρτες και παράθυρα» με Ποια / Λειτουργία που φτάνει στον ελεγκτή', EPILOGES, async () => {
  const s = await anoixeMeleti(1200);
  try {
    assert.equal(await s.trexe(`return ${orato('#opn')};`), false, 'το #opn δεν φαίνεται με το 3D του IFC');
    assert.equal(await s.trexe(`return document.querySelectorAll('#kinFylla').length;`), 1);
    await s.perimene(`document.querySelector('.v3-fylla-grammi [data-ergaleio="kinisi"]')`, 'η γραμμή εργαλείων');
    const r = await s.trexe(`const M = await import('/v3/kiniseis_ui.js');
      window.PROS = [];
      const el = document.getElementById('kinFylla');
      document.getElementById('cut').hidden = false;
      let leit = 'ANOIGMA';
      M.syndeseFylla(el, {
        pros: (t, o) => window.PROS.push([t, o?.filtro ? 'filtro' : null]), stoxos: () => 0, metaXtisimo() {}, plithos: () => 2, choris: () => [],
        exeiKyria: () => false, exeiAnaklisi: () => true, leitourgia: () => leit, allaxeLeitourgia: v => { leit = v; },
      }, { epilegmena: () => [{ gid: 'G1' }], filtroEpilegmenon: () => () => true })();
      await new Promise(r => setTimeout(r, 50));
      document.querySelector('.v3-fylla-grammi [data-ergaleio="kinisi"]').click();   // η ομάδα είναι στο πλαίσιο «Κίνηση» της γραμμής εργαλείων
      const sel = [...el.querySelectorAll('select')];
      return { sel: sel.map(x => [...x.options].filter(o => !o.hidden).map(o => o.value)), orato: ${orato('#kinFylla')} };`);
    assert.deepEqual(r.sel, [['ola', 'epilegmena'], ['ANOIGMA', 'ANAKLISI']], 'Ποια: Όλα / Επιλεγμένα (Κύριο κρυφό), Λειτουργία');
    assert.equal(r.orato, true, 'η ομάδα φαίνεται');
    await s.trexe(`const el = document.getElementById('kinFylla'), p = el.querySelector('select');
      p.value = 'epilegmena'; p.dispatchEvent(new Event('change'));
      el.querySelector('[data-t="1"]').click(); return true;`);
    const pros = await s.trexe('return window.PROS;');
    assert.deepEqual(pros.at(-1), [1, 'filtro'], 'το «Επιλεγμένα» φτάνει ως φίλτρο στον ελεγκτή');
  } finally { await s.kleise(); }
});

test('μελέτη χωρίς 3D του IFC: το #opn μένει όπως πριν', EPILOGES, async () => {
  const s = await anoixeMeleti(1200);
  try {
    await s.trexe(`window.MELETI3D = null; return true;`);
    await s.trexe(`document.getElementById('v2').click(); return true;`);
    await s.trexe(`try { document.getElementById('v3').click(); } catch (_) {} return true;`);
    assert.equal(await s.trexe(`return document.getElementById('opn').hidden;`), false, 'χωρίς v3 το #opn δεν κρύβεται');
    assert.equal(await s.trexe(`return document.getElementById('cut').hidden;`), false, 'το #cut του 3D φαίνεται');
  } finally { await s.kleise(); }
});
