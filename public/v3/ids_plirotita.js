// ΣΥΓ-09 (3D) (#405, «ΣΥΓ-3D — ✅ ΕΓΚΡΙΘΗΚΕ»): πληρότητα κατά buildingSMART IDS 1.0 στο 3D, όπως το «Information
// Takeoff / IDS check» του BIMcollab Zoom και του Solibri: τα στοιχεία με ελλείψεις χρωματίζονται, με υπόμνημα και πλήθος,
// και η κάρτα του στοιχείου γράφει ποιες απαιτήσεις δεν πληρούνται.
// Δεδομένα ΜΟΝΟ από το `ids_apotelesma.json` του pagonis-bim (ΣΥΓ-09 λωρίδας Α, ifctester, σχήμα
// `ids_apotelesma.schema.json`, Κ-099). Το module ΔΕΝ φορτώνει τίποτα: δέχεται το ήδη αναλυμένο JSON από τον ΚΟΙΝΟ φορτωτή
// (dedomena3d.js, έλεγχος {sha, json} και sha256) και το ελέγχει. Όσο το αποτέλεσμα δεν φτάνει στη βάση (ΕΡΩΤ-01 #404),
// φαίνεται καθαρά «Δεν υπάρχουν δεδομένα IDS»· κανένα δεδομένο δεν φτιάχνεται με το χέρι.
// Χρωματισμός και υπόμνημα: ΜΟΝΟ ο μηχανισμός του ΣΥΓ-02 (kanones_xromatos.js / ypomnima_ui.js). Το module δίνει
//   · prosthetesIds(...) → τα δεδομένα της ομάδας «IDS» για το v3.kanones.prosthetes (ενωμένα με της σελίδας), και
//   · synoloIds()        → ένα σύνολο κανόνων για το v3.kanones.vale.
// Σήματα ✕ / ✓ στις ετικέτες (WCAG 1.4.1: όχι μόνο χρώμα)· παλέτα Okabe-Ito (διακρίνεται και με αχρωματοψία).
// Κανένα πλήκτρο συντόμευσης (εγγενή κουμπιά στη σειρά Tab), κανένα καθολικό της σελίδας (ΟΡΟΣ του v3): ό,τι φτιάχνει, το
// φτιάχνει με το document του δοχείου. Χρώματα από τα tokens (--ink / --mute / --line / --hover / --focus).
import { egkyroSynolo } from './kanones_xromatos.js';
import { gidLista } from './logiki.js';

export const MINYMA_XORIS_IDS = 'Δεν υπάρχουν δεδομένα IDS';
export const OMADA_IDS = 'IDS';
export const IDIOTITA_IDS = 'Κατάσταση';
export const DIADROMI_IDS = `${OMADA_IDS}.${IDIOTITA_IDS}`;
export const ONOMA_SYNOLOU_IDS = 'Πληρότητα IDS';
/** Οι τιμές της ιδιότητας «IDS.Κατάσταση»: με σήμα, ώστε το νόημα να μη μένει μόνο στο χρώμα. */
export const TIMES_IDS = Object.freeze({ apotyxia: '✕ Με ελλείψεις', epityxia: '✓ Πλήρες' });
/** Okabe-Ito: κόκκινο-πορτοκαλί για τις ελλείψεις, πρασινογάλαζο για τα πλήρη· τα «Λοιπά» (δεν ελέγχθηκαν) γκρι. */
export const XROMATA_IDS = Object.freeze({ apotyxia: '#d55e00', epityxia: '#009e73' });

const GID = /^(?:[0-9A-Za-z_$]{22}|#\d+)$/;
const KATASTASEIS = new Set(['epityxia', 'apotyxia']);
const keimeno = v => (typeof v === 'string' && v.trim() ? v.trim() : null);

// ─── 1. Το αποτέλεσμα ────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * Το αναλυμένο `ids_apotelesma.json` (ekdosi_sxhmatos 1) σε κανονική μορφή, ή null όταν δεν είναι αποτέλεσμα IDS.
 * → {synopsi, pigiIfc, pigiIds, prodiagrafes: Map(kodikos → {onoma, apaitiseis: Map(kodikos → perigrafi)}),
 *    stoixeia: Map(gid → {klasi, onoma, katastasi, elleipseis: [{prodiagrafi, apaitisi, aitia}]})}
 * Στοιχεία με άγνωστο κλειδί ή κατάσταση αγνοούνται (δεν μετρούν ως «πλήρη»).
 */
export function egkyroApotelesmaIds(d) {
  if (!d || typeof d !== 'object' || d.ekdosi_sxhmatos !== 1) return null;
  if (!d.stoixeia || typeof d.stoixeia !== 'object' || Array.isArray(d.stoixeia)) return null;
  const prodiagrafes = new Map();
  for (const p of Array.isArray(d.prodiagrafes) ? d.prodiagrafes : []) {
    const k = keimeno(p?.kodikos);
    if (!k) continue;
    const apaitiseis = new Map();
    for (const a of Array.isArray(p.apaitiseis) ? p.apaitiseis : []) if (keimeno(a?.kodikos)) apaitiseis.set(a.kodikos.trim(), keimeno(a.perigrafi));
    prodiagrafes.set(k, { onoma: keimeno(p.onoma) ?? k, apaitiseis });
  }
  const stoixeia = new Map();
  for (const [gid, s] of Object.entries(d.stoixeia)) {
    if (!GID.test(gid) || !s || typeof s !== 'object' || !KATASTASEIS.has(s.katastasi)) continue;
    const elleipseis = (Array.isArray(s.elleipseis) ? s.elleipseis : []).filter(e => e && typeof e === 'object').map(e => ({
      prodiagrafi: keimeno(e.prodiagrafi), apaitisi: keimeno(e.apaitisi), aitia: keimeno(e.aitia_el) ?? keimeno(e.aitia),
    }));
    stoixeia.set(gid, { klasi: keimeno(s.klasi), onoma: keimeno(s.onoma), katastasi: s.katastasi, elleipseis });
  }
  const sy = d.synopsi && typeof d.synopsi === 'object' ? d.synopsi : {};
  const arithmos = v => (Number.isInteger(v) && v >= 0 ? v : null);
  return {
    synopsi: {
      katastasi: KATASTASEIS.has(sy.katastasi) ? sy.katastasi : null,
      stoixeia: arithmos(sy.stoixeia) ?? stoixeia.size,
      meElleipseis: arithmos(sy.stoixeia_me_elleipseis) ?? [...stoixeia.values()].filter(s => s.katastasi === 'apotyxia').length,
      prodiagrafes: arithmos(sy.prodiagrafes) ?? prodiagrafes.size,
    },
    pigiIfc: { arxeio: keimeno(d.pigi_ifc?.arxeio), sha256: keimeno(d.pigi_ifc?.sha256) },
    pigiIds: { arxeio: keimeno(d.pigi_ids?.arxeio), titlos: keimeno(d.pigi_ids?.titlos), ekdosi: keimeno(d.pigi_ids?.ekdosi) },
    prodiagrafes,
    stoixeia,
  };
}

/** Η κατάσταση ενός στοιχείου του 3D (ένα ή περισσότερα GlobalId, #46): 'apotyxia' αν κάποιο έχει ελλείψεις, 'epityxia' αν ελέγχθηκε και πέρασε, αλλιώς null (δεν ελέγχθηκε). */
export function katastasiStoixeiou(apot, gids) {
  if (!apot) return null;
  let k = null;
  for (const g of gidLista(gids)) {
    const s = apot.stoixeia.get(g);
    if (s?.katastasi === 'apotyxia') return 'apotyxia';
    if (s?.katastasi === 'epityxia') k = 'epityxia';
  }
  return k;
}

/** Οι απαιτήσεις που δεν πληρούνται, για την κάρτα: [{prodiagrafi, onomaProdiagrafis, apaitisi, perigrafiApaitisis, aitia}] χωρίς διπλά. */
export function elleipseisStoixeiou(apot, gids) {
  if (!apot) return [];
  const ap = [], eidame = new Set();
  for (const g of gidLista(gids)) {
    for (const e of apot.stoixeia.get(g)?.elleipseis ?? []) {
      const kl = `${e.prodiagrafi}|${e.apaitisi}|${e.aitia}`;
      if (eidame.has(kl)) continue;
      eidame.add(kl);
      const p = apot.prodiagrafes.get(e.prodiagrafi);
      ap.push({
        prodiagrafi: e.prodiagrafi, onomaProdiagrafis: p?.onoma ?? e.prodiagrafi,
        apaitisi: e.apaitisi, perigrafiApaitisis: (e.apaitisi && p?.apaitiseis.get(e.apaitisi)) || null, aitia: e.aitia,
      });
    }
  }
  return ap;
}

// ─── 2. Σύνδεση με τον μηχανισμό του ΣΥΓ-02 ───────────────────────────────────────────────────────────────────────────

/**
 * Για το v3.kanones.prosthetes (μία θέση): fn(f, orofos) → {...της σελίδας, IDS: {Κατάσταση: '✕ Με ελλείψεις' | '✓ Πλήρες'}}.
 * allo = η fn που ήδη δίνει η σελίδα (π.χ. «Ακίνητο»)· ενώνεται, δεν αντικαθίσταται. Στοιχείο που δεν ελέγχθηκε: χωρίς «IDS».
 */
export function prosthetesIds(apot, { allo = null } = {}) {
  return (f, orofos) => {
    let x = null;
    if (typeof allo === 'function') { try { x = allo(f, orofos); } catch (e) { console.error(e); } }
    const k = katastasiStoixeiou(apot, f?.gid);
    if (!k) return x;
    return { ...(x && typeof x === 'object' ? x : {}), [OMADA_IDS]: { [IDIOTITA_IDS]: TIMES_IDS[k] } };
  };
}

/** Το σύνολο κανόνων του ΣΥΓ-02 για την πληρότητα IDS· «Λοιπά» (γκρι) = στοιχεία που δεν ελέγχθηκαν. */
export function synoloIds() {
  const kanonas = k => ({ etiketa: TIMES_IDS[k], synthikes: [{ idiotita: DIADROMI_IDS, telestis: 'isa', timi: TIMES_IDS[k] }], xroma: XROMATA_IDS[k] });
  return egkyroSynolo({ onoma: ONOMA_SYNOLOU_IDS, kanones: [kanonas('apotyxia'), kanonas('epityxia')], ypoloipa: 'gkri' });
}

// ─── 3. Διεπαφή ──────────────────────────────────────────────────────────────────────────────────────────────────────

const STYL = `.v3-ids{margin:10px 0 0;color:var(--ink,#0d1b2a)}
.v3-ids h3{margin:0 0 4px;font-size:13px;font-weight:600}
.v3-ids ul{list-style:none;margin:0;padding:0}
.v3-ids li{padding:4px 0;border-top:1px solid var(--line,#d5dee6)}
.v3-ids .v3-ids-prodiagrafi{font-weight:600}
.v3-ids .v3-ids-sima{font-weight:700;margin-inline-end:4px}
.v3-ids-meta,.v3-ids-minyma{color:var(--mute,#4d6275);font-size:12px;overflow-wrap:anywhere}
.v3-ids-minyma{margin:0}
.v3-ids button{font:inherit;color:var(--ink,#0d1b2a);background:transparent;border:1px solid var(--line,#d5dee6);border-radius:4px;padding:2px 8px;cursor:pointer}
.v3-ids button[aria-pressed="true"]{border-color:var(--ink,#0d1b2a);font-weight:600}
.v3-ids button:hover:not(:disabled){background:var(--hover,#f2f6fa)}
.v3-ids button:disabled{cursor:not-allowed;opacity:.6}
.v3-ids button:focus-visible{outline:3px solid var(--focus,#d81b60);outline-offset:1px}
@media(pointer:coarse){.v3-ids button{min-height:var(--touch,44px)}}`;

export const KEIMENA_IDS = Object.freeze({
  titlos: 'Πληρότητα IDS', xromatismos: 'Χρωματισμός IDS', xoris: MINYMA_XORIS_IDS,
  synopsi: (n, m) => `${m} από ${n} ελεγμένα στοιχεία με ελλείψεις.`,
  loipa: '«Λοιπά» στο υπόμνημα = στοιχεία που δεν ελέγχθηκαν.',
  elleipseis: 'Ελλείψεις IDS', pliri: 'Το στοιχείο πληροί όλες τις απαιτήσεις IDS.', denElegxthike: 'Το στοιχείο δεν ελέγχθηκε με το IDS.',
  xorisLeptomereies: 'Το στοιχείο έχει ελλείψεις IDS χωρίς λεπτομέρειες.', apaitisi: 'Απαίτηση', aitia: 'Αιτία',
});

const ftiaxe = egg => (tag, cls, txt) => { const e = egg.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

/**
 * Ο πίνακας «Πληρότητα IDS» μέσα στο `doxeio`: σύνοψη (role=status) και κουμπί εναλλαγής του χρωματισμού (aria-pressed).
 * v3 = η διεπαφή του viewer (v3.kanones, v3.on). apotelesma = egkyroApotelesmaIds(...) ή null. allo = η prosthetes της σελίδας.
 * Το υπόμνημα με τα πλήθη είναι το ypomnimaUI του ΣΥΓ-02 (ακούει το ίδιο γεγονός «kanones»).
 * → {riza, vale(apotelesma), energo(), katastrofi()}
 */
export function idsUI(doxeio, v3, { apotelesma = null, allo = null, keimena = {} } = {}) {
  const K = { ...KEIMENA_IDS, ...keimena };
  const el = ftiaxe(doxeio.ownerDocument);
  const riza = el('section', 'v3-ids');
  const titlos = el('h3', null, K.titlos);
  titlos.id = `v3-ids-${Math.random().toString(36).slice(2, 10)}`;
  riza.setAttribute('aria-labelledby', titlos.id);
  const katastasi = el('p', 'v3-ids-minyma');
  katastasi.setAttribute('role', 'status');
  const koumpi = el('button', 'v3-ids-xromatismos', K.xromatismos);
  koumpi.type = 'button';
  riza.append(el('style', null, STYL), titlos, katastasi, koumpi);
  doxeio.append(riza);
  let apot = null;

  const energo = () => v3.kanones.synolo()?.onoma === ONOMA_SYNOLOU_IDS;
  const deixe = () => { koumpi.setAttribute('aria-pressed', String(!!apot && energo())); };

  function vale(a) {
    apot = a ?? null;
    v3.kanones.prosthetes(apot ? prosthetesIds(apot, { allo }) : allo);
    koumpi.disabled = !apot;
    katastasi.textContent = apot ? `${K.synopsi(apot.synopsi.stoixeia, apot.synopsi.meElleipseis)} ${K.loipa}` : K.xoris;
    if (!apot && energo()) v3.kanones.katharise();
    deixe();
  }

  koumpi.addEventListener('click', () => {
    if (!apot) return;
    if (energo()) v3.kanones.katharise(); else v3.kanones.vale(synoloIds());
    deixe();
  });
  const off = v3.on?.('kanones', deixe);
  vale(apotelesma);
  return {
    riza, vale, energo,
    katastrofi() { off?.(); riza.remove(); },
  };
}

/**
 * Η ενότητα «Ελλείψεις IDS» της κάρτας του στοιχείου (όπως το eggrafaUI του ΣΥΓ-08).
 * → {riza, dixe(apotelesma, gids) → λίστα ελλείψεων | null, katharise(), katastrofi()}
 */
export function elleipseisUI(doxeio, { keimena = {} } = {}) {
  const K = { ...KEIMENA_IDS, ...keimena };
  const el = ftiaxe(doxeio.ownerDocument);
  const riza = el('section', 'v3-ids v3-ids-karta');
  const titlos = el('h3', null, K.elleipseis);
  titlos.id = `v3-ids-karta-${Math.random().toString(36).slice(2, 10)}`;
  riza.setAttribute('aria-labelledby', titlos.id);
  const periexomeno = el('div', 'v3-ids-periexomeno');
  periexomeno.setAttribute('aria-live', 'polite');
  riza.append(el('style', null, STYL), titlos, periexomeno);
  riza.hidden = true;
  doxeio.append(riza);
  const minyma = t => { periexomeno.replaceChildren(el('p', 'v3-ids-minyma', t)); };

  function grammi(e) {
    const li = el('li');
    if (e.prodiagrafi) li.dataset.prodiagrafi = e.prodiagrafi;
    const k = el('div');
    k.append(el('span', 'v3-ids-sima', '✕'), el('span', 'v3-ids-prodiagrafi', e.onomaProdiagrafis ?? '—'));
    li.append(k);
    const meta = [];
    if (e.apaitisi) meta.push(`${K.apaitisi} ${e.apaitisi}${e.perigrafiApaitisis ? `: ${e.perigrafiApaitisis}` : ''}`);
    if (e.aitia) meta.push(`${K.aitia}: ${e.aitia}`);
    if (meta.length) li.append(el('div', 'v3-ids-meta', meta.join(' · ')));
    return li;
  }

  return {
    riza,
    dixe(apot, gids) {
      riza.hidden = false;
      titlos.textContent = K.elleipseis;
      if (!apot) { minyma(K.xoris); return null; }
      const k = katastasiStoixeiou(apot, gids);
      if (!k) { minyma(K.denElegxthike); return []; }
      const l = elleipseisStoixeiou(apot, gids);
      titlos.textContent = `${K.elleipseis} (${l.length})`;
      if (!l.length) { minyma(k === 'epityxia' ? K.pliri : K.xorisLeptomereies); return l; }
      const ul = el('ul'); ul.append(...l.map(grammi)); periexomeno.replaceChildren(ul);
      return l;
    },
    katharise() { riza.hidden = true; periexomeno.replaceChildren(); titlos.textContent = K.elleipseis; },
    katastrofi() { riza.remove(); },
  };
}
