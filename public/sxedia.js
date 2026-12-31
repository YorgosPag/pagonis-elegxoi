// Σελίδα «Σχέδια άδειας»: η λίστα (κατάλογος ελέγχου της άδειας), τα στοιχεία του σχεδίου και η εκτύπωση του φύλλου.
// Τα κομμάτια (γραμμή λίστας, σήμα, στοιχεία, εκτύπωση) τα χρησιμοποιεί και η σελίδα «Λεπτομέρειες» (leptomereies.js).
// Μόνο μέθοδοι DOM (textContent), ποτέ innerHTML: ό,τι έρχεται από το ευρετήριο γράφεται ως κείμενο. Καμία καθολική μεταβλητή.
import { imerominiaKeimeno as imerominia } from './leptomereies-koina.js';
import { KATASTASEIS_FYLLOU, KATASTASEIS_MONTELOU, katastasiFyllou, simeiosiMontelou } from './leptomereies-simansi.js';
import { KATASTASEIS, metrisi, omades, tisAdeias } from './sxedia-koina.js';

/**
 * Οι εντολές της σελίδας για την κοινή γραμμή εργαλείων (v3/grammi_ergaleion.js), στο σχήμα του v3/mitroo_entolon.js: ίδια έννοια,
 * ίδιο εικονίδιο με τις άλλες σελίδες (ADR-0017). Το «+» και το «−» μένουν σύμβολα, όπως στην κάτοψη των ελέγχων.
 */
export const ENTOLES_SXEDION = Object.freeze([
  { id: 'sx-lista', onoma: 'Λίστα σχεδίων', eikonidio: 'logout', etiketa: 'panta', epiloges: ['#piso'], syntomefsi: null, perigrafi: 'Πίσω σε όλα τα σχέδια της άδειας.' },
  { id: 'sx-prosarmogi', onoma: 'Προσαρμογή', eikonidio: 'arrows-maximize', etiketa: 'panta', epiloges: ['#prosarmogi'], syntomefsi: { gramma: 'F', pigi: 'grammi' }, perigrafi: 'Όλο το φύλλο στην οθόνη.' },
  { id: 'sx-ektyposi', onoma: 'Εκτύπωση / PDF', eikonidio: 'file-export', etiketa: 'panta', epiloges: ['#ektyposi'], syntomefsi: null, perigrafi: 'Το φύλλο στο μέγεθος χαρτιού του.' },
  { id: 'sx-lipsi', onoma: 'Λήψη SVG', eikonidio: 'device-floppy', etiketa: 'panta', epiloges: ['#lipsi'], syntomefsi: null, perigrafi: 'Το αρχείο του σχεδίου στον υπολογιστή σου.' },
  { id: 'sx-lipsi-dwg', onoma: 'Λήψη DWG', eikonidio: 'download', etiketa: 'panta', epiloges: ['#lipsi-dwg'], syntomefsi: null,
    perigrafi: 'Σχέδιο CAD που αλλάζει. Δεν έχει πάνω του τη σήμανση της σελίδας: την κατάσταση τη λέει το όνομα του αρχείου.' },
].map(Object.freeze));
/** Τα κουμπιά που θέλουν ανοιχτό σχέδιο (όχι ο διακόπτης «Ετικέτες», που ζει στην ίδια γραμμή). */
export const KOUMPIA_FYLLOU = '#mikrotera,#megalytera,#prosarmogi,#ektyposi,button#lipsi,#lipsi-dwg';

export function st(doc, tag, klasi, keimeno) {
  const e = doc.createElement(tag);
  if (klasi) e.className = klasi;
  if (keimeno != null) e.textContent = keimeno;
  return e;
}

/** Σήμα κατάστασης από { etiketa, sima }. */
export const sima = (doc, k) => st(doc, 'span', `k-sima k-sima--${k.sima}`, k.etiketa);

/**
 * Τα σήματα ενός σχεδίου για συνεργείο: η κατάστασή του πάντα· το μοντέλο όταν είναι γνωστό και υπάρχει κάτι να προσέξει κανείς
 * (olokliro: και όταν όλα είναι εντάξει).
 */
export function simataKataskevis(doc, s, montelo, olokliro) {
  const k = katastasiFyllou(s, montelo), prosoxi = montelo === 'allaxe' && k !== 'egkrisi_palio';   // εκεί το λέει ήδη η κατάσταση
  const simeiosi = simeiosiMontelou(s, montelo);
  return [KATASTASEIS_FYLLOU[k], s.arxeio && montelo && (olokliro || prosoxi) && KATASTASEIS_MONTELOU[montelo], simeiosi && { etiketa: simeiosi, sima: 'pliroforia' }]
    .filter(Boolean).map(x => sima(doc, x));
}

/** Τα στοιχεία ενός σχεδίου ως ζεύγη [ετικέτα, τιμή], μόνο όσα υπάρχουν. */
export const stoixeia = s => [
  ['Κλίμακα', s.klimaka], ['Αναθεώρηση', s.anatheorisi], ['Ημερομηνία', imerominia(s.imerominia)], ['Πηγή', s.pigi], ['Νομική βάση', s.nomos],
].filter(([, v]) => v);

/** Ζεύγη [ετικέτα, τιμή] ως λίστα όρων. */
export function lexiko(doc, zevgi) {
  const dl = st(doc, 'dl', 'sx-stoixeia');
  for (const [k, v] of zevgi) {
    const g = st(doc, 'div');
    g.append(st(doc, 'dt', null, k), st(doc, 'dd', null, v));
    dl.append(g);
  }
  return dl;
}

/**
 * Μια γραμμή λίστας με κωδικό και όνομα. Σχέδιο με αρχείο = σύνδεσμος (href(id)· απλό κλικ → otanEpilogi(id))· όσα λείπουν
 * δεν πατιούνται. → { li, syndesmos | null }
 */
export function grammi(doc, s, { href, otanEpilogi }) {
  const li = st(doc, 'li', 'sx-sxedio'), titlos = st(doc, s.arxeio ? 'a' : 'span', 'sx-titlos');
  titlos.append(st(doc, 'b', 'sx-kodikos k-entono', s.kodikos), st(doc, 'span', null, s.onoma));
  li.append(titlos);
  if (!s.arxeio) return { li, syndesmos: null };
  titlos.href = href(s.id);
  titlos.addEventListener('click', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || (e.button ?? 0) !== 0) return;   // νέα καρτέλα: ο σύνδεσμος
    e.preventDefault();
    otanEpilogi(s.id);
  });
  return { li, syndesmos: titlos };
}

/**
 * Γράφει τη λίστα μέσα στο `riza`. → { trexon(id | null) } που τονίζει το ανοιχτό σχέδιο.
 */
export function lista(riza, sxedia, { href, otanEpilogi }) {
  const doc = riza.ownerDocument, syndesmoi = new Map(), m = metrisi(sxedia);
  const kefali = st(doc, 'div', 'sx-metrisi');
  kefali.append(st(doc, 'strong', null, m.keimeno));
  const alla = [m.proxeiro && `${m.proxeiro} πρόχειρα`, m.leipei && `${m.leipei} λείπουν`].filter(Boolean).join(' · ');
  if (alla) kefali.append(st(doc, 'span', null, alla));
  const komatia = [kefali];
  for (const o of omades(sxedia)) {
    const t = st(doc, 'section', 'sx-omada');
    t.append(st(doc, 'h2', null, o.etiketa));
    if (!o.sxedia.length) { t.append(st(doc, 'p', 'sx-keno', 'Δεν έχει δηλωθεί σχέδιο.')); komatia.push(t); continue; }
    const ul = st(doc, 'ul');
    for (const s of o.sxedia) {
      const { li, syndesmos } = grammi(doc, s, { href, otanEpilogi });
      if (syndesmos) syndesmoi.set(s.id, syndesmos);
      li.append(sima(doc, KATASTASEIS[s.katastasi]), lexiko(doc, stoixeia(s)));
      ul.append(li);
    }
    t.append(ul);
    komatia.push(t);
  }
  riza.replaceChildren(...komatia);
  return {
    trexon(id) {
      for (const [k, a] of syndesmoi) { if (k === id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }
    },
  };
}

/** Ο τίτλος και τα στοιχεία του ανοιχτού σχεδίου, πάνω από το φύλλο. Όσα δίνονται και σε συνεργεία λένε και εδώ αν επιτρέπεται. */
export function titlosSxediou(riza, s, montelo = null) {
  const doc = riza.ownerDocument;
  if (!s) { riza.replaceChildren(); return; }
  const h = st(doc, 'h1', null, `${s.kodikos} · ${s.onoma}`);
  riza.replaceChildren(h, sima(doc, KATASTASEIS[s.katastasi]), ...(s.kataskevi ? simataKataskevis(doc, s, montelo, true) : []), lexiko(doc, stoixeia(s)));
}

/**
 * Κανόνες εκτύπωσης: μέγεθος χαρτιού ίδιο με το φύλλο, χωρίς περιθώρια, ώστε το PDF να βγαίνει στην κλίμακα του σχεδίου.
 * Χωρίς απόλυτο μέγεθος στο SVG: το χαρτί του εκτυπωτή, οριζόντιο ή όρθιο όπως το φύλλο. Μόνο αριθμοί μπαίνουν στο CSS.
 */
export function cssEktyposis(f) {
  if (!f?.mm) return `@page{size:${f && f.h > f.w ? 'portrait' : 'landscape'};margin:0}`;
  const [w, h] = f.mm.map(v => Number(v.toFixed(3)));
  return `@page{size:${w}mm ${h}mm;margin:0}@media print{html,body{height:${h}mm;overflow:hidden}#fyllo{width:${w}mm!important;height:${h}mm!important;max-height:none}}`;
}

/** Τι δείχνει η σελίδα στον κοινό φορτωτή (sxedia-fortotis.js). Οι «Λεπτομέρειες» δίνουν το δικό τους (leptomereies.js). */
export const SELIDA_ADEIAS = Object.freeze({
  kleidi: 'sxedia', titlos: 'Σχέδια άδειας', dika: tisAdeias, lista, titlosSxediou, entoles: ENTOLES_SXEDION,
});
