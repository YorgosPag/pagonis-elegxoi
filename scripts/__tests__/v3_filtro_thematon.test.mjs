// ΘΕΜ-BCF (Γιώργος 21/12/2026): φίλτρο κατάστασης των θεμάτων (κλειστά κρυφά από προεπιλογή, «Εμφάνιση κλειστών», κουμπιά
// καταστάσεων, «n προς έλεγχο») και επαλήθευση BCF στη λίστα («✓ Επαλήθευση — Κλείσιμο» / «↺ Επαναφορά (Ανοιχτό)»).
// Καθαρή λογική + η λίστα πάνω σε μικρό ψεύτικο DOM (ψεύτικα θέματα· η αληθινή σελίδα: selida_themata στο CI).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  FILTRO_PROEPILOGI, KATASTASEIS_FILTROU, filtroKatastasis, filtroThematon, kanonikoFiltro, keimenoProsElegxo, metrisiKatastaseon, neoFiltro, oratesKatastaseis,
} from '../../public/v3/filtro_thematon.js';
import { listaThematonUI } from '../../public/v3/lista_thematon.js';
import { themaApoEvrima } from '../../public/v3/themata.js';

test('φίλτρο: προεπιλογή = όλες οι ανοιχτές χωρίς «Κλειστό»· «Προς έλεγχο» ορατό', () => {
  assert.deepEqual(KATASTASEIS_FILTROU, ['Ανοιχτό', 'Σε εξέλιξη', 'Προς έλεγχο']);
  assert.deepEqual(oratesKatastaseis(), ['Ανοιχτό', 'Σε εξέλιξη', 'Προς έλεγχο']);
  assert.deepEqual(oratesKatastaseis(FILTRO_PROEPILOGI), oratesKatastaseis({}));
  assert.deepEqual(oratesKatastaseis({ emfanisiKleiston: true }), ['Ανοιχτό', 'Σε εξέλιξη', 'Προς έλεγχο', 'Κλειστό']);
  assert.deepEqual(oratesKatastaseis({ katastaseis: ['Προς έλεγχο'] }), ['Προς έλεγχο']);
  assert.deepEqual(oratesKatastaseis({ katastaseis: ['Προς έλεγχο', 'Ανοιχτό'], emfanisiKleiston: true }), ['Ανοιχτό', 'Προς έλεγχο', 'Κλειστό'], 'σειρά BCF');
  assert.deepEqual(kanonikoFiltro({ katastaseis: ['Κλειστό', '???'], emfanisiKleiston: 'ναι' }), { emfanisiKleiston: false, katastaseis: [] }, 'μόνο το true μετρά');
  const l = ['Ανοιχτό', 'Κλειστό', 'Προς έλεγχο', 'Προς έλεγχο'].map((katastasi, i) => ({ thema: { guid: String(i), katastasi } }));
  assert.deepEqual(filtroKatastasis(l).map(x => x.thema.guid), ['0', '2', '3']);
  assert.deepEqual(metrisiKatastaseon(l), { 'Ανοιχτό': 1, 'Σε εξέλιξη': 0, 'Προς έλεγχο': 2, 'Κλειστό': 1 });
  assert.equal(keimenoProsElegxo(2), '2 προς έλεγχο');
  assert.equal(keimenoProsElegxo(0), '');
});

test('κοινό φίλτρο: ειδοποιεί μόνο σε πραγματική αλλαγή· εναλλαγή κατάστασης· αποσύνδεση', () => {
  const f = neoFiltro(), kliseis = [];
  const off = f.on(x => kliseis.push(x));
  assert.equal(f.orise({ emfanisiKleiston: false }), false, 'ίδιο = καμία ειδοποίηση');
  assert.equal(f.enallagi('Προς έλεγχο'), true);
  assert.deepEqual(f.orates(), ['Προς έλεγχο']);
  assert.equal(f.enallagi('Κλειστό'), false, 'το «Κλειστό» έχει δικό του διακόπτη');
  f.enallagi('Προς έλεγχο');
  off();
  f.orise({ emfanisiKleiston: true });
  assert.deepEqual(kliseis.map(x => x.katastaseis), [['Προς έλεγχο'], []]);
  assert.deepEqual(filtroThematon.pare(), { emfanisiKleiston: false, katastaseis: [] }, 'το κοινό ξεκινά από την προεπιλογή');
});

// ---- μικρό ψεύτικο DOM, όσο χρειάζεται η λίστα ----
function dom() {
  const doc = { defaultView: { location: { href: 'https://example.test/' }, navigator: {} }, energo: null };
  class El extends EventTarget {
    constructor(tag) { super(); Object.assign(this, { tagName: tag.toUpperCase(), className: '', dataset: {}, attrs: {}, paidia: [], goneas: null, hidden: false, _t: '', ownerDocument: doc, value: '', checked: false, type: '' }); }
    get textContent() { return this._t + this.paidia.map(p => p.textContent).join(''); }
    set textContent(v) { this._t = String(v); this.paidia = []; }
    setAttribute(k, v) { this.attrs[k] = String(v); }
    getAttribute(k) { return this.attrs[k] ?? null; }
    append(...p) { for (const x of p) { x.remove(); x.goneas = this; this.paidia.push(x); } }
    replaceChildren(...p) { this.paidia.forEach(x => { x.goneas = null; }); this.paidia = []; this.append(...p); }
    remove() { if (this.goneas) this.goneas.paidia = this.goneas.paidia.filter(x => x !== this); this.goneas = null; }
    focus() { doc.energo = this; }
    click() { if (this.type === 'checkbox') { this.checked = !this.checked; this.dispatchEvent(new Event('change')); } else this.dispatchEvent(new Event('click')); }
    *ola() { for (const p of this.paidia) { yield p; yield* p.ola(); } }
    taxi(sel) {   // μόνο «.κλάση», «[data-guid="…"] .κλάση», «tag»
      const m = /^\[data-guid="([^"]+)"\] \.(\S+)$/.exec(sel);
      if (m) return [...this.ola()].filter(e => e.dataset.guid === m[1]).flatMap(e => [...e.ola()].filter(x => x.className.split(' ').includes(m[2])));
      if (sel.startsWith('.')) return [...this.ola()].filter(e => e.className.split(' ').includes(sel.slice(1)));
      return [...this.ola()].filter(e => e.tagName === sel.toUpperCase());
    }
    querySelector(sel) { return this.taxi(sel)[0] ?? null; }
    querySelectorAll(sel) { return this.taxi(sel); }
  }
  doc.createElement = tag => new El(tag);
  return { doc, riza: new El('div') };
}

const th = (n, katastasi) => ({ ...themaApoEvrima({ eidos: 'ΠΡΟΣΟΧΗ', titlos: `Θέμα ${n}`, kanonas: { kodikos: `Κ-${n}`, arthro: 'ΝΟΚ' }, ypefthynos: 'Α', syggrafeas: 'Δοκιμή',
  guid: `0000000${n}-0000-4000-8000-000000000000`, dimiourgia: '2026-12-21T10:00:00+02:00' }), katastasi });

test('λίστα: κλειστά κρυφά, μετρητές, «n προς έλεγχο», επαλήθευση / επαναφορά από τη γραμμή «Προς έλεγχο»', () => {
  const { riza } = dom(), allages = [], filtro = neoFiltro();
  const ui = listaThematonUI(riza, {}, { allagi: t => allages.push([t.guid[7], t.katastasi]), filtro });
  ui.ananeosi([th(1, 'Ανοιχτό'), th(2, 'Προς έλεγχο'), th(3, 'Κλειστό'), th(4, 'Προς έλεγχο')]);
  const grammes = () => riza.querySelectorAll('.v3-themata-gr').map(g => `${g.dataset.guid[7]}:${g.dataset.katastasi}`);
  assert.deepEqual(grammes(), ['1:Ανοιχτό', '2:Προς έλεγχο', '4:Προς έλεγχο'], 'το «Κλειστό» κρυφό από προεπιλογή');
  assert.deepEqual(riza.querySelectorAll('.v3-themata-kchip').map(b => b.textContent), ['Ανοιχτό (1)', 'Σε εξέλιξη (0)', 'Προς έλεγχο (2)']);
  assert.equal(riza.querySelector('.v3-themata-kleista').textContent, 'Εμφάνιση κλειστών (1)');
  const badge = riza.querySelector('.v3-themata-elegxos-badge');
  assert.deepEqual([badge.textContent, badge.hidden], ['2 προς έλεγχο', false]);
  // κουμπιά επαλήθευσης ΜΟΝΟ στις «Προς έλεγχο»
  assert.equal(riza.querySelector('[data-guid="00000001-0000-4000-8000-000000000000"] .v3-themata-epalitheusi'), null);
  assert.equal(riza.querySelectorAll('.v3-themata-epalitheusi').length, 2);
  assert.equal(riza.querySelectorAll('.v3-themata-epanafora').length, 2);
  assert.equal(riza.querySelector('.v3-themata-epalitheusi').textContent, 'Επαλήθευση — Κλείσιμο'); // ΕΙΚ-02 (#530): χωρίς σύμβολο Unicode
  assert.equal(riza.querySelector('.v3-themata-epanafora').textContent, '↺ Επαναφορά (Ανοιχτό)');

  // κουμπί κατάστασης «Προς έλεγχο» → μόνο αυτές
  riza.querySelectorAll('.v3-themata-kchip')[2].click();
  assert.deepEqual(grammes(), ['2:Προς έλεγχο', '4:Προς έλεγχο']);
  assert.equal(riza.querySelectorAll('.v3-themata-kchip')[2].getAttribute('aria-pressed'), 'true');
  riza.querySelectorAll('.v3-themata-kchip')[2].click();

  // επαλήθευση: Κλειστό μέσω allagi (ίδιος δρόμος με το select)· η γραμμή κρύβεται και το μήνυμα το λέει
  riza.querySelector('[data-guid="00000002-0000-4000-8000-000000000000"] .v3-themata-epalitheusi').click();
  assert.deepEqual(allages, [['2', 'Κλειστό']]);
  assert.deepEqual(grammes(), ['1:Ανοιχτό', '4:Προς έλεγχο']);
  assert.match(riza.querySelector('.v3-themata-minima').textContent, /φίλτρο κατάστασης/);
  assert.equal(badge.textContent, '1 προς έλεγχο');
  // επαναφορά: Ανοιχτό, η γραμμή μένει, χωρίς κουμπιά επαλήθευσης
  riza.querySelector('[data-guid="00000004-0000-4000-8000-000000000000"] .v3-themata-epanafora').click();
  assert.deepEqual(allages.at(-1), ['4', 'Ανοιχτό']);
  assert.deepEqual(grammes(), ['1:Ανοιχτό', '4:Ανοιχτό']);
  assert.deepEqual([badge.textContent, badge.hidden], ['', true]);

  // «Εμφάνιση κλειστών» → φαίνονται· το κοινό φίλτρο ειδοποιεί και τις καρφίτσες
  riza.querySelector('.v3-themata-kleista').paidia[0].click();   // το <input> μέσα στην ετικέτα
  assert.deepEqual(grammes(), ['1:Ανοιχτό', '4:Ανοιχτό', '2:Κλειστό', '3:Κλειστό']);
  assert.equal(filtro.pare().emfanisiKleiston, true);
  ui.katastrofi();
  assert.equal(filtro.orise({ emfanisiKleiston: false }), true, 'μετά την καταστροφή κανείς ακροατής δεν σκάει');
});

test('ΘΕΜ-ΕΙΔ: η λίστα δείχνει «Αρχιτεκτονικό / Στατικό / Η/Μ»· η τιμή που γράφεται μένει ο κωδικός', () => {
  const { riza } = dom(), allages = [];
  const ui = listaThematonUI(riza, {}, { allagi: t => allages.push(t.ypefthynos), filtro: neoFiltro() });
  ui.ananeosi([th(1, 'Ανοιχτό')]);
  const s = riza.querySelector('.v3-themata-ypefthynos');
  assert.deepEqual(s.querySelectorAll('option').map(o => [o.value, o.textContent, o.selected]),
    [['Α', 'Αρχιτεκτονικό', true], ['S', 'Στατικό', false], ['Η/Μ', 'Η/Μ', false]]);
  s.value = 'S'; s.dispatchEvent(new Event('change'));
  assert.deepEqual(allages, ['S']);
});

test('ΘΕΜ-ΑΡ: η κάρτα δείχνει «#336» αντί για τον κωδικό του κανόνα· ο κωδικός μένει στο tooltip· χωρίς αριθμό όπως πριν', () => {
  const { riza } = dom();
  const ui = listaThematonUI(riza, {}, { filtro: neoFiltro() });
  ui.ananeosi([th(1, 'Ανοιχτό'), th(2, 'Ανοιχτό')]);
  const [g1, g2] = ui.themata().map(t => t.guid);
  ui.arithmoi(new Map([[g1, 336]]));
  const sima = g => riza.querySelector(`[data-guid="${g}"] .v3-themata-kanonas`);
  assert.deepEqual([sima(g1).textContent, sima(g1).title], ['Έλεγχος · #336 · Κ-1', 'Θέμα #336 · Κ-1 · ΝΟΚ']);
  assert.ok(sima(g1).className.includes('v3-themata-arithmos'));
  assert.match(riza.querySelector(`[data-guid="${g1}"] .v3-themata-anoixe`).title, /^#336 Θέμα 1\n.* · Κ-1 · ΝΟΚ$/);
  assert.deepEqual([sima(g2).textContent, sima(g2).title], ['Έλεγχος · Κ-2', 'Κ-2 · ΝΟΚ']);
  ui.arithmoi(null);
  assert.equal(sima(g1).textContent, 'Έλεγχος · Κ-1');
});

test('xronosAnairesis: πόσο μένει το «Αναίρεση» μετά το κλείσιμο θέματος (προεπιλογή XRONOS_ANAIRESIS)', async () => {
  const { XRONOS_ANAIRESIS } = await import('../../public/v3/lista_thematon.js');
  for (const [epiloges, anamenetai] of [[{}, XRONOS_ANAIRESIS], [{ xronosAnairesis: 2500 }, 2500]]) {
    const { doc, riza } = dom(), xronoi = [];
    doc.defaultView = { setTimeout: (f, ms) => { xronoi.push(ms); return 1; }, clearTimeout() {} };
    const ui = listaThematonUI(riza, {}, { filtro: neoFiltro(), ...epiloges });
    ui.ananeosi([th(2, 'Προς έλεγχο')]);
    riza.querySelector('.v3-themata-epalitheusi').click();
    assert.deepEqual(xronoi, [anamenetai]);
    ui.katastrofi();
  }
});
