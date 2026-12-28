// Σελίδα «Προμετρήσεις»: τι υλικά θέλει κάθε συνεργείο, ανά κτίριο και όροφο, μόνο ποσότητες (ADR-0041).
// Δεν μετρά και δεν αθροίζει: και τα σύνολα του κτιρίου έρχονται έτοιμα. Ό,τι λείπει γράφεται «λείπει», με τον λόγο του.
// Μόνο μέθοδοι DOM (textContent), ποτέ innerHTML: ό,τι έρχεται από τη βάση γράφεται ως κείμενο. Καμία καθολική μεταβλητή.
import * as filtra from './filtra.js';
import { KATASTASEIS, SEIRA, SIMANSI, metrisi } from './prometriseis-koina.js';
import { sima, st } from './sxedia.js';

/** Οι εντολές της σελίδας για την κοινή γραμμή εργαλείων (v3/grammi_ergaleion.js), στο σχήμα του v3/mitroo_entolon.js (ADR-0017). */
export const ENTOLES_PROMETRISEON = Object.freeze([
  { id: 'pm-ektyposi', onoma: 'Εκτύπωση / PDF', eikonidio: 'file-export', etiketa: 'panta', epiloges: ['#ektyposi'], syntomefsi: null, perigrafi: 'Ό,τι δείχνουν τα φίλτρα, κάθε συνεργείο σε δική του σελίδα Α4.' },
  { id: 'pm-xlsx', onoma: 'Λήψη Excel', eikonidio: 'device-floppy', etiketa: 'panta', epiloges: ['#xlsx'], syntomefsi: null, perigrafi: 'Ό,τι δείχνουν τα φίλτρα, ένα φύλλο ανά συνεργείο, με κενές στήλες για τον προμηθευτή' },
].map(Object.freeze));

/** Η τιμή του φίλτρου ορόφου για ολόκληρο το κτίριο (orofos null στο αρχείο). */
export const OLO = 'OLO';
/** «1.234,5»: ως δύο δεκαδικά. */
export const grafi = v => v.toLocaleString('el-GR', { maximumFractionDigits: 2, useGrouping: 'always' });
export const posotita = (v, monada) => `${grafi(v)} ${monada}`;
const pct = p => (p.monada ? ` ${p.monada}` : '');

/** Τα φίλτρα της σελίδας, για το filtra.js. */
export function filtraPrometriseon(r) {
  const o = l => new Map(l.map(x => [x.id, x.onoma])), k = o(r.ktiria), f = o(r.orofoi), s = o(r.synergeia);
  return [
    { kleidi: 'synergeio', etiketa: 'Συνεργείο', times: g => [g.synergeio], onoma: v => s.get(v), seira: [...s.keys()] },
    { kleidi: 'ktirio', etiketa: 'Κτίριο', times: g => [g.ktirio], onoma: v => k.get(v), seira: [...k.keys()] },
    { kleidi: 'orofos', etiketa: 'Όροφος', times: g => [g.orofos ?? OLO], onoma: v => (v === OLO ? 'Όλο το κτίριο' : f.get(v)), seira: [OLO, ...f.keys()] },
    { kleidi: 'katastasi', etiketa: 'Κατάσταση', times: g => [g.katastasi], onoma: v => KATASTASEIS[v].etiketa, seira: SEIRA },
  ];
}
/** Χωρίς επιλογή ορόφου δείχνει ολόκληρο το κτίριο: όροφοι και σύνολο μαζί θα έμοιαζαν να αθροίζονται. */
export function meProepilogi(F) {
  const orofoi = [...F.orofos].filter(v => v !== OLO);
  return { ...F, orofos: new Set(orofoi.length ? orofoi : [OLO]) };
}

function koumpi(doc, klasi, keimeno, energeia) {
  const b = st(doc, 'button', klasi, keimeno);
  b.type = 'button';
  b.addEventListener('click', energeia);
  return b;
}

/**
 * Όλη η σελίδα μέσα στο riza. search() / allaxe(search): η διεύθυνση, ώστε ένας σύνδεσμος με φίλτρα να στέλνεται.
 * → { anoixeOla() πριν από την εκτύπωση, trexouses() οι γραμμές που δείχνουν τα φίλτρα, onomata: κτίριο και όροφος μιας γραμμής }
 */
export function selidaPrometriseon(riza, r, { meta, search, allaxe }) {
  const doc = riza.ownerDocument, FILTRA = filtraPrometriseon(r), onomaT = Object.fromEntries(FILTRA.map(f => [f.kleidi, f.onoma]));
  const pou = g => `${onomaT.ktirio(g.ktirio)} · ${onomaT.orofos(g.orofos ?? OLO)}`;

  const simansi = st(doc, 'p', 'pm-simansi');
  simansi.append(st(doc, 'strong', null, `${SIMANSI}.`));
  const leipoun = r.montela_leipoyn.length ? [st(doc, 'p', 'pm-proeidopoiisi', `Δεν έχουν μετρηθεί ακόμη όλα τα μοντέλα. Λείπουν: ${r.montela_leipoyn.join(', ')}.`)] : [];
  leipoun.forEach(p => p.setAttribute('role', 'alert'));

  // ---------- ο πίνακας ενός συνεργείου ----------
  const STILES = ['Υλικό', 'Πού', 'Μετρημένο', 'Παραγγελία', 'Κατάσταση'];
  function grammi(g) {
    const tr = st(doc, 'tr', 'pm-grammi'), p = g.paraggelia;
    const kelia = [
      [st(doc, 'span', null, g.onoma), ...(g.logos ? [st(doc, 'small', null, g.logos)] : []), ...(g.to_dinei ? [st(doc, 'small', null, `Το δίνει: ${g.to_dinei}`)] : [])],
      [st(doc, 'span', null, pou(g))],
      [st(doc, 'span', null, g.kathari === null ? 'λείπει' : posotita(g.kathari, g.monada))],
      [st(doc, 'span', p ? 'pm-paraggelia' : null, p ? posotita(p.posotita, p.monada) : '—'), ...(p?.syskevasia ? [st(doc, 'small', null, p.syskevasia)] : [])],
      [sima(doc, KATASTASEIS[g.katastasi])],
    ];
    kelia.forEach((x, n) => {
      const c = st(doc, n ? 'td' : 'th', n === 2 || n === 3 ? 'pm-arithmos' : null);
      if (n) c.dataset.etiketa = STILES[n]; else c.scope = 'row';
      c.append(...x);
      tr.append(c);
    });
    return tr;
  }
  function pinakas(s, grammes) {
    const t = st(doc, 'table', 'k-pinakas pm-pinakas'), thead = st(doc, 'thead'), kef = st(doc, 'tr');
    t.dataset.pykn = 'simpagis';
    STILES.forEach((x, n) => { const th = st(doc, 'th', n === 2 || n === 3 ? 'pm-arithmos' : null, x); th.scope = 'col'; kef.append(th); });
    thead.append(kef);
    t.append(st(doc, 'caption', 'pm-kryfo', `Υλικά: ${s.onoma}`), thead);
    for (const e of s.ergasies) {
      const l = grammes.filter(g => g.ergasia === e.id);
      if (!l.length) continue;
      const soma = st(doc, 'tbody'), tr = st(doc, 'tr', 'pm-ergasia'), th = st(doc, 'th', null, e.onoma);
      th.colSpan = STILES.length;
      th.scope = 'rowgroup';
      tr.append(th);
      soma.append(tr, ...l.map(grammi));
      t.append(soma);
    }
    const paradoxes = [...new Set(grammes.flatMap(g => g.paraggelia?.paradoxes ?? []))].map(k => r.paradoxes[k]);
    if (!paradoxes.length) return [t];
    const ul = st(doc, 'ul', 'pm-paradoxes');
    ul.append(...paradoxes.map(p => st(doc, 'li', null, `${p.perigrafi}: ${grafi(p.timi)}${pct(p)}. Πηγή: ${p.pigi}`)));
    return [t, st(doc, 'p', 'pm-mikra', 'Τι υποθέτει η παραγγελία:'), ul];
  }

  // ---------- φίλτρα ----------
  const yparxoun = filtra.timesFiltron(FILTRA, r.grammes), keimeno = g => `${g.onoma} ${g.logos ?? ''} ${g.to_dinei ?? ''}`;
  let F = filtra.filtraApo(FILTRA, search(), yparxoun), tmimata = [];
  const anoixta = new Set();   // συνεργεία που άνοιξε ο χρήστης
  const pedio = st(doc, 'input', 'k-pedio pm-anazitisi');
  pedio.type = 'search';
  pedio.placeholder = 'Αναζήτηση υλικού';
  pedio.setAttribute('aria-label', 'Αναζήτηση υλικού');
  pedio.value = F.q;
  pedio.addEventListener('input', () => { F.q = pedio.value; efarmose(); });
  const omades = st(doc, 'div', 'pm-filtra'), chips = [];
  for (const { kleidi, etiketa, onoma, times } of FILTRA) {
    const omada = st(doc, 'div', 'pm-omada');
    omada.setAttribute('role', 'group');
    omada.setAttribute('aria-label', etiketa);
    omada.append(st(doc, 'span', 'pm-etiketa', etiketa));
    for (const v of yparxoun[kleidi]) {
      const b = koumpi(doc, 'k-chip', '', () => { if (v === OLO) F.orofos.clear(); else if (!F[kleidi].delete(v)) F[kleidi].add(v); efarmose(); });
      chips.push({ b, kleidi, v, onoma: onoma(v), times });
      omada.append(b);
    }
    // Τα συνεργεία είναι πολλά: κλειστά, ώστε κτίριο και όροφος να φαίνονται πρώτα
    if (kleidi === 'synergeio') { const d = st(doc, 'details', 'pm-synergeia'); d.append(st(doc, 'summary', null, 'Διάλεξε συνεργεία'), omada); d.open = F.synergeio.size > 0; omades.append(d); } else omades.prepend(omada);
  }
  const katharismos = koumpi(doc, 'k-btn k-btn--pykno', 'Καθαρισμός φίλτρων', () => { F = filtra.filtraApo(FILTRA, '', yparxoun); pedio.value = ''; efarmose(); });
  const apotelesma = st(doc, 'p', 'pm-apotelesma'), periexomeno = st(doc, 'div');
  apotelesma.setAttribute('role', 'status');

  function tmima(s, grammes, anoixto) {
    const t = st(doc, 'section', 'pm-synergeio'), h = st(doc, 'h2'), soma = st(doc, 'div', 'pm-soma');
    const b = koumpi(doc, 'pm-titlos', null, () => { deixe(soma.hidden); if (soma.hidden) anoixta.delete(s.id); else anoixta.add(s.id); });
    function deixe(nai) {   // ο πίνακας φτιάχνεται στο πρώτο άνοιγμα: χιλιάδες γραμμές μαζί βαραίνουν το κινητό
      if (nai && !soma.children.length) soma.append(...pinakas(s, grammes));
      soma.hidden = !nai;
      b.setAttribute('aria-expanded', String(nai));
    }
    b.append(st(doc, 'span', null, s.onoma), st(doc, 'span', 'pm-plithos', ` · ${metrisi(grammes)}`));
    h.append(b);
    t.append(h, soma);
    deixe(anoixto);
    return { riza: t, deixe };
  }
  const trexouses = () => filtra.filtrarismena(FILTRA, r.grammes, meProepilogi(F), keimeno);
  function zografise() {
    const E = meProepilogi(F), l = trexouses(), filtro = filtra.energa(FILTRA, F) > 0 || F.q.trim() !== '';
    for (const { b, kleidi, v, onoma, times } of chips) {
      b.setAttribute('aria-pressed', String(E[kleidi].has(v)));
      b.textContent = `${onoma} (${filtra.filtrarismena(FILTRA, r.grammes, { ...E, [kleidi]: new Set([v]) }, keimeno).filter(g => times(g).includes(v)).length})`;
    }
    katharismos.hidden = !filtro;
    apotelesma.textContent = l.length ? `${[...E.orofos].map(onomaT.orofos).join(', ')}: ${metrisi(l)}.` : 'Κανένα υλικό με αυτά τα φίλτρα.';
    const s = r.synergeia.map(x => [x, l.filter(g => g.synergeio === x.id)]).filter(([, x]) => x.length);
    tmimata = s.map(([x, y]) => tmima(x, y, s.length === 1 || anoixta.has(x.id)));
    periexomeno.replaceChildren(...tmimata.map(t => t.riza));
  }
  function efarmose() { allaxe(filtra.meFiltra(FILTRA, search(), F)); zografise(); }

  // ---------- από πού βγήκαν ----------
  const piges = st(doc, 'details', 'pm-piges'), dl = st(doc, 'dl'), ora = new Date(r.paragogi.ora).toLocaleString('el-GR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Athens' });
  for (const [k, v] of [
    ['Έκδοση στη βάση', `${meta.ekdosi}, ανέβηκε ${meta.anevike}`], ['Εργαλείο', `${r.paragogi.ergaleio} ${r.paragogi.ekdosi}, ${ora}`],
    ...r.montela.map(m => [m.perigrafi, `${m.arxeio} (${m.sha256.slice(0, 12)})`]),
  ]) { const g = st(doc, 'div'); g.append(st(doc, 'dt', null, k), st(doc, 'dd', null, v)); dl.append(g); }
  piges.append(st(doc, 'summary', null, 'Από πού βγήκαν'), dl);

  zografise();
  const epiloges = st(doc, 'section', 'pm-epiloges');
  epiloges.append(omades, pedio, katharismos, apotelesma);
  riza.replaceChildren(simansi, ...leipoun, st(doc, 'h1', null, 'Προμετρήσεις'), epiloges, periexomeno, piges);
  return { anoixeOla: () => tmimata.forEach(t => t.deixe(true)), trexouses, onomata: { ktirio: g => onomaT.ktirio(g.ktirio), orofos: g => onomaT.orofos(g.orofos ?? OLO) } };
}
