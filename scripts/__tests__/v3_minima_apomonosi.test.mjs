// ΜΗΝ-ΑΠΟΜ-01 (#525): το μήνυμα του 3D σβήνει μόνο του (4 s / πάτημα / νέα επιλογή) και η «Απομόνωση» παίρνει την τρέχουσα
// επιλογή από όπου κι αν ήρθε, με κουμπί στη γραμμή επιλογής του viewer (κάθε σελίδα, κάθε προβολή).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import './v3_three.mjs';   // πρώτο: χάρτης εισαγωγής του three για τα modules του viewer
import { minima3d, XRONOS_MINIMATOS, MINIMA_XORIS_EPILOGI } from '../../public/v3/minima_3d.js';
import { grammiEpilogis } from '../../public/v3/grammi_epilogis.js';
import { vresEntoli } from '../../public/v3/mitroo_entolon.js';

const pigi = f => readFileSync(new URL(`../../public/v3/${f}`, import.meta.url), 'utf8');

// ─── Ψεύτικο DOM (μικρό) ──────────────────────────────────────────────────────────────────────────────────
class Kombos {
  constructor(doc, tag) {
    this.ownerDocument = doc; this.tagName = tag.toUpperCase(); this.children = []; this.parentNode = null; this.attrs = new Map();
    this.keimeno = ''; this.hidden = false; this.disabled = false; this.style = {}; this.akroates = []; this.dataset = {};
    const self = this;
    this.classList = {
      add: c => { const s = new Set(self.klaseis()); s.add(c); self.className = [...s].join(' '); },
      contains: c => self.klaseis().includes(c),
    };
  }
  klaseis() { return (this.attrs.get('class') || '').split(/\s+/).filter(Boolean); }
  get className() { return this.attrs.get('class') || ''; }
  set className(v) { this.attrs.set('class', v); }
  get id() { return this.attrs.get('id') || ''; }
  set id(v) { this.attrs.set('id', v); }
  get title() { return this.attrs.get('title') || ''; }
  set title(v) { this.attrs.set('title', v); }
  set type(v) { this.attrs.set('type', v); }
  set value(v) { this._v = v; }
  get value() { return this._v; }
  setAttribute(k, v) { this.attrs.set(k, String(v)); }
  getAttribute(k) { return this.attrs.has(k) ? this.attrs.get(k) : null; }
  append(...ks) { for (const k of ks) { k.parentNode = this; this.children.push(k); } }
  insertBefore(k, ref) { k.parentNode = this; const i = this.children.indexOf(ref); this.children.splice(i < 0 ? this.children.length : i, 0, k); }
  remove() { if (this.parentNode) this.parentNode.children = this.parentNode.children.filter(c => c !== this); this.parentNode = null; }
  get parentElement() { return this.parentNode; }
  get textContent() { return this.keimeno + this.children.map(c => c.textContent).join(''); }
  set textContent(v) { this.children = []; this.keimeno = String(v); }
  *apogonoi() { for (const c of this.children) { yield c; yield* c.apogonoi(); } }
  tairiazei(sel) { return sel.split(',').map(s => s.trim()).some(s => (s.startsWith('#') ? this.id === s.slice(1) : this.klaseis().includes(s.slice(1)))); }
  querySelector(sel) { return [...this.apogonoi()].find(k => k.tairiazei(sel)) || null; }
  addEventListener(t, f, o) {
    this.akroates.push([t, f]);
    o?.signal?.addEventListener('abort', () => { this.akroates = this.akroates.filter(([a, b]) => a !== t || b !== f); });
  }
  fire(t, e = {}) { for (const [a, f] of [...this.akroates]) if (a === t) f({ stopPropagation() {}, ...e }); }
}
function neoDoc() {
  const doc = { createElement: t => new Kombos(doc, t), defaultView: null };
  doc.body = new Kombos(doc, 'body');
  doc.querySelector = sel => doc.body.querySelector(sel);
  return doc;
}
class Gegonota {
  constructor() { this.a = new Map(); }
  on(t, f) { (this.a.get(t) || this.a.set(t, new Set()).get(t)).add(f); return () => this.a.get(t)?.delete(f); }
  emit(t, p) { for (const f of this.a.get(t) || []) f(p); }
}
function xronometra() {
  const x = { ora: 0, oures: new Map(), n: 0 };
  x.setTimeout = (f, t) => { const id = ++x.n; x.oures.set(id, { f, t: x.ora + t }); return id; };
  x.clearTimeout = id => { x.oures.delete(id); };
  x.prosthese = ms => { x.ora += ms; for (const [id, o] of [...x.oures]) if (o.t <= x.ora) { x.oures.delete(id); o.f(); } };
  return x;
}
const stoixeio = (doc, cls) => [...doc.body.apogonoi()].find(k => k.klaseis().includes(cls));

// ─── minima3d ─────────────────────────────────────────────────────────────────────────────────────────────
test('minima3d: role=status, δείχνει το κείμενο και σβήνει μόνο του σε 4 s', () => {
  const doc = neoDoc(), xr = xronometra();
  const m = minima3d(doc.body, { xronometra: xr });
  const div = stoixeio(doc, 'v3-minima');
  assert.ok(div, 'το μήνυμα μπαίνει στο πλαίσιο του 3D');
  assert.equal(div.getAttribute('role'), 'status');
  assert.equal(div.getAttribute('aria-live'), 'polite');
  assert.equal(div.hidden, true, 'κρυφό στην αρχή');
  assert.equal(div.style.pointerEvents, 'none', 'ποτέ δεν μπλοκάρει το 3D');
  assert.equal(XRONOS_MINIMATOS, 4000);
  m.deixe(MINIMA_XORIS_EPILOGI);
  assert.equal(m.orato(), true);
  assert.equal(m.keimeno(), MINIMA_XORIS_EPILOGI);
  xr.prosthese(3999);
  assert.equal(m.orato(), true, 'ακόμα ορατό πριν τα 4 s');
  xr.prosthese(1);
  assert.equal(m.orato(), false, 'σβήνει στα 4 s');
  assert.equal(div.textContent, '');
});

test('minima3d: σβήνει νωρίτερα σε πάτημα μέσα στο 3D και σε νέα επιλογή (όχι σε άδεια)', () => {
  const doc = neoDoc(), xr = xronometra(), ev = new Gegonota();
  const m = minima3d(doc.body, { ev, xronometra: xr });
  m.deixe('α');
  doc.body.fire('pointerdown');
  assert.equal(m.orato(), false, 'πάτημα → σβήνει');
  assert.equal(xr.oures.size, 0, 'ο χρονοδιακόπτης ακυρώνεται');
  m.deixe('β');
  ev.emit('epilogi', null);
  assert.equal(m.orato(), true, 'το «καμία επιλογή» δεν είναι νέα ενέργεια επιλογής');
  ev.emit('epilogi', { plithos: 1 });
  assert.equal(m.orato(), false, 'νέα επιλογή → σβήνει');
});

test('minima3d: νέο μήνυμα ξαναμετρά από την αρχή· katastrofi βγάζει στοιχείο και ακροατές', () => {
  const doc = neoDoc(), xr = xronometra(), ev = new Gegonota(), ak = new AbortController();
  const m = minima3d(doc.body, { ev, xronometra: xr, signal: ak.signal });
  m.deixe('α'); xr.prosthese(3000); m.deixe('β'); xr.prosthese(3000);
  assert.equal(m.keimeno(), 'β', 'το δεύτερο μένει 4 s από τη στιγμή που δείχτηκε');
  m.deixe('γ', { xronos: 0 });
  xr.prosthese(60000);
  assert.equal(m.orato(), true, 'xronos 0 = μένει ως την επόμενη ενέργεια');
  m.katastrofi(); ak.abort();
  assert.equal(stoixeio(doc, 'v3-minima'), undefined);
  assert.equal(doc.body.akroates.length, 0);
  assert.equal(ev.a.get('epilogi').size, 0);
});

test('minima3d: χωρίς document δεν σκάει', () => {
  const m = minima3d(null);
  assert.equal(m.deixe('x'), undefined);
  assert.equal(m.orato(), false);
});

// ─── apomonoseEpilogis (μόνο η λογική· το παράθυρο χρειάζεται WebGL) ───────────────────────────────────────
// Το parathyro_apomonosis.js φέρνει το three· δοκιμάζουμε την ίδια συνάρτηση με ψεύτικο παράθυρο.
const { apomonoseEpilogis } = await import('../../public/v3/parathyro_apomonosis.js');

test('apomonoseEpilogis: χωρίς επιλογή → μήνυμα που σβήνει μόνο του, 0, κανένα παράθυρο', () => {
  let anoigmata = 0, minima = null;
  const m = { deixe: t => { minima = t; }, krypse: () => { minima = null; } };
  const n = apomonoseEpilogis([], { parathyro: () => { anoigmata++; return { anoixe: () => 9 }; }, minima: m });
  assert.equal(n, 0);
  assert.equal(anoigmata, 0, 'το παράθυρο δεν φτιάχνεται χωρίς επιλογή');
  assert.equal(minima, MINIMA_XORIS_EPILOGI);
  assert.equal(apomonoseEpilogis(null, { parathyro: () => assert.fail(), minima: m }), 0);
  assert.equal(apomonoseEpilogis([{ orofos: null, id: 3 }, { orofos: 'L1', id: 'x' }], { parathyro: () => assert.fail(), minima: m }), 0, 'άκυρα στοιχεία = καμία επιλογή');
});

test('apomonoseEpilogis: με επιλογή → σβήνει το μήνυμα και ανοίγει ακριβώς αυτήν τη λίστα', () => {
  let lista = null, minima = 'παλιό';
  const m = { deixe: t => { minima = t; }, krypse: () => { minima = null; } };
  const epilogi = [{ orofos: 'L1', id: 4 }, { orofos: 'L2', id: '7' }];
  const n = apomonoseEpilogis(epilogi, { parathyro: () => ({ anoixe: l => { lista = l; return l.length; } }), minima: m });
  assert.equal(n, 2);
  assert.deepEqual(lista, epilogi);
  assert.equal(minima, null, 'το παλιό «Διάλεξε πρώτα…» δεν μένει πάνω στο 3D');
});

// ─── κουμπί «Απομόνωση» στη γραμμή επιλογής ───────────────────────────────────────────────────────────────
function grammi({ selidaApom = false, epilegmena = [] } = {}) {
  const doc = neoDoc(), ev = new Gegonota(), canvas = new Kombos(doc, 'canvas');
  doc.body.append(canvas);
  if (selidaApom) { const b = new Kombos(doc, 'button'); b.id = 'v3apom'; doc.body.append(b); }
  const klisis = [];
  const ctx = {
    canvas, ev, leitourgia: 'one',
    epilogi: { trexousa: epilegmena.length ? epilegmena[0] : null, api: { analysi: () => 'stoixeio', exeiOmoia: () => false, epilegmena: () => epilegmena } },
    apomonose: l => { klisis.push(l); return 0; },
  };
  const g = grammiEpilogis(ctx);
  return { doc, ev, ctx, g, klisis, koumpi: stoixeio(doc, 'v3ge-apomonosi') };
}

test('γραμμή επιλογής: «Απομόνωση» υπάρχει και καλεί τη μία εντολή του viewer με την τρέχουσα επιλογή', () => {
  const { koumpi, klisis, ctx, ev } = grammi();
  assert.ok(koumpi, 'κουμπί σε κάθε σελίδα με viewer (και στη μελέτη)');
  assert.equal(koumpi.getAttribute('aria-disabled'), 'true', 'χωρίς επιλογή φαίνεται ανενεργό');
  assert.equal(koumpi.disabled, false, 'αλλά πατιέται: εξηγεί τι λείπει');
  koumpi.fire('click');
  assert.deepEqual(klisis, [undefined], 'χωρίς λίστα: ο viewer διαβάζει την τρέχουσα επιλογή (3D, δέντρο, κάτοψη)');
  ctx.epilogi.trexousa = { orofos: 'L1', id: 1 };
  ev.emit('epilogi', { plithos: 1 });
  assert.equal(koumpi.getAttribute('aria-disabled'), 'false', 'ενεργό μόλις υπάρξει επιλογή από οπουδήποτε');
});

test('γραμμή επιλογής: όχι δεύτερο κουμπί όταν η σελίδα έχει ήδη #v3apom', () => {
  assert.equal(grammi({ selidaApom: true }).koumpi, undefined);
});

test('μητρώο εντολών και πυρήνας: η «Απομόνωση» της γραμμής είναι η ίδια εντολή, συνδεμένη στον viewer', () => {
  assert.ok(vresEntoli('apomonosi').epiloges.includes('.v3-grammi-epilogis .v3ge-apomonosi'));
  const p = pigi('pyrinas.js');
  assert.match(p, /ctx\.minima = minima3d\(/);
  assert.match(p, /ctx\.apomonose = lista => apomonoseEpilogis\(/);
  assert.ok(p.indexOf('ctx.apomonose =') < p.indexOf('ctx.grammiEpilogis = grammiEpilogis(ctx)'), 'πριν από τη γραμμή επιλογής');
  assert.match(p, /apomonose: lista => ctx\.apomonose\(lista\)/);
  assert.match(p, /ctx\.minima\.katastrofi\(\)/);
});

// ─── #525, 2ος γύρος: η επιλογή του 3D φτάνει ως γεωμετρία στο παράθυρο ──────────────────────────────────
const THREE = await import('three');
const { psevdonymoFid, stoixeiaPlegmatos } = await import('../../public/v3/ylika.js');
const { kleidi, apoKleidi, kyklosEpilogis } = await import('../../public/v3/logiki.js');
const { skiniApomonosis } = await import('../../public/v3/parathyro_apomonosis.js');
const { MINIMA_XORIS_GEOMETRIAS } = await import('../../public/v3/minima_3d.js');

// όροφος όπως τον φορτώνει ο πυρήνας από το GLB: _feature_id_0 (Uint16, όπως το γράφει το EXT_meshopt) → fid, ids ανά πλέγμα
function orofosGlb(id, fids) {
  const g = new THREE.BufferGeometry(), P = [], F = [];
  fids.forEach((f, t) => { P.push(t, 0, 0, t + 1, 0, 0, t, 1, 0); F.push(f, f, f); });
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('_feature_id_0', new THREE.BufferAttribute(new Uint16Array(F), 1));
  psevdonymoFid(g);
  const o = new THREE.Mesh(g, new THREE.MeshLambertMaterial());
  o.updateMatrixWorld(true);
  o.userData = { orofos: id, ids: stoixeiaPlegmatos(g) };
  const feats = Array.from({ length: Math.max(...fids) + 1 }, (_, i) => ({ n: `ΣΤΟΙΧΕΙΟ_${i}` }));
  feats[363] = { n: 'ΚΑΓΚΕΛΟ_6_34', ifc: 'IfcRailing' };
  return { id, feats, meshes: [o] };
}

test('#525: κάγκελο από τον κύκλο «1/N» του κλικ (2ο κάτω από τον δείκτη) → το παράθυρο έχει ≥1 στοιχείο με γεωμετρία', () => {
  const FL = new Map([['6', orofosGlb('6', [575, 363, 363, 12])]]);
  // δύο στοιχεία κάτω από τον δείκτη: μπροστά το τζάμι (575), πίσω το κάγκελο (363)· δεύτερο κλικ στο ίδιο σημείο = «2/2»
  const kleidia = [kleidi('6', 575), kleidi('6', 363)];
  const k1 = kyklosEpilogis(null, { x: 10, y: 10, t: 0 }, kleidia);
  const k2 = kyklosEpilogis(k1, { x: 11, y: 10, t: 300 }, kleidia);
  assert.equal(k2.i, 1);
  const epilegmena = [apoKleidi(k2.kleidia[k2.i])];   // ό,τι δίνει το epilogi.epilegmena() μετά το κλικ
  assert.deepEqual(epilegmena, [{ orofos: '6', id: 363 }]);
  const s = skiniApomonosis(FL, epilegmena, { akmes: false });
  assert.equal(s.plithos, 1);
  assert.equal(s.trigona, 2, 'τα δύο τρίγωνα του κάγκελου');
  assert.ok(s.kouti, 'κουτί για την πλαισίωση = υπάρχει γεωμετρία');
  s.apothesi();
});

test('#525: επιλογή από mesh του IFC (Ρεαλιστικό) με αριθμητικό όροφο → ίδιο αποτέλεσμα', () => {
  const FL = new Map([['6', orofosGlb('6', [363])]]);
  const s = skiniApomonosis(FL, [{ orofos: 6, id: '363' }], { akmes: false });   // όπως από userData του mesh
  assert.equal(s.plithos, 1);
  assert.ok(s.kouti);
  s.apothesi();
});

test('#525: η επιλογή δεν έχει γεωμετρία σε αυτή την προβολή → το παράθυρο κλείνει και μένει μήνυμα που σβήνει μόνο του', () => {
  let kleisimata = 0, minima = null;
  const p = { anoixe: () => 0, kleise: () => { kleisimata++; return true; } };
  const m = { deixe: t => { minima = t; }, krypse: () => { minima = null; } };
  const n = apomonoseEpilogis([{ orofos: '6', id: 363 }], { parathyro: () => p, minima: m });
  assert.equal(n, 0);
  assert.equal(kleisimata, 1, 'κανένα άδειο παράθυρο ανοιχτό');
  assert.equal(minima, MINIMA_XORIS_GEOMETRIAS);
  assert.equal(MINIMA_XORIS_GEOMETRIAS, 'Η επιλογή δεν έχει γεωμετρία σε αυτή την προβολή.');
  // με γεωμετρία: κανένα κλείσιμο, κανένα μήνυμα
  kleisimata = 0;
  assert.equal(apomonoseEpilogis([{ orofos: '6', id: 363 }], { parathyro: () => ({ ...p, anoixe: () => 1 }), minima: m }), 1);
  assert.equal(kleisimata, 0);
  assert.equal(minima, null);
});

test('#525: το παράθυρο μετρά μόνο ό,τι σχεδιάζει, και το «Τίποτα για απομόνωση» κρύβεται όταν υπάρχει γεωμετρία', () => {
  const p = readFileSync(new URL('../../public/v3/parathyro_apomonosis.js', import.meta.url), 'utf8');
  // το display:flex του .v3-apom-keno νικούσε το hidden: το κείμενο έμενε πάνω από το στοιχείο
  assert.match(p, /\.v3-apom-keno\[hidden\]\{display:none\}/);
  assert.match(p, /return skini\.kouti \? skini\.plithos : 0;/);
});

test('γραμμή επιλογής (εισιτήριο 662): το πατημένο αλλάζει φόντο ΚΑΙ κείμενο, από τα tokens του koino.css', () => {
  const { doc, ev } = grammi();
  const zoom = stoixeio(doc, 'v3ge-zoom');
  ev.emit('ergaleio', { zoom: true });
  assert.equal(zoom.getAttribute('aria-pressed'), 'true');
  assert.deepEqual([zoom.style.background, zoom.style.color], ['var(--sky)', 'var(--on-accent)']);
  ev.emit('ergaleio', { zoom: false });
  assert.deepEqual([zoom.getAttribute('aria-pressed'), zoom.style.background, zoom.style.color], ['false', 'transparent', 'inherit']);
});
