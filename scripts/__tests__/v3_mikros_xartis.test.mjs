// ΣΥΓ-06: μικρός χάρτης (mikros_xartis.js) — αντιστοίχιση κάτοψης ↔ χάρτη, δείκτης κάμερας, κλικ / βέλη = μετακίνηση,
// αυτόματο άνοιγμα στην περιήγηση «μέσα», εικόνα της κάτοψης χωρίς να πειράζει τη σκηνή, τέλος με το σήμα του viewer.
// Ψεύτικο DOM και renderer (χωρίς browser / WebGL)· η πραγματική εικόνα ελέγχεται στο selida_mikros_xartis.test.mjs.
import './v3_three.mjs';
import assert from 'node:assert/strict';
import { test } from 'node:test';

const X = await import('../../public/v3/mikros_xartis.js');
const { mikrosXartis, oriaXarti, seXarti, apoXarti, deiktis, metakinisi, ypsosTomis, vimaPliktrou, KEIMENA, MEGETHOS, EIKONA } = X;
const { Gegonota } = await import('../../public/v3/gegonota.js');
const THREE = await import('three');

const BBOX = [-5, 0, -10, 5, 3, 0];   // 10 × 10 μ., βόρεια άκρη z = −10
const kontà = (a, b, e = 1e-9) => Math.abs(a - b) < e;

test('oriaXarti / seXarti / apoXarti: τετράγωνη προσαρμογή με περιθώριο, βορράς (−z) πάνω, αντίστροφες', () => {
  const o = oriaXarti(BBOX, 100, 0.1);
  assert.deepEqual([o.cx, o.cz, o.n], [0, -5, 100]);
  assert.ok(kontà(o.s, 10 / 80), 'η μεγάλη πλευρά πιάνει το 80% (περιθώριο 10% κάθε μεριά)');
  assert.deepEqual(seXarti(o, 0, -5), [50, 50], 'κέντρο του ορόφου = κέντρο του χάρτη');
  const [u, v] = seXarti(o, 5, -10);
  assert.ok(kontà(u, 90) && kontà(v, 10), 'βορειοανατολική γωνία: δεξιά πάνω');
  for (const [x, z] of [[1.3, -7.2], [-4, -0.5]]) {
    const [a, b] = apoXarti(o, ...seXarti(o, x, z));
    assert.ok(kontà(a, x) && kontà(b, z), 'apoXarti ∘ seXarti = ταυτότητα');
  }
  // μακρόστενος: ίδια κλίμακα στους δύο άξονες (η μεγάλη πλευρά ορίζει)
  const m = oriaXarti([0, 0, 0, 20, 3, -4], 100, 0);
  assert.ok(kontà(m.s, 0.2));
  // σημείο: ελάχιστη πλευρά 1 μ. (όχι διαίρεση με το 0) · άκυρο κουτί → null
  assert.ok(oriaXarti([2, 0, 2, 2, 0, 2], 100, 0).s > 0);
  assert.equal(oriaXarti(null), null);
  assert.equal(oriaXarti([0, 0, 0, 1, 1]), null);
  assert.equal(oriaXarti([0, 0, 0, 1, NaN, 1]), null);
  assert.equal(oriaXarti(BBOX).n, MEGETHOS, 'προεπιλογή: το μέγεθος του χάρτη');
});

test('deiktis: μάτι στην προοπτική, στόχος στην ορθογραφική · γωνία, άνοιγμα, περιορισμός στην άκρη', () => {
  const o = oriaXarti(BBOX, 100, 0);
  const pro = { provoli: 'prooptiki', thesi: [0, 1.6, -5], stoxos: [10, 1.6, -5], kateythynsi: [1, 0, 0], fov: 60, aspect: 1 };
  let d = deiktis(o, pro);
  assert.deepEqual([d.u, d.v, d.mesa], [50, 50, true]);
  assert.equal(d.gwnia, 0, 'ματιά προς +x = δεξιά');
  assert.ok(kontà(d.anoigma, Math.PI / 6), 'μισό άνοιγμα 30° για fov 60°, aspect 1');
  d = deiktis(o, { ...pro, kateythynsi: [0, 0, -1] });
  assert.ok(kontà(d.gwnia, -Math.PI / 2), 'ματιά προς βορρά (−z) = πάνω στον χάρτη');
  assert.ok(deiktis(o, { ...pro, aspect: 2 }).anoigma > d.anoigma, 'φαρδύ παράθυρο: φαρδύτερη σφήνα');
  const ortho = { provoli: 'orthografiki', thesi: [40, 30, 40], stoxos: [-4.5, 0, -0.5], kateythynsi: [0, -1, 0] };
  d = deiktis(o, ortho, 5);
  assert.deepEqual([d.u, d.v], [5, 95], 'ο στόχος (όχι το μακρινό μάτι), κοντά στη γωνία του ορόφου');
  assert.equal(d.mesa, true);
  assert.equal(d.gwnia, null, 'κατακόρυφη ματιά: χωρίς κατεύθυνση');
  assert.equal(d.anoigma, null);
  d = deiktis(o, { ...ortho, stoxos: [50, 0, -5] }, 5);
  assert.deepEqual([d.u, d.v, d.mesa], [95, 50, false], 'έξω: στην άκρη, κούφιος');
  d = deiktis(o, { ...ortho, stoxos: [-50, 0, -50] }, 5);
  assert.deepEqual([d.u, d.v, d.mesa], [5, 5, false]);
  assert.equal(deiktis(o, { ...ortho, kateythynsi: [0.1, -1, 0] }).gwnia, null, 'σχεδόν κατακόρυφη: όριο 0,15');
  assert.notEqual(deiktis(o, { ...ortho, kateythynsi: [0.2, -1, 0] }).gwnia, null);
});

test('metakinisi: ο στόχος στο σημείο, ίδια ματιά και ύψη · ypsosTomis · vimaPliktrou', () => {
  const k = { thesi: [10, 20, 30], stoxos: [1, 2, 3] };
  assert.deepEqual(metakinisi(k, [4, -6]), { thesi: [13, 20, 21], stoxos: [4, 2, -6] });
  assert.equal(ypsosTomis({ bbox: [0, 3, 0, 1, 6, 1], stathmes: { tomi: 4.1 } }), 4.1);
  assert.ok(kontà(ypsosTomis({ bbox: [0, 3, 0, 1, 6, 1] }), 4.2), 'χωρίς στάθμη τομής: δάπεδο + 1,20');
  assert.deepEqual(vimaPliktrou({ key: 'ArrowUp' }), [0, -1], 'πάνω = βορράς = −z');
  assert.deepEqual(vimaPliktrou({ key: 'ArrowDown' }), [0, 1]);
  assert.deepEqual(vimaPliktrou({ key: 'ArrowLeft', shiftKey: true }), [-5, 0], 'Shift: 5 μ.');
  assert.deepEqual(vimaPliktrou({ key: 'ArrowRight' }), [1, 0]);
  assert.equal(vimaPliktrou({ key: 'a' }), null);
});

// --- ψεύτικο DOM, 2D context και renderer
class Stoixeio extends EventTarget {
  constructor(egg, tag) { super(); Object.assign(this, { egg, tagName: tag.toUpperCase(), style: {}, dataset: {}, paidia: [], attrs: {}, hidden: false, parentElement: null, className: '', textContent: '', title: '', width: 300, height: 150 }); this.c2 = null; }
  append(...c) { for (const x of c) if (typeof x === 'object') { x.parentElement = this; this.paidia.push(x); } }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  remove() { if (this.parentElement) this.parentElement.paidia = this.parentElement.paidia.filter(c => c !== this); this.parentElement = null; }
  get ownerDocument() { return this.egg; }
  focus() { this.egg.activeElement = this; }
  getBoundingClientRect() { return { left: 100, top: 200, width: MEGETHOS, height: MEGETHOS }; }
  getContext(t) {
    if (t !== '2d') return null;
    const kl = [];
    return (this.c2 ??= new Proxy({ kl, createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }), putImageData: img => kl.push(['putImageData', img]) },
      { get: (o, k) => (k in o ? o[k] : (...a) => kl.push([k, ...a])), set: (o, k, v) => { kl.push(['=' + String(k), v]); o[k] = v; return true; } }));
  }
  ola() { return [this, ...this.paidia.flatMap(p => p.ola())]; }
}

function psevtikosRenderer() {
  const r = { kliseis: [], rt: null, clear: new THREE.Color(0x123456), alpha: 0.5, clippingPlanes: ['τομή'], autoClear: true };
  Object.assign(r, {
    getRenderTarget: () => r.rt, setRenderTarget: t => { r.rt = t; r.kliseis.push(['setRenderTarget', t]); },
    getClearColor: c => c.copy(r.clear), getClearAlpha: () => r.alpha,
    setClearColor: (c, a) => { r.clear = new THREE.Color(c); r.alpha = a; },
    render: (scene, kam) => r.kliseis.push(['render', { override: scene.overrideMaterial, plana: r.clippingPlanes, auto: r.autoClear, rt: r.rt, kam,
      oratoi: scene.children.flatMap(c => { const l = []; c.traverseVisible(o => { if (o !== c && o.name) l.push(o.name); }); return c.visible ? [c.name, ...l] : []; }) }]),
    readRenderTargetPixels: (rt, x, y, w, h, buf) => { for (let i = 0; i < h; i++) buf.fill(i, i * w * 4, (i + 1) * w * 4); r.kliseis.push(['read', w, h]); },
  });
  return r;
}

const XROMATA = { fonto: '#ffffff', poche: '#222222', epilogi: '#ff8800', melani: '#000000', tzami: '#88aaff', fantasma: '#cccccc' };
const XOROI = [
  { n: 'ΣΑΛΟΝΙ', ifc: 'IfcSpace', bb: [-4.6, 0, -9.8, 0, 2.9, -0.2] },
  { n: 'ΥΠΝΟΔΩΜΑΤΙΟ', ifc: 'IfcSpace', bb: [0.2, 0, -9.8, 4.8, 2.9, -0.2] },
];

function neo({ fortomenos = true, me = {} } = {}) {
  const egg = { defaultView: { matchMedia: () => ({ matches: false }) }, activeElement: null, createElement: t => new Stoixeio(egg, t) };
  const goneas = new Stoixeio(egg, 'div'), canvas = new Stoixeio(egg, 'canvas');
  goneas.append(canvas);
  const kliseis = [];
  let tora = { provoli: 'orthografiki', thesi: [20, 30, 20], stoxos: [0, 1, -5], kateythynsi: [-0.5, -0.7, -0.5], ypsos: 25, fov: 50, aspect: 1 };
  const scene = new THREE.Scene(), renderer = psevtikosRenderer(), ak = new AbortController();
  const group = new THREE.Group(); group.name = 'όροφος';
  const plegma = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial()); plegma.name = 'πλέγμα';
  const akmes = new THREE.LineSegments(new THREE.BufferGeometry()); akmes.name = 'ακμές';
  const kryfo = new THREE.Mesh(); kryfo.name = 'κρυφό από πριν'; kryfo.visible = false;
  group.add(plegma, akmes, kryfo);
  const allos = new THREE.Group(); allos.name = 'άλλος όροφος';
  const fos = new THREE.AmbientLight(); fos.name = 'φως';
  scene.add(group, allos, fos);
  let zitiseis = 0;
  const ctx = {
    canvas, ev: new Gegonota(), signal: ak.signal, renderer, scene, FL: new Map(), orofos: '1', anaFortosi: [], metaSxediasi: [],
    flo: id => (String(id) === '1' ? { onoma: 'Α΄ όροφος', bbox: BBOX, stathmes: { L: 0, tomi: 1 } } : null),
    xromata: () => XROMATA, xromaEpilogis: { value: new THREE.Color() }, pixelRatio: () => 2, zitaSxediasi: () => { zitiseis++; },
    ploigisi: { api: { katastasi: () => structuredClone(tora), orise: (k, omala = true) => { kliseis.push({ ...structuredClone(k), omala }); tora = { ...tora, ...structuredClone(k) }; } } },
    ...me,
  };
  const rec = { id: '1', group, meshes: [plegma], feats: XOROI, kat: { uniforms: { uKat: { value: null }, uKatW: { value: 1 } } } };
  if (fortomenos) ctx.FL.set('1', rec);
  const x = mikrosXartis(ctx);
  ctx.mikrosXartis = x;
  const vres = cls => goneas.ola().find(e => e.className === cls);
  const kare = () => ctx.metaSxediasi.forEach(f => f(renderer));
  return { ctx, x, api: x.api, goneas, egg, ak, kliseis, renderer, scene, rec, kare, vres, koumpi: vres('v3-xartis-koumpi k-btn k-btn--pykno'), kamvas: vres('v3-xartis-kamvas'),
    plaisio: vres('v3-xartis-plaisio'), tora: () => tora, orise: k => { tora = { ...tora, ...k }; }, zitiseis: () => zitiseis };
}
const gegonos = (typos, extra = {}) => Object.assign(new Event(typos), { button: 0, clientX: 0, clientY: 0, ...extra });
const pliktro = (key, extra = {}) => Object.assign(new Event('keydown', { cancelable: true }), { key, ...extra });

test('DOM: κουμπί με aria, κλειστός από προεπιλογή, καμβάς εστιάσιμος με οδηγίες · εναλλαγή με το κουμπί', () => {
  const t = neo();
  assert.equal(t.koumpi.getAttribute('aria-label'), KEIMENA.koumpi);
  assert.equal(t.koumpi.getAttribute('aria-pressed'), 'false');
  assert.equal(t.plaisio.hidden, true);
  assert.equal(t.kamvas.tabIndex, 0);
  assert.equal(t.kamvas.getAttribute('aria-label'), KEIMENA.xartis);
  assert.match(KEIMENA.xartis, /βέλη/);
  assert.equal(t.api.katastasi().anoixtos, false);
  t.kare();
  assert.equal(t.renderer.kliseis.length, 0, 'κλειστός: καμία σχεδίαση');
  const z = t.zitiseis();
  t.koumpi.dispatchEvent(gegonos('click'));
  assert.equal(t.plaisio.hidden, false);
  assert.equal(t.koumpi.getAttribute('aria-pressed'), 'true');
  assert.ok(t.zitiseis() > z, 'το άνοιγμα ζητά καρέ');
  t.koumpi.dispatchEvent(gegonos('click'));
  assert.equal(t.plaisio.hidden, true);
  assert.equal(t.api.anoixe(true), true);
  assert.equal(t.api.anoixe(false), false);
  t.ak.abort();
});

test('εικόνα της κάτοψης: μόνο τα πλέγματα του ορόφου, κομμένη στην τομή, δύο περάσματα· η σκηνή και ο renderer επιστρέφουν όπως ήταν', () => {
  const t = neo();
  t.api.anoixe(true);
  t.kare();
  const r = t.renderer.kliseis.filter(k => k[0] === 'render').map(k => k[1]);
  assert.equal(r.length, 2, 'ανοιχτό + poche');
  assert.deepEqual(r[0].oratoi, ['όροφος', 'πλέγμα'], 'ούτε ακμές, ούτε άλλος όροφος, ούτε φως');
  assert.deepEqual(r[0].plana, [], 'χωρίς τα επίπεδα τομής της όψης');
  assert.equal(r[0].auto, true); assert.equal(r[1].auto, false);
  assert.equal(r[0].override.side, THREE.FrontSide); assert.equal(r[1].override.side, THREE.BackSide);
  assert.equal(r[1].override.color.getHexString(), '222222', 'κομμένα = poche');
  assert.ok(r[0].override.onBeforeCompile, 'τα υλικά σέβονται τα κρυφά (meKatastasi)');
  assert.ok(r[0].rt, 'σε render target, όχι στην οθόνη');
  const kam = r[0].kam;
  assert.ok(kontà(kam.position.y - kam.near, 1, 1e-6), 'το near κόβει στη στάθμη τομής (stathmes.tomi = 1)');
  assert.ok(kontà(kam.right - kam.left, EIKONA * oriaXarti(BBOX, EIKONA).s, 1e-6));
  // επαναφορά
  assert.equal(t.scene.overrideMaterial, null);
  assert.deepEqual(t.renderer.clippingPlanes, ['τομή']);
  assert.equal(t.renderer.autoClear, true);
  assert.equal(t.renderer.rt, null);
  assert.equal(t.renderer.clear.getHex(), 0x123456); assert.equal(t.renderer.alpha, 0.5);
  const ora = []; t.scene.traverse(o => o.name && ora.push([o.name, o.visible]));
  assert.deepEqual(ora, [['όροφος', true], ['πλέγμα', true], ['ακμές', true], ['κρυφό από πριν', false], ['άλλος όροφος', true], ['φως', true]]);
  // εικόνα αναποδογυρισμένη (WebGL από κάτω) και σχεδιασμένη στον καμβά
  const eik = t.renderer.kliseis.find(k => k[0] === 'read');
  assert.deepEqual(eik.slice(1), [EIKONA, EIKONA]);
  const c2 = t.kamvas.c2;
  assert.equal(t.kamvas.width, MEGETHOS * 2, 'pixelRatio 2');
  const draw = c2.kl.find(k => k[0] === 'drawImage');
  assert.ok(draw, 'η εικόνα στον καμβά');
  const img = draw[1].c2.kl.find(k => k[0] === 'putImageData')[1];
  assert.equal(img.data[0], EIKONA - 1, 'η πρώτη γραμμή της εικόνας = η τελευταία του WebGL');
  assert.equal(img.data[(EIKONA - 1) * EIKONA * 4], 0);
  assert.equal(t.api.katastasi().orofos, '1');
  assert.equal(t.vres('v3-xartis-titlos').textContent, 'Α΄ όροφος');
  t.ak.abort();
});

test('όσο κινείται η εικόνα σε αργό μηχάνημα (κρυμμένα κουφώματα): ο χάρτης τα δείχνει, και μένουν κρυφά στο 3D', () => {
  const t = neo(), koufoma = new THREE.Mesh(), keno = new THREE.Mesh();
  Object.assign(koufoma, { name: 'κούφωμα', visible: false, userData: { elafry: true, keno: false } });
  Object.assign(keno, { name: 'κρυμμένα από τον χρήστη', visible: false, userData: { elafry: true, keno: true } });
  t.rec.group.add(koufoma, keno); t.rec.meshes.push(koufoma, keno);
  t.api.anoixe(true); t.kare();
  const r = t.renderer.kliseis.filter(k => k[0] === 'render').map(k => k[1]);
  for (const x of r) assert.deepEqual(x.oratoi, ['όροφος', 'πλέγμα', 'κούφωμα']);
  assert.equal(r.length, 2);
  assert.deepEqual([koufoma.visible, keno.visible], [false, false]);
  t.ak.abort();
});

test('ανά καρέ: ξανασχεδιάζει μόνο όταν κουνηθεί η κάμερα· η εικόνα μόνο όταν αλλάξει κάτι (όροφοι, ορατότητα, επιλογή, φόρτωση, θέμα)', () => {
  const t = neo();
  t.api.anoixe(true);
  t.kare();
  const renders = () => t.renderer.kliseis.filter(k => k[0] === 'render').length;
  const draws = () => t.kamvas.c2.kl.filter(k => k[0] === 'drawImage').length;
  assert.deepEqual([renders(), draws()], [2, 1]);
  t.kare();
  assert.deepEqual([renders(), draws()], [2, 1], 'τίποτα δεν άλλαξε: τίποτα');
  t.orise({ stoxos: [1, 1, -5] });
  t.kare();
  assert.deepEqual([renders(), draws()], [2, 2], 'η κάμερα κουνήθηκε: μόνο ο δείκτης');
  for (const [i, f] of [['orofoi'], ['oratotita'], ['kryfike'], ['epilogi'], ['anaFortosi'], ['thema']].entries()) {
    if (f[0] === 'anaFortosi') t.ctx.anaFortosi.forEach(g => g(t.rec));
    else if (f[0] === 'thema') t.x.thema();
    else t.ctx.ev.emit(f[0], {});
    t.kare();
    assert.equal(renders(), 4 + 2 * i, `${f[0]}: νέα εικόνα`);
  }
  t.ctx.anaFortosi.forEach(g => g({ id: '2' }));
  t.kare();
  assert.equal(renders(), 14, 'φόρτωση άλλου ορόφου: όχι');
  t.ak.abort();
});

test('όροφος που δεν έχει φορτώσει: καμία παλιά κάτοψη· μόλις φορτώσει, η σωστή εικόνα', () => {
  const BBOX2 = [-5, 3, -10, 5, 6, 0];
  const t = neo({ me: { flo: id => ({ '1': { onoma: 'Α΄ όροφος', bbox: BBOX, stathmes: { L: 0, tomi: 1 } }, '2': { onoma: 'Β΄ όροφος', bbox: BBOX2, stathmes: { L: 3, tomi: 4 } } })[String(id)] ?? null } });
  t.api.anoixe(true);
  t.kare();
  const renders = () => t.renderer.kliseis.filter(k => k[0] === 'render').length;
  const draws = () => t.kamvas.c2.kl.filter(k => k[0] === 'drawImage').length;
  assert.deepEqual([renders(), draws()], [2, 1], 'Α΄ όροφος: εικόνα');
  t.ctx.orofos = '2';
  t.ctx.ev.emit('orofoi', {});
  t.kare();
  assert.deepEqual([renders(), draws()], [2, 1], 'Β΄ όροφος χωρίς φόρτωση: ούτε render ούτε η παλιά εικόνα');
  assert.equal(t.api.katastasi().orofos, '2');
  t.kare();
  assert.equal(draws(), 1, 'ακόμη όχι: καμία παλιά εικόνα στο επόμενο καρέ');
  const rec2 = { ...t.rec, id: '2' };
  t.ctx.FL.set('2', rec2);
  t.ctx.anaFortosi.forEach(g => g(rec2));
  t.kare();
  assert.deepEqual([renders(), draws()], [4, 2], 'μετά τη φόρτωση: η εικόνα του Β΄');
  const kam = t.renderer.kliseis.filter(k => k[0] === 'render').at(-1)[1].kam;
  assert.ok(Math.abs(kam.position.y - (BBOX2[4] + 10)) < 1e-9, 'κάμερα πάνω από τον Β΄ όροφο');
  t.ak.abort();
});

test('δείκτης: κύκλος στο χρώμα της επιλογής, σφήνα της ματιάς· κούφιος έξω από τον όροφο', () => {
  const t = neo();
  t.orise({ provoli: 'prooptiki', thesi: [0, 1.6, -5], stoxos: [3, 1.6, -5], kateythynsi: [1, 0, 0] });
  t.api.anoixe(true);
  t.kare();
  const d = t.api.katastasi().deiktis;
  assert.ok(kontà(d.u, MEGETHOS / 2) && kontà(d.v, MEGETHOS / 2));
  assert.equal(d.gwnia, 0); assert.equal(d.mesa, true);
  const kl = t.kamvas.c2.kl;
  assert.ok(kl.some(k => k[0] === 'arc' && k[3] === 26), 'σφήνα');
  assert.ok(kl.some(k => k[0] === '=fillStyle' && k[1] === XROMATA.epilogi));
  assert.ok(kl.some(k => k[0] === '=strokeStyle' && k[1] === XROMATA.melani));
  const gemisma = () => t.kamvas.c2.kl.filter(k => k[0] === 'fill').length;
  const prin = gemisma();
  t.orise({ thesi: [100, 1.6, -5], stoxos: [103, 1.6, -5] });
  t.kare();
  assert.equal(t.api.katastasi().deiktis.mesa, false);
  assert.equal(gemisma() - prin, 1, 'έξω: μόνο η σφήνα γεμίζει, ο κύκλος κούφιος');
  t.ak.abort();
});

test('κλικ στον χάρτη = ο στόχος εκεί (ίδια ματιά, ομαλά)· βέλη = 1 μ. (Shift 5) με βορρά πάνω · Esc κλείνει', () => {
  const t = neo();
  t.api.anoixe(true);
  t.kare();
  const o = { ...oriaXarti(BBOX, MEGETHOS) };
  const [u, v] = seXarti(o, 2, -8);
  t.kamvas.dispatchEvent(gegonos('click', { clientX: 100 + u, clientY: 200 + v }));
  assert.equal(t.kliseis.length, 1);
  const k = t.kliseis[0];
  assert.ok(kontà(k.stoxos[0], 2, 1e-9) && kontà(k.stoxos[2], -8, 1e-9) && k.stoxos[1] === 1);
  assert.deepEqual(k.thesi.map(n => Math.round(n * 1e6) / 1e6), [22, 30, 17], 'το μάτι μετατοπίζεται όσο και ο στόχος');
  assert.equal(k.ypsos, 25); assert.equal(k.omala, true);
  // πληκτρολόγιο
  let e = pliktro('ArrowUp');
  t.kamvas.dispatchEvent(e);
  assert.ok(e.defaultPrevented, 'το βέλος δεν κυλά τη σελίδα');
  assert.ok(kontà(t.tora().stoxos[2], -9, 1e-9), 'πάνω = βορράς = −z');
  t.kamvas.dispatchEvent(pliktro('ArrowRight', { shiftKey: true }));
  assert.ok(kontà(t.tora().stoxos[0], 7, 1e-9));
  t.kamvas.dispatchEvent(pliktro('ArrowUp', { ctrlKey: true }));
  t.kamvas.dispatchEvent(pliktro('x'));
  assert.equal(t.kliseis.length, 3, 'Ctrl+βέλος και άλλα πλήκτρα: όχι');
  t.kamvas.dispatchEvent(pliktro('Escape'));
  assert.equal(t.api.katastasi().anoixtos, false);
  assert.equal(t.egg.activeElement, t.koumpi, 'η εστίαση γυρνά στο κουμπί');
  assert.equal(t.api.metakinise([NaN, 0]), false);
  assert.equal(t.api.metakinise([1]), false);
  t.ak.abort();
});

test('περιήγηση «μέσα»: ανοίγει μόνος του και κλείνει στην έξοδο· η μετακίνηση πάει στο ανθρωπάκι · χειροκίνητο άνοιγμα μένει', () => {
  const pigan = [];
  const anthropaki = { mesa: false, metakinise: P => (pigan.push(P), true) };
  const t = neo({ me: { anthropaki } });
  t.ctx.ev.emit('mesa', { energo: true });
  assert.equal(t.api.katastasi().anoixtos, true);
  anthropaki.mesa = true;
  t.orise({ provoli: 'prooptiki', thesi: [1, 1.6, -3], stoxos: [1, 1.6, -4] });
  t.kare();
  assert.equal(t.api.metakinise([2, -7]), true);
  t.kamvas.dispatchEvent(pliktro('ArrowLeft'));
  assert.deepEqual(pigan, [[2, -7], [0, -3]], 'μέσα: βήμα από τα μάτια, όχι από τον στόχο');
  assert.equal(t.kliseis.length, 0, 'όχι orise: περπατάς εκεί');
  anthropaki.mesa = false;
  t.ctx.ev.emit('mesa', { energo: false });
  assert.equal(t.api.katastasi().anoixtos, false, 'έξοδος: κλείνει (τον άνοιξε η περιήγηση)');
  // άνοιξες εσύ → μένει ανοιχτός
  t.api.anoixe(true);
  t.ctx.ev.emit('mesa', { energo: true });
  t.ctx.ev.emit('mesa', { energo: false });
  assert.equal(t.api.katastasi().anoixtos, true);
  // άνοιξε μόνος του, τον πείραξες εσύ (κλείσιμο + άνοιγμα) → μένει
  t.api.anoixe(false);
  t.ctx.ev.emit('mesa', { energo: true });
  t.koumpi.dispatchEvent(gegonos('click')); t.koumpi.dispatchEvent(gegonos('click'));
  t.ctx.ev.emit('mesa', { energo: false });
  assert.equal(t.api.katastasi().anoixtos, true);
  t.ak.abort();
});

test('χωρίς όροφο / κουτί: άδειος χάρτης, κανένα render, κλικ τίποτα · τα κλικ δεν περνούν στην πλοήγηση', () => {
  const t = neo({ fortomenos: false, me: { flo: () => null } });
  t.api.anoixe(true);
  t.kare();
  assert.equal(t.renderer.kliseis.length, 0);
  assert.equal(t.api.katastasi().deiktis, null);
  t.kamvas.dispatchEvent(gegonos('click', { clientX: 150, clientY: 250 }));
  assert.equal(t.kliseis.length, 0);
  let perase = 0;
  t.goneas.addEventListener('pointerdown', () => perase++);
  const riza = t.vres('v3-xartis');
  const e = gegonos('pointerdown'); let stamatise = false; e.stopPropagation = () => { stamatise = true; };
  riza.dispatchEvent(e);
  assert.equal(stamatise, true);
  t.ak.abort();
});

test('τέλος με το σήμα: φεύγει το DOM, η συνάρτηση καρέ και οι ακροατές', () => {
  const t = neo();
  t.api.anoixe(true); t.kare();
  const rt = t.renderer.kliseis.find(k => k[0] === 'render')[1].rt;
  let dispose = 0; rt.dispose = () => { dispose++; };
  assert.equal(t.ctx.metaSxediasi.length, 1);
  t.ak.abort();
  assert.equal(t.vres('v3-xartis'), undefined);
  assert.equal(t.ctx.metaSxediasi.length, 0);
  assert.equal(dispose, 1);
  t.api.anoixe(false);
  t.ctx.ev.emit('mesa', { energo: true });   // οι ακροατές έφυγαν: δεν ανοίγει
  assert.equal(t.api.katastasi().anoixtos, false);
});

test('χωρίς γονιό ή έγγραφο: άδεια διεπαφή, χωρίς σφάλμα', () => {
  const x = mikrosXartis({ canvas: null });
  assert.equal(x.api.anoixe(true), false);
  assert.equal(x.api.metakinise([0, 0]), false);
  assert.deepEqual(x.api.katastasi(), { anoixtos: false, orofos: null, oria: null, deiktis: null });
  x.katastrofi(); x.thema();
});
