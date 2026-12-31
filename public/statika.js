// Σελίδα «Στατικά»: τα μέλη του στατικού φορέα με την κατάσταση που τους έδωσε το στατικό πρόγραμμα, και σύνδεσμος στο 3D (ADR-0034).
// Δεν λύνει και δεν κρίνει τίποτα: ό,τι δεν διαβάστηκε γράφεται «άγνωστο», ποτέ ως εντάξει. Πρώτα τα κόκκινα, μετά όσα δεν ελέγχθηκαν.
// Μόνο μέθοδοι DOM (textContent), ποτέ innerHTML: ό,τι έρχεται από τη βάση γράφεται ως κείμενο. Καμία καθολική μεταβλητή.
import * as filtra from './filtra.js';
import { EIDI, ELEGXOI, KATASTASEIS, PIGES_ELEGXOU, SEIRA, SIMANSI, katastasiElegxou, krithike, metrisi, perilipsi } from './statika-koina.js';
import { sima, st } from './sxedia.js';
import { diavaseSyndesmoStoixeiou, ftiaxeSyndesmoStoixeiou } from './v3/syndesmos_stoixeiou.js';
import { diavaseThesi3d, meThesi3d } from './v3/thesi_syndesmou.js';

/** Οι εντολές της σελίδας για την κοινή γραμμή εργαλείων (v3/grammi_ergaleion.js), στο σχήμα του v3/mitroo_entolon.js (ADR-0017). */
export const ENTOLES_STATIKON = Object.freeze([
  { id: 'sk-ektyposi', onoma: 'Εκτύπωση / PDF', eikonidio: 'file-export', etiketa: 'panta', epiloges: ['#ektyposi'], syntomefsi: null, perigrafi: 'Ό,τι δείχνουν τα φίλτρα, με όλους τους ορόφους ανοιχτούς, σε Α4.' },
].map(Object.freeze));

/** Τι γράφει κάθε κατάσταση του μοντέλου (leptomereies-simansi.js: elegxosMontelou). entaxei: πώς γράφεται ένα πράσινο μέλος. */
export const MONTELO = Object.freeze({
  idio: Object.freeze({ keimeno: 'Ίδιο μοντέλο με το 3D', entaxei: KATASTASEIS.entaxei, proeidopoiisi: null }),
  allaxe: Object.freeze({ keimeno: 'Άλλο μοντέλο από το 3D', entaxei: Object.freeze({ etiketa: 'Εντάξει, σε άλλο μοντέλο', sima: 'gkri' }), proeidopoiisi: 'Το 3D άλλαξε από τότε που έγινε η επίλυση. Τα αποτελέσματα είναι για το παλιό μοντέλο.' }),
  agnosto: Object.freeze({ keimeno: 'Μοντέλο χωρίς επιβεβαίωση', entaxei: Object.freeze({ etiketa: 'Εντάξει, μοντέλο χωρίς επιβεβαίωση', sima: 'gkri' }), proeidopoiisi: 'Δεν επιβεβαιώνεται ότι η επίλυση έγινε για το μοντέλο που δείχνει το 3D.' }),
});

/** Μεγέθη της σελίδας (χωρίς πηγή): πόσες γραμμές ανοίγουν μόνες τους με φίλτρο, και πόσα «δεν ελέγχθηκαν» φαίνονται χωρίς πάτημα. */
export const PROEPILOGES = Object.freeze({ grammesAnoixtes: 300, anoixtaXorisElegxo: 12 });

export const AGNOSTO = 'άγνωστο';
/** Αριθμός με κόμμα· null → «άγνωστο». */
export const grafi = (v, dekadika = 2) => (v === null || v === undefined ? AGNOSTO : typeof v === 'number' ? v.toLocaleString('el-GR', { maximumFractionDigits: dekadika, useGrouping: false }) : String(v));
const monada = m => (m === 'λόγος' ? '' : ` ${m}`);
/** «0,72 / 1 (72 %)»· χωρίς όριο μόνο η τιμή. */
export function timiPros(e) {
  if (e.timi === null) return AGNOSTO;
  if (e.orio === null) return `${grafi(e.timi)}${monada(e.monada)}, χωρίς όριο`;
  // Τρία δεκαδικά όταν με δύο θα έμοιαζαν ίσα: «0,40 / 0,40» σε κόκκινο δεν εξηγεί τίποτα
  const d = e.timi !== e.orio && grafi(e.timi) === grafi(e.orio) ? 3 : 2, pososto = 100 * e.timi / e.orio;
  return `${grafi(e.timi, d)} / ${grafi(e.orio, d)}${monada(e.monada)} (${grafi(pososto, d === 3 ? 1 : 0)} %)`;
}

/** Η πηγή ενός ελέγχου που δεν είναι του στατικού προγράμματος, αλλιώς null. */
export const pigiElegxou = e => (e.pigi ? PIGES_ELEGXOU[e.pigi] : null);

/**
 * Ο δυσμενέστερος έλεγχος ενός μέλους: πρώτα όσοι κρίθηκαν, με τη χειρότερη κατάσταση, μετά ο μεγαλύτερος λόγος προς το όριο. Τιμή χωρίς
 * όριο φαίνεται μόνο όταν δεν κρίθηκε κανένας άλλος. null όταν δεν διαβάστηκε καμία τιμή.
 */
export function dysmenesteros(m) {
  const logos = e => (e.orio === null ? 0 : e.timi / e.orio);
  return m.elegxoi.filter(e => e.timi !== null).sort((a, b) => krithike(b) - krithike(a) || SEIRA.indexOf(katastasiElegxou(a)) - SEIRA.indexOf(katastasiElegxou(b)) || logos(b) - logos(a))[0] ?? null;
}

/**
 * Τι γράφει η στήλη «Δυσμενέστερος έλεγχος». Κόκκινο που ήρθε μόνο από κωδικό: ο κωδικός και το κείμενό του, γιατί μια τιμή μέσα στο όριο
 * δίπλα σε κόκκινο σήμα δεν εξηγεί τίποτα.
 */
export function keimenoDysmenesterou(m) {
  const d = dysmenesteros(m), lathos = m.katastasi === 'ektos' && (!d || katastasiElegxou(d) !== 'ektos') && m.minymata.find(x => x.kodikos[0] === 'E');
  return lathos ? `${lathos.kodikos}: ${lathos.keimeno}` : d ? `${ELEGXOI[d.kodikos].etiketa} ${timiPros(d)}${pigiElegxou(d) ? ` · ${pigiElegxou(d)}` : ''}` : AGNOSTO;
}

/**
 * Τι δεν στέκει σε ένα μέλος, με απλά λόγια: [{ ti, timi | null, pigi | null, paradoxi | null }]. Όταν καμία τιμή δεν εξηγεί το κόκκινο, πρώτα το κείμενο του κωδικού Ε:
 * μια σκέτη «προσοχή» δίπλα σε κόκκινο μέλος θα έλεγε λάθος αιτία.
 */
export function aities(m) {
  const pano = m.elegxoi.filter(e => krithike(e) && katastasiElegxou(e) !== 'entaxei').map(e => ({ ti: ELEGXOI[e.kodikos].ti, timi: timiPros(e), pigi: pigiElegxou(e), paradoxi: e.paradoxi }));
  const eksigeitai = m.elegxoi.some(e => katastasiElegxou(e) === 'ektos');
  return eksigeitai ? pano : [...m.minymata.filter(x => x.kodikos[0] === 'E').map(x => ({ ti: x.keimeno, timi: null, pigi: null, paradoxi: null })), ...pano];
}

/** Όνομα κάθε στάθμης: ένα, ή όλα όσα δίνουν τα κτίρια για τον ίδιο αριθμό. → Map(αριθμός → κείμενο) */
export function onomataStathmon(r) {
  const o = new Map();
  for (const s of r.ktiria.flatMap(k => k.stathmes)) o.set(s.stathmi, (o.get(s.stathmi) ?? new Set()).add(s.onoma));
  return new Map([...o].map(([k, v]) => [k, [...v].join(' / ')]));
}
/** Τα φίλτρα της σελίδας, για το filtra.js. */
export function filtraStatikon(r) {
  const o = onomataStathmon(r);
  return [
    { kleidi: 'ktirio', etiketa: 'Κτίριο', times: m => [m.ktirio], onoma: v => v, seira: r.ktiria.map(k => k.ktirio) },
    { kleidi: 'stathmi', etiketa: 'Όροφος', times: m => [String(m.stathmi)], onoma: v => o.get(Number(v)), seira: (a, b) => a - b },
    { kleidi: 'eidos', etiketa: 'Είδος', times: m => [m.eidos], onoma: v => EIDI[v].polla, seira: Object.keys(EIDI) },
    { kleidi: 'katastasi', etiketa: 'Κατάσταση', times: m => [m.katastasi], onoma: v => KATASTASEIS[v].etiketa, seira: SEIRA },
  ];
}

/** Πόσα στοιχεία του 3D μοιράζονται πολλά μέλη (π.χ. μία πλάκα ορόφου για πολλά φατνώματα). → Set από GlobalId */
export function koinaStoixeia(r) {
  const n = new Map();
  for (const g of r.meli.filter(m => m.eidos === 'plaka' || m.eidos === 'themeliosi').flatMap(m => m.global_id)) n.set(g, (n.get(g) ?? 0) + 1);
  return new Set([...n].filter(([, x]) => x > 1).map(([g]) => g));
}
/** Ο σύνδεσμος στο 3D και τι πρέπει να ξέρει όποιος τον πατήσει. → { href | null, simeioseis: [] } */
export function syndesmos3d(ergo, m, koina) {
  if (m.mesa_se) {
    const { global_id: g, akra } = m.mesa_se;
    return {
      href: meThesi3d(ftiaxeSyndesmoStoixeiou(ergo, [g]), akra && diavaseThesi3d(akra.join(','))),
      simeioseis: [`Χωρίς δικό του στοιχείο στο 3D: ανοίγει αυτό που το περιέχει${akra ? ', με περίγραμμα στη θέση του' : ''}`],
    };
  }
  if (m.tairiasma === 'oxi') return { href: null, simeioseis: ['Χωρίς στοιχείο στο 3D'] };
  return {
    href: ftiaxeSyndesmoStoixeiou(ergo, m.global_id),
    simeioseis: [m.tairiasma === 'meriko' && 'Η διατομή ή η θέση διαφέρει από το 3D', m.global_id.some(g => koina.has(g)) && (m.eidos === 'plaka' ? 'Φωτίζεται όλη η πλάκα του ορόφου' : 'Φωτίζεται όλη η θεμελίωση')].filter(Boolean),
  };
}

/** Ποια φύλλα οπλισμού δείχνουν κάθε μέλος, από το ελεγμένο ευρετήριο των σχεδίων. Φύλλο που λείπει δεν μετρά. → Map id μέλους → [{ id, titlos }] */
export function fyllaOplismou(sxedia) {
  const x = new Map();
  for (const s of sxedia) {
    if (!s.arxeio || s.kataskevi?.katigoria !== 'oplismos') continue;
    for (const m of s.kataskevi.meli) x.set(m, [...(x.get(m) ?? []), { id: s.id, titlos: [s.kodikos, s.onoma].filter(Boolean).join(' · ') }]);
  }
  return x;
}

const oraKeimeno = t => new Date(t).toLocaleString('el-GR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'Europe/Athens' }).replace(',', '');

function koumpi(doc, klasi, keimeno, energeia) {
  const b = st(doc, 'button', klasi, keimeno);
  b.type = 'button';
  b.addEventListener('click', energeia);
  return b;
}
function syrtari(doc, klasi, titlos, ...paidia) {
  const d = st(doc, 'details', klasi);
  d.append(st(doc, 'summary', null, titlos), ...paidia);
  return d;
}

/**
 * Όλη η σελίδα μέσα στο riza. montela: κτίριο → 'idio' | 'allaxe' | 'agnosto'. search() / allaxe(search): η διεύθυνση, ώστε ένας σύνδεσμος
 * με φίλτρα να στέλνεται. fylla: id μέλους → φύλλα οπλισμού (fyllaOplismou). → { anoixeOla() πριν από την εκτύπωση,
 * deixeMelos(hash): οι γραμμές που ζητά ο σύνδεσμος του 3D (#stoixeio=<GlobalId>&melos=<όνομα>), ανοιχτές και με εστίαση στην πρώτη }
 */
export function selidaStatikon(riza, r, { ergo, montela, meta, search, allaxe, fylla = new Map() }) {
  const doc = riza.ownerDocument, onomata = onomataStathmon(r), FILTRA = filtraStatikon(r), koina = koinaStoixeia(r), polla = r.ktiria.length > 1;
  const tou = k => MONTELO[montela(k)] ?? MONTELO.agnosto;
  const simaMelous = m => sima(doc, m.katastasi === 'entaxei' ? tou(m.ktirio).entaxei : KATASTASEIS[m.katastasi]);
  const pou = m => [polla && `Κτίριο ${m.ktirio}`, onomata.get(m.stathmi)].filter(Boolean).join(' · ');

  function sto3d(m, keimeno) {
    const s = syndesmos3d(ergo, m, koina), e = st(doc, 'span', 'sk-3d');
    if (s.href) {
      const a = st(doc, 'a', 'k-btn k-btn--pykno', keimeno);
      a.href = s.href;
      a.setAttribute('aria-label', `Δείξε στο 3D: ${m.melos}, ${pou(m)}`);
      e.append(a);
    }
    e.append(...s.simeioseis.map(k => st(doc, 'small', null, k)));
    return e;
  }

  /** Ένας σύνδεσμος για κάθε φύλλο οπλισμού του μέλους, με αριθμό μόνο όταν είναι πολλά. */
  const prosFylla = m => (fylla.get(m.id) ?? []).map((f, i, l) => {
    const a = st(doc, 'a', 'k-btn k-btn--pykno sk-fyllo', `Φύλλο οπλισμού${l.length > 1 ? ` ${i + 1}` : ''}`);
    a.href = `leptomereies.html?${new URLSearchParams({ ergo, sxedio: f.id })}`;
    a.setAttribute('aria-label', `Φύλλο οπλισμού: ${m.melos}, ${pou(m)}, ${f.titlos}`);
    return a;
  });

  // ---------- α. ένα κτίριο, μία ματιά ----------
  const simansi = st(doc, 'p', 'sk-simansi');
  simansi.append(st(doc, 'strong', null, `${SIMANSI}.`));
  const proeidopoiiseis = r.ktiria.filter(k => tou(k.ktirio).proeidopoiisi).map(k => {
    const p = st(doc, 'p', 'sk-proeidopoiisi');
    p.setAttribute('role', 'alert');
    p.append(st(doc, 'strong', null, `Κτίριο ${k.ktirio}: `), st(doc, 'span', null, tou(k.ktirio).proeidopoiisi));
    return p;
  });
  const ktiria = st(doc, 'div', 'sk-ktiria');
  for (const k of r.ktiria) {
    const n = perilipsi(r, k.ktirio), s = st(doc, 'section', 'sk-ktirio'), exei = x => SEIRA.some(q => x[q]);
    s.append(st(doc, 'h2', null, `Κτίριο ${k.ktirio}`), st(doc, 'p', 'sk-metrisi', metrisi(n.anodomi)));
    if (exei(n.themeliosi)) s.append(st(doc, 'p', null, `Θεμελίωση: ${metrisi(n.themeliosi)}${r.paradoxes.edafos ? `. ${r.paradoxes.edafos}` : ''}`));
    if (exei(n.voithitika)) s.append(st(doc, 'p', null, `Βοηθητικά κομμάτια του υπολογισμού, χωριστά: ${metrisi(n.voithitika)}`));
    const p = st(doc, 'p', 'sk-lysi');
    p.append(st(doc, 'span', null, `Λύση ${k.lysi.onoma} του ${k.lysi.programma}, ${k.lysi.epilythike === null ? 'ώρα άγνωστη' : `${oraKeimeno(k.lysi.epilythike)} (${k.lysi.pigi_oras === 'ora_arxeiou' ? 'ώρα αρχείου' : k.lysi.pigi_oras})`} · `), st(doc, 'strong', null, tou(k.ktirio).keimeno));
    s.append(p);
    ktiria.append(s);
  }

  // ---------- β. τι θέλει δουλειά ----------
  function lista(meli, keimena) {
    const ul = st(doc, 'ul', 'sk-lista');
    for (const m of meli) {
      const li = st(doc, 'li'), t = st(doc, 'p'), k = st(doc, 'div');
      t.append(st(doc, 'strong', null, m.melos), st(doc, 'span', null, ` · ${EIDI[m.eidos].etiketa} · ${pou(m)}`));
      k.append(t, ...keimena(m).map(x => st(doc, 'p', null, x)), ...prosFylla(m));
      li.append(k, sto3d(m, 'Δείξ\u2019 το στο 3D'));
      ul.append(li);
    }
    return ul;
  }
  const giati = m => [...aities(m).map(a => `${a.ti}${a.timi ? `: ${a.timi}` : ''}${a.pigi ? ` · ${a.pigi}` : ''}${a.paradoxi ? ` · ${a.paradoxi}` : ''}`), ...(m.logos ? [m.logos] : [])];
  const tis = (k, themelio) => r.meli.filter(m => m.katastasi === k && (m.eidos === 'themeliosi') === themelio);
  const kokkina = tis('ektos', false), gkri = tis('den_elegxthike', false), themelia = [...tis('ektos', true), ...tis('den_elegxthike', true)];
  const douleia = st(doc, 'section', 'sk-tmima');
  douleia.append(st(doc, 'h2', null, `Εκτός ορίου: ${kokkina.length}`), kokkina.length ? lista(kokkina, giati) : st(doc, 'p', null, 'Κανένα μέλος πάνω από τη θεμελίωση δεν βγήκε εκτός ορίου.'));
  if (gkri.length) {
    const d = syrtari(doc, 'sk-syrtari', `Δεν ελέγχθηκαν: ${gkri.length}`, lista(gkri, m => [m.logos]));
    d.open = gkri.length <= PROEPILOGES.anoixtaXorisElegxo;
    douleia.append(d);
  }
  if (themelia.length) {
    const kyria = themelia.filter(m => !m.voithitiko), voithitika = themelia.filter(m => m.voithitiko);
    douleia.append(syrtari(doc, 'sk-syrtari', `Θεμελίωση: ${kyria.length} για έλεγχο${voithitika.length ? `, και ${voithitika.length} σε βοηθητικά κομμάτια` : ''}`,
      ...(r.paradoxes.edafos ? [st(doc, 'p', null, `${r.paradoxes.edafos}.`)] : []), lista([...kyria, ...voithitika], m => [...(m.voithitiko ? ['Βοηθητικό κομμάτι του υπολογισμού, όχι μέλος του κτιρίου.'] : []), ...giati(m)])));
  }

  // ---------- γ. όλα τα μέλη ανά όροφο ----------
  const STILES = ['Μέλος', 'Διατομή (cm)', 'Σκυρόδεμα', 'Οπλισμός', 'Δυσμενέστερος έλεγχος', 'Κατάσταση', '3D'];
  const oplismosKeimeno = m => m.oplismos.map(o => `${o.thesi} ${o.keimeno ?? AGNOSTO}`).join(' · ') || AGNOSTO;
  function olosOElegxos(m) {
    const k = st(doc, 'div', 'sk-elegxoi'), ul = st(doc, 'ul');
    for (const e of m.elegxoi) {
      const li = st(doc, 'li');
      li.append(sima(doc, KATASTASEIS[e.katastasi]), st(doc, 'b', null, `${ELEGXOI[e.kodikos].etiketa}: `), st(doc, 'span', null, [timiPros(e), pigiElegxou(e), e.syndyasmos && `συνδυασμός ${e.syndyasmos}`, e.paradoxi].filter(Boolean).join(' · ')));
      ul.append(li);
    }
    for (const x of m.minymata) { const li = st(doc, 'li'); li.append(st(doc, 'b', null, `${x.kodikos}: `), st(doc, 'span', null, x.keimeno)); ul.append(li); }
    k.append(ul);
    if (m.logos) k.append(st(doc, 'p', null, m.logos));
    k.append(st(doc, 'p', 'sk-mikra', `${m.id} · ${m.kalypsi === null ? 'χωρίς σύγκριση με το 3D' : `συμπίπτει με το 3D κατά ${grafi(100 * m.kalypsi, 0)} %`}`));
    return k;
  }
  const grammes = new Map();   // id μέλους → η γραμμή του, όταν έχει φτιαχτεί
  function pinakas(meli, titlos) {
    const t = st(doc, 'table', 'k-pinakas sk-pinakas'), thead = st(doc, 'thead'), kef = st(doc, 'tr'), soma = st(doc, 'tbody');
    t.dataset.pykn = 'simpagis';
    for (const s of STILES) { const th = st(doc, 'th', null, s); th.scope = 'col'; kef.append(th); }
    thead.append(kef);
    for (const m of meli) {
      const tr = st(doc, 'tr', 'sk-grammi'), ex = st(doc, 'tr', 'sk-anoigma'), etd = st(doc, 'td');
      const allaxeGrammi = () => {
        if (!etd.children.length) etd.append(olosOElegxos(m));
        ex.hidden = !ex.hidden;
        b.setAttribute('aria-expanded', String(!ex.hidden));
      };
      grammes.set(m.id, { anoixe: () => { if (ex.hidden) allaxeGrammi(); tr.setAttribute('data-stoxos', ''); return b; } });
      const b = koumpi(doc, 'sk-melos', m.melos, e => { e.stopPropagation(); allaxeGrammi(); });
      b.setAttribute('aria-expanded', 'false');
      b.setAttribute('aria-label', `${m.melos}, ${pou(m)}: όλοι οι έλεγχοι`);
      const kelia = [[b, st(doc, 'small', null, [EIDI[m.eidos].etiketa, polla && m.ktirio, m.voithitiko && 'βοηθητικό'].filter(Boolean).join(' · '))], [st(doc, 'span', null, grafi(m.diatomi_cm))], [st(doc, 'span', null, grafi(m.skyrodema))],
        [st(doc, 'span', null, oplismosKeimeno(m)), ...prosFylla(m)], [st(doc, 'span', null, keimenoDysmenesterou(m))], [simaMelous(m)], [sto3d(m, '3D')]];
      kelia.forEach((x, n) => {
        const c = st(doc, n ? 'td' : 'th');
        if (n) c.dataset.etiketa = STILES[n]; else c.scope = 'row';
        c.append(...x);
        tr.append(c);
      });
      tr.addEventListener('click', e => { if (!e.target.closest?.('a,button')) allaxeGrammi(); });
      etd.colSpan = STILES.length;
      ex.hidden = true;
      ex.append(etd);
      soma.append(tr, ex);
    }
    t.append(st(doc, 'caption', 'sk-kryfo', titlos), thead, soma);
    return t;
  }

  const yparxoun = filtra.timesFiltron(FILTRA, r.meli), keimenoMelous = m => `${m.melos} ${m.id} ${m.diatomi_cm ?? ''} ${m.skyrodema ?? ''} ${m.minymata.map(x => x.kodikos).join(' ')}`;
  let F = filtra.filtraApo(FILTRA, search(), yparxoun), orofoi = [];
  const anoixtoi = new Set();   // όροφοι που άνοιξε ο χρήστης
  const pedio = st(doc, 'input', 'k-pedio sk-anazitisi');
  pedio.type = 'search';
  pedio.placeholder = 'Αναζήτηση: μέλος, διατομή, κωδικός';
  pedio.setAttribute('aria-label', 'Αναζήτηση μέλους');
  pedio.value = F.q;
  pedio.addEventListener('input', () => { F.q = pedio.value; efarmose(); });
  const thiki = st(doc, 'details', 'sk-filtra'), titlosFiltron = st(doc, 'summary', 'k-btn k-btn--pykno'), chips = [];
  thiki.append(titlosFiltron);
  for (const { kleidi, etiketa, onoma, times } of FILTRA) {
    const omada = st(doc, 'div', 'sk-omada');
    omada.setAttribute('role', 'group');
    omada.setAttribute('aria-label', etiketa);
    omada.append(st(doc, 'span', 'sk-etiketa', etiketa));
    for (const v of yparxoun[kleidi]) {
      const b = koumpi(doc, 'k-chip', '', () => { if (!F[kleidi].delete(v)) F[kleidi].add(v); efarmose(); });
      chips.push({ b, kleidi, v, onoma: onoma(v), times });
      omada.append(b);
    }
    thiki.append(omada);
  }
  const katharismos = koumpi(doc, 'k-btn k-btn--pykno', 'Καθαρισμός φίλτρων', () => { F = filtra.filtraApo(FILTRA, '', yparxoun); pedio.value = ''; efarmose(); });
  const apotelesma = st(doc, 'p', 'sk-apotelesma'), periexomeno = st(doc, 'div');
  apotelesma.setAttribute('role', 'status');
  const denVrethike = st(doc, 'p', 'sk-proeidopoiisi', 'Το μέλος του συνδέσμου δεν υπάρχει σε αυτά τα στατικά. Ο σύνδεσμος βγήκε από άλλη έκδοση του μοντέλου.');
  denVrethike.hidden = true;

  function orofos(stathmi, meli, anoixto) {
    const t = st(doc, 'section', 'sk-orofos'), h = st(doc, 'h3'), soma = st(doc, 'div', 'sk-soma'), onoma = onomata.get(stathmi);
    const n = Object.fromEntries(SEIRA.map(k => [k, meli.filter(m => m.katastasi === k).length]));
    const b = koumpi(doc, 'sk-titlos', null, () => { deixe(soma.hidden); if (soma.hidden) anoixtoi.delete(stathmi); else anoixtoi.add(stathmi); });
    function deixe(nai) {   // ο πίνακας φτιάχνεται στο πρώτο άνοιγμα: χίλιες γραμμές μαζί βαραίνουν το κινητό
      if (nai && !soma.children.length) soma.append(pinakas([...meli].sort((x, y) => SEIRA.indexOf(x.katastasi) - SEIRA.indexOf(y.katastasi)), `Μέλη: ${onoma}`));
      soma.hidden = !nai;
      b.setAttribute('aria-expanded', String(nai));
    }
    b.append(st(doc, 'span', null, onoma), st(doc, 'span', 'sk-plithos', ` · ${meli.length} · ${metrisi(n)}`));
    h.append(b);
    t.append(h, soma);
    deixe(anoixto);
    return { riza: t, deixe };
  }
  function zografise() {
    const n = filtra.energa(FILTRA, F), l = filtra.filtrarismena(FILTRA, r.meli, F, keimenoMelous), filtro = n > 0 || F.q.trim() !== '';
    titlosFiltron.textContent = n ? `Φίλτρα (${n} ενεργά)` : 'Φίλτρα';
    for (const { b, kleidi, v, onoma, times } of chips) {
      b.setAttribute('aria-pressed', String(F[kleidi].has(v)));
      b.textContent = `${onoma} (${filtra.filtrarismena(FILTRA, r.meli, { ...F, [kleidi]: new Set() }, keimenoMelous).filter(m => times(m).includes(v)).length})`;
    }
    katharismos.hidden = !filtro;
    apotelesma.hidden = !filtro;
    apotelesma.textContent = l.length ? `Δείχνει ${l.length} από ${r.meli.length}.` : 'Κανένα μέλος με αυτά τα φίλτρα.';
    const anoixe = filtro && l.length <= PROEPILOGES.grammesAnoixtes;
    orofoi = [...onomata.keys()].sort((a, b) => a - b).map(s => [s, l.filter(m => m.stathmi === s)]).filter(([, x]) => x.length).map(([s, x]) => orofos(s, x, anoixe || anoixtoi.has(s)));
    periexomeno.replaceChildren(...orofoi.map(o => o.riza));
  }
  function efarmose() { allaxe(filtra.meFiltra(FILTRA, search(), F)); zografise(); }
  thiki.open = filtra.energa(FILTRA, F) > 0;
  const ola = st(doc, 'section', 'sk-tmima');
  ola.append(st(doc, 'h2', null, `Όλα τα μέλη: ${r.meli.length}`), pedio, thiki, apotelesma, katharismos, periexomeno);

  // ---------- δ. από πού βγήκαν ----------
  const dl = st(doc, 'dl');
  const timiParametrou = v => (Array.isArray(v) ? v.join(', ') : typeof v === 'object' ? Object.entries(v).map(([k, x]) => `${k}: ${timiParametrou(x)}`).join(' · ') : grafi(v, 3));
  for (const [k, v] of [
    ['Έκδοση στη βάση', `${meta.ekdosi}, ανέβηκε ${meta.anevike}`], ['Εργαλείο', `${r.paragogi.ergaleio} ${r.paragogi.ekdosi}, ${oraKeimeno(r.paragogi.ora)}`],
    ...Object.values(r.paradoxes).map(v => ['Παραδοχή', v]),
    ...r.ktiria.map(k => [`Κτίριο ${k.ktirio}`, `${k.lysi.programma} ${k.lysi.ekdosi_programmatos ?? '(έκδοση άγνωστη)'} · μοντέλο ${k.montelo.arxeio} (${k.montelo.sha256.slice(0, 12)}) · αρχείο λύσης ${k.lysi.tek_sha256.slice(0, 12)} · αποτελέσματα ${k.lysi.apotelesmata_sha256.slice(0, 12)}`]),
    ...Object.entries(r.parametroi).map(([k, p]) => [k, `${timiParametrou(p.timi)} (${p.monada}) · ${/^\s*χωρίς πηγή/i.test(p.pigi) ? p.pigi : `πηγή: ${p.pigi}`}`]),
  ]) { const g = st(doc, 'div'); g.append(st(doc, 'dt', null, k), st(doc, 'dd', null, v)); dl.append(g); }

  zografise();
  riza.replaceChildren(simansi, ...proeidopoiiseis, st(doc, 'h1', null, 'Στατικά'), denVrethike, ktiria, douleia, ola, syrtari(doc, 'sk-syrtari sk-piges', 'Από πού βγήκαν', dl));

  function deixeMelos(hash) {
    const gids = diavaseSyndesmoStoixeiou(hash);
    if (!gids) return 0;
    const onoma = new URLSearchParams(hash.replace(/^#/, '')).get('melos'), tou = r.meli.filter(m => [...m.global_id, m.mesa_se?.global_id].some(g => gids.includes(g)));
    // Χωρίς μέλος με αυτό το όνομα δεν δείχνει άλλο στη θέση του: η γραμμή θα έμοιαζε με απάντηση
    const l = onoma === null ? tou : tou.filter(m => m.melos === onoma);
    denVrethike.hidden = l.length > 0;
    denVrethike.setAttribute('role', l.length ? 'none' : 'alert');
    if (!l.length) return 0;
    F = filtra.filtraApo(FILTRA, '', yparxoun);   // φίλτρο της διεύθυνσης δεν κρύβει ό,τι ζήτησε ο σύνδεσμος
    pedio.value = '';
    for (const m of l) anoixtoi.add(m.stathmi);
    efarmose();
    const [proto] = l.map(m => grammes.get(m.id).anoixe());
    proto.focus({ preventScroll: true });
    proto.scrollIntoView({ block: 'center' });
    return l.length;
  }
  return { anoixeOla: () => orofoi.forEach(o => o.deixe(true)), deixeMelos };
}
