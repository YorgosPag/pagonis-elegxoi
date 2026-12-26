// ΣΕΛ-ΔΙΑΤ: σύνδεση της σελίδας ελέγχων με το 3D: πίνακας «Δόμηση ανά διαμέρισμα» ↔ 3D, αμφίδρομα.
// Πρότυπο: η προ-επισήμανση και η επιλογή του Revit / Navisworks / BIMcollab Zoom: περνάς πάνω από γραμμή (ή την εστιάζεις)
// → ελαφρύς φωτισμός των ΟΡΑΤΩΝ στοιχείων του ακινήτου στο 3D (τοίχοι, κουφώματα, πλάκες μέσα στο κουτί των χώρων του,
// αφού οι IfcSpace είναι κρυφοί), φεύγεις → σβήνει, κλικ ή Enter → επιλογή στο 3D που μένει· κλικ στο 3D → τονίζεται η
// γραμμή. Η προ-επισήμανση περνά από το ΚΟΙΝΟ στιγμιότυπο της μηχανής (v3.perasma, proepisimansi.js), το ίδιο με το
// δέντρο και την κάτοψη. Πληκτρολόγιο: roving tabindex (WAI-ARIA APG, grid), βέλη / Home / End, Esc σβήνει (WCAG 2.1.1,
// 1.4.13, 2.4.7). Σταθερό 3D πάνω από τον πίνακα μόνο με το κουμπί (aria-pressed)· χωρίς αυτό η διάταξη δεν αλλάζει.
// Κ-099: οι χώροι και οι κωδικοί από τα IfcSpace του IFC (kod, zoni). Φορτώνεται μόνο μαζί με το 3D (δυναμικό import).
import { kleidiStoxou } from './proepisimansi.js';
import { einaiIfcSpace } from './mesa.js';
import { einaiXorosTouAkinitou, mesaStoKouti as mesaStoKoutiAkinitou } from './mesa_akinito.js';

export const KLASI_SOMATOS = 'sel-diat';           // η σύνδεση είναι ενεργή (μόνο χρώματα γραμμών, καμία αλλαγή διάταξης)
export const KLASI_STATHERO = 'sel-diat-on';       // σταθερό 3D πάνω από τον πίνακα (με το κουμπί)
export const KLASI_PROEP = 'sel-diat-proep';       // γραμμή με προ-επισήμανση
export const KLASI_EPIL = 'sel-diat-epil';         // γραμμή επιλεγμένη από/προς το 3D (δική μας, όχι η .on της σελίδας)
export const PERITHORIO = 0.35;                    // m: ανοχή γύρω από το κουτί του χώρου (τοίχοι στο όριο)
const ID_STYL = 'sel-diat-styl';
const APO = 'pinakas';

const kodikos = k => (k == null ? '' : String(k).trim());
const exeiKouti = f => Array.isArray(f?.bb) && f.bb.length >= 6 && f.bb.every(Number.isFinite);

/** Οι χώροι (IfcSpace) του ακινήτου kwd (kod ή ζώνη) στα feats → δείκτες. */
export function xoroiAkinitou(feats, kwd) {
  if (!Array.isArray(feats) || !kodikos(kwd)) return [];
  const tou = einaiXorosTouAkinitou(kwd), ids = [];
  feats.forEach((f, i) => { if (f && tou(f)) ids.push(i); });
  return ids;
}

/** Η ΜΙΑ mesaStoKouti του mesa_akinito.js, με ανοχή PERITHORIO γύρω από τον χώρο (τοίχοι στο όριο). */
export const mesaStoKouti = (f, B, d = PERITHORIO) => mesaStoKoutiAkinitou(f, B, d);

/**
 * Στόχος μιας γραμμής: τα ΟΡΑΤΑ στοιχεία (όχι IfcSpace) μέσα στα κουτιά των χώρων του ακινήτου (με τη ζώνη του) στον
 * όροφο → {orofos, ids}· αν δεν βρεθεί κανένα, οι ίδιοι οι χώροι. null αν ο κωδικός δεν έχει χώρο.
 */
export function stoxosAkinitou(feats, orofos, kwd) {
  if (orofos == null) return null;
  const xoroi = xoroiAkinitou(feats, kwd);
  if (!xoroi.length) return null;
  const koutia = xoroi.map(i => feats[i]).filter(exeiKouti).map(f => f.bb), ids = [];
  feats.forEach((f, i) => { if (f && !einaiIfcSpace(f) && koutia.some(B => mesaStoKouti(f, B))) ids.push(i); });
  return { orofos: String(orofos), ids: ids.length ? ids : xoroi };
}

/** Οι κωδικοί ακινήτου ενός στοιχείου (kod, μετά ζώνη)· για τοίχο κ.λπ. οι κωδικοί των χώρων που τον περιέχουν. */
export function kodikoiStoixeiou(f, feats = []) {
  if (!f) return [];
  const diko = [kodikos(f.kod), kodikos(f.zoni)].filter(Boolean);
  if (diko.length || einaiIfcSpace(f)) return [...new Set(diko)];
  const l = [];
  for (const x of feats || []) {
    if (x && einaiIfcSpace(x) && exeiKouti(x) && mesaStoKouti(f, x.bb)) l.push(kodikos(x.zoni) || kodikos(x.kod));
  }
  return [...new Set(l.filter(Boolean))];
}

/** Η γραμμή με έναν από τους κωδικούς (σειρά: πρώτα ο πρώτος κωδικός) ή null. kwdGrammis(tr) → κωδικός της γραμμής. */
export function grammiMeKodiko(grammes, kodikoi, kwdGrammis) {
  for (const k of kodikoi || []) for (const tr of grammes || []) if (kodikos(kwdGrammis(tr)) === k) return tr;
  return null;
}

// Μόνο tokens, χωρίς δεκαεξαδικά (ADR-0017). Το sticky ισχύει ΜΟΝΟ με την KLASI_STATHERO (κουμπί).
export const CSS_DIATAXIS = `
.sel-diat-koumpi{display:none;margin:0 0 8px}
body.${KLASI_SOMATOS}.prov-3d .sel-diat-koumpi,body.${KLASI_SOMATOS}.prov-dipla .sel-diat-koumpi{display:inline-flex}
body.${KLASI_STATHERO}.prov-3d .pw,body.${KLASI_STATHERO}.prov-dipla .pw{position:sticky;top:var(--barh, 0px);z-index:3;background:var(--bg);height:max(280px,calc(var(--k5h, 70dvh) * .55))}
@media (max-width:760px){body.${KLASI_STATHERO}.prov-3d .k5-pan,body.${KLASI_STATHERO}.prov-dipla .k5-pan{display:none}}
@media (max-width:700px){
  body.${KLASI_STATHERO}.prov-3d .pw,body.${KLASI_STATHERO}.prov-dipla .pw{top:0;height:50dvh}
  body.${KLASI_STATHERO}.prov-3d #lyp,body.${KLASI_STATHERO}.prov-dipla #lyp,body.${KLASI_STATHERO}.prov-dipla .plate.k2{display:none}
  body.${KLASI_STATHERO}.prov-3d .pw>.plate.v3p,body.${KLASI_STATHERO}.prov-dipla .pw>.plate.v3p{flex:1 1 auto;min-height:0}
}
#ftab2 tr.${KLASI_PROEP} td{background:var(--hover)}
#ftab2 tr.${KLASI_EPIL}{background:var(--hover)}
#ftab2 tr.${KLASI_EPIL}>:first-child{box-shadow:inset 3px 0 0 var(--focus)}
#ftab2 tr[data-sel-diat]:focus-visible{outline:2px solid var(--focus);outline-offset:-2px}
`;

/** Βάζει μία φορά το CSS. */
export function valeStylDiataxis(doc) {
  const riza = doc?.head || doc?.body;
  if (!doc?.createElement || !riza || riza.querySelector?.(`style#${ID_STYL}`)) return null;
  const s = doc.createElement('style');
  s.id = ID_STYL; s.textContent = CSS_DIATAXIS;
  riza.append(s);
  return s;
}

const protiKeli = tr => tr?.cells?.[0]?.textContent ?? '';
const grammesMeR = pinakas => [...(pinakas?.rows || [])].filter(tr => tr?.dataset?.r != null);

/**
 * Σύνδεση ενός πίνακα: πέρασμα ποντικιού (μόνο mouse) ή εστίαση σε γραμμή → elegktis.perase(stoxos(tr)), έξοδος → fyge,
 * Enter / Space = κλικ, βέλη / Home / End = μετακίνηση εστίασης (roving tabindex), Esc σβήνει την προ-επισήμανση.
 * prosarmose() μετά από κάθε ξαναχτίσιμο του πίνακα. → { prosarmose(), simane(tr | null), fyge(), lyse() }.
 */
export function deseGrammesPinaka(pinakas, { elegktis, stoxos, grammi = t => t?.closest?.('tr') } = {}) {
  if (!pinakas?.addEventListener || !elegktis || !stoxos) return null;
  let proep = null, energi = null;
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
  const kane = tr => {                              // roving tabindex: μία γραμμή με tabindex 0, οι άλλες -1
    energi = tr;
    for (const r of grammesMeR(pinakas)) r.tabIndex = r === tr ? 0 : -1;
  };
  const dikiMas = t => (t?.dataset?.selDiat != null ? t : null);
  const ak = {
    pointerover: e => { if (e.pointerType === 'mouse') perase(grammi(e.target)); },
    pointerleave: e => { if (e.pointerType === 'mouse') fyge(); },
    focusin: e => { const tr = dikiMas(grammi(e.target)); if (tr) kane(tr); perase(tr); },
    focusout: e => { if (!e.relatedTarget || !pinakas.contains?.(e.relatedTarget)) fyge(); },
    keydown: e => {
      if (e.key === 'Escape') { if (proep) fyge(); return; }
      const tr = dikiMas(e.target);
      if (!tr) return;
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault?.(); tr.click?.(); return; }
      const l = grammesMeR(pinakas), i = l.indexOf(tr);
      const j = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: l.length - 1 }[e.key];
      if (j == null || !l[j]) return;
      e.preventDefault?.();
      kane(l[j]);
      l[j].focus?.();
    },
  };
  for (const [t, f] of Object.entries(ak)) pinakas.addEventListener(t, f);
  function prosarmose() {
    pinakas.setAttribute?.('role', 'grid');
    const l = grammesMeR(pinakas);
    for (const tr of l) tr.dataset.selDiat = '';
    kane(l.includes(energi) ? energi : l[0] || null);
  }
  function simane(tr) {
    for (const r of pinakas.rows || []) {
      if (r === tr) continue;
      r.classList?.remove(KLASI_EPIL);
      if (r.dataset?.selDiat != null) r.setAttribute?.('aria-selected', 'false');
    }
    if (!tr) return;
    tr.classList?.add(KLASI_EPIL);
    tr.setAttribute?.('aria-selected', 'true');
    tr.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  }
  prosarmose();
  return {
    prosarmose, simane, fyge,
    lyse() { fyge(); simane(null); for (const [t, f] of Object.entries(ak)) pinakas.removeEventListener(t, f); },
  };
}

/**
 * Σύνδεση στη σελίδα ελέγχων (μία κλήση από την πηγή, μετά το φόρτωμα του 3D): πίνακας ↔ 3D.
 * v3: η μηχανή (pyrinas) με perasma.fotise, stoixeia, mesa.vres, epilogi.polla, on. kwdGrammis(tr): ο κωδικός της
 * γραμμής (εξ ορισμού το πρώτο κελί). Το έγγραφο από τον ίδιο τον πίνακα (ownerDocument).
 * → { pinakas, prosarmose(), lyse() } ή null.
 */
export function syndeseSelida({ pinakas, v3, kwdGrammis = protiKeli, egg = pinakas?.ownerDocument } = {}) {
  if (!egg || !pinakas || !v3) return null;
  const styl = valeStylDiataxis(egg);
  egg.body?.classList?.add(KLASI_SOMATOS);
  const elegktis = {                                // το ΚΟΙΝΟ στιγμιότυπο της μηχανής (δέντρο, κάτοψη, πίνακες)
    perase: s => v3.perasma?.fotise?.(s),
    fyge: () => v3.perasma?.fotise?.(null),
    trexon: () => v3.perasma?.proepisimansi?.trexon?.() ?? '',
  };
  const cache = new Map();                         // kwd → στόχος: όχι νέος υπολογισμός σε κάθε pointerover κελιού
  const stoxos = tr => {
    const kwd = kodikos(kwdGrammis(tr));
    if (!kwd) return null;
    if (cache.has(kwd)) return cache.get(kwd);
    const v = v3.mesa?.vres?.(kwd);
    const s = v ? stoxosAkinitou(v3.stoixeia?.(v.orofos), v.orofos, kwd) : null;
    if (s) cache.set(kwd, s);                      // κενό δεν φυλάγεται: ο όροφος μπορεί να φορτώσει αργότερα
    return s;
  };
  // νέα φόρτωση ορόφων / μοντέλου (γεγονός «orofoi») → νέα feats και ids· ο παλιός στόχος δεν ισχύει πια.
  const xeOrofoi = v3.on?.('orofoi', () => cache.clear());
  const P = deseGrammesPinaka(pinakas, { elegktis, stoxos });
  let apoEmena = null;
  const klik = e => {                                // κλικ / Enter σε γραμμή → επιλογή στο 3D (και η σελίδα κάνει τα δικά της)
    if (e.target?.closest?.('button, a, input, select')) return;   // π.χ. «Μπες μέσα»: έχει δική του ενέργεια
    const tr = e.target?.closest?.('tr');
    if (!tr || tr.dataset?.selDiat == null) return;
    const s = stoxos(tr);
    if (!s || !v3.epilogi?.polla) return;
    apoEmena = tr;
    try { v3.epilogi.polla(s.ids.map(id => ({ orofos: s.orofos, id })), 'nea', APO); } finally { apoEmena = null; }
    P.simane(tr);
  };
  pinakas.addEventListener('click', klik);
  const xeEpilogi = v3.on?.('epilogi', p => {
    if (!p) { P.simane(null); return; }
    if (apoEmena || p.apo === APO) return;           // η επιλογή ήρθε από τον πίνακα: η γραμμή έχει ήδη σημανθεί
    const ola = Array.isArray(p.ola) && p.ola.length ? p.ola : [{ orofos: p.orofos, id: p.id }];
    for (const { orofos, id } of ola) {
      const feats = orofos != null ? v3.stoixeia?.(orofos) || [] : [];
      const tr = id != null ? grammiMeKodiko(pinakas.rows, kodikoiStoixeiou(feats[id], feats), kwdGrammis) : null;
      if (tr) { P.simane(tr); return; }
    }
    P.simane(null);
  });
  // Κουμπί «σταθερό 3D» (.k-btn, aria-pressed): ενεργοποιεί το sticky· χωρίς αυτό καμία αλλαγή στη διάταξη.
  const kart = pinakas.closest?.('.card'), thesi = pinakas.parentElement;
  let koumpi = null;
  const statheroAk = () => {
    const nai = !egg.body?.classList?.contains(KLASI_STATHERO);
    egg.body?.classList?.toggle(KLASI_STATHERO, nai);
    koumpi.setAttribute('aria-pressed', String(nai));
    if (nai) egg.querySelector?.('.pw')?.scrollIntoView?.({ block: 'start' });
  };
  if (kart && thesi && egg.createElement) {
    koumpi = egg.createElement('button');
    koumpi.type = 'button';
    koumpi.className = 'k-btn sel-diat-koumpi';
    koumpi.textContent = 'Σταθερό 3D πάνω από τον πίνακα';
    koumpi.setAttribute('aria-pressed', 'false');
    koumpi.addEventListener('click', statheroAk);
    kart.insertBefore?.(koumpi, thesi);
    const h = kart.querySelector?.('h2');
    if (h?.id && !pinakas.getAttribute?.('aria-labelledby')) pinakas.setAttribute?.('aria-labelledby', h.id);
  }
  return {
    pinakas: P,
    prosarmose: () => P.prosarmose(),
    lyse() {
      P.lyse();
      pinakas.removeEventListener('click', klik);
      if (typeof xeEpilogi === 'function') xeEpilogi();
      if (typeof xeOrofoi === 'function') xeOrofoi();
      koumpi?.removeEventListener('click', statheroAk);
      koumpi?.remove?.();
      egg.body?.classList?.remove(KLASI_SOMATOS, KLASI_STATHERO);
      styl?.remove?.();
    },
  };
}
