// ΜΕΛ-3D, φάση 1: απομόνωση ακινήτου στον viewer v3. Ίδια GLB με τη σελίδα ελέγχων, ΜΟΝΟ ο όροφος του ακινήτου, και
// κουτί τομής (BCF ClippingPlanes) από τους χώρους (IfcSpace) του ακινήτου (Κ-085) + περιθώριο, ώστε να φαίνονται εξώστες,
// κάγκελα και ρολά της πρόσοψης. Όπως το Revit: 3D view με Section Box γύρω από το διαμέρισμα. Καμία δεύτερη γεωμετρία:
// ό,τι φαίνεται είναι το IFC (Κ-099). Η πλάκα οροφής κρύβεται από προεπιλογή (το κουτί σταματά κάτω από αυτήν).
// Άξονες: του 3D (Y πάνω, z = −y του έργου), όπως τα bb του GLB και το v3.tomi.kouti.

/**
 * Σχεδιαστικές τιμές του κουτιού τομής (ΠΑΡ-01): παράμετροι με προεπιλογή. Το koutiAkinitou τις δέχεται μία-μία, το
 * apomonoseAkinito ως `parametroi`· οι παλιές σταθερές (PERITHORIO, KATO …) μένουν ως οι προεπιλογές τους.
 */
export const PROEPILOGES_AKINITOU = Object.freeze({
  perithorio: 1.0,          // μ., γύρω από τους χώρους (οριζόντια)
  kato: 0.5,                // μ., κάτω από τη στάθμη: φαίνεται η πλάκα δαπέδου με το πάχος της
  panoOrofis: 0.05,         // μ., πάνω από την πλάκα οροφής όταν ζητείται
  elaxistoYpsos: 1.0,       // μ., πλάκα με κάτω παρειά κάτω από στάθμη + 1,00 δεν είναι οροφή
  megistoPerithorio: 10,    // μ., πάνω από αυτό το περιθώριο απορρίπτεται (όχι κουτί γύρω από ολόκληρο οικόπεδο)
  epafi: 0.3,               // μ., πόσο κοντά στην όψη αρχίζει ένα στοιχείο κλεισίματος
  megistiProexoxi: 3.0,     // μ., το πολύ τόσο πέρα από την όψη (εξώστης· ποτέ ολόκληρη πλάκα ορόφου)
});
export const PERITHORIO = PROEPILOGES_AKINITOU.perithorio;
export const KATO = PROEPILOGES_AKINITOU.kato;
export const PANO_OROFIS = PROEPILOGES_AKINITOU.panoOrofis;
// ΚΟΥΤΙ-ΑΚΙΝ-01: στοιχεία που κλείνουν τους χώρους προς τα έξω (πλάκα εξώστη, κάγκελο, ρολό). Το κουτί μεγαλώνει
// ώστε να τα περικλείει, ΜΟΝΟ μπροστά από μια όψη των χώρων του ακινήτου (όχι στο πλάι: εκεί είναι ο διπλανός).
// Όριο: η όψη δεν ξέρει αν είναι εξωτερική. Πλάκα ή κάγκελο που ακουμπά εσωτερική όψη (πλατύσκαλο, πλάκα του διπλανού
// μπροστά από κοινό τοίχο) μεγαλώνει κι αυτό το κουτί, ως MEGISTI_PROEXOXI. Η οριστική λύση είναι οι IfcSpace εξωστών
// με IsExternal στο IFC (λωρίδα Α)· τότε η επέκταση μένει μόνο δίχτυ.
export const KLASEIS_KLEISIMATOS = Object.freeze(['IfcSlab', 'IfcRailing', 'IfcShadingDevice']);
export const EPAFI = PROEPILOGES_AKINITOU.epafi;
export const MEGISTI_PROEXOXI = PROEPILOGES_AKINITOU.megistiProexoxi;
// αριθμητικές ανοχές, όχι σχεδιαστικές τιμές:
const ELAXISTI_EPIKALYPSI = 0.02;      // μ., επικάλυψη κατά μήκος της όψης· στο ακριβές όριο = διπλανός
const ANOXI_YPSOUS = 0.01;             // μ., κάτω παρειά ως τόσο κάτω από το πάνω των χώρων = του από πάνω ορόφου (στρογγύλευση GLB)

const bbOk = bb => Array.isArray(bb) && bb.length === 6 && bb.every(Number.isFinite) && bb[0] <= bb[3] && bb[1] <= bb[4] && bb[2] <= bb[5];
// Κλάση IFC ενός στοιχείου: το πεδίο `ifc` (κείμενο ή λίστα), αλλιώς το τμήμα «Ifc…» της διαδρομής `p` του GLB ορόφου
// (π.χ. «ΟΡΟΦΟΣ_2/IfcSlab/ΠΛΑΚΑ_ΔΑΠΕΔΟΥ_2»: τα στοιχεία των ορόφων δεν έχουν `ifc`). Ταιριάζει «IfcSlab» και «IfcSlab.<υποτύπος>».
export const klaseisIfc = f => [
  ...(Array.isArray(f?.ifc) ? f.ifc : [f?.ifc]),
  ...String(f?.p ?? '').split('/').filter(t => /^Ifc[A-Za-z]/.test(t)),
].filter(k => typeof k === 'string' && k !== '');
export const einaiKlasi = (f, k) => klaseisIfc(f).some(c => c === k || c.startsWith(`${k}.`));
const ifc = einaiKlasi;
const temnetaiOrizontia = (a, b) => a[0] <= b[3] && b[0] <= a[3] && a[2] <= b[5] && b[2] <= a[5];

/** Οι δείκτες των χώρων (IfcSpace με bb) του ακινήτου· το ποιος χώρος ανήκει σε ποιο ακίνητο το λέει ο καλών (πεδίο του GLB, Κ-085). */
export function xoroiAkinitou(feats, einaiTouAkinitou) {
  if (!Array.isArray(feats) || typeof einaiTouAkinitou !== 'function') return [];
  const ap = [];
  feats.forEach((f, i) => { if (ifc(f, 'IfcSpace') && bbOk(f.bb) && einaiTouAkinitou(f)) ap.push(i); });
  return ap;
}

/**
 * Η έκταση e = [minX, minY, minZ, maxX, maxY, maxZ] των χώρων, μεγαλωμένη ώστε να περικλείει τα στοιχεία κλεισίματος
 * (KLASEIS_KLEISIMATOS) του ορόφου (κάτω παρειά μέσα στο [kato, pano)· όχι του από πάνω ορόφου) που αρχίζουν σε απόσταση ≤ EPAFI από μια όψη της και βρίσκονται ΜΠΡΟΣΤΑ
 * της (επικαλύπτουν την όψη κατά μήκος). Μεγαλώνει μόνο κάθετα στην όψη και ως MEGISTI_PROEXOXI. Η πλάκα του ορόφου
 * (που περιέχει τους χώρους) και τα στοιχεία στο πλάι (του διπλανού) δεν μετράνε. Το ποιος χώρος ανήκει στο ακίνητο
 * το λέει μόνο το IFC (xoroiAkinitou)· εδώ αποφασίζεται μόνο πόσο φαίνεται μπροστά από τις όψεις του (Section Box).
 */
export function proektasiKleisimaton(feats, e, kato, pano, { epafi = EPAFI, megistiProexoxi = MEGISTI_PROEXOXI } = {}) {
  const kleis = (Array.isArray(feats) ? feats : [])
    .filter(f => bbOk(f?.bb) && KLASEIS_KLEISIMATOS.some(k => ifc(f, k)) && f.bb[1] >= kato && f.bb[1] < pano - ANOXI_YPSOUS).map(f => f.bb);
  // Δύο περάσματα: πρώτα ό,τι ακουμπά την όψη (πλάκα εξώστη), μετά ό,τι ακουμπά αυτό (κάγκελο στην άκρη της πλάκας).
  // Το όριο MEGISTI_PROEXOXI μετρά πάντα από τις όψεις των χώρων (e).
  let t = e.slice();
  for (let perasma = 0; perasma < 2; perasma++) {
    const n = t.slice();
    for (const g of kleis) {
      for (const [a, b] of [[0, 2], [2, 0]]) {
        if (Math.min(g[b + 3], e[b + 3]) - Math.max(g[b], e[b]) <= ELAXISTI_EPIKALYPSI) continue;   // στο πλάι
        if (Math.abs(g[a] - t[a + 3]) <= epafi && g[a + 3] > t[a + 3]) n[a + 3] = Math.max(n[a + 3], Math.min(g[a + 3], e[a + 3] + megistiProexoxi));
        if (Math.abs(g[a + 3] - t[a]) <= epafi && g[a] < t[a]) n[a] = Math.min(n[a], Math.max(g[a], e[a] - megistiProexoxi));
      }
    }
    t = n;
  }
  return t;
}

/**
 * Κουτί τομής γύρω από το ακίνητο: {min, max} σε άξονες του 3D, ή null αν δεν γίνεται (χωρίς χώρο, χωρίς στάθμη, άκυρο περιθώριο).
 * Οι δείκτες `xoroi` δείχνουν στο `xoroiFeats` (προεπιλογή: τα ίδια feats)· οι χώροι του μοντέλου ζουν στο χωριστό GLB
 * χώρων (index.xoroi), ενώ οι πλάκες στο GLB του ορόφου.
 * - Οριζόντια: η ένωση των bb των χώρων, μαζί με τα στοιχεία κλεισίματος μπροστά από τις όψεις τους (proektasiKleisimaton),
 *   ± perithorio. Οι χώροι = όλοι του ακινήτου, εσωτερικοί και εξωτερικοί (mesa_akinito.einaiXorosTouAkinitou).
 * - Κάτω: στάθμη − KATO (η πλάκα δαπέδου φαίνεται με το πάχος της).
 * - Πάνω, orofi = false (προεπιλογή): η κάτω παρειά της χαμηλότερης πλάκας (IfcSlab) πάνω από τους χώρους, όπως στο IFC·
 *   χωρίς πλάκα, η επόμενη στάθμη ή το πάνω των χώρων. orofi = true: πάνω από την πλάκα οροφής (+PANO_OROFIS).
 */
export function koutiAkinitou({ feats, xoroi, xoroiFeats = feats, stathmi, epomeniStathmi = null, perithorio = PERITHORIO, orofi = false,
  kato: katoApoStathmi = KATO, panoOrofis = PANO_OROFIS, elaxistoYpsos = PROEPILOGES_AKINITOU.elaxistoYpsos,
  megistoPerithorio = PROEPILOGES_AKINITOU.megistoPerithorio, epafi = EPAFI, megistiProexoxi = MEGISTI_PROEXOXI } = {}) {
  if (!Array.isArray(feats) || !Array.isArray(xoroiFeats) || !Array.isArray(xoroi) || !xoroi.length || !Number.isFinite(stathmi)) return null;
  if (!Number.isFinite(perithorio) || perithorio < 0 || perithorio > megistoPerithorio) return null;
  if (epomeniStathmi != null && !(Number.isFinite(epomeniStathmi) && epomeniStathmi > stathmi)) return null;
  const bbs = xoroi.map(i => xoroiFeats[i]);
  if (!bbs.every(f => ifc(f, 'IfcSpace') && bbOk(f.bb))) return null;
  const e = [0, 1, 2].map(k => Math.min(...bbs.map(f => f.bb[k]))).concat([3, 4, 5].map(k => Math.max(...bbs.map(f => f.bb[k]))));
  const plakes = feats.filter(f => ifc(f, 'IfcSlab') && bbOk(f.bb) && f.bb[1] >= stathmi + elaxistoYpsos && temnetaiOrizontia(f.bb, e));
  let pano;
  if (orofi) pano = Math.max(e[4], epomeniStathmi ?? -Infinity, ...plakes.map(f => f.bb[4])) + panoOrofis;
  else pano = plakes.length ? Math.min(...plakes.map(f => f.bb[1])) : (epomeniStathmi ?? e[4]);
  const kato = Math.min(stathmi, e[1]) - katoApoStathmi;
  if (!(pano > kato)) return null;
  const o = proektasiKleisimaton(feats, e, kato, e[4], { epafi, megistiProexoxi });
  const k = v => v + 0;   // ποτέ «−0» (η τομή γίνεται JSON σε όψη / BCF)
  return { min: [o[0] - perithorio, kato, o[2] - perithorio].map(k), max: [o[3] + perithorio, pano, o[5] + perithorio].map(k) };
}

/**
 * Απομόνωση στον v3 (μόνο μέσω του δημόσιου API): ο όροφος σε λειτουργία «Μόνο» (φορτώνει μόνο αυτόν), χωρίς οριζόντια τομή, με κουτί τομής.
 * Οι χώροι του ακινήτου: πρώτα στα feats του ορόφου, αλλιώς στο `xoroiFeats` (τα feats του GLB χώρων για τον όροφο).
 * epipeda: [{orofos, xoroiFeats}] για ακίνητο σε πολλούς ορόφους (μεζονέτα, ADR-0023): φαίνονται όλοι μαζί, με ένα κουτί =
 * την ένωση των κουτιών τους. Ο `orofos` μένει ο τρέχων του viewer. Χωρίς epipeda: μόνο ο `orofos`.
 * → {ok: true, kouti, xoroi} ή {ok: false, minima}. Τίποτα δεν αλλάζει στην τομή αν αποτύχει.
 */
export async function apomonoseAkinito(v3, { orofos, einaiTouAkinitou, xoroiFeats = null, epipeda = null, perithorio = PERITHORIO, orofi = false, parametroi = {} } = {}) {
  const orofoi = v3?.euretirio?.orofoi || [];
  const lista = epipeda?.length ? epipeda : [{ orofos, xoroiFeats }];
  const agnostos = [orofos, ...lista.map(e => e.orofos)].find(id => !orofoi.some(o => String(o.id) === String(id)));
  if (agnostos !== undefined) return { ok: false, minima: `Δεν υπάρχει όροφος ${agnostos} στο ευρετήριο.` };
  v3.mazi?.(lista.length > 1 ? lista.map(e => e.orofos) : []);
  await v3.orofos(orofoi.find(o => String(o.id) === String(orofos)).id, 'one');
  const koutia = [];
  let xoroi = 0;
  for (const e of lista) {
    const a = koutiOrofou(v3, orofoi, e, { einaiTouAkinitou, perithorio, orofi, parametroi });
    if (!a.ok) return a;
    koutia.push(a.kouti); xoroi += a.xoroi;
  }
  const kouti = {
    min: [0, 1, 2].map(k => Math.min(...koutia.map(b => b.min[k]))),
    max: [0, 1, 2].map(k => Math.max(...koutia.map(b => b.max[k]))),
  };
  v3.tomi.orizontia(false);   // η οριζόντια +1,00 θα έκοβε το διαμέρισμα: μένει μόνο το κουτί
  v3.tomi.kouti(true, kouti);
  return { ok: true, kouti, xoroi };
}

/** Το κουτί του ακινήτου σε έναν φορτωμένο όροφο. → {ok: true, kouti, xoroi} ή {ok: false, minima} */
function koutiOrofou(v3, orofoi, { orofos, xoroiFeats = null }, { einaiTouAkinitou, perithorio, orofi, parametroi }) {
  const i = orofoi.findIndex(o => String(o.id) === String(orofos));
  const fo = orofoi[i], stathmi = fo.stathmes?.L ?? (fo.stathmes?.tomi != null ? fo.stathmes.tomi - 1 : fo.bbox?.[1]);
  const ep = orofoi.slice(i + 1).map(o => o.stathmes?.L).find(Number.isFinite) ?? null;
  const feats = v3.stoixeia(fo.id) ?? [];
  let pigi = feats, xoroi = xoroiAkinitou(feats, einaiTouAkinitou);
  if (!xoroi.length && Array.isArray(xoroiFeats)) { pigi = xoroiFeats; xoroi = xoroiAkinitou(xoroiFeats, einaiTouAkinitou); }
  if (!xoroi.length) return { ok: false, minima: 'Το μοντέλο του ορόφου δεν έχει χώρους (IfcSpace) του ακινήτου.' };
  const kouti = koutiAkinitou({ ...parametroi, feats, xoroi, xoroiFeats: pigi, stathmi, epomeniStathmi: ep !== null && ep > stathmi ? ep : null, perithorio, orofi });
  if (!kouti) return { ok: false, minima: 'Δεν βγαίνει κουτί τομής από τους χώρους του ακινήτου.' };
  return { ok: true, kouti, xoroi: xoroi.length };
}
