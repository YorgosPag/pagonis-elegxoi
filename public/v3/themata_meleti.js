// ΜΕΛ-ΘΕΜ-01: θέματα BCF στο 3D του διαμερίσματος (σελίδα μελέτης), με το ΙΔΙΟ module θεμάτων του κτιρίου (Κ-099).
// ΔΕΝ υπάρχει δεύτερη υλοποίηση: το θέμα το φτιάχνει η themaDiorthosis (themata_bcf.js), τα στοιχεία / η όψη / το στιγμιότυπο
// έρχονται από τον prosarmogeasV3, η αποθήκη είναι η apothikiThematon (κοινή βάση themata/<έργο> ή τοπική) και η λίστα η
// listaThematonUI. Εδώ μόνο ό,τι είναι ΔΙΚΟ της μελέτης: τα δύο επιπλέον πεδία του θέματος (ακίνητο, όψη Σχηματικό / Ρεαλιστικό),
// το φίλτρο «τα θέματα του ακινήτου» και το μικρό κέλυφος (κουμπί «Θέμα», λίστα) πάνω στον καμβά.
// ΘΕΜ-ΦΟΡΜΑ-01: η φόρμα «Νέο θέμα» είναι η ΙΔΙΑ με της σελίδας ελέγχων (forma_thematos.js): ίδια πεδία, πλαίσιο, πρόταση
// τίτλου, «Από προηγούμενο», Υπαγόρευση, λίστα «Υπεύθυνος»· εδώ προστίθενται μόνο τα δικά της (ακίνητο, όψη).
// Επειδή η αποθήκη είναι η ίδια με του κτιρίου και το θέμα δένεται με IfcGuid, ένα θέμα της μελέτης φαίνεται και στο 3D του
// κτιρίου, και το αντίστροφο (όσα θέματα του κτιρίου αγγίζουν χώρους του ακινήτου φαίνονται στη λίστα της μελέτης).
import { themaDiorthosis, themaEntolis } from './themata_bcf.js';
import { apothikiThematon } from './themata_vasi.js';
import { listaThematonUI } from './lista_thematon.js';
import { prosarmogeasV3 } from './prosarmogeas_v3.js';
import { einaiIfcGuid } from './themata.js';
import { formaThematos } from './forma_thematos.js';
import { syllogiPlaisiou } from './plaisio_thematos.js';
import { KLEISTO } from './filtro_thematon.js';
import { ORIO_STIGMIOTYPOU_VASIS } from './themata_vasi.js';
import { gidLista } from './logiki.js';
import { OROFOS_STROSEON } from './orofos_stroseon.js';
import { koutiOthonis, thesiKoumpiou, thesiMenou, stoixeiaMenou, epomenoEnergo, syrsimoDexiou, einaiPliktroNeouThematos, PLIKTRO_NEOU_THEMATOS } from './grigoro_thema.js';
import { themataStoixeion, zografiseEpilogi, efarmoseProtasi } from './themata_stoixeiou.js';
import { diavaseMetra } from './metakinisi.js';

export const KEIMENA = Object.freeze({
  koumpi: '+ Νέο θέμα', koumpiT: `Νέο θέμα από τα επιλεγμένα στοιχεία του ακινήτου, με την όψη και στιγμιότυπο (πλήκτρο ${PLIKTRO_NEOU_THEMATOS.pliktra}, ή δεξί κλικ → «Νέο θέμα»)`,
  grigoro: '+ Νέο θέμα', grigoroT: `Νέο θέμα από την επιλογή, με την όψη και στιγμιότυπο (πλήκτρο ${PLIKTRO_NEOU_THEMATOS.pliktra})`,
  akinito: 'Ακίνητο', opsi: 'Όψη',
  xorisSyndesi: 'Χωρίς σύνδεση δεν γράφεις θέμα.',
  xorisEpilogi: 'Διάλεξε πρώτα στοιχείο στο 3D (κλικ· Ctrl + κλικ για πολλά): δίπλα του βγαίνει «+ Νέο θέμα». Ή δεξί κλικ πάνω του → «Νέο θέμα».',
  xorisTitlo: 'Γράψε τίτλο.',
  asyn: 'Το θέμα δεν αποθηκεύτηκε: χρειάζεται τουλάχιστον ένα στοιχείο με IfcGuid και όψη.',
  kanena: 'Κανένα ανοιχτό θέμα για το ακίνητο.',
});
/** Όψη 3D της μελέτης (styl) → όνομα που βλέπει ο χρήστης. */
export const ONOMATA_STYL = Object.freeze({ sxhmatiko: 'Σχηματικό', realistiko: 'Ρεαλιστικό' });
/** Τα δικά της πεδία της μελέτης στη ΚΟΙΝΗ φόρμα (forma_thematos.js, prostheta): ακίνητο και όψη, μόνο για ανάγνωση. */
export const prosthetaPediaMeletis = ({ kwd, styl = () => null } = {}) => [
  { id: 'akinito', etiketa: KEIMENA.akinito, timi: () => String(kwd ?? '').trim() },
  { id: 'styl', etiketa: KEIMENA.opsi, timi: () => { const s = styl(); return ONOMATA_STYL[s] ?? s ?? ''; } },
];
export const titlosListas = (kwd, anoixta) => `Θέματα ακινήτου ${String(kwd ?? '').trim()} · ${anoixta} ανοιχτά`;

/** Οι IfcGuid των χώρων (features του GLB χώρων) του ακινήτου: μοναδικοί, μόνο έγκυρα GlobalId. */
export function guidsXoron(feats) {
  return [...new Set((Array.isArray(feats) ? feats : []).flatMap(f => gidLista(f?.gid)).filter(einaiIfcGuid))];
}

/**
 * Αφορά το θέμα το ακίνητο; Ναι αν γράφτηκε από τη μελέτη του (πεδίο akinito = κωδικός) Ή αν ένα από τα στοιχεία του
 * (BCF Selection, IfcGuid) είναι χώρος του ακινήτου (έτσι φαίνονται και τα θέματα που μπήκαν από το 3D του κτιρίου).
 */
export function aforaAkinito(thema3d, { kwd, guids = [] } = {}) {
  if (!thema3d?.thema) return false;
  const k = String(kwd ?? '').trim();
  if (k && thema3d.akinito === k) return true;
  const set = guids instanceof Set ? guids : new Set(guids);
  return thema3d.thema.stoixeia.some(g => set.has(g));
}

/** Τα θέματα του ακινήτου (όλα, και τα κλειστά· η λίστα φιλτράρει την κατάσταση). */
export const themataAkinitou = (themata, o) => (themata || []).filter(t => aforaAkinito(t, o));
/** Μόνο τα ανοιχτά (κάθε κατάσταση εκτός «Κλειστό»). */
export const anoixtaThemata = themata => (themata || []).filter(t => t.thema.katastasi !== KLEISTO);

/**
 * Νέο θέμα από τη μελέτη: ΙΔΙΟ σχήμα με του κτιρίου (themaDiorthosis) + akinito (κωδικός ακινήτου) + styl (όψη 3D).
 * @returns έγκυρο θέμα 3D ή null (χωρίς στοιχείο με IfcGuid, χωρίς όψη, χωρίς τίτλο …)
 */
export function neoThemaMeletis({ kwd, styl = null, ...r }) {
  const k = String(kwd ?? '').trim();
  return themaDiorthosis({ ...r, akinito: k || null, styl });
}

/**
 * ΕΠΙΛ-ΘΕΜ-02: γράφει το θέμα μιας εντολής στην αποθήκη A, όπως το apothikefse:
 * άκυρο με στιγμιότυπο ⇒ ξανά χωρίς στιγμιότυπο· ΠΑΝΤΑ περιμένει το αποτέλεσμα του prosthese (και στην τοπική αποθήκη),
 * ώστε αποτυχημένη εγγραφή να μη δείχνει ψευδώς «Γράφτηκε».
 * @param A αποθήκη θεμάτων (apothikiThematon)· @param ftiaxe stigmiotypo => θέμα ή null· @param st στιγμιότυπο ή null
 * @returns true μόνο αν το θέμα γράφτηκε
 */
export async function grapseThemaEntolis(A, ftiaxe, st = null) {
  const t = ftiaxe(st) || (st != null ? ftiaxe(null) : null);
  if (!t) return false;
  try { return !!(await A.prosthese(t)); } catch { return false; }
}

/**
 * Στιγμιότυπο PNG που χωρά στη βάση: 640 px· αν ξεπερνά το όριο, 480 και 320 px· αλλιώς null (το θέμα μπαίνει χωρίς εικόνα).
 * Ίδια λογική με της σελίδας ελέγχων (εκεί είναι ακόμη μέσα στην πηγή της σελίδας· μεταφορά εδώ σε επόμενο εισιτήριο).
 */
export const mikroStigmiotypo = doc => url => new Promise(ok => {
  if (!url) return ok(null);
  const im = new doc.defaultView.Image();
  im.onload = () => {
    for (const w of [640, 480, 320]) {
      const k = Math.min(1, w / im.width), c = doc.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      let d = null; try { d = c.toDataURL('image/png'); } catch { return ok(null); }
      if (d.length <= ORIO_STIGMIOTYPOU_VASIS) return ok(d);
    }
    ok(null);
  };
  im.onerror = () => ok(null); im.src = url;
});

/** ΘΕΜ-ΕΠΙΛ-01: απόσταση (px) του πάνελ θεμάτων από την κορυφή του 3D: κάτω από τον κύβο πλοήγησης (kyvos.js, 112 + 10 px). */
export const THESI_PANEL_PX = 132;

/**
 * Το κέλυφος πάνω στον καμβά της μελέτης: κουμπί «+ Νέο θέμα» (.meleti-v3-thema) στην κεφαλή του πάνελ, φόρμα και λίστα
 * ανοιχτών θεμάτων του ακινήτου, και το ΓΡΗΓΟΡΟ ΘΕΜΑ (grigoroThemaV3: «+ Νέο θέμα» δίπλα στην επιλογή, δεξί κλικ, πλήκτρο N).
 * ΘΕΜ-ΕΠΙΛ-01: το πάνελ μπαίνει ΠΑΝΩ δεξιά, κάτω από τον κύβο πλοήγησης (kyvos.js: 112 + 10 px), και όχι κάτω δεξιά, όπου το
 * σκέπαζαν το συρτάρι πινάκων (#tpanel, z-index 7, 45% του ύψους) και το «▤ Πίνακες» (#tdockb) της σελίδας: εκεί η φόρμα και το
 * μήνυμα «διάλεξε πρώτα στοιχείο» άνοιγαν αόρατα.
 * @param doc έγγραφο της σελίδας
 * @param r {goneas (το πλαίσιο του 3D), koumpiGoneas (πού μπαίνει το κουμπί· προεπιλογή η κεφαλή του πάνελ), v3, kwd, styl: () => 'sxhmatiko'|'realistiko',
 *   xoroi: features του GLB χώρων του ακινήτου, vasi: { ergo, xristis, fb } | null (κοινή βάση), ergo, apothiki (localStorage),
 *   mikro: async url => μικρότερο στιγμιότυπο, orofosOnoma(o): όνομα ορόφου για το πλαίσιο, eggrafo / ekdosi: για το πλαίσιο}
 * @returns {{anoixeForma(), kleiseForma(), themata(), katastrofi()}}
 */
export function themataMeletis(doc, { goneas, koumpiGoneas = null, v3, kwd, styl = () => null, xoroi = [], vasi = null, ergo = '', apothiki = null, mikro = mikroStigmiotypo(doc),
  orofosOnoma = o => o, eggrafo = null, ekdosi = null } = {}) {
  const P = prosarmogeasV3(v3);
  const guids = new Set(guidsXoron(xoroi));
  const xr = vasi?.xristis || null, syggrafeas = xr ? String(xr.email || '').trim().slice(0, 80) : '';
  const ergoId = vasi?.ergo || ergo;
  const el = (tag, cls, txt) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

  const koumpi = el('button', 'meleti-v3-thema', KEIMENA.koumpi);
  koumpi.type = 'button'; koumpi.title = KEIMENA.koumpiT; koumpi.dataset.entoli = 'thema-neo';
  koumpi.setAttribute('aria-keyshortcuts', PLIKTRO_NEOU_THEMATOS.aria);
  koumpi.style.cssText = 'font-weight:600;white-space:nowrap';

  // ADR-0017 (εισιτήριο 658): --text/--border δεν υπάρχουν στο koino.css (ίσχυε πάντα η εφεδρική τιμή, σκούρο κείμενο σε
  // σκούρο φόντο στο σκούρο θέμα)· τώρα --ink/--line/--panel, γωνίες --r-*, μεγέθη --fs-*.
  const pan = el('section', 'meleti-v3-themata');
  pan.setAttribute('aria-label', 'Θέματα του ακινήτου');
  pan.style.cssText = `position:absolute;right:12px;top:${THESI_PANEL_PX}px;width:min(340px,92%);max-height:calc(100% - ${THESI_PANEL_PX + 12}px);overflow:auto;padding:8px;border-radius:var(--r-md);background:var(--panel);color:var(--ink);border:1px solid var(--line);z-index:3`;
  const kefali = el('h3', null, titlosListas(kwd, 0)); kefali.style.cssText = 'margin:0;font-size:var(--fs-sm);flex:1';
  const grammiKefalis = el('div', 'meleti-v3-themata-kefali'); grammiKefalis.style.cssText = 'display:flex;gap:6px;align-items:center;margin:0 0 6px';
  grammiKefalis.append(kefali);
  (koumpiGoneas || grammiKefalis).append(koumpi);
  const minima = el('p', 'meleti-v3-themata-minima'); minima.setAttribute('role', 'status'); minima.style.cssText = 'margin:4px 0;min-height:1em';
  const lista = el('div');
  let themata = [], A = null, G = null, L = null, telEpil3d = null;
  const pes = t => { minima.textContent = t || ''; };
  // ΘΕΜ-ΦΟΡΜΑ-01: η ΚΟΙΝΗ φόρμα (ίδια με της σελίδας ελέγχων) + τα δικά της πεδία της μελέτης
  const F = formaThematos(doc, { prothema: 'meleti-th', prostheta: prosthetaPediaMeletis({ kwd, styl }), pes,
    apothikefsi: t => apothikefse(t), akyro: () => { pes(''); G?.ananeose(); } });
  const fo = F.forma;
  fo.classList?.add?.('meleti-v3-themata-forma');
  // ΕΠΙΛ-ΘΕΜ-01: τα θέματα των επιλεγμένων στοιχείων + πρόταση (themata_stoixeiou.js), ανά IfcGuid
  const epilogi = el('div', 'meleti-v3-themata-epilogi'); epilogi.setAttribute('aria-live', 'polite'); epilogi.hidden = true;
  epilogi.style.cssText = 'margin:6px 0;padding:6px;border:1px solid var(--line);border-radius:var(--r-sm);font-size:var(--fs-sm)';
  pan.append(grammiKefalis, minima, epilogi, fo, lista);
  goneas.append(pan);
  pan.addEventListener('keydown', e => e.stopPropagation());   // τα γράμματα της φόρμας δεν φτάνουν στις συντομεύσεις της σελίδας
  v3?.on?.('epilogi', p => { telEpil3d = p || null; });
  /** Το αυτόματο πλαίσιο (plaisio_thematos.js) από την επιλογή του 3D, όπως στη σελίδα ελέγχων· σφάλμα = χωρίς πλαίσιο. */
  const plaisioTora = () => {
    try {
      // οι στρώσεις της μελέτης δεν είναι όροφος: το πλαίσιο του θέματος παίρνει όροφο μόνο από στοιχείο του IFC
      const ep = v3?.epilogi?.epilegmena?.() || [], o3 = [telEpil3d?.orofos, ...ep.map(x => x.orofos)].find(o => o != null && o !== OROFOS_STROSEON) ?? null;
      return syllogiPlaisiou({ apo: '3d', orofos: o3 != null ? orofosOnoma(o3) : null, feats3d: o3 != null ? v3.stoixeia?.(o3) ?? null : null,
        thesi3d: telEpil3d?.thesi ?? null, stoixeia: ep.map(x => (v3.stoixeia?.(x.orofos) || [])[x.id]).filter(Boolean), eggrafo, ekdosi });
    } catch (er) { console.warn('Πλαίσιο θέματος:', er); return null; }
  };
  const dikaThemata = () => themataAkinitou(themata, { kwd, guids });
  L = listaThematonUI(lista, v3, {
    keimena: { lista: 'Θέματα ακινήτου', kanena: KEIMENA.kanena },
    opsiGia: g => { const t = themata.find(x => x.thema.guid === g); return t ? t.opseis[0].opsi : null; },
    allagi: t => { A?.allaxe(t.guid, { katastasi: t.katastasi, ypefthynos: t.ypefthynos }); },
  });
  /** ΕΠΙΛ-ΘΕΜ-01: ανανέωση του πλαισίου «Θέματα επιλογής» από την τρέχουσα επιλογή (κάτοψη ή 3D) και τα θέματα του ακινήτου. */
  const deixeEpilogi = () => {
    let gids = []; try { gids = P.epilegmena().gid; } catch { /* καμία επιλογή */ }
    const omades = themataStoixeion(dikaThemata(), gids).filter(o => o.themata.length);
    zografiseEpilogi(doc, epilogi, omades, { efarmogi });
  };
  /** Το feature του GLB του επιλεγμένου στοιχείου με αυτό το GlobalId (για την εντολή). */
  const featureGid = gid => {
    for (const { orofos, id } of v3?.epilogi?.epilegmena?.() || []) {
      const f = (v3.stoixeia?.(orofos) || [])[id];
      if (f && gidLista(f.gid).includes(gid)) return { f, orofos };
    }
    return null;
  };
  /** ΕΠΙΛ-ΘΕΜ-01: «Αίτημα εφαρμογής»: μόνο με πάτημα του χρήστη και επιβεβαίωση· γράφει θέμα «Ανοιχτό» (WIP), όχι αλλαγή μοντέλου. */
  async function efarmogi(pr, gid) {
    const x = featureGid(gid), win = doc.defaultView;
    if (!x) { pes('Διάλεξε πρώτα το στοιχείο.'); return; }
    const r = await efarmoseProtasi(pr, x.f, { syndedemenos: !!syggrafeas, orofos: orofosOnoma(x.orofos),
      epivevaiosi: k => (win?.confirm ? win.confirm(k) : false),
      zitaMetatopisi: async () => {
        const t = win?.prompt?.('Μετακίνηση dx dy dz σε μέτρα (π.χ. 0,10 0 0):', '');
        if (!t) return null;
        const [dx, dy, dz] = [...String(t).trim().split(/\s+/), '', '', ''].slice(0, 3).map(diavaseMetra);
        return [dx, dy, dz].every(v => v != null) ? { dx, dy, dz } : null;
      },
      grapse: async e => {
        let st = null; try { st = await mikro(P.stigmiotypo()); } catch { /* χωρίς εικόνα */ }
        const opsi = P.opsi(e.entoli);
        return grapseThemaEntolis(A, stigmiotypo => themaEntolis({ entoli: e, opsi, stigmiotypo, syggrafeas, akinito: kwd }), st);
      } });
    pes(r.logos);
  }
  v3?.on?.('epilogi', deixeEpilogi);
  const ananeose = () => {
    const dika = dikaThemata();
    deixeEpilogi();
    L.ananeosi(dika.map(t => t.thema));
    const anoixta = anoixtaThemata(dika).length;
    kefali.textContent = titlosListas(kwd, anoixta);
    if (pan.dataset) pan.dataset.anoixta = String(anoixta);   // 0: η γραμμή εργαλείων (grammi_3d.js) το δείχνει ως εικονίδιο
  };
  A = apothikiThematon({ vasi, ergo: ergoId, kleidi: `pagonis.meleti.themata:${ergoId}`, apothiki, sfalma: pes,
    allagi: l => { themata = l; ananeose(); } });
  themata = A.themata(); ananeose();

  function kleiseForma() { F.kleise(); pes(''); G?.ananeose(); }
  function anoixeForma() {
    if (!syggrafeas) { pes(KEIMENA.xorisSyndesi); return; }
    const e = P.epilegmena();
    if (!e.gid.length) { pes(KEIMENA.xorisEpilogi); return; }
    const perilipsi = `${e.gid.length} ${e.gid.length === 1 ? 'στοιχείο' : 'στοιχεία'}${e.xoris_gid ? ` · ${e.xoris_gid} χωρίς IfcGuid δεν μπαίνουν` : ''} · μπαίνουν και η όψη και στιγμιότυπο.`;
    pes(''); G?.krypse();
    F.anoixe({ perilipsi, plaisio: plaisioTora(), prosfata: L.prosfataKeimena?.({ orio: 10 }) || [] });
  }
  koumpi.onclick = () => (fo.hidden ? anoixeForma() : kleiseForma());
  G = grigoroThemaV3(doc, { goneas, v3, anoixe: anoixeForma, energo: () => fo.hidden });
  async function apothikefse({ titlos, entoli, typos, sovarotita, ypefthynos, plaisio }) {
    let st = null; try { st = await mikro(P.stigmiotypo()); } catch { /* θέμα χωρίς εικόνα */ }
    const arg = { titlos, entoli, typos, stoixeia: P.epilegmena().gid, opsi: P.opsi(titlos.slice(0, 80)),
      syggrafeas, ypefthynos, sovarotita, plaisio, stigmiotypo: st, kwd, styl: styl() };
    const t = neoThemaMeletis(arg) || neoThemaMeletis({ ...arg, stigmiotypo: null });
    if (!t) { pes(KEIMENA.asyn); return false; }
    const p = A.prosthese(t);
    if (!A.koini && !(await p)) return false;
    pes(''); G?.ananeose();
    p.then(k => pes(k ? (A.koini ? 'Το θέμα αποθηκεύτηκε στην κοινή βάση του έργου.' : 'Το θέμα αποθηκεύτηκε σε αυτόν τον φυλλομετρητή.') : ''));
    return true;
  }

  return {
    anoixeForma, kleiseForma, themata: dikaThemata,
    forma: F,
    katastrofi() { koumpi.remove(); pan.remove(); L.katastrofi?.(); G.katastrofi(); F.katastrofi(); },
  };
}

const PEDIO_KEIMENOU = 'input, textarea, select, [contenteditable=""], [contenteditable=true]';

/**
 * ΘΕΜ-ΕΠΙΛ-01: ΓΡΗΓΟΡΟ ΘΕΜΑ στο 3D του v3, όπως το ACC, το BIMcollab Zoom και το Revizto: μόλις υπάρξει επιλογή, μικρό κουμπί
 * «+ Νέο θέμα» δίπλα της (πάνω δεξιά από το κουτί της στην οθόνη)· «Νέο θέμα» στο μενού του δεξιού κλικ (δεξί κλικ σε μη
 * επιλεγμένο: πρώτα επιλογή, όπως Revit / ACC)· πλήκτρο N όσο η εστίαση είναι στο 3D. Το κουμπί φεύγει όσο κινείται η κάμερα
 * και ξαναβγαίνει όταν σταματήσει. Η λογική (κουτί στην οθόνη, θέση κουμπιού / μενού, στοιχεία μενού, βέλη, δεξί σύρσιμο,
 * πλήκτρο) είναι η ΙΔΙΑ με του 3D του κτιρίου (grigoro_thema.js, ΚΑΤ-ΕΡΓ-01)· εδώ μόνο DOM. Η φόρμα είναι μία: anoixe().
 * @param r {goneas: το πλαίσιο του 3D (θέση absolute / relative), v3, anoixe(): ανοίγει τη φόρμα νέου θέματος,
 *   energo(): αν φαίνεται τώρα το κουμπί (π.χ. όχι όσο η φόρμα είναι ανοιχτή), kathysterisi: ms πριν ξαναβγεί το κουμπί}
 * @returns {{ananeose(), krypse(), menou(x, y), katastrofi()}}
 */
export function grigoroThemaV3(doc, { goneas, v3, anoixe = () => {}, energo = () => true, kathysterisi = 200 } = {}) {
  const cv = v3?.eswteriko?.renderer?.domElement || null, win = doc.defaultView || null;
  const sbise = [];
  const akoue = (t, typos, f, o) => { if (!t?.addEventListener) return; t.addEventListener(typos, f, o); sbise.push(() => t.removeEventListener?.(typos, f, o)); };
  const v3on = (typos, f) => { const x = v3?.on?.(typos, f); if (typeof x === 'function') sbise.push(x); };
  const orth = e => {
    const r = e?.getBoundingClientRect?.(); if (!r) return null;
    const width = r.width ?? r.right - r.left, height = r.height ?? r.bottom - r.top;
    return { left: r.left, top: r.top, right: r.right ?? r.left + width, bottom: r.bottom ?? r.top + height, width, height };
  };

  const koumpi = doc.createElement('button');
  koumpi.type = 'button'; koumpi.className = 'meleti-v3-grigoro'; koumpi.textContent = KEIMENA.grigoro; koumpi.title = KEIMENA.grigoroT;
  koumpi.dataset.entoli = 'thema-neo-epilogi'; koumpi.setAttribute('aria-keyshortcuts', PLIKTRO_NEOU_THEMATOS.aria);
  koumpi.hidden = true;
  koumpi.style.cssText = 'position:absolute;left:0;top:0;z-index:4;padding:4px 10px;border-radius:var(--r-xl);border:1px solid var(--white);background:var(--orange);color:var(--on-orange);font:var(--fw-semibold) var(--fs-sm)/1.2 var(--font);box-shadow:0 2px 6px rgba(0,0,0,.3);cursor:pointer;white-space:nowrap';
  const menou = doc.createElement('div');
  menou.className = 'meleti-v3-menou'; menou.setAttribute('role', 'menu'); menou.setAttribute('aria-label', 'Ενέργειες στο 3D');
  menou.hidden = true;
  menou.style.cssText = 'position:absolute;left:0;top:0;z-index:6;display:flex;flex-direction:column;min-width:170px;padding:4px;border-radius:var(--r-sm);background:var(--panel);color:var(--ink);border:1px solid var(--line);box-shadow:0 4px 14px rgba(0,0,0,.25)';
  goneas.append(koumpi, menou);

  const epilegmena = () => { try { return v3?.epilogi?.epilegmena?.() || []; } catch { return []; } };
  function koutiEpilogis() {
    const sel = epilegmena(), k = v3?.eswteriko?.camera;
    if (!sel.length || !cv || !k) return null;
    const bb = v3.epilogi.kouti?.();
    const p = orth(cv);
    if (!bb || !p) return null;
    k.updateMatrixWorld?.();
    const kouti = koutiOthonis(bb, k.matrixWorldInverse.elements, k.projectionMatrix.elements, p);
    return kouti ? { kouti, orio: p } : null;
  }

  let xr = 0, M = null;   // M = {l, i}: ανοιχτό μενού
  function krypse() { win?.clearTimeout?.(xr); koumpi.hidden = true; }
  /** Βάζει το κουμπί δίπλα στην επιλογή (ή το κρύβει)· true αν φαίνεται. */
  function ananeose() {
    win?.clearTimeout?.(xr);
    const x = M || !energo() ? null : koutiEpilogis();
    if (!x) { koumpi.hidden = true; return false; }
    koumpi.hidden = false;
    const b = orth(koumpi), g = orth(goneas), t = g && thesiKoumpiou(x.kouti, { w: b?.width || 0, h: b?.height || 0 }, x.orio);
    if (!t) { koumpi.hidden = true; return false; }
    koumpi.style.left = `${t.left - g.left}px`; koumpi.style.top = `${t.top - g.top}px`;
    return true;
  }
  const xana = () => { win?.clearTimeout?.(xr); if (kathysterisi > 0 && win?.setTimeout) xr = win.setTimeout(ananeose, kathysterisi); else ananeose(); };
  const neo = () => { kleiseMenou(false); krypse(); anoixe(); };
  koumpi.onclick = e => { e?.stopPropagation?.(); neo(); };

  // μενού δεξιού κλικ (WAI-ARIA APG «Menu»): βέλη, Home / End, Enter / Space, Esc (η εστίαση γυρίζει στον καμβά), Tab, κλικ έξω
  const estiase = () => { menou.children[M?.i]?.focus?.(); };
  function kleiseMenou(epistrofi) {
    if (!M) return;
    M = null; menou.hidden = true;
    if (epistrofi) try { cv?.focus?.({ preventScroll: true }); } catch { /* τίποτα */ }
  }
  function energeia(i) {
    const m = M?.l[i];
    if (!m?.energo) return;
    kleiseMenou(false);
    if (m.id === 'neo-thema') neo();
    else if (m.id === 'estiasi' && !v3?.epilogi?.estiasi?.()) v3?.kamera?.estiasi?.();
  }
  function anoixeMenou(x, y, stoxos) {
    const l = stoixeiaMenou({ stoxos });
    menou.replaceChildren(...l.map((m, i) => {
      const b = doc.createElement('button');
      b.type = 'button'; b.setAttribute('role', 'menuitem'); b.tabIndex = -1; b.textContent = m.etiketa;
      b.dataset.i = String(i); b.dataset.id = m.id;
      if (m.id === 'neo-thema') b.setAttribute('aria-keyshortcuts', PLIKTRO_NEOU_THEMATOS.aria);
      if (!m.energo) b.setAttribute('aria-disabled', 'true');
      b.style.cssText = `text-align:left;padding:6px 10px;border:0;border-radius:var(--r-sm);background:transparent;color:inherit;font:inherit;cursor:pointer${m.energo ? '' : ';opacity:.5;cursor:default'}`;
      b.onclick = e => { e?.stopPropagation?.(); energeia(i); };
      return b;
    }));
    krypse();
    menou.hidden = false;
    const g = orth(goneas) || { left: 0, top: 0, width: 0, height: 0 }, r = orth(menou) || { width: 0, height: 0 };
    const t = thesiMenou({ x: x - g.left, y: y - g.top }, { w: r.width, h: r.height }, { vw: g.width, vh: g.height });
    menou.style.left = `${t.left}px`; menou.style.top = `${t.top}px`;
    M = { l, i: epomenoEnergo(l, -1, 1) };
    estiase();
  }
  akoue(menou, 'keydown', e => {
    if (!M) return;
    const pane = j => { if (j >= 0) { M.i = j; estiase(); } };
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); pane(epomenoEnergo(M.l, M.i, e.key === 'ArrowDown' ? 1 : -1)); }
    else if (e.key === 'Home') { e.preventDefault(); pane(epomenoEnergo(M.l, -1, 1)); }
    else if (e.key === 'End') { e.preventDefault(); pane(epomenoEnergo(M.l, M.l.length, -1)); }
    else if (e.key === 'Escape') { e.preventDefault(); kleiseMenou(true); xana(); }
    else if (e.key === 'Tab') { kleiseMenou(false); xana(); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); energeia(M.i); }
    e.stopPropagation();   // τα πλήκτρα του μενού δεν φτάνουν στα πλήκτρα του 3D και της σελίδας
  });

  // καμβάς: κλικ / σύρσιμο / ροδέλα κρύβουν το κουμπί, ξαναβγαίνει όταν σταματήσει· δεξί κλικ (όχι δεξί σύρσιμο) = μενού
  let dexiKato = null;
  akoue(cv, 'pointerdown', e => {
    if (e.button === 2) { dexiKato = { x: e.clientX, y: e.clientY }; return; }
    krypse(); kleiseMenou(false);
    if (cv && doc.activeElement !== cv && !goneas.contains?.(doc.activeElement)) try { cv.focus?.({ preventScroll: true }); } catch { /* τίποτα */ }
  });
  akoue(cv, 'pointerup', e => { if (e.button !== 2) xana(); });
  akoue(cv, 'wheel', () => { krypse(); xana(); }, { passive: true });
  akoue(cv, 'contextmenu', async e => {
    e.preventDefault();   // ΜΟΝΟ πάνω στον καμβά: αλλού το κανονικό μενού του φυλλομετρητή
    const kato = dexiKato; dexiKato = null;
    if (syrsimoDexiou(kato, { x: e.clientX, y: e.clientY })) return;   // δεξί σύρσιμο = μετακίνηση, όχι μενού
    let s = null;
    try { s = v3?.epilogi?.stoSimeio?.(e.clientX, e.clientY) ?? null; } catch { s = null; }
    if (s && !epilegmena().some(x => String(x.orofos) === String(s.orofos) && Number(x.id) === Number(s.id))) {
      try { await v3.epilogi.stoixeio(s.orofos, s.id, '3d'); } catch (er) { console.warn('Επιλογή με δεξί κλικ:', er); }
    }
    anoixeMenou(e.clientX, e.clientY, !!s);
  });
  akoue(doc, 'pointerdown', e => { if (M && !menou.contains?.(e.target)) kleiseMenou(false); }, true);
  akoue(doc, 'keydown', e => {
    if (e.defaultPrevented || !einaiPliktroNeouThematos(e)) return;
    const a = doc.activeElement;
    if (!a || !goneas.contains?.(a) || a.closest?.(PEDIO_KEIMENOU)) return;   // μόνο με την εστίαση στο 3D (WCAG 2.1.4)
    e.preventDefault(); neo();
  });
  akoue(win, 'resize', () => { krypse(); kleiseMenou(false); xana(); });

  v3on('epilogi', xana);
  v3on('kinisi', on => { if (on) krypse(); else xana(); });
  v3on('kamera', xana);
  v3on('orofoi', xana);

  return {
    ananeose, krypse,
    menou: (x, y, stoxos = true) => anoixeMenou(x, y, stoxos),
    katastrofi() { win?.clearTimeout?.(xr); sbise.forEach(f => f()); koumpi.remove?.(); menou.remove?.(); },
  };
}
