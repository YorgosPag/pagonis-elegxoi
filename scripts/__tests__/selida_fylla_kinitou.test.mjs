// Κινητό, σε Chromium, στα 390 px: τα πάνελ πάνω στο 3D της μελέτης ανοίγουν ένα τη φορά, ως αδιαφανές φύλλο κάτω,
// χωρίς επικάλυψη, με πραγματικά κλικ (CDP). Στην αληθινή σελίδα και με το αληθινό CSS (koino.css, tokens) και τα αληθινά
// modules των πάνελ (gonia_elegxon.js, simeia_3d.js)· τα πάνελ θεμάτων / επιλογής με τις ίδιες κλάσεις και θέσεις με τα modules
// τους (themata_meleti.js, grammi_epilogis.js). Στα 1400 px τίποτα δεν αλλάζει.
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 120_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };

/** Ένα πλαίσιο 3D όπως της μελέτης (meleti3d_selida.js: div.meleti-v3, absolute inset 0) πάνω από τη σελίδα, με τα πάνελ της. */
async function stise(s, platos) {
  await s.cdp('Emulation.setDeviceMetricsOverride', { width: platos, height: 700, deviceScaleFactor: 1, mobile: false });
  await s.trexe(`
    const [{ fyllaKinitou }, { valeStiGonia }, { ypomnimaSimeion }] = await Promise.all(
      ['./v3/fylla_kinitou.js', './v3/gonia_elegxon.js', './v3/simeia_3d.js'].map(m => import(m)));
    // η μελέτη γεμίζει την οθόνη χωρίς κύλιση: καμία μπάρα κύλισης της σελίδας δεν τρώει πλάτος από το πλαίσιο
    document.documentElement.style.overflow = 'hidden'; document.body.style.overflow = 'hidden';
    const stage = document.createElement('div');
    stage.id = 'dokimi-stage';
    stage.style.cssText = 'position:fixed;inset:0;z-index:1000;background:var(--bg)';
    const pl = document.createElement('div');
    pl.className = 'meleti-v3'; pl.style.cssText = 'position:absolute;inset:0;z-index:1';
    const c = document.createElement('canvas'); c.style.cssText = 'display:block;width:100%;height:100%';
    pl.append(c); stage.append(pl); document.body.append(stage);
    // «Προβολή»: η γωνία ελέγχων όπως φάνηκε σε στιγμιότυπο κινητού του Γιώργου (25/12), όπου ψήλωνε ως τη μέση της οθόνης
    // και σκέπαζε με ημιδιάφανο φόντο τα «Θέματα», την «Επιλογή» και το «Υπόμνημα»: Ήλιος / Νύχτα, επιλογή χώρου με όψεις
    // Α / Β / Γ / Δ, «Ανάπτυγμα», «Γενική», ολισθητής, «Άνοιγμα φύλλων», ρολά 0 / 50 / 100 % και μακρύ μήνυμα της μελέτης
    const ctl = document.createElement('div'); ctl.id = 'dokimi-ctl';
    ctl.style.cssText = 'background:var(--plan-veil);padding:8px;width:340px';
    ctl.innerHTML = '<button type="button" class="k-btn">Ήλιος</button><button type="button" class="k-btn">Νύχτα</button>'
      + '<select><option>χώρος · κουζίνα – σαλόνι</option></select>' + ['Α', 'Β', 'Γ', 'Δ', 'Ανάπτυγμα ▸', 'Γενική'].map(t => '<button type="button" class="k-btn">' + t + '</button>').join('')
      + '<label><input type="range"> χωρίς</label><button type="button" class="k-btn">Άνοιγμα φύλλων</button>'
      + '<span>Ρολά</span>' + ['0 %', '50 %', '100 %'].map(t => '<button type="button" class="k-btn">' + t + '</button>').join('') + '<input type="range">'
      + '<details><summary>Χωρίς πηγή (13): ρολά χωρίς άρθρωση</summary></details>';
    valeStiGonia(pl, ctl, 'selida');
    const m = document.createElement('p'); m.className = 'meleti-v3-minima'; m.style.cssText = 'margin:0;background:var(--card)';
    m.textContent = 'Οι στρώσεις της μελέτης μπήκαν με ευθυγράμμιση στο όριο του ακινήτου (θέσεις κατά προσέγγιση εκατοστών).';
    valeStiGonia(pl, m, 'minima');
    ypomnimaSimeion(document, pl);
    const th = document.createElement('section');
    th.className = 'meleti-v3-themata';
    th.style.cssText = 'position:absolute;right:12px;top:132px;width:min(340px,92%);max-height:calc(100% - 144px);overflow:auto;background:var(--panel);z-index:3';
    th.innerHTML = '<h3>Θέματα</h3><button type="button" class="k-btn" id="dokimi-neo">+ Νέο θέμα</button>' + '<p>θέμα</p>'.repeat(20);
    const ge = document.createElement('div');
    ge.className = 'v3-grammi-epilogis'; ge.textContent = 'Επιλογή: τοίχος';
    ge.style.cssText = 'position:absolute;left:10px;top:48px;z-index:3;max-width:calc(100% - 136px);background:var(--card)';
    const e = document.createElement('p'); e.className = 'meleti-v3-ekdosi'; e.textContent = 'Έκδοση μοντέλου: ίδια';
    e.style.cssText = 'position:absolute;left:12px;top:12px;margin:0;max-width:70%;z-index:4';
    pl.append(th, ge, e);
    // «▤ Πίνακες» της σελίδας, έξω από το 3D (στη μελέτη #tdockb, κάτω δεξιά): μπαίνει στη γραμμή των φύλλων
    const pin = document.createElement('button'); pin.type = 'button'; pin.id = 'dokimi-pinakes'; pin.textContent = '▤ Πίνακες';
    pin.style.cssText = 'position:fixed;right:8px;bottom:60px;z-index:1001';
    pin.onclick = () => { window.__pinakes = (window.__pinakes || 0) + 1; };
    document.body.append(pin);
    window.__fyl = fyllaKinitou(pl, { proxy: [{ etiketa: 'Πίνακες', stoxos: pin }] });`);
}
/** Τα ορατά (visibility, display, μέγεθος) από τα πάνελ, τη γραμμή και τα μηνύματα, με το ορθογώνιο και το φόντο τους. */
const orata = s => s.trexe(`
  const SEL = { epilogi: '.v3-grammi-epilogis', provoli: '.v3-gonia-elegxon', themata: '.meleti-v3-themata', ypomnima: '.v3-simeia-ypomnima',
    grammi: '.v3-fylla-grammi', ekdosi: '.meleti-v3-ekdosi' };
  const out = {};
  for (const [k, q] of Object.entries(SEL)) {
    const el = document.querySelector('#dokimi-stage ' + q), cs = el && getComputedStyle(el), r = el?.getBoundingClientRect();
    if (!el || cs.visibility === 'hidden' || cs.display === 'none' || !r.width || !r.height) continue;
    out[k] = { l: r.left, t: r.top, r: r.right, b: r.bottom, bg: cs.backgroundColor };
  }
  return out;`);
const epikalyptontai = (a, b) => a.l < b.r - 0.5 && b.l < a.r - 0.5 && a.t < b.b - 0.5 && b.t < a.b - 0.5;
function xorisEpikalypsi(o, pote) {
  const k = Object.keys(o);
  for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++)
    assert.ok(!epikalyptontai(o[k[i]], o[k[j]]), `${pote}: το «${k[i]}» επικαλύπτει το «${k[j]}» ${JSON.stringify([o[k[i]], o[k[j]]])}`);
}
const adiafanes = bg => !/rgba\(.*,\s*0?\.\d+\)$|transparent/.test(bg);

test('κινητό 390 px: ένα πάνελ τη φορά, αδιαφανές φύλλο κάτω, καμία επικάλυψη, πραγματικά κλικ και Esc', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi(), platos: 390, ypsos: 700 });
  try {
    await stise(s, 390);
    let o = await orata(s);
    assert.deepEqual(Object.keys(o).sort(), ['ekdosi', 'grammi'], `στην αρχή μόνο η γραμμή και το μήνυμα έκδοσης: ${JSON.stringify(o)}`);
    xorisEpikalypsi(o, 'αρχή');
    assert.ok(Math.abs(o.grammi.b - 700) < 1 && o.grammi.l === 0 && Math.abs(o.grammi.r - 390) < 1, `γραμμή κάτω, όλο το πλάτος: ${JSON.stringify(o.grammi)}`);
    assert.equal(await s.trexe(`return getComputedStyle(document.querySelector('#dokimi-stage .meleti-v3-minima')).visibility;`), 'visible',
      'το μήνυμα της γωνίας μένει ορατό με όλα κλειστά');
    const mr = await s.trexe(`const r = document.querySelector('#dokimi-stage .meleti-v3-minima').getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom };`);
    xorisEpikalypsi({ ...o, minima: mr }, 'αρχή, μακρύ μήνυμα της μελέτης');

    for (const id of ['themata', 'provoli', 'ypomnima', 'epilogi']) {
      await s.klik(`#dokimi-stage .v3-fylla-grammi [data-fyllo="${id}"]`);
      await s.perimene(`document.querySelector('#dokimi-stage .meleti-v3').dataset.fyllo === ${JSON.stringify(id)}`, `άνοιξε το «${id}»`, 5_000);
      o = await orata(s);
      assert.deepEqual(Object.keys(o).sort(), [id, 'grammi'].sort(), `ανοιχτό «${id}»: μόνο αυτό και η γραμμή (${JSON.stringify(o)})`);
      xorisEpikalypsi(o, id);
      const f = o[id];
      assert.ok(f.l <= 0.5 && f.r >= 389.5, `«${id}»: όλο το πλάτος`);
      assert.ok(Math.abs(f.b - o.grammi.t) < 1, `«${id}»: ακουμπά στη γραμμή`);
      assert.ok(f.b - f.t <= 0.55 * 700 + 1, `«${id}»: ως 55% του ύψους`);
      assert.ok(adiafanes(f.bg), `«${id}»: αδιαφανές φόντο (${f.bg})`);
      assert.equal(await s.trexe(`return document.querySelector('#dokimi-stage .v3-fylla-grammi [data-fyllo="${id}"]').getAttribute('aria-expanded');`), 'true');
    }
    // μέσα στο φύλλο «Θέματα» τα κουμπιά πατιούνται (τίποτα δεν τα σκεπάζει)
    await s.klik('#dokimi-stage .v3-fylla-grammi [data-fyllo="themata"]');
    await s.perimene(`document.querySelector('#dokimi-stage .meleti-v3').dataset.fyllo === 'themata'`, 'ξανά «Θέματα»', 5_000);
    await s.trexe(`document.querySelector('#dokimi-neo').onclick = () => { window.__neo = (window.__neo || 0) + 1; };`);
    await s.klik('#dokimi-neo');
    assert.equal(await s.trexe('return window.__neo;'), 1, 'το «+ Νέο θέμα» πατήθηκε μέσα στο φύλλο');
    // «Πίνακες»: το κουμπί της σελίδας κρύβεται και πατιέται από τη γραμμή (κλείνει πρώτα το ανοιχτό φύλλο)
    assert.equal(await s.trexe(`return getComputedStyle(document.querySelector('#dokimi-pinakes')).display;`), 'none', 'το «Πίνακες» της σελίδας κρύβεται πίσω από τη γραμμή');
    await s.klik('#dokimi-stage .v3-fylla-grammi [data-proxy]');
    assert.equal(await s.trexe('return window.__pinakes;'), 1, 'το «Πίνακες» πατήθηκε από τη γραμμή');
    assert.ok(!('fyllo' in await s.trexe(`return { ...document.querySelector('#dokimi-stage .meleti-v3').dataset };`)), 'με το «Πίνακες» κλείνει το φύλλο');
    await s.klik('#dokimi-stage .v3-fylla-grammi [data-fyllo="themata"]');
    await s.perimene(`document.querySelector('#dokimi-stage .meleti-v3').dataset.fyllo === 'themata'`, 'ξανά «Θέματα» πριν το ✕', 5_000);
    // κλείσιμο: ✕, μετά Esc
    await s.klik('#dokimi-stage .v3-fylla-kleisimo');
    await s.perimene(`!('fyllo' in document.querySelector('#dokimi-stage .meleti-v3').dataset)`, 'έκλεισε με ✕', 5_000);
    await s.klik('#dokimi-stage .v3-fylla-grammi [data-fyllo="ypomnima"]');
    await s.perimene(`document.querySelector('#dokimi-stage .meleti-v3').dataset.fyllo === 'ypomnima'`, 'άνοιξε το «Υπόμνημα»', 5_000);
    for (const type of ['keyDown', 'keyUp']) await s.cdp('Input.dispatchKeyEvent', { type, key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await s.perimene(`!('fyllo' in document.querySelector('#dokimi-stage .meleti-v3').dataset)`, 'έκλεισε με Esc', 5_000);
    assert.deepEqual(Object.keys(await orata(s)).sort(), ['ekdosi', 'grammi']);
  } finally { await s.kleise(); }
});

test('1400 px: καμία αλλαγή· γραμμή κρυφή, τα πάνελ στις θέσεις τους', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi(), platos: 1400, ypsos: 700 });
  try {
    await stise(s, 1400);
    const o = await orata(s);
    assert.deepEqual(Object.keys(o).sort(), ['ekdosi', 'epilogi', 'provoli', 'themata', 'ypomnima'], JSON.stringify(o));
    assert.ok(Math.abs(o.themata.r - (1400 - 12)) < 1 && Math.abs(o.themata.t - 132) < 1, `θέματα πάνω δεξιά όπως πριν: ${JSON.stringify(o.themata)}`);
    assert.ok(Math.abs(o.epilogi.t - 48) < 1 && Math.abs(o.epilogi.l - 10) < 1, 'γραμμή επιλογής όπως πριν');
    assert.notEqual(await s.trexe(`return getComputedStyle(document.querySelector('#dokimi-pinakes')).display;`), 'none', 'το «Πίνακες» της σελίδας μένει στη θέση του');
  } finally { await s.kleise(); }
});
