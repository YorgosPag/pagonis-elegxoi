// Στην ΑΛΗΘΙΝΗ meleti.html (Chromium): όλα τα εργαλεία του 3D είναι σε ΜΙΑ γραμμή με εικονίδια στη βάση και καθένα ανοίγει ένα μικρό
// πλαίσιο πάνω από το εικονίδιό του. Η υποδοχή δεν έχει μοντέλο: κίνηση, υπόμνημα και ανθρωπάκι στήνονται με τα αληθινά modules
// και συνθετικά δεδομένα· ο μικρός χάρτης (θέλει WebGL σκηνή) με κουμπί και πλαίσιο ίδιων κλάσεων (ADR-0007).
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { test } from 'node:test';
import { ORIA } from '../../public/v3/grammi_3d.js';
import { anoixeMeleti, EPILOGES, GRAMMI } from './selida_meleti_ypodoxi.mjs';

const STISE = `const pl = document.querySelector('.meleti-v3'), canvas = pl.querySelector('canvas');
  const K = await import('/v3/kiniseis_ui.js'), S = await import('/v3/simeia_3d.js'), A = await import('/v3/anthropaki_ui.js'), G = await import('/v3/gonia_elegxon.js');
  window.THESI = {};
  for (const id of ['kinRola', 'kinFylla', 'kinEpipla']) { THESI[id] = 0;
    K.syndeseKinisi(document.getElementById(id), { pros: t => { THESI[id] = t; }, stoxos: () => THESI[id], metaXtisimo() {}, plithos: () => 2,
      choris: () => Array.from({ length: 12 }, (_, i) => ({ orofos: 'Ο1', onoma: 'ΣΥΝΘΕΤΙΚΟ ' + i, logos: 'χωρίς άρθρωση' })) })(); }
  S.ypomnimaSimeion(document, pl);
  A.anthropakiUI({ canvas, signal: new AbortController().signal, ev: { on: () => () => {}, emit() {} }, FL: new Map(), orofos: '1', oratoi: () => ['1'],
    anaFortosi: [], camera: {}, ploigisi: { api: { katastasi: () => ({}), orise() {} } } });
  const x = document.createElement('div'); x.className = 'v3-xartis';
  x.innerHTML = '<div class="v3-xartis-plaisio" hidden><div>Όροφος</div><canvas class="v3-xartis-kamvas" style="display:block;width:160px;height:160px;background:var(--wash)"></canvas></div><button type="button" class="v3-xartis-koumpi k-btn" aria-pressed="false">χάρτης</button>';
  x.lastChild.onclick = () => { const p = x.firstChild; p.hidden = !p.hidden; x.lastChild.setAttribute('aria-pressed', String(!p.hidden)); };
  G.valeStiGonia(pl, x, 'xartis');`;
const kin = id => [...['0', '0.5', '1'].map(t => `#${id} [data-t="${t}"]`), `#${id} input`, `#${id} summary`];
/** εικονίδιο → τα χειριστήρια που πρέπει να φαίνονται και να πιάνονται στο πλαίσιό του */
const PLAISIA = {
  opsi: ['#wvr', '#wv [data-d="Α"]', '#wv [data-d="Β"]', '#wv [data-d="Γ"]', '#wv [data-d="Δ"]', '#wvel', '#wvfit'], tomi: ['#cuth', '#cutv'],
  kinisi: [...kin('kinRola'), ...kin('kinFylla'), ...kin('kinEpipla')], fos: ['#sunb', '#nightb'], xartis: ['.v3-xartis-kamvas'], voitheia: ['.v3-grammi-voitheia dl'],
  ypomnima: ['.v3-simeia-ypomnima ul'],
};
const eik = id => `${GRAMMI} ${id === 'ypomnima' ? '[data-fyllo="ypomnima"]' : `[data-ergaleio="${id}"]`}`;
const PINAKES = `${GRAMMI} [data-proxy]`, LAVI = `${GRAMMI} .v3-mesa-anthropaki`;
const orato = `const orato = e => e.checkVisibility({ visibilityProperty: true });`;
/** Η κατάσταση του 3D: η γραμμή, το πλαίσιο και κάθε χειριστήριο εκτός γραμμής στο κάτω μισό. */
const metra = s => s.trexe(`${orato} const g = document.querySelector('${GRAMMI}'), gr = g.getBoundingClientRect(), st = document.querySelector('#stage').getBoundingClientRect();
  const k = [...g.children].filter(b => b.getClientRects().length), an = k.filter(b => b.getAttribute('aria-expanded') === 'true');
  const alla = [...document.querySelectorAll('#stage :is(button, input, select, summary, #hint, #tdockb)')]
    .filter(e => orato(e) && !g.contains(e)).filter(e => { const r = e.getBoundingClientRect(); return r.height && r.top + r.height / 2 > (st.top + st.bottom) / 2 && r.top < st.bottom; });
  const d = document.querySelector('.meleti-v3').dataset, p = (d.ergaleio ? document.querySelector('.v3-gonia-elegxon') : d.fyllo === 'ypomnima' ? document.querySelector('.v3-simeia-ypomnima') : null)?.getBoundingClientRect();
  const b = an[0]?.getBoundingClientRect();
  return { ypsos: gr.height, vasi: Math.abs(st.bottom - gr.bottom), seires: new Set(k.map(b => { const r = b.getBoundingClientRect(); return Math.round((r.top + r.bottom) / 2); })).size,
    kentro: Math.abs((gr.left + gr.right) / 2 - (st.left + st.right) / 2), alla: alla.map(e => e.id || e.className || e.textContent), anoixta: an.map(b => b.dataset.ergaleio ?? b.dataset.fyllo ?? 'pinakes'),
    tabs: k.filter(b => b.tabIndex === 0).length, onomata: k.filter(b => !(b.getAttribute('aria-label') ?? b.textContent).trim()).length, eikonidia: k.filter(b => !b.querySelector('svg')).length,
    mikra: k.filter(b => { const r = b.getBoundingClientRect(); return r.width < 43.5 || r.height < 43.5; }).length, plithos: k.length,
    plaisio: p && { platos: p.width, meros: p.height / st.height, keno: gr.top - p.bottom, mesa: p.left >= st.left && p.right <= st.right,
      apoklisi: Math.max(0, p.left - (b.left + b.width / 2), b.left + b.width / 2 - p.right), kentro: Math.abs((p.left + p.right - b.left - b.right) / 2), sthnAkri: p.left - st.left < 6 || st.right - p.right < 6 } };`);
const pliktro = async (s, key) => { for (const type of ['keyDown', 'keyUp']) await s.cdp('Input.dispatchKeyEvent', { type, key, code: key }); };
const estiasmeno = s => s.trexe(`const a = document.activeElement; return a?.dataset.ergaleio ?? a?.dataset.fyllo ?? null;`);
/** Κέντρα που δεν δίνουν το ίδιο το στοιχείο με elementFromPoint (κάτι το σκεπάζει ή δεν φαίνεται). */
const skepasmena = (s, l) => s.trexe(`${orato} return ${JSON.stringify(l)}.filter(q => { const e = document.querySelector(q); if (!e || !orato(e)) return true;
  e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); const r = e.getBoundingClientRect(), u = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !(u && e.contains(u)); });`);

for (const platos of [1500, 390]) {
  test(`3D μελέτης ${platos} px: μία γραμμή με εικονίδια, ένα μικρό πλαίσιο τη φορά, όλα τα χειριστήρια εκεί`, EPILOGES, async () => {
    const s = await anoixeMeleti(platos), orioYpsous = platos < 768 ? ORIA.ypsosStenou : ORIA.ypsos;
    const eikona = async n => { if (process.env.EIKONA) writeFileSync(`${process.env.EIKONA}_${platos}${n}.png`, await s.eikona()); };
    try {
      await s.trexe(STISE);
      await s.perimene(`document.querySelector('${LAVI} .v3-eik') && document.querySelector('${eik('voitheia')} .v3-eik') && !document.querySelector('${eik('kinisi')}').hidden && !document.querySelector('${eik('xartis')}').hidden`, 'τα εικονίδια μπήκαν στη γραμμή');
      await s.trexe(`document.querySelector('#stage').scrollIntoView({ block: 'end' });`);
      // πριν από την πρώτη χρήση φαίνεται και η οδηγία, όχι μαζί με ανοιχτό πλαίσιο· η πρώτη χρήση του μοντέλου τη διώχνει
      const odigia = () => s.trexe(`${orato} const h = document.querySelector('#hint'), r = h.getBoundingClientRect(), g = document.querySelector('${GRAMMI}').getBoundingClientRect(), st = document.querySelector('#stage').getBoundingClientRect();
        return [orato(h), r.bottom <= g.top + 0.5 && r.left >= st.left && r.right <= st.right];`);
      assert.deepEqual(await odigia(), [true, true], 'η οδηγία φαίνεται ολόκληρη, πάνω από τη γραμμή');
      await eikona('_odigia');
      await s.klik(eik('opsi'));
      assert.equal((await odigia())[0], false, 'ανοιχτό πλαίσιο: χωρίς οδηγία');
      await s.klik(eik('opsi'));
      assert.equal((await odigia())[0], true, 'κλειστό πλαίσιο, καμία χρήση ακόμη');
      const mesa = nai => s.trexe(`const m = document.querySelector('.v3-mesa-mesa'); m.hidden = ${!nai}; m.style.display = ${nai} ? 'grid' : 'none';`);
      await mesa(true);
      assert.equal((await odigia())[0], false, 'μέσα σε χώρο: η οδηγία δεν πέφτει πάνω στα κουμπιά κίνησης και στο ύψος ματιού');
      await mesa(false);
      assert.equal((await odigia())[0], true, 'έξοδος χωρίς χρήση του μοντέλου: ξαναφαίνεται');
      await s.klikSe(...await s.trexe(`const r = document.querySelector('#stage').getBoundingClientRect(); return [r.left + r.width / 2, (Math.max(r.top, 0) + r.top + r.height / 2) / 2];`));   // μέση του ορατού πάνω μισού
      const kleisto = await metra(s);
      assert.deepEqual([kleisto.seires, kleisto.alla, kleisto.anoixta, kleisto.tabs, kleisto.onomata, kleisto.eikonidia], [1, [], [], 1, 0, 0], `κλειστά: μόνο η γραμμή στο κάτω μισό ${JSON.stringify(kleisto)}`);
      assert.ok(kleisto.ypsos <= 48 && kleisto.vasi < 1.5 && kleisto.kentro < 1.5 && kleisto.plithos >= 9, JSON.stringify(kleisto));
      assert.deepEqual(await skepasmena(s, [...Object.keys(PLAISIA).map(eik), PINAKES, LAVI]), [], 'κάθε εικονίδιο πιάνεται στο κέντρο του');
      assert.deepEqual(await s.trexe(`const G = await import('/v3/grammi_3d.js'); return G.orfana(document.querySelector('.meleti-v3')).map(e => e.id || e.outerHTML.slice(0, 120));`), [], 'κάθε χειριστήριο του πλαισίου ανήκει σε εργαλείο');
      await s.trexe(`document.querySelector('${GRAMMI}').scrollLeft = 0;`);
      await eikona('');

      for (const [id, xeiristiria] of Object.entries(PLAISIA)) {
        await s.trexe(`document.querySelector('${eik(id)}').scrollIntoView({ block: 'nearest', inline: 'nearest' });`);
        await s.klik(eik(id));
        await s.trexe(`await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));`);
        const m = await metra(s), p = m.plaisio;
        assert.deepEqual([m.anoixta, m.seires], [[id], 1], `${id}: ένα πλαίσιο τη φορά ${JSON.stringify(m)}`);
        assert.ok(p && p.platos <= ORIA.platosPx + 0.5 && p.meros <= orioYpsous + 0.002 && p.mesa, `${id}: μικρό πλαίσιο μέσα στο 3D ${JSON.stringify(p)}`);
        assert.ok(p.keno >= 0 && p.keno <= 8 && p.apoklisi === 0 && (p.kentro < 2 || p.sthnAkri), `${id}: κολλητά πάνω από το εικονίδιό του ${JSON.stringify(p)}`);
        assert.deepEqual(await skepasmena(s, xeiristiria), [], `${id}: χειριστήρια που δεν φαίνονται ή δεν πιάνονται`);
        if (id === 'kinisi') { await s.trexe(`document.querySelector('.v3-gonia-elegxon').scrollTop = 0;`); await eikona('_plaisio'); }
      }
      assert.equal(await s.trexe(`return document.querySelector('#kinFylla > span').textContent;`), 'Πόρτες και παράθυρα');

      // μακριά λίστα: κλειστή στην αρχή, ανοιχτή κυλά μέσα στο ίδιο πλαίσιο
      await s.klik(eik('kinisi'));
      assert.equal(await s.trexe(`return document.querySelectorAll('.v3-gonia-elegxon details[open]').length;`), 0);
      await s.trexe(`document.querySelector('#kinRola summary').click(); await new Promise(r => setTimeout(r, 100));`);
      const lista = await metra(s);
      assert.ok(lista.plaisio.meros <= orioYpsous + 0.002 && lista.plaisio.platos <= ORIA.platosPx + 0.5, JSON.stringify(lista.plaisio));
      assert.deepEqual(await skepasmena(s, ['#kinRola li:last-child']), []);

      // 0 / 50 / 100 %: η τιμή μένει μετά το κλείσιμο με δεύτερο πάτημα και το εικονίδιο τη δείχνει
      for (const omada of ['kinRola', 'kinFylla', 'kinEpipla']) {
        const [x, y] = await s.trexe(`const e = document.querySelector('#${omada} [data-t="0.5"]'); e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2];`);
        await s.klikSe(x, y);
      }
      await s.klik(eik('kinisi'));
      assert.deepEqual(await s.trexe(`const b = document.querySelector('${eik('kinisi')}'); return [THESI, b.hasAttribute('data-allagmeno'), b.getAttribute('aria-label').endsWith('αλλαγμένο')];`),
        [{ kinRola: 0.5, kinFylla: 0.5, kinEpipla: 0.5 }, true, true]);
      assert.deepEqual([(await metra(s)).anoixta, (await metra(s)).alla], [[], []]);

      // πληκτρολόγιο: βέλη μέσα στη γραμμή, Esc κλείνει και η εστίαση γυρίζει στο εικονίδιο
      await s.trexe(`document.querySelector('${eik('opsi')}').focus();`);
      await pliktro(s, 'ArrowRight');
      assert.equal(await estiasmeno(s), 'tomi');
      await s.trexe(`document.activeElement.click(); document.querySelector('#cuth').focus();`);
      assert.deepEqual((await metra(s)).anoixta, ['tomi']);
      await pliktro(s, 'Escape');
      assert.deepEqual([(await metra(s)).anoixta, await estiasmeno(s)], [[], 'tomi']);

      // «Πίνακες»: το συρτάρι ανοίγει πάνω από τη γραμμή, μόνο του, και κλείνει με δεύτερο πάτημα ή Esc
      await s.klik(eik('opsi'));
      const syrtari = () => s.trexe(`const t = document.querySelector('#stage > #tpanel'), r = t?.getBoundingClientRect(), st = document.querySelector('#stage').getBoundingClientRect(); return t && { meros: r.height / st.height, keno: document.querySelector('${GRAMMI}').getBoundingClientRect().top - r.bottom };`);
      const patisePinakes = async () => { await s.trexe(`document.querySelector('${PINAKES}').scrollIntoView({ block: 'nearest', inline: 'nearest' });`); await s.klik(PINAKES); await s.trexe(`await new Promise(r => setTimeout(r, 50));`); };
      await patisePinakes();
      const t = await syrtari();
      assert.ok(t && t.meros <= orioYpsous + 0.002 && Math.abs(t.keno) < 1.5, JSON.stringify(t));
      assert.deepEqual((await metra(s)).anoixta, ['pinakes']);
      await patisePinakes();
      assert.equal(await syrtari(), null, 'δεύτερο πάτημα');
      await patisePinakes();
      await pliktro(s, 'Escape');
      assert.equal(await syrtari(), null, 'Esc');

      // ανθρωπάκι: το ίδιο κουμπί, σέρνεται από τη γραμμή πάνω στο 3D
      const [lx, ly] = await s.trexe(`const e = document.querySelector('${LAVI}'); e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2];`);
      const pontiki = (type, x, y, extra = {}) => s.cdp('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: 1, clickCount: 1, ...extra });
      await pontiki('mousePressed', lx, ly);
      await pontiki('mouseMoved', lx - 20, ly - 150);
      const f = await s.trexe(`const r = document.querySelector('.v3-mesa-fantasma')?.getBoundingClientRect(); return r && [r.left + r.width / 2, r.top + r.height / 2];`);
      assert.ok(f && Math.hypot(f[0] - lx + 20, f[1] - ly + 150) <= 3, `το ανθρωπάκι ακολουθεί τον δείκτη: ${JSON.stringify(f)}`);
      await pontiki('mouseReleased', lx - 20, ly - 150, { buttons: 0 });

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

      // μήνυμα στη θέση της οδηγίας: φαίνεται
      assert.equal(await s.trexe(`const h = document.querySelector('.v3-gonia-elegxon > #hint'); h.textContent = 'Συνθετικό μήνυμα'; const k = document.querySelector('${eik('opsi')}'); k.click(); k.click(); await new Promise(r => setTimeout(r, 50)); return h.checkVisibility({ visibilityProperty: true });`), true);

      await s.cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
      await s.perimene(`matchMedia('(pointer: coarse)').matches`, 'οθόνη αφής');
      const afi = await metra(s);
      assert.deepEqual([afi.mikra, afi.seires, afi.ypsos <= 48], [0, 1, true], `αφή: ${JSON.stringify(afi)}`);

      // στην κάτοψη τα χειριστήρια, η οδηγία και το «Πίνακες» γυρίζουν στη σελίδα
      await s.klik('.views #v2');
      assert.deepEqual(await s.trexe(`return [...['#ctl3', '#hint'].map(q => document.querySelector(q).parentElement.id), document.querySelector('#tdockb').getClientRects().length];`), ['stage', 'stage', 1]);
    } finally { await s.kleise(); }
  });
}
