// ΣΕΛ-ΔΙΑΤ (#679): σταθερό 3D δίπλα στους πίνακες + προ-επισήμανση (pre-highlight) με το ποντίκι ή την εστίαση.
// Πρότυπο: η προ-επισήμανση του Revit / Navisworks: περνάς πάνω από γραμμή → ελαφρύς φωτισμός του στοιχείου στο 3D,
// φεύγεις → σβήνει, κλικ → επιλογή που μένει· κλικ στο 3D → τονίζεται η γραμμή (αμφίδρομα). ΜΙΑ κοινή συνάρτηση
// (`proepisimansi`) για το δέντρο, τους πίνακες και την κάτοψη. Καμία νέα προ-επισήμανση όσο κινείται η κάμερα
// (το ελέγχει και το v3.perasma.fotise). Στην αφή δεν υπάρχει πέρασμα: μόνο το άγγιγμα (κλικ).
// WCAG 2.2: 2.1.1 (πληκτρολόγιο: εστίαση = πέρασμα, Enter / Space = κλικ), 2.4.7 (ορατή εστίαση), 1.4.13 (ό,τι εμφανίζεται
// με το πέρασμα σβήνει με Esc και όταν φύγεις). Διάταξη: CSS `position: sticky` (MDN), όπως οι πίνακες ιδιοτήτων των BIM viewers.
// Δεδομένα μόνο από το IFC (Κ-099): γραμμή ↔ χώροι IfcSpace με `kod` ή ζώνη (`zoni`) ίση με τον κωδικό της γραμμής.
import { einaiXorosTouAkinitou } from './mesa_akinito.js';

/** Ένταση της προ-επισήμανσης όταν φωτίζονται πολλά στοιχεία μαζί (όροφος, διαμέρισμα): ελαφριά, όχι βαριά (perasma.js). */
export const ENTASI_POLLON = 0.5;
export const KLASI_SOMATOS = 'sel-diat';
export const KLASI_PROEP = 'sel-diat-proep';
const ID_STYL = 'sel-diat-styl';

/** Κλειδί στόχου, για να μη στέλνουμε το ίδιο δύο φορές: «όροφος#id» ή «όροφος#id1,id2,…»· '' χωρίς στόχο. */
export function kleidiStoxou(s) {
  if (!s || s.orofos == null) return '';
  const ids = (s.ids ?? (s.id != null ? [s.id] : [])).map(Number).filter(Number.isInteger);
  return ids.length ? `${s.orofos}#${[...new Set(ids)].sort((a, b) => a - b).join(',')}` : '';
}

/**
 * Η κοινή λογική της προ-επισήμανσης. fotise(stoxos | null) → false αν δεν έγινε (π.χ. κινείται η κάμερα).
 * kineitai() → true όσο κινείται η κάμερα. → { perase(stoxos), fyge(), trexon() }.
 */
export function proepisimansi({ fotise, kineitai = () => false } = {}) {
  let trexon = '';
  function fyge() {
    if (!trexon) return false;
    trexon = '';
    fotise?.(null);
    return true;
  }
  function perase(stoxos) {
    const k = kleidiStoxou(stoxos);
    if (!k) return fyge();
    if (k === trexon) return false;
    if (kineitai()) return false;                 // καμία νέα προ-επισήμανση όσο κινείται η κάμερα
    if (fotise?.(stoxos) === false) { fyge(); return false; }
    trexon = k;
    return true;
  }
  return { perase, fyge, trexon: () => trexon };
}

const kodikos = k => (k == null ? '' : String(k).trim());

/** Στόχος μιας γραμμής: ΟΛΟΙ οι χώροι (IfcSpace) του ακινήτου kwd στον όροφο (kod ή zoni) → {orofos, ids} ή null. */
export function stoxosAkinitou(feats, orofos, kwd) {
  if (!Array.isArray(feats) || orofos == null || !kodikos(kwd)) return null;
  const tou = einaiXorosTouAkinitou(kwd), ids = [];
  feats.forEach((f, i) => { if (f && tou(f)) ids.push(i); });
  return ids.length ? { orofos: String(orofos), ids } : null;
}

/** Οι κωδικοί ακινήτου ενός στοιχείου του 3D (kod, μετά ζώνη) για το 3D → γραμμή· [] αν δεν έχει κανέναν. */
export function kodikoiStoixeiou(f) {
  if (!f) return [];
  return [...new Set([kodikos(f.kod), kodikos(f.zoni)].filter(Boolean))];
}

/** Η γραμμή με έναν από τους κωδικούς (σειρά: πρώτα ο kod) ή null. kwdGrammis(tr) → κωδικός της γραμμής. */
export function grammiMeKodiko(grammes, kodikoi, kwdGrammis) {
  for (const k of kodikoi || []) for (const tr of grammes || []) if (kodikos(kwdGrammis(tr)) === k) return tr;
  return null;
}

const CSS_DIATAXIS = `
@media (min-width:981px){
  html.k5 body.${KLASI_SOMATOS}.prov-3d .pw,html.k5 body.${KLASI_SOMATOS}.prov-dipla .pw{height:max(320px,calc(var(--k5h) * .6))}
  body.${KLASI_SOMATOS}.prov-3d #t2card,body.${KLASI_SOMATOS}.prov-dipla #t2card{margin-top:var(--sp-2,8px)!important}
  body.${KLASI_SOMATOS}.prov-3d #t2card .scroll,body.${KLASI_SOMATOS}.prov-dipla #t2card .scroll{max-height:max(160px,calc(var(--k5h,70vh) * .4 - 96px));overflow:auto}
}
@media (max-width:980px){
  body.${KLASI_SOMATOS}.prov-3d .pw,body.${KLASI_SOMATOS}.prov-dipla .pw{position:sticky;top:var(--barh,64px);z-index:3;height:50dvh;background:var(--bg,#fff)}
}
body.${KLASI_SOMATOS} #ftab2 tr:first-child th{position:sticky;top:0;z-index:1;background:var(--card,#fff)}
#ftab2 tr.${KLASI_PROEP} td{background:var(--hover,color-mix(in srgb,var(--sea,#38b6ff) 10%,transparent))}
#ftab2 tr[data-sel-diat]:focus-visible{outline:2px solid var(--focus,#1a73e8);outline-offset:-2px}
`;

/** Βάζει μία φορά το CSS της διάταξης (sticky 3D, πίνακας με δική του κύλιση, κεφαλίδα sticky). */
export function valeStylDiataxis(doc) {
  const riza = doc?.head || doc?.body;
  if (!doc?.createElement || !riza || riza.querySelector?.(`style#${ID_STYL}`)) return;
  const s = doc.createElement('style');
  s.id = ID_STYL; s.textContent = CSS_DIATAXIS;
  riza.append(s);
}

const protiKeli = tr => tr?.cells?.[0]?.textContent ?? '';

/**
 * Σύνδεση ενός πίνακα: πέρασμα ποντικιού (μόνο mouse) ή εστίαση σε γραμμή → elegktis.perase(stoxos(tr)), έξοδος → fyge,
 * Enter / Space σε γραμμή = κλικ, Esc σβήνει την προ-επισήμανση (WCAG 1.4.13). Οι γραμμές με data-r γίνονται εστιάσιμες
 * (tabindex=0) στο prosarmose(), που καλείται μετά από κάθε ξαναχτίσιμο του πίνακα.
 * → { prosarmose(), simane(tr | null), fyge(), lyse() }.
 */
export function deseGrammesPinaka(pinakas, { elegktis, stoxos, grammi = t => t?.closest?.('tr') } = {}) {
  if (!pinakas?.addEventListener || !elegktis || !stoxos) return null;
  let proep = null;
  const deixe = tr => {
    if (proep && proep !== tr) proep.classList?.remove(KLASI_PROEP);
    proep = tr || null;
    proep?.classList?.add(KLASI_PROEP);
  };
  const fyge = () => { elegktis.fyge(); deixe(null); };
  const perase = tr => {
    const s = tr ? stoxos(tr) : null;
    if (!s) { fyge(); return; }
    elegktis.perase(s);
    deixe(elegktis.trexon() === kleidiStoxou(s) ? tr : null);
  };
  const ak = {
    pointerover: e => { if (e.pointerType === 'mouse') perase(grammi(e.target)); },
    pointerleave: e => { if (e.pointerType === 'mouse') fyge(); },
    focusin: e => perase(grammi(e.target)),
    focusout: e => { if (!e.relatedTarget || !pinakas.contains?.(e.relatedTarget)) fyge(); },
    keydown: e => {
      if (e.key === 'Escape') { if (proep) fyge(); return; }
      const tr = e.target?.dataset?.selDiat != null ? e.target : null;
      if (!tr || (e.key !== 'Enter' && e.key !== ' ')) return;
      e.preventDefault?.();
      tr.click?.();
    },
  };
  for (const [t, f] of Object.entries(ak)) pinakas.addEventListener(t, f);
  function prosarmose() {
    for (const tr of pinakas.rows || []) {
      if (tr.dataset?.selDiat != null || tr.dataset?.r == null) continue;
      tr.dataset.selDiat = '';
      tr.tabIndex = 0;
    }
  }
  function simane(tr) {
    for (const r of pinakas.rows || []) if (r !== tr) r.classList?.remove('on');
    if (!tr) return;
    tr.classList?.add('on');
    tr.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  }
  prosarmose();
  return {
    prosarmose, simane, fyge,
    lyse() { fyge(); for (const [t, f] of Object.entries(ak)) pinakas.removeEventListener(t, f); },
  };
}

/**
 * Σύνδεση στη σελίδα ελέγχων (μία κλήση από την πηγή): πίνακας «Δόμηση ανά διαμέρισμα» ↔ 3D.
 * v3: η μηχανή (pyrinas) με perasma.fotise, stoixeia, mesa.vres, on. kwdGrammis(tr): ο κωδικός της γραμμής (εξ ορισμού
 * το κείμενο του πρώτου κελιού). → { elegktis, pinakas, prosarmose() } ή null.
 */
export function syndeseSelida({ egg = globalThis.document, pinakas, v3, kwdGrammis = protiKeli } = {}) {
  if (!egg || !pinakas || !v3) return null;
  valeStylDiataxis(egg);
  egg.body?.classList?.add(KLASI_SOMATOS);
  const elegktis = proepisimansi({ fotise: s => v3.perasma?.fotise?.(s) });
  const stoxos = tr => {
    const kwd = kodikos(kwdGrammis(tr));
    const v = kwd ? v3.mesa?.vres?.(kwd) : null;
    return v ? stoxosAkinitou(v3.stoixeia?.(v.orofos), v.orofos, kwd) : null;
  };
  const P = deseGrammesPinaka(pinakas, { elegktis, stoxos });
  v3.on?.('epilogi', p => {
    const f = p && p.orofos != null && p.id != null ? (v3.stoixeia?.(p.orofos) || [])[p.id] : null;
    const tr = f ? grammiMeKodiko(pinakas.rows, kodikoiStoixeiou(f), kwdGrammis) : null;
    if (tr) P.simane(tr);
  });
  return { elegktis, pinakas: P, prosarmose: () => P.prosarmose() };
}
