// ΚΑΤ-ΚΛΙΜ (#568): η κλίμακα της κάτοψης και στο v3 (μεγάλο 3D), με την ΙΔΙΑ λογική της σελίδας ελέγχων (klimaka_katopsis.js):
//  · γραφική κλίμακα (ράβδος 1-2-5 μ.) που ακολουθεί το ζουμ·
//  · ένδειξη «≈ 1:N» (χωρίς «≈» αν η οθόνη βαθμονομήθηκε στη σελίδα ελέγχων: ίδιο κλειδί στην αποθήκη της σελίδας, r.apothiki)·
//  · κουμπιά που κουμπώνουν στις τυπικές κλίμακες του ISO 5455 (1:20 · 1:50 · 1:100 · 1:200 · 1:500).
// Φαίνεται ΜΟΝΟ όταν η κλίμακα έχει νόημα: ορθογραφική κάμερα σε κύρια όψη (κάτοψη ή όψη / τομή, ISO 5456-2). Στην προοπτική
// και στο αξονομετρικό τα μήκη δεν είναι σε κλίμακα (ISO 5455 §1: η κλίμακα αφορά ορθές προβολές), όπως στο Revit, όπου η
// «View Scale» δεν μετρά στην προοπτική, και στο AutoCAD, όπου το «Viewport Scale» δεν ορίζεται για perspective.
// Θέση: κάτω στο κέντρο (κάτω αριστερά: άξονες, Ήλιος, μικρός χάρτης· κάτω δεξιά: ανθρωπάκι).
// Ενημερώνεται μέσα στο καρέ (ctx.metaSxediasi): ο viewer σχεδιάζει μόνο όταν κάτι αλλάζει, άρα και η κλίμακα· γράφει στο DOM
// μόνο όταν αλλάξει το κείμενο. Το κούμπωμα περνά από το ploigisi (orise: ίδια ομαλή μετάβαση με τον κύβο). Τέλος με το ctx.signal.
import { FONTO_KAMVA } from './fonto_kamva.js';
import {
  KOUMPIA, PX_ANA_MM_CSS, endeixi, einaiSti, mAnaPxGia, rabdos, svgRabdou, diavaseVathmonomisi, kleidiOthonis,
} from './klimaka_katopsis.js';

export const KEIMENA = Object.freeze({
  omada: 'Κλίμακα της όψης',
  rabdos: et => `Γραφική κλίμακα: ${et}`,
  endeixiT: 'Ονομαστική κλίμακα στην οθόνη. «≈»: ο browser δεν ξέρει τις πραγματικές ίντσες της οθόνης (βαθμονόμηση με το «Οθόνη…» της κάτοψης στη σελίδα ελέγχων)· η γραφική κλίμακα είναι πάντα σωστή.',
  koumpiT: N => `Ζουμ στην κλίμακα 1:${N} (ISO 5455)`,
});

/** Πόσο (ημίτονο γωνίας) μπορεί να γέρνει η ματιά από την κατακόρυφο / οριζόντιο και να μετρά ακόμα ως κύρια όψη (≈ 0,5°). */
export const ANOXI_OPSIS = Math.sin(0.5 * Math.PI / 180);
const MPLE = 'var(--line)';   // ADR-0017 (εισιτήριο 658): περίγραμμα πλαισίου και κουμπιών

/**
 * Ορατή ένδειξη του πατημένου 1:N (WCAG 1.4.1: όχι μόνο aria-pressed): σκούρο --sea με --on-sea, σταθερό και στα δύο θέματα.
 * Περίγραμμα --sky (όχι --sea): στο σκοτεινό θέμα το --sea (φόντο κουμπιού) μοιάζει με το --paper (πλαίσιο) — 1,1:1,
 * αόρατο χωρίς περίγραμμα αντίθεσης· ίδιο σκεπτικό με το .k-btn[aria-pressed="true"] του koino.css (WCAG 1.4.11, ≥ 3:1).
 * ADR-0017 (εισιτήριο 658).
 */
export const ENDYMA_KOUMPIOU = Object.freeze({
  kanoniko: Object.freeze({ background: 'var(--paper)', color: 'var(--ink)', borderColor: 'var(--line)' }),
  patimeno: Object.freeze({ background: 'var(--sea)', color: 'var(--on-sea)', borderColor: 'var(--sky)' }),
});

/** Κύρια όψη του ISO 5456-2: η ματιά (μοναδιαία, Y πάνω) σχεδόν κατακόρυφη (κάτοψη) ή σχεδόν οριζόντια (όψη / τομή). */
export function kyriaOpsi(kateythynsi, anoxi = ANOXI_OPSIS) {
  if (!Array.isArray(kateythynsi) || kateythynsi.length !== 3 || !kateythynsi.every(Number.isFinite)) return false;
  const [x, y, z] = kateythynsi, m = Math.hypot(x, y, z);
  if (!(m > 0)) return false;
  const k = Math.abs(y / m);
  return k <= anoxi || Math.sqrt(Math.max(0, 1 - k * k)) <= anoxi;
}

/** μ. ανά px της CSS για ορθογραφική κάμερα με ύψος εικόνας ypsos (μ.) σε canvas H px· null αλλιώς. */
export function mAnaPxOpsis(provoli, ypsos, H) {
  return provoli === 'orthografiki' && ypsos > 0 && H > 0 && Number.isFinite(ypsos) && Number.isFinite(H) ? ypsos / H : null;
}

/** Ύψος εικόνας (μ.) ώστε canvas H px να δείχνει ακριβώς 1:N. */
export function ypsosGia(N, H, pxAnaMm = PX_ANA_MM_CSS) {
  const m = mAnaPxGia(N, pxAnaMm);
  return m && H > 0 ? m * H : null;
}

/** Κατάσταση της κλίμακας (καθαρή): {orato, endeixi, rabdos, patimeno}. kam = ctx.ploigisi.api.katastasi(). */
export function katastasiKlimakas(kam, H, { pxAnaMm = null, koumpia = KOUMPIA } = {}) {
  const m = kam && kyriaOpsi(kam.kateythynsi) ? mAnaPxOpsis(kam.provoli, kam.ypsos, H) : null;
  if (m == null) return { orato: false, mAnaPx: null, endeixi: '', rabdos: null, patimeno: null };
  const p = pxAnaMm || PX_ANA_MM_CSS;
  return {
    orato: true, mAnaPx: m, endeixi: endeixi(m, { pxAnaMm: p, vathmonomeni: !!pxAnaMm }), rabdos: rabdos(m),
    patimeno: koumpia.find(N => einaiSti(N, m, p)) ?? null,
  };
}

export function klimaka3d(ctx) {
  const { canvas, signal } = ctx, goneas = canvas?.parentElement, egg = canvas?.ownerDocument, para = egg?.defaultView;
  const keno = { katastrofi() {}, thema() {}, api: { katastasi: () => ({ orato: false, mAnaPx: null, endeixi: '', rabdos: null, patimeno: null }), vale: () => false } };
  if (!goneas || !egg) return keno;

  /** Η βαθμονόμηση της οθόνης από τη σελίδα ελέγχων (ίδιο origin, ίδιο κλειδί)· null = «≈».
   *  Την αποθήκη τη δίνει η σελίδα (r.apothiki, όπως στο diaxoristis.js)· το module δεν αγγίζει καθολικά της σελίδας. */
  const apothiki = ctx.r?.apothiki ?? null;
  const pxAnaMm = () => {
    try { return diavaseVathmonomisi(apothiki, kleidiOthonis(para?.screen, para?.devicePixelRatio)); } catch (e) { return null; }
  };
  const kamera = () => ctx.ploigisi?.api?.katastasi?.() ?? null;
  const H = () => canvas.clientHeight || 0;

  const el = (tag, cls, txt) => { const e = egg.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const riza = el('div', 'v3-klimaka');
  riza.setAttribute('role', 'group'); riza.setAttribute('aria-label', KEIMENA.omada); riza.hidden = true;
  // ADR-0017: τα αρχικά --paper/--ink του ΠΛΑΙΣΙΟΥ ισχύουν μόνο ως το πρώτο thema(), που ξαναγράφει ΜΟΝΟ το πλαίσιο (riza:
  // χρώμα = μελάνι, φόντο = φόντο του 3D)· τα κουμπιά κρατούν πάντα --paper/--ink (και --sea/--on-sea όταν είναι πατημένα).
  Object.assign(riza.style, { position: 'absolute', left: '50%', bottom: '10px', transform: 'translateX(-50%)', zIndex: '3', display: 'none',
    flexDirection: 'column', alignItems: 'center', gap: '2px', padding: '2px 8px 6px', borderRadius: 'var(--r-md)', border: `1px solid ${MPLE}`,
    background: 'var(--paper)', color: 'var(--ink)', font: 'var(--fw-regular) var(--fs-xs)/1.2 var(--font)', boxShadow: '0 1px 4px rgba(0,0,0,.2)' });
  const svg = egg.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('width', '140'); svg.setAttribute('height', '24'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', KEIMENA.rabdos(''));
  Object.assign(svg.style, { display: 'block', overflow: 'visible' });
  const grammi = el('div', 'v3-klimaka-g');
  Object.assign(grammi.style, { display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap', justifyContent: 'center' });
  const keimeno = el('span', 'v3-klimaka-e');
  keimeno.setAttribute('role', 'status'); keimeno.title = KEIMENA.endeixiT;
  Object.assign(keimeno.style, { fontWeight: '600', minWidth: '58px', fontVariantNumeric: 'tabular-nums' });
  // ADR-0017: tokens του koino.css για τα κουμπιά· το thema() δεν τα αγγίζει (βλ. ENDYMA_KOUMPIOU για το πατημένο).
  const styl = { font: 'var(--fw-semibold) var(--fs-xs)/1.2 var(--font)', minHeight: '24px', minWidth: '24px', padding: '0 6px', borderRadius: 'var(--r-sm)',
    border: `1px solid ${MPLE}`, background: 'var(--paper)', color: 'var(--ink)', cursor: 'pointer' };
  if (para?.matchMedia?.('(pointer: coarse)')?.matches) Object.assign(styl, { minHeight: '44px', minWidth: '44px' });   // WCAG 2.5.5
  const koumpia = KOUMPIA.map(N => {
    const b = el('button', 'v3-klimaka-k', `1:${N}`);
    b.type = 'button'; b.dataset.klim = String(N); b.title = KEIMENA.koumpiT(N); b.setAttribute('aria-pressed', 'false');
    Object.assign(b.style, styl);
    b.addEventListener('click', () => vale(N), { signal });
    return b;
  });
  grammi.append(keimeno, ...koumpia);
  riza.append(svg, grammi);
  // τα κλικ / η ροδέλα της κλίμακας δεν περνούν στην πλοήγηση του 3D
  for (const t of ['pointerdown', 'wheel', 'click', 'dblclick']) riza.addEventListener(t, e => e.stopPropagation(), { signal });
  goneas.append(riza);

  let xromata = { melani: '#0a2540', fonto: FONTO_KAMVA }, teleytaio = '', k = katastasiKlimakas(null, 0);

  function enimerose() {
    k = katastasiKlimakas(kamera(), H(), { pxAnaMm: pxAnaMm() });
    const r = k.rabdos, kleidi = k.orato ? `${k.endeixi}|${r?.metra}|${r?.px?.toFixed(2)}|${k.patimeno}|${xromata.melani}` : '';
    if (kleidi === teleytaio) return;
    teleytaio = kleidi;
    riza.hidden = !k.orato; riza.style.display = k.orato ? 'flex' : 'none';
    if (!k.orato) return;
    keimeno.textContent = k.endeixi;
    if (r) {
      svg.setAttribute('width', String(Math.ceil(r.px + 16)));
      svg.innerHTML = svgRabdou(r, { xroma: xromata.melani, fonto: xromata.fonto });
      svg.setAttribute('aria-label', KEIMENA.rabdos(r.etiketa));
    }
    for (const b of koumpia) {
      const p = +b.dataset.klim === k.patimeno;
      b.setAttribute('aria-pressed', String(p));
      Object.assign(b.style, ENDYMA_KOUMPIOU[p ? 'patimeno' : 'kanoniko']);
    }
  }
  ctx.metaSxediasi?.push(enimerose);

  /** Ζουμ ακριβώς στο 1:N (ομαλά, γύρω από τον στόχο). false αν δεν γίνεται (όχι κύρια ορθογραφική όψη). */
  function vale(N) {
    const kam = kamera(), ypsos = ypsosGia(N, H(), pxAnaMm() || PX_ANA_MM_CSS), pl = ctx.ploigisi?.api;
    if (!katastasiKlimakas(kam, H()).orato || !ypsos || !kam?.thesi || !kam?.stoxos || typeof pl?.orise !== 'function') return false;
    pl.orise({ thesi: kam.thesi, stoxos: kam.stoxos, ypsos });
    ctx.zitaSxediasi?.();
    return true;
  }

  /** Χρώματα του θέματος: η ράβδος και το κείμενο στο μελάνι, το φόντο του ΠΛΑΙΣΙΟΥ στο φόντο· τα κουμπιά δεν αλλάζουν. */
  function thema(x) {
    if (x?.melani) xromata = { melani: x.melani, fonto: x.fonto || FONTO_KAMVA };
    riza.style.color = xromata.melani;
    riza.style.background = `color-mix(in srgb, ${xromata.fonto} 90%, transparent)`;
    teleytaio = '';
    enimerose();
  }

  function katastrofi() {
    const i = ctx.metaSxediasi?.indexOf(enimerose);
    if (i >= 0) ctx.metaSxediasi.splice(i, 1);
    riza.remove();
  }
  signal?.addEventListener('abort', katastrofi, { once: true });

  return { katastrofi, thema, api: { katastasi: () => ({ ...k }), vale } };
}
