// ΚΑΤ-ΒΟΡ + ΑΞ-01 στην αληθινή σελίδα, σε Chromium: βέλος βορρά από το geo της μελέτης (ψεύτικη βάση, αληθινή τιμή), κύβος με
// την ίδια τιμή, σύμβολο αξόνων στα pixel της οθόνης.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';
import { PROEPILOGI } from '../../public/proepilogi.js';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 240_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const FORTOSE = `window.__v3 && document.querySelector('#v3msg').hidden && __v3.oratoiOrofoi().length`;
const TRUE_NORTH = 0.7243;   // IFC MapConversion + σύγκλιση ΤΜ87 (υπολογίζεται στο v3_vorras.test.mjs)
const KLEIDI = `meletes/${PROEPILOGI}/K-QQ-2_03/json`;
const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;") : k);

/** geo: ό,τι έχει η μελέτη στη βάση· undefined = η μελέτη λείπει από τη βάση. */
async function anoixe({ query = '', geo, alles = [], kathysterisi = 0 } = {}) {
  const vasi = pseytikiVasi(), E = JSON.parse(vasi[`erga/${PROEPILOGI}`].ergo);
  E.meletes = [...alles, { kwd: 'K-QQ-2.03' }];
  vasi[`erga/${PROEPILOGI}`].ergo = JSON.stringify(E);
  if (geo !== undefined) vasi[KLEIDI] = JSON.stringify({ geo });
  const al = kathysterisi ? (p, k) => (p === '/fortotis.js' ? k.replace('const s = await get(ref(db, `meletes/', `await new Promise(r => { window.__stile = r; }); const s = await get(ref(db, \`meletes/`) : allagi(p, k)) : allagi;
  return anoixeSelida({ publicRiza: PUBLIC, vasi, query, allagi: al });
}
/** Η γωνία που ΦΑΙΝΕΤΑΙ: από τον πίνακα μετασχηματισμού στην οθόνη, δεξιόστροφα από το πάνω. */
const velos = s => s.trexe(`const m = document.querySelector('#northr').getScreenCTM(), l = document.querySelector('#northl').getCTM(), n = document.querySelector('#north'), b = n.getBoundingClientRect(),
  p = document.querySelector('#plan').getBoundingClientRect(), z = document.querySelector('.plate .zoom').getBoundingClientRect(), c = document.querySelector('#north svg').getCTM();
  return { deg: Math.atan2(m.b, m.a) * 180 / Math.PI, orato: !n.hidden && b.width > 40, mesa: b.left >= p.left && b.right <= p.right && b.top >= p.top && b.bottom <= p.bottom, kato: b.top >= z.bottom,
    gramma: document.querySelector('#northl').transform.baseVal.getItem(0).matrix.e, pano: document.querySelector('#northl').transform.baseVal.getItem(0).matrix.f };`);
const lathi = s => s.konsola.filter(k => !/GPU stall|GL Driver|GPU-process/i.test(k));

test('ΚΑΤ-ΒΟΡ κάτοψη: βέλος = TrueNorth (0,1°), πάντα ορατό σε όροφο / ζουμ, ίδιο σύμβολο με το meleti.html', EPILOGES, async () => {
  const s = await anoixe({ geo: { vorras_deg: -0.7243 } });
  try {
    await s.perimene(`!document.querySelector('#north').hidden`);
    const elegxos = async pote => {
      const v = await velos(s);
      assert.ok(Math.abs(v.deg - TRUE_NORTH) < 0.1, `${pote}: ${v.deg}`);
      assert.ok(v.orato && v.mesa && v.kato, `${pote}: ${JSON.stringify(v)}`);
      assert.ok(v.gramma > 0 && v.pano < -19.9, 'το «Β» στη μύτη του βέλους');
    };
    await elegxos('αρχή');
    await s.klik('#zin'); await s.klik('#zin'); await elegxos('ζουμ');
    await s.pliktro('2'); await elegxos('όροφος 2');
    const sym = f => /<svg viewBox="-30 -30 60 60"[^>]*>([\s\S]*?)<\/svg>/.exec(readFileSync(join(PUBLIC, f), 'utf8'))[1];
    assert.equal(sym('index.html'), sym('meleti.html'));
    assert.deepEqual(lathi(s), []);
  } finally { await s.kleise(); }
});

test('ΚΑΤ-ΒΟΡ κύβος = βέλος: η ίδια τιμή, και κλικ στην έδρα ΝΟΤΟΣ → κοιτάζω προς τον βορρά του βέλους', EPILOGES, async () => {
  // μεγάλη γωνία: ένα λάθος πρόσημο φαίνεται καθαρά
  const s = await anoixe({ query: '?provoli=dipla', geo: { vorras_deg: -20 } });
  try {
    await s.perimene(FORTOSE);
    const v = await velos(s);
    assert.ok(v.orato && Math.abs(v.deg - 20) < 0.1);
    assert.equal(await s.trexe(`return __v3.kyvos.vorras();`), 20);
    const [x, y] = await s.trexe(`const cv = document.querySelector('#v3'); cv.scrollIntoView({block: 'center'}); const b = cv.getBoundingClientRect(), c = __v3.eswteriko.camera;
      const a = ${20} * Math.PI / 180, p = c.position.clone().set(-Math.sin(a) * .5, 0, Math.cos(a) * .5).applyQuaternion(c.quaternion.clone().invert());
      return [b.right - 10 - 48 + p.x / .95 * 48, b.top + 10 + 48 - p.y / .95 * 48];`);
    await s.klikSe(x, y);
    const thea = `(() => { const d = __v3.eswteriko.camera.position.clone(); __v3.eswteriko.camera.getWorldDirection(d); return d; })()`;
    await s.perimene(`Math.abs(${thea}.y) < 1e-3`, 'η κάμερα έφτασε στην όψη ΝΟΤΟΣ');
    await new Promise(r => setTimeout(r, 600));
    const az = await s.trexe(`const d = ${thea}; return Math.atan2(d.x, -d.z) * 180 / Math.PI;`);
    assert.ok(Math.abs(az - v.deg) < 0.1, `κύβος ${az} ≠ βέλος ${v.deg}`);
    assert.deepEqual(lathi(s), []);
  } finally { await s.kleise(); }
});

test('ΚΑΤ-ΒΟΡ η μελέτη αργεί: το 3D ανοίγει χωρίς να περιμένει, ο κύβος παίρνει τον βορρά μόλις έρθει', EPILOGES, async () => {
  const s = await anoixe({ query: '?provoli=dipla', geo: { vorras_deg: -20 }, kathysterisi: 1 });
  try {
    await s.perimene(FORTOSE);
    assert.deepEqual([await s.trexe(`return document.querySelector('#north').hidden;`), await s.trexe(`return __v3.kyvos.vorras();`)], [true, 0]);
    await s.trexe(`window.__stile();`);
    await s.perimene(`!document.querySelector('#north').hidden`);
    assert.equal(await s.trexe(`return __v3.kyvos.vorras();`), 20);
  } finally { await s.kleise(); }
});

test('ΚΑΤ-ΒΟΡ χωρίς βορρά στη βάση: κανένα βέλος (ποτέ ψεύτικο 0), η σελίδα δουλεύει· μελέτη χωρίς geo → η επόμενη', EPILOGES, async () => {
  for (const geo of [undefined, {}]) {
    const s = await anoixe({ geo });
    try {
      await s.perimene(`performance.getEntriesByType('resource').some(r => decodeURIComponent(r.name).includes('/meletes/'))`);
      await new Promise(r => setTimeout(r, 300));
      assert.equal(await s.trexe(`return document.querySelector('#north').hidden && getComputedStyle(document.querySelector('#north')).display === 'none';`), true);
      assert.equal(await s.trexe(`return document.querySelector('#fname').textContent;`), '1ΟΣ');
    } finally { await s.kleise(); }
  }
  const s = await anoixe({ geo: { vorras_deg: -0.7243 }, alles: [{ kwd: 'K-QQ-1.01' }] });
  try { await s.perimene(`!document.querySelector('#north').hidden`); } finally { await s.kleise(); }
});

test('ΑΞ-01 στην οθόνη: από πάνω το κόκκινο X πάει δεξιά και το πράσινο Y πάνω, κάτω αριστερά στο 3D, φωτεινό και σκοτεινό θέμα', EPILOGES, async () => {
  const s = await anoixe({ query: '?provoli=3d', geo: { vorras_deg: -0.7243 } });
  try {
    await s.perimene(FORTOSE);
    for (const thema of ['light', 'dark']) {
      await s.cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: thema }] });
      await s.klik('#v3top');
      await new Promise(r => setTimeout(r, 1500));
      await s.trexe(`document.querySelector('#v3').scrollIntoView({block: 'end'});`);
      await new Promise(r => setTimeout(r, 300));
      const png = (await s.eikona()).toString('base64');
      const k = await s.trexe(`const i = new Image(); i.src = 'data:image/png;base64,${png}'; await i.decode();
        const b = document.querySelector('#v3').getBoundingClientRect(), c = document.createElement('canvas'); c.width = c.height = 84;
        const g = c.getContext('2d'); g.drawImage(i, Math.round(b.left) + 8, Math.round(b.bottom) - 92, 84, 84, 0, 0, 84, 84);
        const d = g.getImageData(0, 0, 84, 84).data, mesos = f => { let n = 0, x = 0, y = 0; for (let j = 0; j < 84 * 84; j++) if (f(d[j * 4], d[j * 4 + 1], d[j * 4 + 2])) { n++; x += j % 84; y += j / 84 | 0; } return { n, x: x / n - 42, y: 42 - y / n }; };
        return { x: mesos((r, g, b) => Math.abs(r - 211) < 12 && Math.abs(g - 47) < 12 && Math.abs(b - 47) < 12), y: mesos((r, g, b) => Math.abs(r - 46) < 12 && Math.abs(g - 139) < 12 && Math.abs(b - 61) < 12) };`);
      assert.ok(k.x.n > 30 && k.x.x > 8 && Math.abs(k.x.y) < 3, `${thema} X: ${JSON.stringify(k)}`);
      assert.ok(k.y.n > 30 && k.y.y > 8 && Math.abs(k.y.x) < 3, `${thema} Y: ${JSON.stringify(k)}`);
    }
    assert.deepEqual(lathi(s), []);
  } finally { await s.kleise(); }
});
