// «Όλα» των «Επιπέδων 3D» (ADR-0027): το τελειωμένο κτίριο με τα ρολά· εκσκαφές, καλούπια, φυσικό έδαφος και δίκτυα μόνο από τη
// γραμμή τους. Αληθινό μενού και αληθινό oratotita.js, φτιαχτά δεδομένα. Και η σειρά βάθους των χωματουργικών.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';

const { KatastasiStoixeion, KANALI } = await import('../../public/v3/ylika.js');
const { oratotita } = await import('../../public/v3/oratotita.js');
const { epipedaUI } = await import('../../public/v3/epipeda_ui.js');
const { offsetStrosis, OFFSET_KLISIS } = await import('../../public/v3/logiki.js');

// Ελάχιστο DOM, όπως στο v3_rola.test.mjs
const kebab = s => s.replace(/[A-Z]/g, c => '-' + c.toLowerCase());
class Kombos {
  constructor(doc, tag) {
    this.ownerDocument = doc; this.tagName = tag.toUpperCase(); this.children = []; this.parentNode = null; this.attrs = new Map();
    this.keimeno = ''; this.hidden = false; this.disabled = false; this.style = {}; this.akroates = [];
    const self = this;
    this.dataset = new Proxy({}, {
      get: (_, k) => self.attrs.get('data-' + kebab(String(k))),
      set: (_, k, v) => { self.attrs.set('data-' + kebab(String(k)), String(v)); return true; },
    });
    this.classList = {
      contains: c => self.klaseis().includes(c),
      toggle: (c, nai) => { const s = new Set(self.klaseis()); if (nai ?? !s.has(c)) s.add(c); else s.delete(c); self.className = [...s].join(' '); },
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
  setAttribute(k, v) { this.attrs.set(k, String(v)); }
  getAttribute(k) { return this.attrs.has(k) ? this.attrs.get(k) : null; }
  append(...ks) { for (const k of ks) { k.parentNode = this; this.children.push(k); } }
  get textContent() { return this.keimeno + this.children.map(c => c.textContent).join(''); }
  set textContent(v) { this.children = []; this.keimeno = String(v); }
  *apogonoi() { for (const c of this.children) { yield c; yield* c.apogonoi(); } }
  tairiazei(sel) {
    const m = sel.match(/^([a-z]*)(?:#([\w-]+))?((?:\.[\w-]+)*)((?:\[[\w-]+(?:="[^"]*")?\])*)$/u);
    if (!m) throw new Error('επιλογέας: ' + sel);
    if (m[1] && this.tagName !== m[1].toUpperCase()) return false;
    if (m[2] && this.id !== m[2]) return false;
    for (const c of m[3].split('.').filter(Boolean)) if (!this.klaseis().includes(c)) return false;
    for (const [, k, v] of m[4].matchAll(/\[([\w-]+)(?:="([^"]*)")?\]/gu)) {
      if (!this.attrs.has(k) || (v != null && this.attrs.get(k) !== v)) return false;
    }
    return true;
  }
  querySelectorAll(sel) { return [...this.apogonoi()].filter(k => k instanceof Kombos && k.tairiazei(sel)); }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  closest(sel) { for (let k = this; k; k = k.parentNode) if (k.tairiazei?.(sel)) return k; return null; }
  contains(k) { for (; k; k = k.parentNode) if (k === this) return true; return false; }
  addEventListener(t, f) { this.akroates.push([t, f]); }
  removeEventListener(t, f) { this.akroates = this.akroates.filter(([a, b]) => a !== t || b !== f); }
}
class KeimenoK { constructor(t) { this.t = t; this.children = []; } get textContent() { return this.t; } *apogonoi() {} }
function neoDoc() {
  const doc = { createElement: t => new Kombos(doc, t), createTextNode: t => new KeimenoK(t) };
  doc.head = new Kombos(doc, 'head');
  return doc;
}
const klik = (doxeio, b, alt = false) => doxeio.akroates.filter(([t]) => t === 'click').forEach(([, f]) => f({ target: b, altKey: alt }));

const FYS = 'ΕΔΑΦΟΣ_ΦΥΣΙΚΟ', DIA = 'ΕΔΑΦΟΣ_ΔΙΑΜΟΡΦΩΜΕΝΟ', EKS = 'ΕΚΣΚΑΦΗ_ΔΟΚΙΜΗ', KAL = 'ΚΑΛΟΥΠΙ_ΔΟΚΙΜΗ', HM = 'ΗΜ_ΥΔΡΕΥΣΗ_ΚΡΥΟ', TOI = 'ΤΟΙΧΟΠΟΙΙΕΣ', KOU = 'ΚΟΥΦΩΜΑΤΑ';
const OLA = [FYS, DIA, EKS, KAL, HM, TOI, KOU];

/** Μενού πάνω στην αληθινή ορατότητα: ένας όροφος με ένα στοιχείο ανά επίπεδο και ένα ρολό. */
function stise({ r = {}, meArxika = true } = {}) {
  const feats = [...OLA.map(ly => ({ ly, p: `ΟΡΟΦΟΣ_0/IfcWall/${ly}` })), { ly: KOU, p: 'ΟΡΟΦΟΣ_0/IfcShadingDevice/ΡΟΛΟ' }];
  const akr = new Map(), on = (t, f) => { if (!akr.has(t)) akr.set(t, []); akr.get(t).push(f); };
  const ctx = {
    SEIRA: ['-1', '0'], idx: { arxika_epipeda: { 'ΚΑΛΟΥΠΙ_*': [] } }, FL: new Map(), anaFortosi: [], zitaSxediasi() {},
    orofos: '0', oratoi: () => [ctx.orofos], ev: { emit: t => (akr.get(t) || []).forEach(f => f()) },
  };
  const o = oratotita(ctx), rec = { id: '0', feats, kat: new KatastasiStoixeion(feats.length), meshes: [{ visible: true, userData: { ids: feats.map((_, i) => i) } }] };
  ctx.FL.set('0', rec); ctx.anaFortosi.forEach(f => f(rec));
  const v3 = {
    euretirio: { layers: {} }, epipedaPouXrisimopoiountai: () => OLA, oratoiOrofoi: () => ctx.oratoi(), stoixeia: id => ctx.FL.get(id)?.feats ?? [],
    epipedo: (ly, orato) => o.api.vale({ ly }, orato), oratotita: o.api, on, off() {},
    ...(meArxika ? { epipedaArxika: () => o.api.vale({}, true) } : {}),
  };
  const doxeio = new Kombos(neoDoc(), 'div'); doxeio.id = 'v3layers';
  epipedaUI(doxeio, v3, { log: { warn() {} }, ...r });
  const b = sel => doxeio.querySelector(sel), pata = sel => klik(doxeio, b(sel));
  const fainontai = () => feats.filter((_, i) => !rec.kat.get(i, KANALI.kryfo)).map(f => (f.p.includes('Shading') ? 'ΡΟΛΟ' : f.ly));
  const fortose = (id, lys) => { const f = lys.map(ly => ({ ly })), x = { id, feats: f, kat: new KatastasiStoixeion(f.length), meshes: [] }; ctx.FL.set(id, x); ctx.anaFortosi.forEach(g => g(x)); return () => f.filter((_, i) => !x.kat.get(i, KANALI.kryfo)).map(y => y.ly); };
  return { ctx, o, doxeio, b, pata, fainontai, fortose };
}
const KTIRIO = [DIA, TOI, KOU, 'ΡΟΛΟ'];

test('«Όλα»: ό,τι φαίνεται από προεπιλογή, όχι εκσκαφές, καλούπια, φυσικό έδαφος, δίκτυα', () => {
  const { pata, fainontai } = stise();
  assert.deepEqual(fainontai(), KTIRIO);
  pata('[data-ep="ola"]'); assert.deepEqual(fainontai(), KTIRIO);
  pata('[data-ep="kanena"]'); assert.deepEqual(fainontai(), []);
  pata('[data-ep="ola"]'); assert.deepEqual(fainontai(), KTIRIO);
});

test('«Όλα» με κλειστά ρολά: τα ανοίγει', () => {
  const { pata, fainontai } = stise();
  pata('[data-rola]'); assert.ok(!fainontai().includes('ΡΟΛΟ'));
  pata('[data-ep="ola"]'); assert.deepEqual(fainontai(), KTIRIO);
});

test('επίπεδο που άνοιξε ο χρήστης από τη γραμμή του μένει ανοιχτό· μετά από «Κανένα» γυρίζει στην αρχική του', () => {
  const { pata, fainontai } = stise();
  pata(`[data-l3="${EKS}"]`); pata('[data-ep="ola"]');
  assert.deepEqual(fainontai(), OLA.filter(l => KTIRIO.includes(l) || l === EKS).concat('ΡΟΛΟ'));
  pata('[data-ep="kanena"]'); pata('[data-ep="ola"]');
  assert.deepEqual(fainontai(), KTIRIO);
});

test('«Κανένα» και «Όλα» από το υπόγειο: στο ισόγειο το διαμορφωμένο έδαφος φαίνεται πάλι', () => {
  const { ctx, o, pata, fainontai } = stise();
  ctx.orofos = '-1'; o.arxika();
  pata('[data-ep="kanena"]'); pata('[data-ep="ola"]');
  ctx.orofos = '0'; o.arxika();
  assert.deepEqual(fainontai(), KTIRIO);
});

test('λίστα που όρισε η σελίδα (3D Κατασκευής): το «Όλα» την ανοίγει ολόκληρη', () => {
  const { pata, fainontai } = stise({ r: { epipeda: [EKS, KAL] } });
  pata('[data-ep="ola"]');
  assert.ok(fainontai().includes(EKS) && fainontai().includes(KAL) && !fainontai().includes(FYS));
});

const mono = ly => `[data-mono-l3="${ly}"]`, grammi = ly => `[data-l3="${ly}"]`, PRIN = '[data-ep="prin"]';

test('προεπιλογή → «Μόνο» → «Πίσω»: ίδια ορατότητα, οι εκσκαφές κρυφές, «Κρυμμένα» 0', () => {
  const { o, b, pata, fainontai } = stise();
  pata(mono(TOI));
  assert.deepEqual([fainontai(), b(mono(TOI)).textContent, b(mono(TOI)).getAttribute('aria-pressed'), b(mono(DIA)).textContent], [[TOI], 'Πίσω', 'true', 'Μόνο']);
  assert.ok(o.kryfa() > 0);
  pata(mono(TOI));
  assert.deepEqual([fainontai(), o.kryfa(), b(mono(TOI)).textContent], [KTIRIO, 0, 'Μόνο']);
});

test('Alt + κλικ στη γραμμή και «Μόνο» είναι το ίδιο: το ένα γυρίζει το άλλο', () => {
  const { doxeio, b, pata, fainontai } = stise();
  klik(doxeio, b(grammi(EKS)), true); assert.deepEqual(fainontai(), [EKS]);
  pata(mono(EKS)); assert.deepEqual(fainontai(), KTIRIO);
});

test('«Πίσω» (LAYUNISO): κρατά ό,τι άλλαξε ο χρήστης μετά το «Μόνο»', () => {
  const { pata, fainontai } = stise();
  pata(mono(TOI)); pata(grammi(EKS)); pata(grammi(DIA)); pata(grammi(DIA));   // άνοιξε την εκσκαφή· το διαμορφωμένο το άνοιξε και το έκλεισε
  pata(mono(TOI));
  assert.deepEqual(fainontai(), [EKS, TOI, KOU, 'ΡΟΛΟ'], 'μετρά η τελευταία επιλογή του χρήστη');
});

test('δεύτερο «Μόνο» πριν από το «Πίσω»: γυρίζει στην εικόνα πριν από το πρώτο', () => {
  const { b, pata, fainontai } = stise();
  pata(grammi(DIA)); pata(mono(TOI)); pata(mono(KOU));
  assert.deepEqual([fainontai(), b(mono(TOI)).textContent], [[KOU, 'ΡΟΛΟ'], 'Μόνο']);
  pata(mono(KOU)); assert.deepEqual(fainontai(), [TOI, KOU, 'ΡΟΛΟ']);
});

test('«Προηγούμενη προβολή» (LAYERP): ένα βήμα τη φορά, και μετά από «Όλα» και «Κανένα»· ανενεργό στην αρχή', () => {
  const { b, pata, fainontai } = stise(), anenergo = () => b(PRIN).getAttribute('aria-disabled');
  assert.equal(anenergo(), 'true'); pata(PRIN); assert.deepEqual(fainontai(), KTIRIO);
  pata(grammi(EKS)); const meEks = fainontai();
  pata(mono(TOI)); pata('[data-ep="kanena"]'); pata('[data-ep="ola"]');
  assert.deepEqual([fainontai(), anenergo()], [KTIRIO, 'false']);
  pata(PRIN); assert.deepEqual(fainontai(), []);
  pata(PRIN); assert.deepEqual([fainontai(), b(mono(TOI)).textContent], [[TOI], 'Πίσω'], 'το «Μόνο» ισχύει πάλι');
  pata(PRIN); assert.deepEqual(fainontai(), meEks);
  pata(PRIN); assert.deepEqual([fainontai(), anenergo()], [KTIRIO, 'true']);
});

test('βήμα χωρίς αλλαγή δεν μετρά· κρατιούνται όσα λέει η παράμετρος', () => {
  const { ctx, o, pata } = stise();
  pata('[data-ep="ola"]'); assert.equal(o.istoriko().vimata, 0);
  ctx.r = { vimataProvolis: 3 };
  for (let i = 0; i < 5; i++) pata(grammi(TOI));
  assert.equal(o.istoriko().vimata, 3);
});

test('ρολά: ο διακόπτης γυρίζει μαζί· αν τον άλλαξε ο χρήστης μετά το «Μόνο», μένει όπως τον έβαλε', () => {
  const { b, pata, fainontai } = stise(), rola = () => b('[data-rola]').getAttribute('aria-checked');
  pata('[data-rola]'); pata('[data-ep="ola"]'); pata(PRIN);
  assert.deepEqual([rola(), fainontai()], ['false', [DIA, TOI, KOU]]);
  pata(mono(TOI)); pata('[data-rola]'); pata(mono(TOI));
  assert.deepEqual([rola(), fainontai()], ['true', KTIRIO]);
});

test('δέντρο, κάρτα και μενού: ένα «Μόνο»· όροφος που φορτώνει μέσα του γυρίζει στους κανόνες του', () => {
  const { ctx, o, pata, fainontai, fortose } = stise();
  pata(grammi(TOI));
  o.monoEnallagi({ orofos: '0', id: 0 });
  assert.deepEqual(fainontai(), [FYS]);
  const allos = fortose('-1', [TOI, KOU, EKS]);
  assert.deepEqual(allos(), []);
  ctx.oratoi = () => ['-1', '0'];
  o.monoEnallagi([{ id: 0, orofos: '0' }]);
  assert.deepEqual([fainontai(), allos()], [[DIA, KOU, 'ΡΟΛΟ'], [KOU]]);
  assert.equal(o.istoriko().mono, null);
});

test('αλλαγή της σελίδας (siopila) δεν είναι βήμα, και το «Πίσω» δεν την κρατά', () => {
  const { o, pata, fainontai } = stise();
  pata(mono(TOI)); const n = o.istoriko().vimata;
  o.siopila(() => o.api.vale([{ orofos: '0', id: 5 }], false));
  assert.deepEqual([fainontai(), o.istoriko().vimata], [[], n]);
  pata(mono(TOI)); assert.deepEqual(fainontai(), KTIRIO);
});

test('χωματουργικά με κοινές όψεις: σταθερή σειρά βάθους, επίχωση μπροστά από εκσκαφή μπροστά από φυσικό έδαφος', () => {
  const u = (ly, y = 'ΕΔΑΦΟΣ') => offsetStrosis(y, ly).polygonOffsetUnits;
  assert.ok(u('ΕΠΙΧΩΣΗ_ΔΟΚΙΜΗ') < u(EKS) && u(EKS) < u(FYS));
  assert.ok(u(DIA) < u('ΕΠΙΧΩΣΗ_ΔΟΚΙΜΗ'), 'το διαμορφωμένο μένει στη βάση, μπροστά από όλα');
  assert.equal(u('ΕΚΣΚΑΦΗ_ΔΙΚΤΥΩΝ_ΔΟΚΙΜΗ', '-'), u(EKS), 'από το επίπεδο, όχι από το υλικό');
  assert.deepEqual(offsetStrosis('ΦΕΡ_ΣΚΥΡΟΔΕΜΑ', 'ΦΕΡΩΝ'), offsetStrosis('ΦΕΡ_ΣΚΥΡΟΔΕΜΑ'), 'τα άλλα επίπεδα δεν αλλάζουν');
  assert.equal(offsetStrosis('ΕΔΑΦΟΣ', FYS).polygonOffsetFactor, OFFSET_KLISIS);
});
