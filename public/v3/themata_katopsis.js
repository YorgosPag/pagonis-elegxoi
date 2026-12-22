// ΚΑΤ-ΕΡΓ-01 (Γιώργος 21/12/2026): ΘΕΜΑΤΑ στην κάτοψη 2D. Ίδια θέματα, ίδια βάση, ίδιο πάνελ με το 3D (Κ-099: μία πηγή):
// όπως στο BIMcollab / ACC Issues / Revizto, μια καρφίτσα φαίνεται σε όποια όψη δείχνει το σημείο της. Καθαρή λογική, χωρίς DOM.
//   · θέμα καρφωμένο στην κάτοψη (katopsi = {x, y, orofos}, themata_bcf.egkyroSimeioKatopsis): η καρφίτσα στο σημείο του·
//   · θέμα από το 3D: στο κέντρο του αποτυπώματος των στοιχείων του (syndesi_opseon), ΜΟΝΟ αν η σελίδα το βρει (θέσηΣτοιχείων)·
//     αλλιώς καμία καρφίτσα (ποτέ μαντεψιά, όπως το karfitses.js).
// ΘΕΜ-BCF: φίλτρο κατάστασης ΙΔΙΟ με το 3D (filtro_thematon.js: τα «Κλειστό» κρυφά από προεπιλογή)· η «Προς έλεγχο» έχει
// σκούρο διακεκομμένο δαχτυλίδι (περιμένει επαλήθευση).
// ΘΕΜ-ΠΙΝΕΖΑ (#231): σημείο με δεύτερο άκρο (katopsi.b, «από εδώ ως εκεί») = καρφίτσα στο Α και διακεκομμένη γραμμή ως το Β.
// Χρώμα και γράμμα κατάστασης ΙΔΙΑ με τις καρφίτσες του 3D (karfitses.js)· το χρώμα δεν είναι η μόνη ένδειξη (WCAG 1.4.1).
import { egkyroSimeioKatopsis } from './themata_bcf.js';
import { ADIAFANEIA_KLEISTOU, KLIMAKA_KLEISTOU, XROMATA_KATASTASIS, GRAMMA_KATASTASIS, KEIMENO_KATASTASIS } from './karfitses.js';
import { apotypoma, enosiKoution } from './syndesi_opseon.js';
import { filtroThematon, KLEISTO, PROS_ELEGXO } from './filtro_thematon.js';
import { omadopoiisi, epeigousaKatastasi, etiketaOmadas, AKTINA_OMADAS } from './omades_karfitson.js';
import { oratesKarfitses } from './oratotita_karfitson.js';

const themaTou = x => (x?.thema && typeof x.thema === 'object' ? x.thema : x);
const xml = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const f3 = v => +(+v).toFixed(4) + 0;

/** Κέντρο στην κάτοψη ({x, y} σε μ.) του αποτυπώματος πολλών κουτιών bb του 3D, ή null. */
export function kentroKoution(bbs) {
  const r = apotypoma(enosiKoution(bbs));
  return r ? { x: (r.x0 + r.x1) / 2, y: (r.y0 + r.y1) / 2 } : null;
}

/**
 * Καρφίτσες της κάτοψης για έναν όροφο: [{guid, titlos, katastasi, xroma, keimeno, gramma, x, y, b?, apo, thema}].
 * b = {x, y}: το δεύτερο άκρο του θέματος (μόνο για apo 'katopsi').
 * apo = 'katopsi' (σημείο του θέματος) ή 'stoixeia' (από τα στοιχεία 3D). thesiStoixeion(θέμα 3D) → {x, y, orofos} | null.
 * katastaseis = οι καταστάσεις που φαίνονται (προεπιλογή: το κοινό φίλτρο της σελίδας, χωρίς τα «Κλειστό»).
 * oratotita = {tropos, epilegmeno} (ΘΕΜ-ΚΑΡΦ-ΟΜΑΔΕΣ, oratotitaKarfitson.pare()): «Όλα» / «Μόνο επιλεγμένο» / «Κανένα»· null = όλα.
 */
export function karfitsesKatopsis(themata, orofos, { thesiStoixeion = null, katastaseis = filtroThematon.orates(), oratotita = null } = {}) {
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
      gramma: GRAMMA_KATASTASIS[t.katastasi], x: s.x, y: s.y, ...(apo === 'katopsi' && s.b ? { b: { x: s.b.x, y: s.b.y } } : {}), apo, thema: x });
  }
  return oratotita ? oratesKarfitses(ap, oratotita) : ap;
}

/**
 * Οι καρφίτσες σε SVG της κάτοψης. k = μ. ανά px της οθόνης (σταθερό μέγεθος ~22 px, όπως στο 3D). Κάθε καρφίτσα είναι κουμπί
 * (role, tabindex, aria-label «Θέμα: τίτλος · κατάσταση»)· η μύτη της ακουμπά στο σημείο. Η κλίμακα ζει σε data-k2s, ώστε η
 * σελίδα να την αλλάζει στο ζουμ χωρίς να ξαναγράφει τίποτα. Με b: διακεκομμένη γραμμή Α→Β στο χρώμα της κατάστασης, ΠΙΣΩ από
 * την καρφίτσα, με σταθερό πάχος στην οθόνη (vector-effect) και μικρό κύκλο στο Β.
 * ΘΕΜ-ΚΛΕΙΣΤΑ-01 (#333): «Κλειστό» (φαίνεται μόνο με «Εμφάνιση κλειστών») = αχνή (opacity) και μικρότερη· η μικρότερη κλίμακα
 * είναι ΕΣΩΤΕΡΙΚΗ ομάδα κάτω από το data-k2s, ώστε η σελίδα να ξαναγράφει την κλίμακα του ζουμ χωρίς να τη χάνει.
 */
export function svgKarfitson(karfitses, k) {
  if (!(k > 0)) return '';
  const grammi = p => (p.b && Number.isFinite(p.b.x) && Number.isFinite(p.b.y)
    ? `<line class="k2-grammi" x1="0" y1="0" x2="${f3(p.b.x - p.x)}" y2="${f3(p.y - p.b.y)}" stroke="${p.xroma}" stroke-width="3" stroke-dasharray="8 4" vector-effect="non-scaling-stroke"/>`
      + `<g transform="translate(${f3(p.b.x - p.x)} ${f3(p.y - p.b.y)})"><circle data-k2s="1" transform="scale(${f3(k)})" r="5" fill="${p.xroma}" stroke="#ffffff" stroke-width="2"/></g>`
    : '');
  const kl = p => p.katastasi === KLEISTO;
  return (karfitses || []).map(p => `<g class="k2-karfitsa" data-guid="${xml(p.guid)}" role="button" tabindex="0" aria-label="${xml(`Θέμα: ${p.titlos} · ${p.katastasi}`)}" transform="translate(${f3(p.x)} ${f3(-p.y)})"${kl(p) ? ` data-kleisto="1" opacity="${ADIAFANEIA_KLEISTOU}"` : ''}>`
    + grammi(p)
    + `<g data-k2s="1" transform="scale(${f3(k)})">${kl(p) ? `<g transform="scale(${KLIMAKA_KLEISTOU})">` : ''}<path d="M0 0L-6 -12A11 11 0 1 1 6 -12Z" fill="${p.xroma}" stroke="#ffffff" stroke-width="2"/>`
    + (p.katastasi === PROS_ELEGXO ? '<circle class="k2-elegxos" cx="0" cy="-19" r="14" fill="none" stroke="#1a1a1a" stroke-width="2" stroke-dasharray="4 2"/>' : '')
    + `<text x="0" y="-19" text-anchor="middle" dominant-baseline="central" font-size="11" font-weight="700" fill="${p.keimeno}">${xml(p.gramma)}</text>`
    + `<title>${xml(`${p.titlos} · ${p.katastasi}`)}</title>${kl(p) ? '</g>' : ''}</g></g>`).join('');
}

/** μ.: ομάδα με μικρότερη έκταση στην κάτοψη δεν «ανοίγει» με ζουμ (ίδιο σημείο): data-simpiptoun="1". */
export const ELAXISTI_EKTASI_OMADAS_2D = 0.05;

/**
 * ΘΕΜ-ΚΑΡΦ-ΟΜΑΔΕΣ: όπως το svgKarfitson, αλλά οι καρφίτσες που απέχουν < aktina px στην οθόνη (k = μ. ανά px) γίνονται ΕΝΑΣ
 * κύκλος με τον αριθμό τους, στο χρώμα της πιο επείγουσας κατάστασης (κείμενο με αντίθεση ≥ 4,5:1). Οι μεμονωμένες μένουν
 * ακριβώς όπως στο svgKarfitson (γράμμα, δαχτυλίδι «Προς έλεγχο», αχνά «Κλειστό»). Ο κύκλος είναι κουμπί: class k2-omada,
 * role, tabindex, aria-label «12 θέματα», data-guids (κενό ανάμεσα), data-oria = «x y πλάτος ύψος» σε συντεταγμένες του SVG
 * (όπως το getBBox, για το ergaleiaKatopsis.plaisioEstiasis) και data-simpiptoun="1" όταν όλα είναι στο ίδιο σημείο.
 * Σταθερό μέγεθος στην οθόνη με data-k2s (η σελίδα αλλάζει την κλίμακα στο ζουμ)· οι ομάδες ξαναϋπολογίζονται όταν η σελίδα
 * ξαναζωγραφίζει (με throttle στο ζουμ: omades_karfitson.periorismos).
 */
export function svgKarfitsonOmades(karfitses, k, { aktina = AKTINA_OMADAS } = {}) {
  if (!(k > 0)) return '';
  const l = (karfitses || []).filter(p => Number.isFinite(p?.x) && Number.isFinite(p?.y));
  const omades = omadopoiisi(l.map(p => ({ guid: p.guid, x: p.x / k, y: -p.y / k, p })), { aktina });
  return omades.map(o => {
    if (o.n === 1) return svgKarfitson([o.meli[0].p], k);
    const meli = o.meli.map(m => m.p), kat = epeigousaKatastasi(meli.map(p => p.katastasi)) || 'Ανοιχτό';
    const xs = meli.map(p => p.x), ys = meli.map(p => -p.y);
    const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0;
    const cx = xs.reduce((a, v) => a + v, 0) / meli.length, cy = ys.reduce((a, v) => a + v, 0) / meli.length;
    const et = etiketaOmadas(o.n), simp = Math.hypot(w, h) < ELAXISTI_EKTASI_OMADAS_2D;
    return `<g class="k2-omada" role="button" tabindex="0" aria-label="${xml(et)}" data-guids="${xml(meli.map(p => p.guid).join(' '))}" data-katastasi="${xml(kat)}"`
      + ` data-oria="${f3(x0)} ${f3(y0)} ${f3(w)} ${f3(h)}"${simp ? ' data-simpiptoun="1"' : ''} transform="translate(${f3(cx)} ${f3(cy)})">`
      + `<g data-k2s="1" transform="scale(${f3(k)})"><circle r="14" fill="${XROMATA_KATASTASIS[kat]}" stroke="#ffffff" stroke-width="2"/>`
      + `<text x="0" y="0" text-anchor="middle" dominant-baseline="central" font-size="12" font-weight="700" fill="${KEIMENO_KATASTASIS[kat]}">${o.n}</text>`
      + `<title>${xml(`${et} · εστίαση`)}</title></g></g>`;
  }).join('');
}

/** Το data-oria μιας ομάδας ως κουτί {x, y, width, height} (για το ergaleiaKatopsis.plaisioEstiasis)· null αν είναι άκυρο. */
export function oriaOmadas(dataOria) {
  const [x, y, width, height] = String(dataOria ?? '').trim().split(/\s+/).map(Number);
  return [x, y, width, height].every(Number.isFinite) ? { x, y, width, height } : null;
}
