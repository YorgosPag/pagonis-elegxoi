// «▤ Πίνακες» στην ΑΛΗΘΙΝΗ σελίδα μελέτης (public/meleti.html), σε Chromium, με το δικό της dock() και το αληθινό 3D
// πλαίσιο (meleti3d_selida.js → fylla_kinitou.js). Στα 390 px, με ανοιχτό 3D, το #tdockb κρύβεται και η γραμμή των φύλλων
// δείχνει «Πίνακες»· το κλικ ανοίγει το συρτάρι #tpanel μέσα στο #stage και το #tclose το κλείνει, με πραγματικά κλικ (CDP:
// αποτυγχάνουν αν άλλο στοιχείο σκεπάζει τον στόχο). Στα 1200 px η γραμμή δεν φαίνεται και το #tdockb φαίνεται.
// Η μελέτη είναι ΣΥΝΘΕΤΙΚΗ (καμία πραγματική εγγραφή έργου στο repo), στη μορφή του meleti-fortotis.js: { json, sha256 }.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { test } from 'node:test';
import { anoixeMeleti, EPILOGES, GRAMMI } from './selida_meleti_ypodoxi.mjs';

const PROXY = `${GRAMMI} [data-proxy]`;

const orato = sel => `(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false;
  const b = e.getBoundingClientRect(), st = getComputedStyle(e); return b.width > 0 && b.height > 0 && st.display !== 'none' && st.visibility !== 'hidden'; })()`;

test('Πίνακες στα 390 px: το #tdockb κρύβεται, η γραμμή ανοίγει / κλείνει το συρτάρι στο #stage', EPILOGES, async () => {
  const s = await anoixeMeleti(390);
  try {
    // 1. με ανοιχτό 3D: το κουμπί της σελίδας κρύβεται, η γραμμή δείχνει «Πίνακες»
    await s.perimene(`!${orato('#tdockb')} && ${orato(PROXY)}`, 'το #tdockb κρυφό και το «Πίνακες» της γραμμής ορατό');
    assert.equal(await s.trexe(`return document.querySelector('${PROXY}').textContent.trim();`), 'Πίνακες');
    assert.equal(await s.trexe(`return document.getElementById('tpanel').closest('#stage') !== null;`), false, 'το συρτάρι ξεκινά κλειστό');

    // 2. κλικ στο «Πίνακες»: το #tpanel μπαίνει στο #stage και το #tclose πατιέται (κανένα στοιχείο δεν το σκεπάζει)
    await s.klik(PROXY);
    await s.perimene(`document.getElementById('tpanel').parentElement === document.getElementById('stage') && ${orato('#tpanel')}`,
      'το #tpanel άνοιξε μέσα στο #stage');
    assert.equal(await s.trexe(`return document.getElementById('tdockb').getAttribute('aria-pressed');`), 'true');
    await s.perimene(orato('#tclose'), 'το #tclose ορατό');

    // 3. κλικ στο #tclose: το συρτάρι κλείνει και η γραμμή πατιέται ξανά (και ξαναανοίγει το συρτάρι)
    await s.klik('#tclose');
    await s.perimene(`document.getElementById('tpanel').closest('#stage') === null`, 'το συρτάρι έκλεισε');
    assert.equal(await s.trexe(`return document.getElementById('tdockb').getAttribute('aria-pressed');`), 'false');
    assert.equal(await s.trexe(`return ${orato('#tdockb')};`), false, 'το #tdockb μένει κρυφό όσο φαίνεται το 3D');
    await s.klik(PROXY);
    await s.perimene(`document.getElementById('tpanel').parentElement === document.getElementById('stage')`, 'η γραμμή ξαναάνοιξε το συρτάρι');
    await s.klik('#tclose');
    await s.perimene(`document.getElementById('tpanel').closest('#stage') === null`, 'το συρτάρι έκλεισε ξανά');
  } finally { await s.kleise(); }
});

test('Πίνακες στα 1200 px: η γραμμή δεν φαίνεται, το #tdockb φαίνεται', EPILOGES, async () => {
  const s = await anoixeMeleti(1200);
  try {
    await s.perimene(orato('#tdockb'), 'το #tdockb ορατό στο φαρδύ πλάτος');
    assert.equal(await s.trexe(`return ${orato(GRAMMI)};`), false, 'η γραμμή των φύλλων κρυφή');
    assert.equal(await s.trexe(`return ${orato(PROXY)};`), false);
  } finally { await s.kleise(); }
});

// ΣΧΕΔ-ΕΝΙΑΙΟ-15 (ADR-0017): αποκλειόμενες επιλογές = μία ενιαία ομάδα .k-seg· οι δύο ομάδες δεν ακουμπούν ούτε με κουμπιά αφής.
for (const platos of [1200, 390, 320]) {
  test(`3D μελέτης ${platos} px: «στυλ» και «προβολή» ενιαίες ομάδες, η μία κάτω από την άλλη`, EPILOGES, async () => {
    const s = await anoixeMeleti(platos);
    try {
      const metra = () => s.trexe(`const [a, b] = ['styl', 'provoli'].map(k => document.querySelector('.meleti-v3-' + k)), r = a.getBoundingClientRect(), q = b.getBoundingClientRect();
        const st = document.getElementById('stage').getBoundingClientRect(), k = [...a.children, ...b.children];
        return { keno: q.top - r.bottom, mesa: Math.min(r.left, q.left) >= st.left && Math.max(r.right, q.right) <= st.right
            && [a, b, ...k].every(x => x.scrollWidth <= x.clientWidth + 1),
          seg: k.length === 4 && k.every(x => x.classList.contains('k-seg-epilogi')) && getComputedStyle(a).borderTopWidth === '1px',
          mia: [a, b].every(o => new Set([...o.children].map(x => Math.round(x.getBoundingClientRect().top))).size === 1), patimena: k.filter(x => x.getAttribute('aria-pressed') === 'true').length };`);
      const m = await metra();
      // ομάδα επιλογών: όλες με λέξη (όχι η μία σκέτο εικονίδιο δίπλα σε λέξη)
      assert.deepEqual(await s.trexe(`return [...document.querySelectorAll('.meleti-v3-omades .k-seg-epilogi')].map(b => b.innerText.trim());`),
        ['Σχηματικό', 'Ρεαλιστικό / IFC', 'Προοπτικό', 'Αξονομετρικό']);
      assert.ok(m.keno >= 4, `κενό ανάμεσα στις ομάδες: ${m.keno}`);
      assert.deepEqual({ ...m, keno: 0 }, { keno: 0, mesa: true, seg: true, mia: platos < 768 ? m.mia : true, patimena: 2 });
      // φαρδύτερα γράμματα (άλλη γραμματοσειρά ή ρύθμιση χρήστη): οι ομάδες μένουν μέσα στο 3D
      await s.trexe(`document.querySelector('.meleti-v3-omades').style.letterSpacing = '1px'; document.querySelectorAll('.meleti-v3-omades button').forEach(b => { b.style.letterSpacing = 'inherit'; });`);
      const f = await metra();
      assert.ok(f.mesa && f.keno >= 4, `φαρδιά γράμματα: ${JSON.stringify(f)}`);
      await s.trexe(`document.querySelectorAll('.meleti-v3-omades, .meleti-v3-omades button').forEach(b => { b.style.letterSpacing = ''; });`);
      await s.trexe(`document.querySelectorAll('.meleti-v3-omades .k-seg-epilogi').forEach(b => { b.style.minHeight = '44px'; });`);
      assert.ok((await metra()).keno >= 4, 'και με κουμπιά αφής 44 px');
      await s.trexe(`document.querySelectorAll('.meleti-v3-omades .k-seg-epilogi').forEach(b => { b.style.minHeight = ''; }); document.getElementById('stage').scrollIntoView();`);
      if (process.env.EIKONA) writeFileSync(`${process.env.EIKONA}_${platos}.png`, await s.eikona());
      await s.klik('[data-provoli="prooptiki"]');
      assert.deepEqual(await s.trexe(`return ['prooptiki', 'orthografiki'].map(k => document.querySelector('[data-provoli="' + k + '"]').getAttribute('aria-pressed'));`), ['true', 'false']);
    } finally { await s.kleise(); }
  });
}

// ΣΧΕΔ-ΕΝΙΑΙΟ-21: ο καμβάς του 3D είναι αδιαφανής· η οδηγία της σελίδας (#hint) φαίνεται μέσα στο 3D και γυρίζει στη θέση της στην κάτοψη.
for (const platos of [1200, 390]) {
  test(`3D μελέτης ${platos} px: η οδηγία χρήσης πάνω από τον καμβά, χωρίς κουμπί πάνω της· στην κάτοψη στην παλιά της θέση`, EPILOGES, async () => {
    const s = await anoixeMeleti(platos);
    try {
      if (platos < 768) {
        assert.equal(await s.trexe(`return getComputedStyle(document.querySelector('#hint')).visibility;`), 'hidden', 'κινητό: μόνο στο φύλλο «Προβολή»');
        await s.klik(`${GRAMMI} [data-fyllo="provoli"]`);
      }
      const o = await s.trexe(`const h = document.querySelector('#hint'); h.scrollIntoView({ block: 'center' }); const r = h.getBoundingClientRect();
        const panw = [[.03, .5], [.5, .5], [.97, .5]].map(([x, y]) => document.elementFromPoint(r.left + r.width * x, r.top + r.height * y));
        return { keimeno: h.textContent.slice(0, 22), panw: panw.every(e => e === h), mesa: !!h.closest('.v3-gonia-elegxon') };`);
      if (process.env.EIKONA) writeFileSync(`${process.env.EIKONA}_odigia_${platos}.png`, await s.eikona());
      assert.deepEqual(o, { keimeno: 'Σύρετε για περιστροφή ', panw: true, mesa: true });
      if (platos < 768) return;
      await s.klik('.views #v2');
      assert.deepEqual(await s.trexe(`const h = document.querySelector('#hint'), c = document.querySelector('#ctl3'), st = document.querySelector('#stage').getBoundingClientRect(), r = h.getBoundingClientRect();
        return { keimeno: h.textContent.slice(0, 20), goneas: [h.parentElement.id, c.parentElement.id], panw: Math.round(r.top - st.top), inline: h.getAttribute('style') || '' };`),
      { keimeno: 'Σύρετε για μετακίνησ', goneas: ['stage', 'stage'], panw: 10, inline: '' });
    } finally { await s.kleise(); }
  });
}
