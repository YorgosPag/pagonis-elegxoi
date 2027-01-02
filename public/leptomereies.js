// Σελίδα «Λεπτομέρειες»: τα κατασκευαστικά σχέδια για τα συνεργεία, σε ομάδες, με φίλτρα και αναζήτηση. Ο προβολέας, η φόρτωση και οι
// γραμμές της λίστας είναι των «Σχεδίων άδειας» (sxedia-fortotis.js, sxedia.js)· εδώ μόνο ό,τι διαφέρει.
// Μόνο μέθοδοι DOM (textContent), ποτέ innerHTML. Καμία καθολική μεταβλητή.
import * as koina from './filtra.js';
import { KATIGORIES, SYNERGEIA, imerominiaKeimeno as imerominia, onomataMontelon } from './leptomereies-koina.js';
import { fyllaMazi } from './leptomereies-mazi.js';
import { kleistesOmades, omades, omadesAna, OMADES_ANA, plithos, ypoomades } from './leptomereies-omades.js';
import { pdfFyllou } from './leptomereies-pdf.js';
import { keimenoKokkinon, parathyroListas } from './leptomereies-plirofories.js';
import { katastasiFyllou } from './leptomereies-simansi.js';
import { ENTOLES_SXEDION, grammi, lexiko, simataKataskevis, st } from './sxedia.js';
import { tisKataskevis } from './sxedia-koina.js';
import { syndesmosFyllou } from './v3/syndesmos_kataskevis.js';

const { compare } = new Intl.Collator('el', { numeric: true });

/** «-1» → «Υπόγειο», «0» → «Ισόγειο», «2» → «2ος όροφος», «st» → «Στέγη». */
export function onomaOrofou(id) {
  if (id === 'st') return 'Στέγη';
  const v = Number(id);
  return v > 0 ? `${v}ος όροφος` : v === 0 ? 'Ισόγειο' : v === -1 ? 'Υπόγειο' : `${-v}ο υπόγειο`;
}
const seiraOrofon = (a, b) => (a === 'st') - (b === 'st') || Number(a) - Number(b);
const orofoi = s => s.kataskevi.orofoi;

/** Οι ομάδες φίλτρων. times: οι τιμές ενός σχεδίου, κενό = ισχύει για όλες (gia_oles: πώς λέγεται αυτό). Ένα νέο φίλτρο είναι μία γραμμή εδώ. */
export const FILTRA = Object.freeze([
  { kleidi: 'synergeio', etiketa: 'Συνεργείο', times: s => s.kataskevi.synergeia, onoma: v => SYNERGEIA[v], seira: Object.keys(SYNERGEIA) },
  { kleidi: 'ktirio', etiketa: 'Κτίριο', times: s => s.kataskevi.ktiria, onoma: v => v, seira: compare },
  { kleidi: 'orofos', etiketa: 'Όροφος', times: orofoi, onoma: onomaOrofou, seira: seiraOrofon, gia_oles: 'Όλοι οι όροφοι' },
  { kleidi: 'katigoria', etiketa: 'Κατηγορία', times: s => [s.kataskevi.katigoria], onoma: v => KATIGORIES[v], seira: Object.keys(KATIGORIES) },
].map(Object.freeze));
/** Οι τιμές κάθε φίλτρου που υπάρχουν στο ευρετήριο, στη σειρά τους. → { synergeio: [...], … } */
export const timesFiltron = sxedia => koina.timesFiltron(FILTRA, sxedia);

/** Τα ενεργά φίλτρα της διεύθυνσης (filtra.js), και οι ομάδες ανά τι. → { synergeio: Set, …, q, ana } */
export const filtraApo = (search, yparxoun) => ({ ...koina.filtraApo(FILTRA, search, yparxoun), ana: omadesAna(new URLSearchParams(search).get(koina.PARAM('omades'))) });
/** Τα φίλτρα μέσα στις παραμέτρους μιας διεύθυνσης· οι υπόλοιπες μένουν όπως είναι. */
export const meFiltra = (search, F) => koina.meFiltra(FILTRA, search, F, { omades: F.ana === OMADES_ANA[0] ? '' : F.ana });

/** Όσα περνούν: μία τιμή αρκεί μέσα στην ίδια ομάδα, και όλες οι ομάδες μαζί· κάθε λέξη της αναζήτησης να υπάρχει. */
export const filtrarismena = (sxedia, F) => koina.filtrarismena(FILTRA, sxedia, F, s => [s.kodikos, s.onoma, s.kataskevi.thesi, s.kataskevi.katoikia].filter(Boolean).join(' '));

const anaktiria = s => s.kataskevi.ktiria.join(', ');
const anaorofous = s => (orofoi(s).length ? [...orofoi(s)].sort(seiraOrofon).map(onomaOrofou).join(', ') : 'Όλοι');

const poiosEgkrine = e => (e ? `${e.onoma}, ${imerominia(e.imerominia)}, με μοντέλο ${onomataMontelon(e.montela)}` : null);

/** Τα στοιχεία μιας λεπτομέρειας, μόνο όσα υπάρχουν· olokliro: και από ποιο μοντέλο βγήκε, και σε ποιο δόθηκε η έγκριση. */
export const stoixeiaLeptomereias = (s, olokliro = false) => [
  ['Κτίριο', anaktiria(s)], ['Όροφος', anaorofous(s)], ['Κατοικία', s.kataskevi.katoikia], ['Θέση', s.kataskevi.thesi], ['Κλίμακα', s.klimaka],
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
 * Η λίστα μέσα στο `riza`: μέτρηση, αναζήτηση, φίλτρα, ομάδες που ανοιγοκλείνουν (leptomereies-omades.js).
 * Τα φίλτρα και το «Ομάδες ανά» ζουν στη διεύθυνση (search() → τρέχουσα, allaxe(search) → νέα), ώστε ο σύνδεσμος «μόνο οι κτίστες» να
 * στέλνεται. Ποιες ομάδες είναι κλειστές μένει στη συσκευή (apothiki).
 * Ό,τι λείπει μένει μαζεμένο, εκτός αν το ζητά αναζήτηση ή φίλτρο ή το άνοιξε ο χρήστης.
 * eikona(id): το SVG ενός φύλλου που είναι ήδη στη μνήμη, για το μικρό παράθυρο της γραμμής (leptomereies-plirofories.js).
 * → { trexon(id | null), montela(id => κατάσταση) }
 */
export function listaLeptomereion(riza, sxedia, { href, otanEpilogi, search, allaxe, apothiki, eikona }) {
  const doc = riza.ownerDocument, yparxoun = timesFiltron(sxedia), kleistes = kleistesOmades(apothiki);
  let F = filtraApo(search(), yparxoun), syndesmoi = [], seires = [], tmimata = [], anoixto = null, katastasi = () => null;
  const anoixtes = new Set();   // ομάδες που ο χρήστης άνοιξε τα «Λείπουν ακόμη»
  const parathyro = parathyroListas(riza, { eikona, simata: s => simataKataskevis(doc, s, katastasi(s.id), false),
    zevgi: s => [['Αναθεώρηση', s.anatheorisi], ['Κλίμακα', s.klimaka], ['Κόκκινες σημειώσεις', keimenoKokkinon(s.kataskevi.kokkina)]].filter(([, v]) => v) });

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
  const katharismos = koumpi(doc, 'k-btn k-btn--pykno', 'Καθαρισμός φίλτρων', () => { F = { ...filtraApo('', yparxoun), ana: F.ana }; efarmose(); });
  const apotelesma = st(doc, 'p', 'lp-apotelesma');
  apotelesma.setAttribute('role', 'status');
  const ana = st(doc, 'label', 'lp-ana'), epilogiAna = st(doc, 'select', 'k-pedio'), periexomeno = st(doc, 'div');
  for (const k of OMADES_ANA) {
    const o = st(doc, 'option', null, FILTRA.find(f => f.kleidi === k)?.etiketa ?? 'Χωρίς');
    o.value = k;
    epilogiAna.append(o);
  }
  epilogiAna.addEventListener('change', () => { F.ana = omadesAna(epilogiAna.value); efarmose(); });
  ana.append(st(doc, 'span', null, 'Ομάδες ανά'), epilogiAna);
  riza.replaceChildren(metrisi, pedio, thiki, ana, apotelesma, katharismos, periexomeno, parathyro.stoixeio);

  function grammes(l) {
    const ul = st(doc, 'ul');
    for (const s of l) {
      const g = grammi(doc, s, { href, otanEpilogi });
      const simataSeiras = simata(doc, s, katastasi(s.id), false);
      seires.push([s, simataSeiras]);
      g.li.append(simataSeiras, lexiko(doc, stoixeiaLeptomereias(s)));
      if (g.syndesmos) { syndesmoi.push([s.id, g.syndesmos]); g.li.append(parathyro.dese(g.li, g.syndesmos, s)); }   // όσα λείπουν τα λένε όλα στη γραμμή τους
      ul.append(g.li);
    }
    return ul;
  }
  /** Μία ομάδα: τίτλος που ανοιγοκλείνει, τα σχέδιά της, και μαζεμένα όσα λείπουν. Με φίλτρο όλες ανοιχτές: κανένα εύρημα δεν κρύβεται. */
  function tmima({ timi, titlos, sxedia: dika }, filtro) {
    const k = `${F.ana}:${timi}`, leipoun = dika.filter(s => !s.arxeio), yparxei = dika.filter(s => s.arxeio);
    const t = st(doc, 'section', 'sx-omada'), soma = st(doc, 'div');
    let anoixti = true, b = null;
    const deixe = nai => { anoixti = nai; soma.hidden = !nai; b?.setAttribute('aria-expanded', String(nai)); };
    if (titlos !== null) {
      const h = st(doc, 'h2', 'lp-titlos');
      b = koumpi(doc, 'lp-anoigma', null, () => { deixe(!anoixti); if (!filtro) kleistes.orise(k, !anoixti); });
      b.append(st(doc, 'span', null, titlos), st(doc, 'span', 'lp-plithos', ` · ${plithos(dika)}`));
      h.append(b);
      t.append(h);
      deixe(filtro || !kleistes.has(k));
    }
    // υπότιτλοι κτιρίου και ορόφου μόνο μέσα στην κατηγορία (ΛΕΠΤ-12)· στις άλλες ομάδες μία λίστα κατά κωδικό
    const meri = F.ana === 'katigoria' ? ypoomades(yparxei, seiraOrofon, onomaOrofou) : [{ titlos: null, sxedia: yparxei }];
    if (yparxei.length) soma.append(...meri.flatMap(o => [o.titlos !== null && st(doc, 'h3', 'lp-ypotitlos', o.titlos), grammes(o.sxedia)].filter(Boolean)));
    if (leipoun.length) {
      const d = st(doc, 'details', 'lp-leipoun'), s = st(doc, 'summary', null, `Λείπουν ακόμη: ${leipoun.length}`);
      d.open = filtro || anoixtes.has(k);
      s.addEventListener('click', () => { if (d.open) anoixtes.delete(k); else anoixtes.add(k); });   // πριν αλλάξει το open
      d.append(s, grammes(leipoun));
      soma.append(d);
    }
    t.append(soma);
    return { riza: t, ids: new Set(dika.map(s => s.id)), anoixti: () => anoixti, deixe };
  }
  function zografise() {
    const energa = koina.energa(FILTRA, F), l = filtrarismena(sxedia, F);
    if (pedio.value !== F.q) pedio.value = F.q;
    epilogiAna.value = F.ana;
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
    const f = FILTRA.find(x => x.kleidi === F.ana);
    parathyro.krypse();
    tmimata = omades(l, f, yparxoun[F.ana], F[F.ana]).map(o => tmima(o, filtro));
    periexomeno.replaceChildren(...tmimata.map(t => t.riza));
    trexon(anoixto);
  }
  function efarmose() { allaxe(meFiltra(search(), F)); zografise(); }
  function trexon(id) {
    anoixto = id;
    for (const [k, a] of syndesmoi) { if (k === id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }
    const dika = tmimata.filter(t => t.ids.has(id));   // το ανοιχτό σχέδιο φαίνεται πάντα κάπου· τι έκλεισε ο χρήστης δεν ξεχνιέται
    if (!dika.some(t => t.anoixti())) dika[0]?.deixe(true);
  }
  thiki.open = koina.energa(FILTRA, F) > 0;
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
      parathyro.ananeose();
    },
  };
}

/** Τα κουμπιά προς το 3D, ένα για κάθε κτίριο και όροφο που δείχνει το φύλλο. → στοιχείο, ή null όταν το ευρετήριο δεν δίνει στοιχεία */
function sto3d(doc, s, ergo) {
  const meri = ergo ? s.kataskevi.sto3d ?? [] : [];
  if (!meri.length) return null;
  const e = st(doc, 'div', 'lp-sto3d');
  for (const { ktirio, orofos, stoixeia } of meri) {
    const pou = [`Κτίριο ${ktirio}`, orofos !== null && onomaOrofou(orofos)].filter(Boolean).join(', ');
    const a = st(doc, 'a', 'k-btn k-btn--pykno', meri.length === 1 ? 'Δείξ’ το στο 3D' : `Στο 3D: ${pou}`);
    a.href = syndesmosFyllou(ergo, s.kataskevi, stoixeia, { ktirio, orofos });
    if (meri.length === 1) a.title = pou;
    e.append(a);
  }
  return e;
}

/** Ο τίτλος, τα σήματα και τα στοιχεία της ανοιχτής λεπτομέρειας, πάνω από το φύλλο· ergo: για τα κουμπιά προς το 3D. */
export function titlosLeptomereias(riza, s, montelo = null, ergo = null) {
  const doc = riza.ownerDocument;
  if (!s) { riza.replaceChildren(); return; }
  riza.replaceChildren(st(doc, 'h1', null, [s.kodikos, s.anatheorisi, s.onoma].filter(Boolean).join(' · ')), simata(doc, s, montelo, true),
    ...[sto3d(doc, s, ergo)].filter(Boolean), lexiko(doc, stoixeiaLeptomereias(s, true)));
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
  mazi: (skini, { ergo, ...o }) => fyllaMazi(skini, { ...o, koumpia: (doc, s) => sto3d(doc, s, ergo) }),
});
