// «▤ Πίνακες» στην ΑΛΗΘΙΝΗ σελίδα μελέτης (public/meleti.html), σε Chromium, με το δικό της dock() και το αληθινό 3D
// πλαίσιο (meleti3d_selida.js → fylla_kinitou.js, grammi_3d.js). Σε κάθε πλάτος, με ανοιχτό 3D, το #tdockb κρύβεται και η γραμμή
// εργαλείων δείχνει «Πίνακες» (ADR-0046)· το κλικ ανοίγει το συρτάρι #tpanel μέσα στο #stage και το #tclose το κλείνει, με
// πραγματικά κλικ (CDP: αποτυγχάνουν αν άλλο στοιχείο σκεπάζει τον στόχο). Στην κάτοψη το #tdockb ξαναφαίνεται.
// Η μελέτη είναι ΣΥΝΘΕΤΙΚΗ (καμία πραγματική εγγραφή έργου στο repo), στη μορφή του meleti-fortotis.js: { json, sha256 }.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { test } from 'node:test';
import { anoixeMeleti, EPILOGES, GRAMMI } from './selida_meleti_ypodoxi.mjs';

const PROXY = `${GRAMMI} [data-proxy]`;

const orato = sel => `(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false;
  const b = e.getBoundingClientRect(), st = getComputedStyle(e); return b.width > 0 && b.height > 0 && st.display !== 'none' && st.visibility !== 'hidden'; })()`;

for (const platos of [1200, 390]) test(`Πίνακες στα ${platos} px: το #tdockb κρύβεται, η γραμμή ανοίγει / κλείνει το συρτάρι στο #stage`, EPILOGES, async () => {
  const s = await anoixeMeleti(platos);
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

    // 4. στην κάτοψη το κουμπί της σελίδας γυρίζει και η γραμμή του 3D φεύγει
    await s.klik('.views #v2');
    await s.perimene(orato('#tdockb'), 'το #tdockb ορατό στην κάτοψη');
    assert.equal(await s.trexe(`return ${orato(GRAMMI)} || ${orato(PROXY)};`), false, 'η γραμμή του 3D κρυφή στην κάτοψη');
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

// Η οδηγία της σελίδας (#hint) φαίνεται στο 3D ως την πρώτη χρήση (#889, selida_meleti_odigia)· με ανοιχτή «Βοήθεια» δίνει τη θέση της
// στο πλαίσιο με τις ίδιες κινήσεις· στην κάτοψη στη θέση της.
for (const platos of [1200, 390]) {
  test(`3D μελέτης ${platos} px: η οδηγία χρήσης πάνω από τον καμβά, χωρίς κουμπί πάνω της, και στη «Βοήθεια»· στην κάτοψη στην παλιά της θέση`, EPILOGES, async () => {
    const s = await anoixeMeleti(platos);
    try {
      const orata = () => s.trexe(`return ['#hint', '.v3-grammi-voitheia'].map(q => !!document.querySelector(q)?.checkVisibility({ visibilityProperty: true }));`);
      await s.perimene(`document.querySelector('${GRAMMI} [data-ergaleio="voitheia"]')`, 'η γραμμή εργαλείων');
      assert.deepEqual(await orata(), [true, false]);
      // η οδηγία αφήνει τα πατήματα στο μοντέλο (pointer-events: none)· για τη μέτρηση τα δέχεται, ώστε να φανεί αν κάτι τη σκεπάζει
      const o = await s.trexe(`const h = document.querySelector('#hint'); h.scrollIntoView({ block: 'center' }); const r = h.getBoundingClientRect();
        const simeia = [[.03, .5], [.5, .5], [.97, .5]].map(([x, y]) => [r.left + r.width * x, r.top + r.height * y]);
        const katw = simeia.map(p => document.elementFromPoint(...p)?.localName);
        h.style.setProperty('pointer-events', 'auto', 'important'); const panw = simeia.every(p => document.elementFromPoint(...p) === h); h.style.pointerEvents = '';
        return { keimeno: h.textContent.slice(0, 22), panw, katw, mesa: !!h.closest('.v3-gonia-elegxon') };`);
      assert.deepEqual(o, { keimeno: 'Σύρετε για περιστροφή ', panw: true, katw: ['canvas', 'canvas', 'canvas'], mesa: true });
      await s.klik(`${GRAMMI} [data-ergaleio="voitheia"]`);
      assert.deepEqual(await orata(), [false, true]);
      assert.match(await s.trexe(`return document.querySelector('.v3-grammi-voitheia').textContent;`), /Σύρσιμο.*Περιστροφή.*Ροδέλα/);
      if (process.env.EIKONA) writeFileSync(`${process.env.EIKONA}_odigia_${platos}.png`, await s.eikona());
      if (platos < 768) return;
      await s.klik('.views #v2');
      assert.deepEqual(await s.trexe(`const h = document.querySelector('#hint'), c = document.querySelector('#ctl3'), st = document.querySelector('#stage').getBoundingClientRect(), r = h.getBoundingClientRect();
        return { keimeno: h.textContent.slice(0, 20), goneas: [h.parentElement.id, c.parentElement.id], panw: Math.round(r.top - st.top), inline: h.getAttribute('style') || '' };`),
      { keimeno: 'Σύρετε για μετακίνησ', goneas: ['stage', 'stage'], panw: 10, inline: '' });
    } finally { await s.kleise(); }
  });
}
