// ΜΕΛ-ΘΕΜ-01 (#490): θέματα BCF στο 3D του διαμερίσματος (σελίδα μελέτης), με το ΙΔΙΟ module θεμάτων του κτιρίου (Κ-099).
// ΔΕΝ υπάρχει δεύτερη υλοποίηση: το θέμα το φτιάχνει η themaDiorthosis (themata_bcf.js), τα στοιχεία / η όψη / το στιγμιότυπο
// έρχονται από τον prosarmogeasV3, η αποθήκη είναι η apothikiThematon (κοινή βάση themata/<έργο> ή τοπική) και η λίστα η
// listaThematonUI. Εδώ μόνο ό,τι είναι ΔΙΚΟ της μελέτης: τα δύο επιπλέον πεδία του θέματος (ακίνητο, όψη Σχηματικό / Ρεαλιστικό),
// το φίλτρο «τα θέματα του ακινήτου» και το μικρό κέλυφος (κουμπί «Θέμα», φόρμα, λίστα) πάνω στον καμβά.
// Επειδή η αποθήκη είναι η ίδια με του κτιρίου και το θέμα δένεται με IfcGuid, ένα θέμα της μελέτης φαίνεται και στο 3D του
// κτιρίου, και το αντίστροφο (όσα θέματα του κτιρίου αγγίζουν χώρους του ακινήτου φαίνονται στη λίστα της μελέτης).
import { themaDiorthosis } from './themata_bcf.js';
import { apothikiThematon } from './themata_vasi.js';
import { listaThematonUI } from './lista_thematon.js';
import { prosarmogeasV3 } from './prosarmogeas_v3.js';
import { EIDIKOTITES, TYPOI_XEIROKINITON, SOVAROTITES, einaiIfcGuid, onomaEidikotitas } from './themata.js';
import { KLEISTO } from './filtro_thematon.js';
import { ORIO_STIGMIOTYPOU_VASIS } from './themata_vasi.js';
import { gidLista } from './logiki.js';
import { koutiOthonis, thesiKoumpiou, thesiMenou, stoixeiaMenou, epomenoEnergo, syrsimoDexiou, einaiPliktroNeouThematos, PLIKTRO_NEOU_THEMATOS } from './grigoro_thema.js';
import { enosiKoution } from './syndesi_opseon.js';

export const KEIMENA = Object.freeze({
  koumpi: '+ Νέο θέμα', koumpiT: `Νέο θέμα από τα επιλεγμένα στοιχεία του ακινήτου, με την όψη και στιγμιότυπο (πλήκτρο ${PLIKTRO_NEOU_THEMATOS.pliktra}, ή δεξί κλικ → «Νέο θέμα»)`,
  grigoro: '+ Νέο θέμα', grigoroT: `Νέο θέμα από την επιλογή, με την όψη και στιγμιότυπο (πλήκτρο ${PLIKTRO_NEOU_THEMATOS.pliktra})`,
  titlos: 'Τίτλος', entoli: 'Εντολή διόρθωσης', typos: 'Τύπος', sovarotita: 'Σοβαρότητα', ypefthynos: 'Υπεύθυνος',
  apothikevse: 'Αποθήκευση', akyro: 'Άκυρο',
  xorisSyndesi: 'Χωρίς σύνδεση δεν γράφεις θέμα.',
  xorisEpilogi: 'Διάλεξε πρώτα στοιχείο στο 3D (κλικ· Ctrl + κλικ για πολλά): δίπλα του βγαίνει «+ Νέο θέμα». Ή δεξί κλικ πάνω του → «Νέο θέμα».',
  xorisTitlo: 'Γράψε τίτλο.',
  asyn: 'Το θέμα δεν αποθηκεύτηκε: χρειάζεται τουλάχιστον ένα στοιχείο με IfcGuid και όψη.',
  kanena: 'Κανένα ανοιχτό θέμα για το ακίνητο.',
});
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
 *   mikro: async url => μικρότερο στιγμιότυπο}
 * @returns {{anoixeForma(), kleiseForma(), themata(), katastrofi()}}
 */
export function themataMeletis(doc, { goneas, koumpiGoneas = null, v3, kwd, styl = () => null, xoroi = [], vasi = null, ergo = '', apothiki = null, mikro = mikroStigmiotypo(doc) } = {}) {
  const P = prosarmogeasV3(v3);
  const guids = new Set(guidsXoron(xoroi));
  const xr = vasi?.xristis || null, syggrafeas = xr ? String(xr.email || '').trim().slice(0, 80) : '';
  const ergoId = vasi?.ergo || ergo;
  const el = (tag, cls, txt) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const dilosi = (lbl, kontrol) => { const l = el('label', null, lbl + ' '); l.style.cssText = 'display:block;margin:4px 0'; l.append(kontrol); return l; };
  const epilogi = (onoma, onomata, kodikoi) => {
    const s = el('select'); s.setAttribute('aria-label', onoma);
    for (const k of kodikoi) { const o = el('option', null, onomata ? onomata(k) : k); o.value = k; s.append(o); }
    return s;
  };

  const koumpi = el('button', 'meleti-v3-thema', KEIMENA.koumpi);
  koumpi.type = 'button'; koumpi.title = KEIMENA.koumpiT; koumpi.dataset.entoli = 'thema-neo';
  koumpi.setAttribute('aria-keyshortcuts', PLIKTRO_NEOU_THEMATOS.aria);
  koumpi.style.cssText = 'font-weight:600;white-space:nowrap';

  const pan = el('section', 'meleti-v3-themata');
  pan.setAttribute('aria-label', 'Θέματα του ακινήτου');
  pan.style.cssText = `position:absolute;right:12px;top:${THESI_PANEL_PX}px;width:min(340px,92%);max-height:calc(100% - ${THESI_PANEL_PX + 12}px);overflow:auto;padding:8px;border-radius:8px;background:var(--panel,#fff);color:var(--text,#111);border:1px solid var(--border,#bbb);z-index:3`;
  const kefali = el('h3', null, titlosListas(kwd, 0)); kefali.style.cssText = 'margin:0;font-size:14px;flex:1';
  const grammiKefalis = el('div', 'meleti-v3-themata-kefali'); grammiKefalis.style.cssText = 'display:flex;gap:6px;align-items:center;margin:0 0 6px';
  grammiKefalis.append(kefali);
  (koumpiGoneas || grammiKefalis).append(koumpi);
  const minima = el('p', 'meleti-v3-themata-minima'); minima.setAttribute('role', 'status'); minima.style.cssText = 'margin:4px 0;min-height:1em';
  const fo = el('form', 'meleti-v3-themata-forma'); fo.hidden = true;
  const tt = el('input'); tt.type = 'text'; tt.maxLength = 120; tt.setAttribute('aria-label', KEIMENA.titlos);
  const te = el('textarea'); te.rows = 3; te.maxLength = 2000; te.setAttribute('aria-label', KEIMENA.entoli);
  const tp = epilogi(KEIMENA.typos, null, TYPOI_XEIROKINITON), ts = epilogi(KEIMENA.sovarotita, null, SOVAROTITES), ty = epilogi(KEIMENA.ypefthynos, onomaEidikotitas, EIDIKOTITES);
  ts.value = 'Σημαντικό';
  const stoixeia = el('p', 'meleti-v3-themata-stoixeia'); stoixeia.style.cssText = 'margin:0 0 4px';
  const ok = el('button', null, KEIMENA.apothikevse); ok.type = 'submit';
  const akyro = el('button', null, KEIMENA.akyro); akyro.type = 'button';
  fo.append(stoixeia, dilosi(KEIMENA.titlos, tt), dilosi(KEIMENA.entoli, te), dilosi(KEIMENA.typos, tp), dilosi(KEIMENA.sovarotita, ts), dilosi(KEIMENA.ypefthynos, ty), ok, akyro);
  const lista = el('div');
  pan.append(grammiKefalis, minima, fo, lista);
  goneas.append(pan);
  pan.addEventListener('keydown', e => e.stopPropagation());   // τα γράμματα της φόρμας δεν φτάνουν στις συντομεύσεις της σελίδας

  let themata = [], A = null, G = null;
  const pes = t => { minima.textContent = t || ''; };
  const dikaThemata = () => themataAkinitou(themata, { kwd, guids });
  const L = listaThematonUI(lista, v3, {
    keimena: { lista: 'Θέματα ακινήτου', kanena: KEIMENA.kanena },
    opsiGia: g => { const t = themata.find(x => x.thema.guid === g); return t ? t.opseis[0].opsi : null; },
    allagi: t => { A?.allaxe(t.guid, { katastasi: t.katastasi, ypefthynos: t.ypefthynos }); },
  });
  const ananeose = () => {
    const dika = dikaThemata();
    L.ananeosi(dika.map(t => t.thema));
    kefali.textContent = titlosListas(kwd, anoixtaThemata(dika).length);
  };
  A = apothikiThematon({ vasi, ergo: ergoId, kleidi: `pagonis.meleti.themata:${ergoId}`, apothiki, sfalma: pes,
    allagi: l => { themata = l; ananeose(); } });
  themata = A.themata(); ananeose();

  function kleiseForma() { fo.hidden = true; fo.reset(); ts.value = 'Σημαντικό'; pes(''); G?.ananeose(); }
  function anoixeForma() {
    if (!syggrafeas) { pes(KEIMENA.xorisSyndesi); return; }
    const e = P.epilegmena();
    if (!e.gid.length) { pes(KEIMENA.xorisEpilogi); return; }
    stoixeia.textContent = `${e.gid.length} ${e.gid.length === 1 ? 'στοιχείο' : 'στοιχεία'}${e.xoris_gid ? ` · ${e.xoris_gid} χωρίς IfcGuid δεν μπαίνουν` : ''} · μπαίνουν και η όψη με στιγμιότυπο.`;
    pes(''); fo.hidden = false; G?.krypse(); tt.focus();
  }
  koumpi.onclick = () => (fo.hidden ? anoixeForma() : kleiseForma());
  akyro.onclick = kleiseForma;
  G = grigoroThemaV3(doc, { goneas, v3, anoixe: anoixeForma, energo: () => fo.hidden });
  fo.onsubmit = async ev => {
    ev.preventDefault();
    const titlos = tt.value.trim();
    if (!titlos) { pes(KEIMENA.xorisTitlo); tt.focus(); return; }
    let st = null; try { st = await mikro(P.stigmiotypo()); } catch { /* θέμα χωρίς εικόνα */ }
    const arg = { titlos, entoli: te.value.trim() || null, typos: tp.value, stoixeia: P.epilegmena().gid, opsi: P.opsi(titlos.slice(0, 80)),
      syggrafeas, ypefthynos: ty.value, sovarotita: ts.value, stigmiotypo: st, kwd, styl: styl() };
    const t = neoThemaMeletis(arg) || neoThemaMeletis({ ...arg, stigmiotypo: null });
    if (!t) { pes(KEIMENA.asyn); return; }
    const p = A.prosthese(t);
    if (!A.koini && !(await p)) return;
    kleiseForma();
    p.then(k => pes(k ? (A.koini ? 'Το θέμα αποθηκεύτηκε στην κοινή βάση του έργου.' : 'Το θέμα αποθηκεύτηκε σε αυτόν τον φυλλομετρητή.') : ''));
  };

  return {
    anoixeForma, kleiseForma, themata: dikaThemata,
    katastrofi() { koumpi.remove(); pan.remove(); L.katastrofi?.(); G.katastrofi(); },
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
  koumpi.style.cssText = 'position:absolute;left:0;top:0;z-index:4;padding:4px 10px;border-radius:14px;border:1px solid #fff;background:#c2410c;color:#fff;font:600 13px/1.2 system-ui,sans-serif;box-shadow:0 2px 6px rgba(0,0,0,.3);cursor:pointer;white-space:nowrap';
  const menou = doc.createElement('div');
  menou.className = 'meleti-v3-menou'; menou.setAttribute('role', 'menu'); menou.setAttribute('aria-label', 'Ενέργειες στο 3D');
  menou.hidden = true;
  menou.style.cssText = 'position:absolute;left:0;top:0;z-index:6;display:flex;flex-direction:column;min-width:170px;padding:4px;border-radius:6px;background:var(--panel,#fff);color:var(--text,#111);border:1px solid var(--border,#bbb);box-shadow:0 4px 14px rgba(0,0,0,.25)';
  goneas.append(koumpi, menou);

  const epilegmena = () => { try { return v3?.epilogi?.epilegmena?.() || []; } catch { return []; } };
  function koutiEpilogis() {
    const sel = epilegmena(), k = v3?.eswteriko?.camera;
    if (!sel.length || !cv || !k) return null;
    const bb = enosiKoution(sel.map(({ orofos, id }) => v3.stoixeia?.(orofos)?.[id]?.bb));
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
      b.style.cssText = `text-align:left;padding:6px 10px;border:0;border-radius:4px;background:transparent;color:inherit;font:inherit;cursor:pointer${m.energo ? '' : ';opacity:.5;cursor:default'}`;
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
