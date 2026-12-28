// ΣΤΑΤ-01: σύνδεσμος που ανοίγει το 3D πάνω σε στοιχεία του IFC: #stoixeio=<GlobalId>,<GlobalId>. Τα στοιχεία μπαίνουν στο «#», άρα δεν
// φεύγουν στον server. Τον φτιάχνει η καρτέλα «Στατικά» και τον διαβάζει ο viewer μόνος του στο τέλος της dimiourgia (pyrinas.js), ώστε να
// δουλεύει σε κάθε σελίδα με 3D. Στοιχείο που δεν βρίσκεται γράφεται πάντα· ποτέ σιωπή, γιατί θα έμοιαζε με «όλα καλά».
// Όρος v3: κανένα DOM και τίποτα καθολικό εδώ· το hash δίνεται από έξω.
const ONOMA = 'stoixeio';
const GLOBAL_ID = /^[0-3][0-9A-Za-z_$]{21}$/;   // buildingSMART: 22 χαρακτήρες, ο πρώτος 0 έως 3· μπορεί να έχει $ και _
export const einaiGlobalId = g => typeof g === 'string' && GLOBAL_ID.test(g);
/** Πόσα στοιχεία το πολύ σε έναν σύνδεσμο (χωρίς πηγή: μένει κάτω από τους 2000 χαρακτήρες που δέχεται κάθε browser). */
export const ORIO_STOIXEION = 60;

export const MINIMATA = Object.freeze({
  akyros: 'Ο σύνδεσμος δεν δείχνει έγκυρο στοιχείο του 3D.',
  kanena: 'Δεν υπάρχει ακόμη στο 3D της σελίδας. Ο σύνδεσμος βγήκε από άλλη έκδοση του μοντέλου.',
  merika: (n, ola) => `Βρέθηκαν ${n} από τα ${ola} στοιχεία. Τα υπόλοιπα δεν υπάρχουν σε αυτό το μοντέλο.`,
  ektos: 'Το σημείο του σχεδίου δεν πέφτει πάνω στο στοιχείο αυτού του μοντέλου, γι’ αυτό φαίνεται ολόκληρο το στοιχείο.',
  sfalma: 'Το 3D δεν φόρτωσε ολόκληρο, οπότε το στοιχείο δεν βρέθηκε. Δοκίμασε ανανέωση.',
});

/** Ο σύνδεσμος προς το 3D της σελίδας ελέγχων για τα στοιχεία `gids`, ή null όταν κανένα δεν είναι έγκυρο. */
export function ftiaxeSyndesmoStoixeiou(ergo, gids) {
  const l = [...new Set(gids)].filter(einaiGlobalId).slice(0, ORIO_STOIXEION);
  if (!l.length) return null;
  return `/?${new URLSearchParams({ ergo, provoli: '3d' })}#${ONOMA}=${l.map(encodeURIComponent).join(',')}`;
}

/** Τα στοιχεία του hash. → null όταν δεν ζητά στοιχείο· [] όταν ζητά αλλά κανένα δεν είναι έγκυρο. */
export function diavaseSyndesmoStoixeiou(hash) {
  if (typeof hash !== 'string') return null;
  const t = new URLSearchParams(hash.replace(/^#/, '')).get(ONOMA);
  return t === null ? null : [...new Set(t.split(','))].filter(einaiGlobalId).slice(0, ORIO_STOIXEION);
}

/**
 * Δείχνει στο 3D τα στοιχεία του hash: φορτώνει όλους τους ορόφους, τα βρίσκει, τα επιλέγει, τα απομονώνει και εστιάζει. Ο όροφος δεν
 * χρειάζεται στον σύνδεσμο. Μια κολόνα υπογείου ή ένα δοκάρι κρύβεται πίσω από τοίχους και πλάκες, άρα σκέτη επιλογή δεν δείχνει τίποτα:
 * το στοιχείο μένει συμπαγές και τα υπόλοιπα γκρίζα και διάφανα (απομόνωση του Revit και του Solibri), ως το «Δείξε όλα» του viewer.
 * prosorini(τρόπος | null): προσωρινή προβολή του viewer· neosOrofos(id): το μαθαίνει η σελίδα, ώστε ο τίτλος και η κάτοψη να δείχνουν τον
 * όροφο του στοιχείου· zei(): ψευδές όταν ο viewer έκλεισε στο μεταξύ.
 * fortose(): όταν η σελίδα έχει ήδη φορτώσει ό,τι χρειάζεται· orofosTou(id): ο όροφος ενός πακέτου που τον συνοδεύει.
 * → πόσα βρέθηκαν, ή null όταν το hash δεν ζητά στοιχείο.
 */
export async function deixeStoixeia(v3, hash, { zei = () => true, prosorini = () => {}, neosOrofos = () => {}, fortose = null, orofosTou = id => id } = {}) {
  const gids = diavaseSyndesmoStoixeiou(hash);
  if (!gids) return null;
  const pes = k => v3.minima(k, { xronos: 0 });   // μένει ως την επόμενη ενέργεια
  if (!gids.length) { pes(MINIMATA.akyros); return 0; }
  let fortothike = true;
  const stop = v3.on('sfalma', () => { fortothike = false; });
  // Δύο φορές: η πρώτη περιμένει τη φόρτωση. Όσο περίμενε, μπορεί να ζήτησε όροφο και η σελίδα· η δεύτερη τελειώνει αφού ο viewer κάνει
  // την αρχική του εστίαση σε όλο το κτίριο, αλλιώς εκείνη θα έσβηνε τη δική μας.
  if (fortose) await fortose();
  else {
    await v3.orofos(null, 'all');
    fortothike = true;
    await v3.orofos(null, 'all');
  }
  stop?.();
  if (!zei()) return 0;
  const psaxe = () => gids.map(g => v3.epilogi.vres(g));
  let vrethikan = psaxe();
  if (vrethikan.some(l => !l.length) && await v3.fortoseOkna?.().catch(() => { fortothike = false; return true; })) vrethikan = psaxe();   // σε κλειστό επίπεδο που δεν κατεβαίνει μόνο του
  if (!zei()) return 0;
  const n = vrethikan.filter(l => l.length).length;
  if (!n) { pes(fortothike ? MINIMATA.kanena : MINIMATA.sfalma); return 0; }
  // Μόνο ο δικός τους όροφος, όταν είναι ένας: τα διάφανα οκτώ ορόφων μαζί γίνονται ομίχλη και το στοιχείο χάνεται. Πριν από την επιλογή,
  // γιατί η αλλαγή ορόφου τη σβήνει.
  const orofoi = [...new Set(vrethikan.flat().map(x => orofosTou(x.orofos)))];
  if (orofoi.length === 1) { await v3.orofos(orofoi[0], 'one'); if (zei()) neosOrofos(orofoi[0]); }
  if (!zei()) return n;
  await v3.epilogi.polla(vrethikan.flat(), 'nea', 'syndesmos');
  if (!zei()) return n;
  prosorini('xray');
  v3.epilogi.monoAuto();
  const telos = v3.on('oratotita', o => { if (!o.mono) { telos?.(); prosorini(null); } });   // «Δείξε όλα»: γυρίζει η προβολή του χρήστη
  const stoxos = v3.stoxos?.syndesmos(hash);   // τομή που το έκοβε κάνει στην άκρη· με θέση στον σύνδεσμο, εστίαση και σημάδι εκεί
  if (!stoxos) v3.epilogi.estiasi();
  if (stoxos?.ektos) pes(MINIMATA.ektos);
  if (n < gids.length) pes(MINIMATA.merika(n, gids.length));   // μετά την επιλογή: η νέα επιλογή σβήνει το προηγούμενο μήνυμα
  return n;
}
