// ΕΠΙΛ-02: σύνολο και μέρη (IfcRelAggregates), όπως το Revit / Navisworks: κλικ = το ΣΥΝΟΛΟ (όλο το κάγκελο),
// Tab = τα μέρη του ένα ένα, διπλό κλικ = ένα επίπεδο πιο μέσα προς ό,τι είναι κάτω από τον δείκτη, Esc = ένα επίπεδο πίσω.
// Τα σύνολα μπορεί να είναι σε ΠΟΛΛΑ επίπεδα (σκάλα → κάγκελο → ράβδοι). Καθαρή λογική, χωρίς three.js και χωρίς DOM.
// Ο γονέας είναι ΕΝΑ πεδίο, το `goneas` (το ίδιο που διαβάζει το logiki.omadaStoixeiou): GlobalId του στοιχείου-συνόλου,
// ΜΟΝΟ σύνολα στοιχείων, ποτέ χωρική ιεραρχία (όροφος, χώρος). Το γράφει η εντολή glb-klasi του pagonis-bim, μαζί
// με τα `ifc` / `typos`. ΟΧΙ το `p`: αυτό είναι η διαδρομή της σκηνής (kpath της σελίδας), όχι σύνολο·
// τίποτα δεν μαντεύεται από το όνομα (Κ-099). Ένα στοιχείο με gid ίσο με το κλειδί ενός συνόλου είναι η «κεφαλή» του.
// Όριο φάσης 1: τα ids είναι ανά όροφο, άρα σύνολο που απλώνεται σε δύο ορόφους χωρίζεται σε δύο.
import { kyklosTab } from './logiki.js';

export const goneasApoPedio = f => (typeof f?.goneas === 'string' && f.goneas ? f.goneas : null);

// γονείς ΧΩΡΙΣ γεωμετρία (π.χ. ο κόμβος κουρτίνας του ρολού) δεν είναι features, άρα η αλυσίδα κοβόταν εκεί. Ο δικός τους
// γονέας έρχεται από το ευρετήριο (`goneis[].goneas`, glb-klasi). Δένονται ΜΟΝΟ γονείς της ίδιας κλάσης, από
// τις SYNECHEIS: φυλλαράκι → κουρτίνα → ρολό, αλλά όχι ρολό → παράθυρο (το κλικ θα έπιανε και το κούφωμα).
export const SYNECHEIS = Object.freeze(['IfcShadingDevice']);
const PROGONOI = new WeakMap();    // features ορόφου → Map GlobalId γονέα → GlobalId του δικού του γονέα
const klasiGonea = g => (typeof g?.ifc === 'string' ? g.ifc.split('.')[0] : '');

/** Δηλώνει μία φορά, στη φόρτωση του ορόφου, τους γονείς του ευρετηρίου. Παλιό ευρετήριο χωρίς `goneas`: δεν αλλάζει τίποτα. */
export function diloseGoneis(feats, goneis, klaseis = SYNECHEIS) {
  if (!Array.isArray(feats) || !Array.isArray(goneis)) return;
  const ana = new Map(goneis.filter(g => typeof g?.gid === 'string').map(g => [g.gid, g])), m = new Map();
  for (const [gid, g] of ana) {
    const pano = ana.get(goneasApoPedio(g));
    if (pano && pano !== g && klaseis.includes(klasiGonea(g)) && klasiGonea(pano) === klasiGonea(g)) m.set(gid, pano.gid);
  }
  PROGONOI.set(feats, m);
}

const EYRETIRIO = new WeakMap();   // Map συνόλων → { synoloTou: Map id → κλειδί, plithos }

/**
 * Σύνολα ενός ορόφου: Map κλειδί → {kleidi, kefali: id | null, goneas: κλειδί | null, paidia: [id | κλειδί…]}.
 * paidia = τα ΑΜΕΣΑ παιδιά με σειρά δείκτη: στοιχεία (id) και υπο-σύνολα (κλειδί, στη θέση της κεφαλής τους).
 * Υπο-σύνολο δένεται σε γονέα μέσω της κεφαλής του (το `goneas` της) ή, χωρίς κεφαλή, μέσω του diloseGoneis.
 * Κύκλος (A → B → A): η ακμή που θα τον έκλεινε αγνοείται, οπότε κανένα σύνολο δεν χάνεται. Σύνολο χωρίς κανένα παιδί δεν είναι σύνολο. Ένα πέρασμα με ευρετήριο.
 */
export function synola(feats, goneasTou = goneasApoPedio) {
  const m = new Map(), synoloTou = new Map();
  EYRETIRIO.set(m, { synoloTou, plithos: Array.isArray(feats) ? feats.length : 0 });
  if (!Array.isArray(feats)) return m;
  const tautotita = f => f?.gid ?? f?.kleidi;   // `kleidi`: έπιπλο της μελέτης, που δεν έχει GlobalId (stoixeia_meletis.js)
  const goneis = feats.map(f => { const k = goneasTou(f); return k == null || k === tautotita(f) ? null : k; });
  const kleidia = new Set(goneis.filter(k => k != null));
  const progonoi = PROGONOI.get(feats);
  if (progonoi?.size) {
    const meGeometria = new Set(feats.map(tautotita));
    // το Set δίνει στον βρόχο και όσα μπαίνουν στη διάρκειά του: ανεβαίνει όλη την αλυσίδα, μία φορά τον κάθε γονέα
    for (const k of kleidia) if (progonoi.has(k) && !meGeometria.has(k)) kleidia.add(progonoi.get(k));
  }
  const kefales = new Map();
  feats.forEach((f, id) => { const k = tautotita(f); if (kleidia.has(k) && !kefales.has(k)) kefales.set(k, id); });
  for (const k of kleidia) m.set(k, { kleidi: k, kefali: kefales.get(k) ?? null, goneas: null, paidia: [] });
  for (const [k, id] of kefales) synoloTou.set(id, k);
  const kyklos = (apo, pros) => { for (const ida = new Set(); apo != null && !ida.has(apo); apo = m.get(apo).goneas) { if (apo === pros) return true; ida.add(apo); } return false; };
  /** Σύνολο χωρίς κεφαλή: παιδί του δικού του γονέα, στη θέση του πρώτου του μέρους. */
  const dese = k => {
    const x = m.get(k), g = progonoi?.get(k);
    if (g == null || x.kefali != null || x.goneas != null || kyklos(g, k)) return;
    x.goneas = g; m.get(g).paidia.push(k); dese(g);
  };
  feats.forEach((f, id) => {
    const k = goneis[id];
    if (k == null) return;
    const kef = synoloTou.get(id);
    if (kef == null) { synoloTou.set(id, k); m.get(k).paidia.push(id); dese(k); return; }
    if (kyklos(k, kef)) return;   // κεφαλή του kef: το kef γίνεται παιδί του k, εκτός αν έτσι κλείνει κύκλος
    m.get(kef).goneas = k; m.get(k).paidia.push(kef); dese(k);
  });
  return m;
}

const ev = s => EYRETIRIO.get(s) ?? { synoloTou: new Map(), plithos: 0 };
const egkyroId = (s, id) => Number.isInteger(id) && id >= 0 && id < ev(s).plithos;

/** Το ΑΜΕΣΟ σύνολο στο οποίο ανήκει το id (ως μέρος ή ως κεφαλή)· null αν είναι μόνο του. */
export const synoloStoixeiou = (s, id) => s.get(ev(s).synoloTou.get(id)) ?? null;

/** Το εξωτερικό σύνολο (ρίζα) του id, ανεβαίνοντας ως την κορυφή· null αν είναι μόνο του. */
export function rizaStoixeiou(s, id) {
  let x = synoloStoixeiou(s, id);
  for (const ida = new Set(); x?.goneas != null && !ida.has(x.kleidi); x = s.get(x.goneas)) ida.add(x.kleidi);
  return x;
}

/** Όλα τα στοιχεία ενός κόμβου (id ή κλειδί συνόλου): κεφαλή, μέρη και απόγονοι σε κάθε βάθος, μία φορά το καθένα. */
export function olaTou(s, komvos, ida = new Set()) {
  if (typeof komvos === 'number') return [komvos];
  const x = s.get(komvos);
  if (!x || ida.has(komvos)) return [];
  ida.add(komvos);
  return [...(x.kefali == null ? [] : [x.kefali]), ...x.paidia.flatMap(p => olaTou(s, p, ida))];
}

/** Ο κόμβος του id ως παιδί: η κεφαλή αντιπροσωπεύεται από το σύνολό της, κάθε άλλο στοιχείο από τον εαυτό του. */
const komvosTou = (s, id) => { const x = synoloStoixeiou(s, id); return x?.kefali === id ? x.kleidi : id; };
const goneasKomvou = (s, n) => (typeof n === 'number' ? synoloStoixeiou(s, n)?.kleidi : s.get(n)?.goneas) ?? null;

/** Το άμεσο παιδί του συνόλου `kleidi` που περιέχει το id· null αν το id είναι η κεφαλή του ή δεν ανήκει εκεί. */
function paidiPros(s, kleidi, id) {
  for (let n = komvosTou(s, id), ida = new Set(); n != null && !ida.has(n); n = goneasKomvou(s, n)) {
    if (goneasKomvou(s, n) === kleidi) return n;
    ida.add(n);
  }
  return null;
}

const katastasi = (s, synolo, meros) => ({ ids: olaTou(s, meros ?? synolo), synolo, meros });

/**
 * Κατάσταση επιλογής: {ids, synolo, meros}. synolo = το σύνολο-πλαίσιο (κλειδί) ή null· meros = το επιλεγμένο άμεσο
 * παιδί του (id στοιχείου ή κλειδί υπο-συνόλου) ή null = όλο το synolo· ids = ό,τι φωτίζεται.
 * Κάθε κίνηση επιστρέφει ΝΕΑ κατάσταση· null = τίποτα επιλεγμένο. Κλικ = το εξωτερικό σύνολο.
 */
export function klik(s, id) {
  if (!egkyroId(s, id)) return null;
  const x = rizaStoixeiou(s, id);
  return x ? katastasi(s, x.kleidi, null) : { ids: [id], synolo: null, meros: null };
}

/**
 * Κατέβασμα (σημ. 1: ΕΝΑ επίπεδο τη φορά).
 * - Με `id` (διπλό κλικ): ένα επίπεδο πιο μέσα προς το id. Αν το id είναι έξω από την τρέχουσα επιλογή, ξεκινά από το κλικ σε
 *   αυτό. Στην κεφαλή του συνόλου: το πρώτο του μέρος. Μη έγκυρο id: η επιλογή ΜΕΝΕΙ όπως είναι.
 * - Χωρίς `id` (Tab / Shift+Tab: vima = ±1): το επόμενο άμεσο παιδί του συνόλου, κυκλικά.
 * - `mesa: true` (π.χ. Enter): μέσα στο επιλεγμένο υπο-σύνολο, στο πρώτο του παιδί.
 * Στοιχείο χωρίς σύνολο: μένει όπως είναι.
 */
export function katevasma(s, k, { id = null, vima = 1, mesa = false } = {}) {
  if (id != null) {
    if (!egkyroId(s, id)) return k ?? null;
    const epilogi = k?.synolo != null && s.get(k.synolo) ? (k.meros ?? k.synolo) : null;
    const vasi = epilogi != null && typeof epilogi === 'string' && olaTou(s, epilogi).includes(id) ? epilogi
      : epilogi != null && k.meros != null && olaTou(s, k.synolo).includes(id) ? k.synolo : null;
    if (vasi == null) { const n = klik(s, id); return n.synolo == null ? n : katevasma(s, n, { id }); }
    const p = paidiPros(s, vasi, id);
    return katastasi(s, vasi, p ?? s.get(vasi).paidia[0] ?? null);
  }
  if (!k?.synolo) return k ?? null;
  const x = s.get(k.synolo);
  if (!x) return null;
  if (mesa) return typeof k.meros === 'string' && s.get(k.meros)?.paidia.length ? katastasi(s, k.meros, s.get(k.meros).paidia[0]) : k;
  const i = kyklosTab(k.meros == null ? -1 : x.paidia.indexOf(k.meros), x.paidia.length, vima);
  return i < 0 ? k : katastasi(s, x.kleidi, x.paidia[i]);
}

/** Esc: ένα επίπεδο πίσω. Μέρος → το σύνολό του (ως μέρος του δικού του γονέα, αν έχει)· όλο το εξωτερικό σύνολο → null. */
export function piso(s, k) {
  if (!k || k.meros == null || !s.get(k.synolo)) return null;
  const g = s.get(k.synolo).goneas;
  return g != null && s.get(g) ? katastasi(s, g, k.synolo) : katastasi(s, k.synolo, null);
}

/**
 * Δέντρο ορόφου, εμφωλευμένο και χωρίς διπλά: κάθε εξωτερικό σύνολο στη θέση του πρώτου του στοιχείου, με τα παιδιά από κάτω.
 * → [{eidos: 'stoixeio', id} | {eidos: 'synolo', kleidi, kefali, onoma, paidia: [κόμβοι…]}].
 * Σύνολο χωρίς κεφαλή: «Σύνολο (N μέρη)» αντί για ωμό GlobalId (κείμενο αλλάζει με το `keimenoSynolou`).
 */
export function dentroMeron(feats, s, keimenoSynolou = n => `Σύνολο (${n} μέρη)`) {
  const ap = [], eginan = new Set();
  const komvos = (n, ida) => {
    if (typeof n === 'number') return { eidos: 'stoixeio', id: n };
    const x = s.get(n);
    ida.add(n);
    const kef = x.kefali == null ? null : feats[x.kefali];
    return { eidos: 'synolo', kleidi: n, kefali: x.kefali, onoma: kef?.kod || kef?.n || keimenoSynolou(olaTou(s, n).length),
      paidia: x.paidia.map(p => komvos(p, ida)) };   // κάθε σύνολο έχει έναν γονέα και οι κύκλοι κόπηκαν στο synola: κανένα διπλό
  };
  (feats || []).forEach((f, id) => {
    const r = rizaStoixeiou(s, id);
    if (!r) { ap.push({ eidos: 'stoixeio', id }); return; }
    if (!eginan.has(r.kleidi)) ap.push(komvos(r.kleidi, eginan));
  });
  return ap;
}

/**
 * Φάση 2 (σύνδεση στο epilogi.js): πλήκτρο → νέα κατάσταση, ή undefined όταν το πλήκτρο δεν αφορά τα μέρη (μένει της
 * σελίδας: εστίαση με Tab, κλείσιμο παραθύρου με Esc κ.λπ.). Μόνο όταν η επιλογή είναι σύνολο.
 * Tab / Shift+Tab = επόμενο / προηγούμενο άμεσο μέρος· Enter = μέσα στο επιλεγμένο υπο-σύνολο· Esc = ένα επίπεδο πίσω,
 * εκτός αν είναι ήδη επιλεγμένο όλο το εξωτερικό σύνολο (εκεί το Esc δεν το παίρνουμε).
 */
export function pliktroMeri(s, k, { key, shiftKey = false, ctrlKey = false, altKey = false, metaKey = false } = {}) {
  if (!k?.synolo || !s?.get(k.synolo) || ctrlKey || altKey || metaKey) return undefined;
  if (key === 'Tab') return katevasma(s, k, { vima: shiftKey ? -1 : 1 });
  if (key === 'Enter' && !shiftKey) return typeof k.meros === 'string' ? katevasma(s, k, { mesa: true }) : undefined;
  if (key === 'Escape' && !shiftKey) return k.meros == null ? undefined : piso(s, k);
  return undefined;
}

/**
 * ΕΠΙΛ-03 (Tab όπως το Revit, απόφαση Γιώργου 21/12/2026): οι υποψήφιοι κάτω από τον δείκτη, με τη σειρά του Tab.
 * hits = ένα χτύπημα ανά στοιχείο, από μπροστά προς τα πίσω ({orofos, id, k, …}, ctx.aktina). Για κάθε χτύπημα:
 *   · στοιχείο συνόλου → ΠΡΩΤΑ όλο το εξωτερικό σύνολο, μετά κάθε άμεσο μέρος του (στοιχείο ή υπο-σύνολο)· τα επόμενα χτυπήματα
 *     του ίδιου συνόλου δεν ξαναμπαίνουν·
 *   · στοιχείο χωρίς σύνολο → το ίδιο·
 * ώσπου να φτάσει στο επόμενο στοιχείο που επικαλύπτεται. Υποψήφιος: {…χτύπημα, id: αντιπρόσωπος, k: μοναδικό κλειδί,
 * ids: ό,τι φωτίζεται, meri: κατάσταση του meri.js ή null}. Μέρη με ΟΛΑ τα στοιχεία κρυφά δεν μπαίνουν· μέρος με τα ίδια
 * ακριβώς στοιχεία με το σύνολο (σύνολο ενός μέρους, χωρίς κεφαλή) δεν μπαίνει δεύτερη φορά. Το κλειδί είναι το `k` του
 * χτυπήματος όταν ο υποψήφιος είναι ένα στοιχείο (ώστε το ξανά-κλικ να συνεχίζει τον κύκλο), αλλιώς «όροφος#Σκλειδί».
 * synolaGia(orofos) → τα σύνολα του ορόφου (synola) ή null· kryfo(orofos, id) → true αν είναι κρυφό.
 */
export function ypopsifioi(hits, synolaGia, kryfo = () => false) {
  const ap = [], eginan = new Set();
  const valE = (h, ids, meri, kleidi, kefali = null) => {
    const orata = ids.filter(i => !kryfo(h.orofos, i));
    if (!orata.length) return;
    const k = ids.length === 1 ? `${h.orofos}#${ids[0]}` : `${h.orofos}#Σ${kleidi}`;
    if (ap.some(a => a.k === k)) return;
    ap.push({ ...h, id: ids.length === 1 ? ids[0] : (orata.includes(h.id) ? h.id : orata[0]), k, ids, meri, kefali });
  };
  for (const h of hits || []) {
    const s = synolaGia?.(h.orofos), x = s && rizaStoixeiou(s, h.id);
    if (!x) { valE(h, [h.id], null, null); continue; }
    const kl = `${h.orofos}|${x.kleidi}`;
    if (eginan.has(kl)) continue;
    eginan.add(kl);
    const ola = olaTou(s, x.kleidi);
    valE(h, ola, katastasi(s, x.kleidi, null), x.kleidi, x.kefali);
    for (const p of x.paidia) {
      const ids = olaTou(s, p);
      if (ids.length === ola.length) continue;   // σύνολο ενός μέρους: ίδια στοιχεία με το σύνολο
      valE(h, ids, katastasi(s, x.kleidi, p), p, typeof p === 'number' ? p : s.get(p)?.kefali ?? null);
    }
  }
  return ap;
}

/**
 * ΕΠΙΛ-03: η ένδειξη μετά το κλικ σε σύνολο, όπως η γραμμή κατάστασης του Revit: «Tab: επόμενο (2/7) · Esc: όλο το σύνολο».
 * (0/N) = επιλεγμένο όλο το σύνολο. Κενό όταν η επιλογή δεν είναι σύνολο ή το σύνολο έχει ένα μόνο μέρος.
 */
export function keimenoMeron(s, k) {
  const x = k?.synolo != null ? s?.get(k.synolo) : null, n = x?.paidia.length ?? 0;
  if (n < 2) return '';
  const i = k.meros == null ? 0 : x.paidia.indexOf(k.meros) + 1;
  return `Tab: επόμενο (${i}/${n})${k.meros == null ? '' : ' · Esc: όλο το σύνολο'}`;
}
