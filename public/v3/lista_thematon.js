// ΣΥΝ-01 φάση 2 (#56): λίστα θεμάτων BCF στο 3D, με φίλτρο σοβαρότητας (Κρίσιμο / Σημαντικό / Μικρό, με μετρητές),
// αλλαγή κατάστασης και υπεύθυνου, και άνοιγμα θέματος = όψη του (viewpoint BCF 3.0, opseis.js) + επιλογή των στοιχείων του
// (BCF Components = IfcGuid του IFC, epilogi.vres). Τα θέματα ΔΕΝ αποθηκεύονται εδώ: κάθε αλλαγή πάει στη σελίδα με allagi(θέμα),
// και η σελίδα αποφασίζει πού γράφεται. Όπως το dentro.js: εμφάνιση ΜΕΣΑ σε δοχείο της σελίδας, κλάσεις v3-themata-*.
import { ftiaxeSyndesmo } from './syndesmos_thematos.js';
import { EIDIKOTITES, KATASTASEIS, SOVAROTITES, egkyroThema, filtroSovarotitas } from './themata.js';

/**
 * Τα στοιχεία του θέματος στους ΦΟΡΤΩΜΕΝΟΥΣ ορόφους.
 * @returns {{vrethikan: {orofos: string, id: number}[], leipoun: string[]}}  leipoun = IfcGuid χωρίς στοιχείο
 */
export function stoixeiaThematos(v3, thema) {
  const vrethikan = [], leipoun = [];
  for (const g of thema.stoixeia) {
    const v = v3.epilogi.vres(g);
    if (v.length) vrethikan.push(...v); else leipoun.push(g);
  }
  return { vrethikan, leipoun };
}

/**
 * Άνοιγμα θέματος: πρώτα η όψη του, αν έχει (φορτώνει όροφο, τομή, ορατότητα, κάμερα), ΜΕΤΑ η επιλογή των στοιχείων του,
 * ώστε να βρεθούν και στοιχεία ορόφου που μόλις φορτώθηκε. Θέμα χωρίς στοιχεία που να βρίσκονται = καμία επιλογή.
 * @returns {Promise<{ok: boolean, akyri?: boolean, minima?: string|null, epilegmena?: number, leipoun?: string[]}>}
 */
export async function anoixeThema(v3, thema, opsi = null) {
  const t = egkyroThema(thema);
  if (!t) return { ok: false, minima: 'Το θέμα δεν διαβάζεται.' };
  let minima = null;
  if (opsi) {
    const r = await v3.opsi.anoixe(opsi);
    if (r.akyri) return { ok: true, akyri: true };   // στο μεταξύ ζητήθηκε άλλη όψη: ισχύει εκείνη
    if (!r.ok) minima = r.minima;
  }
  const { vrethikan, leipoun } = stoixeiaThematos(v3, t);
  v3.epilogi.polla(vrethikan, 'nea', 'themata');
  return { ok: !minima, minima, epilegmena: vrethikan.length, leipoun };
}

const leipounKeimeno = n => (n === 1 ? 'Δεν βρέθηκε 1 στοιχείο' : `Δεν βρέθηκαν ${n} στοιχεία`) + ' του θέματος στους φορτωμένους ορόφους.';

/**
 * Εμφάνιση της λίστας μέσα στο `doxeio`. Φίλτρο: κουμπιά-εναλλαγές (aria-pressed) ανά σοβαρότητα· κανένα πατημένο = όλα.
 * Σειρά: σοβαρότητα, κατάσταση, τίτλος (themata.taxinomisi). Άκυρα θέματα δεν φαίνονται.
 * @param {HTMLElement} doxeio
 * @param {object} v3  ο viewer (epilogi, opsi)
 * @param {{allagi?: (thema: object) => void, opsiGia?: (guid: string) => object|null, keimena?: object}} [rythmiseis]
 *   allagi: κάθε έγκυρη αλλαγή κατάστασης / υπεύθυνου · opsiGia: η αποθηκευμένη όψη του θέματος (ή null)
 * @returns {{ananeosi(themata: object[]): void, themata(): object[], katastrofi(): void}}
 */
export function listaThematonUI(doxeio, v3, { allagi = () => {}, opsiGia = () => null, keimena = {} } = {}) {
  const K = {
    lista: 'Θέματα ελέγχου', filtro: 'Φίλτρο σοβαρότητας', kanena: 'Κανένα θέμα.', kanenaFiltro: 'Κανένα θέμα με αυτή τη σοβαρότητα.',
    katastasi: 'Κατάσταση', ypefthynos: 'Υπεύθυνος', anoixe: 'Δείξε το θέμα στο 3D', antigrafi: 'Αντιγραφή συνδέσμου θέματος', antigraftike: 'Ο σύνδεσμος αντιγράφηκε.', apotyxia: 'Δεν φτιάχτηκε σύνδεσμος για αυτή τη σελίδα.', ...keimena,
  };
  const egg = doxeio.ownerDocument;
  const el = (tag, cls, txt) => { const e = egg.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

  const riza = el('section', 'v3-themata');
  riza.setAttribute('aria-label', K.lista);
  const filtra = el('div', 'v3-themata-filtra');
  filtra.setAttribute('role', 'group'); filtra.setAttribute('aria-label', K.filtro);
  const koumpia = SOVAROTITES.map(s => {
    const b = el('button', 'v3-themata-chip'); b.type = 'button'; b.dataset.sovarotita = s; b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => {
      if (epiloges.has(s)) epiloges.delete(s); else epiloges.add(s);
      zografise();
    });
    return b;
  });
  filtra.append(...koumpia);
  const lista = el('ul', 'v3-themata-lista');
  lista.setAttribute('aria-label', K.lista);
  const minima = el('p', 'v3-themata-minima'); minima.setAttribute('role', 'status');
  riza.append(filtra, lista, minima);
  doxeio.append(riza);

  let themata = [];
  const epiloges = new Set();

  function epilogi(onoma, times, timi, allaxe) {
    const s = el('select', `v3-themata-${onoma}`);
    s.setAttribute('aria-label', K[onoma]);
    for (const x of times) { const o = el('option', null, x); o.value = x; o.selected = x === timi; s.append(o); }
    s.addEventListener('change', () => allaxe(s.value));
    return s;
  }

  /** Αλλαγή ενός πεδίου: μόνο αν το θέμα μένει έγκυρο· η σελίδα το μαθαίνει με allagi(). */
  function allaxePedio(guid, pedio, timi) {
    const i = themata.findIndex(t => t.guid === guid);
    const neo = i < 0 ? null : egkyroThema({ ...themata[i], [pedio]: timi });
    if (!neo) { zografise(); return; }
    themata[i] = neo;
    allagi(neo);
    zografise(guid, pedio);
  }

  function grammi(t) {
    const g = el('li', 'v3-themata-gr');
    g.dataset.guid = t.guid; g.dataset.sovarotita = t.sovarotita; g.dataset.katastasi = t.katastasi;
    const sov = el('span', 'v3-themata-sov', t.sovarotita);
    const anoixe = el('button', 'v3-themata-anoixe', t.titlos); anoixe.type = 'button';
    anoixe.title = `${K.anoixe} · ${t.kanonas.kodikos} · ${t.kanonas.arthro}`;
    anoixe.addEventListener('click', async () => {
      const r = await anoixeThema(v3, t, opsiGia(t.guid));
      if (r.akyri) return;
      const leipoun = r.leipoun?.length ? leipounKeimeno(r.leipoun.length) : '';
      minima.textContent = [r.minima, leipoun].filter(Boolean).join(' ');
    });
    const kan = el('span', 'v3-themata-kanonas', t.kanonas.kodikos); kan.title = t.kanonas.arthro;
    const syn = el('button', 'v3-themata-syndesmos', '🔗'); syn.type = 'button'; syn.title = K.antigrafi; syn.setAttribute('aria-label', K.antigrafi);
    syn.addEventListener('click', async () => {
      const s = ftiaxeSyndesmo(egg.defaultView.location.href, t.guid);
      if (!s) { minima.textContent = K.apotyxia; return; }   // σελίδα που δεν είναι http(s): κανένας σύνδεσμος
      try { await egg.defaultView.navigator.clipboard.writeText(s); minima.textContent = K.antigraftike; }
      catch { minima.textContent = s; }   // χωρίς πρόχειρο (http, άρνηση): δείχνεται ο σύνδεσμος να τον αντιγράψει με το χέρι
    });
    g.append(sov, anoixe, kan, syn,
      epilogi('katastasi', KATASTASEIS, t.katastasi, v => allaxePedio(t.guid, 'katastasi', v)),
      epilogi('ypefthynos', EIDIKOTITES, t.ypefthynos, v => allaxePedio(t.guid, 'ypefthynos', v)));
    return g;
  }

  /** Ξαναφτιάχνει τη λίστα· estiasi = [guid, πεδίο]: η εστίαση μένει στο ίδιο πεδίο του ίδιου θέματος (που ίσως άλλαξε θέση). */
  function zografise(...estiasi) {
    const { themata: orata, metrisi } = filtroSovarotitas(themata, epiloges);
    koumpia.forEach(b => {
      const s = b.dataset.sovarotita;
      b.textContent = `${s} (${metrisi[s]})`;
      b.setAttribute('aria-pressed', String(epiloges.has(s)));
    });
    lista.replaceChildren(...orata.map(grammi));
    if (!orata.length) minima.textContent = themata.length ? K.kanenaFiltro : K.kanena;
    else if (minima.textContent === K.kanena || minima.textContent === K.kanenaFiltro) minima.textContent = '';
    if (estiasi.length) lista.querySelector(`[data-guid="${estiasi[0]}"] .v3-themata-${estiasi[1]}`)?.focus();
  }

  zografise();
  return {
    /** Νέα θέματα από τη σελίδα (π.χ. μετά από φόρτωση)· τα άκυρα αγνοούνται. Το φίλτρο μένει. */
    ananeosi(nea) { themata = (nea || []).map(egkyroThema).filter(Boolean); zografise(); },
    themata: () => themata.map(t => egkyroThema(t)),
    /** Άνοιγμα θέματος με το guid του (σύνδεσμος κοινοποίησης): όψη + επιλογή. false αν το θέμα δεν υπάρχει στη λίστα. */
    async anoixe(guid) {
      const t = themata.find(x => x.guid === guid);
      if (!t) return false;
      const r = await anoixeThema(v3, t, opsiGia(t.guid));
      if (!r.akyri) minima.textContent = [r.minima, r.leipoun?.length ? leipounKeimeno(r.leipoun.length) : ''].filter(Boolean).join(' ');
      return true;
    },
    katastrofi() { riza.remove(); themata = []; },
  };
}
