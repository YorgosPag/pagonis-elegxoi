// Σελίδα «Ποσοστά», προβολή «Επιφάνειες και ποσοστό» (ADR-0035): δείχνει τον πίνακα που έβγαλε το scripts/pososta.mjs και ΔΕΝ
// υπολογίζει τίποτα. Μόνο μέθοδοι DOM (textContent), ποτέ innerHTML. Οι στήλες ορίζονται μία φορά, εδώ, για οθόνη, CSV και xlsx.
// Τα χιλιοστά είναι η άλλη προβολή (xiliosta.js): άλλη μέθοδος και άλλη μονάδα, γι' αυτό δεν μπαίνουν ποτέ στον ίδιο πίνακα.
import { FRASI_EPIFANEION, KATASTASEIS_EPIFANEION, METHODOS, MOIRASMATA, elegxoiEpifaneion, onomaOrofon, onomaOrofoy } from './pososta-koina.js';
import { st } from './sxedia.js';
import { grafi, keliCsv, xorisPigi } from './xiliosta.js';
import { SIMANSI, dekadikaTou, grafiMeridio } from './xiliosta-koina.js';

export const TITLOS_EPIFANEION = 'Πίνακας ποσοστών';
const YPOSIMEIOSI = 'Τα τ.μ. στρογγυλεύονται ένα ένα και τα σύνολα βγαίνουν από τις ακριβείς τιμές, άρα ένα άθροισμα μπορεί να διαφέρει κατά 0,01. Τα ποσοστά κλείνουν ακριβώς στο 100,00.';

/** Αριθμός του αρχείου («26.18») όπως διαβάζεται στα ελληνικά· ό,τι λείπει → «—», ποτέ 0. */
export const arithmosEl = v => (v === null || v === undefined ? '—' : String(v).replace('.', ','));
const orofosOlos = n => (n > 0 ? `${onomaOrofoy(n)} όροφος` : onomaOrofoy(n));
const omadaOrofoy = l => (l.length === 1 ? orofosOlos(l[0]) : onomaOrofon(l));

// ---------- στήλες ----------
const A = (onoma, timi) => ({ onoma, timi, arithmos: true }), K = (onoma, timi) => ({ onoma, timi, arithmos: false });
/** Οι στήλες του κύριου πίνακα. Με παραδοχές, το «*» μπαίνει σε όσες επηρεάζονται· η εξήγηση είναι στην κορυφή. */
export function stilesEpifaneion(p) {
  const a = p.katastasi === 'me_paradoxi' ? ' *' : '';
  return [
    K('Κωδικός', g => g.kodikos), K('Όροφος', g => (g.epipeda ? onomaOrofon(g.epipeda.map(e => e.orofos)) : null)), K('Είδος', g => g.eidos ?? null), A('Επιφάνεια ιδιοκτησίας (τ.μ.)', g => g.E),
    A(`Μερίδιο κλιμακοστασίου (τ.μ.)${a}`, g => g.S), A(`Μερίδιο κοινοχρήστων (τ.μ.)${a}`, g => g.M), A(`Συνολική επιφάνεια (τ.μ.)${a}`, g => g.T),
    { ...A(`Ποσοστό επιφάνειας στο κτίριο (%)${a}`, g => g.pososto_ktirioy ?? null), entono: true }, { ...A(`Ποσοστό επιφάνειας στο σύνολο (%)${a}`, g => g.pososto_synoloy), entono: true },
    K('Σημείωση', g => g.simeioseis?.join(' ') || null),
  ];
}
export const STILES_KOINOCHRISTON = Object.freeze([
  K('Χώρος', k => [k.kodikos, k.onoma].filter(Boolean).join(' · ') || k.guid), K('Κτίριο', k => k.ktirio), K('Όροφος', k => onomaOrofoy(k.orofos)), A('Επιφάνεια (τ.μ.)', k => k.m2), K('Μοιράζεται', k => MOIRASMATA[k.moirasma]), K('Πηγή', k => k.pigi),
]);
export const STILES_ENIMEROSIS = Object.freeze([
  K('Κωδικός', g => g.kodikos), A('Δωμάτια χωρίς τοίχους (τ.μ.)', g => g.enimerosi.katharo_m2), A('Ημιυπαίθριοι (τ.μ.)', g => g.enimerosi.hmiypaithrioi_m2), A('Εξώστες (τ.μ.)', g => g.enimerosi.exostes_m2),
  K('Αποθήκη', g => g.enimerosi.apothikes.map(a => `${a.kodikos} (${arithmosEl(a.m2)} τ.μ.)`).join(', ') || null), K('Θέση στάθμευσης', g => g.enimerosi.theseis.join(', ') || null),
]);
export const STILES_PARAMETRON = Object.freeze([K('Παράμετρος', x => x.perigrafi), K('Όνομα', x => x.id), K('Ρύθμιση', x => grafi(x.timi)), { ...K('Πηγή', x => x.pigi), pigi: true }]);

/** Ο κύριος πίνακας σε γραμμές, με τη σειρά που φαίνεται: { eidos: 'ktirio'|'omada'|'grammi'|'synolo_omadas'|'synolo_ktirioy'|'synolo', … }. */
export function seiresEpifaneion(p) {
  return [...p.ktiria.flatMap(k => [
    { eidos: 'ktirio', titlos: `Κτίριο ${k.ktirio}`, ktirio: k.ktirio },
    ...p.omades.filter(o => o.ktirio === k.ktirio).flatMap(o => {
      const titlos = omadaOrofoy(o.orofoi), idia = g => g.ktirio === o.ktirio && g.epipeda.length === o.orofoi.length && g.epipeda.every((e, n) => e.orofos === o.orofoi[n]);
      return [{ eidos: 'omada', titlos, ktirio: k.ktirio }, ...p.grammes.filter(idia).map(x => ({ eidos: 'grammi', x, ktirio: k.ktirio })), { eidos: 'synolo_omadas', titlos: `Σύνολο, ${titlos}`, x: o, ktirio: k.ktirio }];
    }),
    { eidos: 'synolo_ktirioy', titlos: `Σύνολο κτιρίου ${k.ktirio}`, x: k, ktirio: k.ktirio },
  ]), { eidos: 'synolo', titlos: 'Γενικό σύνολο', x: p.geniko, ktirio: null }];
}

// ---------- «Γιατί αυτός ο αριθμός» ----------
/** Τα βήματα μιας γραμμής: [{ titlos, keimeno, pigi? }]. Οι αριθμοί είναι του αρχείου· εδώ μόνο μπαίνουν σε σειρά.
 *  Μόνο εδώ φαίνονται μαζί ποσοστό επιφάνειας και χιλιοστά, με τη φράση που τα ξεχωρίζει. */
export function vimataEpifaneion(p, g, xiliosta = null) {
  const v = [], vale = (titlos, keimeno, pigi) => v.push({ titlos, keimeno, ...(pigi ? { pigi } : {}) }), f = arithmosEl;
  const k = p.ktiria.find(x => x.ktirio === g.ktirio), orofos = o => p.orofoi.find(x => x.ktirio === g.ktirio && x.orofos === o), polla = g.epipeda.length > 1;
  const koinaKt = p.koinochrista.filter(x => x.ktirio === g.ktirio && x.moirasma === 'ktirio').length;
  vale('Επιφάνεια ιδιοκτησίας', `${polla ? `${g.epipeda.map(e => `${onomaOrofoy(e.orofos)} ${f(e.E)}`).join(' + ')} = ` : ''}${f(g.E)} τ.μ., ${p.vasi.perigrafi}`);
  if (g.T === null) { vale('Μερίδια και ποσοστό', 'Δεν βγαίνουν, γιατί λείπουν δεδομένα. Με ένα εμβαδόν να λείπει αλλάζουν όλα.'); return v; }
  for (const e of g.epipeda) {
    const o = orofos(e.orofos);
    vale(`Μερίδιο κλιμακοστασίου, ${orofosOlos(e.orofos)}`, Number(e.S) ? `${f(e.E)} × ${f(o.koina)} ÷ ${f(o.E)} = ${f(e.S)} τ.μ.` : '0,00 τ.μ., δεν παίρνει μερίδιο σε κοινόχρηστα αυτού του ορόφου');
  }
  vale('Μερίδιο κοινοχρήστων', `(${f(g.E)} + ${f(g.S)}) × ${f(k.M)} ÷ (${f(k.E)} + ${f(k.S)}) = ${f(g.M)} τ.μ., από ${koinaKt === 1 ? 'έναν χώρο που εξυπηρετεί' : `${koinaKt} χώρους που εξυπηρετούν`} όλο το κτίριο`);
  vale('Συνολική επιφάνεια', `${f(g.E)} + ${f(g.S)} + ${f(g.M)} = ${f(g.T)} τ.μ.`);
  vale('Ποσοστό επιφάνειας στο κτίριο', `${f(g.T)} ÷ ${f(k.T)} = ${f(g.pososto_ktirioy)} %`);
  vale('Ποσοστό επιφάνειας στο σύνολο', `${f(g.T)} ÷ ${f(p.geniko.T)} = ${f(g.pososto_synoloy)} %`);
  vale('Στρογγύλευση', `${YPOSIMEIOSI} Τα εκατοστά που περισσεύουν πάνε στα μεγαλύτερα υπόλοιπα.`);
  const p1 = xiliosta?.pinakes.find(x => x.kodikos === 'P1'), x1 = p1?.grammes.find(x => x.kodikos === g.kodikos);
  if (x1) vale('Χιλιοστά οικοπέδου', `${grafiMeridio(x1.xiliosta, dekadikaTou(p1))} στα ${grafi(p1.n)}. Είναι άλλος αριθμός με άλλη μέθοδο: μετρά και όροφο, πρόσοψη, εξώστες και αποθήκη.`);
  return v;
}

// ---------- CSV (RFC 4180, ίδιοι κανόνες κελιού με τα χιλιοστά) ----------
/** Ο πίνακας και τα κοινόχρηστα ως CSV, με τη σήμανση, την κατάσταση και τις παραδοχές πάνω. */
export function csvEpifaneion(p, meta) {
  const s = stilesEpifaneion(p), keli = (c, x) => (c.arithmos ? (c.timi(x) === null ? '' : arithmosEl(c.timi(x))) : keliCsv(c.timi(x)));
  const g = [[SIMANSI], [TITLOS_EPIFANEION], [FRASI_EPIFANEION], ['Κατάσταση', KATASTASEIS_EPIFANEION[p.katastasi].etiketa], ['Έργο', p.ergo], ['Έκδοση', meta.ekdosi], ['Ανέβηκε', meta.anevike],
    ...p.leipei.map(x => ['Λείπει', x.antikeimeno, x.keimeno]), ...p.paradoxes.map(x => ['* Παραδοχή', x]), []].map(l => l.map(t => keliCsv(t)));
  g.push(s.map(c => keliCsv(c.onoma)));
  for (const x of seiresEpifaneion(p)) g.push(x.eidos === 'grammi' ? s.map(c => keli(c, x.x)) : x.x ? s.map((c, n) => (n ? (c.arithmos ? keli(c, x.x) : '') : keliCsv(x.titlos))) : [keliCsv(x.titlos)]);
  g.push([], [keliCsv('Κοινόχρηστα που μοιράστηκαν')], STILES_KOINOCHRISTON.map(c => keliCsv(c.onoma)), ...p.koinochrista.map(x => STILES_KOINOCHRISTON.map(c => keli(c, x))));
  return `\uFEFF${g.map(x => x.join(';')).join('\r\n')}\r\n`;
}

// ---------- DOM ----------
const sima = (doc, eidos, keimeno) => st(doc, 'span', `k-sima k-sima--${eidos}`, keimeno);
const par = (doc, k) => st(doc, 'p', null, k);

function keli(doc, tag, s, x) {
  const v = s.timi(x), xoris = s.pigi && xorisPigi(v ?? ''), keno = v === null || v === undefined || v === '';
  const c = st(doc, tag, [s.arithmos && 'k-arithmos', s.entono && 'xi-entono', keno && !s.arithmos && 'xi-keno'].filter(Boolean).join(' '));
  c.dataset.etiketa = s.onoma;
  if (xoris) c.append(sima(doc, 'prosoxi', 'χωρίς πηγή'));
  c.append(st(doc, 'span', '', keno ? '—' : s.arithmos ? arithmosEl(v) : v));
  return c;
}
function neosPinakas(doc, titlos, stiles, giati) {
  const t = st(doc, 'table', 'k-pinakas xi-pinakas'), thead = st(doc, 'thead'), tr = st(doc, 'tr'), kouti = st(doc, 'div', 'xi-kylisi');
  t.dataset.pykn = 'simpagis';
  for (const s of stiles) { const th = st(doc, 'th', s.arithmos ? 'k-arithmos' : '', s.onoma); th.scope = 'col'; tr.append(th); }
  if (giati) { const th = st(doc, 'th', 'xi-koumpi', 'Γιατί αυτός ο αριθμός'); th.scope = 'col'; tr.append(th); }
  thead.append(tr);
  t.append(st(doc, 'caption', '', titlos), thead);
  kouti.append(t);
  return { t, kouti };
}
const grammi = (doc, stiles, x, klasi = '') => { const tr = st(doc, 'tr', klasi); stiles.forEach((s, n) => { const c = keli(doc, n ? 'td' : 'th', s, x); if (!n) c.scope = 'row'; tr.append(c); }); return tr; };
/** Απλός πίνακας: στήλες και γραμμές, χωρίς ομάδες. `synolo`: η γραμμή που φαίνεται έντονη. */
function aplosPinakas(doc, titlos, stiles, grammes, synolo = null) {
  const { t, kouti } = neosPinakas(doc, titlos, stiles, false), soma = st(doc, 'tbody');
  soma.append(...grammes.map(x => grammi(doc, stiles, x, x === synolo ? 'xi-synolo' : '')));
  t.append(soma);
  return kouti;
}
/** Γραμμή συνόλου: ο τίτλος στην πρώτη στήλη, οι αριθμοί στις δικές τους, οι στήλες κειμένου άδειες. */
function grammiSynoloy(doc, stiles, { titlos, x }, klasi) {
  const tr = st(doc, 'tr', klasi);
  stiles.forEach((s, n) => { if (n) { tr.append(s.arithmos ? keli(doc, 'td', s, x) : st(doc, 'td')); return; } const th = st(doc, 'th', '', titlos); th.scope = 'row'; tr.append(th); });
  tr.append(st(doc, 'td', 'xi-koumpi'));
  return tr;
}
/** Το κουμπί «Γιατί;» μιας γραμμής και η γραμμή που ανοίγει. Τα βήματα γράφονται στο πρώτο άνοιγμα. */
function meGiati(doc, tr, onoma, plithosStilon, vimata) {
  const td = st(doc, 'td', 'xi-koumpi'), b = st(doc, 'button', 'k-btn k-btn--pykno', 'Γιατί;'), ex = st(doc, 'tr', 'xi-giati'), etd = st(doc, 'td');
  b.type = 'button';
  b.setAttribute('aria-expanded', 'false');
  b.setAttribute('aria-label', `Γιατί; ${onoma}`);
  ex.hidden = true;
  etd.colSpan = plithosStilon + 1;
  b.addEventListener('click', () => {
    if (!etd.children.length) {
      const ol = st(doc, 'ol');
      for (const v of vimata()) { const li = st(doc, 'li'); li.append(st(doc, 'b', '', `${v.titlos}: `), st(doc, 'span', '', v.keimeno)); ol.append(li); }
      etd.append(ol);
    }
    ex.hidden = !ex.hidden;
    b.setAttribute('aria-expanded', String(!ex.hidden));
  });
  td.append(b); tr.append(td); ex.append(etd);
  return [tr, ex];
}

/** Πάνω μέρος: σήμανση, η φράση που ξεχωρίζει τον πίνακα από τα χιλιοστά, κατάσταση, τι λείπει και τι είναι παραδοχή. */
export function kefalidaEpifaneion(riza, p, meta) {
  const doc = riza.ownerDocument, sim = st(doc, 'p', 'xi-simansi'), kat = KATASTASEIS_EPIFANEION[p.katastasi], h = st(doc, 'div', 'xi-titlos'), dl = st(doc, 'dl', 'xi-stoixeia');
  sim.append(st(doc, 'strong', null, FRASI_EPIFANEION), st(doc, 'span', null, 'ΣΧΕΔΙΟ, όχι για συμβόλαιο.'));
  h.append(st(doc, 'h1', null, `${TITLOS_EPIFANEION} · ${p.ergo}`), sima(doc, kat.sima, kat.etiketa));
  for (const [k, v] of [['Έκδοση', meta.ekdosi], ['Ανέβηκε', meta.anevike], ['Ακίνητα', String(p.grammes.length)], ['Επιφάνεια ιδιοκτησίας', p.vasi.perigrafi]]) { const g = st(doc, 'div'); g.append(st(doc, 'dt', null, k), st(doc, 'dd', null, v)); dl.append(g); }
  const lista = (klasi, titlos, l) => {
    const s = st(doc, 'section', `xi-evrimata${klasi}`), ul = st(doc, 'ul');
    for (const [b, k] of l) { const li = st(doc, 'li'); if (b) li.append(st(doc, 'b', null, `${b}: `)); li.append(st(doc, 'span', null, k)); ul.append(li); }
    s.append(st(doc, 'h2', null, titlos), ul);
    return s;
  };
  riza.replaceChildren(sim, h, dl,
    ...(p.leipei.length ? [lista(' xi-evrimata--leipei', `Τι λείπει (${p.leipei.length}). Ως τότε δεν βγαίνει κανένα ποσοστό`, p.leipei.map(x => [x.antikeimeno, `${x.keimeno}${x.diorthosi ? `. Διορθώνεται: ${x.diorthosi}` : ''}`]))] : []),
    ...(p.paradoxes.length ? [lista('', `* Παραδοχές (${p.paradoxes.length})`, p.paradoxes.map(x => ['', x]))] : []));
}

/** Ο κύριος πίνακας: ένα κομμάτι για κάθε κτίριο, με ομάδες ορόφων και σύνολα, και στο τέλος το γενικό σύνολο. */
export function provoliEpifaneion(riza, p, xiliosta = null) {
  const doc = riza.ownerDocument, stiles = stilesEpifaneion(p), seires = seiresEpifaneion(p), komatia = [st(doc, 'h2', null, 'Επιφάνειες και ποσοστό')];
  for (const k of p.ktiria) {
    const { t, kouti } = neosPinakas(doc, `Κτίριο ${k.ktirio}`, stiles, true);
    let soma = null;
    for (const x of seires.filter(y => y.ktirio === k.ktirio)) {
      if (x.eidos === 'omada') { soma = st(doc, 'tbody'); const tr = st(doc, 'tr', 'xi-omada'), th = st(doc, 'th', '', x.titlos); th.colSpan = stiles.length + 1; th.scope = 'rowgroup'; tr.append(th); soma.append(tr); t.append(soma); }
      else if (x.eidos === 'grammi') soma.append(...meGiati(doc, grammi(doc, stiles, x.x), `${x.x.kodikos}, κτίριο ${k.ktirio}`, stiles.length, () => vimataEpifaneion(p, x.x, xiliosta)));
      else if (x.eidos === 'synolo_omadas') soma.append(grammiSynoloy(doc, stiles, x, 'xi-synolo'));
      else if (x.eidos === 'synolo_ktirioy') { const tf = st(doc, 'tfoot'); tf.append(grammiSynoloy(doc, stiles, x, '')); t.append(tf); }
    }
    kouti.className = 'xi-kylisi xi-ktirio';
    komatia.push(kouti);
  }
  const arithmoi = stiles.filter(s => s.arithmos), synola = [...p.ktiria.map(k => ({ onoma: `Κτίριο ${k.ktirio}`, ...k })), { onoma: 'Γενικό σύνολο', ...p.geniko }];
  const geniko = aplosPinakas(doc, 'Σύνολα', [K('Κτίριο', x => x.onoma), A('Ακίνητα', x => x.plithos), ...arithmoi.filter(s => !s.onoma.includes('στο κτίριο'))], synola, synola.at(-1));
  riza.replaceChildren(...komatia, geniko, par(doc, YPOSIMEIOSI));
}

function tmima(doc, titlos, ...paidia) { const s = st(doc, 'section', 'xi-tmima'); s.append(st(doc, 'h2', null, titlos), ...paidia); return s; }
function diplomeno(doc, titlos, ...paidia) { const d = st(doc, 'details', 'xi-tmima xi-diplo'); d.append(st(doc, 'summary', null, titlos), ...paidia); return d; }

/** Κάτω από τον πίνακα: τι μοιράστηκε, ό,τι δεν μετρά, οι έλεγχοι και από πού βγήκε. */
export function leptomereiesEpifaneion(riza, p) {
  const doc = riza.ownerDocument, ul = st(doc, 'ul', 'xi-elegxoi'), piges = st(doc, 'ul', 'xi-elegxoi');
  for (const e of elegxoiEpifaneion(p)) {
    const li = st(doc, 'li');
    li.append(sima(doc, e.ok === null ? 'prosoxi' : e.ok ? 'ok' : 'sfalma', e.ok === null ? 'Προσοχή' : e.ok ? 'Εντάξει' : 'Λάθος'), st(doc, 'b', null, `${e.onoma}: `), st(doc, 'span', null, e.keimeno));
    ul.append(li);
  }
  for (const x of p.piges) { const li = st(doc, 'li'); li.append(st(doc, 'b', null, `${x.rolos}: `), st(doc, 'span', null, `${x.arxeio} · sha256 ${x.sha256}`)); piges.append(li); }
  riza.replaceChildren(
    tmima(doc, 'Κοινόχρηστα που μοιράστηκαν', p.koinochrista.length ? aplosPinakas(doc, 'Κάθε χώρος μοιράζεται μία φορά', STILES_KOINOCHRISTON, p.koinochrista) : par(doc, 'Κανένας κοινόχρηστος χώρος.')),
    diplomeno(doc, 'Για ενημέρωση, δεν μετρούν στο ποσοστό', aplosPinakas(doc, 'Δωμάτια, ανοιχτοί χώροι, αποθήκη και θέση', STILES_ENIMEROSIS, p.grammes)),
    tmima(doc, 'Έλεγχοι', ul),
    tmima(doc, 'Στοιχεία', par(doc, `Μέθοδος: αναλογία επιφάνειας, έκδοση ${p.methodos.ekdosi}${p.methodos.ekdosi === METHODOS.ekdosi ? '' : ` (η σελίδα ξέρει την ${METHODOS.ekdosi})`}. ${SIMANSI}.`), aplosPinakas(doc, 'Παράμετροι με την πηγή τους', STILES_PARAMETRON, p.parametroi), piges),
  );
}
