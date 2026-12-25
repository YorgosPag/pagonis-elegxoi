// Το κάτω πάνελ του 3D στην ΑΛΗΘΙΝΗ meleti.html (Chromium): με ανοιχτή λίστα «Χωρίς πηγή» το πάνελ δεν μεγαλώνει, η λίστα
// έχει όριο ύψους και κυλά με το πληκτρολόγιο, και το ζεύγος «Ήλιος / Νύχτα» της σελίδας κρύβεται όταν το έχει το 3D.
// Η υποδοχή δεν έχει μοντέλο IFC: οι γραμμές μπαίνουν από το αληθινό kiniseis_ui.js με συνθετικό ελεγκτή (ADR-0007).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { anoixeMeleti, EPILOGES, GRAMMI } from './selida_meleti_ypodoxi.mjs';

const LISTA = '#kinRola details>ul';

/** Κλικ στο κέντρο ορατού στοιχείου που δεν το σκεπάζει τίποτα. Όχι το κοινό s.klik: στα 1200 px η γραμμή φύλλων του κινητού είναι
 *  display:none με aria-expanded=false, και το s.klik θα προσπαθούσε να ανοίξει πρώτα εκείνο το φύλλο. */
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
  const ul = document.querySelector('${LISTA}');
  return { stage: r(document.querySelector('#stage .meleti-v3')), panel: r(document.querySelector('.v3-gonia-elegxon')), omada: r(document.querySelector('#kinRola button')),
    lista: r(ul), kyla: ul.scrollHeight > ul.clientHeight, thesi: ul.scrollTop };`;

for (const platos of [1200, 390]) for (const n of [13, 50]) {
  test(`πάνελ 3D μελέτης ${platos} px, ${n} γραμμές: όριο ύψους, κύλιση, πληκτρολόγιο, κλικ`, EPILOGES, async t => {
    const s = await anoixeMeleti(platos);
    try {
      await s.trexe(gemise(n));
      if (platos < 768) await s.klik(`${GRAMMI} [data-fyllo=provoli]`);
      // Η μέτρηση γίνεται αμέσως πριν από το κλικ, με την κύλιση ήδη τελειωμένη: το scroll-padding του πάνελ ακολουθεί το ύψος
      // της οδηγίας ένα καρέ μετά τη νέα διάταξη. Τα βήματα γράφονται, ώστε να φαίνεται ποιο μετακίνησε τα κουμπιά.
      const vima = `const g = document.querySelector('.v3-gonia-elegxon'); document.querySelector('#kinRola summary').scrollIntoView({ block: 'nearest' });
        return { kylisi: g.scrollTop, stathera: g.style.getPropertyValue('--v3-stathera-ypsos'), y: document.querySelector('#kinRola button').getBoundingClientRect().top };`;
      const vimata = [await s.trexe(vima)];
      await s.stathero('#kinRola summary');
      vimata.push(await s.trexe(vima));
      const prin = await s.trexe(metra);
      await klikOrato(s, '#kinRola summary');
      await s.perimene(`document.querySelector('${LISTA}').dataset.thesi && document.querySelector('${LISTA}').getBoundingClientRect().height > 40`, 'η λίστα άνοιξε και πήρε θέση');
      const m = await s.trexe(metra), plaisio = JSON.stringify(m);
      vimata.push(await s.trexe(`const g = document.querySelector('.v3-gonia-elegxon'); return { kylisi: g.scrollTop, stathera: g.style.getPropertyValue('--v3-stathera-ypsos') };`));
      t.diagnostic(`κύλιση πριν, πριν από το κλικ, μετά: ${JSON.stringify(vimata)}`);
      assert.ok(m.lista.h <= m.stage.h * 0.3 + 2, `η λίστα περνά το όριο ύψους: ${plaisio}`);
      if (n === 50) assert.ok(m.kyla, `η λίστα πρέπει να κυλά: ${plaisio}`);
      if (platos >= 768) {
        assert.ok(Math.abs(m.panel.w - prin.panel.w) < 1 && Math.abs(m.panel.h - prin.panel.h) < 1, `το πάνελ άλλαξε μέγεθος: ${JSON.stringify(prin)} → ${plaisio}`);
        assert.ok(Math.abs(m.omada.x - prin.omada.x) < 1 && Math.abs(m.omada.y - prin.omada.y) < 1, `τα κουμπιά μετακινήθηκαν: ${JSON.stringify(prin.omada)} → ${plaisio}, βήματα ${JSON.stringify(vimata)}`);
        assert.ok(m.lista.w <= 361 && m.lista.k <= m.panel.y + 1 && m.lista.y >= m.stage.y, `η λίστα πάνω από το πάνελ, μέσα στο 3D: ${plaisio}`);
        const morio = q => (q.w * q.h) / (m.stage.w * m.stage.h), pososto = x => `${(x * 100).toFixed(1)} %`;
        const metriseis = `πάνελ ${pososto(morio(m.panel))} (${m.panel.w.toFixed()}×${m.panel.h.toFixed()}), λίστα ${pososto(morio(m.lista))} (${m.lista.w.toFixed()}×${m.lista.h.toFixed()}), 3D ${m.stage.w.toFixed()}×${m.stage.h.toFixed()}`;
        t.diagnostic(metriseis);
        assert.ok(morio(m.panel) + morio(m.lista) < 0.5, `το 3D μένει κατά το μεγαλύτερο μέρος ορατό: ${metriseis}`);
        // ό,τι δεν χωρά στο πάνελ φτάνεται με κύλιση: το τελευταίο χειριστήριο έρχεται στο ορατό μέρος και δέχεται τον δείκτη
        const telos = await s.trexe(`const g = document.querySelector('.v3-gonia-elegxon'), l = [...g.querySelectorAll('button,input,select,summary')].filter(e => e.getClientRects().length && !e.closest('details>ul')), e = l.at(-1);
          const kyla = g.scrollHeight > g.clientHeight + 1, prin = g.scrollTop; e.scrollIntoView({ block: 'nearest' });
          const b = e.getBoundingClientRect(), p = g.getBoundingClientRect(), u = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
          const apot = { kyla, simademeno: g.hasAttribute('data-kyla'), mesa: b.top >= p.top - 1 && b.bottom <= p.bottom + 1, pianetai: !!u && (e.contains(u) || u.contains(e)) };
          const h = document.querySelector('#hint'), minima = document.querySelector('.meleti-v3-minima');
          // η οδηγία σε κάθε θέση της κύλισης: ολόκληρη μέσα στο πάνελ, χωρίς τίποτα πάνω της
          const telosKylisis = g.scrollHeight - g.clientHeight, kare = () => new Promise(requestAnimationFrame);
          apot.odigia = [];
          for (const y of [0, telosKylisis / 2, telosKylisis]) {
            g.scrollTop = y; await kare(); await kare();   // όπως τη βλέπει ο χρήστης: μετά τη ζωγραφική
            const r = h.getBoundingClientRect();
            apot.odigia.push({ kylisi: g.scrollTop, mesa: r.height > 0 && r.top >= p.top - 1 && r.bottom <= p.bottom + 1, y: [r.top - p.top, r.bottom - p.bottom].map(Math.round),
              skepazei: [.03, .5, .97].map(x => document.elementFromPoint(r.left + r.width * x, r.top + r.height / 2)).filter(u => u !== h).map(u => u ? u.outerHTML.slice(0, 90) : 'τίποτα') });
          }
          apot.thesi = getComputedStyle(h).position;
          apot.ypsi = { odigia: h.offsetHeight, minima: minima.offsetHeight };
          g.scrollTop = prin; return apot;`);
        t.diagnostic(`οδηγία ${telos.ypsi.odigia} px, μήνυμα ${telos.ypsi.minima} px, ${telos.thesi}: ${JSON.stringify(telos.odigia)}`);
        assert.deepEqual(telos.odigia.map(o => [o.mesa, o.skepazei.length]), [[true, 0], [true, 0], [true, 0]], `η οδηγία ορατή όσο κυλά το πάνελ: ${JSON.stringify(telos)}`);
        assert.deepEqual([telos.simademeno, telos.mesa, telos.pianetai], [telos.kyla, true, true], `τελευταίο χειριστήριο: ${JSON.stringify(telos)}`);
      } else assert.ok(m.panel.h <= m.stage.h * 0.55 + 2, `το φύλλο περνά το όριό του: ${plaisio}`);

      // πληκτρολόγιο: η λίστα είναι στη σειρά του Tab με όνομα, η εστίαση φαίνεται και η εστιασμένη γραμμή μένει στο ορατό μέρος
      const estiasi = await s.trexe(`const l = [...document.querySelectorAll('${LISTA} button')], ul = document.querySelector('${LISTA}'), b = l.at(-1);
        b.focus({ focusVisible: true });
        const q = b.getBoundingClientRect(), u = ul.getBoundingClientRect();
        return { tab: ul.tabIndex, onoma: ul.getAttribute('aria-label'), grammes: l.length, perigramma: getComputedStyle(b).outlineStyle, mesa: q.bottom <= u.bottom + 1 && q.top >= u.top - 1 };`);
      assert.equal(estiasi.tab, 0);
      assert.match(estiasi.onoma, /Χωρίς πηγή/);
      assert.deepEqual([estiasi.grammes, estiasi.perigramma, estiasi.mesa], [n, 'solid', true]);

      await s.trexe(`document.querySelector('${LISTA}').scrollTop = 0; return true;`);
      await klikOrato(s, `${LISTA} li:first-child button`);
      assert.deepEqual(await s.trexe('return window.KLIK;'), [[{ orofos: 'Ο1', id: 0 }]]);
    } finally { await s.kleise(); }
  });
}

test('Ήλιος / Νύχτα της σελίδας: κρύβεται στο 3D μόνο όταν το 3D έχει δικό του, στην κάτοψη όπως πριν', EPILOGES, async () => {
  const s = await anoixeMeleti(1200);
  try {
    const orato = `(() => { const e = document.getElementById('sun'); return getComputedStyle(e).display !== 'none'; })()`;
    const ilio = nai => s.trexe(`document.getElementById('sun').hidden = false; document.querySelector('.meleti-v3').toggleAttribute('data-exei-ilio', ${nai}); return ${orato};`);
    assert.equal(await ilio(false), true, 'χωρίς Ήλιο στο 3D μένει το ζεύγος της σελίδας');
    assert.equal(await ilio(true), false, 'με Ήλιο στο 3D μένει ένα ζεύγος');
    assert.equal(await s.trexe(`const e = document.getElementById('sun'); document.body.append(e); return ${orato};`), true, 'έξω από το πάνελ ο κανόνας δεν ισχύει');
  } finally { await s.kleise(); }
});
