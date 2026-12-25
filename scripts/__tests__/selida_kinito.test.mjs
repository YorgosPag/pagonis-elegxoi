// ADR-0017, σημεία 9–11, στην αληθινή σελίδα σε Chromium: κινητό 390 px (μόνο βασική προβολή, «⋯»), 1400 px αμετάβλητο, ομαλό άνοιγμα.
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 120_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const OMADES = ['#v3modesm', '#v3tomim', '#v3cols', '#v3emfm', '#v3kam', '#k5anoixe', '#platos', '#v3-paleta-k', '#prov', '#floors'];
const VASIKES = ['#v3modesm', '#v3tomim', '#prov', '#floors'];

async function anoixe3D(platos) {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi(), platos, ypsos: 844 });
  try {
    await s.perimene(`document.querySelector('.v3bar .k-perissotera')`, 'η γραμμή εργαλείων συνδέθηκε');
    await s.klik('[data-p="3d"]');
    await s.perimene(`!document.querySelector('#v3p').hidden && document.querySelector('#v3msg').hidden && !document.querySelector('#v3kam').hidden`);
    return s;
  } catch (e) { await s.kleise(); throw e; }
}
const orata = s => s.trexe(`return ${JSON.stringify(OMADES)}.filter(q => document.querySelector(q)?.getClientRects().length).sort();`);

test('κινητό 390 px: μόνο η βασική προβολή· το «⋯» ανοίγει και κλείνει τα υπόλοιπα (κλικ, Esc)· καμία ορατή ετικέτα', EPILOGES, async () => {
  const s = await anoixe3D(390);
  try {
    assert.deepEqual(await orata(s), [...VASIKES].sort());
    const ypsos = await s.trexe(`return Math.round(document.querySelector('.v3bar').getBoundingClientRect().height);`);
    assert.ok(ypsos <= 64, `η γραμμή 3D είναι μία σειρά (${ypsos} px)`);
    const K = '.v3bar .k-perissotera';
    const k = () => s.trexe(`const k = document.querySelector('${K}'), b = k.getBoundingClientRect();
      return { expanded: k.getAttribute('aria-expanded'), onoma: k.getAttribute('aria-label'), elegxei: !!document.getElementById(k.getAttribute('aria-controls')),
        afi: b.width >= 44 && b.height >= 44, estiasi: document.activeElement === k };`);
    assert.deepEqual(await k(), { expanded: 'false', onoma: 'Περισσότερες εντολές', elegxei: true, afi: true, estiasi: false });
    // με αποθηκευμένη επιλογή «Πάντα» οι λέξεις μένουν κρυφές στο κινητό, και ο διακόπτης δεν φαίνεται
    assert.deepEqual(await s.trexe(`document.querySelector('#v3-etiketes-k').click();
      return [document.documentElement.classList.contains('v3-etiketes-syntomi'), document.querySelector('#v3-etiketes-k').getClientRects().length];`), [true, 0]);

    await s.klik(K);
    assert.equal((await k()).expanded, 'true');
    const anoixta = await orata(s);
    assert.ok(anoixta.includes('#v3kam') && anoixta.includes('#k5anoixe'));
    assert.ok(!anoixta.includes('#platos'), 'κάθε γραμμή έχει δικό της «⋯»');
    await s.trexe(`document.querySelector('#k5anoixe').focus();`);
    for (const type of ['keyDown', 'keyUp']) await s.cdp('Input.dispatchKeyEvent', { type, key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    const t = await k();
    assert.deepEqual([t.expanded, t.estiasi], ['false', true]);
    // Esc με ανοιχτό μενού μέσα στο «⋯» (WAI-ARIA APG, Menu Button): «⋯» και μενού «Εμφάνιση» ανοιχτά, εστίαση στο κουμπί του μενού ⇒ το 1ο Esc κλείνει
    // μόνο το μενού, το 2ο το «⋯»
    // πρώτα το «⋯» (πραγματικό κλικ), μετά το μενού με click(): ελέγχεται το Esc· το πραγματικό κλικ στο «Εμφάνιση» το ελέγχει χωριστό τεστ
    await s.klik(K);
    await s.trexe(`document.querySelector('#v3emfk').click();`);
    await s.perimene(`document.querySelector('#v3emfk').getAttribute('aria-expanded') === 'true'`, 'άνοιξε το «Εμφάνιση»', 5_000);
    assert.equal((await k()).expanded, 'true', 'το «⋯» άνοιξε για το μενού');
    await s.trexe(`document.querySelector('#v3emfk').focus();`);
    for (const type of ['keyDown', 'keyUp']) await s.cdp('Input.dispatchKeyEvent', { type, key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    assert.deepEqual([await s.trexe(`return document.querySelector('#v3emfk').getAttribute('aria-expanded');`), (await k()).expanded], ['false', 'true'],
      '1ο Esc: κλείνει μόνο το μενού');
    for (const type of ['keyDown', 'keyUp']) await s.cdp('Input.dispatchKeyEvent', { type, key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    assert.equal((await k()).expanded, 'false', '2ο Esc: κλείνει το «⋯»');
    // κουμπί που προσθέτει η σελίδα αργότερα μπαίνει κι αυτό στο «⋯»
    assert.equal(await s.trexe(`const b = document.createElement('button'); b.textContent = 'νέο'; document.querySelector('.v3bar').append(b);
      await new Promise(r => setTimeout(r, 50)); return b.getClientRects().length;`), 0);
    assert.deepEqual(s.konsola, []);
  } finally { await s.kleise(); }
});

// με ανοιχτό το «⋯» το κουμπί «Εμφάνιση» πατιέται με πραγματικό κλικ (CDP), δεν το σκεπάζει η επάνω γραμμή
test('κινητό 390 px, ανοιχτό «⋯»: το «Εμφάνιση» πατιέται με πραγματικό κλικ, δεν το σκεπάζει η επάνω γραμμή', EPILOGES, async () => {
  const s = await anoixe3D(390);
  try {
    await s.klik('.v3bar .k-perissotera');
    await s.perimene(`document.querySelector('.v3bar .k-perissotera').getAttribute('aria-expanded') === 'true'`, 'άνοιξε το «⋯»', 5_000);
    // το klik φέρνει το κουμπί στη μέση και ελέγχει με elementFromPoint ότι δεν το σκεπάζει τίποτα (π.χ. η κολλητή επάνω γραμμή)
    await s.klik('#v3emfk');
    await s.perimene(`document.querySelector('#v3emfk').getAttribute('aria-expanded') === 'true'`, 'άνοιξε το «Εμφάνιση»', 5_000);
  } finally { await s.kleise(); }
});

test('κινητό 390 px, κλειστό «⋯»: παλέτα και συντομεύσεις δεν χάνουν καμία εντολή, και ανοίγουν το «⋯» της γραμμής τους', EPILOGES, async () => {
  const s = await anoixe3D(390);
  try {
    const plhktro = async (key, code, vk, modifiers = 0) => {
      for (const type of ['keyDown', 'keyUp']) await s.cdp('Input.dispatchKeyEvent', { type, key, code, windowsVirtualKeyCode: vk, modifiers });
    };
    const anoixta = () => s.trexe(`return ['.bar', '.v3bar'].filter(q => document.querySelector(q).dataset.perissotera === 'anoixto');`);
    const orise = x => s.trexe(`for (const k of document.querySelectorAll('.k-perissotera')) if (k.getAttribute('aria-expanded') !== '${x}') k.click();
      document.activeElement.blur();`);
    // η παλέτα όπως τη βλέπει ο χρήστης (Ctrl+K): οι διαθέσιμες εντολές
    const diathesimes = async () => {
      await plhktro('k', 'KeyK', 75, 2);
      await s.perimene(`document.querySelector('#v3-pal-lista li')`, 'άνοιξε η παλέτα');
      const l = await s.trexe(`return [...document.querySelectorAll('#v3-pal-lista li:not([aria-disabled])')].map(x => x.id.slice(7));`);
      await plhktro('Escape', 'Escape', 27);
      await s.perimene(`!document.querySelector('.v3-pal')`);
      return l;
    };
    // «Χρωματισμός»: κρυμμένος από τη σελίδα, όχι από το «⋯» ⇒ μένει μη διαθέσιμος. «Απομόνωση»: το ίδιο, ανενεργή
    await s.trexe(`document.querySelector('#v3xrk').style.display = 'none'; document.querySelector('#v3apom').disabled = true;`);
    const kleisto = await diathesimes();
    assert.deepEqual(await anoixta(), [], 'η παλέτα η ίδια δεν ανοίγει «⋯»');
    await orise(true);
    assert.deepEqual(kleisto, await diathesimes(), 'ίδιες εντολές με κλειστό και με ανοιχτό «⋯»');
    for (const id of ['panel', 'kamera', 'emfanisi', 'metrisi', 'thema', 'paleta']) assert.ok(kleisto.includes(id), id);
    for (const id of ['xromata', 'apomonosi']) assert.ok(!kleisto.includes(id), id);

    // συντόμευση κρυμμένης εντολής: εκτελείται και το κουμπί της φαίνεται
    await orise(false);
    await s.trexe(`window.patimata = []; document.addEventListener('click', e => { const k = e.target.closest('[data-entoli]'); if (k) window.patimata.push(k.dataset.entoli); }, true);`);
    await plhktro('m', 'KeyM', 77);
    await s.perimene(`window.patimata.length`, 'το M πάτησε το κουμπί', 5_000);
    assert.deepEqual(await s.trexe(`return window.patimata;`), ['metrisi']);
    assert.deepEqual(await anoixta(), ['.v3bar'], 'ανοίγει μόνο η γραμμή της εντολής');

    // το ίδιο από την παλέτα: το μενού που ανοίγει η εντολή είναι ορατό
    await orise(false);
    await plhktro('k', 'KeyK', 75, 2);
    await s.perimene(`document.querySelector('#v3-pal-lista li')`);
    await s.trexe(`document.querySelector('#v3-pal-emfanisi').click();`);
    assert.deepEqual(await anoixta(), ['.v3bar']);
    await s.perimene(`document.querySelector('#v3emfk').getAttribute('aria-expanded') === 'true' && document.querySelector('#v3emf').getClientRects().length`, 'το μενού «Εμφάνιση» φαίνεται', 5_000);

    // εντολή της βασικής προβολής: το «⋯» μένει όπως ήταν
    await orise(false);
    await plhktro('k', 'KeyK', 75, 2);
    await s.perimene(`document.querySelector('#v3-pal-lista li')`);
    await s.trexe(`document.querySelector('#v3-pal-tomi').click();`);
    assert.deepEqual(await anoixta(), []);
    assert.deepEqual(s.konsola, []);
  } finally { await s.kleise(); }
});

test('1400 px: όλες οι ομάδες ορατές, κανένα «⋯»· το μενού ανοίγει ομαλά, και στιγμιαία με prefers-reduced-motion', EPILOGES, async () => {
  const s = await anoixe3D(1400);
  try {
    assert.deepEqual(await orata(s), [...OMADES].sort());
    assert.equal(await s.trexe(`return [...document.querySelectorAll('.k-perissotera')].filter(k => k.getClientRects().length).length;`), 0);
    // ούτε στην εκκίνηση ούτε στην εναλλαγή στέλνεται τεχνητό resize: η διάταξη της μεγάλης οθόνης δεν ξαναμετριέται
    assert.equal(await s.trexe(`let n = 0; addEventListener('resize', () => { n++; }); const M = await import('/v3/ergaleia_kinitou.js');
      const k = M.ergaleiaKinitou(document); k.katastrofi(); return n;`), 0);
    const kinisi = () => s.trexe(`return Math.max(...getComputedStyle(document.querySelector('#v3modes')).transitionDuration.split(', ').map(parseFloat));`);
    assert.equal(await kinisi(), 0.15);
    await s.klik('#v3modesk');
    await s.perimene(`getComputedStyle(document.querySelector('#v3modes')).opacity === '1'`);
    await s.klik('#v3modesk');
    await s.perimene(`getComputedStyle(document.querySelector('#v3modes')).display === 'none'`, 'το κλειστό μενού φεύγει από τη διάταξη', 5_000);
    await s.cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    assert.equal(await kinisi(), 0);
  } finally { await s.kleise(); }
});

for (const platos of [1400, 390]) test(`${platos} px: το μενού «Τομή» χωρά στο πλαίσιο του 3D και η γραμμή δεν κυλά πλάγια, ούτε όταν το μενού φαρδαίνει ή κλείνει`, EPILOGES, async () => {
  const s = await anoixe3D(platos);
  try {
    const metra = () => s.trexe(`const p = document.querySelector('#v3p'), m = document.querySelector('#v3tomi'), k = document.querySelector('#v3tomik');
      const a = p.getBoundingClientRect(), b = m.getBoundingClientRect();
      return { mesa: b.left >= a.left && b.right <= a.right, platos: Math.round(b.width), kylisi: p.scrollLeft, koumpi: Math.round(k.getBoundingClientRect().left) };`);
    // όχι σταθερή αναμονή: το μενού ξαναμπαίνει στο πλαίσιο από ResizeObserver (menou.js) στο επόμενο καρέ, που υπό φόρτο
    // του CI αργεί· μετρά ξανά ώσπου να ισχύει η συνθήκη (ως 5″) και επιστρέφει την τελευταία μέτρηση για το assert
    const metraOtan = async isxyei => {
      for (const telos = Date.now() + 5000; ; await new Promise(r => setTimeout(r, 50))) {
        const m = await metra();
        if (isxyei(m) || Date.now() > telos) return m;
      }
    };
    await s.klik('#v3tomik');
    const prin = await metra();
    assert.deepEqual([prin.mesa, prin.kylisi], [true, 0], JSON.stringify(prin));
    await s.klik('#v3cuts [data-c=y]');   // εμφανίζεται το ρυθμιστικό της θέσης
    await s.trexe(`document.querySelector('#v3flip').scrollIntoView({ block: 'center' });`);
    const meta = await metraOtan(m => m.mesa && m.kylisi === 0 && m.koumpi === prin.koumpi);
    assert.deepEqual([meta.mesa, meta.kylisi, meta.koumpi], [true, 0, prin.koumpi], JSON.stringify(meta));
    // τα νούμερα διαβάζονται ολόκληρα (π.χ. «+1,00») και στο στενό μενού
    assert.deepEqual(await s.trexe(`return [...document.querySelectorAll('#v3tomi input.v3num')].filter(e => e.getClientRects().length && (!e.value || e.scrollWidth > e.clientWidth)).map(e => e.id);`), []);
    if (platos === 1400) {   // περιεχόμενο που φαρδαίνει με ανοιχτό μενού (π.χ. μεγαλύτερο μήνυμα): ξαναμετριέται
      await s.trexe(`const d = document.createElement('div'); d.style.cssText = 'width:680px;height:4px;flex:none'; document.querySelector('#v3tomi').append(d);`);
      const fardy = await metraOtan(m => m.mesa && m.kylisi === 0 && m.platos > meta.platos);
      assert.deepEqual([fardy.mesa, fardy.kylisi, fardy.platos > meta.platos], [true, 0, true], JSON.stringify(fardy));
    }
    await s.klik('#v3tomik');
    assert.equal((await metraOtan(m => m.koumpi === prin.koumpi)).koumpi, prin.koumpi);
  } finally { await s.kleise(); }
});
