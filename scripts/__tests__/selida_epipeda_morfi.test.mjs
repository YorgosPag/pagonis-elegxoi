// ΣΧΕΔ-ΕΝΙΑΙΟ-34 (ADR-0021, σημείο 6), στις αληθινές σελίδες: τα «Επίπεδα» της Κάτοψης, του 3D και της μελέτης βγαίνουν από το ίδιο
// στοιχείο (v3/lista_epipedon.js) και δείχνουν ίδια· κανένα όνομα κομμένο· κλικ, ομάδα, «Μόνο», «Όλα / Κανένα», μνήμη, πλήκτρα.
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { anoixeMeleti } from './selida_meleti_ypodoxi.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 120_000, concurrency: false, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
// Το headless δηλώνει «χωρίς ποντίκι»: ποντίκι = hover + fine, αφή = none + coarse (blink: HoverType / PointerType).
const syskevi = pontiki => ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', `--blink-settings=primaryHoverType=${pontiki ? 2 : 1},availableHoverTypes=${pontiki ? 2 : 1},primaryPointerType=${pontiki ? 4 : 2},availablePointerTypes=${pontiki ? 4 : 2}`];
const elegxoi = (platos, query = '', pontiki = true) => anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi({ klasi: true }), platos, query, orismata: syskevi(pontiki) });
const GRAMMI = { kat: '#layers .k-ep-k[data-ep-k]', '3d': '#v3layers .k-ep-k', meleti: '#layers .k-ep-k[data-ep-k]' };

/** Η υπογραφή της λίστας (κλάσεις, ρόλος, κομμάτια, ντύσιμο) και ό,τι δεν χωρά στη γραμμή του. */
const metrise = (s, lista, grammi) => s.trexe(`
  const l = document.querySelector('${lista}'), g = document.querySelector('${grammi}'), k = document.querySelector('${lista} .k-ep-ck');
  const st = e => { const c = getComputedStyle(e); return [c.fontSize, c.fontWeight, c.borderTopWidth, c.borderRadius, c.paddingLeft, c.minHeight, c.gap].join(' '); };
  const kommatia = e => [...e.children].map(x => (x.getAttribute('class') || x.tagName).replace('v3-eik ', '')).filter(x => !['KBD', 'k-ep-xr'].includes(x)).join();
  const lathi = [];
  for (const b of l.querySelectorAll('button')) {
    if (!b.getClientRects().length) continue;
    const on = b.querySelector('.k-ep-on') || b, r = document.createRange(); r.selectNodeContents(on);
    if (r.getBoundingClientRect().right > b.getBoundingClientRect().right + 1 || b.scrollWidth > b.clientWidth + 1) lathi.push('ξεχειλίζει: ' + b.textContent);
    if (b.getBoundingClientRect().right > document.documentElement.clientWidth) lathi.push('έξω από την οθόνη: ' + b.textContent);
    for (const x of on.textContent.split(/\\s+/)) {
      const i = on.textContent.indexOf(x), t = on.firstChild; if (!x || on === b || !t) continue;
      r.setStart(t, i); r.setEnd(t, i + x.length);
      if (new Set([...r.getClientRects()].map(q => Math.round(q.top))).size > 1 && !/[-/]/.test(x)) lathi.push('λέξη στα δύο: ' + x);
    }
  }
  // «Κάτοψη / 3D / Αναπτύγματα»: με λέξεις ή, στη «Συμπαγή», με εικονίδια· ποτέ κενό κουμπί
  const orato = e => e && e.getClientRects().length && e.getBoundingClientRect().width > 4;
  for (const b of document.querySelectorAll('#menu .views button')) if (!orato(b.querySelector('.v3-eik')) && !orato(b.querySelector('.v3-et'))) lathi.push('κενό κουμπί: ' + b.id);
  return { morfi: { rolos: g.getAttribute('role'), grammi: st(g), kommatia: kommatia(g), omada: st(k), kommatiaOmadas: kommatia(k), rolosOmadas: k.getAttribute('role'), pano: l.querySelectorAll('.k-ep-ola > button.k-btn:not(.k-ep-prin)').length },
    kefalida: document.querySelector('#lyt').textContent.trim(), platos: Math.round((document.querySelector('#lyp') || document.querySelector('#menu')).getBoundingClientRect().width), lathi };`);
const checked = (s, e) => s.trexe(`return document.querySelector(${JSON.stringify(e)}).getAttribute('aria-checked');`);

for (const [platos, pontiki] of [[1400, true], [1200, false], [1000, false], [1000, true], [390, false]]) {
  test(`${platos} px, ${pontiki ? 'ποντίκι' : 'αφή'}: Κάτοψη, 3D και μελέτη από το ίδιο στοιχείο, ίδια κεφαλίδα και πλάτος, κανένα όνομα κομμένο`, EPILOGES, async () => {
    const r = {};
    for (const [onoma, anoixe, lista] of [['kat', () => elegxoi(platos, '', pontiki), '#layers'], ['3d', () => elegxoi(platos, '?provoli=3d', pontiki), '#v3layers'], ['meleti', () => anoixeMeleti(platos, {}, undefined, { orismata: syskevi(pontiki) }), '#layers']]) {
      const s = await anoixe();
      try {
        assert.equal(await s.trexe(`return matchMedia('(hover:hover) and (pointer:fine)').matches;`), pontiki, 'η συσκευή του τεστ');
        await s.perimene(`document.querySelector('${GRAMMI[onoma]}')`, 'τα επίπεδα: ' + onoma);
        assert.equal(await s.trexe(`return document.querySelector('#lyt').getAttribute('aria-expanded');`), String(platos > 700), 'ανοιχτό σε οθόνη, κλειστό σε κινητό');
        if (platos < 700) await s.klik('#lyt');
        r[onoma] = await metrise(s, lista, GRAMMI[onoma]);
        assert.deepEqual(r[onoma].lathi, [], onoma);
        assert.equal(r[onoma].kefalida, 'Επίπεδα');
        assert.equal(r[onoma].morfi.rolos, 'checkbox');
      } finally { await s.kleise(); }
    }
    assert.deepEqual(r.kat.morfi, r['3d'].morfi);
    assert.deepEqual(r.meleti.morfi, r['3d'].morfi);
    if (platos > 700) assert.deepEqual([r.kat.platos, r.meleti.platos], [r['3d'].platos, r['3d'].platos]);
  });
}

test('Κάτοψη: κλικ και πλήκτρο κρύβουν το επίπεδο, η ομάδα ακολουθεί, «Μόνο», «Όλα / Κανένα», μνήμη κλειστής ομάδας', EPILOGES, async () => {
  const s = await elegxoi(1400);
  try {
    const DOM = '#layers [data-ep-k="dom"]', BASE = '#layers [data-ep-k="base"]', OM = '#layers [data-omada-ck="elegxos"]';
    const fainetai = () => s.trexe(`return [...document.querySelectorAll('svg g[data-l="dom"]')].some(g => g.style.display !== 'none');`);
    await s.perimene(`document.querySelector('${DOM}')`);
    assert.deepEqual([await checked(s, DOM), await fainetai()], ['true', true]);
    await s.klik(DOM);
    assert.deepEqual([await checked(s, DOM), await checked(s, OM), await fainetai()], ['false', 'false', false]);
    await s.klik(OM);
    assert.deepEqual([await checked(s, DOM), await fainetai()], ['true', true]);
    await s.trexe(`document.activeElement.blur(); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'δ', shiftKey: true, bubbles: true }));`);
    assert.equal(await checked(s, DOM), 'false', 'το Shift + Δ ενημερώνει το μάτι');
    await s.trexe(`document.querySelector('#layers [data-mono-k="dom"]').click();`);
    assert.deepEqual([await checked(s, DOM), await checked(s, BASE)], ['true', 'false']);
    await s.klik('#layers [data-ep="ola"]');
    assert.deepEqual([await checked(s, DOM), await checked(s, BASE)], ['true', 'true']);
    await s.klik('#layers [data-ep="kanena"]');
    assert.deepEqual([await checked(s, DOM), await checked(s, BASE)], ['false', 'false']);
    await s.klik('#layers [data-omada="koina"] .k-ep-velos');
    await s.cdp('Page.reload');
    await s.perimene(`document.querySelector('${BASE}') && document.querySelector('#layers [data-omada="koina"] .k-ep-lista').hidden`, 'η κλειστή ομάδα μένει κλειστή');
  } finally { await s.kleise(); }
});

test('Μελέτη: επίπεδο, υποομάδα και ομάδα με «μερικώς»· το σχέδιο ακολουθεί· «Μόνο» και «Όλα»', EPILOGES, async () => {
  const s = await anoixeMeleti(1400);
  try {
    const k = id => `#layers [data-ep-k="${id}"]`, om = id => `#layers [data-omada-ck="${id}"]`;
    await s.perimene(`document.querySelector('${k('toixoi')}')`);
    const fainetai = () => s.trexe(`return [...document.querySelectorAll('#plan [data-l="toixoi"]')].some(e => getComputedStyle(e).display !== 'none');`);
    assert.equal(await fainetai(), true);
    await s.klik(k('toixoi'));
    assert.deepEqual([await checked(s, k('toixoi')), await checked(s, om('A')), await fainetai()], ['false', 'mixed', false]);
    await s.klik(om('A'));
    assert.deepEqual([await checked(s, k('toixoi')), await checked(s, k('z_hm')), await fainetai()], ['true', 'true', true], 'η ομάδα ανάβει και τα παιδιά της υποομάδας');
    await s.trexe(`document.querySelector('${k('z_hm')}').click();`);
    assert.deepEqual([await checked(s, om('A-z_hm')), await checked(s, om('A'))], ['mixed', 'mixed']);
    await s.trexe(`document.querySelector('#layers [data-mono-omada="S"]').click();`);
    assert.deepEqual([await checked(s, om('S')), await checked(s, om('A')), await checked(s, om('E'))], ['true', 'false', 'false']);
    await s.klik('#layers [data-ep="ola"]');
    assert.equal(await s.trexe(`return [...document.querySelectorAll('#layers [role=checkbox]')].every(b => b.getAttribute('aria-checked') === 'true');`), true);
  } finally { await s.kleise(); }
});

test('Παλιός κινητήρας 3D (άνοιγμα από αρχείο, browser χωρίς import map): φαίνεται ποιο επίπεδο είναι κλειστό', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi({ klasi: true }), query: '?provoli=3d', orismata: syskevi(true),
    allagi: (d, k) => (d === '/index.html' ? k.replace('const NEO = true;', 'const NEO = false;') : k) });
  try {
    await s.perimene(`document.querySelectorAll('#v3layers [data-l3]').length > 1`, 'η λίστα του παλιού κινητήρα');
    const morfi = () => s.trexe(`await Promise.allSettled(document.getAnimations().map(a => a.finished));
      return [...document.querySelectorAll('#v3layers [data-l3]')].slice(0, 2).map(b => [b.getAttribute('role'), b.getAttribute('aria-checked'), getComputedStyle(b).color, getComputedStyle(b.querySelector('.k-ep-xr')).opacity]);`);
    const [prin, allo] = await morfi();
    assert.deepEqual([prin.slice(0, 2), prin], [['checkbox', 'true'], allo]);
    await s.trexe(`document.querySelector('#v3layers [data-l3]').click();`);
    const [kleisto, idio] = await morfi();
    assert.equal(kleisto[1], 'false');
    assert.ok(kleisto[2] !== prin[2] && Number(kleisto[3]) < 1, JSON.stringify([prin, kleisto]));
    assert.deepEqual(idio, allo, 'το διπλανό μένει όπως ήταν');
  } finally { await s.kleise(); }
});
