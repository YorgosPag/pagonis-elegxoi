// ΚΑΤ-HOVER-01 (#263): φωτισμός στο πέρασμα (pre-highlight) του στοιχείου του μοντέλου κάτω από τον δείκτη, ΣΤΗΝ ΚΑΤΟΨΗ,
// όπως στο 3D (perasma.js, ΕΠΙΛ-01) και στο Revit: απαλό χρώμα πριν από το κλικ, ετικέτα «όνομα · κατηγορία · όροφος».
//   · Ίδιο χρώμα με το 3D (XROMA_PERASMATOS του ylika.js, #38b6ff) και άλλο από την επιλογή (ροζ αποτύπωμα k2-epilogi3d).
//   · Ίδια ετικέτα με το 3D: κοινό στυλ (ypodeixi.js), ίδιο κείμενο (keimenoPerasmatos, logiki.js), μετά από INFO_MS ακινησίας.
//   · Στη διάταξη «δίπλα» (κάτοψη + 3D) φωτίζεται ΚΑΙ το ίδιο στοιχείο στο 3D (fotise3d → v3.perasma.fotise, κανάλι perasma).
//   · Το πολύ ένα ερώτημα ανά PERASMA_MS (anamoniAktinas, logiki.js)· κανένα ξαναζωγράφισμα της κάτοψης: αλλάζει μόνο το
//     περιεχόμενο μιας μικρής ομάδας <g> και μόνο όταν αλλάζει το στοιχείο κάτω από τον δείκτη.
//   · Ποτέ στο σύρσιμο / τσίμπημα / αφή, όσο δουλεύει εργαλείο (energo() = false) ή πάνω σε καρφίτσα· σβήνει με Esc,
//     ροδέλα, pointerdown, έξοδο από την κάτοψη (WCAG 2.1 §1.4.13). Το κλικ και η πολλαπλή επιλογή (#231) δεν αλλάζουν:
//     ο ελεγκτής δεν ακούει click και δεν σταματά κανένα συμβάν.
// Χωρίς three.js: μόνο logiki.js, apotypoma_3d.js, ypodeixi.js (καθαρό, με τεστ στο node).
import { PERASMA_MS, anamoniAktinas, keimenoPerasmatos } from './logiki.js';
import { trigonaStoixeion, apotypomaStoixeiou, svgApotypomaton } from './apotypoma_3d.js';
import { ypodeixi as neaYpodeixi } from './ypodeixi.js';
import { proepisimansi } from './proepisimansi.js';

/** Το χρώμα του περάσματος: ΙΔΙΟ με το XROMA_PERASMATOS του 3D (ylika.js· το τεστ ελέγχει ότι ταυτίζονται). */
export const XROMA_PERASMATOS_KATOPSIS = '#38b6ff';
/** Ακινησία πριν από την ετικέτα: ΙΔΙΑ με το INFO_MS του 3D (perasma.js· το τεστ ελέγχει ότι ταυτίζονται). */
export const INFO_MS = 400;
/** Πόσα αποτυπώματα κρατιούνται (κλειδί όροφος#id): ξαναπέρασμα πάνω από το ίδιο στοιχείο χωρίς νέο υπολογισμό. */
export const ORIO_MNIMIS = 64;
export const KLASI_PERASMATOS = 'k2-perasma';
const SVGNS = 'http://www.w3.org/2000/svg';
const ID_STYL = 'v3-perasma-katopsis-styl';

/** Γέμισμα 35 % (όσο η μίξη του χρώματος στο 3D) και περίγραμμα 2px· ποτέ δεν πιάνει τον δείκτη. */
export const CSS_PERASMATOS = `.${KLASI_PERASMATOS}{pointer-events:none}`
  + `.${KLASI_PERASMATOS}-g{fill:${XROMA_PERASMATOS_KATOPSIS};fill-opacity:.35;stroke:none}`
  + `.${KLASI_PERASMATOS}-a{fill:none;stroke:${XROMA_PERASMATOS_KATOPSIS};stroke-width:2;stroke-linecap:round;vector-effect:non-scaling-stroke}`;

/** Βάζει το στυλ μία φορά ανά έγγραφο. */
export function valeStylPerasmatos(doc) {
  if (!doc?.createElement || (doc.head || doc.body)?.querySelector?.(`style#${ID_STYL}`)) return;
  const s = doc.createElement('style');
  s.id = ID_STYL; s.textContent = CSS_PERASMATOS;
  (doc.head || doc.body)?.append?.(s);
}

/** «5#123»: κλειδί στοιχείου {orofos, id}· '' χωρίς στοιχείο. */
export const kleidiPerasmatos = k => (k && k.id != null ? `${k.orofos}#${k.id}` : '');

/** Το αποτύπωμα ενός στοιχείου στην κάτοψη (apotypoma_3d.js: γεωμετρία → κυρτό → κουτί) ή null. */
export function apotypomaPerasmatos(plegmata, stoixeia, id) {
  if (id == null) return null;
  const tr = trigonaStoixeion(plegmata, [id]);
  return apotypomaStoixeiou(tr.get(Number(id)), stoixeia?.[id]?.bb || null);
}

/** Τα δύο path του περάσματος (γέμισμα + περίγραμμα) ή '' αν δεν υπάρχει αποτύπωμα. */
export function svgPerasmatos(apotypoma) {
  if (!apotypoma) return '';
  const d = svgApotypomaton([apotypoma]);
  if (!d.gemisma && !d.akmes) return '';
  return `<path class="${KLASI_PERASMATOS}-g" d="${d.gemisma}"/><path class="${KLASI_PERASMATOS}-a" d="${d.akmes}"/>`;
}

/**
 * Ο ελεγκτής του περάσματος στην κάτοψη. Επιλογές:
 *   svg          το <svg> της κάτοψης (ακούει pointermove / pointerleave / pointerdown / wheel)
 *   prin         ομάδα πριν από την οποία μπαίνει η ομάδα του περάσματος (π.χ. gk2e, ώστε η επιλογή να ζωγραφίζεται από πάνω)
 *   simeio       (clientX, clientY) → [x, y] σε μέτρα της κάτοψης
 *   orofos       () → ο όροφος της κάτοψης
 *   energo       () → true όταν επιτρέπεται πέρασμα (διάταξη «δίπλα», κανένα εργαλείο, κανένα τσίμπημα)
 *   vres         (x, y, orofos) → {orofos, id} | null  (v3.epilogi.stinKatopsi: δεν αλλάζει την επιλογή)
 *   stoixeia     (orofos) → τα χαρακτηριστικά του ορόφου (feats: kod, n, ly, bb)
 *   plegmata     (orofos) → τα πλέγματα του ορόφου (για το αποτύπωμα)
 *   onomaOrofou  (orofos) → «5ος»
 *   fotise3d     ({orofos, id} | null) → φωτισμός του ίδιου στοιχείου στο 3D (v3.perasma.fotise)
 *   ypodeixi     έτοιμη ετικέτα (ypodeixi.js)· αλλιώς φτιάχνεται μία
 *   kato         επιλογέας ετικέτας που ήδη δείχνεται (π.χ. της περιοχής): η δική μας μπαίνει από κάτω της
 *   agnoise      επιλογέας στόχων χωρίς πέρασμα (προεπιλογή: οι καρφίτσες θεμάτων)
 *   xronos       {setTimeout, clearTimeout, tora} (για τα τεστ)
 * → {kinisi(e), fyge(), svise(), trexon(), katastrofi()} ή null χωρίς svg.
 */
export function perasmaKatopsis(o = {}) {
  const { svg } = o, egg = svg?.ownerDocument;
  if (!svg || !egg) return null;
  const xr = {
    setTimeout: (f, ms) => setTimeout(f, ms),
    clearTimeout: t => clearTimeout(t),
    tora: () => (typeof performance !== 'undefined' ? performance.now() : Date.now()),
    ...o.xronos,
  };
  const agnoise = o.agnoise ?? '.k2-karfitsa';
  valeStylPerasmatos(egg);
  const g = egg.createElementNS ? egg.createElementNS(SVGNS, 'g') : egg.createElement('g');
  g.setAttribute('class', KLASI_PERASMATOS);
  g.setAttribute('aria-hidden', 'true');
  if (o.prin?.parentNode) o.prin.parentNode.insertBefore(g, o.prin); else svg.append(g);
  const dikiYpodeixi = !o.ypodeixi;
  const Y = o.ypodeixi || neaYpodeixi(egg, { klaseis: 'ypodeixi-stoixeiou-katopsis' });

  // ΣΕΛ-ΔΙΑΤ (#679): το 3D φωτίζεται με την ΚΟΙΝΗ λογική προ-επισήμανσης (ίδια με το δέντρο και τους πίνακες)
  const proep3d = proepisimansi({ fotise: s => o.fotise3d?.(s) });
  const mnimi = new Map();
  let trexon = null, kleidi = '', thesi = null, teleytaia = -Infinity, anamoni = null, info = null;
  const katharise = t => { if (t != null) xr.clearTimeout(t); return null; };

  function svgGia(k, kl) {
    if (mnimi.has(kl)) return mnimi.get(kl);
    let ap = null;
    try { ap = apotypomaPerasmatos(o.plegmata?.(k.orofos), o.stoixeia?.(k.orofos), k.id); } catch { ap = null; }
    const s = svgPerasmatos(ap);
    if (ap?.pigi === 'geometria') {          // το κουτί / κυρτό = προσωρινό (π.χ. πλέγματα που δεν φόρτωσαν ακόμα): όχι στη μνήμη
      if (mnimi.size >= ORIO_MNIMIS) mnimi.delete(mnimi.keys().next().value);
      mnimi.set(kl, s);
    }
    return s;
  }

  /** Αλλάζει το φωτισμένο στοιχείο· true αν άλλαξε. Μόνο εδώ αγγίζεται το DOM και το 3D. */
  function fotise(k) {
    const kl = kleidiPerasmatos(k);
    if (kl === kleidi) return false;
    kleidi = kl; trexon = k ? { orofos: k.orofos, id: k.id } : null;
    g.innerHTML = trexon ? svgGia(trexon, kl) : '';
    try { if (trexon) proep3d.perase(trexon); else proep3d.fyge(); } catch { /* το 3D δεν χαλά την κάτοψη */ }
    return true;
  }

  function deixeInfo() {
    info = null;
    if (!trexon || !thesi || !Y) return;
    let f = null;
    try { f = o.stoixeia?.(trexon.orofos)?.[trexon.id]; } catch { f = null; }
    const keimeno = keimenoPerasmatos(f, o.onomaOrofou?.(trexon.orofos) || trexon.orofos);
    const pano = o.kato ? egg.querySelector?.(o.kato) : null;
    const dy = pano && !pano.hidden ? (pano.getBoundingClientRect?.().height || 0) + 22 : 18;
    Y.deixe(keimeno, thesi.x, thesi.y, { dy });
  }

  function rotise() {
    anamoni = null;
    if (!thesi) return;
    teleytaia = xr.tora();
    let k = null;
    try {
      const p = o.simeio(thesi.x, thesi.y);
      k = p ? o.vres(p[0], p[1], o.orofos?.()) : null;
    } catch { k = null; }
    if (fotise(k)) Y?.krypse();
    if (trexon) { info = katharise(info); info = xr.setTimeout(deixeInfo, INFO_MS); }
  }

  function svise() {
    thesi = null;
    anamoni = katharise(anamoni); info = katharise(info);
    Y?.krypse();
    fotise(null);
  }

  function kinisi(e) {
    let nai = false;
    try { nai = o.energo ? !!o.energo() : true; } catch { nai = false; }
    const stoxos = e?.target?.closest && agnoise ? e.target.closest(agnoise) : null;
    if (!nai || !e || e.buttons || e.pointerType === 'touch' || stoxos) { svise(); return; }
    thesi = { x: e.clientX, y: e.clientY };
    Y?.krypse();                                   // η ετικέτα ξαναβγαίνει μετά από INFO_MS ακινησίας
    info = katharise(info);
    if (trexon) info = xr.setTimeout(deixeInfo, INFO_MS);
    if (anamoni == null) anamoni = xr.setTimeout(rotise, anamoniAktinas(xr.tora(), teleytaia, PERASMA_MS));
  }

  const ac = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const opt = ac ? { signal: ac.signal, passive: true } : { passive: true };
  const off = [];
  const akoue = (st, tipos, f) => { st?.addEventListener?.(tipos, f, opt); off.push(() => st?.removeEventListener?.(tipos, f, opt)); };
  akoue(svg, 'pointermove', kinisi);
  akoue(svg, 'pointerleave', svise);
  akoue(svg, 'pointerdown', svise);
  akoue(svg, 'wheel', svise);
  akoue(egg, 'keydown', e => { if (e?.key === 'Escape') svise(); });

  return {
    kinisi,
    fyge: svise,
    svise,
    /** {orofos, id} του φωτισμένου στοιχείου ή null. */
    trexon: () => (trexon ? { ...trexon } : null),
    katastrofi() {
      svise();
      ac?.abort(); off.forEach(f => f());
      g.remove?.();
      if (dikiYpodeixi) Y?.katastrofi?.();
      mnimi.clear();
    },
  };
}
