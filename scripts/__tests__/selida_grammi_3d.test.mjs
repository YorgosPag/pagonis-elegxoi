// Στην ΑΛΗΘΙΝΗ meleti.html (Chromium): τα εργαλεία του 3D είναι μία γραμμή στη βάση, με ένα πάνελ τη φορά, και καμία λειτουργία δεν
// χάθηκε. Η υποδοχή δεν έχει μοντέλο: τα Ρολά, Φύλλα και Έπιπλα στήνονται με το αληθινό kiniseis_ui.js και συνθετικό ελεγκτή (ADR-0007).
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { test } from 'node:test';
import { anoixeMeleti, EPILOGES, GRAMMI } from './selida_meleti_ypodoxi.mjs';

/** Τρεις ομάδες κίνησης με συνθετικό ελεγκτή· η θέση καθεμιάς γράφεται στο window.THESI. */
const KINISEIS = `const M = await import('/v3/kiniseis_ui.js'); window.THESI = {};
  for (const id of ['kinRola', 'kinFylla', 'kinEpipla']) { THESI[id] = 0;
    M.syndeseKinisi(document.getElementById(id), { pros: t => { THESI[id] = t; }, stoxos: () => THESI[id], metaXtisimo() {}, plithos: () => 2,
      choris: () => [{ orofos: 'Ο1', onoma: 'ΣΥΝΘΕΤΙΚΟ', logos: 'χωρίς άρθρωση' }] })(); }`;
/** εργαλείο → τα χειριστήρια που πρέπει να φαίνονται και να πιάνονται στο πάνελ του */
const kin = id => [...['0', '0.5', '1'].map(t => `#${id} [data-t="${t}"]`), `#${id} input`, `#${id} summary`];
const PANEL = {
  tomi: ['#cuth', '#cutv'], rola: kin('kinRola'), fylla: kin('kinFylla'), epipla: kin('kinEpipla'),
  opsi: ['#wvr', '#wv [data-d="Α"]', '#wv [data-d="Β"]', '#wv [data-d="Γ"]', '#wv [data-d="Δ"]', '#wvel', '#wvfit'], fos: ['#sunb', '#nightb'],
};
const ergaleio = id => `${GRAMMI} [data-ergaleio="${id}"]`;
const metra = s => s.trexe(`const k = [...document.querySelectorAll('${GRAMMI} button')].filter(b => b.getClientRects().length), g = document.querySelector('${GRAMMI}').getBoundingClientRect();
  const st = document.querySelector('#stage').getBoundingClientRect(), orato = e => e.checkVisibility({ visibilityProperty: true });
  // ό,τι φαίνεται κάτω στο 3D: η γραμμή και τα χειριστήρια πάνω από αυτήν
  const xeir = [...document.querySelectorAll('.v3-gonia-elegxon :is(button, input, select, summary)')].filter(e => orato(e) && !e.closest('details>ul'));
  const kartes = xeir.map(e => e.closest('#cut, #wv, #sun, .v3-ilios') ?? e).map(e => e.getBoundingClientRect());
  return { ypsos: g.height, vasi: Math.abs(st.bottom - g.bottom), seires: new Set(k.map(b => Math.round(b.getBoundingClientRect().top))).size,
    kentro: Math.abs((g.left + g.right) / 2 - (st.left + st.right) / 2), synolo: st.bottom - Math.min(g.top, ...kartes.map(r => r.top)), xeiristiria: xeir.length,
    anoixta: k.filter(b => b.dataset.ergaleio && b.getAttribute('aria-expanded') === 'true').map(b => b.dataset.ergaleio),
    tabs: k.filter(b => b.tabIndex === 0).length, onomata: k.filter(b => !(b.getAttribute('aria-label') ?? b.textContent).trim()).length, eikonidia: k.filter(b => b.dataset.ergaleio && !b.querySelector('svg')).length,
    mikra: k.filter(b => { const r = b.getBoundingClientRect(); return r.width < 43.5 || r.height < 43.5; }).map(b => b.textContent.trim()) };`);
const pliktro = async (s, key) => { for (const type of ['keyDown', 'keyUp']) await s.cdp('Input.dispatchKeyEvent', { type, key, code: key }); };
const estiasmeno = s => s.trexe(`return document.activeElement?.dataset.ergaleio ?? null;`);

for (const platos of [1500, 390]) {
  test(`3D μελέτης ${platos} px: μία γραμμή στη βάση, ένα πάνελ τη φορά, όλα τα χειριστήρια εκεί`, EPILOGES, async () => {
    const s = await anoixeMeleti(platos);
    const eikona = async n => { if (process.env.EIKONA) writeFileSync(`${process.env.EIKONA}_${platos}${n}.png`, await s.eikona()); };
    try {
      await s.perimene(`document.querySelector('${ergaleio('tomi')} .v3-eik')`, 'τα εργαλεία μπήκαν στη γραμμή με εικονίδιο');
      await s.trexe(KINISEIS);
      await s.perimene(`!document.querySelector('${ergaleio('epipla')}').hidden`, 'τα εργαλεία κίνησης φάνηκαν');
      await s.trexe(`document.querySelector('#stage').scrollIntoView({ block: 'end' });`);
      const kleisto = await metra(s);
      assert.ok(kleisto.ypsos <= 48 && kleisto.synolo <= 48.5 && kleisto.vasi < 1.5 && kleisto.kentro < 1.5, `μία χαμηλή γραμμή, κεντραρισμένη στη βάση: ${JSON.stringify(kleisto)}`);
      assert.deepEqual([kleisto.seires, kleisto.xeiristiria, kleisto.anoixta, kleisto.tabs, kleisto.onomata, kleisto.eikonidia], [1, 0, [], 1, 0, 0], JSON.stringify(kleisto));
      assert.equal(await s.trexe(`return document.querySelector('#hint').checkVisibility({ visibilityProperty: true });`), false, 'η οδηγία ποντικιού δεν πιάνει χώρο στο 3D');
      await eikona('');

      for (const [id, xeiristiria] of Object.entries(PANEL)) {
        await s.klik(ergaleio(id));
        const m = await metra(s);
        assert.deepEqual([m.anoixta, m.seires, m.xeiristiria > 0], [[id], 1, true], `${id}: ένα πάνελ τη φορά ${JSON.stringify(m)}`);
        assert.ok(m.synolo <= 110.5, `${id}: γραμμή και πάνελ ως 110 px, όχι ${m.synolo}`);
        const xamena = await s.trexe(`return ${JSON.stringify(xeiristiria)}.filter(q => { const e = document.querySelector(q); if (!e?.checkVisibility({ visibilityProperty: true })) return true;
          e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); const r = e.getBoundingClientRect(), u = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !(u && (e.contains(u) || u.contains(e))); });`);
        assert.deepEqual(xamena, [], `${id}: χειριστήρια που δεν φαίνονται ή δεν πιάνονται`);
        if (id === 'rola') await eikona('_panel');
      }

      // 0 / 50 / 100 %: δύο πατήματα, η τιμή μένει μετά το κλείσιμο και το εικονίδιο τη δείχνει
      for (const [id, omada] of [['rola', 'kinRola'], ['fylla', 'kinFylla'], ['epipla', 'kinEpipla']]) {
        await s.klik(ergaleio(id));
        const [x, y] = await s.trexe(`const e = document.querySelector('#${omada} [data-t="0.5"]'); e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2];`);
        await s.klikSe(x, y);
        await s.klik(ergaleio(id));
        assert.deepEqual(await s.trexe(`const b = document.querySelector('${ergaleio(id)}'); return [THESI.${omada}, b.hasAttribute('data-allagmeno'), b.getAttribute('aria-label').endsWith('αλλαγμένο'), b.getAttribute('aria-expanded')];`), [0.5, true, true, 'false'], id);
      }

      // πληκτρολόγιο: βέλη μέσα στη γραμμή, Enter ανοίγει, Esc κλείνει και η εστίαση μένει στο εικονίδιο
      await s.trexe(`document.querySelector('${ergaleio('tomi')}').focus();`);
      await pliktro(s, 'ArrowRight');
      assert.equal(await estiasmeno(s), 'rola');
      await pliktro(s, 'ArrowLeft');
      assert.equal(await estiasmeno(s), 'tomi');
      await s.trexe(`document.activeElement.click(); document.querySelector('#cuth').focus();`);
      assert.deepEqual((await metra(s)).anoixta, ['tomi']);
      await pliktro(s, 'Escape');
      assert.deepEqual([(await metra(s)).anoixta, await estiasmeno(s)], [[], 'tomi']);
      // και με το ×
      await s.klik(ergaleio('opsi'));
      await s.klik(`${GRAMMI} .v3-fylla-kleisimo`);
      assert.deepEqual([(await metra(s)).anoixta, await estiasmeno(s)], [[], 'opsi']);

      // «Θέματα»: χωρίς ανοιχτά θέματα μόνο το εικονίδιο, με ανοιχτά το πάνελ (στο κινητό είναι πάντα φύλλο)
      if (platos >= 768) {
        const themata = n => s.trexe(`let t = document.querySelector('.meleti-v3-themata');
          if (!t) { t = document.createElement('section'); t.className = 'meleti-v3-themata'; t.textContent = 'Θέματα'; document.querySelector('.meleti-v3').append(t); }
          t.dataset.anoixta = '${n}'; await new Promise(r => setTimeout(r, 50));
          return [t, document.querySelector('${GRAMMI} [data-fyllo="themata"]')].map(e => e.getClientRects().length > 0);`);
        assert.deepEqual(await themata(0), [false, true]);
        await s.klik(`${GRAMMI} [data-fyllo="themata"]`);
        assert.deepEqual(await themata(0), [true, true], 'το εικονίδιο ανοίγει το πάνελ');
        await s.klik(`${GRAMMI} [data-fyllo="themata"]`);
        assert.deepEqual(await themata(2), [true, false]);
      }

      await s.cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
      await s.perimene(`matchMedia('(pointer: coarse)').matches`, 'οθόνη αφής');
      await s.klik(ergaleio('rola'));
      const afi = await metra(s);
      assert.deepEqual([afi.mikra, afi.seires, afi.ypsos <= 48, afi.synolo <= 110.5], [[], 1, true, true], `αφή: ${JSON.stringify(afi)}`);

      // στην κάτοψη τα χειριστήρια και η οδηγία γυρίζουν στη σελίδα
      await s.klik('.views #v2');
      assert.deepEqual(await s.trexe(`return ['#ctl3', '#hint'].map(q => document.querySelector(q).parentElement.id);`), ['stage', 'stage']);
    } finally { await s.kleise(); }
  });
}
