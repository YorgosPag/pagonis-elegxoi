// ΕΠΙΚ-3D-01 (#553): ένα κοντέινερ ροής για τα στοιχεία ελέγχου κάτω αριστερά στο 3D (gonia_elegxon.js).
// Ψεύτικο DOM (χωρίς browser): ένα κοντέινερ ανά γονέα, αγκυρωμένο μόνο κάτω, flex στήλη με gap, κύλιση· τα παιδιά στη ροή
// με order· επιστροφή στοιχείου της σελίδας εκεί που ήταν· καμία σταθερή θέση `bottom` στα κομμάτια που μπαίνουν μέσα.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { goniaElegxon, valeStiGonia, KLASI, SEIRA, STYL_GONIAS, STYL_PAIDIOU, APO_KATO_PX } from '../../public/v3/gonia_elegxon.js';
import { plaisioMeleti3d } from '../../public/v3/meleti3d_selida.js';

class Stoixeio {
  constructor(egg, tag) { this.egg = egg; this.tag = tag; this.paidia = []; this.parentElement = null; this.style = {}; this.attrs = {};
    this.dataset = {}; this.hidden = false; this.textContent = ''; this.className = ''; }
  get ownerDocument() { return this.egg; }
  get children() { return this.paidia; }
  get nextSibling() { const p = this.parentElement; return p ? p.paidia[p.paidia.indexOf(this) + 1] ?? null : null; }
  vgale() { if (this.parentElement) this.parentElement.paidia.splice(this.parentElement.paidia.indexOf(this), 1); this.parentElement = null; }
  append(...x) { for (const e of x) { e.vgale?.(); e.parentElement = this; this.paidia.push(e); } }
  insertBefore(e, prin) { e.vgale(); e.parentElement = this; this.paidia.splice(this.paidia.indexOf(prin), 0, e); }
  remove() { this.vgale(); }
  setAttribute(k, v) { this.attrs[k] = v; }
  addEventListener() {}
}
const neoDoc = () => { const egg = { createElement: t => new Stoixeio(egg, t) }; return egg; };

test('ένα κοντέινερ ανά γονέα: αγκυρωμένο μόνο κάτω, flex στήλη με gap, κύλιση αντί για επικάλυψη', () => {
  const doc = neoDoc(), goneas = doc.createElement('div');
  const g = goniaElegxon(goneas);
  assert.equal(g.className, KLASI);
  assert.equal(g.parentElement, goneas);
  assert.equal(goniaElegxon(goneas), g, 'δεύτερη κλήση: το ίδιο κοντέινερ');
  assert.equal(goneas.paidia.filter(x => x.className === KLASI).length, 1);
  assert.equal(g.style.position, 'absolute');
  assert.equal(g.style.bottom, `${APO_KATO_PX}px`, 'πάνω από το σύμβολο αξόνων (84 + 8 px)');
  assert.ok(APO_KATO_PX >= 84 + 8);
  assert.equal(g.style.top, 'auto', 'χωρίς top: ψηλώνει προς τα πάνω');
  assert.equal(g.style.display, 'flex');
  assert.equal(g.style.flexDirection, 'column');
  assert.match(g.style.gap, /^\d+px$/);
  assert.equal(g.style.overflowY, 'auto');
  assert.match(g.style.maxHeight, /^calc\(100% - \d+px\)$/);
  assert.equal(g.attrs.role, 'group');
  assert.ok(g.attrs['aria-label']);
  assert.deepEqual({ ...g.style }, { ...STYL_GONIAS });
  // άλλος γονέας → άλλο κοντέινερ· χωρίς έγγραφο → null (ήσυχα)
  assert.notEqual(goniaElegxon(doc.createElement('div')), g);
  assert.equal(goniaElegxon({ append() {} }), null);
  assert.equal(goniaElegxon(null), null);
  // αν κάποιος το έβγαλε, ξαναφτιάχνεται
  g.remove();
  const g2 = goniaElegxon(goneas);
  assert.notEqual(g2, g);
  assert.equal(g2.parentElement, goneas);
});

test('valeStiGonia: το παιδί στη ροή (static, χωρίς συντεταγμένες) με order· επιστροφή στη θέση και στα παλιά στυλ', () => {
  const doc = neoDoc(), goneas = doc.createElement('div'), selida = doc.createElement('section');
  const prin = doc.createElement('p'), ctl = doc.createElement('div'), meta = doc.createElement('p');
  selida.append(prin, ctl, meta);
  Object.assign(ctl.style, { position: 'absolute', left: '10px', bottom: '10px', zIndex: '2' });
  const gyrna = valeStiGonia(goneas, ctl, 'selida');
  const g = goniaElegxon(goneas);
  assert.equal(ctl.parentElement, g);
  assert.equal(ctl.style.position, 'static');
  assert.equal(ctl.style.bottom, '');
  assert.equal(ctl.style.left, '');
  assert.equal(ctl.style.order, String(SEIRA.selida));
  assert.equal(ctl.style.pointerEvents, 'auto', 'το κοντέινερ έχει pointer-events none· τα παιδιά πατιούνται');
  assert.equal(ctl.style.zIndex, '2', 'ό,τι δεν αφορά τη θέση μένει');
  gyrna();
  assert.equal(ctl.parentElement, selida);
  assert.deepEqual(selida.paidia, [prin, ctl, meta], 'ακριβώς εκεί που ήταν');
  assert.deepEqual([ctl.style.position, ctl.style.left, ctl.style.bottom], ['absolute', '10px', '10px']);
  assert.equal(ctl.style.order, '');
  // σειρά: κλειδί, αριθμός, άγνωστο → 0 (όχι NaN)
  for (const [thesi, anam] of [['minima', String(SEIRA.minima)], [25, '25'], ['άγνωστο', '0']]) {
    const e = doc.createElement('div');
    valeStiGonia(goneas, e, thesi);
    assert.equal(e.style.order, anam);
  }
  assert.ok(SEIRA.selida < SEIRA.ilios && SEIRA.ilios < SEIRA.xartis && SEIRA.xartis < SEIRA.minima);
  // χωρίς παλιό γονέα: η επιστροφή απλώς το βγάζει
  const xwris = doc.createElement('div');
  valeStiGonia(goneas, xwris)();
  assert.equal(xwris.parentElement, null);
  // χωρίς έγγραφο ή στοιχείο: τίποτα, κανένα σφάλμα
  assert.doesNotThrow(() => valeStiGonia({}, ctl)());
  assert.doesNotThrow(() => valeStiGonia(goneas, null)());
});

test('#581: η σειρά στο DOM ακολουθεί την οπτική σειρά (order), ανεξάρτητα από τη σειρά εισαγωγής (Tab = visual)', () => {
  const doc = neoDoc(), goneas = doc.createElement('div');
  const minima = doc.createElement('p'), selida = doc.createElement('div'), ilios = doc.createElement('div'), xartis = doc.createElement('div');
  // εισαγωγή με «ανάποδη» σειρά από τη SEIRA: το DOM πρέπει να καταλήξει στη σωστή σειρά, όχι στη σειρά εισαγωγής
  valeStiGonia(goneas, minima, 'minima');
  valeStiGonia(goneas, xartis, 'xartis');
  valeStiGonia(goneas, ilios, 'ilios');
  valeStiGonia(goneas, selida, 'selida');
  const g = goniaElegxon(goneas);
  assert.deepEqual(g.paidia, [selida, ilios, xartis, minima], 'το DOM ακολουθεί τη SEIRA, όχι τη σειρά εισαγωγής');
  // δύο ίδιας σειράς: ο δεύτερος μπαίνει μετά τον πρώτο (σταθερή σειρά εισαγωγής μεταξύ ίσων)
  const selida2 = doc.createElement('div');
  valeStiGonia(goneas, selida2, 'selida');
  assert.deepEqual(g.paidia, [selida, selida2, ilios, xartis, minima]);
  // μετακίνηση υπάρχοντος παιδιού σε νέα θέση (αριθμός ανάμεσα σε ilios και xartis): βγαίνει από την παλιά θέση, μπαίνει στη σωστή νέα
  valeStiGonia(goneas, selida2, 25);
  assert.deepEqual(g.paidia, [selida, ilios, selida2, xartis, minima]);
});

test('#581: ψεύτικο DOM χωρίς children (επαναλαμβανόμενο) ή χωρίς insertBefore: απλό append, όχι σφάλμα', () => {
  // ψεύτικα DOM κάποιων τεστ (π.χ. ilios_ui, mikros_xartis) δεν έχουν πάντα `children` ή `insertBefore` στο κοντέινερ·
  // το valeStiGonia πρέπει να πέφτει πίσω σε append, όχι να σκάει με «is not iterable» (ΑΛΛΑΓΕΣ στο #594).
  class StoixeioXwrisChildren {
    constructor(egg) { this.egg = egg; this.style = {}; this.attrs = {}; this.parentElement = null; }
    get ownerDocument() { return this.egg; }
    setAttribute(k, v) { this.attrs[k] = v; }
    addEventListener() {}
    append(...x) { for (const e of x) e.parentElement = this; }
  }
  const egg = { createElement: () => new StoixeioXwrisChildren(egg) };
  const goneas = new StoixeioXwrisChildren(egg);
  const a = new StoixeioXwrisChildren(egg), b = new StoixeioXwrisChildren(egg);
  assert.doesNotThrow(() => valeStiGonia(goneas, a, 'xartis'));
  assert.doesNotThrow(() => valeStiGonia(goneas, b, 'ilios'));
  const g = goniaElegxon(goneas);
  assert.equal(a.parentElement, g);
  assert.equal(b.parentElement, g);
});

test('κανένα κομμάτι κάτω αριστερά με δική του σταθερή θέση: ilios_ui, mikros_xartis, meleti3d_selida μπαίνουν στη γωνία', () => {
  const pigi = f => readFileSync(new URL(`../../public/v3/${f}`, import.meta.url), 'utf8');
  for (const [f, thesi] of [['ilios_ui.js', 'ilios'], ['mikros_xartis.js', 'xartis'], ['meleti3d_selida.js', 'minima']]) {
    const k = pigi(f);
    assert.match(k, /from '\.\/gonia_elegxon\.js'/, `${f}: χρησιμοποιεί τη γωνία`);
    assert.ok(k.includes(`'${thesi}')`), `${f}: valeStiGonia(…, '${thesi}')`);
  }
  for (const f of ['ilios_ui.js', 'mikros_xartis.js']) {
    const riza = pigi(f).match(/riza\.style[^;]*;|Object\.assign\(riza\.style[^;]*;/g) ?? [];
    assert.ok(riza.length > 0, `${f}: στυλ της ρίζας`);
    for (const s of riza) assert.doesNotMatch(s, /position|bottom|left/, `${f}: η ρίζα χωρίς position / bottom / left`);
  }
  assert.doesNotMatch(pigi('meleti3d_selida.js'), /position:absolute;left:12px;bottom:12px/, 'το μήνυμα της μελέτης όχι πια σε σταθερή θέση');
});

test('plaisioMeleti3d: το μήνυμα στη γωνία (κρυφό όταν είναι άδειο)· το «elegxoi» της σελίδας μπαίνει μέσα και γυρίζει στο deixe(false)', async () => {
  const doc = neoDoc(), selida = doc.createElement('body'), stage = doc.createElement('div'), ctl3 = doc.createElement('div');
  selida.append(stage, ctl3);
  ctl3.style.position = 'absolute'; ctl3.style.bottom = '10px';
  const p = plaisioMeleti3d(doc, { goneas: stage, kwd: 'X', elegxoi: ctl3, anoixe: async () => ({ ok: true }) });
  assert.equal(ctl3.parentElement, selida, 'πριν το «3D» τίποτα δεν μετακινείται');
  await p.deixe(true);
  const pl = stage.paidia[0], g = pl.paidia.find(x => x.className === KLASI);
  assert.ok(g, 'το κοντέινερ μέσα στο πλαίσιο του 3D');
  assert.equal(ctl3.parentElement, g);
  assert.equal(ctl3.style.position, 'static');
  const m = g.paidia.find(x => x.tag === 'p');
  assert.ok(m, 'το μήνυμα στη γωνία');
  assert.equal(m.style.order, String(SEIRA.minima));
  assert.equal(m.hidden, !m.textContent, 'άδειο μήνυμα = κρυφό (κανένα κενό κουτάκι)');
  p.deixe(false);
  assert.equal(ctl3.parentElement, selida);
  assert.deepEqual(selida.paidia, [stage, ctl3]);
  assert.deepEqual([ctl3.style.position, ctl3.style.bottom], ['absolute', '10px']);
  p.deixe(true);
  assert.equal(ctl3.parentElement, g, 'ξανά μέσα στο ξανάνοιγμα');
  assert.equal(g.paidia.filter(x => x === ctl3).length, 1);

  const sf = plaisioMeleti3d(doc, { goneas: doc.createElement('div'), kwd: 'X', anoixe: async () => ({ ok: false, minima: 'όχι' }) });
  await sf.deixe(true);
  assert.equal(sf.katastasi(), 'sfalma');
});
