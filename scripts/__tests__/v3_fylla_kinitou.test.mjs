// Κινητό: ένα πάνελ τη φορά στο στενό πλάτος (fylla_kinitou.js). Μικρό ψεύτικο DOM (χωρίς εξαρτήσεις): κλάσεις,
// dataset, querySelector με κλάση, γεγονότα, MutationObserver που τον πυροδοτεί το τεστ. Το πραγματικό κλικ και η
// μη επικάλυψη στα 390 px ελέγχονται σε Chromium (selida_meleti_kinito.test.mjs).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cssFyllon, FYLLA, fyllaKinitou, ID_STYL, KLASI, KLASI_GRAMMIS, KLASI_PROXY, mediaStenou, MINIMATA, MINIMATA_PANO, YPSOS_GRAMMIS_PX }
  from '../../public/v3/fylla_kinitou.js';
import { ORIO_KINITOU } from '../../public/v3/mitroo_entolon.js';

function psevtikoDom({ steno = true } = {}) {
  const parat = [], akroates = {};
  const doc = {
    head: null, byId: new Map(),
    getElementById(id) { return this.byId.get(id) ?? null; },
    addEventListener(t, f, o) { (akroates[t] ??= []).push(f); o?.signal?.addEventListener?.('abort', () => { akroates[t] = akroates[t].filter(g => g !== f); }); },
    stile(t, e) { for (const f of akroates[t] ?? []) f(e); },
    defaultView: {
      matchMedia: q => ({ matches: steno && q === mediaStenou() }),
      MutationObserver: class { constructor(f) { this.f = f; parat.push(this); } observe() { this.on = true; } disconnect() { this.on = false; } },
    },
  };
  const ftiaxe = tag => {
    const kl = new Set(), attrs = {}, lis = {};
    const e = {
      tag, children: [], parent: null, hidden: false, style: {}, dataset: {}, textContent: '', ownerDocument: doc, estiasi: 0,
      get id() { return attrs.id ?? ''; }, set id(v) { attrs.id = v; doc.byId.set(v, e); },
      get className() { return [...kl].join(' '); }, set className(v) { kl.clear(); String(v).split(/\s+/).filter(Boolean).forEach(x => kl.add(x)); },
      classList: { add: x => kl.add(x), remove: x => kl.delete(x), contains: x => kl.has(x) },
      setAttribute(k, v) { attrs[k] = String(v); }, getAttribute(k) { return attrs[k] ?? null; }, removeAttribute(k) { delete attrs[k]; },
      append(...xs) { for (const x of xs) { x.parent = this; this.children.push(x); } },
      remove() { if (this.parent) this.parent.children = this.parent.children.filter(x => x !== this); this.parent = null; },
      addEventListener(t, f) { (lis[t] ??= []).push(f); },
      click() { for (const f of lis.click ?? []) f({}); },
      focus() { this.estiasi++; },
      querySelector(sel) {
        const k = sel.replace(/^[.#]/, ''), tairiazei = c => (sel[0] === '#' ? c.id === k : c.classList.contains(k));
        for (const c of this.children) { if (tairiazei(c)) return c; const b = c.querySelector(sel); if (b) return b; }
        return null;
      },
    };
    return e;
  };
  doc.createElement = ftiaxe;
  doc.head = ftiaxe('head');
  const riza = ftiaxe('div');
  const pyrodotise = () => parat.forEach(p => p.on && p.f([]));
  return { doc, riza, ftiaxe, pyrodotise, parat };
}
const panel = (dom, klasi) => { const p = dom.ftiaxe('div'); p.className = klasi; dom.riza.append(p); dom.pyrodotise(); return p; };
const grammi = dom => dom.riza.children.find(c => c.classList.contains(KLASI_GRAMMIS));
const koumpi = (dom, id) => grammi(dom).children.find(b => b.dataset.fyllo === id);
const xi = dom => grammi(dom).children.find(b => b.classList.contains('v3-fylla-kleisimo'));

test('CSS: όλα μέσα στο @media του στενού πλάτους (ίδιο όριο με το «⋯»)· έξω η γραμμή κρυφή', () => {
  const css = cssFyllon();
  const [exo, mesa] = css.split(`@media ${mediaStenou()}{`);
  assert.equal(mediaStenou(), `(max-width:${ORIO_KINITOU - 0.02}px)`);
  assert.equal(exo.trim(), `.${KLASI_GRAMMIS}{display:none}`, 'στο φαρδύ πλάτος τίποτα δεν αλλάζει');
  for (const f of FYLLA) {
    assert.ok(mesa.includes(`.${KLASI}:not([data-fyllo="${f.id}"]) ${f.sel}`), `κλειστό: ${f.id}`);
    assert.ok(mesa.includes(`.${KLASI}[data-fyllo="${f.id}"] ${f.sel}`), `ανοιχτό: ${f.id}`);
  }
  assert.match(mesa, /\{visibility:hidden!important\}/, 'τα κλειστά κρυμμένα (και δεν πατιούνται)');
  const anoixto = /\[data-fyllo="ypomnima"\] \.v3-simeia-ypomnima\{([^}]*)\}/.exec(mesa)[1];
  assert.match(anoixto, /background:var\(--card\)!important/, 'αδιαφανές, από token');
  assert.match(anoixto, /opacity:1!important/);
  assert.match(anoixto, new RegExp(`inset:auto 0 ${YPSOS_GRAMMIS_PX}px 0!important`), 'φύλλο κάτω, πάνω από τη γραμμή');
  assert.ok(YPSOS_GRAMMIS_PX >= 44 + 2 + 1 && YPSOS_GRAMMIS_PX <= 48, 'στόχος αφής 44 px, περιθώριο 2 × 1 px και γραμμή, ως 48 px');
  for (const m of MINIMATA) assert.ok(mesa.includes(`.${KLASI}:not([data-fyllo]) ${m}{visibility:visible!important}`), 'τα μηνύματα μένουν ορατά');
  for (const m of MINIMATA_PANO) assert.ok(mesa.includes(`.${KLASI}[data-fyllo] ${m}{display:none!important}`));
  assert.ok(mesa.includes(`body:has(.${KLASI}:not([hidden])) .${KLASI_PROXY}{display:none!important}`), 'proxy κρυφό μόνο όσο φαίνεται το 3D');
  assert.equal(cssFyllon(FYLLA, { orio: 500 }).includes('(max-width:499.98px)'), true);
});

test('ένα φύλλο τη φορά: άνοιγμα, αλλαγή, κλείσιμο με το ίδιο κουμπί και με ✕', () => {
  const dom = psevtikoDom(), f = fyllaKinitou(dom.riza);
  assert.ok(dom.riza.classList.contains(KLASI));
  assert.equal(dom.doc.head.children[0].id, ID_STYL);
  const g = grammi(dom);
  assert.equal(g.getAttribute('role'), 'toolbar');
  assert.ok(FYLLA.every(x => koumpi(dom, x.id).hidden), 'χωρίς πάνελ, κανένα κουμπί');
  const th = panel(dom, 'meleti-v3-themata'), ym = panel(dom, 'v3-simeia-ypomnima');
  assert.equal(koumpi(dom, 'themata').hidden, false);
  assert.equal(koumpi(dom, 'epilogi').hidden, true, 'η γραμμή επιλογής δεν υπάρχει ακόμα');
  assert.equal(koumpi(dom, 'themata').getAttribute('aria-controls'), th.id, 'aria-controls → το πάνελ');
  assert.ok(th.id && ym.id && th.id !== ym.id);
  assert.equal(xi(dom).hidden, true);

  koumpi(dom, 'themata').click();
  assert.equal(f.anoixto(), 'themata');
  assert.equal(dom.riza.dataset.fyllo, 'themata');
  assert.equal(koumpi(dom, 'themata').getAttribute('aria-expanded'), 'true');
  assert.equal(xi(dom).hidden, false);

  koumpi(dom, 'ypomnima').click();
  assert.equal(dom.riza.dataset.fyllo, 'ypomnima', 'άνοιξε το άλλο, έκλεισε το πρώτο');
  assert.equal(koumpi(dom, 'themata').getAttribute('aria-expanded'), 'false');

  koumpi(dom, 'ypomnima').click();
  assert.equal(f.anoixto(), null, 'το ίδιο κουμπί κλείνει');
  assert.equal('fyllo' in dom.riza.dataset, false);

  koumpi(dom, 'themata').click(); xi(dom).click();
  assert.equal(f.anoixto(), null, '✕ κλείνει');
  assert.equal(koumpi(dom, 'themata').estiasi, 1, 'η εστίαση γυρνά στο κουμπί του φύλλου');
  f.anoixe('epilogi');
  assert.equal(f.anoixto(), null, 'φύλλο χωρίς πάνελ δεν ανοίγει');
});

test('πάνελ που φεύγει όσο είναι ανοιχτό: το φύλλο κλείνει, το κουμπί κρύβεται', () => {
  const dom = psevtikoDom(), f = fyllaKinitou(dom.riza);
  const ge = panel(dom, 'v3-grammi-epilogis');
  f.anoixe('epilogi');
  assert.equal(dom.riza.dataset.fyllo, 'epilogi');
  ge.remove(); dom.pyrodotise();
  assert.equal(f.anoixto(), null);
  assert.equal(koumpi(dom, 'epilogi').hidden, true);
  assert.equal(koumpi(dom, 'epilogi').getAttribute('aria-controls'), null);
});

test('Esc: κλείνει μόνο στο στενό πλάτος και μόνο αν κανείς άλλος δεν το χειρίστηκε', () => {
  const esc = (dom, defaultPrevented = false) => { const e = { key: 'Escape', defaultPrevented, preventDefault() { this.defaultPrevented = true; } }; dom.doc.stile('keydown', e); return e; };
  const dom = psevtikoDom(), f = fyllaKinitou(dom.riza);
  panel(dom, 'meleti-v3-themata');
  f.anoixe('themata');
  esc(dom, true);
  assert.equal(f.anoixto(), 'themata', 'ανοιχτό μενού έφαγε το Esc');
  const e = esc(dom);
  assert.equal(f.anoixto(), null);
  assert.equal(e.defaultPrevented, true);
  assert.equal(esc(dom).defaultPrevented, false, 'χωρίς ανοιχτό φύλλο το Esc περνά');

  const fardy = psevtikoDom({ steno: false }), g = fyllaKinitou(fardy.riza);
  panel(fardy, 'meleti-v3-themata'); g.anoixe('themata');
  esc(fardy);
  assert.equal(g.anoixto(), 'themata', 'στο φαρδύ πλάτος το Esc δεν το αγγίζει');
});

test('proxy «Πίνακες»: κουμπί στη γραμμή· άνοιγμα φύλλου κλείνει το συρτάρι· katastrofi καθαρίζει', () => {
  const dom = psevtikoDom();
  const td = dom.ftiaxe('button'), tc = dom.ftiaxe('button');
  let anoixe = 0, kleise = 0;
  td.addEventListener('click', () => { anoixe++; tc.hidden = false; });
  tc.hidden = true; tc.addEventListener('click', () => { kleise++; tc.hidden = true; });
  const f = fyllaKinitou(dom.riza, { proxy: [{ etiketa: 'Πίνακες', stoxos: td, kleisimo: tc }, { etiketa: 'χωρίς', stoxos: null }] });
  assert.ok(td.classList.contains(KLASI_PROXY));
  const b = grammi(dom).children.find(x => 'proxy' in x.dataset);
  assert.equal(b.textContent, 'Πίνακες');
  assert.equal(grammi(dom).children.filter(x => 'proxy' in x.dataset).length, 1, 'proxy χωρίς στόχο αγνοείται');
  panel(dom, 'meleti-v3-themata');
  f.anoixe('themata');
  b.click();
  assert.equal(anoixe, 1);
  assert.equal(f.anoixto(), null, 'το συρτάρι ανοίγει μόνο του');
  f.anoixe('themata');
  assert.equal(kleise, 1, 'φύλλο → το συρτάρι κλείνει');
  f.anoixe('themata');
  assert.equal(kleise, 1, 'κλειστό συρτάρι: τίποτα');

  f.katastrofi();
  assert.equal(grammi(dom), undefined);
  assert.equal(dom.riza.classList.contains(KLASI), false);
  assert.equal(td.classList.contains(KLASI_PROXY), false);
  assert.ok(dom.parat.every(p => !p.on));
  f.anoixe('themata');
  dom.doc.stile('keydown', { key: 'Escape', defaultPrevented: false, preventDefault() { throw new Error('ο ακροατής έπρεπε να έχει φύγει'); } });
});

test('ένα στυλ ανά σελίδα· χωρίς έγγραφο, αδρανές', () => {
  const dom = psevtikoDom();
  fyllaKinitou(dom.riza);
  const r2 = dom.ftiaxe('div');
  fyllaKinitou(r2);
  assert.equal(dom.doc.head.children.length, 1);
  const k = fyllaKinitou({});
  assert.equal(k.anoixto(), null);
  k.anoixe('x'); k.kleise(); k.katastrofi();
});
