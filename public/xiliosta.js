// Σελίδα «Ποσοστά», προβολή «Χιλιοστά»: δείχνει το αποτέλεσμα της εντολής `xiliosta` του pagonis-bim και ΔΕΝ υπολογίζει τίποτα (ADR-0025).
// Μόνο μέθοδοι DOM (textContent), ποτέ innerHTML: ό,τι έρχεται από τη βάση γράφεται ως κείμενο. Καμία καθολική μεταβλητή.
import { st } from './sxedia.js';
import { EIDI_EVRIMATON, KATASTASEIS, SIMANSI, dekadikaTou, elegxoi, grafiMeridio } from './xiliosta-koina.js';

/** Οι εντολές της σελίδας για την κοινή γραμμή εργαλείων (v3/grammi_ergaleion.js), στο σχήμα του v3/mitroo_entolon.js (ADR-0017). */
export const ENTOLES_XILIOSTON = Object.freeze([
  { id: 'xi-ektyposi', onoma: 'Εκτύπωση / PDF', eikonidio: 'file-export', etiketa: 'panta', epiloges: ['#ektyposi'], syntomefsi: null, perigrafi: 'Ο πίνακας, οι παράμετροι και οι έλεγχοι σε Α4.' },
  { id: 'xi-csv', onoma: 'Λήψη CSV', eikonidio: 'device-floppy', etiketa: 'panta', epiloges: ['#csv'], syntomefsi: null, perigrafi: 'Ο πίνακας που βλέπεις, για υπολογιστικό φύλλο.' },
  { id: 'xi-xlsx', onoma: 'Λήψη Excel', eikonidio: 'device-floppy', etiketa: 'panta', epiloges: ['#xlsx'], syntomefsi: null, perigrafi: 'Ποσοστά, κοινόχρηστα και στοιχεία σε τρία φύλλα. Μόνο τιμές, χωρίς τύπους.' },
].map(Object.freeze));

/** Η επιλογή πίνακα. `kodikos`: ποιους πίνακες του αποτελέσματος δείχνει. */
export const EPILOGES = Object.freeze({
  1: Object.freeze({ onoma: 'Συνιδιοκτησία οικοπέδου', kodikos: /^P1$/ }),
  2: Object.freeze({ onoma: 'Κοινόχρηστα κάθε κτιρίου', kodikos: /^P2-/ }),
  3: Object.freeze({ onoma: 'Ανελκυστήρες', kodikos: /^P3-/ }),
  4: Object.freeze({ onoma: 'Θέρμανση', kodikos: null }),
  5: Object.freeze({ onoma: 'Στόχος εμβαδού αποθηκών', kodikos: null }),
});
export const pinakesEpilogis = (r, e) => (EPILOGES[e].kodikos ? r.pinakes.filter(p => EPILOGES[e].kodikos.test(p.kodikos)) : []);

const LEXEIS = {
  enas_dromos: 'ένας δρόμος', dyo_dromoi_i_plateia: 'δύο δρόμοι ή πλατεία', dromos_eos_6m: 'δρόμος έως 6 μ.', mono_akalyptos: 'μόνο ακάλυπτος',
  pyloti: 'πυλωτή', akalyptos: 'ακάλυπτος', xorista: 'χωριστά', mazi: 'μαζί με την κατοικία', auto: 'αυτόματα', panta: 'πάντα', pote: 'ποτέ',
};
const lexi = s => (Object.hasOwn(LEXEIS, s) ? LEXEIS[s] : s);

/** Αριθμός με κόμμα, χωρίς διαχωριστικό χιλιάδων· null → «—»· λογική τιμή → ναι / όχι. */
export function grafi(v, dekadika = 3) {
  if (v === null || v === undefined || v === '') return '—';
  if (typeof v === 'boolean') return v ? 'ναι' : 'όχι';
  if (typeof v === 'number') return v.toLocaleString('el-GR', { maximumFractionDigits: dekadika, useGrouping: false });
  if (Array.isArray(v)) return v.map(x => grafi(x, dekadika)).join(', ') || '—';
  if (typeof v === 'object') return Object.entries(v).map(([k, x]) => `${lexi(k)}: ${typeof x === 'object' ? `(${grafi(x)})` : grafi(x)}`).join(' · ');
  return lexi(v);
}
export const xorisPigi = pigi => /^\s*(?:$|χωρίς πηγή)/i.test(pigi);
const meridia = n => (n === 1000 ? '‰' : `στα ${n}`);
const EYRIMA = { leipei: 'Λείπει', provlima: 'Πρόβλημα', proeidopoiisi: 'Προσοχή' };

// ---------- στήλες: ο ίδιος ορισμός για τον πίνακα της σελίδας και για το CSV ----------
// `meridio`: πόσα δεκαδικά γράφονται πάντα (45,30), ώστε όλη η στήλη να διαβάζεται ίδια.
const S = (onoma, timi, alla = {}) => ({ onoma, timi, arithmos: true, dekadika: 3, ...alla });
const K = (onoma, timi, alla = {}) => ({ onoma, timi, arithmos: false, ...alla });

/** Οι στήλες ενός πίνακα χιλιοστών. Κάθε τιμή διαβάζεται από το αποτέλεσμα, όπως είναι. */
export function stiles(r, p) {
  const kat = new Map(r.katoikies.map(k => [k.kodikos, k])), apo = new Map(r.apothikes.map(a => [a.kodikos, a]));
  const k = f => g => { const x = kat.get(g.kodikos); return x ? f(x) : null; };
  const d = dekadikaTou(p), koina = [
    S('Βάρος W', g => g.varos, { synolo: p.athroisma_varon }), S(`Ακριβές ${meridia(p.n)}`, g => g.akrives, { dekadika: 3 + d }),
    S(`${p.n === 1000 ? 'Χιλιοστά' : 'Μερίδια'} ${meridia(p.n)}`, g => g.xiliosta, { synolo: p.athroisma, entono: true, meridio: d }),
  ];
  if (p.kodikos.startsWith('P3-')) {
    return [K('Ιδιοκτησία', g => g.kodikos), S('Κλειστό τ.μ.', g => g.kleisto_m2), S('Όροφος χρήσης', g => g.orofos_anelkystira), S('κ ανελκυστήρα', g => g.k_anelkystira),
      K('Πηγή ή εξαίρεση', g => g.k_anelkystira_pigi), ...koina];
  }
  return [
    K('Ιδιοκτησία', g => g.kodikos), K('Κτίριο', g => g.ktirio), K('Όροφος', k(x => x.epipeda.map(e => e.orofos))),
    S('Κλειστό τ.μ.', g => kat.get(g.kodikos)?.kleisto_m2 ?? apo.get(g.kodikos)?.emvado_m2 ?? null), S('Ημιυπαίθριοι τ.μ.', k(x => x.hmiypaithrioi_m2)), S('Εξώστες τ.μ.', k(x => x.exostes_m2)),
    S('κ ορόφου (μέσος)', k(x => x.k_mesos)), S('κ πρόσοψης', k(x => x.k_prosopsis)), S('κ μεγέθους', k(x => x.k_megethous)), S('κ ποιότητας', k(x => x.k_poiotitas)),
    S('κ αποθήκης', g => apo.get(g.kodikos)?.k_apothikis ?? null), ...koina,
    K('Αποθήκη', g => (g.eidos === 'apothiki' ? `δεμένη με ${g.demeni_me}` : r.apothikes.filter(a => a.katoikia === g.kodikos).map(a => a.kodikos))),
    K('Θέση', g => r.theseis.filter(t => t.katoikia === g.kodikos).map(t => t.kodikos)),
  ];
}
const STILES_DIANOMIS = [K('Κατοικία', g => g.katoikia), S('Σταθμισμένη επιφάνεια W0', g => g.w0), S('Στόχος τ.μ.', g => g.stoxos_m2), S('Σχέδιο τ.μ.', g => g.sxediou_m2), S('Απόκλιση τ.μ.', g => g.apoklisi_m2)];
const STILES_GNOSTON = [
  K('Κατοικία', k => k.kodikos), K('Κτίριο', k => k.ktirio), K('Όροφος', k => k.epipeda.map(e => e.orofos)), S('Κλειστό τ.μ.', k => k.kleisto_m2),
  S('Ημιυπαίθριοι τ.μ.', k => k.hmiypaithrioi_m2), S('Εξώστες τ.μ.', k => k.exostes_m2), K('Πρόσοψη', k => k.prosopsi), S('Σταθμισμένη επιφάνεια W0', k => k.w0),
];
const STILES_APOTHIKON = [
  K('Αποθήκη', a => a.kodikos), K('Κτίριο', a => a.ktirio), K('Δεμένη με', a => a.katoikia), S('τ.μ.', a => a.emvado_m2), S('κ αποθήκης', a => a.k_apothikis),
  S('Βάρος W', a => a.w), K('Πηγή συντελεστή', a => a.k_apothikis_pigi, { pigi: true }),
];
const STILES_THESEON = [
  K('Θέση', t => t.kodikos), K('Είδος', t => t.eidos), K('Κατοικία', t => t.katoikia), S('Αυτοκίνητα', t => t.oximata), S('τ.μ.', t => t.emvado_m2), S('κ θέσης', t => t.k_thesis),
  S('Βάρος W', t => t.w), K('Πηγή συντελεστή', t => t.k_thesis_pigi, { pigi: true }),
];
const STILES_PARAMETRON = [K('Παράμετρος', p => p.perigrafi), K('Όνομα', p => p.onoma), K('Τιμή', p => p.timi), K('Πηγή', p => p.pigi, { pigi: true }), K('Άλλαξε από την προεπιλογή', p => p.allaxe)];

// ---------- «Γιατί αυτός ο αριθμός» ----------
/** Τα βήματα μιας γραμμής: [{ titlos, keimeno, pigi? }]. Οι αριθμοί είναι του αποτελέσματος· εδώ μόνο μπαίνουν σε σειρά. */
export function vimata(r, p, g) {
  const v = [], vale = (titlos, keimeno, pigi) => v.push({ titlos, keimeno, ...(pigi ? { pigi } : {}) });
  const piges = (...l) => [...new Set(l.filter(Boolean))].join(' | ');
  const f = x => grafi(x, 6), par = o => r.parametroi[o], k = r.katoikies.find(x => x.kodikos === g.kodikos);
  if (p.kodikos.startsWith('P3-')) {
    vale('Βάρος στον ανελκυστήρα', `${f(g.kleisto_m2)} τ.μ. × ${f(g.k_anelkystira)} = ${f(g.varos)}`, g.k_anelkystira_pigi);
  } else if (g.eidos === 'apothiki') {
    const a = r.apothikes.find(x => x.kodikos === g.kodikos);
    if (a) vale('Σταθμισμένα τ.μ. αποθήκης', `${f(a.emvado_m2)} τ.μ. × ${f(a.k_apothikis)} = ${f(g.varos)}`, a.k_apothikis_pigi);
  } else if (k) {
    for (const e of k.epipeda) vale(`Όροφος ${e.orofos}`, `${f(e.kleisto_m2)} τ.μ. × ${f(e.k_orofou)} = ${f(e.ginomeno)}`, e.k_orofou_pigi);
    vale('Μέσος συντελεστής ορόφου', `${f(k.k_mesos)}, για ${f(k.kleisto_m2)} τ.μ. κλειστών χώρων`);
    vale('Ανοιχτοί χώροι, ισοδύναμα τ.μ.', `ημιυπαίθριοι ${f(k.hmiypaithrioi_m2)} × ${f(par('k_hmiypaithriou')?.timi)} + εξώστες ${f(k.exostes_m2)} × ${f(par('k_exosti')?.timi)} = ${f(k.anoixtoi_isodynamo_m2)}`, piges(par('k_hmiypaithriou')?.pigi, par('k_exosti')?.pigi));
    vale('Σταθμισμένη επιφάνεια W0', `πρόσοψη ${f(k.k_prosopsis)} (${grafi(k.prosopsi)}) × μέγεθος ${f(k.k_megethous)} × ποιότητα ${f(k.k_poiotitas)} × [ ${k.epipeda.map(e => f(e.ginomeno)).join(' + ')} + ${f(k.k_mesos)} × ${f(k.anoixtoi_isodynamo_m2)} ] = ${f(k.w0)}`, piges(par('k_prosopsis')?.pigi, k.k_megethous_pigi, k.k_poiotitas_pigi));
    if (g.w_apothikon) {
      const a = r.apothikes.filter(x => x.katoikia === g.kodikos);
      vale('Αποθήκες', `${a.map(x => `${x.kodikos}: ${f(x.emvado_m2)} τ.μ. × ${f(x.k_apothikis)}`).join(' + ')} = ${f(g.w_apothikon)}`, piges(...a.map(x => x.k_apothikis_pigi)));
    }
    if (g.w_theseon) {
      const t = r.theseis.filter(x => x.katoikia === g.kodikos);
      vale('Θέσεις στάθμευσης', `${t.map(x => `${x.kodikos}: ${f(x.emvado_m2)} τ.μ. × ${f(x.k_thesis)}`).join(' + ')} = ${f(g.w_theseon)}`, piges(...t.map(x => x.k_thesis_pigi)));
    }
    vale('Βάρος W', `${f(g.w0)} + αποθήκες ${f(g.w_apothikon)} + θέσεις ${f(g.w_theseon)} = ${f(g.varos)}`);
  }
  vale('Μερίδιο', `${p.n} × ${f(g.varos)} ÷ ${f(p.athroisma_varon)} = ${f(g.akrives)}`);
  const d = dekadikaTou(p), m = x => grafiMeridio(x, d);
  vale('Στρογγυλοποίηση', `${d ? `με ${d} ${d === 1 ? 'δεκαδικό' : 'δεκαδικά'}` : 'ακέραιο'} ${m(g.akeraio)}, υπόλοιπο ${f(g.ypoloipo)}. ${g.xiliosta > g.akeraio
    ? `Πήρε ${d ? m(1 / 10 ** d) : 'ένα'} από όσα περίσσευαν, γιατί έχει από τα μεγαλύτερα υπόλοιπα: ${m(g.xiliosta)}` : `Μένει ${m(g.xiliosta)}`}.`, piges(par('n')?.pigi, d && par('dekadika')?.pigi));
  return v;
}

// ---------- CSV (RFC 4180, με «;» και κόμμα στα δεκαδικά, όπως το ανοίγει το ελληνικό Excel) ----------
/** Ένα κελί. Κείμενο που μοιάζει με αριθμό ή ημερομηνία («1.04», «123456e78901», «-1, 0») γράφεται ="…", αλλιώς το Excel το αλλάζει.
 *  Κείμενο που θα διαβαζόταν ως τύπος (= + - @) παίρνει απόστροφο μπροστά, ώστε να μην εκτελεστεί τίποτα. */
export function keliCsv(v, s = null) {
  if (typeof v === 'number') return s?.meridio === undefined ? grafi(v, 6) : grafiMeridio(v, s.meridio);
  let t = v === null || v === undefined || (Array.isArray(v) && !v.length) ? '' : s?.arithmos ? String(v) : grafi(v);
  if (/^[\s+-]*[.,]?\d[^"\p{Cc}]{0,60}$/u.test(t)) { if (!/^(?:0|-?[1-9]\d{0,14})$/.test(t)) t = `="${t}"`; } else if (/^\s*[=+\-@＝＋－＠]|^[\t\r\n]/.test(t)) t = `'${t}`;
  return /[";\r\n]/.test(t) ? `"${t.replaceAll('"', '""')}"` : t;
}
/** Ο επιλεγμένος πίνακας ως CSV, πάντα με τη σήμανση και την κατάσταση πάνω. null όταν δεν υπάρχει πίνακας. */
export function csv(r, e, meta) {
  const meri = Number(e) === 5
    ? r.dianomes_apothikon.map(d => ({ titlos: `Π5 Στόχος αποθηκών κτιρίου ${d.ktirio}`, stiles: STILES_DIANOMIS, grammes: d.grammes }))
    : pinakesEpilogis(r, e).map(p => ({ titlos: p.titlos, stiles: stiles(r, p), grammes: p.grammes }));
  if (!meri.length) return null;
  const g = [[SIMANSI], [r.simansi], ['Κατάσταση', KATASTASEIS[r.katastasi].etiketa], ['Έργο', r.ergo], ['Έκδοση', meta.ekdosi], ['Ανέβηκε', meta.anevike],
    ...r.evrimata.map(x => [EYRIMA[x.eidos], x.antikeimeno, x.keimeno])].map(x => x.map(t => keliCsv(t)));
  for (const m of meri) {
    g.push([], [keliCsv(m.titlos)], m.stiles.map(s => keliCsv(s.onoma)), ...m.grammes.map(x => m.stiles.map(s => keliCsv(s.timi(x), s))));
    if (m.stiles.some(s => 'synolo' in s)) g.push(m.stiles.map((s, n) => (n ? keliCsv(s.synolo, s) : 'Σύνολο')));
  }
  return `\uFEFF${g.map(x => x.join(';')).join('\r\n')}\r\n`;
}

// ---------- DOM ----------
const sima = (doc, eidos, keimenoSimatos) => st(doc, 'span', `k-sima k-sima--${eidos}`, keimenoSimatos);

/** Πίνακας από στήλες και γραμμές. `giati(γραμμή)` → βήματα: προσθέτει το κουμπί «Γιατί;» και τη γραμμή που ανοίγει. */
function pinakas(doc, titlos, stl, grammes, giati = null) {
  const t = st(doc, 'table', 'k-pinakas xi-pinakas'), kef = st(doc, 'tr'), soma = st(doc, 'tbody');
  t.dataset.pykn = 'simpagis';
  const thead = st(doc, 'thead');
  for (const s of stl) { const th = st(doc, 'th', s.arithmos ? 'k-arithmos' : '', s.onoma); th.scope = 'col'; kef.append(th); }
  if (giati) { const th = st(doc, 'th', 'xi-koumpi', 'Γιατί αυτός ο αριθμός'); th.scope = 'col'; kef.append(th); }
  thead.append(kef);
  const keli = (tag, s, v) => {
    const xoris = s.pigi && xorisPigi(v);
    const c = st(doc, tag, [s.arithmos && 'k-arithmos', s.entono && 'xi-entono', !xoris && grafi(v) === '—' && 'xi-keno'].filter(Boolean).join(' '));
    c.dataset.etiketa = s.onoma;
    if (xoris) c.append(sima(doc, 'prosoxi', 'χωρίς πηγή'));   // το σήμα λέει ήδη «χωρίς πηγή»: μένει μόνο η εξήγηση
    c.append(st(doc, 'span', '', xoris ? v.replace(/^\s*χωρίς πηγή[\s·,:]*/i, '') : s.meridio !== undefined && typeof v === 'number' ? grafiMeridio(v, s.meridio) : grafi(v, s.dekadika)));
    return c;
  };
  for (const g of grammes) {
    const tr = st(doc, 'tr');
    stl.forEach((s, n) => { const c = keli(n ? 'td' : 'th', s, s.timi(g)); if (!n) c.scope = 'row'; tr.append(c); });
    soma.append(tr);
    if (!giati) continue;
    const td = st(doc, 'td', 'xi-koumpi'), b = st(doc, 'button', 'k-btn k-btn--pykno', 'Γιατί;'), ex = st(doc, 'tr', 'xi-giati'), etd = st(doc, 'td');
    b.type = 'button';
    b.setAttribute('aria-expanded', 'false');
    b.setAttribute('aria-label', `Γιατί; ${stl[0].timi(g)}, ${titlos}`);
    ex.hidden = true;
    etd.colSpan = stl.length + 1;
    b.addEventListener('click', () => {
      if (!etd.children.length) {
        const ol = st(doc, 'ol');
        for (const v of giati(g)) {
          const li = st(doc, 'li');
          li.append(st(doc, 'b', '', `${v.titlos}: `), st(doc, 'span', '', v.keimeno));
          if (v.pigi) li.append(st(doc, 'small', '', `Πηγή: ${v.pigi}`));
          ol.append(li);
        }
        etd.append(ol);
      }
      ex.hidden = !ex.hidden;
      b.setAttribute('aria-expanded', String(!ex.hidden));
    });
    td.append(b); tr.append(td); ex.append(etd); soma.append(ex);
  }
  t.append(st(doc, 'caption', '', titlos), thead, soma);
  if (stl.some(s => 'synolo' in s)) {
    const tr = st(doc, 'tr'), tf = st(doc, 'tfoot');
    stl.forEach((s, n) => {
      const c = n ? keli('td', s, s.synolo ?? null) : st(doc, 'th', '', 'Σύνολο');
      if (n && !('synolo' in s)) c.replaceChildren();
      tr.append(c);
    });
    if (giati) tr.append(st(doc, 'td', 'xi-koumpi'));
    tf.append(tr); t.append(tf);
  }
  const kouti = st(doc, 'div', 'xi-kylisi');
  kouti.append(t);
  return kouti;
}

function tmima(doc, titlos, ...paidia) {
  const s = st(doc, 'section', 'xi-tmima');
  s.append(st(doc, 'h2', null, titlos), ...paidia.filter(Boolean));
  return s;
}
const p = (doc, k) => st(doc, 'p', null, k);

/** Πάνω μέρος: σήμανση, κατάσταση, έκδοση και ημερομηνία, και τι λείπει. */
export function kefalida(riza, r, meta) {
  const doc = riza.ownerDocument, sim = st(doc, 'p', 'xi-simansi'), kat = KATASTASEIS[r.katastasi], h = st(doc, 'div', 'xi-titlos');
  sim.append(st(doc, 'strong', null, `${SIMANSI}.`), st(doc, 'span', null, r.simansi));
  h.append(st(doc, 'h1', null, `Χιλιοστά · ${r.ergo}`), sima(doc, kat.sima, kat.etiketa));
  const dl = st(doc, 'dl', 'xi-stoixeia');
  for (const [k, v] of [
    ['Έκδοση', meta.ekdosi], ['Ανέβηκε', meta.anevike], ['Ημερομηνία υπολογισμού', 'δεν τη γράφει το αποτέλεσμα'],
    ['Εμβαδά', r.vasi_emvadou.perigrafi], ...r.piges.map(x => ['Πηγή', `${x.arxeio} (${x.sha256.slice(0, 12)})`]),
  ]) { const g = st(doc, 'div'); g.append(st(doc, 'dt', null, k), st(doc, 'dd', null, v)); dl.append(g); }
  const evr = [];
  for (const [eidos, titlos] of Object.entries(EIDI_EVRIMATON)) {
    const l = r.evrimata.filter(e => e.eidos === eidos);
    if (!l.length) continue;
    const s = st(doc, 'section', `xi-evrimata xi-evrimata--${eidos}`), ul = st(doc, 'ul');
    for (const e of l) { const li = st(doc, 'li'); li.append(st(doc, 'b', null, `${e.antikeimeno}: `), st(doc, 'span', null, e.keimeno)); ul.append(li); }
    s.append(st(doc, 'h2', null, `${titlos} (${l.length})`), ul);
    evr.push(s);
  }
  riza.replaceChildren(sim, h, dl, ...evr);
}

/** Ο πίνακας της επιλογής 1–5. */
export function provoli(riza, r, e) {
  const doc = riza.ownerDocument, komatia = [st(doc, 'h2', null, `Π${e} · ${EPILOGES[e].onoma}`)];
  if (Number(e) === 4) komatia.push(p(doc, r.simeiosi_p4));
  else if (Number(e) === 5) {
    if (!r.dianomes_apothikon.length) komatia.push(p(doc, 'Δεν έχει δοθεί διανομή αποθηκών.'));
    for (const d of r.dianomes_apothikon) {
      komatia.push(p(doc, `Κτίριο ${d.ktirio}: διαθέσιμα ${grafi(d.emvado_m2)} τ.μ., ελάχιστο ${grafi(d.s_min_m2)} τ.μ. Εξαιρούνται: ${d.exairountai.join(', ') || 'καμία'}.`),
        pinakas(doc, `Στόχος αποθηκών κτιρίου ${d.ktirio}`, STILES_DIANOMIS, d.grammes));
    }
  } else if (r.katastasi === 'ellipes') {
    komatia.push(p(doc, 'Δεν βγαίνει πίνακας χιλιοστών όσο λείπουν δεδομένα. Αυτά είναι γνωστά ως τώρα:'), pinakas(doc, 'Στοιχεία κατοικιών', STILES_GNOSTON, r.katoikies));
  } else {
    const l = pinakesEpilogis(r, e);
    if (Number(e) === 1) {
      const a = Object.entries(l[0].ana_ktirio ?? {});
      if (a.length) komatia.push(p(doc, `Ανά κτίριο: ${a.map(([k, v]) => `${k} = ${grafi(v)}`).join(' · ')}.`));
    }
    if (Number(e) === 2) komatia.push(p(doc, r.simeiosi_p2a));
    if (!l.length) komatia.push(p(doc, 'Το αποτέλεσμα δεν έχει τέτοιον πίνακα.'));
    for (const x of l) komatia.push(pinakas(doc, x.titlos, stiles(r, x), x.grammes, g => vimata(r, x, g)));
  }
  riza.replaceChildren(...komatia);
}

/** Ό,τι δεν αλλάζει με την επιλογή: έλεγχοι, αποθήκες, θέσεις, παράμετροι, σύγκριση με το εμβαδόν. */
export function leptomereies(riza, r) {
  const doc = riza.ownerDocument, ul = st(doc, 'ul', 'xi-elegxoi');
  for (const e of elegxoi(r)) {
    const li = st(doc, 'li');
    li.append(sima(doc, e.ok === null ? 'prosoxi' : e.ok ? 'ok' : 'sfalma', e.ok === null ? 'Προσοχή' : e.ok ? 'Εντάξει' : 'Λάθος'), st(doc, 'b', null, `${e.onoma}: `), st(doc, 'span', null, e.keimeno));
    ul.append(li);
  }
  const xoris = (ti, l) => l.length > 0 && p(doc, `Κατοικίες χωρίς ${ti}: ${l.join(', ')}.`);
  const xorista = r.apothikes.length > 0 && r.parametroi.apothikes_xiliosta?.timi === 'xorista', syg = r.sygkrisi_me_emvado, p1 = r.pinakes.find(x => x.kodikos === 'P1'), meridio = dekadikaTou(p1), teliko = new Map((p1?.grammes ?? []).map(g => [g.kodikos, g.xiliosta]));
  riza.replaceChildren(
    tmima(doc, 'Έλεγχοι', ul),
    tmima(doc, 'Αποθήκες', r.apothikes.length ? pinakas(doc, 'Αποθήκες και κατοικίες', STILES_APOTHIKON, r.apothikes) : p(doc, 'Καμία αποθήκη.'), xoris('αποθήκη', r.katoikies_xoris_apothiki)),
    tmima(doc, 'Θέσεις στάθμευσης', p(doc, `Μετρούν στη στάθμιση: ${grafi(r.thesi_metra.metroun)} (${r.thesi_metra.logos}).`),
      r.theseis.length > 0 && pinakas(doc, 'Θέσεις και κατοικίες', STILES_THESEON, r.theseis), xoris('θέση', r.thesi_metra.katoikies_xoris_thesi)),
    tmima(doc, 'Παράμετροι', p(doc, `Συντελεστής εμπορικότητας (ΣΕ): ${r.ktiria.map(k => `κτίριο ${k.kodikos} = ${grafi(k.se)}`).join(' · ')}.`),
      pinakas(doc, 'Παράμετροι με την πηγή τους', STILES_PARAMETRON, Object.entries(r.parametroi).map(([onoma, x]) => ({ onoma, ...x })))),
    ...(syg ? [tmima(doc, 'Σύγκριση με σκέτο εμβαδόν', p(doc, `${syg.titlos}.${xorista ? ' Οι αποθήκες έχουν δική τους γραμμή στον Π1 και δεν μπαίνουν εδώ, άρα η στήλη «Σταθμισμένα (Π1)» έχει μικρότερο άθροισμα.' : ''}`), pinakas(doc, 'Σταθμισμένη επιφάνεια και εμβαδόν',
      [K('Κατοικία', x => x[0]), S('Σταθμισμένα (Π1)', x => teliko.get(x[0]), { meridio }), S('Μόνο με εμβαδόν', x => x[1], { meridio })], Object.entries(syg.xiliosta)))] : []),
  );
}
