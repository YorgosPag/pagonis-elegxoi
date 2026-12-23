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

export const KEIMENA = Object.freeze({
  koumpi: 'Θέμα', koumpiT: 'Νέο θέμα από τα επιλεγμένα στοιχεία του ακινήτου, με την όψη και στιγμιότυπο',
  titlos: 'Τίτλος', entoli: 'Εντολή διόρθωσης', typos: 'Τύπος', sovarotita: 'Σοβαρότητα', ypefthynos: 'Υπεύθυνος',
  apothikevse: 'Αποθήκευση', akyro: 'Άκυρο',
  xorisSyndesi: 'Χωρίς σύνδεση δεν γράφεις θέμα.',
  xorisEpilogi: 'Διάλεξε πρώτα στοιχείο στο 3D (κλικ· Ctrl + κλικ για πολλά) και ξαναπάτα «Θέμα».',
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

/**
 * Το κέλυφος πάνω στον καμβά της μελέτης: κουμπί «Θέμα» (.meleti-v3-thema), φόρμα και λίστα ανοιχτών θεμάτων του ακινήτου.
 * @param doc έγγραφο της σελίδας
 * @param r {goneas (το πλαίσιο του 3D), koumpiGoneas (πού μπαίνει το κουμπί), v3, kwd, styl: () => 'sxhmatiko'|'realistiko',
 *   xoroi: features του GLB χώρων του ακινήτου, vasi: { ergo, xristis, fb } | null (κοινή βάση), ergo, apothiki (localStorage),
 *   mikro: async url => μικρότερο στιγμιότυπο}
 * @returns {{anoixeForma(), kleiseForma(), themata(), katastrofi()}}
 */
export function themataMeletis(doc, { goneas, koumpiGoneas = goneas, v3, kwd, styl = () => null, xoroi = [], vasi = null, ergo = '', apothiki = null, mikro = mikroStigmiotypo(doc) } = {}) {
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
  koumpiGoneas.append(koumpi);

  const pan = el('section', 'meleti-v3-themata');
  pan.setAttribute('aria-label', 'Θέματα του ακινήτου');
  pan.style.cssText = 'position:absolute;right:12px;bottom:12px;width:min(340px,92%);max-height:62%;overflow:auto;padding:8px;border-radius:8px;background:var(--panel,#fff);color:var(--text,#111);border:1px solid var(--border,#bbb);z-index:3';
  const kefali = el('h3', null, titlosListas(kwd, 0)); kefali.style.cssText = 'margin:0 0 6px;font-size:14px';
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
  pan.append(kefali, minima, fo, lista);
  goneas.append(pan);
  pan.addEventListener('keydown', e => e.stopPropagation());   // τα γράμματα της φόρμας δεν φτάνουν στις συντομεύσεις της σελίδας

  let themata = [], A = null;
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

  function kleiseForma() { fo.hidden = true; fo.reset(); ts.value = 'Σημαντικό'; pes(''); }
  function anoixeForma() {
    if (!syggrafeas) { pes(KEIMENA.xorisSyndesi); return; }
    const e = P.epilegmena();
    if (!e.gid.length) { pes(KEIMENA.xorisEpilogi); return; }
    stoixeia.textContent = `${e.gid.length} ${e.gid.length === 1 ? 'στοιχείο' : 'στοιχεία'}${e.xoris_gid ? ` · ${e.xoris_gid} χωρίς IfcGuid δεν μπαίνουν` : ''} · μπαίνουν και η όψη με στιγμιότυπο.`;
    pes(''); fo.hidden = false; tt.focus();
  }
  koumpi.onclick = () => (fo.hidden ? anoixeForma() : kleiseForma());
  akyro.onclick = kleiseForma;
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
    katastrofi() { koumpi.remove(); pan.remove(); L.katastrofi?.(); },
  };
}
