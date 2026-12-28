// «3D Κατασκευής» (3D-ΚΑΤ-01, ADR-0037): κτίρια, όροφοι και τι κρατά ο προβολέας από το κοινό μοντέλο. Καθαρή λογική, χωρίς DOM.
import { idioKtirio, kanonikopoiisi, monadikaKtiria } from './v3/idio_ktirio.js';
import { KATASKEVI, epipedoStiSelida, euretirioSelidas } from './v3/selides_3d.js';
import { omadaEpipedou } from './v3/taxinomisi_epipedon.js';

export const KALOUPIA = 'K';
/** Τι φαίνεται: κλειδί της διεύθυνσης (?deixe=) → ετικέτα και ομάδες επιπέδων. Το πρώτο είναι η προεπιλογή. */
export const EMFANISEIS = Object.freeze({
  ola: Object.freeze({ etiketa: 'Και τα δύο', skyrodema: true, kaloupi: true }),
  skyrodema: Object.freeze({ etiketa: 'Σκυρόδεμα', skyrodema: true, kaloupi: false }),
  kaloupi: Object.freeze({ etiketa: 'Καλούπι', skyrodema: false, kaloupi: true }),
});
/** Φινίρισμα πάνω στον φέροντα (μάρμαρα σκάλας κ.λπ.): μπαίνει αφού ξεκαλουπωθεί, άρα δεν είναι εδώ. */
const FINIRISMA_IFC = new Set(['IfcCovering']);

/** Τα κτίρια του μοντέλου, με τη σειρά που δηλώθηκαν. Κενό ή ένα = δεν υπάρχει τι να διαλέξει ο χρήστης. */
export const ktiriaModelou = idx => monadikaKtiria((Array.isArray(idx?.pigi?.ktiria) ? idx.pigi.ktiria : []).map(k => String(k?.ktirio ?? '')).filter(Boolean));

/** Το κτίριο ενός πακέτου: το τέλος του ονόματος των επιπέδων του, «…_<κτίριο>». null = δεν το λέει, άρα αφορά όλα. */
export const ktirioPaketou = (s, ktiria) => ktiria.find(k => s.epipeda?.length && s.epipeda.every(ly => kanonikopoiisi(ly).endsWith(`_${kanonikopoiisi(k)}`))) ?? null;

/**
 * Το κτίριο ενός στοιχείου του ορόφου, από το όνομά του: στο κοινό μοντέλο τα στοιχεία κάθε επόμενου κτιρίου αρχίζουν με «<κτίριο>_»,
 * του πρώτου μένουν όπως ήταν.
 */
export function ktirioStoixeiou(f, ktiria) {
  const n = kanonikopoiisi(f?.n);
  return ktiria.find(k => n.startsWith(`${kanonikopoiisi(k)}_`)) ?? ktiria[0] ?? null;
}

/** στοιχείο → μένει στον προβολέα; Ο φέρων του κτιρίου και τα καλούπια (των καλουπιών το κτίριο το έχει διαλέξει ήδη το ευρετήριο). */
export function krataKataskevis(ktiria, ktirio) {
  const stiSelida = new Map();   // μία φορά ανά όνομα επιπέδου
  return f => {
    if (!stiSelida.has(f.ly)) stiSelida.set(f.ly, epipedoStiSelida(f.ly, KATASKEVI));
    if (!stiSelida.get(f.ly)) return false;
    if (omadaEpipedou(f.ly) === KALOUPIA) return true;
    return !FINIRISMA_IFC.has(String(f.ifc ?? '').split('.')[0]) && (ktiria.length < 2 || idioKtirio(ktirioStoixeiou(f, ktiria), ktirio));
  };
}

const enosi = l => (l.length ? l.reduce((a, b) => a.map((v, i) => (i < 3 ? Math.min(v, b[i]) : Math.max(v, b[i])))) : null);

/**
 * Το ευρετήριο της σελίδας για ένα κτίριο: φέρων και τα πακέτα καλουπιών του, κανένα άλλο. Όροφος με καλούπι παίρνει το κουτί του
 * καλουπιού, ώστε η κάμερα να ανοίγει πάνω στο κτίριο και όχι σε όλο το οικόπεδο.
 */
export function euretirioKtiriou(idx, ktirio) {
  const ktiria = ktiriaModelou(idx), e = euretirioSelidas(idx, KATASKEVI);
  const synoda = e.synoda.filter(s => { const k = ktirioPaketou(s, ktiria); return k === null || idioKtirio(k, ktirio); });
  const krata = new Set(synoda.map(s => String(s.paketo))), alla = new Set(e.synoda.map(s => String(s.paketo)).filter(id => !krata.has(id)));
  const orofoi = e.orofoi.filter(o => !alla.has(String(o.id))), ana = new Map(orofoi.map(o => [String(o.id), o]));
  const kouti = id => enosi(synoda.filter(s => s.me.map(String).includes(id)).map(s => ana.get(String(s.paketo))?.bbox).filter(Boolean));
  return { ...e, synoda, orofoi: orofoi.map(o => (krata.has(String(o.id)) ? o : { ...o, bbox: kouti(String(o.id)) ?? o.bbox })) };
}

/** Οι όροφοι για τα κουμπιά, από το ευρετήριο ενός κτιρίου: [{ id, onoma, kaloupi }]. */
export function orofoiKataskevis(e) {
  const paketa = new Set(e.synoda.map(s => String(s.paketo))), me = new Set(e.synoda.flatMap(s => s.me.map(String)));
  return e.orofoi.filter(o => !paketa.has(String(o.id))).map(o => ({ id: String(o.id), onoma: String(o.onoma ?? o.id), kaloupi: me.has(String(o.id)) }));
}

/** Με ποιον όροφο ανοίγει: τον ζητούμενο, αλλιώς τον πρώτο που έχει καλούπι, αλλιώς τον πρώτο. */
export const arxikosOrofos = (orofoi, zitoumenos) => (orofoi.find(o => o.id === zitoumenos) ?? orofoi.find(o => o.kaloupi) ?? orofoi[0])?.id ?? null;
