// ΣΧΕΔ-ΕΝΙΑΙΟ-36 (ADR-0017): στην ΑΛΗΘΙΝΗ meleti.html, με συνθετικό μοντέλο, το μήνυμα έκδοσης του 3D δεν σκεπάζει κανένα κουμπί
// («Σχηματικό», «Προοπτικό» …) και φαίνεται ολόκληρο, σε κάθε πλάτος και όταν αλλάζει το πλάτος με ανοιχτό το 3D. Στο κινητό
// δεν σκεπάζει ούτε τη σημείωση κάτω αριστερά, και στη μεζονέτα, που έχει και τρίτη ομάδα κουμπιών (επίπεδα).
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { test } from 'node:test';
import { anoixeMeleti, EKTHESE_V3, EPILOGES } from './selida_meleti_ypodoxi.mjs';

const metrise = s => s.trexe(`document.querySelector('#stage').scrollIntoView({ block: 'start', behavior: 'instant' });
  const q = x => document.querySelector('#stage .meleti-v3 ' + x), pl = q('canvas').getBoundingClientRect();
  const R = x => { const b = x.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; };
  const kommeno = x => x.scrollHeight > x.clientHeight + 1 || x.scrollWidth > x.clientWidth + 1;
  const koumpia = [...document.querySelectorAll('#stage .meleti-v3-omades button')];
  const m = q('.meleti-v3-ekdosi'), n = q('.meleti-v3-minima');
  return { skepasmena: koumpia.filter(b => { const r = R(b), e = document.elementFromPoint(r.x + r.w / 2, r.y + r.h / 2); return !b.contains(e); }).map(b => b.textContent),
    plithos: koumpia.length, ypsos: Math.min(...koumpia.map(b => R(b).h)), minima: { ...R(m), kommeno: kommeno(m) },
    simeiosi: { ...R(n), kommeno: kommeno(n), keimeno: n.textContent, orati: getComputedStyle(n).visibility === 'visible' }, fylla: R(q('.v3-fylla-grammi')).y,
    omades: Math.max(...koumpia.map(b => R(b).y + R(b).h)), grammi: R(q('.v3-grammi-epilogis')).y, pl: { x: pl.left, w: pl.width } };`);

/** Μετρά όταν η σελίδα έχει το νέο πλάτος και δύο μετρήσεις στη σειρά βγαίνουν ίδιες (έως 10 s): σταθερή αναμονή μετρά νωρίς σε αργό μηχάνημα. */
async function metriseStathero(s, width) {
  let proin = '', k;
  for (let i = 0; i < 40; i++) {
    await new Promise(r => setTimeout(r, 250));
    const platos = await s.trexe('await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); return innerWidth;');
    k = await metrise(s);
    const tora = JSON.stringify(k);
    if (platos === width && tora === proin) break;
    proin = tora;
  }
  return k;
}

/** Κινητό με αφή (ΣΧΕΔ-ΕΝΙΑΙΟ-39): κουμπιά 44 px, στα 320 px σε τέσσερις σειρές· το μήνυμα από κάτω τους και πάνω από τη σημείωση. */
async function elegxosKinitou(s, onoma = '') {
  await s.cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  for (const width of [700, 390, 320]) {
    await s.cdp('Emulation.setDeviceMetricsOverride', { width, height: 800, deviceScaleFactor: 1, mobile: true });
    const k = await metriseStathero(s, width);
    if (process.env.EIKONA) writeFileSync(`${process.env.EIKONA}${onoma}${width}.png`, await s.eikona());
    assert.ok(k.ypsos >= 44, `${width} px: ύψος αφής ${k.ypsos}`);
    assert.deepEqual(k.skepasmena, [], `${width} px με αφή: κάθε κουμπί πιάνεται στο κέντρο του`);
    assert.ok(k.minima.y >= k.omades && !k.minima.kommeno, `${width} px με αφή: κάτω από τα κουμπιά ${JSON.stringify(k)}`);
    assert.match(k.simeiosi.keimeno, /ευθυγράμμιση/);
    assert.ok(k.simeiosi.orati && !k.simeiosi.kommeno && k.simeiosi.y + k.simeiosi.h <= k.fylla, `${width} px με αφή: η σημείωση ολόκληρη ${JSON.stringify(k)}`);
    assert.ok(k.minima.y + k.minima.h <= k.simeiosi.y, `${width} px με αφή: το μήνυμα τελειώνει πάνω από τη σημείωση ${JSON.stringify(k)}`);
  }
}

test('3D μελέτης 1400 ως 320 px: το μήνυμα έκδοσης δεν σκεπάζει κουμπί, και η γραμμή επιλογής είναι κάτω και από τα δύο', EPILOGES, async () => {
  const s = await anoixeMeleti(1400, {}, EKTHESE_V3);
  try {
    await s.perimene(`document.querySelector('.meleti-v3-ekdosi:not([hidden])') && document.querySelector('.v3-grammi-epilogis')`, 'το 3D του ακινήτου');
    for (const width of [1400, 1200, 1000]) {
      await s.cdp('Emulation.setDeviceMetricsOverride', { width, height: 800, deviceScaleFactor: 1, mobile: false });
      const k = await metriseStathero(s, width);
      if (process.env.EIKONA) writeFileSync(`${process.env.EIKONA}${width}.png`, await s.eikona());
      assert.equal(k.plithos, 4);
      assert.deepEqual(k.skepasmena, [], `${width} px: κάθε κουμπί πιάνεται στο κέντρο του`);
      assert.ok(!k.minima.kommeno && k.minima.x >= k.pl.x && k.minima.x + k.minima.w <= k.pl.x + k.pl.w, `${width} px: ολόκληρο μέσα στο 3D ${JSON.stringify(k)}`);
      assert.ok(k.grammi >= Math.max(k.minima.y + k.minima.h, k.omades), `${width} px: η γραμμή κάτω και από τα δύο ${JSON.stringify(k)}`);
    }
    await elegxosKinitou(s);
  } finally { await s.kleise(); }
});

test('3D μεζονέτας στο κινητό: με τρεις ομάδες κουμπιών το μήνυμα έκδοσης δεν σκεπάζει ούτε κουμπί ούτε τη σημείωση', EPILOGES, async () => {
  const epipeda = [{ orofos: '01', onoma: '1ος', stathmi_m: 0 }, { orofos: '02', onoma: '2ος', stathmi_m: 3 }];
  const s = await anoixeMeleti(700, { epipeda }, EKTHESE_V3, { orofoi: [1, 2] });
  try {
    await s.perimene(`document.querySelector('.meleti-v3-ekdosi:not([hidden])') && document.querySelector('.meleti-v3-epipeda') && /ευθυγράμμιση/.test(document.querySelector('.meleti-v3-minima').textContent)`, 'το 3D της μεζονέτας');
    await elegxosKinitou(s, 'mez');
  } finally { await s.kleise(); }
});
