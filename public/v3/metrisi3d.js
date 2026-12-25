// ΣΥΓ-01: το ΕΡΓΑΛΕΙΟ μέτρησης του 3D (όπως το «Measure» του Autodesk Viewer / ACC). Η λογική (γεωμετρία, έλξη, κατάσταση,
// κείμενα) είναι στο metrisi.js, κοινή με την κάτοψη· εδώ μόνο ό,τι θέλει σκηνή και οθόνη:
//   · κλικ (≤ 5 px, όπως η επιλογή) = σημείο · σύρσιμο = περιστροφή, όπως πάντα · διπλό κλικ / Enter = κλείσιμο εμβαδού
//   · έλξη στις ΠΡΑΓΜΑΤΙΚΕΣ ακμές του στοιχείου κάτω από τον δείκτη (akmes.js: όχι οι διαγώνιοι των τριγώνων), με σημάδι:
//     τετράγωνο = κορυφή (Endpoint), τρίγωνο = μέσο (Midpoint), ρόμβος = ακμή (Nearest), κύκλος = επιφάνεια
//   · ό,τι κρύβεται ή κόβεται από τομή δεν μετριέται: επιφάνεια (ctx.aktina) και κορυφές / ακμές της έλξης (orato)
//   · πληκτρολόγιο (WCAG 2.1.1), μόνο όσο το εργαλείο είναι ανοιχτό και το 3D έχει την εστίαση: βέλη = σταυρόνημα (Shift: 1 px),
//     Enter / Space = σημείο (Enter στο εμβαδό με ≥ 3 σημεία = κλείσιμο), Backspace = αναίρεση, Esc = ακύρωση / κλείσιμο εργαλείου.
//     Κανένα γράμμα: τα γράμματα είναι των εντολών προβολής (F, H, I, …).
// Η επικάλυψη είναι SVG πάνω από τον canvas, με χρώματα από τα tokens της σελίδας (--pink, --bg, --fg) και εφεδρικά.
// Γεγονότα: 'metrisiErgaleio' {energo, eidos} · 'metrisiApotelesma' {eidos, timi, keimeno, …} (το 'metrisi' είναι του apodosi.js).
import * as M from './metrisi.js';
import { akmesStoixeion } from './akmes.js';
import { simeiaKosmou } from './ylika.js';
import { ekdosiKinisis, ekdosiOrofou } from './arthroseis.js';

const ANOXI_BATHOUS = 0.01;   // μ.: κάτι πιο μπροστά από αυτό κρύβει το σημείο της έλξης
/** Προεπιλογές χρόνου / κίνησης του εργαλείου· αλλάζουν ανά σελίδα με το ctx.parametroi (ίδια ονόματα). */
export const PROEPILOGES_METRISIS_3D = Object.freeze({
  diploMs: 500,   // διπλό κλικ: όριο των συστημάτων (Windows 500 ms)
  klikPx: 5,      // ίδιο με το epilogi.js: ως 5 px κλικ, πέρα σύρσιμο (περιστροφή)
});

const NS = 'http://www.w3.org/2000/svg';
const XROMA = 'var(--pink, #d6336c)';
const STYL = `
.v3-metrisi{position:absolute;left:0;top:0;pointer-events:none;z-index:3;overflow:visible}
.v3-metrisi .gr{stroke:${XROMA};stroke-width:2;fill:none;stroke-linecap:round}
.v3-metrisi .gr-fondo{stroke:var(--bg, #fff);stroke-width:5;fill:none;opacity:.85}
.v3-metrisi .epif{fill:${XROMA};fill-opacity:.18;stroke:none}
.v3-metrisi .akro{fill:${XROMA};stroke:var(--bg, #fff);stroke-width:1.5}
.v3-metrisi .elxi{fill:none;stroke:${XROMA};stroke-width:2}
.v3-metrisi .stavros{stroke:var(--fg, #222);stroke-width:1.5}
.v3-metrisi .etiketa{font:var(--fw-semibold) var(--fs-xs)/1.2 var(--font);fill:var(--fg, #222);paint-order:stroke;stroke:var(--bg, #fff);stroke-width:4px;stroke-linejoin:round}
`;

/** Οι πραγματικές ακμές και τα τρίγωνα ενός στοιχείου, από τα πλέγματα του ορόφου του (συντεταγμένες σκηνής). */
export function geometriaStoixeiou(rec, id, cacheSimeion = new WeakMap()) {
  const trigona = [], akmes = [];
  for (const o of rec?.meshes || []) {
    const ekdosi = ekdosiKinisis(o);
    let s = cacheSimeion.get(o);
    if (s?.ekdosi !== ekdosi) { s = { ekdosi, ...simeiaKosmou(o) }; cacheSimeion.set(o, s); }   // κινήθηκε: νέες θέσεις
    const { thesi, deiktes, fid } = s, dk = [];
    for (let i = 0; i + 2 < deiktes.length; i += 3) {
      if (fid[deiktes[i]] !== id) continue;
      dk.push(deiktes[i], deiktes[i + 1], deiktes[i + 2]);
      for (let k = 0; k < 3; k++) { const v = deiktes[i + k] * 3; trigona.push(thesi[v], thesi[v + 1], thesi[v + 2]); }
    }
    if (!dk.length) continue;
    const a = akmesStoixeion(thesi, Uint32Array.from(dk), fid).thesi;
    for (let i = 0; i + 5 < a.length; i += 6) akmes.push([{ x: a[i], y: a[i + 1], z: a[i + 2] }, { x: a[i + 3], y: a[i + 4], z: a[i + 5] }]);
  }
  return { trigona: Float32Array.from(trigona), akmes };
}

export function metrisi3d(ctx) {
  const { THREE, canvas, ev, signal } = ctx, egg = canvas.ownerDocument, goneas = canvas.parentElement;
  const { diploMs: DIPLO_MS, klikPx: KLIK_PX } = { ...PROEPILOGES_METRISIS_3D, ...ctx.parametroi };
  let energo = false, m = M.nea(), metriseis = [], elxi = null, deiktis = null, kato = null, stavros = null, teleftaioKlik = null;
  const cacheSimeion = new WeakMap(), cacheStoixeion = new Map(), raycaster = new THREE.Raycaster();

  let svg = null;
  const zontanos = !signal?.aborted;   // μετά την katastrofi() του viewer: τίποτα στη σελίδα (δεν θα έφευγε ποτέ)
  if (egg && goneas && zontanos) {
    svg = egg.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'v3-metrisi');
    svg.setAttribute('aria-hidden', 'true');
    const st = egg.createElementNS(NS, 'style'); st.textContent = STYL;
    svg.append(st, egg.createElementNS(NS, 'g'));
    svg.style.display = 'none';
    goneas.append(svg);
    signal?.addEventListener?.('abort', () => svg.remove());
  }
  // ζωντανή περιοχή για αναγνώστες οθόνης: οδηγία και αποτέλεσμα (WCAG 4.1.3)
  let zontano = null;
  if (egg && goneas && zontanos) {
    zontano = egg.createElement('div');
    zontano.className = 'v3-metrisi-zontano';
    zontano.setAttribute('role', 'status'); zontano.setAttribute('aria-live', 'polite');
    Object.assign(zontano.style, { position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' });
    goneas.append(zontano);
    signal?.addEventListener?.('abort', () => zontano.remove());
  }
  const pes = t => { if (zontano && zontano.textContent !== t) zontano.textContent = t; };

  const rect = () => canvas.getBoundingClientRect();
  /** Σημείο σκηνής → px μέσα στον canvas (null πίσω από την κάμερα). */
  function proj(p) {
    const v = new THREE.Vector3(p.x, p.y, p.z).project(ctx.camera);
    if (v.z > 1) return null;
    const b = rect();
    return { x: (v.x + 1) / 2 * b.width, y: (1 - v.y) / 2 * b.height };
  }

  function stoixeio(orofos, id) {
    const k = `${orofos}#${id}`;
    // ο όροφος φορτώθηκε ξανά (νέο rec, νέα πλέγματα) → η αποθηκευμένη γεωμετρία είναι παλιά
    const rec = ctx.FL.get(String(orofos)), ekdosi = ekdosiOrofou(rec);   // ή κάτι κινήθηκε
    let g = cacheStoixeion.get(k);
    if (!g || g.rec !== rec || g.ekdosi !== ekdosi) { g = { rec, ekdosi, ...geometriaStoixeiou(rec, id, cacheSimeion) }; cacheStoixeion.set(k, g); }
    return g;
  }

  /**
   * Φαίνεται το σημείο p; Όχι αν το κόβει επίπεδο τομής (όπως οι καρφίτσες) ή αν η ακτίνα προς αυτό χτυπά κάτι πιο μπροστά
   * (π.χ. η πίσω κορυφή ενός τοίχου 20 εκ. πίσω από την μπροστινή όψη). Βάθος κατά τη διεύθυνση της κάμερας, ανοχή 1 εκ.
   */
  const vP = new THREE.Vector3(), vD = new THREE.Vector3(), vH = new THREE.Vector3();
  function orato(p) {
    vP.set(p.x, p.y, p.z);
    if ((ctx.renderer?.clippingPlanes || []).some(pl => pl.distanceToPoint(vP) < -1e-4)) return false;
    const v = vP.clone().project(ctx.camera);
    if (v.z > 1 || v.z < -1) return false;   // πίσω από την κάμερα, πέρα από το far ή πριν από το near
    const h = ctx.aktina(new THREE.Vector2(v.x, v.y))[0];
    if (!h?.simeio) return true;   // καμία όψη μπροστά (ακμή στο περίγραμμα)
    ctx.camera.getWorldDirection(vD);
    const bathos = x => vH.copy(x).sub(ctx.camera.position).dot(vD);
    return bathos(h.simeio) >= bathos(vP) - ANOXI_BATHOUS;
  }

  /** Έλξη στο σημείο (clientX, clientY): {simeio, eidos, orofos, id} ή null (κενό). */
  function vres(clientX, clientY) {
    const ndc = ctx.ndc(clientX, clientY), h = ctx.aktina(ndc)[0];
    if (!h) return null;
    raycaster.setFromCamera(ndc, ctx.camera);
    const b = rect(), { origin: o, direction: d } = raycaster.ray;
    const e = M.elxi3d({
      akmes: stoixeio(h.orofos, h.id).akmes, epifaneia: h.simeio, proj, deiktis: { x: clientX - b.left, y: clientY - b.top },
      aktina: { o: { x: o.x, y: o.y, z: o.z }, d: { x: d.x, y: d.y, z: d.z } }, orato,
    });
    return e && { ...e, orofos: h.orofos, id: h.id };
  }

  const refElevation = () => {
    const v = ctx.r?.refElevation ?? ctx.idx?.ref_elevation ?? ctx.idx?.site?.ref_elevation;
    return typeof v === 'number' && Number.isFinite(v) ? v : null;
  };
  const stathmi = orofos => {
    const fo = ctx.flo?.(orofos ?? ctx.orofos), L = fo?.stathmes?.L;
    return typeof L === 'number' && Number.isFinite(L) ? L : null;
  };
  const cacheElaxistis = new WeakMap();   // μέτρηση → αποτέλεσμα: οι τελειωμένες μετρήσεις δεν αλλάζουν
  function ypologise(x, zontanaDeiktis = null) {
    if (x.eidos === 'elaxisti' && cacheElaxistis.has(x)) return cacheElaxistis.get(x);
    const ap = ypologiseNeo(x, zontanaDeiktis);
    if (x.eidos === 'elaxisti' && M.teleiose(x)) cacheElaxistis.set(x, ap);
    return ap;
  }
  function ypologiseNeo(x, zontanaDeiktis) {
    const trigona = x.eidos === 'elaxisti' && x.stoixeia.length >= 2 && x.stoixeia.every(Boolean)
      ? x.stoixeia.map(s => stoixeio(s.orofos, s.id).trigona) : null;
    return M.apotelesma(x, { deiktis: zontanaDeiktis, refElevation: refElevation(), stathmi: stathmi(x.stoixeia[0]?.orofos), trigona });
  }

  // ------------------------------------------------------------ σχέδιο
  const f1 = v => Math.round(v * 10) / 10;
  function sxediaseMia(x, zontanaDeiktis, out) {
    const ap = ypologise(x, zontanaDeiktis);
    let s = [...x.simeia];
    if (zontanaDeiktis && !M.teleiose(x)) s.push(zontanaDeiktis);
    if (x.eidos === 'elaxisti') s = ap ? [ap.a, ap.b] : [];
    const p = s.map(proj);
    if (p.some(q => !q)) return;
    if (x.eidos === 'emvado' && p.length >= 3) out.push(`<polygon class="epif" points="${p.map(q => `${f1(q.x)},${f1(q.y)}`).join(' ')}"/>`);
    if (p.length >= 2) {
      const kl = x.eidos === 'emvado' && (x.kleisto || zontanaDeiktis) && p.length >= 3;
      const d = p.map((q, i) => `${i ? 'L' : 'M'}${f1(q.x)} ${f1(q.y)}`).join('') + (kl ? 'Z' : '');
      out.push(`<path class="gr-fondo" d="${d}"/><path class="gr" d="${d}"/>`);
    }
    for (const q of p) out.push(`<circle class="akro" cx="${f1(q.x)}" cy="${f1(q.y)}" r="3.5"/>`);
    if (!ap) return;
    const t = x.eidos === 'gonia' ? p[1] : x.eidos === 'ypsometro' ? p[0]
      : x.eidos === 'emvado' ? { x: p.reduce((a, q) => a + q.x, 0) / p.length, y: p.reduce((a, q) => a + q.y, 0) / p.length }
        : { x: (p[0].x + p[p.length - 1].x) / 2, y: (p[0].y + p[p.length - 1].y) / 2 };
    out.push(`<text class="etiketa" x="${f1(t.x + 8)}" y="${f1(t.y - 8)}">${apodrasi(ap.keimeno)}</text>`);
  }
  function sxediaseElxi(e, out) {
    const q = e && proj(e.simeio);
    if (!q) return;
    const x = f1(q.x), y = f1(q.y), r = 6;
    if (e.eidos === 'koryfi') out.push(`<rect class="elxi" x="${x - r}" y="${y - r}" width="${2 * r}" height="${2 * r}"/>`);
    else if (e.eidos === 'meso') out.push(`<path class="elxi" d="M${x} ${y - r}L${x + r} ${y + r * 0.8}L${x - r} ${y + r * 0.8}Z"/>`);
    else if (e.eidos === 'akmi') out.push(`<path class="elxi" d="M${x} ${y - r}L${x + r} ${y}L${x} ${y + r}L${x - r} ${y}Z"/>`);
    else out.push(`<circle class="elxi" cx="${x}" cy="${y}" r="${r - 1}"/>`);
  }
  function sxediase() {
    if (!svg) return;
    svg.style.display = energo || metriseis.length ? '' : 'none';
    if (svg.style.display === 'none') return;
    const b = rect(), g = goneas.getBoundingClientRect();
    Object.assign(svg.style, { left: `${b.left - g.left}px`, top: `${b.top - g.top}px` });
    svg.setAttribute('width', b.width); svg.setAttribute('height', b.height);
    const out = [];
    for (const x of metriseis) sxediaseMia(x, null, out);
    if (energo) {
      sxediaseMia(m, elxi && m.eidos !== 'elaxisti' ? elxi.simeio : null, out);
      sxediaseElxi(elxi, out);
      if (stavros) out.push(`<path class="stavros" d="M${f1(stavros.x - 10)} ${f1(stavros.y)}h20M${f1(stavros.x)} ${f1(stavros.y - 10)}v20"/>`);
    }
    svg.lastChild.innerHTML = out.join('');
  }
  ctx.metaSxediasi.push(sxediase);
  const ksanaSxediase = () => { sxediase(); ctx.zitaSxediasi(); };

  // ------------------------------------------------------------ ενέργειες
  function valeSimeio(e) {
    if (!e) return false;
    // ελάχιστη απόσταση: το δεύτερο στοιχείο πρέπει να είναι άλλο (το ίδιο δίνει 0,00)
    if (m.eidos === 'elaxisti' && m.stoixeia.some(s => s && s.orofos === e.orofos && s.id === e.id)) { pes('Διάλεξε άλλο στοιχείο.'); return false; }
    m = M.prosthese(m, e.simeio, e.orofos != null ? { orofos: e.orofos, id: e.id } : null);
    telos();
    return true;
  }
  /** Τελειωμένη μέτρηση → στη λίστα (μένει στην οθόνη) και γεγονός με το αποτέλεσμα. */
  function telos() {
    if (M.teleiose(m)) {
      const ap = ypologise(m);
      metriseis = [...metriseis, m];
      m = M.nea(m.eidos);
      if (ap) { ev.emit('metrisiApotelesma', { ...ap, simeia: metriseis.at(-1).simeia }); pes(ap.keimeno); }
    } else pes(M.odigia(m));
    ksanaSxediase();
  }
  function orise(nai, eidos = m.eidos) {
    const neo = !!nai, alloEidos = neo && eidos !== m.eidos;
    if (alloEidos) m = M.nea(eidos);
    if (neo === energo && !alloEidos) { ksanaSxediase(); return energo; }
    // τα εργαλεία του plaisio κλείνουν ΠΡΙΝ γίνει energo: το γεγονός «ergaleio» που στέλνουν δεν πρέπει να κλείσει τη μέτρηση
    if (neo) { ctx.plaisio?.ergaleio?.(false); ctx.plaisio?.zoom?.(false); }
    energo = neo;
    if (energo) pes(M.odigia(m));
    else { m = M.nea(m.eidos); elxi = null; stavros = null; cacheStoixeion.clear(); }
    // στο κλείσιμο, ο δείκτης μένει όπως τον έβαλε άλλο εργαλείο (π.χ. zoom-in του «Ζουμ παράθυρο»)
    if (energo) canvas.style.cursor = 'crosshair'; else if (canvas.style.cursor === 'crosshair') canvas.style.cursor = '';
    ev.emit('metrisiErgaleio', { energo, eidos: m.eidos });
    ksanaSxediase();
    return energo;
  }
  // φόρτωση / αλλαγή ορόφων → καμία παλιά γεωμετρία (το stoixeio() ελέγχει και μόνο του αν άλλαξε το rec του ορόφου)
  ev.on?.('orofoi', () => cacheStoixeion.clear());
  // άλλο εργαλείο (Παράθυρο, Ζουμ παράθυρο) → κλείνει η μέτρηση
  ev.on?.('ergaleio', e => { if (energo && (e?.parathyro || e?.zoom)) orise(false); });

  // ------------------------------------------------------------ δείκτης
  let raf = 0;
  canvas.addEventListener('pointermove', e => {
    if (!energo || e.pointerType === 'touch' || e.buttons) return;
    deiktis = { x: e.clientX, y: e.clientY }; stavros = null;
    if (raf) return;
    const pr = egg?.defaultView?.requestAnimationFrame ?? (f => setTimeout(f, 16));
    raf = pr(() => { raf = 0; if (signal?.aborted || !energo || !deiktis) return; elxi = vres(deiktis.x, deiktis.y); sxediase(); });
  }, { signal, capture: true });
  let pano = false;   // ο δείκτης είναι πάνω στο 3D
  canvas.addEventListener('pointerenter', () => { pano = true; }, { signal });
  // έξω: σβήνει και ο δείκτης, ώστε ένα rAF που εκκρεμεί να μην ξαναβάλει το σημάδι
  canvas.addEventListener('pointerleave', () => { pano = false; if (energo && !stavros) { deiktis = null; elxi = null; sxediase(); } }, { signal });
  canvas.addEventListener('pointerdown', e => { kato = energo && e.isPrimary && (e.pointerType === 'touch' || e.button === 0) ? { x: e.clientX, y: e.clientY } : null; }, { signal, capture: true });
  canvas.addEventListener('pointerup', e => {
    if (!energo || !kato || !e.isPrimary || Math.hypot(e.clientX - kato.x, e.clientY - kato.y) > KLIK_PX) return;
    kato = null;
    const t = e.timeStamp, proigoumeno = teleftaioKlik;
    teleftaioKlik = { x: e.clientX, y: e.clientY, t };
    // δεύτερο κλικ διπλού κλικ στο ίδιο σημείο: όχι διπλό σημείο / νέα μέτρηση· το κλείσιμο το κάνει το dblclick
    if (proigoumeno && t - proigoumeno.t < DIPLO_MS && Math.hypot(e.clientX - proigoumeno.x, e.clientY - proigoumeno.y) <= KLIK_PX) { teleftaioKlik = null; return; }
    valeSimeio(vres(e.clientX, e.clientY));
  }, { signal, capture: true });
  // διπλό κλικ: κλείνει το εμβαδό· όχι «ένα επίπεδο μέσα» της επιλογής όσο μετράμε
  canvas.addEventListener('dblclick', e => {
    if (!energo) return;
    e.stopImmediatePropagation(); e.preventDefault();
    if (m.eidos === 'emvado' && m.simeia.length >= 3) { m = M.kleise(m); telos(); }
  }, { signal, capture: true });

  // ------------------------------------------------------------ πληκτρολόγιο (WCAG 2.1.1)
  const BELI = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  function pliktro(e) {
    if (!energo || e.ctrlKey || e.metaKey || e.altKey) return false;
    const b = rect();
    if (BELI[e.key]) {
      const vima = e.shiftKey ? 1 : 10, [dx, dy] = BELI[e.key];
      const s = stavros ?? (deiktis ? { x: deiktis.x - b.left, y: deiktis.y - b.top } : { x: b.width / 2, y: b.height / 2 });
      stavros = { x: Math.max(0, Math.min(b.width, s.x + dx * vima)), y: Math.max(0, Math.min(b.height, s.y + dy * vima)) };
      elxi = vres(b.left + stavros.x, b.top + stavros.y);
      pes(elxi ? `${M.odigia(m)} · ${({ koryfi: 'κορυφή', meso: 'μέσο', akmi: 'ακμή', epifaneia: 'επιφάνεια' })[elxi.eidos]}` : 'Κενό');
      sxediase();
      return true;
    }
    if (e.key === 'Enter' && m.eidos === 'emvado' && m.simeia.length >= 3) { m = M.kleise(m); telos(); return true; }
    if (e.key === 'Enter' || e.key === ' ') {
      const s = stavros ?? (deiktis ? { x: deiktis.x - b.left, y: deiktis.y - b.top } : { x: b.width / 2, y: b.height / 2 });
      const x = vres(b.left + s.x, b.top + s.y);
      if (!valeSimeio(x)) pes('Κενό: κανένα στοιχείο κάτω από το σταυρόνημα');
      return true;
    }
    if (e.key === 'Backspace') { m = M.anairesi(m); pes(M.odigia(m)); ksanaSxediase(); return true; }
    if (e.key === 'Escape') {
      if (e.repeat) return true;   // κρατημένο Esc: μόνο το πρώτο πάτημα μετρά (αλλιώς η επανάληψη κλείνει αμέσως και το εργαλείο)
      if (m.simeia.length) { m = M.nea(m.eidos); pes(M.odigia(m)); ksanaSxediase(); } else orise(false);
      return true;
    }
    return false;
  }
  // στη φάση capture του canvas: πριν από τα βέλη του OrbitControls (μετακίνηση κάμερας) και το Esc της επιλογής
  canvas.addEventListener('keydown', e => {
    if (!pliktro(e)) return;
    e.preventDefault(); e.stopImmediatePropagation();
  }, { signal, capture: true });
  // Esc ακυρώνει τη μέτρηση και όταν η εστίαση δεν είναι στον canvas: όσο ο δείκτης είναι πάνω στο 3D ή η εστίαση σε κουμπί
  // του 3D (ίδια λογική με το pliktra.js). Ποτέ από πεδίο κειμένου ή παράθυρο διαλόγου (εκεί το Esc είναι δικό τους)· μόνο το
  // Esc: τα υπόλοιπα πλήκτρα θέλουν την εστίαση στον canvas (WCAG 2.1.4)
  const PEDIO_KEIMENOU = 'input, textarea, select, [contenteditable=""], [contenteditable=true]';
  const DIALOGOS = 'dialog, [role=dialog], [role=alertdialog], [aria-modal=true]';
  egg?.addEventListener?.('keydown', e => {
    if (e.key !== 'Escape' || !energo || e.defaultPrevented || e.target === canvas) return;
    const t = e.target, a = egg.activeElement;
    if (t?.isContentEditable || t?.closest?.(PEDIO_KEIMENOU) || t?.closest?.(DIALOGOS) || egg.querySelector?.('dialog[open]')) return;
    const estiasiMesa = !!a && a !== canvas && !!goneas?.contains?.(a);
    if (!pano && !estiasiMesa) return;
    if (!pliktro(e)) return;
    e.preventDefault(); e.stopImmediatePropagation();
  }, { signal, capture: true });

  const api = {
    /** Χωρίς όρισμα: ανοιχτό; · true / false: άνοιγμα / κλείσιμο · 'apostasi' | 'emvado' | 'gonia' | 'ypsometro' | 'elaxisti'. */
    ergaleio(x) {
      if (x === undefined) return energo;
      if (typeof x === 'string') return orise(true, x);
      return orise(x);
    },
    /** Το τρέχον είδος. */
    eidos: () => m.eidos,
    /** Οι τελειωμένες μετρήσεις με τα αποτελέσματά τους (για αναφορά / BCF). */
    metriseis: () => metriseis.map(x => ({ eidos: x.eidos, simeia: x.simeia.map(p => ({ ...p })), apotelesma: ypologise(x) })),
    /** Η μέτρηση σε εξέλιξη: {eidos, simeia, odigia}. */
    trexousa: () => ({ eidos: m.eidos, simeia: m.simeia.map(p => ({ ...p })), odigia: M.odigia(m) }),
    /** Σβήνει όλες τις μετρήσεις από την οθόνη. */
    katharise() { metriseis = []; m = M.nea(m.eidos); ksanaSxediase(); },
    /** Σημείο από κώδικα (τεστ, φωνή): κλικ στο (clientX, clientY) της σελίδας. → true αν μπήκε. */
    klik(clientX, clientY) { return energo ? valeSimeio(vres(clientX, clientY)) : false; },
    /** Η έλξη στο (clientX, clientY): {simeio, eidos, orofos, id} ή null. */
    elxi: (clientX, clientY) => vres(clientX, clientY),
    /** Κλείνει το πολύγωνο του εμβαδού. */
    kleise() { if (m.eidos === 'emvado') { m = M.kleise(m); telos(); } },
    anairesi() { m = M.anairesi(m); ksanaSxediase(); },
  };
  return { api, get energo() { return energo; }, katastrofi() { svg?.remove(); zontano?.remove(); } };
}

const apodrasi = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
