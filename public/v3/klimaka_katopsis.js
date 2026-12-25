// ΚΑΤ-ΚΛΙΜ (Γιώργος 22/12/2026): η κλίμακα της κάτοψης ακολουθεί το ζουμ, όπως στα μεγάλα CAD:
//  · γραφική κλίμακα (ράβδος σε μέτρα): σωστή σε κάθε οθόνη και σε κάθε εκτύπωση, γιατί μετρά πάνω στο ίδιο σχέδιο
//    (AutoCAD / Revit «graphic scale», ISO 5455 §4: «a graphical scale shall be shown when the drawing may be reproduced»)·
//  · ονομαστική κλίμακα «≈ 1:100»: ο browser δεν ξέρει τις πραγματικές ίντσες της οθόνης· παίρνει το px της CSS
//    (1 in = 96 px, CSS Values and Units §6.2), άρα η ένδειξη είναι «≈» ως ότου γίνει βαθμονόμηση μία φορά ανά οθόνη
//    (όπως το «Calibrate» του Bluebeam / PDF-XChange: μετράς με χάρακα κάτι γνωστού μήκους)·
//  · κούμπωμα στις τυπικές κλίμακες του ISO 5455 (1:50 · 1:100 · 1:200 κ.λπ.), όπως το «Scale» του AutoCAD Viewport.
// Καθαρή λογική, χωρίς DOM: η σελίδα μόνο την καλωδιώνει. Μονάδες: μ. (σχέδιο) ανά px της CSS (οθόνη).

/** ISO 5455:1979, πίνακας 1: κλίμακες σμίκρυνσης (παρονομαστές), μαζί με το 1:1. */
export const ISO_5455 = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000];
/** Τα κουμπιά της κάτοψης (#568, γραμμή ΚΑΤ-ΚΛΙΜ): οι κλίμακες των σχεδίων κτιρίου κατά ISO 5455, από λεπτομέρεια (1:20) ως τοπογραφικό (1:500). */
export const KOUMPIA = [20, 50, 100, 200, 500];
/** px της CSS ανά χιλιοστό, χωρίς βαθμονόμηση (96 / 25,4). Στην εκτύπωση ισχύει ακριβώς. */
export const PX_ANA_MM_CSS = 96 / 25.4;
/**
 * Προεπιλογές της ένδειξης κλίμακας (σχεδιαστικές τιμές).
 * anoxiIso: ως πόσο απέχει η κλίμακα από την τυπική για να δείξει την τυπική αντί για στρογγυλεμένο αριθμό (2 %).
 * megistoPxRabdou: ως πόσα px πιάνει η ράβδος (Google Maps / ArchiCAD: ~100–150 px).
 */
export const PROEPILOGES_KLIMAKAS = Object.freeze({ anoxiIso: 0.02, megistoPxRabdou: 120 });
export const ANOXI_ISO = PROEPILOGES_KLIMAKAS.anoxiIso;
export const MEGISTO_PX_RABDOU = PROEPILOGES_KLIMAKAS.megistoPxRabdou;
const KLEIDI = 'kat-klim:vathmonomisi';

const kalo = x => typeof x === 'number' && Number.isFinite(x) && x > 0;
const kathara = x => Number(x.toPrecision(10));   // όχι 0.30000000000000004
const ellinika = x => String(kathara(x)).replace('.', ',');

/** Παρονομαστής N της κλίμακας 1:N για m μ. ανά px και p px ανά χιλιοστό της οθόνης· null αν δεν βγαίνει. */
export function paronomastis(mAnaPx, pxAnaMm = PX_ANA_MM_CSS) {
  if (!kalo(mAnaPx) || !kalo(pxAnaMm)) return null;
  return mAnaPx * 1000 * pxAnaMm;
}

/** Η πλησιέστερη τυπική κλίμακα, σε λόγο (λογαριθμικά: το όριο 1:100 / 1:200 είναι το 1:141). */
export function kontinoteriIso(N) {
  if (!kalo(N)) return null;
  let kal = ISO_5455[0];
  for (const s of ISO_5455) if (Math.abs(Math.log(N / s)) < Math.abs(Math.log(N / kal))) kal = s;
  return kal;
}

/** Ο αριθμός που δείχνει η ένδειξη: η τυπική κλίμακα αν απέχει ως 2 %, αλλιώς 2 σημαντικά ψηφία (1:97 → 1:97, 1:1234 → 1:1200). */
export function strogylos(N, { anoxiIso = ANOXI_ISO } = {}) {
  if (!kalo(N)) return null;
  const s = kontinoteriIso(N);
  if (Math.abs(N / s - 1) <= anoxiIso) return s;
  return kathara(Number(N.toPrecision(2)));
}

/** Κείμενο της ένδειξης: «≈ 1:100» χωρίς βαθμονόμηση, «1:100» με βαθμονόμηση· σε μεγέθυνση πέρα από το 1:1, «≈ 2:1». */
export function endeixi(mAnaPx, { pxAnaMm = PX_ANA_MM_CSS, vathmonomeni = false, anoxiIso = ANOXI_ISO } = {}) {
  const N = strogylos(paronomastis(mAnaPx, pxAnaMm), { anoxiIso });
  if (N == null) return '';
  const k = N >= 1 ? `1:${N}` : `${ellinika(strogylos(1 / N, { anoxiIso }))}:1`;
  return (vathmonomeni ? '' : '≈ ') + k;
}

/** μ. ανά px για την κλίμακα 1:N. */
export function mAnaPxGia(N, pxAnaMm = PX_ANA_MM_CSS) {
  return kalo(N) && kalo(pxAnaMm) ? N / (1000 * pxAnaMm) : null;
}

/** Συντελεστής του zoomAt (πολλαπλασιάζει το viewBox, άρα και τα μ. ανά px) ώστε η κάτοψη να πάει ακριβώς στο 1:N. */
export function syntelestisGia(N, mAnaPxTora, pxAnaMm = PX_ANA_MM_CSS) {
  const m = mAnaPxGia(N, pxAnaMm);
  return m && kalo(mAnaPxTora) ? m / mAnaPxTora : null;
}

/** Η τρέχουσα κλίμακα είναι η 1:N (στο 0,5 %); για το «πατημένο» κουμπί. */
export function einaiSti(N, mAnaPx, pxAnaMm = PX_ANA_MM_CSS) {
  const t = paronomastis(mAnaPx, pxAnaMm);
  return t != null && kalo(N) && Math.abs(t / N - 1) <= 0.005;
}

/** Μήκος με μονάδα, στα ελληνικά: 50 εκ. · 2 μ. · 1,5 χλμ. */
export function morfiMikous(L) {
  if (!kalo(L)) return '';
  if (L >= 1000) return `${ellinika(L / 1000)} χλμ.`;
  if (L >= 1) return `${ellinika(L)} μ.`;
  if (L >= 0.01) return `${ellinika(L * 100)} εκ.`;
  return `${ellinika(L * 1000)} χιλ.`;
}

/**
 * Γραφική κλίμακα: το μεγαλύτερο «στρογγυλό» μήκος (σειρά 1-2-5, όπως οι χάρακες και τα Google Maps) που χωρά σε maxPx.
 * Επιστρέφει { metra, px, tmimata, etiketa } ή null. Τμήματα: 1 → 2 × 0,5 · 2 → 2 × 1 · 5 → 5 × 1 (εναλλάξ μαύρα / λευκά).
 */
export function rabdos(mAnaPx, maxPx = MEGISTO_PX_RABDOU) {
  if (!kalo(mAnaPx) || !kalo(maxPx)) return null;
  const megisto = mAnaPx * maxPx;
  let e = Math.floor(Math.log10(megisto)), L = null, psifio = 1;
  for (let i = 0; i < 2 && L == null; i++, e--) {
    for (const d of [5, 2, 1]) { const x = kathara(d * 10 ** e); if (x <= megisto * (1 + 1e-9)) { L = x; psifio = d; break; } }
  }
  if (L == null) return null;
  return { metra: L, px: L / mAnaPx, tmimata: psifio === 5 ? 5 : 2, etiketa: morfiMikous(L) };
}

/** SVG της ράβδου (εσωτερικό ενός <svg> πλάτους r.px + 2·perithorio), εναλλάξ γεμάτα / άδεια τμήματα, «0» και μήκος. */
export function svgRabdou(r, { ypsos = 6, perithorio = 8, xroma = '#0a2540', fonto = '#ffffff' } = {}) {
  if (!r || !kalo(r.px)) return '';
  const w = r.px / r.tmimata, y = 14, ak = n => +n.toFixed(2);
  let s = '';
  for (let i = 0; i < r.tmimata; i++) s += `<rect x="${ak(perithorio + i * w)}" y="${y}" width="${ak(w)}" height="${ypsos}" fill="${i % 2 ? fonto : xroma}" stroke="${xroma}" stroke-width="1"/>`;
  const t = (x, k, a) => `<text x="${ak(x)}" y="${y - 3}" text-anchor="${a}" font-size="10" fill="${xroma}">${k}</text>`;
  return s + t(perithorio, '0', 'middle') + t(perithorio + r.px, r.etiketa, 'end');
}

/** Βαθμονόμηση: η ράβδος έχει px της CSS και ο χάρακας έδειξε mm ⇒ px ανά mm της ΑΛΗΘΙΝΗΣ οθόνης· null αν είναι παράλογο. */
export function vathmonomisi(pxRabdou, mmXaraka) {
  if (!kalo(pxRabdou) || !kalo(mmXaraka)) return null;
  const p = pxRabdou / mmXaraka;
  return p >= PX_ANA_MM_CSS / 4 && p <= PX_ANA_MM_CSS * 4 ? p : null;   // οθόνες από ~24 ως ~385 px/in (CSS)
}

/** Μία βαθμονόμηση ανά οθόνη: κλειδί από τις διαστάσεις της οθόνης και την πυκνότητα (άλλη οθόνη / άλλο ζουμ browser = άλλο). */
export function kleidiOthonis(othoni, dpr) {
  const w = othoni && othoni.width, h = othoni && othoni.height;
  return `${w || 0}x${h || 0}@${kathara(kalo(dpr) ? dpr : 1)}`;
}

/** Η αποθηκευμένη βαθμονόμηση της οθόνης (px ανά mm) ή null. apothiki = localStorage ή ό,τι έχει getItem / setItem. */
export function diavaseVathmonomisi(apothiki, kleidi) {
  try {
    const o = JSON.parse((apothiki && apothiki.getItem(KLEIDI)) || '{}');
    const p = o && o[kleidi];
    return kalo(p) && vathmonomisi(p, 1) ? p : null;
  } catch (e) { return null; }
}

/** Γράφει (ή με null σβήνει) τη βαθμονόμηση της οθόνης. true αν γράφτηκε. */
export function grapseVathmonomisi(apothiki, kleidi, pxAnaMm) {
  if (!apothiki) return false;
  try {
    let o = {};
    try { o = JSON.parse(apothiki.getItem(KLEIDI) || '{}') || {}; } catch (e) { o = {}; }
    if (pxAnaMm == null) delete o[kleidi];
    else if (vathmonomisi(pxAnaMm, 1)) o[kleidi] = pxAnaMm;
    else return false;
    apothiki.setItem(KLEIDI, JSON.stringify(o));
    return true;
  } catch (e) { return false; }
}
