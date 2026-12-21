// ΚΑΤ-ΕΡΓ-01 (Γιώργος 21/12/2026): ΘΕΜΑΤΑ στην κάτοψη 2D. Ίδια θέματα, ίδια βάση, ίδιο πάνελ με το 3D (Κ-099: μία πηγή):
// όπως στο BIMcollab / ACC Issues / Revizto, μια καρφίτσα φαίνεται σε όποια όψη δείχνει το σημείο της. Καθαρή λογική, χωρίς DOM.
//   · θέμα καρφωμένο στην κάτοψη (katopsi = {x, y, orofos}, themata_bcf.egkyroSimeioKatopsis): η καρφίτσα στο σημείο του·
//   · θέμα από το 3D: στο κέντρο του αποτυπώματος των στοιχείων του (syndesi_opseon), ΜΟΝΟ αν η σελίδα το βρει (θέσηΣτοιχείων)·
//     αλλιώς καμία καρφίτσα (ποτέ μαντεψιά, όπως το karfitses.js).
// ΘΕΜ-BCF: φίλτρο κατάστασης ΙΔΙΟ με το 3D (filtro_thematon.js: τα «Κλειστό» κρυφά από προεπιλογή)· η «Προς έλεγχο» έχει
// σκούρο διακεκομμένο δαχτυλίδι (περιμένει επαλήθευση).
// Χρώμα και γράμμα κατάστασης ΙΔΙΑ με τις καρφίτσες του 3D (karfitses.js)· το χρώμα δεν είναι η μόνη ένδειξη (WCAG 1.4.1).
import { egkyroSimeioKatopsis } from './themata_bcf.js';
import { XROMATA_KATASTASIS, GRAMMA_KATASTASIS, KEIMENO_KATASTASIS } from './karfitses.js';
import { apotypoma, enosiKoution } from './syndesi_opseon.js';
import { filtroThematon, PROS_ELEGXO } from './filtro_thematon.js';

const themaTou = x => (x?.thema && typeof x.thema === 'object' ? x.thema : x);
const xml = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const f3 = v => +(+v).toFixed(4) + 0;

/** Κέντρο στην κάτοψη ({x, y} σε μ.) του αποτυπώματος πολλών κουτιών bb του 3D, ή null. */
export function kentroKoution(bbs) {
  const r = apotypoma(enosiKoution(bbs));
  return r ? { x: (r.x0 + r.x1) / 2, y: (r.y0 + r.y1) / 2 } : null;
}

/**
 * Καρφίτσες της κάτοψης για έναν όροφο: [{guid, titlos, katastasi, xroma, keimeno, gramma, x, y, apo, thema}].
 * apo = 'katopsi' (σημείο του θέματος) ή 'stoixeia' (από τα στοιχεία 3D). thesiStoixeion(θέμα 3D) → {x, y, orofos} | null.
 * katastaseis = οι καταστάσεις που φαίνονται (προεπιλογή: το κοινό φίλτρο της σελίδας, χωρίς τα «Κλειστό»).
 */
export function karfitsesKatopsis(themata, orofos, { thesiStoixeion = null, katastaseis = filtroThematon.orates() } = {}) {
  const f = orofos == null ? null : String(orofos), ap = [];
  for (const x of themata || []) {
    const t = themaTou(x);
    if (!t || typeof t.guid !== 'string' || !(t.katastasi in XROMATA_KATASTASIS)) continue;
    if (katastaseis && !katastaseis.includes(t.katastasi)) continue;
    let s = x && x.katopsi != null ? egkyroSimeioKatopsis(x.katopsi) : null, apo = 'katopsi';
    if (!s && typeof thesiStoixeion === 'function') {
      try { const q = thesiStoixeion(x); s = q && Number.isFinite(q.x) && Number.isFinite(q.y) ? { x: q.x, y: q.y, orofos: String(q.orofos) } : null; } catch { s = null; }
      apo = 'stoixeia';
    }
    if (!s || s.orofos !== f) continue;
    ap.push({ guid: t.guid, titlos: t.titlos || '', katastasi: t.katastasi, xroma: XROMATA_KATASTASIS[t.katastasi], keimeno: KEIMENO_KATASTASIS[t.katastasi],
      gramma: GRAMMA_KATASTASIS[t.katastasi], x: s.x, y: s.y, apo, thema: x });
  }
  return ap;
}

/**
 * Οι καρφίτσες σε SVG της κάτοψης. k = μ. ανά px της οθόνης (σταθερό μέγεθος ~22 px, όπως στο 3D). Κάθε καρφίτσα είναι κουμπί
 * (role, tabindex, aria-label «Θέμα: τίτλος · κατάσταση»)· η μύτη της ακουμπά στο σημείο. Η κλίμακα ζει σε data-k2s, ώστε η
 * σελίδα να την αλλάζει στο ζουμ χωρίς να ξαναγράφει τίποτα.
 */
export function svgKarfitson(karfitses, k) {
  if (!(k > 0)) return '';
  return (karfitses || []).map(p => `<g class="k2-karfitsa" data-guid="${xml(p.guid)}" role="button" tabindex="0" aria-label="${xml(`Θέμα: ${p.titlos} · ${p.katastasi}`)}" transform="translate(${f3(p.x)} ${f3(-p.y)})">`
    + `<g data-k2s="1" transform="scale(${f3(k)})"><path d="M0 0L-6 -12A11 11 0 1 1 6 -12Z" fill="${p.xroma}" stroke="#ffffff" stroke-width="2"/>`
    + (p.katastasi === PROS_ELEGXO ? '<circle class="k2-elegxos" cx="0" cy="-19" r="14" fill="none" stroke="#1a1a1a" stroke-width="2" stroke-dasharray="4 2"/>' : '')
    + `<text x="0" y="-19" text-anchor="middle" dominant-baseline="central" font-size="11" font-weight="700" fill="${p.keimeno}">${xml(p.gramma)}</text>`
    + `<title>${xml(`${p.titlos} · ${p.katastasi}`)}</title></g></g>`).join('');
}
