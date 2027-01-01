// ΕΠΙΠ-ΚΙΝ-01: σελίδα ελέγχων σε κινητό με αφή, κατακόρυφα: η σελίδα δεν βγαίνει έξω από την οθόνη στο πλάι και το μενού
// «Επίπεδα» φαίνεται ολόκληρο. Στοιχείο πιο φαρδύ από την οθόνη αφήνει τον browser να κυλήσει ή να μεγεθύνει τη σελίδα στο
// πλάι, και τότε κόβονται τα ονόματα στα αριστερά. Και τα ονόματα των «Επιπέδων 3D» έχουν χώρο να διαβαστούν: οι μετρήσεις δίπλα
// τους τα στρίμωχναν στα 79 px, σπασμένα σε πολλές γραμμές.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { PROEPILOGI } from '../../public/proepilogi.js';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { glb, pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 180_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };

/** Έργο σε μέγεθος αληθινού: 8 όροφοι, 24 επίπεδα 3D με μακριά ονόματα και μετρήσεις, 12 επίπεδα κάτοψης, 6 έλεγχοι, φαρδείς πίνακες. */
function megaliVasi() {
  const vasi = pseytikiVasi({ klasi: true, akinita: true }), ix = JSON.parse(vasi[`montela/${PROEPILOGI}/index`]), e = vasi[`erga/${PROEPILOGI}`];
  const OMADES = ['ΦΕΡΩΝ_ΟΡΓΑΝΙΣΜΟΣ', 'ΗΛΕΚΤΡΟΛΟΓΙΚΑ_ΑΣΘΕΝΗ_ΡΕΥΜΑΤΑ', 'ΑΠΟΧΕΤΕΥΣΗ_ΟΜΒΡΙΩΝ_ΥΔΑΤΩΝ', 'ΔΙΑΜΟΡΦΩΣΗ_ΠΕΡΙΒΑΛΛΟΝΤΟΣ_ΧΩΡΟΥ'];
  const ylika = Array.from({ length: 24 }, (_, i) => ({ layer: `${OMADES[i % 4]}_ΔΟΚΙΜΑΣΤΙΚΟ_ΕΠΙΠΕΔΟ_${i + 1}`, layer_rgb: '#3c78c8', yliko_rgb: '#88aacc', tzami: false, kleisto: true }));
  const f8 = [1, 2, 3, 4, 5, 6, 7, 8], onoma = f => `${f}ος όροφος, στάθμη δοκιμής`;
  ix.orofoi = f8.map(f => {
    const h = (f - 1) * 3, b = glb(ylika.map((_, y) => ({ n: `ΣΤΟΙΧΕΙΟ_${f}_${y}`, ifc: 'IfcBuildingElementProxy', y, bb: [y % 5, h, -1 - y / 5, y % 5 + 0.5, h + 2, -0.6 - y / 5] })), ylika);
    const sha = createHash('sha256').update(b).digest('hex');
    vasi[`montela/${PROEPILOGI}/${f}`] = JSON.stringify({ sha, b64: b.toString('base64') });
    return { id: String(f), onoma: onoma(f), stathmes: { L: h, tomi: h + 1 }, bbox: [-5, h, -10, 5, h + 3, 0], trigwna: 12 * ylika.length, sha256: sha };
  });
  Object.assign(ix, { layers: Object.fromEntries(ylika.map(y => [y.layer, y.layer_rgb])), materials: ylika,
    metriseis_epipedon: Object.fromEntries(ylika.map(y => [y.layer, { ogkos_m3: 12345.6, emvadon_m2: 98765.4, vathos_m: 1.25 }])) });
  vasi[`montela/${PROEPILOGI}/index`] = JSON.stringify(ix);
  const ergo = JSON.parse(e.ergo), katopsi = JSON.parse(e.katopsi), nok = JSON.parse(e.elegxoi.nok);
  ergo.titlos = 'Δοκιμαστικό έργο με μακρύ τίτλο, δύο κτίρια και υπόγειο'; ergo.orofoi = f8.map(f => ({ ...ergo.orofoi[0], f, name: `${f}ΟΣ ΟΡΟΦΟΣ` }));
  katopsi.layers.push(...Array.from({ length: 11 }, (_, i) => ({ id: `l${i}`, name: `Δοκιμαστικό επίπεδο κάτοψης ${i + 1}`, sw: '#999', key: String(i % 10), z: 1 })));
  katopsi.floors = Object.fromEntries(f8.map(f => [f, katopsi.floors[1]]));
  const stiles = Array.from({ length: 12 }, (_, i) => `ΣΤΗΛΗ ${i + 1}`), o = nok.V.m.orofoi[1];
  o.tab = { cols: stiles, rows: [stiles] }; o.tab2 = { t: o.tab2.t, cols: stiles, rows: [stiles, stiles], gr: [null, null] };
  o.note = 'Μακριά σημείωση ορόφου, για να τυλιχτεί σε περισσότερες γραμμές στο κινητό. '.repeat(3);
  nok.V.m.orofoi = Object.fromEntries(f8.map(f => [f, o]));
  ergo.arxeia = ['katopsi.js']; e.elegxoi = {};
  for (let i = 1; i <= 6; i++) {
    const id = i === 1 ? 'nok' : `nok${i}`;
    ergo.arxeia.push(`elegxos_${id}.js`); e.elegxoi[id] = JSON.stringify({ ...nok, id, titlos: `Δοκιμαστικός έλεγχος ${i}`, syntomo: `ΕΛΕΓΧΟΣ ${i}` });
  }
  Object.assign(e, { ergo: JSON.stringify(ergo), katopsi: JSON.stringify(katopsi) });
  return vasi;
}

/** Πόσο βγαίνει η σελίδα στο πλάι, ποια στοιχεία φταίνε (όσα δεν τα κόβει ή τα κυλά πρόγονος), τι κόβεται από το μενού και ποια
 *  μακριά ονόματα έχουν κάτω από STENO_PX. */
const STENO_PX = 160;
const metra = s => s.trexe(`const W = innerWidth, onoma = e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\\s+/).join('.') : '');
  const kovetai = e => { for (let p = e.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) if (getComputedStyle(p).overflowX !== 'visible') return true; return false; };
  const ola = [...document.body.querySelectorAll('*')].filter(e => e.checkVisibility({ visibilityProperty: true })).map(e => [e, e.getBoundingClientRect()]).filter(([, r]) => r.width && r.height);
  const exo = ola.filter(([e, r]) => (r.right > W + 1 || r.left < -1) && !kovetai(e)).map(([e, r]) => onoma(e) + ' ' + Math.round(r.left) + '…' + Math.round(r.right));
  const menou = [...document.querySelectorAll('#lyp button')].filter(b => b.getClientRects().length).map(b => [b, b.getBoundingClientRect()]);
  const lyp = document.querySelector('#lyp');
  const stena = [...document.querySelectorAll('#v3layers .k-ep-on')].filter(e => e.getClientRects().length && e.getBoundingClientRect().width < ${STENO_PX} && e.textContent.length > 12).map(e => e.textContent + ' ' + Math.round(e.getBoundingClientRect().width));
  return { platos: W, selida: document.documentElement.scrollWidth, vv: [visualViewport.width, visualViewport.scale], exo: exo.slice(0, 12), koumpia: menou.length,
    menou: menou.filter(([, r]) => r.left < 0 || r.right > W).map(([b, r]) => b.textContent.trim() + ' ' + Math.round(r.left) + '…' + Math.round(r.right)), lyp: [lyp.scrollWidth, lyp.clientWidth], stena };`);

for (const [platos, megalo] of [[390, false], [390, true], [412, true]]) {
  test(`κινητό ${platos} px${megalo ? ', έργο σε αληθινό μέγεθος' : ''}: καμία πλάγια κύλιση, «Επίπεδα» ολόκληρα στην οθόνη, σε Κάτοψη / 3D / Κάτοψη + 3D`, EPILOGES, async () => {
    const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: megalo ? megaliVasi() : pseytikiVasi({ klasi: true, xoroi: true, akinita: true }), platos, ypsos: 844 });
    try {
      await s.cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
      await s.cdp('Emulation.setDeviceMetricsOverride', { width: platos, height: 844, deviceScaleFactor: 2, mobile: true });
      await s.perimene(`document.querySelector('.v3bar .k-perissotera') && matchMedia('(pointer: coarse)').matches`);
      await s.klik('#lyt');   // στο κινητό τα «Επίπεδα» ξεκινούν κλειστά
      const ap = {};
      for (const p of await s.trexe(`return [...document.querySelectorAll('#prov [data-p]')].map(b => b.dataset.p);`)) {
        await s.trexe(`document.querySelector('#prov [data-p="${p}"]').click();`);
        if (p !== 'katopsi') await s.perimene(`document.querySelector('#v3layers .k-ep-gr') && document.querySelector('#v3msg').hidden`);
        await s.trexe(`await new Promise(r => setTimeout(r, 300));`);
        ap[p] = await metra(s);
        if (process.env.EIKONA) writeFileSync(`${process.env.EIKONA}_${platos}_${p}.png`, await s.eikona());
      }
      const lathi = Object.entries(ap).filter(([, m]) => m.selida > m.platos || m.platos !== platos || m.exo.length || m.menou.length || m.lyp[0] > m.lyp[1] || m.stena.length);
      assert.equal(Object.keys(ap).length, 3);
      assert.ok(Object.values(ap).every(m => m.koumpia > 3), 'τα «Επίπεδα» είναι ανοιχτά σε κάθε προβολή');
      if (megalo) assert.ok(ap['3d'].koumpia >= 24, `κουμπιά στο μενού: ${ap['3d'].koumpia}`);
      assert.deepEqual(lathi, [], JSON.stringify(ap, null, 1));
    } finally { await s.kleise(); }
  });
}
