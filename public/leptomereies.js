// Σελίδα «Λεπτομέρειες»: τα κατασκευαστικά σχέδια ανά συνεργείο, με φίλτρα και αναζήτηση. Ο προβολέας, η φόρτωση και οι
// γραμμές της λίστας είναι των «Σχεδίων άδειας» (sxedia-fortotis.js, sxedia.js)· εδώ μόνο ό,τι διαφέρει.
// Μόνο μέθοδοι DOM (textContent), ποτέ innerHTML. Καμία καθολική μεταβλητή.
import { KATIGORIES, SYNERGEIA, imerominiaKeimeno as imerominia, onomataMontelon } from './leptomereies-koina.js';
import { pdfFyllou } from './leptomereies-pdf.js';
import { katastasiFyllou } from './leptomereies-simansi.js';
import { ENTOLES_SXEDION, grammi, lexiko, simataKataskevis, st } from './sxedia.js';
import { tisKataskevis } from './sxedia-koina.js';
import { kanonikopoiisi } from './v3/lista_akiniton.js';

const { compare } = new Intl.Collator('el', { numeric: true });

/** «-1» → «Υπόγειο», «0» → «Ισόγειο», «2» → «2ος όροφος», «st» → «Στέγη». */
export function onomaOrofou(id) {
  if (id === 'st') return 'Στέγη';
  const v = Number(id);
  return v > 0 ? `${v}ος όροφος` : v === 0 ? 'Ισόγειο' : v === -1 ? 'Υπόγειο' : `${-v}ο υπόγειο`;
}
const seiraOrofon = (a, b) => (a === 'st') - (b === 'st') || Number(a) - Number(b);
const orofoi = s => s.kataskevi.orofoi;

/** Οι ομάδες φίλτρων. times: οι τιμές ενός σχεδίου, κενό = ισχύει για όλες. Ένα νέο φίλτρο είναι μία γραμμή εδώ. */
export const FILTRA = Object.freeze([
  { kleidi: 'synergeio', etiketa: 'Συνεργείο', times: s => s.kataskevi.synergeia, onoma: v => SYNERGEIA[v], seira: Object.keys(SYNERGEIA) },
  { kleidi: 'ktirio', etiketa: 'Κτίριο', times: s => s.kataskevi.ktiria, onoma: v => v, seira: compare },
  { kleidi: 'orofos', etiketa: 'Όροφος', times: orofoi, onoma: onomaOrofou, seira: seiraOrofon },
  { kleidi: 'katigoria', etiketa: 'Κατηγορία', times: s => [s.kataskevi.katigoria], onoma: v => KATIGORIES[v], seira: Object.keys(KATIGORIES) },
].map(Object.freeze));
// δικό τους πρόθεμα στη διεύθυνση: το «orofos» που ταξιδεύει από άλλη σελίδα (kelyfos.js) δεν κρύβει σχέδια εδώ
const PARAM = k => `f_${k}`;
const PARAM_ANAZITISIS = PARAM('q');

/** Οι τιμές κάθε φίλτρου που υπάρχουν στο ευρετήριο, στη σειρά τους. → { synergeio: [...], … } */
export const timesFiltron = sxedia => Object.fromEntries(FILTRA.map(({ kleidi, times, seira }) => {
  const v = [...new Set(sxedia.flatMap(times))];
  return [kleidi, v.sort(Array.isArray(seira) ? (a, b) => seira.indexOf(a) - seira.indexOf(b) : seira)];
}));

/** Τα ενεργά φίλτρα της διεύθυνσης· τιμή που δεν υπάρχει στο ευρετήριο αγνοείται. → { synergeio: Set, …, q } */
export function filtraApo(search, yparxoun) {
  const p = new URLSearchParams(search);
  const F = { q: p.get(PARAM_ANAZITISIS) ?? '' };
  for (const { kleidi } of FILTRA) F[kleidi] = new Set((p.get(PARAM(kleidi)) ?? '').split(',').filter(v => yparxoun[kleidi].includes(v)));
  return F;
}
/** Τα φίλτρα μέσα στις παραμέτρους μιας διεύθυνσης· οι υπόλοιπες μένουν όπως είναι. */
export function meFiltra(search, F) {
  const p = new URLSearchParams(search);
  const orise = (k, v) => (v ? p.set(k, v) : p.delete(k));
  for (const { kleidi } of FILTRA) orise(PARAM(kleidi), [...F[kleidi]].join(','));
  orise(PARAM_ANAZITISIS, F.q.trim());
  return `?${p}`;
}

const keimenoAnazitisis = s => kanonikopoiisi([s.kodikos, s.onoma, s.kataskevi.thesi, ...FILTRA.flatMap(f => f.times(s).map(f.onoma))].join(' '));

/** Όσα περνούν: μία τιμή αρκεί μέσα στην ίδια ομάδα, και όλες οι ομάδες μαζί· κάθε λέξη της αναζήτησης να υπάρχει. */
export function filtrarismena(sxedia, F) {
  const lexeis = kanonikopoiisi(F.q).split(' ').filter(Boolean);
  return sxedia.filter(s => FILTRA.every(({ kleidi, times }) => {
    const v = times(s);
    return !F[kleidi].size || !v.length || v.some(x => F[kleidi].has(x));
  }) && (!lexeis.length || (k => lexeis.every(l => k.includes(l)))(keimenoAnazitisis(s))));
}

const anaktiria = s => s.kataskevi.ktiria.join(', ');
const anaorofous = s => (orofoi(s).length ? [...orofoi(s)].sort(seiraOrofon).map(onomaOrofou).join(', ') : 'Όλοι');

const poiosEgkrine = e => (e ? `${e.onoma}, ${imerominia(e.imerominia)}, με μοντέλο ${onomataMontelon(e.montela)}` : null);

/** Τα στοιχεία μιας λεπτομέρειας, μόνο όσα υπάρχουν· olokliro: και από ποιο μοντέλο βγήκε, και σε ποιο δόθηκε η έγκριση. */
export const stoixeiaLeptomereias = (s, olokliro = false) => [
  ['Κτίριο', anaktiria(s)], ['Όροφος', anaorofous(s)], ['Θέση', s.kataskevi.thesi], ['Κλίμακα', s.klimaka],
  ['Αναθεώρηση', s.anatheorisi], ['Ημερομηνία', imerominia(s.imerominia)],
  ...(olokliro ? [['Κατηγορία', KATIGORIES[s.kataskevi.katigoria]], ['Πηγή', s.pigi],
    ['Μοντέλο', s.kataskevi.montela.map(m => `${m.ktirio}: ${m.arxeio} (${m.sha256.slice(0, 12)}…)`).join(' · ')],
    ['Έγκριση', poiosEgkrine(s.kataskevi.egkrisi)]] : []),
].filter(([, v]) => v);

/** Τα σήματα μιας γραμμής ή του τίτλου, σε δική τους σειρά. */
function simata(doc, s, montelo, olokliro) {
  const e = st(doc, 'div', 'lp-simata');
  e.append(...simataKataskevis(doc, s, montelo, olokliro));
  return e;
}

function koumpi(doc, klasi, keimeno, energeia) {
  const b = st(doc, 'button', klasi, keimeno);
  b.type = 'button';
  b.addEventListener('click', energeia);
  return b;
}

/**
 * Η λίστα μέσα στο `riza`: μέτρηση, αναζήτηση, φίλτρα, ομάδες ανά συνεργείο. Σχέδιο για δύο συνεργεία φαίνεται και στα δύο.
 * Τα φίλτρα ζουν στη διεύθυνση (search() → τρέχουσα, allaxe(search) → νέα), ώστε ο σύνδεσμος «μόνο οι κτίστες» να στέλνεται.
 * Ό,τι λείπει μένει μαζεμένο, εκτός αν το ζητά αναζήτηση ή φίλτρο ή το άνοιξε ο χρήστης.
 * → { trexon(id | null), montela(id => κατάσταση) }
 */
export function listaLeptomereion(riza, sxedia, { href, otanEpilogi, search, allaxe }) {
  const doc = riza.ownerDocument, yparxoun = timesFiltron(sxedia);
  let F = filtraApo(search(), yparxoun), syndesmoi = [], seires = [], anoixto = null, katastasi = () => null;
  const anoixtes = new Set();   // συνεργεία που ο χρήστης άνοιξε τα «Λείπουν ακόμη»

  const metrisi = st(doc, 'div', 'sx-metrisi');
  function metrise() {   // στα εγκεκριμένα μετρά μόνο ό,τι δίνεται τώρα για κατασκευή
    const n = { egkrithike: 0, pros_egkrisi: 0, proxeiro: 0, leipei: 0, egkrisi_palio: 0, egkrisi_agnosto: 0, egkrisi_elegxetai: 0 };
    for (const s of sxedia) n[katastasiFyllou(s, katastasi(s.id))]++;
    metrisi.replaceChildren(st(doc, 'strong', null, `${n.egkrithike} από ${sxedia.length} εγκεκριμένα για κατασκευή`),
      st(doc, 'span', null, [n.egkrisi_palio && `${n.egkrisi_palio} με έγκριση για παλιό μοντέλο`, n.egkrisi_agnosto && `${n.egkrisi_agnosto} με έγκριση που δεν επιβεβαιώνεται`,
        n.egkrisi_elegxetai && `${n.egkrisi_elegxetai} με έγκριση, ελέγχεται το μοντέλο`, n.pros_egkrisi && `${n.pros_egkrisi} προς έγκριση`,
        `${n.proxeiro} πρόχειρα`, `${n.leipei} λείπουν`].filter(Boolean).join(' · ')));
  }

  const pedio = st(doc, 'input', 'k-pedio lp-anazitisi');
  pedio.type = 'search';
  pedio.placeholder = 'Αναζήτηση: κωδικός, όνομα, θέση';
  pedio.setAttribute('aria-label', 'Αναζήτηση λεπτομέρειας');
  pedio.addEventListener('input', () => { F.q = pedio.value; efarmose(); });

  const thiki = st(doc, 'details', 'lp-filtra'), titlosFiltron = st(doc, 'summary', 'k-btn k-btn--pykno');
  thiki.append(titlosFiltron);
  const chips = [];
  for (const { kleidi, etiketa, onoma, times } of FILTRA) {
    const omada = st(doc, 'div', 'lp-omada-filtron');
    omada.setAttribute('role', 'group');
    omada.setAttribute('aria-label', etiketa);
    omada.append(st(doc, 'span', 'lp-etiketa', etiketa));
    for (const v of yparxoun[kleidi]) {
      const b = koumpi(doc, 'k-chip', '', () => { if (!F[kleidi].delete(v)) F[kleidi].add(v); efarmose(); });
      chips.push({ b, kleidi, v, onoma: onoma(v), times });
      omada.append(b);
    }
    thiki.append(omada);
  }
  const katharismos = koumpi(doc, 'k-btn k-btn--pykno', 'Καθαρισμός φίλτρων', () => { F = filtraApo('', yparxoun); efarmose(); });
  const apotelesma = st(doc, 'p', 'lp-apotelesma');
  apotelesma.setAttribute('role', 'status');
  const omades = st(doc, 'div');
  riza.replaceChildren(metrisi, pedio, thiki, apotelesma, katharismos, omades);

  function grammes(l) {
    const ul = st(doc, 'ul');
    for (const s of l) {
      const g = grammi(doc, s, { href, otanEpilogi });
      const simataSeiras = simata(doc, s, katastasi(s.id), false);
      seires.push([s, simataSeiras]);
      g.li.append(simataSeiras, lexiko(doc, stoixeiaLeptomereias(s)));
      if (g.syndesmos) syndesmoi.push([s.id, g.syndesmos]);
      ul.append(g.li);
    }
    return ul;
  }
  function zografise() {
    const energa = FILTRA.reduce((n, f) => n + F[f.kleidi].size, 0), l = filtrarismena(sxedia, F);
    if (pedio.value !== F.q) pedio.value = F.q;
    titlosFiltron.textContent = energa ? `Φίλτρα (${energa} ενεργά)` : 'Φίλτρα';
    for (const { b, kleidi, v, onoma, times } of chips) {
      b.setAttribute('aria-pressed', String(F[kleidi].has(v)));
      b.textContent = `${onoma} (${filtrarismena(sxedia, { ...F, [kleidi]: new Set() }).filter(s => !times(s).length || times(s).includes(v)).length})`;
    }
    const filtro = energa > 0 || F.q.trim() !== '';
    katharismos.hidden = !filtro;
    apotelesma.hidden = !filtro;
    apotelesma.textContent = l.length ? `Δείχνει ${l.length} από ${sxedia.length}.` : 'Κανένα σχέδιο με αυτά τα φίλτρα.';
    syndesmoi = []; seires = [];
    omades.replaceChildren(...Object.entries(SYNERGEIA).filter(([k]) => !F.synergeio.size || F.synergeio.has(k)).flatMap(([k, etiketa]) => {
      const dika = l.filter(s => s.kataskevi.synergeia.includes(k)), leipoun = dika.filter(s => !s.arxeio);
      if (!dika.length) return [];
      const t = st(doc, 'section', 'sx-omada');
      t.append(st(doc, 'h2', null, etiketa), grammes(dika.filter(s => s.arxeio)));
      if (leipoun.length) {
        const d = st(doc, 'details', 'lp-leipoun'), titlos = st(doc, 'summary', null, `Λείπουν ακόμη: ${leipoun.length}`);
        d.open = filtro || anoixtes.has(k);
        titlos.addEventListener('click', () => { if (d.open) anoixtes.delete(k); else anoixtes.add(k); });   // πριν αλλάξει το open
        d.append(titlos, grammes(leipoun));
        t.append(d);
      }
      return [t];
    }));
    trexon(anoixto);
  }
  function efarmose() { allaxe(meFiltra(search(), F)); zografise(); }
  function trexon(id) {
    anoixto = id;
    for (const [k, a] of syndesmoi) { if (k === id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }
  }
  thiki.open = FILTRA.some(f => F[f.kleidi].size);
  metrise();
  zografise();
  return {
    trexon(id) {   // «πίσω» του browser: η διεύθυνση μπορεί να έχει άλλα φίλτρα
      const neo = filtraApo(search(), yparxoun);
      anoixto = id;
      if (meFiltra('', neo) !== meFiltra('', F)) { F = neo; zografise(); } else trexon(id);
    },
    montela(f) {   // μόνο τα σήματα: η εστίαση του πληκτρολογίου και ό,τι είναι ανοιχτό μένουν στη θέση τους
      katastasi = f;
      metrise();
      for (const [s, e] of seires) e.replaceChildren(...simataKataskevis(doc, s, f(s.id), false));
    },
  };
}

/** Ο τίτλος, τα σήματα και τα στοιχεία της ανοιχτής λεπτομέρειας, πάνω από το φύλλο. */
export function titlosLeptomereias(riza, s, montelo = null) {
  const doc = riza.ownerDocument;
  if (!s) { riza.replaceChildren(); return; }
  riza.replaceChildren(st(doc, 'h1', null, [s.kodikos, s.anatheorisi, s.onoma].filter(Boolean).join(' · ')), simata(doc, s, montelo, true), lexiko(doc, stoixeiaLeptomereias(s, true)));
}

const PALIO = 'ΠΑΛΙΟ ΜΟΝΤΕΛΟ', ANEPIVEVAIOTO = 'ΔΕΝ ΕΠΙΒΕΒΑΙΩΝΕΤΑΙ';
const LEXI_ARXEIOU = Object.freeze({ egkrithike: 'ΓΙΑ ΚΑΤΑΣΚΕΥΗ', pros_egkrisi: 'ΠΡΟΣ ΕΓΚΡΙΣΗ', proxeiro: 'ΠΡΟΧΕΙΡΟ', egkrisi_palio: PALIO, egkrisi_agnosto: ANEPIVEVAIOTO, egkrisi_elegxetai: ANEPIVEVAIOTO });
/** Όνομα αρχείου PDF με κωδικό, αναθεώρηση και κατάσταση, ώστε να φαίνεται και στον φάκελο του συνεργείου. «Για κατασκευή» μόνο με το τρέχον μοντέλο. */
export function onomaPdf(s, montelo) {
  const lexi = LEXI_ARXEIOU[katastasiFyllou(s, montelo)];
  return `${[s.kodikos, s.anatheorisi, lexi, montelo === 'allaxe' && lexi !== PALIO && PALIO].filter(Boolean).join('_').replace(/[\\/:*?"<>|\s]+/g, '-')}.pdf`;
}

/** Οι ίδιες εντολές με τα σχέδια της άδειας, με τα λόγια αυτής της σελίδας. */
const DIKES_LEXEIS = Object.freeze({
  'sx-lista': { perigrafi: 'Πίσω σε όλες τις λεπτομέρειες.' },
  'sx-ektyposi': { onoma: 'Εκτύπωση', perigrafi: 'Το φύλλο στο μέγεθος χαρτιού του, με τη σήμανσή του.' },
  'sx-lipsi': { onoma: 'Λήψη PDF', perigrafi: 'Αρχείο PDF στο μέγεθος του φύλλου, με τη σήμανσή του.' },
});

/** Ό,τι διαφέρει από τα «Σχέδια άδειας» στον κοινό φορτωτή (sxedia-fortotis.js). */
export const SELIDA_LEPTOMEREION = Object.freeze({
  kleidi: 'leptomereies', titlos: 'Λεπτομέρειες', dika: tisKataskevis, lista: listaLeptomereion, titlosSxediou: titlosLeptomereias,
  lipsi: { onoma: onomaPdf, typos: 'application/pdf', bytes: (img, f) => pdfFyllou(img, f.mm) },
  entoles: Object.freeze(ENTOLES_SXEDION.map(x => Object.freeze({ ...x, ...DIKES_LEXEIS[x.id] }))),
});
