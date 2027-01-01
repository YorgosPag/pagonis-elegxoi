// Στην ΑΛΗΘΙΝΗ σελίδα ελέγχων (Chromium): τα χειριστήρια του 3D είναι στην ίδια γραμμή εικονιδίων με τη μελέτη και καθένα ανοίγει ένα
// μικρό πλαίσιο. Με κλειστά πλαίσια πάνω στο μοντέλο μένουν μόνο κύβος και άξονες· στους 390 px και το πλαίσιο της επιλογής είναι
// στη γραμμή. Οι κινήσεις στήνονται με το αληθινό module και συνθετικά δεδομένα: το ψεύτικο κτίριο δεν έχει ρολά.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { ORIA } from '../../public/v3/grammi_3d.js';
import { ERGALEIA_ELEGXON, SEIRES_KINISIS } from '../../public/v3/grammi_elegxon.js';
import { MITROO } from '../../public/v3/mitroo_entolon.js';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 180_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const GRAMMI = '#v3p .v3-fylla-grammi', eik = id => `${GRAMMI} [data-ergaleio="${id}"]`, EPILOGI = `${GRAMMI} [data-fyllo="epilogi"]`;
const PLAISIA = {
  kamera: ['#v3top', '#v3iso', '#v3fit'],
  kinisi: ['kinRola', 'kinEpipla', 'kinFylla'].flatMap(id => [...['0', '0.5', '1'].map(t => `#${id} [data-t="${t}"]`), `#${id} input`, `#${id} summary`]),
  fos: ['.v3-ilios button'], xartis: ['.v3-xartis-kamvas'], voitheia: ['.v3-grammi-voitheia dl'],
};
const STISE = `const K = await import('/v3/kiniseis_ui.js'); window.THESI = {};
  for (const id of ['kinRola', 'kinEpipla', 'kinFylla']) { THESI[id] = 0;
    K.syndeseKinisi(document.getElementById(id), { pros: t => { THESI[id] = t; }, stoxos: () => THESI[id], metaXtisimo() {}, plithos: () => 2,
      choris: () => Array.from({ length: 12 }, (_, i) => ({ orofos: 'Ο1', onoma: 'ΣΥΝΘΕΤΙΚΟ ' + i, logos: 'χωρίς άρθρωση' })) })(); }`;
const orato = `const orato = e => e.checkVisibility({ visibilityProperty: true }) && e.getClientRects().length > 0;`;
const metra = s => s.trexe(`${orato} const c = document.querySelector('#v3p .v3c'), g = document.querySelector('${GRAMMI}'), R = e => e.getBoundingClientRect(), st = R(c), gr = R(g);
  const k = [...g.children].filter(orato), an = k.filter(b => b.getAttribute('aria-expanded') === 'true'), d = c.dataset;
  const pl = d.ergaleio ? c.querySelector('.v3-gonia-elegxon') : d.fyllo === 'epilogi' ? document.getElementById(g.querySelector('[data-fyllo="epilogi"]').getAttribute('aria-controls')) : null, p = pl && R(pl);
  return { seires: new Set(k.map(b => Math.round((R(b).top + R(b).bottom) / 2))).size, ypsos: gr.height, vasi: Math.abs(st.bottom - gr.bottom),
    anoixta: an.map(b => b.dataset.ergaleio ?? b.dataset.fyllo), tabs: k.filter(b => b.tabIndex === 0).length, mikra: k.filter(b => R(b).width < 43.5 || R(b).height < 43.5).length,
    xorisOnoma: k.filter(b => !(b.getAttribute('aria-label') ?? '').trim() || !b.querySelector('svg')).map(b => b.outerHTML.slice(0, 120)),
    panoStoModelo: [...c.querySelectorAll('button, input, select, textarea, summary, a[href]')].filter(e => orato(e) && !g.contains(e)).map(e => e.id || e.className || e.textContent),
    plaisio: p && { platos: p.width, meros: p.height / st.height, keno: gr.top - p.bottom, mesa: p.left >= st.left && p.right <= st.right } };`);
/** Χειριστήρια που δεν φαίνονται ή που κάτι άλλο τα σκεπάζει στο κέντρο τους. */
const skepasmena = (s, l) => s.trexe(`${orato} return ${JSON.stringify(l)}.filter(q => { const e = document.querySelector(q); if (!e || !orato(e)) return true;
  e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); const r = e.getBoundingClientRect(), u = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !(u && e.contains(u)); });`);
const pliktro = async (s, key) => { for (const type of ['keyDown', 'keyUp']) await s.cdp('Input.dispatchKeyEvent', { type, key, code: key }); };
const kare = s => s.trexe('await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));');

test('κάθε εργαλείο της σελίδας ελέγχων έχει μία εντολή του μητρώου· τα κοινά είναι τα ίδια με της μελέτης', () => {
  for (const e of ERGALEIA_ELEGXON) assert.equal(MITROO.filter(x => x.epiloges.includes(`.v3-fylla-grammi [data-ergaleio="${e.id}"]`)).length, 1, e.id);
  assert.equal(new Set(ERGALEIA_ELEGXON.map(e => e.id)).size, ERGALEIA_ELEGXON.length);
});

for (const platos of [1500, 390]) {
  test(`3D σελίδας ελέγχων ${platos} px: μία γραμμή, ένα πλαίσιο τη φορά, κανένα χειριστήριο χαμένο ή σκεπασμένο`, EPILOGES, async () => {
    const steno = platos < 768, s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi(), platos, ypsos: 900 });
    const eikona = async n => { if (process.env.EIKONA) writeFileSync(`${process.env.EIKONA}_${platos}_${n}.png`, await s.eikona()); };
    try {
      await s.perimene(`document.querySelector('.v3bar .k-perissotera')`, 'η σελίδα ετοιμάστηκε');
      await s.klik('[data-p="3d"]');
      await s.perimene(`document.querySelector('#v3msg').hidden && document.querySelector('${eik('voitheia')} svg') && document.querySelector('${GRAMMI} .v3-mesa-anthropaki svg') && ['fos', 'xartis', 'kamera'].every(i => !document.querySelector('${GRAMMI} [data-ergaleio="' + i + '"]').hidden)`, 'η γραμμή στήθηκε');
      assert.equal(await s.trexe(`return document.querySelector('${eik('kinisi')}').hidden;`), true, 'χωρίς ρολά και έπιπλα: κανένα εικονίδιο με άδειο πλαίσιο');
      await s.trexe(STISE);
      await s.perimene(`!document.querySelector('${eik('kinisi')}').hidden`, 'οι κινήσεις πήραν εικονίδιο');
      assert.equal(await s.trexe(`return ${JSON.stringify(SEIRES_KINISIS)}.filter(q => document.querySelector('.v3bar ' + q)).length;`), 0, 'οι σειρές κίνησης έφυγαν από τη γραμμή πάνω από το 3D');
      if (steno) {   // κινητό: στόχοι αφής 44 px, όπως στη μελέτη
        await s.cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
        await s.perimene(`matchMedia('(pointer: coarse)').matches`, 'οθόνη αφής');
      }
      await s.trexe(`document.querySelector('#v3p .v3c').scrollIntoView({ block: 'end' });`);

      const k = await metra(s);
      assert.deepEqual([k.seires, k.anoixta, k.tabs, k.xorisOnoma], [1, [], 1, []], JSON.stringify(k));
      assert.ok(k.ypsos <= 48 && k.vasi < 1.5 && (!steno || k.mikra === 0), JSON.stringify(k));
      if (steno) assert.deepEqual(k.panoStoModelo, [], 'κλειστά πλαίσια: πάνω στο μοντέλο μόνο κύβος και άξονες');
      else assert.deepEqual(await s.trexe(`${orato} const c = document.querySelector('#v3p .v3c'); return [...c.querySelectorAll('button, input, select')].filter(e => orato(e) && !e.closest('.v3-fylla-grammi, .v3-grammi-epilogis')).length;`), 0, 'έξω από τη γραμμή μένει μόνο η επιλογή');
      assert.deepEqual(await skepasmena(s, [...Object.keys(PLAISIA).map(eik), `${GRAMMI} .v3-mesa-anthropaki`, ...(steno ? [EPILOGI] : [])]), []);
      await eikona('kleista');

      for (const [id, xeiristiria] of Object.entries(PLAISIA)) {
        await s.klik(eik(id));
        await kare(s);
        const m = await metra(s), p = m.plaisio;
        assert.deepEqual([m.anoixta, m.seires], [[id], 1], `${id}: ένα πλαίσιο τη φορά ${JSON.stringify(m)}`);
        assert.ok(p && p.platos <= ORIA.platosPx + 0.5 && p.meros <= (steno ? ORIA.ypsosStenou : ORIA.ypsos) + 0.002 && p.mesa && p.keno >= 0 && p.keno <= 8, `${id}: μικρό, μέσα στο 3D, πάνω από τη γραμμή ${JSON.stringify(p)}`);
        assert.deepEqual(await skepasmena(s, xeiristiria), [], `${id}: χειριστήρια που δεν φαίνονται ή δεν πιάνονται`);
        await eikona(id);
      }
      if (steno) {
        await s.klik(EPILOGI);
        await kare(s);
        const m = await metra(s);
        assert.deepEqual(m.anoixta, ['epilogi']);
        assert.ok(m.plaisio.mesa && m.plaisio.keno >= -0.5, JSON.stringify(m.plaisio));
        assert.deepEqual(await s.trexe(`${orato} const p = document.querySelector('.v3-grammi-epilogis'); return [...p.querySelectorAll('button, select')].filter(e => !e.hidden && !orato(e)).length;`), 0);
        await s.klik(EPILOGI);
      } else await s.klik(eik('voitheia'));
      assert.deepEqual((await metra(s)).anoixta, [], 'δεύτερο πάτημα κλείνει');

      // η εντολή δουλεύει από τη νέα θέση· η τιμή μένει μετά το κλείσιμο
      await s.klik(eik('kinisi'));
      await s.klik('#kinRola [data-t="0.5"]');
      await s.klik(eik('kinisi'));
      assert.deepEqual(await s.trexe(`return [THESI.kinRola, document.querySelector('${eik('kinisi')}').hasAttribute('data-allagmeno')];`), [0.5, true]);

      // ίδιο πληκτρολόγιο με τη μελέτη: βέλη, Esc, επιστροφή της εστίασης
      await s.trexe(`document.querySelector('${eik('kamera')}').focus();`);
      await pliktro(s, 'ArrowRight');
      assert.equal(await s.trexe('return document.activeElement.dataset.ergaleio;'), 'kinisi');
      await s.trexe(`document.activeElement.click(); document.querySelector('#kinRola [data-t="1"]').focus();`);
      await pliktro(s, 'Escape');
      assert.deepEqual([(await metra(s)).anoixta, await s.trexe('return document.activeElement.dataset.ergaleio;')], [[], 'kinisi']);

      // κανένα ορφανό· ένα χειριστήριο που μπαίνει στο πλαίσιο χωρίς εργαλείο βρίσκεται
      const orfana = () => s.trexe(`const [G, E] = await Promise.all([import('/v3/grammi_3d.js'), import('/v3/grammi_elegxon.js')]);
        return G.orfana(document.querySelector('#v3p .v3c'), E.ERGALEIA_ELEGXON).map(e => e.id || e.outerHTML.slice(0, 120));`);
      assert.deepEqual(await orfana(), []);
      await s.trexe(`const G = await import('/v3/gonia_elegxon.js'), b = document.createElement('button'); b.id = 'xoris-ergaleio'; G.valeStiGonia(document.querySelector('#v3p .v3c'), b);`);
      assert.deepEqual(await orfana(), ['xoris-ergaleio']);
      await s.trexe(`document.querySelector('#xoris-ergaleio').remove();`);

      // το μήνυμα φόρτωσης: μία μικρή γραμμή στην άκρη, που ακούγεται, και δεν σκεπάζει μέση, γραμμή ή άξονες
      const m = await s.trexe(`const e = document.querySelector('#v3msg'), c = document.querySelector('#v3p .v3c').getBoundingClientRect(), g = document.querySelector('${GRAMMI}').getBoundingClientRect();
        const prin = [e.textContent, e.hidden]; e.textContent = 'Φόρτωση 21 ορόφων…'; e.hidden = false; const r = e.getBoundingClientRect(); [e.textContent, e.hidden] = prin;
        return { role: e.getAttribute('role'), ypsos: r.height, apoKentro: r.top - (c.top + c.bottom) / 2, keno: g.top - r.bottom, axones: r.left - c.left, dexia: c.right - r.right };`);
      assert.equal(m.role, 'status');
      assert.ok(m.ypsos <= 32 && m.apoKentro > 100 && m.axones >= 96 && m.dexia >= 0 && (!steno || m.keno >= 0), JSON.stringify(m));

      // «φως και αέρας»: το ζητά ο χρήστης από τον «Χρωματισμό», άρα το πλαίσιό του ανοίγει μόνο του
      await s.trexe(`const G = await import('/v3/gonia_elegxon.js'), x = document.createElement('section'); x.className = 'fa-3d'; x.innerHTML = '<button type="button">Υπόμνημα</button>'; G.valeStiGonia(document.querySelector('#v3p .v3c'), x, 15);`);
      await s.perimene(`document.querySelector('#v3p .v3c').dataset.ergaleio === 'fosaeras'`, 'το πλαίσιο άνοιξε μόνο του', 5_000);
      assert.deepEqual(await skepasmena(s, ['.fa-3d button']), []);
      await s.klik(eik('fosaeras'));
      await kare(s);
      assert.deepEqual((await metra(s)).anoixta, [], 'κλείνει και μένει κλειστό');
    } finally { await s.kleise(); }
  });
}
