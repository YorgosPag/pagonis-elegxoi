// ΠΛΟΗΓ-ΑΚΙΝ-01 (#560): ο επιλογέας ακινήτου της σελίδας μελέτης, η πλοήγηση (pushState / Back) και οι μικρογραφίες.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { epilogeasAkinitou, KEIMENA, ploigisiAkinitou, syndeseMikrografies } from '../../public/v3/epilogeas_akinitou.js';

// Ελάχιστο ψεύτικο DOM: μόνο ό,τι χρησιμοποιεί ο επιλογέας.
class Stoixeio {
  constructor(tag) { this.tag = tag; this.children = []; this.attrs = {}; this.dataset = {}; this.akroates = {}; this.hidden = false; this.textContent = ''; this.value = ''; this.id = ''; this.className = ''; this.disabled = false; this.parent = null; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  removeAttribute(k) { delete this.attrs[k]; }
  appendChild(c) { c.parent = this; this.children.push(c); return c; }
  replaceChildren(...c) { this.children = []; c.forEach(x => this.appendChild(x)); }
  addEventListener(t, h) { (this.akroates[t] ||= []).push(h); }
  removeEventListener(t, h) { this.akroates[t] = (this.akroates[t] || []).filter(x => x !== h); }
  steile(t, ev = {}) { const e = { target: this, preventDefault() { this.prolipsi = true; }, stopPropagation() { this.stamatise = true; }, ...ev }; for (const h of this.akroates[t] || []) h(e); return e; }
  click() { return this.steile('click'); }
  focus() { this.estiasi = true; }
  contains(x) { for (let p = x; p; p = p.parent) if (p === this) return true; return false; }
  oloi() { return this.children.flatMap(c => [c, ...c.oloi()]); }
  vres(f) { return this.oloi().find(f); }
}
// Το έγγραφο: createElement και ακροατές (pointerdown έξω από τη ρίζα, #580).
const doc = () => { const d = new Stoixeio('#document'); d.createElement = t => new Stoixeio(t); return d; };
const LISTA = [
  { kwd: 'K-QQ-1.01', onoma: 'Διαμέρισμα K1.1', ktirio: 'K', orofos: '1', etiketaOrofou: 'Όροφος 1', orofoi: ['1'] },
  { kwd: 'K-QQ-1.02', onoma: 'Διαμέρισμα K1.2', ktirio: 'K', orofos: '1', etiketaOrofou: 'Όροφος 1', orofoi: ['1'] },
  { kwd: 'K-QQ-2.01', onoma: 'Διαμέρισμα K2.1', ktirio: 'K', orofos: '2', etiketaOrofou: 'Όροφος 2', orofoi: ['2'] },
  { kwd: 'N-QQ-0.01', onoma: 'Κατάστημα', ktirio: 'N', orofos: '0', etiketaOrofou: 'Ισόγειο', orofoi: ['0'] },
];
const tick = () => new Promise(r => setTimeout(r, 0));
function ftiaxe(trexon = 'K-QQ-1.02', fortoseLista = async () => LISTA) {
  const metavaseis = [];
  let fortoseis = 0;
  const d = doc();
  const e = epilogeasAkinitou(d, { trexon, fortoseLista: () => { fortoseis++; return fortoseLista(); }, metavasi: k => metavaseis.push(k) });
  const r = e.stoixeio;
  const kl = c => r.vres(x => x.className === c);
  return { e, r, d, metavaseis, fortoseis: () => fortoseis, piso: kl('v3-ea-piso'), koumpi: kl('v3-ea-trexon'), mpros: kl('v3-ea-mpros'),
    panel: kl('v3-ea-panel'), pedio: r.vres(x => x.tag === 'input'), lista: kl('v3-ea-lista'),
    epiloges: () => kl('v3-ea-lista').children.filter(x => x.attrs.role === 'option'),
    omades: () => kl('v3-ea-lista').children.filter(x => x.attrs.role === 'presentation').map(x => x.textContent) };
}

test('ο επιλογέας δείχνει το τρέχον ακίνητο και φορτώνει τη λίστα μόνο όταν χρειαστεί (μία φορά)', async () => {
  const t = ftiaxe();
  assert.equal(t.koumpi.textContent, 'K-QQ-1.02 ▾');
  assert.equal(t.koumpi.attrs['aria-haspopup'], 'listbox');
  assert.equal(t.panel.hidden, true);
  assert.equal(t.fortoseis(), 0);
  t.koumpi.click(); await tick();
  assert.equal(t.panel.hidden, false);
  assert.equal(t.koumpi.attrs['aria-expanded'], 'true');
  assert.equal(t.pedio.estiasi, true);
  assert.deepEqual(t.omades(), ['Κτίριο K · Όροφος 1', 'Κτίριο K · Όροφος 2', 'Κτίριο N · Ισόγειο']);
  assert.equal(t.epiloges().length, 4);
  const trexousa = t.epiloges().find(x => x.attrs['aria-current'] === 'page');
  assert.equal(trexousa.dataset.kwd, 'K-QQ-1.02');
  assert.equal(trexousa.attrs['aria-selected'], 'true');
  assert.equal(t.pedio.attrs['aria-activedescendant'], trexousa.id);
  t.koumpi.click(); assert.equal(t.panel.hidden, true);
  t.koumpi.click(); await tick();
  assert.equal(t.fortoseis(), 1);
});

test('αναζήτηση, βελάκια και Enter: μετάβαση στο επιλεγμένο· Escape κλείνει', async () => {
  const t = ftiaxe();
  await t.e.anoixe();
  t.pedio.value = 'διαμερισμα';
  t.pedio.steile('input');
  assert.equal(t.epiloges().length, 3);
  t.pedio.steile('keydown', { key: 'ArrowDown' });
  assert.equal(t.epiloges()[2].attrs['aria-selected'], 'true');
  t.pedio.steile('keydown', { key: 'Enter' });
  assert.deepEqual(t.metavaseis, ['K-QQ-2.01']);
  assert.equal(t.panel.hidden, true);
  assert.equal(t.koumpi.estiasi, true);
  await t.e.anoixe();
  t.pedio.value = 'ζζζ'; t.pedio.steile('input');
  assert.equal(t.epiloges().length, 0);
  assert.equal(t.r.vres(x => x.className === 'v3-ea-minima' && x.tag === 'div').textContent, KEIMENA.kamia);
  const esc = t.pedio.steile('keydown', { key: 'Escape' });
  assert.equal(esc.stamatise, true);
  assert.equal(t.panel.hidden, true);
});

test('κλικ σε επιλογή: μετάβαση· στο ίδιο ακίνητο τίποτα', async () => {
  const t = ftiaxe();
  await t.e.anoixe();
  t.epiloges()[1].click();
  assert.deepEqual(t.metavaseis, []);
  await t.e.anoixe();
  t.epiloges()[3].click();
  assert.deepEqual(t.metavaseis, ['N-QQ-0.01']);
});

test('◀ ▶ και Alt+PageUp / Alt+PageDown: γείτονες της λίστας, μήνυμα και απενεργοποίηση στα άκρα', async () => {
  const t = ftiaxe('K-QQ-1.01');
  const pliktra = new Stoixeio('doc');
  t.e.syndesePliktra(pliktra);
  assert.equal(await t.e.vima(-1), null);
  assert.equal(t.r.vres(x => x.attrs.role === 'status').textContent, KEIMENA.proto);
  assert.equal(t.piso.disabled, true);
  assert.equal(t.mpros.disabled, false);
  t.mpros.click(); await tick();
  assert.deepEqual(t.metavaseis, ['K-QQ-1.02']);
  const ev = pliktra.steile('keydown', { altKey: true, key: 'PageDown' }); await tick();
  assert.equal(ev.prolipsi, true);
  assert.deepEqual(t.metavaseis, ['K-QQ-1.02', 'K-QQ-1.02']);   // το τρέχον αλλάζει μόνο με orise (μετά τη φόρτωση)
  t.e.orise('N-QQ-0.01');
  assert.equal(t.koumpi.textContent, 'N-QQ-0.01 ▾');
  assert.equal(t.mpros.disabled, true);
  pliktra.steile('keydown', { key: 'PageDown' }); await tick();
  assert.equal(t.metavaseis.length, 2);
});

test('άνοιγμα με φίλτρο ορόφου / κτιρίου και «όλα τα ακίνητα»', async () => {
  const t = ftiaxe();
  await t.e.anoixe({ orofos: '1', ktirio: 'Κ', epilegmeno: 'K-QQ-1.01' });   // «Κ» ελληνικό του σκαριφήματος
  assert.deepEqual(t.epiloges().map(x => x.dataset.kwd), ['K-QQ-1.01', 'K-QQ-1.02']);
  assert.equal(t.epiloges()[0].attrs['aria-selected'], 'true');
  const filtro = t.r.vres(x => x.className === 'v3-ea-filtro');
  assert.equal(filtro.hidden, false);
  filtro.children[1].click();
  assert.equal(t.epiloges().length, 4);
  await t.e.anoixe({ ktirio: 'N' });
  assert.deepEqual(t.epiloges().map(x => x.dataset.kwd), ['N-QQ-0.01']);
});

test('αποτυχία της λίστας: μήνυμα και νέα προσπάθεια την επόμενη φορά', async () => {
  let n = 0;
  const t = ftiaxe('K-QQ-1.01', async () => { if (++n === 1) throw new Error('χωρίς δίκτυο'); return LISTA; });
  await t.e.anoixe();
  assert.match(t.r.vres(x => x.className === 'v3-ea-minima' && x.tag === 'div').textContent, /χωρίς δίκτυο/);
  await t.e.anoixe();
  assert.equal(t.epiloges().length, 4);
  assert.throws(() => epilogeasAkinitou(doc(), {}), /fortoseLista/);
});

// Ψεύτικο παράθυρο με ιστορικό.
function parathyro(href) {
  const w = new Stoixeio('window');
  const p = { klisis: [] };
  w.location = { href, assign: u => p.klisis.push(['assign', u]), reload: () => p.klisis.push(['reload']) };
  w.history = {
    state: { allo: 1 }, eggrafes: [],
    replaceState(s, _, u) { this.state = s; w.location.href = u; },
    pushState(s, _, u) { this.state = s; this.eggrafes.push(u); w.location.href = u; },
  };
  w.piso = u => { w.location.href = u; w.steile('popstate'); };
  return { w, p };
}
const H = k => `https://x.web.app/meleti.html?ergo=pagonis&akinito=${k}`;

test('πλοήγηση: pushState στο ?akinito=, Back με popstate, καμία επαναφόρτωση', async () => {
  const { w, p } = parathyro(H('K-QQ-1.01'));
  const fortothikan = [], allages = [];
  const n = ploigisiAkinitou({ parathyro: w, fortose: async k => { fortothikan.push(k); return true; }, otanAllaxei: k => allages.push(k) });
  assert.deepEqual(w.history.state, { allo: 1, akinito: 'K-QQ-1.01' });
  assert.equal(await n.pigaine('K-QQ-2.01'), true);
  assert.equal(w.history.eggrafes.at(-1), H('K-QQ-2.01'));
  assert.equal(n.trexon(), 'K-QQ-2.01');
  assert.equal(await n.pigaine('K-QQ-2.01'), false);   // το ίδιο: τίποτα
  w.piso(H('K-QQ-1.01')); await tick();
  assert.deepEqual(fortothikan, ['K-QQ-2.01', 'K-QQ-1.01']);
  assert.deepEqual(allages, ['K-QQ-2.01', 'K-QQ-1.01']);
  assert.equal(w.history.eggrafes.length, 1);          // το Back δεν γράφει νέα εγγραφή
  assert.deepEqual(p.klisis, []);
  n.katastrepse();
  w.piso(H('K-QQ-2.01')); await tick();
  assert.equal(fortothikan.length, 2);
});

test('πλοήγηση: σελίδα χωρίς ανανέωση → κανονική μετάβαση· σφάλμα → μένει το τρέχον', async () => {
  const { w, p } = parathyro(H('K-QQ-1.01'));
  const n = ploigisiAkinitou({ parathyro: w, fortose: async () => false });
  await n.pigaine('K-QQ-2.01');
  assert.deepEqual(p.klisis, [['assign', H('K-QQ-2.01')]]);
  w.piso(H('K-QQ-1.02')); await tick();
  assert.deepEqual(p.klisis.at(-1), ['reload']);

  const b = parathyro(H('K-QQ-1.01'));
  const sfalmata = [];
  const m = ploigisiAkinitou({ parathyro: b.w, fortose: async () => { throw new Error('δεν υπάρχει μελέτη'); }, otanApotyxei: (k, e) => sfalmata.push([k, e.message]) });
  assert.equal(await m.pigaine('K-QQ-2.01'), false);
  assert.deepEqual(sfalmata, [['K-QQ-2.01', 'δεν υπάρχει μελέτη']]);
  assert.equal(m.trexon(), 'K-QQ-1.01');
  assert.equal(b.w.history.eggrafes.length, 0);
});

test('πλοήγηση: δύο γρήγορες αλλαγές, μετρά μόνο η τελευταία', async () => {
  const { w } = parathyro(H('K-QQ-1.01'));
  const anamones = {};
  const n = ploigisiAkinitou({ parathyro: w, fortose: k => new Promise(r => { anamones[k] = r; }) });
  const a = n.pigaine('K-QQ-1.02'), b = n.pigaine('K-QQ-2.01');
  anamones['K-QQ-2.01'](true); anamones['K-QQ-1.02'](true);
  assert.equal(await b, true);
  assert.equal(await a, false);
  assert.equal(n.trexon(), 'K-QQ-2.01');
  assert.deepEqual(w.history.eggrafes, [H('K-QQ-2.01')]);
});

test('μικρογραφίες: όροφος του αξονομετρικού → λίστα του ορόφου· κάτοψη → μετάβαση· κτίριο → λίστα του κτιρίου', async () => {
  const kliseis = [], metavaseis = [];
  const epilogeas = {
    listaTora: () => LISTA, lista: async () => LISTA,
    anoixe: o => kliseis.push(o),
  };
  const ploigisi = { trexon: () => 'K-QQ-1.01', pigaine: k => metavaseis.push(k) };
  const riza = new Stoixeio('doc');
  const off = syndeseMikrografies(riza, { epilogeas, ploigisi, epiloges: '#ka,#ks', axonometrika: '#ka' });
  const svg = id => ({ id, matches: s => s.split(',').includes(`#${id}`) });
  const stoxos = (s, dataset) => {
    const e = { dataset, closest: q => (q === '#ka,#ks' ? s : e) };
    return { target: e, stopPropagation() { this.stamatise = true; }, preventDefault() {} };
  };
  const kane = async ev => { for (const h of riza.akroates.click) await h(ev); return ev; };

  let ev = await kane(stoxos(svg('ka'), { kw: 'K-QQ-2.01' }));
  assert.equal(ev.stamatise, true);
  assert.deepEqual(kliseis.at(-1), { orofos: '2', ktirio: 'K', epilegmeno: 'K-QQ-2.01' });
  await kane(stoxos(svg('ks'), { kw: 'K-QQ-1.02' }));
  assert.deepEqual(metavaseis, ['K-QQ-1.02']);
  await kane(stoxos(svg('ka'), { kt: 'Ν' }));
  assert.deepEqual(kliseis.at(-1), { ktirio: 'Ν' });
  ev = await kane(stoxos(svg('ka'), { kw: 'K-QQ-1.01' }));            // το ίδιο ακίνητο: η σελίδα
  assert.equal(ev.stamatise, undefined);
  ev = await kane(stoxos(svg('ks'), { kw: 'ΑΠΟΘΗΚΗ-9' }));            // όχι στη λίστα του IFC: η σελίδα
  assert.equal(ev.stamatise, undefined);
  ev = await kane({ target: { closest: () => null } });               // έξω από τις μικρογραφίες
  assert.equal(ev.stamatise, undefined);
  assert.equal(metavaseis.length, 1);
  off();
  assert.equal(riza.akroates.click.length, 0);
});

test('ασφάλεια: κωδικός εκτός μορφής (../x, <img>, κενό) ⇒ κανένα fortose, κανένα pushState', async () => {
  for (const kakos of ['../x', '%3Cimg%3E', '']) {
    const { w, p } = parathyro(H('K-QQ-1.01'));
    const fortothikan = [];
    const n = ploigisiAkinitou({ parathyro: w, fortose: async k => { fortothikan.push(k); return true; } });
    assert.equal(await n.pigaine(decodeURIComponent(kakos)), false);
    w.piso(H(kakos)); await tick();
    assert.deepEqual(fortothikan, [], kakos);
    assert.deepEqual(w.history.eggrafes, [], kakos);
    assert.deepEqual(p.klisis, [], kakos);
    assert.equal(n.trexon(), 'K-QQ-1.01');
  }
  const { w } = parathyro(H('K-QQ-1.01'));
  const fortothikan = [];
  const n = ploigisiAkinitou({ parathyro: w, fortose: async k => { fortothikan.push(k); return true; } });
  for (const x of [null, undefined]) assert.equal(await n.pigaine(x), false);   // όχι «null» → fortose('null')
  assert.deepEqual(fortothikan, []);
});

// --- #580: συνέχεια του ελέγχου του #566
test('#580: κλικ έξω (χωρίς εστίαση, relatedTarget = null) κλείνει τη λίστα· κλικ μέσα όχι', async () => {
  const t = ftiaxe();
  t.koumpi.click(); await tick();
  assert.equal(t.panel.hidden, false);
  t.r.steile('focusout', { relatedTarget: null });
  assert.equal(t.panel.hidden, false, 'το focusout χωρίς relatedTarget δεν φτάνει');
  t.d.steile('pointerdown', { target: t.epiloges()[0] });
  assert.equal(t.panel.hidden, false, 'μέσα στη ρίζα: μένει ανοιχτή');
  t.d.steile('pointerdown', { target: new Stoixeio('canvas') });
  assert.equal(t.panel.hidden, true);
  assert.equal(t.koumpi.attrs['aria-expanded'], 'false');
});

test('#580: τρέχον ακίνητο εκτός λίστας IFC ⇒ δικό του μήνυμα, όχι «πρώτο / τελευταίο»', async () => {
  const t = ftiaxe('K-QQ-9.99');
  const minima = () => t.r.vres(x => x.attrs.role === 'status').textContent;
  assert.equal(await t.e.vima(-1), null);
  assert.equal(minima(), KEIMENA.ektosListas);
  assert.equal(await t.e.vima(1), null);
  assert.equal(minima(), KEIMENA.ektosListas);
  assert.deepEqual(t.metavaseis, []);
});
