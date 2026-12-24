// ΘΕΜ-ΦΟΡΜΑ-01 (#535): ΜΙΑ φόρμα «Νέο θέμα» για όλες τις σελίδες (κτίριο: κάτοψη + 3D, μελέτη διαμερίσματος: 3D / 2D).
// Πρότυπο (Κ-108): BCF 3.0 (buildingSMART) με ένα component θέματος, όπως ACC Issues / BIMcollab Zoom / Revizto: ίδια φόρμα σε
// κάθε viewer, αλλάζει μόνο το πλαίσιο. Ίδια πεδία, σειρά, ετικέτες, εικονίδια, κουμπιά, πρόταση τίτλου (Tab), πλαίσιο
// (plaisio_thematos.js), «Από προηγούμενο», Υπαγόρευση (foni.js) και ίδια λίστα «Υπεύθυνος» (EIDIKOTITES + onomaEidikotitas).
// Η σελίδα δίνει μόνο: το πλαίσιο του θέματος στο άνοιγμα, τα πρόσφατα κείμενα, και τι γίνεται στην αποθήκευση· η μελέτη
// προσθέτει τα δικά της πεδία (ακίνητο, όψη) με `prostheta`. Το θέμα το φτιάχνει πάντα η themaDiorthosis (themata_bcf.js).
// Τα id των πεδίων = πρόθεμα + κατάληξη· με πρόθεμα «v3th» είναι ακριβώς τα id της σελίδας ελέγχων (#v3thf, #v3tht, …).
import { EIDIKOTITES, SOVAROTITES, TYPOI_XEIROKINITON, onomaEidikotitas } from './themata.js';
import { dlPlaisiou, protinomenosTitlos } from './plaisio_thematos.js';
import { ypostirixiFonis, anagnorisiFonis, valeStoDromea } from './foni.js';

export const KEIMENA_FORMAS = Object.freeze({
  titlos: 'Τίτλος', entoli: 'Εντολή διόρθωσης', proigoumeno: 'Από προηγούμενο', typos: 'Τύπος', typosT: 'Τύπος θέματος (BCF TopicType)',
  sovarotita: 'Σοβαρότητα', ypefthynos: 'Υπεύθυνος', apothikefsi: 'Αποθήκευση θέματος', akyro: 'Άκυρο',
  foni: '🎤 Υπαγόρευση', foniStop: '■ Ακούω… (σταμάτα)',
  foniT: 'Υπαγόρευση με τη φωνή (ελληνικά): το κείμενο μπαίνει στον δρομέα· κρατιέται μόνο το κείμενο, ποτέ ήχος · Esc: τέλος',
  foniOxi: 'Η αναγνώριση φωνής δεν ξεκίνησε.', protasi: t => `Προτεινόμενος: ${t} (Tab για αποδοχή)`,
  xorisTitlo: 'Γράψε τίτλο.', forma: 'Νέο θέμα', plaisio: 'Πλαίσιο (αυτόματο)', prostheta: 'Μελέτη',
});

/** Η σειρά των μερών της φόρμας (ίδια σε κάθε σελίδα· τα «prostheta» υπάρχουν μόνο όπου η σελίδα τα δίνει). */
export const SEIRA_FORMAS = Object.freeze(['perilipsi', 'plaisio', 'prostheta', 'titlos', 'entoli', 'proigoumeno', 'foni', 'typos', 'sovarotita', 'ypefthynos', 'apothikefsi', 'akyro']);
/** Προεπιλεγμένη σοβαρότητα (BCF Priority). */
export const SOVAROTITA_PROEPILOGI = 'Σημαντικό';

/** Τα id των πεδίων για ένα πρόθεμα· «v3th» = τα id της σελίδας ελέγχων. */
export function idsFormas(prothema = 'v3th') {
  const p = String(prothema);
  return Object.freeze({ forma: p + 'f', perilipsi: p + 'fn', titlos: p + 't', entoli: p + 'e', proigoumeno: p + 'prev', foni: p + 'mic',
    foniN: p + 'micn', typos: p + 'tp', sovarotita: p + 'sv', ypefthynos: p + 'y', akyro: p + 'fa' });
}

/** Οι επιλογές «Υπεύθυνος»: ΜΙΑ λίστα για όλες τις σελίδες (κωδικός BCF AssignedTo → όνομα ειδικότητας, ΘΕΜ-ΕΙΔ). */
export const epilogesYpefthynou = () => EIDIKOTITES.map(k => ({ timi: k, onoma: onomaEidikotitas(k) }));

/**
 * Θέση αναδυόμενης φόρμας μεγέθους {w, h} στο σημείο {x, y} μέσα σε παράθυρο {vw, vh}, ΠΟΤΕ πάνω από τη γραμμή εργαλείων:
 * το πάνω όριο είναι `pano` (px, το κάτω άκρο της γραμμής εργαλείων). Αν η φόρμα δεν χωρά, παίρνει maxHeight και κυλά μέσα της
 * (όπως τα αναδυόμενα του ACC / BIMcollab: δεν σκεπάζουν ποτέ τη γραμμή εργαλείων).
 */
export function thesiFormas({ x, y }, { w, h }, { vw, vh }, { pano = 0, akri = 4 } = {}) {
  const ano = Math.max(akri, pano + akri), maxHeight = Math.max(0, vh - akri - ano);
  const ypsos = Math.min(h, maxHeight);
  let left = x, top = y;
  if (left + w > vw - akri) left = x - w;
  if (top + ypsos > vh - akri) top = y - ypsos;
  left = Math.max(akri, Math.min(left, vw - akri - w));
  top = Math.max(ano, Math.min(top, vh - akri - ypsos));
  return { left: Math.round(left), top: Math.round(top), maxHeight: Math.round(maxHeight) };
}

// ADR-0017 (#644): μόνο tokens και κλάσεις του koino.css, χωρίς εφεδρικά hex. Πεδία = .k-pedio, «Αποθήκευση» =
// .k-btn .k-btn--kyrio, τα υπόλοιπα κουμπιά = .k-btn· το πατημένο μικρόφωνο (aria-pressed=true) παίρνει τη σήμανση
// του .k-btn[aria-pressed="true"] (WAI-ARIA APG, Button), όχι δική του.
const STYL = `
.forma-thematos{display:grid;gap:var(--sp-2);margin:var(--sp-2) 0;padding:var(--sp-2);color:var(--ink);border:1px solid var(--line);border-radius:var(--r-md);font-size:var(--fs-sm)}
.forma-thematos[hidden],.forma-thematos [hidden]{display:none!important}
.forma-thematos label{display:grid;gap:2px}
.forma-thematos .v3th-r{display:flex;flex-wrap:wrap;gap:var(--sp-2);align-items:end}
.forma-thematos .forma-thematos-perilipsi{margin:0;font-size:var(--fs-xs)}
.forma-thematos .v3-plaisio{display:grid;grid-template-columns:auto 1fr;gap:1px var(--sp-2);margin:0;padding:var(--sp-1) var(--sp-2);font-size:var(--fs-xs);border:1px solid var(--line);border-radius:var(--r-sm)}
.forma-thematos .v3-plaisio dt{color:var(--mute)}.forma-thematos .v3-plaisio dd{margin:0;overflow-wrap:anywhere}
.forma-thematos .k2-foni{align-items:center}.forma-thematos .k2-foni-n{font-size:var(--fs-xs);color:var(--mute)}.forma-thematos .k2-foni-n:empty{display:none}`;

function valeStyl(doc) {
  if (!doc?.head || [...(doc.head.children || [])].some(x => x.id === 'forma-thematos-styl')) return;
  const s = doc.createElement('style'); s.id = 'forma-thematos-styl'; s.textContent = STYL; doc.head.append(s);
}

/**
 * Στήνει τη φόρμα «Νέο θέμα» (ή γεμίζει ένα υπάρχον κενό <form>, π.χ. το #v3thf της σελίδας ελέγχων).
 * @param doc έγγραφο της σελίδας
 * @param r {prothema: πρόθεμα των id, forma: υπάρχον <form> (αλλιώς νέο), prostheta: [{id, etiketa, timi()}] δικά της πεδία μόνο
 *   για ανάγνωση (μελέτη: ακίνητο, όψη), foniEnergi: αν επιτρέπεται υπαγόρευση (προεπιλογή: μόνο http(s)), parathyro,
 *   pes(minima): μηνύματα, apothikefsi(timi): async, true = κλείνει η φόρμα, akyro(): στο «Άκυρο» / Esc}
 * @returns {{forma, pedia, anoixe({perilipsi, plaisio, prosfata}), kleise(), timi(), plaisio(), katastrofi()}}
 */
export function formaThematos(doc, { prothema = 'v3th', forma = null, prostheta = [], parathyro = doc?.defaultView ?? null,
  foniEnergi = /^https?:$/.test(parathyro?.location?.protocol ?? ''), pes = () => {}, apothikefsi = async () => true, akyro = () => {} } = {}) {
  const K = KEIMENA_FORMAS, I = idsFormas(prothema);
  const el = (tag, attrs = {}, txt) => {
    const e = doc.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) { if (k === 'className') e.className = v; else e.setAttribute(k, v); }
    if (txt != null) e.textContent = txt;
    return e;
  };
  const etiketa = (txt, kontrol, attrs) => { const l = el('label', attrs, txt); l.append(kontrol); return l; };
  const epilogi = (sel, l) => { for (const { timi, onoma, pro } of l) { const o = el('option', {}, onoma); o.value = timi; if (pro) { o.defaultSelected = true; o.selected = true; } sel.append(o); } return sel; };

  valeStyl(doc);
  const fo = forma || el('form');
  fo.id = I.forma; fo.hidden = true; fo.setAttribute('aria-label', K.forma); fo.noValidate = true; fo.setAttribute('novalidate', '');
  if (!String(fo.className || '').split(/\s+/).includes('forma-thematos')) fo.className = `${fo.className || ''} forma-thematos`.trim();
  fo.replaceChildren();

  const perilipsi = el('p', { id: I.perilipsi, className: 'forma-thematos-perilipsi' });
  const plEl = el('div', { className: 'v3-plaisio-forma' });
  const prEl = el('div', { className: 'v3-forma-prostheta' });
  const titlos = el('input', { id: I.titlos, className: 'k-pedio', type: 'text', maxlength: '200', autocomplete: 'off' });
  const entoli = el('textarea', { id: I.entoli, className: 'k-pedio', rows: '3', maxlength: '4000' });
  const prev = epilogi(el('select', { id: I.proigoumeno, className: 'k-pedio' }), [{ timi: '', onoma: '—' }]);
  const prevL = etiketa(K.proigoumeno, prev, { className: 'v3th-prev' }); prevL.hidden = true;
  const mic = el('button', { id: I.foni, className: 'k-btn', type: 'button', 'aria-pressed': 'false', title: K.foniT }, K.foni); mic.hidden = true;
  const micn = el('span', { id: I.foniN, className: 'k2-foni-n', role: 'status' });
  const typos = epilogi(el('select', { id: I.typos, className: 'k-pedio', title: K.typosT }), TYPOI_XEIROKINITON.map((t, i) => ({ timi: t, onoma: t, pro: i === 0 })));
  const typosL = el('label', { for: I.typos }, K.typos);
  const sovarotita = epilogi(el('select', { id: I.sovarotita, className: 'k-pedio' }), SOVAROTITES.map(s => ({ timi: s, onoma: s, pro: s === SOVAROTITA_PROEPILOGI })));
  const ypefthynos = epilogi(el('select', { id: I.ypefthynos, className: 'k-pedio' }), epilogesYpefthynou());
  const ok = el('button', { type: 'submit', className: 'k-btn k-btn--kyrio' }, K.apothikefsi);
  const ak = el('button', { id: I.akyro, className: 'k-btn', type: 'button' }, K.akyro);
  const grammi = (...x) => { const d = el('div', { className: 'v3th-r' }); d.append(...x); return d; };
  const foniR = grammi(mic, micn); foniR.className = 'v3th-r k2-foni';
  fo.append(perilipsi, plEl, prEl, etiketa(K.titlos, titlos), etiketa(K.entoli, entoli), prevL, foniR,
    grammi(typosL, typos), grammi(etiketa(K.sovarotita, sovarotita), etiketa(K.ypefthynos, ypefthynos)), grammi(ok, ak));

  let plaisio = null, prinEstiasi = null, apothikevei = false;
  const protasi = () => (plaisio ? protinomenosTitlos(plaisio) : '');
  function deixePlaisio() {
    const dl = plaisio ? dlPlaisiou(doc, plaisio, { titlos: K.plaisio }) : null;
    plEl.replaceChildren(...(dl ? [dl] : []));
    const pt = protasi();
    titlos.placeholder = pt ? K.protasi(pt) : '';
  }
  function deixeProstheta() {
    const l = (prostheta || []).map(p => ({ k: p.etiketa, v: String((typeof p.timi === 'function' ? p.timi() : p.timi) ?? '').trim(), id: p.id }))
      .filter(x => x.v);
    if (!l.length) { prEl.replaceChildren(); return; }
    const dl = el('dl', { className: 'v3-plaisio', 'aria-label': K.prostheta });
    for (const x of l) { const dt = el('dt', {}, x.k), dd = el('dd', {}, x.v); if (x.id) dd.dataset.pedio = x.id; dl.append(dt, dd); }
    prEl.replaceChildren(dl);
  }

  const sbise = [];
  const akoue = (t, typ, f) => { t.addEventListener(typ, f); sbise.push(() => t.removeEventListener(typ, f)); };
  // Tab ή → σε ΚΕΝΟ τίτλο = αποδοχή του προτεινόμενου (όπως Gmail / VS Code)· αλλιώς τα πλήκτρα ως συνήθως
  akoue(titlos, 'keydown', e => {
    if ((e.key !== 'Tab' && e.key !== 'ArrowRight') || e.shiftKey || e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return;
    const pt = protasi();
    if (titlos.value !== '' || !pt) return;
    e.preventDefault(); titlos.value = pt.slice(0, titlos.maxLength > 0 ? titlos.maxLength : pt.length);
    try { titlos.setSelectionRange(titlos.value.length, titlos.value.length); } catch { /* τίποτα */ }
  });
  akoue(titlos, 'input', () => titlos.removeAttribute('aria-invalid'));
  prev.onchange = () => { if (prev.value) { entoli.value = prev.value; entoli.focus(); } prev.value = ''; };

  // Υπαγόρευση στην «Εντολή διόρθωσης»: Web Speech API, ελληνικά, ΜΟΝΟ κείμενο· όπου δεν υποστηρίζεται, το κουμπί μένει κρυφό
  let akouei = null;
  const micKatastasi = on => { mic.setAttribute('aria-pressed', String(on)); mic.textContent = on ? K.foniStop : K.foni; };
  function micStop() { const a = akouei; akouei = null; if (a) try { a.stamata(); } catch { /* τίποτα */ } micKatastasi(false); }
  if (foniEnergi && ypostirixiFonis(parathyro)) {
    mic.hidden = false;
    mic.onclick = () => {
      if (akouei) { micStop(); return; }
      const orio = entoli.maxLength > 0 ? entoli.maxLength : Infinity;
      let pro = entoli.value.slice(0, entoli.selectionStart), meta = entoli.value.slice(entoli.selectionEnd);
      const a = anagnorisiFonis({ parathyro, glossa: 'el-GR',
        oteKeimeno: ({ telika, endiamesa }) => {
          if (akouei !== a) return;
          if (!telika) { micn.textContent = endiamesa ? '… ' + endiamesa : a.endeixi; return; }
          const r = valeStoDromea(pro, telika, meta, orio);
          entoli.value = r.keimeno; entoli.setSelectionRange(r.thesi, r.thesi);
          pro = r.keimeno.slice(0, r.thesi); meta = r.keimeno.slice(r.thesi); micn.textContent = a.endeixi;
        },
        oteTelos: () => { if (akouei === a) { akouei = null; micKatastasi(false); } },
        oteSfalma: m => { micn.textContent = m; if (akouei === a) { akouei = null; micKatastasi(false); } } });
      if (!a) return;
      akouei = a; micKatastasi(true);
      try { a.arxise(); micn.textContent = a.endeixi; } catch { akouei = null; micKatastasi(false); micn.textContent = K.foniOxi; }
      entoli.focus();
    };
  }
  akoue(fo, 'keydown', e => {
    if (e.key === 'Escape') {
      e.preventDefault();
      if (akouei) micStop(); else { kleise(); akyro(); }
    }
    e.stopPropagation();   // τα γράμματα της φόρμας δεν φτάνουν στις συντομεύσεις της σελίδας / του 3D
  });

  const timi = () => ({
    titlos: titlos.value.trim() || protasi(), entoli: entoli.value.trim() || null, typos: typos.value,
    sovarotita: sovarotita.value, ypefthynos: ypefthynos.value, plaisio,
  });
  function anoixe({ perilipsi: p = '', plaisio: pl = null, prosfata = [] } = {}) {
    if (fo.hidden) prinEstiasi = doc.activeElement ?? null;   // για επιστροφή της εστίασης στο κλείσιμο (WAI-ARIA APG)
    perilipsi.textContent = p || '';
    plaisio = pl || null; deixePlaisio(); deixeProstheta();
    const kk = (prosfata || []).filter(Boolean);
    prev.replaceChildren(...[{ timi: '', onoma: '—' }, ...kk.map(k => ({ timi: k, onoma: k.length > 80 ? k.slice(0, 79) + '…' : k }))]
      .map(({ timi: v, onoma }) => { const o = el('option', {}, onoma); o.value = v; return o; }));
    prevL.hidden = !kk.length;
    fo.hidden = false;
    try { titlos.focus(); } catch { /* τίποτα */ }
  }
  function kleise() {
    micStop(); micn.textContent = '';
    const ixe = fo.contains?.(doc.activeElement) ?? false;
    fo.hidden = true; fo.reset(); titlos.removeAttribute('aria-invalid');
    plaisio = null; deixePlaisio();
    const p = prinEstiasi; prinEstiasi = null;
    if (ixe && p && p.isConnected !== false && typeof p.focus === 'function') try { p.focus(); } catch { /* τίποτα */ }
  }
  ak.onclick = () => { kleise(); akyro(); };
  fo.onsubmit = async ev => {
    ev?.preventDefault?.();
    if (apothikevei) return;   // φύλαξη από διπλή υποβολή (διπλό κλικ / Enter)
    const t = timi();
    if (!t.titlos) { titlos.setAttribute('aria-invalid', 'true'); pes(K.xorisTitlo); titlos.focus(); return; }
    apothikevei = true; ok.disabled = true;
    try { if (await apothikefsi(t)) kleise(); } finally { apothikevei = false; ok.disabled = false; }
  };

  return {
    forma: fo, ids: I,
    pedia: { perilipsi, plaisio: plEl, prostheta: prEl, titlos, entoli, proigoumeno: prev, foni: mic, typos, sovarotita, ypefthynos, apothikefsi: ok, akyro: ak },
    anoixe, kleise, timi, plaisio: () => plaisio, anoixti: () => !fo.hidden,
    katastrofi() { micStop(); sbise.forEach(f => f()); if (!forma) fo.remove(); },
  };
}
