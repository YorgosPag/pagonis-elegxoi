// ΚΑΤ-ΚΛΙΜ (#568): η κλίμακα στο v3 (klimaka_3d.js) — μόνο σε κύρια ορθογραφική όψη, ράβδος και «≈ 1:N» από το ύψος της
// εικόνας, κούμπωμα ISO 5455 μέσω του ploigisi.orise, βαθμονόμηση από τη σελίδα ελέγχων, τέλος με το σήμα του viewer.
// Ψεύτικο DOM (χωρίς browser / WebGL).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { klimaka3d, kyriaOpsi, mAnaPxOpsis, ypsosGia, katastasiKlimakas, ANOXI_OPSIS, KEIMENA } from '../../public/v3/klimaka_3d.js';
import { KOUMPIA, PX_ANA_MM_CSS, paronomastis, kleidiOthonis, grapseVathmonomisi } from '../../public/v3/klimaka_katopsis.js';

const H = 800;   // px της CSS
const PANO = [0, -1, 0], ISO = [-0.577, -0.577, -0.577], OPSI = [0, 0, -1];

test('kyriaOpsi: κάτοψη και όψη / τομή ναι, αξονομετρικό όχι, άκυρα όχι', () => {
  assert.equal(kyriaOpsi(PANO), true, 'κάτοψη');
  assert.equal(kyriaOpsi([0, -1, 1e-4]), true, '«Πάνω» του ploigisi: γέρνει 1e-4 rad για τον βορρά');
  assert.equal(kyriaOpsi(OPSI), true, 'όψη');
  assert.equal(kyriaOpsi([0.6, 0, 0.8]), true, 'όψη από οποιαδήποτε οριζόντια διεύθυνση (τομή υπό γωνία)');
  assert.equal(kyriaOpsi(ISO), false, 'ισομετρικό (ISO 5456-3): τα μήκη δεν είναι σε κλίμακα');
  assert.equal(kyriaOpsi([0, -1, 0.02]), false, '≈ 1,1°: πέρα από την ανοχή');
  assert.ok(ANOXI_OPSIS > 0.008 && ANOXI_OPSIS < 0.009);
  for (const x of [null, [0, 0, 0], [0, NaN, 1], [1, 2]]) assert.equal(kyriaOpsi(x), false);
});

test('mAnaPxOpsis / ypsosGia: ύψος εικόνας ↔ 1:N, μόνο στην ορθογραφική', () => {
  assert.equal(mAnaPxOpsis('orthografiki', 20, H), 0.025);
  assert.equal(mAnaPxOpsis('prooptiki', 20, H), null, 'προοπτική: η κλίμακα αλλάζει με το βάθος');
  assert.equal(mAnaPxOpsis('orthografiki', 0, H), null);
  assert.equal(mAnaPxOpsis('orthografiki', 20, 0), null);
  for (const N of KOUMPIA) assert.ok(Math.abs(paronomastis(mAnaPxOpsis('orthografiki', ypsosGia(N, H), H)) - N) < 1e-9, `1:${N}`);
  assert.ok(Math.abs(ypsosGia(100, H) - 100 * H / (1000 * PX_ANA_MM_CSS)) < 1e-12);
  assert.equal(ypsosGia(100, 0), null);
});

test('katastasiKlimakas: ένδειξη, ράβδος 1-2-5, πατημένο κουμπί, βαθμονόμηση', () => {
  const k = katastasiKlimakas({ provoli: 'orthografiki', ypsos: ypsosGia(100, H), kateythynsi: PANO }, H);
  assert.equal(k.orato, true);
  assert.equal(k.endeixi, '≈ 1:100');
  assert.equal(k.patimeno, 100);
  assert.ok([1, 2, 5].includes(+String(k.rabdos.metra).replace(/^0\.0*/, '')[0]), `στρογγυλό μήκος: ${k.rabdos.metra}`);
  assert.ok(k.rabdos.px <= 120 && k.rabdos.px >= 45);
  const b = katastasiKlimakas({ provoli: 'orthografiki', ypsos: ypsosGia(100, H, PX_ANA_MM_CSS * 1.25), kateythynsi: PANO }, H, { pxAnaMm: PX_ANA_MM_CSS * 1.25 });
  assert.equal(b.endeixi, '1:100', 'βαθμονομημένη οθόνη: χωρίς «≈»');
  assert.equal(katastasiKlimakas({ provoli: 'orthografiki', ypsos: 37, kateythynsi: PANO }, H).patimeno, null);
  assert.equal(katastasiKlimakas({ provoli: 'orthografiki', ypsos: 20, kateythynsi: ISO }, H).orato, false);
  assert.equal(katastasiKlimakas({ provoli: 'prooptiki', ypsos: 20, kateythynsi: PANO }, H).orato, false);
  assert.equal(katastasiKlimakas(null, H).orato, false);
});

// --- ψεύτικο DOM
class Stoixeio extends EventTarget {
  constructor(egg, tag) { super(); Object.assign(this, { egg, tagName: tag.toUpperCase(), style: {}, dataset: {}, paidia: [], attrs: {}, hidden: false, parentElement: null, className: '', textContent: '', title: '', innerHTML: '', clientHeight: 0 }); }
  append(...c) { for (const x of c) if (typeof x === 'object') { x.parentElement = this; this.paidia.push(x); } }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  remove() { if (this.parentElement) this.parentElement.paidia = this.parentElement.paidia.filter(c => c !== this); this.parentElement = null; }
  get ownerDocument() { return this.egg; }
  ola() { return [this, ...this.paidia.flatMap(p => p.ola())]; }
}
function apothiki() { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; }

function neo({ tora: arxi = {}, me = {} } = {}) {
  const para = { matchMedia: () => ({ matches: false }), screen: { width: 1920, height: 1080 }, devicePixelRatio: 1 };
  const egg = { defaultView: para, createElement: t => new Stoixeio(egg, t), createElementNS: (_, t) => new Stoixeio(egg, t) };
  const goneas = new Stoixeio(egg, 'div'), canvas = new Stoixeio(egg, 'canvas');
  canvas.clientHeight = H; goneas.append(canvas);
  let tora = { provoli: 'orthografiki', thesi: [0, 50, 0], stoxos: [0, 0, 0], kateythynsi: PANO, ypsos: 21.3, ...arxi };
  const kliseis = [], ak = new AbortController();
  let zitiseis = 0;
  const ctx = {
    canvas, signal: ak.signal, r: { apothiki: apothiki() }, metaSxediasi: [], zitaSxediasi: () => { zitiseis++; },
    ploigisi: { api: { katastasi: () => structuredClone(tora), orise: k => { kliseis.push(structuredClone(k)); tora = { ...tora, ...structuredClone(k) }; } } },
    ...me,
  };
  const x = klimaka3d(ctx);
  const vres = cls => goneas.ola().filter(e => e.className === cls);
  const kare = () => ctx.metaSxediasi.forEach(f => f());
  return { ctx, x, goneas, para, ak, kliseis, kare, vres, riza: vres('v3-klimaka')[0], keimeno: vres('v3-klimaka-e')[0], koumpia: vres('v3-klimaka-k'),
    svg: goneas.ola().find(e => e.tagName === 'SVG'), allaxe: k => { tora = { ...tora, ...k }; }, zitiseis: () => zitiseis };
}

test('klimaka3d: κάτω στο κέντρο, ενημέρωση στο καρέ, κρυφή εκτός κύριας ορθογραφικής όψης', () => {
  const t = neo();
  assert.equal(t.riza.parentElement, t.goneas);
  assert.equal(t.riza.style.left, '50%');
  assert.equal(t.riza.getAttribute('aria-label'), KEIMENA.omada);
  assert.deepEqual(t.koumpia.map(b => b.textContent), ['1:20', '1:50', '1:100', '1:200', '1:500'], 'ISO 5455');
  assert.equal(t.riza.hidden, true, 'πριν το πρώτο καρέ');
  assert.equal(t.ctx.metaSxediasi.length, 1);
  t.kare();
  assert.equal(t.riza.hidden, false);
  assert.equal(t.riza.style.display, 'flex');
  const N = Math.round(paronomastis(21.3 / H));
  assert.match(t.keimeno.textContent, /^≈ 1:\d+$/);
  assert.ok(Math.abs(+t.keimeno.textContent.slice(4) / N - 1) < 0.05, `${t.keimeno.textContent} ≈ 1:${N}`);
  assert.match(t.svg.innerHTML, /<rect /);
  assert.match(t.svg.getAttribute('aria-label'), /^Γραφική κλίμακα: \d/);
  // ζουμ: αλλάζει ένδειξη και ράβδος
  const prin = t.keimeno.textContent;
  t.allaxe({ ypsos: 2.13 }); t.kare();
  assert.notEqual(t.keimeno.textContent, prin);
  // ισομετρικό και προοπτική: κρυφή
  t.allaxe({ kateythynsi: ISO }); t.kare();
  assert.equal(t.riza.hidden, true);
  assert.equal(t.riza.style.display, 'none');
  t.allaxe({ kateythynsi: OPSI }); t.kare();
  assert.equal(t.riza.hidden, false, 'όψη: φαίνεται');
  t.allaxe({ provoli: 'prooptiki' }); t.kare();
  assert.equal(t.riza.hidden, true);
});

test('klimaka3d: τα κουμπιά κουμπώνουν ακριβώς στο 1:N μέσω του ploigisi.orise· το πατημένο ακολουθεί', () => {
  const t = neo();
  t.kare();
  assert.ok(t.koumpia.every(b => b.getAttribute('aria-pressed') === 'false'));
  for (const b of t.koumpia) {
    b.dispatchEvent(new Event('click'));
    const k = t.kliseis.at(-1), N = +b.dataset.klim;
    assert.deepEqual([k.thesi, k.stoxos], [[0, 50, 0], [0, 0, 0]], 'ίδια θέση και στόχος: αλλάζει μόνο το ζουμ');
    assert.ok(Math.abs(paronomastis(k.ypsos / H) - N) < 1e-9, `1:${N}`);
    t.kare();
    assert.equal(t.keimeno.textContent, `≈ 1:${N}`);
    assert.deepEqual(t.koumpia.filter(x => x.getAttribute('aria-pressed') === 'true').map(x => x.dataset.klim), [String(N)]);
    // ορατή ένδειξη (εισιτήριο 658): το πατημένο σε --sea/--on-sea, τα άλλα σε --paper/--ink
    for (const x of t.koumpia) {
      const p = x === b;
      assert.equal(x.style.background, p ? 'var(--sea)' : 'var(--paper)', `1:${x.dataset.klim}`);
      assert.equal(x.style.color, p ? 'var(--on-sea)' : 'var(--ink)');
      // το περίγραμμα του πατημένου είναι --sky, ΟΧΙ --sea: στο σκοτεινό θέμα --sea και --paper σχεδόν ταυτίζονται
      // (1,1:1) — ίδιο φόντο με περίγραμμα θα ήταν αόρατο (WCAG 1.4.11, ≥ 3:1 όπως το .k-btn[aria-pressed="true"]).
      assert.equal(x.style.borderColor, p ? 'var(--sky)' : 'var(--line)', `περίγραμμα 1:${x.dataset.klim}`);
    }
  }
  assert.equal(t.kliseis.length, KOUMPIA.length);
  assert.ok(t.zitiseis() >= KOUMPIA.length);
  // σε ισομετρικό το κουμπί δεν κάνει τίποτα
  t.allaxe({ kateythynsi: ISO }); t.kare();
  assert.equal(t.x.api.vale(100), false);
  assert.equal(t.kliseis.length, KOUMPIA.length);
});

test('klimaka3d: η βαθμονόμηση της σελίδας ελέγχων σβήνει το «≈» και μετρά στο κούμπωμα', () => {
  const t = neo(), P = PX_ANA_MM_CSS * 1.25;
  assert.ok(grapseVathmonomisi(t.ctx.r.apothiki, kleidiOthonis(t.para.screen, t.para.devicePixelRatio), P));
  t.x.api.vale(50); t.kare();
  assert.equal(t.keimeno.textContent, '1:50');
  assert.ok(Math.abs((t.kliseis.at(-1).ypsos / H) * 1000 * P - 50) < 1e-9);
});

test('klimaka3d: θέμα (μελάνι στη ράβδο), τα κλικ δεν περνούν στο 3D, τέλος με το σήμα, χωρίς γονέα τίποτα', () => {
  const t = neo();
  t.kare();
  t.x.thema({ melani: '#e0e0e0', fonto: '#101418' });
  assert.equal(t.riza.style.color, '#e0e0e0');
  assert.match(t.svg.innerHTML, /fill="#e0e0e0"/);
  const e = new Event('pointerdown'); let stamatise = false; e.stopPropagation = () => { stamatise = true; };
  t.riza.dispatchEvent(e);
  assert.ok(stamatise);
  t.ak.abort();
  assert.equal(t.riza.parentElement, null);
  assert.equal(t.ctx.metaSxediasi.length, 0);
  const keno = klimaka3d({ canvas: null });
  assert.equal(keno.api.katastasi().orato, false);
  assert.equal(keno.api.vale(100), false);
});

test('klimaka3d (εισιτήριο 658): το thema() ξαναγράφει μόνο το πλαίσιο, όχι τα κουμπιά', () => {
  const t = neo();
  t.kare();
  t.x.thema({ melani: '#e0e0e0', fonto: '#101418' });
  assert.match(t.riza.style.background, /#101418/);
  assert.ok(t.koumpia.every(b => b.style.background === 'var(--paper)' && b.style.color === 'var(--ink)'));
  assert.equal(t.riza.style.borderRadius, 'var(--r-md)');
  assert.ok(t.koumpia.every(b => b.style.borderRadius === 'var(--r-sm)'));
});
