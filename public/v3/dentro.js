// Δέντρο όροφος → επίπεδο → στοιχείο (σημ. 15), από τα features του GLB (αργότερα από το IFC: IfcRelAggregates /
// IfcRelContainedInSpatialStructure). Αμφίδρομη επιλογή με το 3D, αναζήτηση και ορατότητα ανά κόμβο (oratotita.js).
// Δύο μέρη: dentroDedomena (καθαρά δεδομένα) και dentroUI (εμφάνιση ΜΕΣΑ σε δοχείο που δίνει η σελίδα· ό,τι φτιάχνει,
// το φτιάχνει με το document ΤΟΥ δοχείου, χωρίς να ψάχνει τίποτα άλλο στη σελίδα). Ύφος: κλάσεις v3-dentro-*.
import { kleidiMono } from './istoriko_oratotitas.js';
import { apoKleidi, epipedoStoixeiou, etiketa, kommatiaTairiasmatos, tairiazei } from './logiki.js';
import { dentroMeron, rizaStoixeiou, synola, synoloStoixeiou } from './meri.js';
import { sygkrisiEpipedon, xromaEpipedou } from './taxinomisi_epipedon.js';

const sygkrisi = (a, b) => a.localeCompare(b, 'el', { numeric: true });
const etiketaKomvou = n => (n.synolo ? n.onoma : n.etiketa);

/**
 * ΕΠΙΛ-02, φάση 3: τα σύνολα (IfcRelAggregates, πεδίο `goneas`, meri.js) ως κόμβοι του δέντρου με τα μέρη από κάτω.
 * Κάθε εξωτερικό σύνολο μπαίνει στο επίπεδο του ΠΡΩΤΟΥ του στοιχείου, με ΟΛΑ τα μέλη του (και όσα έχουν άλλο επίπεδο), ώστε
 * κάθε στοιχείο να φαίνεται μία φορά. → {ana: Map ly → [κόμβοι], thesi: Map id → {ly, synola: [κλειδιά από έξω προς τα μέσα]}}
 * κόμβος = στοιχείο ({id, etiketa, …}) ή {synolo, onoma, meli: [id…], paidia: [κόμβοι…]}· η κεφαλή είναι το πρώτο παιδί.
 * Σύνολο με ένα μόνο μέλος δεν γίνεται κόμβος. null όταν ο όροφος δεν έχει κανένα σύνολο με δύο ή περισσότερα μέλη: το
 * δέντρο μένει ακριβώς όπως πριν (τα GLB χωρίς `goneas`).
 */
export function synolaDentrou(feats, stoixeioTou) {
  const s = synola(feats);
  if (!s.size) return null;
  const ana = new Map(), thesi = new Map();
  let pragmatika = 0;
  const valeSe = (ly, n) => { if (!ana.has(ly)) ana.set(ly, []); ana.get(ly).push(n); };
  const metatropi = (n, ly) => {
    if (n.eidos === 'stoixeio') {
      const x = synoloStoixeiou(s, n.id), path = [];
      for (let k = x?.kleidi, ida = new Set(); k != null && !ida.has(k); k = s.get(k)?.goneas) { ida.add(k); path.unshift(k); }
      thesi.set(n.id, { ly, synola: path });
      return stoixeioTou(n.id);
    }
    const meri = n.paidia.map(p => metatropi(p, ly)).sort((a, b) => sygkrisi(etiketaKomvou(a), etiketaKomvou(b)));
    const paidia = [...(n.kefali == null ? [] : [metatropi({ eidos: 'stoixeio', id: n.kefali }, ly)]), ...meri];
    const meli = paidia.flatMap(p => (p.synolo ? p.meli : [p.id]));
    if (meli.length < 2) {   // «σύνολο» ενός στοιχείου: δεν είναι κόμβος, το στοιχείο φαίνεται μόνο του
      for (const id of meli) { const t = thesi.get(id); t.synola = t.synola.filter(k => k !== n.kleidi); if (!t.synola.length) thesi.delete(id); }
      return paidia[0];
    }
    pragmatika++;
    return { synolo: n.kleidi, onoma: n.onoma, meli, paidia };
  };
  const proto = new Map();   // εξωτερικό σύνολο → το πρώτο του στοιχείο (ένα πέρασμα)
  feats.forEach((_, id) => { const r = rizaStoixeiou(s, id); if (r && !proto.has(r.kleidi)) proto.set(r.kleidi, id); });
  for (const n of dentroMeron(feats, s)) {
    if (n.eidos === 'stoixeio') { valeSe(epipedoStoixeiou(feats[n.id]), stoixeioTou(n.id)); continue; }
    const ly = epipedoStoixeiou(feats[proto.get(n.kleidi)]);
    valeSe(ly, metatropi(n, ly));
  }
  return pragmatika ? { ana, thesi } : null;
}

/**
 * [{orofos, onoma, epipeda: [{ly, xroma, stoixeia: [{id, etiketa, onoma, kod, pgh}], dentro?}], thesi?}] των ορατών,
 * φορτωμένων ορόφων. stoixeia = ΟΛΑ τα στοιχεία του επιπέδου στο δέντρο (για αναζήτηση και πλήθος)· dentro (μόνο όταν ο
 * όροφος έχει σύνολα) = οι κόμβοι με τα σύνολα εμφωλευμένα· thesi = πού βρίσκεται κάθε μέλος συνόλου (για το άνοιγμα).
 */
export function dentroDedomena(v3) {
  const idx = v3.euretirio, layers = idx.layers || {};
  return v3.oratoiOrofoi().map(orofos => {
    const fo = idx.orofoi.find(o => String(o.id) === orofos), feats = v3.stoixeia(orofos);
    const stoixeioTou = id => { const f = feats[id]; return { id, etiketa: etiketa(f), onoma: f.n || '', kod: f.kod || '', pgh: f.ud?.PGH_ID || '' }; };
    const sd = synolaDentrou(feats, stoixeioTou), ana = new Map();
    if (sd) {
      const ola = n => (n.synolo ? n.paidia.flatMap(ola) : [n]);
      for (const [ly, komvoi] of sd.ana) ana.set(ly, { stoixeia: komvoi.flatMap(ola), dentro: komvoi });
    } else {
      feats.forEach((f, id) => {
        const ly = epipedoStoixeiou(f);
        if (!ana.has(ly)) ana.set(ly, { stoixeia: [] });
        ana.get(ly).stoixeia.push(stoixeioTou(id));
      });
    }
    const seira = sygkrisiEpipedon();   // 3D-ΟΜΑΔΕΣ-01: σειρά κατασκευής, ίδια με τα «Επίπεδα 3D»
    const epipeda = [...ana.entries()].sort((a, b) => seira(a[0], b[0])).map(([ly, e]) => {
      e.stoixeia.sort((a, b) => sygkrisi(a.etiketa, b.etiketa));
      e.dentro?.sort((a, b) => sygkrisi(etiketaKomvou(a), etiketaKomvou(b)));   // τα μέρη ταξινομήθηκαν στο synolaDentrou
      return { ly, xroma: xromaEpipedou(ly, layers), ...e };
    });
    return { orofos, onoma: fo?.onoma || orofos, epipeda, ...(sd ? { thesi: sd.thesi } : {}) };
  });
}

const MAX_APOTELESMATA = 300;

/**
 * Shift + κλικ στο δέντρο (ΕΠΙΛ-01 / 3D-ΔΕΝΤΡΟ-02, όπως Explorer / Navisworks / WAI-ARIA multi-select tree): οι
 * γραμμές από την άγκυρα ως το `eos`, με τη σειρά που φαίνονται, με το `eos` ΠΡΩΤΟ (γίνεται το τρέχον στοιχείο).
 * Άγκυρα που δεν φαίνεται (κλειστός γονέας, άλλη αναζήτηση) ή λείπει: μόνο το `eos`. Καθαρά δεδομένα.
 */
export function evrosGrammon(oratesKleidia, agkyra, eos) {
  const j = oratesKleidia.indexOf(eos);
  if (j < 0) return [];
  const i = agkyra == null ? -1 : oratesKleidia.indexOf(agkyra);
  if (i < 0) return [eos];
  const evros = oratesKleidia.slice(Math.min(i, j), Math.max(i, j) + 1);
  return [eos, ...evros.filter(k => k !== eos)];
}

/**
 * 3D-ΔΕΝΤΡΟ-01: τι δείχνει μια γραμμή αποτελέσματος, ώστε να φαίνεται ΠΟΥ ταίριαξε η αναζήτηση (Navisworks «Find
 * Items», VS Code): [{keimeno, pedio}] = η ετικέτα, ο όροφος · το επίπεδο, και κάθε ΚΡΥΦΟ πεδίο (όνομα όταν η ετικέτα
 * είναι ο κωδικός, PGH_ID) που περιέχει λέξη της αναζήτησης, με το όνομα του πεδίου. Καθαρά δεδομένα.
 */
export function kommatiaApotelesmatos({ o, e, s }, q, onomata = { onoma: 'όνομα', kod: 'κωδικός', pgh: 'PGH' }) {
  const ap = [{ keimeno: s.etiketa, pedio: null }, { keimeno: ` ${o.onoma} · ${e.ly}`, pedio: null, mikro: true }];
  for (const p of ['onoma', 'kod', 'pgh']) {
    const t = s[p];
    if (!t || t === s.etiketa || !kommatiaTairiasmatos(t, q).length) continue;
    ap.push({ keimeno: t, pedio: onomata[p], mikro: true });
  }
  return ap;
}

/** Σύνοψη αποτελεσμάτων ανά όροφο (με τη σειρά των ορόφων): «12 στοιχεία · 1ος όροφος 5 · 2ος όροφος 7». */
export function synopsiApotelesmaton(ap) {
  if (!ap.length) return '';
  const ana = new Map();
  for (const { o } of ap) ana.set(o.onoma, (ana.get(o.onoma) || 0) + 1);
  return [`${ap.length} ${ap.length === 1 ? 'στοιχείο' : 'στοιχεία'}`, ...(ana.size > 1 ? [...ana].map(([n, p]) => `${n} ${p}`) : [])].join(' · ');
}

/**
 * Κύλιση του κοντινότερου πλαισίου με κύλιση (έως το `orio`), ώστε το στοιχείο να φανεί. ΟΧΙ scrollIntoView: θα κυλούσε και
 * τη σελίδα, μακριά από το 3D. psila = η γραμμή έρχεται στο πάνω τέταρτο του πλαισίου (επιλογή από το 3D).
 */
function kyliseSe(b, orio = null, psila = false) {
  const dv = b.ownerDocument.defaultView;
  let p = b.parentElement;
  while (p && !/auto|scroll/.test(dv.getComputedStyle(p).overflowY)) p = p === orio ? null : p.parentElement;
  if (!p) return;
  const rb = b.getBoundingClientRect(), rp = p.getBoundingClientRect();
  if (psila) p.scrollTop += rb.top - rp.top - rp.height / 4;
  else if (rb.top < rp.top) p.scrollTop -= rp.top - rb.top;
  else if (rb.bottom > rp.bottom) p.scrollTop += rb.bottom - rp.bottom;
}

/**
 * Το δέντρο (ένα `<details>`) ανοίγει μόνο του όταν γίνεται ΝΕΑ επιλογή εκτός δέντρου (3D, κάτοψη): ftiaxe() το φτιάχνει
 * (αν δεν υπάρχει ήδη) και δείχνει το στοιχείο. Ίδια επιλογή ή επιλογή από το δέντρο = τίποτα· ό,τι έκλεισε ο χρήστης μένει κλειστό.
 * Η σελίδα δεν κυλά (μόνο πλαίσια με overflow).
 * @param {HTMLDetailsElement} details
 * @param {object} v3  το αντικείμενο του viewer (v3.on)
 * @param {() => void} ftiaxe  δημιουργεί το dentroUI αν ανοιχτό και δεν υπάρχει
 * @returns {() => void} αποσύνδεση
 */
export function syndeseAnoigma(details, v3, ftiaxe) {
  let teleftaia = null;
  return v3.on('epilogi', p => {
    const k = p ? `${p.orofos}#${p.id}` : null, nea = k !== teleftaia;
    teleftaia = k;
    if (!p || p.apo === 'dentro' || !nea || details.open) return;
    details.open = true; ftiaxe();
    kyliseSe(details);
  });
}
/**
 * Εμφάνιση του δέντρου μέσα στο `doxeio`, κατά το πρότυπο «Tree View» του WAI-ARIA. Κάθε κόμβος έχει κουτάκι ορατότητας
 * (aria-checked true / false / mixed), που διαβάζει και γράφει ΜΟΝΟ το v3.oratotita: εδώ δεν κρατιέται δεύτερη κατάσταση.
 * Πλήκτρα: ↑ ↓ Home End = μετακίνηση · → ← = άνοιγμα / κλείσιμο ή παιδί / γονέας · Space = δείξε / κρύψε · Enter = επιλογή ·
 * Esc = καθαρίζει την επιλογή (3D-ΔΕΝΤΡΟ-02, όπως Navisworks / Revit) · Shift + ↑ ↓ / Shift + κλικ = εύρος από την άγκυρα.
 * Πέρασμα του ποντικιού (3D-ΔΕΝΤΡΟ-02): πάνω σε γραμμή → απαλός φωτισμός στο 3D (v3.perasma.fotise)· πάνω σε στοιχείο του 3D
 * (γεγονός `perasma`) → απαλός τονισμός της γραμμής, αν υπάρχει, ΧΩΡΙΣ κύλιση και χωρίς άνοιγμα γονέων.
 * M = «Μόνο αυτό» (3D-ΔΕΝΤΡΟ-01, όπως το Isolate του Revit / APS): ίδιο με το κουμπί της γραμμής και το Alt + κλικ στο κουτάκι.
 * keimena: προαιρετικά ελληνικά κείμενα (αναζήτηση, κανένα αποτέλεσμα).
 * @returns {{ananeosi(): void, katastrofi(): void}}
 */
// Το κουμπί «Μόνο» φαίνεται στο πέρασμα / στην εστίαση της γραμμής, πάντα στην αφή (στόχος ≥ 44 px, WCAG 2.5.5)
const STYL = `.v3-dentro-anaz{display:flex;gap:6px;align-items:center}.v3-dentro-anaz input{flex:1;min-width:0}
.v3-dentro-ergaleia{display:flex;gap:6px;flex:none}
.v3-dentro-ergaleia button,.v3-dentro-mono{flex:none}
.v3-dentro-mono{visibility:hidden;font-size:var(--fs-xs);min-height:24px;padding:0 8px}.v3-dentro-mono::before{content:attr(data-t)}
.v3-dentro-gr:hover>.v3-dentro-mono,.v3-dentro-gr:focus>.v3-dentro-mono,.v3-dentro-gr[data-mono]>.v3-dentro-mono{visibility:visible}
.v3-dentro-mark{background:none;color:inherit;font-weight:var(--fw-semibold);text-decoration:underline}
@media(pointer:coarse){.v3-dentro-mono{visibility:visible}.v3-dentro-ergaleia button,.v3-dentro-mono{min-height:var(--touch,44px);min-width:var(--touch,44px)}}`;

export function dentroUI(doxeio, v3, keimena = {}) {
  const K = { anazitisi: 'Αναζήτηση στοιχείου', kanena: 'Κανένα στοιχείο.', perissotera: n => `…και ${n} ακόμη· γράψε κάτι πιο συγκεκριμένο.`,
    dentro: 'Δέντρο μοντέλου· επιλεγμένο κουτάκι = φαίνεται στο 3D', mati: 'Δείξε / κρύψε στο 3D (Space) · Alt + κλικ: μόνο αυτό',
    ola: 'Όλα', olaT: 'Δείξε όλα τα στοιχεία στο 3D', kanena3d: 'Κανένα', kanena3dT: 'Κρύψε όλα τα στοιχεία στο 3D',
    piso: 'Πίσω', pisoT: 'Δείχνει ό,τι φαινόταν πριν από το «Μόνο» (πλήκτρο M)', mono: 'Μόνο', monoT: 'Μόνο αυτό: κρύβει όλα τα άλλα (πλήκτρο M · Alt + κλικ στο κουτάκι)', olaOmada: 'Ορατότητα όλων',
    pedia: { onoma: 'όνομα', kod: 'κωδικός', pgh: 'PGH' }, ...keimena };
  const egg = doxeio.ownerDocument;
  const el = (tag, cls, txt) => { const e = egg.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

  const riza = el('section', 'v3-dentro');
  riza.setAttribute('aria-label', 'Δέντρο μοντέλου');
  const forma = el('form', 'v3-dentro-anaz'); forma.setAttribute('role', 'search');
  const pedio = el('input'); pedio.type = 'search'; pedio.placeholder = K.anazitisi; pedio.setAttribute('aria-label', K.anazitisi);
  forma.append(pedio); forma.addEventListener('submit', e => e.preventDefault());
  // 3D-ΔΕΝΤΡΟ-01: «Όλα» / «Κανένα» δίπλα στην αναζήτηση (ίδιο ύψος: το δέντρο δεν ψηλώνει) (Navisworks «Unhide All», Revit «Reset»)· γράφουν στην ίδια κατάσταση (oratotita.js)
  const ergaleia = el('div', 'v3-dentro-ergaleia'); ergaleia.setAttribute('role', 'group'); ergaleia.setAttribute('aria-label', K.olaOmada);
  for (const [txt, tit, orato] of [[K.ola, K.olaT, true], [K.kanena3d, K.kanena3dT, false]]) {
    const b = el('button', 'k-btn k-btn--pykno', txt); b.type = 'button'; b.title = tit; b.dataset.ola = String(orato);
    b.addEventListener('click', () => v3.oratotita.vale({}, orato));
    ergaleia.append(b);
  }
  const lista = el('div', 'v3-dentro-lista'); lista.setAttribute('role', 'tree'); lista.setAttribute('aria-label', K.dentro);
  lista.setAttribute('aria-keyshortcuts', 'M');
  const minima = el('p', 'v3-dentro-keno'); minima.setAttribute('role', 'status');
  forma.append(ergaleia);
  riza.append(el('style', null, STYL), forma, lista, minima);   // μέσα στο δέντρο: το module δεν αγγίζει τη σελίδα
  doxeio.append(riza);

  let dedomena = [], epilegmeno = null;
  let polla = new Set();          // ΕΠΙΛ-01: όλα τα επιλεγμένα («όροφος#id»), όταν είναι πάνω από ένα
  let perasma = null;             // 3D-ΔΕΝΤΡΟ-02: «όροφος#id» κάτω από τον δείκτη στο 3D, ή null
  const komvoi = new WeakMap();   // γραμμή → {k: κόμβος ορατότητας, omada, gemise} (omada, gemise μόνο στους γονείς)
  const grammes = () => [...lista.querySelectorAll('[role=treeitem]')];

  function grammi(bathmos, k, keimeno, cls, xroma = null) {
    const g = el('div', `v3-dentro-gr ${cls}`);
    g.setAttribute('role', 'treeitem'); g.setAttribute('aria-level', bathmos); g.tabIndex = -1;
    g.setAttribute('aria-keyshortcuts', 'M');   // ο αναγνώστης οθόνης το ανακοινώνει στη γραμμή που έχει την εστίαση
    const mati = el('span', 'v3-dentro-mati'); mati.setAttribute('aria-hidden', 'true'); mati.title = K.mati;
    g.append(mati);
    if (xroma) { const sw = el('span', 'v3-dentro-xr'); sw.style.background = xroma; g.append(sw); }
    g.append(el('span', 'v3-dentro-keim', keimeno));
    // το κουμπί δεν είναι στάση του Tab (roving tabindex του δέντρου): από το πληκτρολόγιο το ίδιο κάνει το M
    // το κείμενο από το CSS (data-t): το textContent της γραμμής μένει μόνο ο κωδικός / το όνομα
    const mono = el('button', 'v3-dentro-mono k-btn k-btn--pykno'); mono.dataset.t = K.mono; mono.type = 'button'; mono.tabIndex = -1; mono.title = K.monoT;
    mono.setAttribute('aria-hidden', 'true');
    g.append(mono);
    komvoi.set(g, { k });
    simadiaGrammis(g);
    return g;
  }

  /** Γραμμή με παιδιά. gemise() → οι γραμμές των παιδιών, που φτιάχνονται μόνο όταν ανοίξει (εκατοντάδες ανά όροφο). */
  function goneas(g, gemise) {
    const velos = el('span', 'v3-dentro-velos k-velos'); velos.setAttribute('aria-hidden', 'true');
    g.prepend(velos);
    g.setAttribute('aria-expanded', 'false');
    const omada = el('div'); omada.setAttribute('role', 'group'); omada.hidden = true;
    Object.assign(komvoi.get(g), { omada, gemise });
    return [g, omada];
  }

  function anoixe(g, anoixto) {
    const { omada, gemise } = komvoi.get(g);
    if (anoixto && !omada.firstChild) omada.append(...gemise());
    omada.hidden = !anoixto;
    g.setAttribute('aria-expanded', String(anoixto));
  }

  function grammiStoixeiou(bathmos, orofos, s) {
    const g = grammi(bathmos, { orofos, id: s.id }, s.etiketa, 'v3-dentro-st');
    g.dataset.k = `${orofos}#${s.id}`;
    if (s.kod && s.onoma) g.title = s.onoma;
    if (epilegmeno === g.dataset.k) g.setAttribute('aria-current', 'true');
    simadiPollon(g);
    simadiPerasmatos(g);
    return g;
  }

  function dentro() {
    for (const o of dedomena) {
      const go = grammi(1, { orofos: o.orofos }, `${o.onoma} (${o.epipeda.reduce((s, e) => s + e.stoixeia.length, 0)})`, 'v3-dentro-orofos');
      go.dataset.orofos = o.orofos;
      lista.append(...goneas(go, () => o.epipeda.flatMap(e => {
        const ge = grammi(2, { orofos: o.orofos, ly: e.ly }, `${e.ly} (${e.stoixeia.length})`, 'v3-dentro-epipedo', e.xroma);
        ge.dataset.ly = e.ly;
        return goneas(ge, () => (e.dentro ? e.dentro.flatMap(n => komvosDentrou(3, o.orofos, n)) : e.stoixeia.map(s => grammiStoixeiou(3, o.orofos, s))));
      })));
    }
  }

  /** ΕΠΙΛ-02: στοιχείο, ή σύνολο ως γονέας με τα μέρη του από κάτω (κουτάκι και «Μόνο» για όλα τα μέλη μαζί). */
  function komvosDentrou(bathmos, orofos, n) {
    if (!n.synolo) return [grammiStoixeiou(bathmos, orofos, n)];
    const g = grammi(bathmos, n.meli.map(id => ({ orofos, id })), `${n.onoma} (${n.meli.length})`, 'v3-dentro-synolo');
    g.dataset.synolo = n.synolo;
    return goneas(g, () => n.paidia.flatMap(p => komvosDentrou(bathmos + 1, orofos, p)));
  }

  /** Κείμενο με τα κομμάτια που ταίριαξαν σε <mark> (3D-ΔΕΝΤΡΟ-01). */
  function meTonismo(keimeno, q) {
    const f = egg.createDocumentFragment();
    let i = 0;
    for (const [a, b] of kommatiaTairiasmatos(keimeno, q)) {
      if (a > i) f.append(keimeno.slice(i, a));
      f.append(el('mark', 'v3-dentro-mark', keimeno.slice(a, b)));
      i = b;
    }
    if (i < keimeno.length) f.append(keimeno.slice(i));
    return f;
  }

  function apotelesmata(q) {
    const ap = [];
    for (const o of dedomena) for (const e of o.epipeda) for (const s of e.stoixeia) {
      if (tairiazei(`${s.etiketa} ${s.onoma} ${s.kod} ${s.pgh} ${e.ly} ${o.onoma}`, q)) ap.push({ o, e, s });
    }
    for (const a of ap.slice(0, MAX_APOTELESMATA)) {
      const g = grammiStoixeiou(1, a.o.orofos, a.s), keim = g.querySelector('.v3-dentro-keim');
      // η ετικέτα, ο όροφος · το επίπεδο και ΠΟΥ ταίριαξε (κρυφό πεδίο με το όνομά του), με τονισμό· μέσα στο κείμενο της
      // γραμμής (πριν: μέσα στο κουμπί «Μόνο», που φαίνεται μόνο στο πέρασμα)
      keim.replaceChildren();
      for (const k of kommatiaApotelesmatos(a, q, K.pedia)) {
        const t = meTonismo(k.keimeno, q);
        if (!k.mikro) { keim.append(t); continue; }
        const m = el('small', k.pedio ? 'v3-dentro-pedio' : null);
        if (k.pedio) m.append(` · ${k.pedio}: `);
        m.append(t);
        keim.append(m);
      }
      lista.append(g);
    }
    minima.textContent = !ap.length ? K.kanena : ap.length > MAX_APOTELESMATA ? K.perissotera(ap.length - MAX_APOTELESMATA) : synopsiApotelesmaton(ap);
  }

  let anamoni = null;
  function ananeosi() {
    dedomena = dentroDedomena(v3);
    lista.replaceChildren(); minima.textContent = '';
    if (pedio.value.trim()) apotelesmata(pedio.value); else dentro();
    stasi(lista.querySelector('[role=treeitem]'));
    if (epilegmeno) simadepse(epilegmeno, false);
  }

  // --- ορατότητα
  // 3D-ΟΡΑΤ-01: το κρυφό φαίνεται γκρίζο (κείμενο και χρώμα επιπέδου, όχι το κουτάκι), όπως το «hidden (gray)» του Navisworks
  function simadiaGrammis(g) {
    const t = v3.oratotita.komvos(komvoi.get(g).k) ?? 'false';
    g.setAttribute('aria-checked', t);
    const energo = v3.oratotita.istoriko?.().mono === kleidiMono(komvoi.get(g).k), b = g.querySelector('.v3-dentro-mono');
    g.toggleAttribute?.('data-mono', energo);
    if (b) { b.dataset.t = energo ? K.piso : K.mono; b.title = energo ? K.pisoT : K.monoT; }
    for (const c of g.querySelectorAll('.v3-dentro-keim, .v3-dentro-xr')) c.style.opacity = t === 'false' ? '0.45' : '';
  }
  /** Ό,τι δεν φαίνεται ολόκληρο (κρυφό ή μερικώς) → φαίνεται ολόκληρο· αλλιώς κρύβεται. */
  function enallagi(g) { v3.oratotita.vale(komvoi.get(g).k, g.getAttribute('aria-checked') !== 'true'); }
  /** «Μόνο αυτό»: ο κόμβος (όροφος, επίπεδο ορόφου ή στοιχείο) φαίνεται, όλα τα άλλα κρύβονται· ξανά στο ίδιο = «Πίσω». */
  function mono(g) { (v3.oratotita.monoEnallagi ?? v3.oratotita.monoAuto)(komvoi.get(g).k); }

  // --- εστίαση: ΕΝΑΣ σταθμός Tab για όλο το δέντρο (roving tabindex)
  function stasi(g) {
    for (const p of lista.querySelectorAll('[role=treeitem][tabindex="0"]')) p.tabIndex = -1;
    if (g) g.tabIndex = 0;
  }
  function pigaine(g) { if (g) { g.focus({ preventScroll: true }); kylise(g); } }
  lista.addEventListener('focusin', e => stasi(e.target.closest('[role=treeitem]')));

  /** Φέρνει το στοιχείο μέσα στο πλαίσιο του δέντρου. ΟΧΙ scrollIntoView: θα κυλούσε και τη σελίδα, μακριά από το 3D. */
  const kylise = (b, psila = false) => kyliseSe(b, doxeio, psila);


  /** Από το 3D προς το δέντρο: άνοιγμα γονέων, σήμανση, κύλιση. */
  /** ΕΠΙΛ-01: πολλαπλή επιλογή = aria-selected στις γραμμές των στοιχείων (WAI-ARIA multi-select tree) + λωρίδα αριστερά. */
  function simadiPollon(g) {
    const nai = polla.has(g.dataset.k);
    if (nai) g.setAttribute('aria-selected', 'true'); else g.removeAttribute('aria-selected');
    g.style.boxShadow = nai ? 'inset 4px 0 0 var(--pink)' : '';
  }
  function simadepsePolla(ola) {
    polla = new Set(ola && ola.length > 1 ? ola.map(x => `${x.orofos}#${x.id}`) : []);
    lista.setAttribute('aria-multiselectable', String(polla.size > 0));
    for (const g of lista.querySelectorAll('[data-k]')) simadiPollon(g);
  }

  /** Τονισμός στο πέρασμα: διάφανο στρώμα πάνω από το φόντο (δεν σβήνει το φόντο του aria-current), μπλε, όχι το ροζ της επιλογής. */
  function simadiPerasmatos(g) {
    const nai = perasma != null && g.dataset.k === perasma;
    g.classList.toggle('v3-dentro-perasma', nai);
    g.style.backgroundImage = nai ? 'linear-gradient(rgba(64,150,255,.18), rgba(64,150,255,.18))' : '';
  }
  function simadepsePerasma(p) {
    const k = p ? `${p.orofos}#${p.id}` : null;
    if (k === perasma) return;
    const palia = perasma && lista.querySelector(`[data-k="${CSS.escape(perasma)}"]`);
    perasma = k;
    if (palia) simadiPerasmatos(palia);
    const nea = k && lista.querySelector(`[data-k="${CSS.escape(k)}"]`);
    if (nea) simadiPerasmatos(nea);
  }

  function simadepse(k, kylisi = true) {
    for (const b of lista.querySelectorAll('[aria-current="true"]')) b.removeAttribute('aria-current');
    epilegmeno = k;
    if (!k) return;
    const vres = () => lista.querySelector(`[data-k="${CSS.escape(k)}"]`);
    if (kylisi && pedio.value.trim()) {   // η αναζήτηση δεν ταιριάζει με το στοιχείο → καθαρίζει, ώστε να φανεί η γραμμή
      const ap = lista.querySelector(`[data-k="${CSS.escape(k)}"]`);
      if (!ap) { clearTimeout(anamoni); pedio.value = ''; ananeosi(); }
    }
    if (!pedio.value.trim()) {
      const { orofos, id } = apoKleidi(k), f = v3.stoixeia(orofos)[id], go = lista.querySelector(`[data-orofos="${CSS.escape(orofos)}"]`);
      if (go && f) {
        anoixe(go, true);
        // μέλος συνόλου (ΕΠΙΛ-02): το επίπεδο του συνόλου και τα σύνολα από έξω προς τα μέσα
        const th = dedomena.find(o => o.orofos === orofos)?.thesi?.get(id);
        let g = komvoi.get(go).omada.querySelector(`[data-ly="${CSS.escape(th?.ly ?? epipedoStoixeiou(f))}"]`);
        if (g) anoixe(g, true);
        for (const kl of th?.synola ?? []) {
          g = g && komvoi.get(g).omada.querySelector(`:scope > [data-synolo="${CSS.escape(kl)}"]`);
          if (!g) break;
          anoixe(g, true);
        }
      }
    }
    const b = vres();
    if (b) { b.setAttribute('aria-current', 'true'); stasi(b); if (kylisi) kylise(b, true); }
  }

  /**
   * Κλικ ή Enter στη γραμμή: ο γονέας ανοιγοκλείνει, το στοιχείο επιλέγεται. Ctrl / ⌘: προστίθεται ή βγαίνει (ΕΠΙΛ-01).
   * Shift: όλες οι ορατές γραμμές από την άγκυρα (το τελευταίο κλικ χωρίς Shift) ως αυτήν· Ctrl / ⌘ + Shift: προστίθενται.
   */
  let agkyra = null;
  const oratesGrammesStoixeion = () => grammes().filter(x => x.dataset.k && !x.closest('[role=group][hidden]'));
  function evros(g, prosthesi) {
    const kl = evrosGrammon(oratesGrammesStoixeion().map(x => x.dataset.k), agkyra ?? epilegmeno, g.dataset.k);
    v3.epilogi.polla(kl.map(apoKleidi), prosthesi ? 'prosthesi' : 'nea', 'dentro');
  }
  function energopoiisi(g, e = null) {
    const { k, omada } = komvoi.get(g);
    if (omada) { anoixe(g, omada.hidden); return; }
    const ctrl = !!(e && (e.ctrlKey || e.metaKey));
    if (e?.shiftKey && v3.epilogi.polla) { evros(g, ctrl); g.focus({ preventScroll: true }); return; }
    agkyra = g.dataset.k;
    v3.epilogi.stoixeio(k.orofos, k.id, 'dentro', ctrl ? 'enallagi' : 'nea');
  }
  lista.addEventListener('click', e => {
    const g = e.target.closest('[role=treeitem]');
    if (!g) return;
    // η εστίαση γυρίζει στη γραμμή: όχι στο κουμπί, που είναι aria-hidden (WAI-ARIA: εστίαση μόνο σε προσβάσιμο στοιχείο)
    if (e.target.closest('.v3-dentro-mono') || (e.altKey && e.target.closest('.v3-dentro-mati'))) { mono(g); pigaine(g); }
    else if (e.target.closest('.v3-dentro-mati')) enallagi(g);
    else energopoiisi(g, e);
  });
  // πέρασμα πάνω στο δέντρο → φωτισμός στο 3D. Μόνο ποντίκι (στην αφή δεν υπάρχει πέρασμα)· ένα μήνυμα ανά αλλαγή γραμμής.
  let fotismeni = null;
  function fotise(k) {
    if (k === fotismeni) return;
    fotismeni = k;
    v3.perasma?.fotise?.(k ? apoKleidi(k) : null);
  }
  lista.addEventListener('pointerover', e => { if (e.pointerType === 'mouse') fotise(e.target.closest?.('[data-k]')?.dataset.k ?? null); });
  lista.addEventListener('pointerleave', () => fotise(null));
  // Shift + κλικ: όχι επιλογή κειμένου του browser ανάμεσα στις γραμμές (η εστίαση μπαίνει στο energopoiisi)
  lista.addEventListener('mousedown', e => { if (e.shiftKey && e.target.closest('[data-k]')) e.preventDefault(); });
  lista.addEventListener('dblclick', e => { if (e.target.closest('[data-k]') && !e.target.closest('.v3-dentro-mati, .v3-dentro-mono')) v3.epilogi.estiasi(); });

  lista.addEventListener('keydown', e => {
    const g = e.target.closest('[role=treeitem]');
    if (!g || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') {   // μόνο όταν υπάρχει επιλογή· αλλιώς το Esc μένει της σελίδας (π.χ. κλείσιμο παραθύρου)
      if (!epilegmeno && !polla.size) return;
      e.preventDefault(); e.stopPropagation();
      v3.epilogi.katharise();
      return;
    }
    if (!e.shiftKey && (e.code === 'KeyM' || /^[mμ]$/i.test(e.key))) { e.preventDefault(); e.stopPropagation(); mono(g); return; }
    const { omada } = komvoi.get(g);
    const orates = () => grammes().filter(x => !x.closest('[role=group][hidden]'));
    const geitonas = d => { const l = orates(); return l[l.indexOf(g) + d]; };
    // Shift + ↑ / ↓ (WAI-ARIA multi-select tree): η εστίαση πάει στη γραμμή και η επιλογή γίνεται το εύρος από την άγκυρα
    const metakinisi = x => { pigaine(x); if (e.shiftKey && x?.dataset.k && v3.epilogi.polla) { agkyra ??= g.dataset.k ?? epilegmeno; evros(x, false); } };
    const pliktra = {
      ArrowDown: () => metakinisi(geitonas(1)),
      ArrowUp: () => metakinisi(geitonas(-1)),
      Home: () => pigaine(orates()[0]),
      End: () => pigaine(orates().at(-1)),
      ArrowRight: () => { if (omada?.hidden) anoixe(g, true); else if (omada) pigaine(omada.firstElementChild); },
      ArrowLeft: () => { if (omada && !omada.hidden) anoixe(g, false); else pigaine(g.closest('[role=group]')?.previousElementSibling); },
      ' ': () => enallagi(g),
      Enter: () => energopoiisi(g, e),
    };
    if (!Object.hasOwn(pliktra, e.key)) return;
    e.preventDefault(); e.stopPropagation();   // ούτε κύλιση ούτε τα πλήκτρα της σελίδας
    pliktra[e.key]();
  });
  pedio.addEventListener('input', () => { clearTimeout(anamoni); anamoni = setTimeout(ananeosi, 150); });

  const xoris = [
    v3.on('orofoi', ananeosi),
    v3.on('oratotita', () => grammes().forEach(simadiaGrammis)),
    v3.on('perasma', simadepsePerasma),
    v3.on('epilogi', p => { if (p?.apo !== 'dentro') agkyra = null; simadepsePolla(p?.ola); simadepse(p ? `${p.orofos}#${p.id}` : null, p?.apo !== 'dentro'); }),
  ];
  ananeosi();
  const t0 = v3.epilogi?.trexousa?.();   // δέντρο που ανοίγει όταν υπάρχει ήδη επιλογή στο 3D
  if (t0) simadepse(`${t0.orofos}#${t0.id}`);
  return { ananeosi, katastrofi() { clearTimeout(anamoni); fotise(null); xoris.forEach(f => f()); riza.remove(); } };
}
