// ΗΛΙΟΣ-3D: «Ήλιος» / «Νύχτα» στο v3 (ilios_ui.js) — θέση έργου από τα δεδομένα 3D, βορράς από το kyvos,
// ρεαλιστική με την κατεύθυνση του ilios.js, κάτω από τον ορίζοντα χωρίς σκιές, φωτιστικά IfcLightFixture, αποκλεισμός, URL.
// Ψεύτικο DOM (EventTarget της node) και ctx με το αληθινό emfanisi.js, χωρίς browser· η εικόνα στο CI.
import './v3_three.mjs';
import assert from 'node:assert/strict';
import { test } from 'node:test';

const { iliosUI, einaiFotistiko, simeiaFotistikon, KEIMENA } = await import('../../public/v3/ilios_ui.js');
const I = await import('../../public/v3/ilios.js');
const { emfanisi } = await import('../../public/v3/emfanisi.js');
const { Gegonota } = await import('../../public/v3/gegonota.js');
const THREE = await import('three');

const IX = { oikopedo: { geo_platos: 40.5, geo_mikos: 22.5 } };
const FEATS = [
  { n: 'Φωτιστικό οροφής', ifc: 'IfcLightFixture', bb: [0, 3, -2, 0.4, 3.1, -1.6] },
  { n: 'Λάμπα', ifc: 'IfcLamp.COMPACTFLUORESCENT', bb: [2, 2, -2, 2.2, 2.4, -1.8] },
  { n: 'Τοίχος', ifc: 'IfcWall', bb: [0, 0, 0, 5, 3, 0.2] },
  { n: 'Φωτιστικό χωρίς κουτί', ifc: 'IfcLightFixture' },
];

class Stoixeio extends EventTarget {
  constructor(egg, tag) { super(); Object.assign(this, { egg, tagName: tag.toUpperCase(), style: {}, dataset: {}, paidia: [], attrs: {}, hidden: false, parentElement: null, className: '', textContent: '', title: '', value: '' }); }
  append(...c) { for (const x of c) if (typeof x === 'object') { x.parentElement = this; this.paidia.push(x); } }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  remove() { if (this.parentElement) this.parentElement.paidia = this.parentElement.paidia.filter(c => c !== this); this.parentElement = null; }
  get ownerDocument() { return this.egg; }
  ola() { return [this, ...this.paidia.flatMap(p => p.ola())]; }
  vres(cls) { return this.ola().find(x => x.className.split(' ').includes(cls)); }
  click() { this.dispatchEvent(Object.assign(new Event('click'), { detail: 1 })); }
}

function neo({ search = '', feats = FEATS, vorras = 0, emf = 'skiasi' } = {}) {
  const urls = [], xronoi = [];
  const dv = Object.assign(new EventTarget(), {
    matchMedia: () => ({ matches: false }),
    location: { href: `https://x.web.app/${search}#3d`, search },
    history: { state: null, replaceState(_s, _t, u) { urls.push(u); dv.location.href = u; dv.location.search = new URL(u).search; } },
    setInterval: f => (xronoi.push(f), xronoi.length), clearInterval: () => { xronoi.length = 0; },
  });
  const egg = { defaultView: dv, createElement: t => new Stoixeio(egg, t) };
  const goneas = new Stoixeio(egg, 'div'), canvas = new Stoixeio(egg, 'canvas');
  goneas.append(canvas);
  const ev = new Gegonota(), ak = new AbortController();
  let fonto = new THREE.Color('#ffffff');
  const realistikaIlioi = [];
  const ctx = {
    canvas, ev, signal: ak.signal, r: { vorras_deg: vorras, emfanisi: emf }, oratotita: { apomonosi: false },
    FL: new Map([['1', { id: '1', feats, meshes: [], group: new THREE.Group() }]]), oratoi: () => ['1'],
    fota: [{ intensity: 1.6 }, { intensity: 1.5 }, { intensity: 0.5 }],
    renderer: { getClearColor: c => c.copy(fonto), getClearAlpha: () => 1, setClearColor: c => { fonto = new THREE.Color(c); } },
    kyvos: { api: { vorras: () => vorras } },
    realistiki: { energi: false, energo() {}, oriseIlio: k => realistikaIlioi.push(k) },
    zitaSxediasi() {},
  };
  ctx.emfanisi = emfanisi(ctx);
  const ui = iliosUI(ctx);
  return { ctx, ui, goneas, urls, xronoi, ev, ak, realistikaIlioi, emf: () => ctx.emfanisi.api(), fonto: () => '#' + fonto.getHexString(), setVorras: v => { vorras = v; } };
}

test('φωτιστικά: IfcLightFixture / IfcLamp με κουτί, ως το όριο', () => {
  assert.equal(einaiFotistiko({ ifc: 'IfcLightFixture' }), true);
  assert.equal(einaiFotistiko({ ifc: 'IfcLamp.HALOGEN' }), true);
  assert.equal(einaiFotistiko({ ifc: ['IfcWall', 'IfcLightFixture'] }), true);
  assert.equal(einaiFotistiko({ ifc: 'IfcWall' }), false);
  assert.equal(einaiFotistiko(null), false);
  const s = simeiaFotistikon([['1', FEATS]]);
  assert.equal(s.length, 2);
  assert.equal(s[0].orofos, '1');
  [0.2, 3.05, -1.8].forEach((v, i) => assert.ok(Math.abs(s[0].thesi[i] - v) < 1e-9, `thesi[${i}]`));
  assert.equal(simeiaFotistikon([['1', FEATS]], { megista: 1 }).length, 1);
});

test('χωρίς θέση έργου ο Ήλιος δεν ανοίγει· με το IfcSite των δεδομένων ανοίγει', () => {
  const t = neo(), b = t.goneas.vres('v3-ilios-koumpi');
  assert.equal(b.getAttribute('aria-disabled'), 'true');
  assert.equal(b.title, KEIMENA.xorisGeo);
  b.click();
  assert.equal(t.ui.api.tropos(), 'kanoniko');
  t.ev.emit('dedomena3d', IX);
  assert.equal(b.getAttribute('aria-disabled'), 'false');
  assert.deepEqual(t.ui.api.geo(), { lat: 40.5, lon: 22.5 });
  b.click();
  assert.equal(t.ui.api.tropos(), 'ilios');
  assert.equal(b.getAttribute('aria-pressed'), 'true');
  assert.equal(t.emf(), 'realistiki', 'ο Ήλιος δουλεύει με τη ρεαλιστική (σκιές)');
});

test('Ήλιος: κατεύθυνση από το ilios.js με τον βορρά, ένδειξη, URL', () => {
  const t = neo({ vorras: 30 });
  t.ev.emit('dedomena3d', IX);
  t.ui.api.tropos('ilios');
  assert.equal(t.ui.api.stigmi('2026-06-21T14:00'), true);
  const geo = { lat: 40.5, lon: 22.5 }, p = I.thesiIliou(I.apoTopiki('2026-06-21T14:00'), geo), d = I.kateythynsiSkinis(p, 30);
  const k = t.realistikaIlioi.at(-1);
  for (const x of ['x', 'y', 'z']) assert.ok(Math.abs(k[x] - d[x]) < 1e-12, x);
  assert.ok(k.entasi > 0);
  assert.equal(t.goneas.vres('v3-ilios-endeixi').textContent, I.endeixiIliou(p));
  assert.equal(new URL(t.urls.at(-1)).searchParams.get('ilios'), '2026-06-21T14:00');
  assert.equal(new URL(t.urls.at(-1)).hash, '#3d');
  // ο βορράς αλλάζει ⇒ ο ήλιος ακολουθεί
  t.setVorras(-45); t.ev.emit('vorras', -45);
  const d2 = I.kateythynsiSkinis(p, -45), k2 = t.realistikaIlioi.at(-1);
  assert.ok(Math.abs(k2.x - d2.x) < 1e-12 && Math.abs(k2.z - d2.z) < 1e-12);
  assert.equal(t.ui.api.stigmi('σκουπίδι'), false);
});

test('κάτω από τον ορίζοντα: ένταση 0 (καμία σκιά) και ένδειξη', () => {
  const t = neo();
  t.ev.emit('dedomena3d', IX);
  t.ui.api.tropos('ilios');
  t.ui.api.stigmi('2026-12-21T22:00');
  assert.equal(t.realistikaIlioi.at(-1).entasi, 0);
  assert.equal(t.ui.api.katastasi().skies, false);
  assert.match(t.goneas.vres('v3-ilios-endeixi').textContent, /κάτω από τον ορίζοντα/);
});

test('έτοιμες επιλογές και μελέτη ημέρας (ανατολή → δύση, play / pause, ταχύτητα)', () => {
  const t = neo();
  t.ev.emit('dedomena3d', IX);
  t.ui.api.tropos('ilios'); t.ui.api.stigmi('2026-02-10T03:00');
  const sel = t.goneas.vres('v3-ilios-etoimes');
  sel.value = '06-21'; sel.dispatchEvent(new Event('change'));
  assert.equal(t.ui.api.stigmi(), '2026-06-21T03:00');
  assert.equal(t.ui.api.meleti(true), true);
  const ad = I.anatoliDysi('2026-06-21', t.ui.api.geo());
  assert.equal(t.ui.api.stigmi(), I.seTopiki(ad.anatoli), 'πριν την ανατολή ⇒ ξεκινά από την ανατολή');
  assert.equal(t.ui.api.taxytita(4), 4);
  const prin = I.apoTopiki(t.ui.api.stigmi());
  t.xronoi[0]();
  assert.equal(I.apoTopiki(t.ui.api.stigmi()) - prin, 4 * I.PROEPILOGES.meleti.vimaLepta * 60e3);
  for (let i = 0; i < 1000 && t.ui.api.meleti(); i++) t.xronoi[0]?.();
  assert.equal(t.ui.api.meleti(), false, 'σταματά στη δύση');
  assert.equal(t.ui.api.stigmi(), I.seTopiki(ad.dysi));
});

test('Νύχτα: σκοτεινό φόντο, χαμηλό περιβάλλον, ένα φως ανά φωτιστικό· επαναφορά', () => {
  const t = neo();
  t.goneas.vres('v3-nyxta-koumpi').click();
  assert.equal(t.ui.api.tropos(), 'nyxta');
  assert.equal(t.fonto(), I.PROEPILOGES.nyxta.fonto);
  assert.ok(t.ctx.fota[0].intensity < 0.2 && t.ctx.fota[1].intensity === 0 && t.ctx.fota[2].intensity === 0);
  const fota = t.ctx.FL.get('1').group.children.filter(o => o.isPointLight);
  assert.equal(fota.length, 2);
  assert.equal(t.ui.api.katastasi().fota, 2);
  assert.equal(new URL(t.urls.at(-1)).searchParams.get('nyxta'), '1');
  t.goneas.vres('v3-nyxta-koumpi').click();
  assert.equal(t.ui.api.tropos(), 'kanoniko');
  assert.equal(t.fonto(), '#ffffff');
  assert.deepEqual(t.ctx.fota.map(f => f.intensity), [1.6, 1.5, 0.5]);
  assert.equal(t.ctx.FL.get('1').group.children.length, 0);
  assert.equal(new URL(t.urls.at(-1)).search, '');
});

test('Ήλιος και Νύχτα αποκλείονται· άλλη προβολή κλείνει τον Ήλιο', () => {
  const t = neo();
  t.ev.emit('dedomena3d', IX);
  t.ui.api.tropos('ilios');
  t.goneas.vres('v3-nyxta-koumpi').click();
  assert.equal(t.ui.api.tropos(), 'nyxta');
  assert.equal(t.emf(), 'skiasi', 'η Νύχτα δεν είναι ρεαλιστική');
  assert.equal(t.realistikaIlioi.at(-1), null, 'ο ήλιος της ρεαλιστικής γυρίζει στην προεπιλογή');
  t.goneas.vres('v3-ilios-koumpi').click();
  assert.equal(t.ui.api.tropos(), 'ilios');
  assert.equal(t.ctx.FL.get('1').group.children.length, 0, 'τα φώτα της Νύχτας σβήνουν');
  t.ctx.emfanisi.api('xray');
  assert.equal(t.ui.api.tropos(), 'kanoniko');
  assert.equal(t.emf(), 'xray', 'η επιλογή του χρήστη μένει');
});

test('3D-ΗΛΙΟΣ-02: όταν σβήνει ο Ήλιος ή η Νύχτα μένει η τελευταία προβολή που διάλεξε ο χρήστης', () => {
  // βήμα = 'ilios' | 'nyxta' (κλικ στο κουμπί: ανάβει ή σβήνει) ή προβολή που διαλέγει ο χρήστης από το μενού
  for (const [arxiki, vimata, telos] of [
    ['grammes', 'ilios nyxta nyxta', 'grammes'],
    ['realistiki', 'nyxta grammes nyxta', 'grammes'],
    ['skiasi', 'nyxta grammes ilios ilios', 'grammes'],
    ['realistiki', 'nyxta skiasi nyxta', 'skiasi'],   // ρητή επιλογή, ίδια με αυτή που έβαλε η Νύχτα
    ['grammes', 'ilios realistiki ilios', 'realistiki'],   // το ίδιο με τον Ήλιο
    ['realistiki', 'nyxta nyxta', 'realistiki'],
    ['xray', 'nyxta ilios nyxta nyxta', 'xray'],
  ]) {
    const t = neo({ emf: arxiki });
    t.ev.emit('dedomena3d', IX);
    for (const v of vimata.split(' ')) if (v === 'ilios' || v === 'nyxta') t.goneas.vres(`v3-${v}-koumpi`).click(); else t.ctx.emfanisi.api(v);
    assert.deepEqual([t.emf(), t.ui.api.tropos()], [telos, 'kanoniko'], `${arxiki} → ${vimata}`);
  }
});

test('URL στην αρχή: ?ilios=… περιμένει τη θέση έργου· ?nyxta=1 ανάβει αμέσως· τέλος με το σήμα', () => {
  const t = neo({ search: '?ilios=2026-12-21T12:00' });
  assert.equal(t.ui.api.tropos(), 'kanoniko');
  t.ev.emit('dedomena3d', IX);
  assert.equal(t.ui.api.tropos(), 'ilios');
  assert.equal(t.ui.api.stigmi(), '2026-12-21T12:00');
  const n = neo({ search: '?nyxta=1' });
  assert.equal(n.ui.api.tropos(), 'nyxta');
  assert.equal(n.goneas.ola().some(x => x.className.split(' ').includes('v3-ilios')), true);
  n.ak.abort();
  assert.equal(n.goneas.ola().some(x => x.className.split(' ').includes('v3-ilios')), false);
  assert.equal(n.fonto(), '#ffffff');
});

// αλλαγή στυλ προβολής (pyrinas.styl) με τη Νύχτα αναμμένη: η Νύχτα μένει και η επαναφορά δίνει τα φώτα του ΝΕΟΥ στυλ.
test('στυλ προβολής κατά τη Νύχτα: η επαναφορά παίρνει τους πολλαπλασιαστές του στυλ και την προβολή του', () => {
  const t = neo();
  t.goneas.vres('v3-nyxta-koumpi').click();
  const skoteina = t.ctx.fota.map(f => f.intensity);
  // ό,τι κάνει το pyrinas.styl: allaxeFota πάνω στην τωρινή κατάσταση, και μετά το γεγονός με τους λόγους
  t.ctx.fota.forEach(f => { f.intensity *= 2; });
  t.ev.emit('styl', { onoma: 'realistiko', logoi: [2, 2, 2] }); t.ctx.emfanisi.api('realistiki', { styl: true });
  assert.equal(t.ui.api.tropos(), 'nyxta', 'η αλλαγή στυλ δεν σβήνει τη Νύχτα');
  assert.deepEqual(t.ctx.fota.map(f => f.intensity), skoteina.map(x => x * 2));
  t.goneas.vres('v3-nyxta-koumpi').click();
  assert.equal(t.ui.api.tropos(), 'kanoniko');
  assert.deepEqual(t.ctx.fota.map(f => f.intensity), [3.2, 3, 1], 'επαναφορά στα φώτα του νέου στυλ, όχι του παλιού');
  assert.equal(t.emf(), 'realistiki', 'και στην προβολή του');
});

test('στυλ προβολής χωρίς Ήλιο / Νύχτα: το ilios_ui δεν αγγίζει τίποτα', () => {
  const t = neo();
  t.ev.emit('styl', { onoma: 'sxhmatiko', logoi: [0.5, 0.5, 0.5] });
  assert.equal(t.ui.api.tropos(), 'kanoniko');
  assert.deepEqual(t.ctx.fota.map(f => f.intensity), [1.6, 1.5, 0.5]);
});

// ΗΛΙΟΣ-ΜΕΛ-01: ο Ήλιος χωρίς θέση έργου ΠΟΤΕ σιωπηλά (αναφορά Γιώργου 23/12: «επιλέγω Ήλιο … δεν βλέπω να λειτουργεί τίποτε»)
test('χωρίς θέση έργου: κουμπί ή api «Ήλιος» ⇒ σαφές μήνυμα στην ένδειξη και γεγονός· σβήνει όταν έρθει η θέση', () => {
  const t = neo(), b = t.goneas.vres('v3-ilios-koumpi'), e = t.goneas.vres('v3-ilios-endeixi');
  const gegonota = [];
  t.ev.on('ilios-xoris-geo', x => gegonota.push(x));
  assert.equal(e.hidden, true, 'στην αρχή καμία ένδειξη');
  b.click();
  assert.equal(t.ui.api.tropos(), 'kanoniko');
  assert.equal(e.hidden, false);
  assert.equal(e.textContent, KEIMENA.xorisGeoMinima);
  assert.equal(t.ui.api.katastasi().minima, KEIMENA.xorisGeoMinima);
  assert.equal(gegonota.length, 1);
  assert.equal(t.ui.api.tropos('ilios'), 'kanoniko', 'και από το api (σελίδα μελέτης: V3P.ilios)');
  assert.equal(gegonota.length, 2);
  t.ev.emit('dedomena3d', IX);
  assert.equal(t.ui.api.katastasi().minima, '');
  assert.equal(t.ui.api.tropos('ilios'), 'ilios');
  assert.notEqual(e.textContent, KEIMENA.xorisGeoMinima);
});

test('χωρίς θέση έργου: η Νύχτα σβήνει το μήνυμα του Ήλιου', () => {
  const t = neo(), e = t.goneas.vres('v3-ilios-endeixi');
  t.ui.api.tropos('ilios');
  assert.equal(e.textContent, KEIMENA.xorisGeoMinima);
  assert.equal(t.ui.api.tropos('nyxta'), 'nyxta');
  assert.equal(t.ui.api.katastasi().minima, '');
  assert.notEqual(e.textContent, KEIMENA.xorisGeoMinima);
});
