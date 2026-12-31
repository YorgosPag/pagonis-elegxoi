// Το πλαίσιο «Κίνηση» του 3D στην ΑΛΗΘΙΝΗ meleti.html (Chromium): με ανοιχτή λίστα «Χωρίς πηγή» δεν περνά τα όριά του, κυλά και με το
// πληκτρολόγιο, και το ζεύγος «Ήλιος / Νύχτα» της σελίδας κρύβεται όταν το έχει το 3D.
// Η υποδοχή δεν έχει μοντέλο IFC: οι γραμμές μπαίνουν από το αληθινό kiniseis_ui.js με συνθετικό ελεγκτή (ADR-0007).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ORIA } from '../../public/v3/grammi_3d.js';
import { anoixeMeleti, EPILOGES, GRAMMI } from './selida_meleti_ypodoxi.mjs';

const LISTA = '#kinRola details>ul';

/** Κλικ στο κέντρο ορατού στοιχείου που δεν το σκεπάζει τίποτα. */
async function klikOrato(s, sel) {
  await s.stathero(sel);
  const [x, y, pano] = await s.trexe(`const e = document.querySelector('${sel}'); e.scrollIntoView({ block: 'nearest' });
    const b = e.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, u = document.elementFromPoint(x, y);
    return [x, y, u && e.contains(u) ? '' : u ? u.outerHTML.slice(0, 120) : 'έξω από την οθόνη'];`);
  assert.equal(pano, '', `${sel}: το σκεπάζει άλλο στοιχείο`);
  await s.klikSe(x, y);
}

/** Γεμίζει τη λίστα των ρολών με `n` γραμμές· κάθε κλικ γράφεται στο window.KLIK. */
const gemise = n => `const M = await import('/v3/kiniseis_ui.js');
  window.KLIK = [];
  document.getElementById('cut').hidden = false;
  M.syndeseKinisi(document.getElementById('kinRola'), {
    pros() {}, stoxos: () => 0, metaXtisimo() {}, plithos: () => 1,
    choris: () => Array.from({ length: ${n} }, (_, i) => ({ orofos: 'Ο1', index: i, onoma: 'ΣΥΝΘΕΤΙΚΟ_' + i, logos: 'δοκιμαστικός λόγος χωρίς άρθρωση' })),
  }, { pigaine: l => window.KLIK.push(l) })();
  return true;`;
const metra = `const r = e => { const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height, k: b.bottom, d: b.right }; };
  const g = document.querySelector('.v3-gonia-elegxon');
  return { stage: r(document.querySelector('#stage .meleti-v3')), panel: r(g), lista: r(document.querySelector('${LISTA}')), kyla: g.scrollHeight > g.clientHeight + 1 };`;

for (const platos of [1200, 390]) for (const n of [13, 50]) {
  test(`πλαίσιο «Κίνηση» ${platos} px, ${n} γραμμές: όριο ύψους, κύλιση μέσα του, πληκτρολόγιο, κλικ`, EPILOGES, async () => {
    const s = await anoixeMeleti(platos), orio = platos < 768 ? ORIA.ypsosStenou : ORIA.ypsos;
    try {
      await s.trexe(gemise(n));
      const kinisi = `${GRAMMI} [data-ergaleio="kinisi"]`;
      await s.perimene(`document.querySelector('${kinisi}')?.getClientRects().length`, 'το εικονίδιο «Κίνηση»');
      await s.klik(kinisi);
      await klikOrato(s, '#kinRola summary');
      // το toggle έρχεται μετά το κλικ, και η κλειστή λίστα έχει ήδη ύψος: η θέση (data-thesi) δείχνει ότι το panel_meletis.js την ετοίμασε
      await s.perimene(`document.querySelector('${LISTA}').parentElement.open && document.querySelector('${LISTA}').dataset.thesi`, 'η λίστα άνοιξε και πήρε θέση');
      const m = await s.trexe(metra), plaisio = JSON.stringify(m);
      assert.ok(m.panel.h <= m.stage.h * orio + 1 && m.panel.w <= ORIA.platosPx + 1, `το πλαίσιο περνά τα όριά του: ${plaisio}`);
      assert.ok(m.kyla && m.lista.x >= m.panel.x && m.lista.d <= m.panel.d, `η λίστα κυλά μέσα στο πλαίσιο: ${plaisio}`);

      // πληκτρολόγιο: η λίστα είναι στη σειρά του Tab με όνομα, η εστίαση φαίνεται και η εστιασμένη γραμμή μένει στο ορατό μέρος
      const estiasi = await s.trexe(`const l = [...document.querySelectorAll('${LISTA} button')], ul = document.querySelector('${LISTA}'), b = l.at(-1);
        b.focus({ focusVisible: true });
        const q = b.getBoundingClientRect(), u = document.querySelector('.v3-gonia-elegxon').getBoundingClientRect();
        return { tab: ul.tabIndex, onoma: ul.getAttribute('aria-label'), grammes: l.length, perigramma: getComputedStyle(b).outlineStyle, mesa: q.bottom <= u.bottom + 1 && q.top >= u.top - 1 };`);
      assert.equal(estiasi.tab, 0);
      assert.match(estiasi.onoma, /Χωρίς πηγή/);
      assert.deepEqual([estiasi.grammes, estiasi.perigramma, estiasi.mesa], [n, 'solid', true]);

      // με την εστίαση στην ίδια τη λίστα, το βέλος κυλά το πλαίσιο. Πάτημα πάνω σε βαρύ καρέ του 3D χάνεται από τον browser:
      // επαναλαμβάνεται όπως από άνθρωπο. Με κλειστή αλυσίδα κύλισης (overscroll-behavior: contain στη λίστα) δεν κυλά ποτέ.
      await s.trexe(`document.querySelector('.v3-gonia-elegxon').scrollTop = 0; document.querySelector('${LISTA}').focus({ preventScroll: true }); return true;`);
      let kylise = 0;
      for (let i = 0; i < 8 && !kylise; i++) {
        for (const type of ['rawKeyDown', 'keyUp']) await s.cdp('Input.dispatchKeyEvent', { type, key: 'ArrowDown', code: 'ArrowDown', windowsVirtualKeyCode: 40 });
        kylise = await s.trexe(`await new Promise(r => setTimeout(r, 600)); return document.querySelector('.v3-gonia-elegxon').scrollTop;`);
      }
      assert.ok(kylise > 0, 'το βέλος δεν κυλά το πλαίσιο');

      await klikOrato(s, `${LISTA} li:first-child button`);
      assert.deepEqual(await s.trexe('return window.KLIK;'), [[{ orofos: 'Ο1', id: 0 }]]);
    } finally { await s.kleise(); }
  });
}

test('Ήλιος / Νύχτα της σελίδας: κρύβεται στο 3D μόνο όταν το 3D έχει δικό του, στην κάτοψη όπως πριν', EPILOGES, async () => {
  const s = await anoixeMeleti(1200);
  try {
    await s.perimene(`document.querySelector('${GRAMMI} [data-ergaleio="fos"]')`, 'η γραμμή εργαλείων');
    await s.trexe(`document.querySelector('${GRAMMI} [data-ergaleio="fos"]').click(); return true;`);
    const orato = `(() => { const e = document.getElementById('sun'); return getComputedStyle(e).display !== 'none'; })()`;
    const ilio = nai => s.trexe(`document.getElementById('sun').hidden = false; document.querySelector('.meleti-v3').toggleAttribute('data-exei-ilio', ${nai}); return ${orato};`);
    assert.equal(await ilio(false), true, 'χωρίς Ήλιο στο 3D μένει το ζεύγος της σελίδας');
    assert.equal(await ilio(true), false, 'με Ήλιο στο 3D μένει ένα ζεύγος');
    assert.equal(await s.trexe(`const e = document.getElementById('sun'); document.body.append(e); return ${orato};`), true, 'έξω από το πάνελ ο κανόνας δεν ισχύει');
  } finally { await s.kleise(); }
});
