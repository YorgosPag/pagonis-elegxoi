// Έλεγχος και προετοιμασία του φακέλου του μοντέλου 3D για το ανέβασμα (montela.mjs). Χωρίς καμία σύνδεση, για να
// ελέγχεται με τεστ. Ανεβαίνουν:
//   index                       = το montelo_3d_index.json, ως ένα κείμενο
//   <όροφος>                    = {"sha", "b64"} του montelo_3d_<id>.glb, για κάθε όροφο του index.orofoi
//   xoroi (3D-ΜΕΣΑ-01)     = {"sha", "b64"} του GLB των χώρων IfcSpace, ΜΟΝΟ του αρχείου που δηλώνει το index.xoroi,
//                                 και μόνο αν τα bytes και το sha256 του είναι αυτά του index. Αν το index το δηλώνει αλλά
//                                 το αρχείο λείπει, το ανέβασμα συνεχίζει χωρίς αυτό (όπως ως τώρα), με σημείωση.
//   domatia (ΑΝΕΒ-ΔΩΜ-01)  = το ίδιο για το GLB των δωματίων (index.domatia), με τους ίδιους ελέγχους.
//   konta_<όροφος> (3D-ΚΟΥΦ-02) = {"sha", "b64"} του αναλυτικού GLB κουφωμάτων που δηλώνει ο όροφος (koufomata_konta: {arxeio, sha256}).
//                                 Αν λείπει ή διαφέρει, σφάλμα: ο όροφος έχει μέσα του τα ελαφριά, και θα έμεναν μόνο εκείνα.
//   anafora_arthroseis (ΑΝΕΒ-ΑΡΘ-01) = το glb_arthroseis.json, ως ένα κείμενο, μόνο με meArthroseis (GLB του glb-arthroseis).
//   pigi (ΛΕΠΤ-05)         = το index.pigi (από ποιο IFC βγήκε κάθε κτίριο), αντίγραφο λίγων bytes από το ίδιο index στην ίδια
//                                 εγγραφή: η καρτέλα «Λεπτομέρειες» το διαβάζει πριν από κάθε χαρτί. Χωρίς index.pigi δεν ανεβαίνει.
//   fos_aeras (ΦΩΣ-ΑΕΡΑΣ-01) = {"sha", "json"} των μελετών φωτισμού και αερισμού (fotismos.json, aerismos.json στον ίδιο φάκελο),
//                                 ελεγμένων και ενωμένων κατά GlobalId (public/v3/fos_aeras.js)· το index παίρνει τότε το fos_aeras
//                                 {sha256, meletes, xoroi}, ώστε το 3D να ξέρει ότι υπάρχουν χωρίς άλλη ανάγνωση. Μελέτη με λάθος μένει έξω
//                                 με προειδοποίηση· το μοντέλο και τα υπόλοιπα ανεβαίνουν, όπως στην αποτυχία του glb-klasi.
// Πακέτο που αντικαθιστά στοιχεία του κτιρίου (synoda.antikathista, ADR-0028): κάθε GlobalId του πρέπει να υπάρχει στο κτίριο, αλλιώς σφάλμα.
// Κάθε άλλο GLB στον φάκελο = σφάλμα (ποτέ αρχείο που δεν περιγράφει το index).
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { KLEIDI_PIGIS } from '../public/montela_piges.js';
import { PROTHEMA_KONTA } from '../public/v3/kleidia_montelou.js';
import { KLEIDI_FOS_AERA, MELETES, elegxosEkdosisFosAera, enoseGiaAnevasma } from '../public/v3/fos_aeras.js';
import { KLEIDI_XROMATON } from '../public/v3/xromata_opseon_sxima.js';
import { seiresKtirion, stoixeiaGlb } from './ifc_ktiria.mjs';
import { ARXEIA_FOS_AERA, INDEX_MONTELOU, arxeiaMontelou } from './koina.mjs';

export const ORIO = 10_000_000; // όριο Realtime Database ανά τιμή κειμένου (10 MB)
export const KLEIDI_XORON = 'xoroi';
export const KLEIDI_DOMATION = 'domatia';
/** Τα GLB εκτός ορόφων που δηλώνει το index: κλειδί του index = κλειδί στη βάση. */
export const EKSTRA_GLB = Object.freeze([KLEIDI_XORON, KLEIDI_DOMATION]);
/** Κλειδί της αναφοράς του glb-arthroseis στη βάση· δεν επιτρέπεται ως όροφος. */
export const KLEIDI_ANAFORAS = 'anafora_arthroseis';
const ARXEIO_ANAFORAS = 'glb_arthroseis.json';
const OROFOS = /^[A-Za-z0-9_-]{1,20}$/;
const ARXEIO_XORON = /^montelo_3d_[A-Za-z0-9_-]{1,40}\.glb$/;
const hash = b => createHash('sha256').update(b).digest('hex');

export function elegxeOrio(onoma, keimeno) {
  const bytes = Buffer.byteLength(keimeno, 'utf8');
  if (bytes >= ORIO) throw new Error(`${onoma}: ${bytes} bytes, πάνω από το όριο των 10 MB`);
  return bytes;
}

/** Ένα GLB εκτός ορόφων κατά την εγγραφή `x` του index (xoroi, domatia, αναλυτικά κουφώματα). Επιστρέφει null όταν το index δεν το δηλώνει,
 *  { arxeio, leipei: true } όταν το δηλώνει αλλά δεν υπάρχει, αλλιώς { arxeio, json, sha, bytes }.
 *  `piasmena` = τα αρχεία που έχουν ήδη πάρει οι όροφοι ή άλλο κλειδί (ένα αρχείο ποτέ σε δύο κλειδιά). */
function ekstraGlb(kleidi, fakelos, x, glb, piasmena) {
  if (x == null) return null;
  const arxeio = String(x?.arxeio ?? '');
  if (!ARXEIO_XORON.test(arxeio) || piasmena.has(arxeio)) throw new Error(`${INDEX_MONTELOU}: μη έγκυρο ${kleidi}.arxeio «${arxeio}»`);
  piasmena.add(arxeio);
  if (!glb.delete(arxeio)) return { arxeio, leipei: true };
  if (!/^[0-9a-f]{64}$/.test(String(x.sha256))) throw new Error(`${INDEX_MONTELOU}: λείπει το ${kleidi}.sha256 για το ${arxeio}`);
  const dedomena = readFileSync(join(fakelos, arxeio));
  if (x.bytes != null && dedomena.length !== x.bytes) {
    throw new Error(`${arxeio}: ${dedomena.length} bytes, το ${INDEX_MONTELOU} λέει ${x.bytes}`);
  }
  const sha = hash(dedomena);
  if (sha !== x.sha256) throw new Error(`${arxeio}: το sha256 του (${sha.slice(0, 12)}) δεν είναι αυτό του ${INDEX_MONTELOU} (${x.sha256.slice(0, 12)})`);
  const json = JSON.stringify({ sha, b64: dedomena.toString('base64') });
  return { arxeio, json, sha, bytes: elegxeOrio(arxeio, json) };
}

/** Σήμα στην έξοδο όταν μελέτη χώρων μένει έξω· το διαβάζει το sygxronismos.mjs για την ειδοποίηση (ELLEIPSEIS_MONTELOU). */
export const SIMA_XORIS_MELETI = 'ΧΩΡΙΣ μελέτη χώρων';
const TITLOI_MELETON = Object.freeze({ fotismos: 'φωτισμού', aerismos: 'αερισμού' });
const ORIO_GRAMMON = 10;   // προειδοποιήσεις ανά χώρο στο ιστορικό· οι υπόλοιπες μετριούνται
/** Κάθε μήνυμα είναι μία γραμμή (το Telegram παίρνει τη γραμμή με το σήμα)· το σφάλμα του JSON.parse φέρνει μαζί κομμάτι του αρχείου. */
const miaGrammi = s => String(s).replace(/\s+/g, ' ').trim();

/**
 * Οι μελέτες φωτισμού και αερισμού του φακέλου, ελεγμένες και ενωμένες. ΠΟΤΕ σφάλμα: μια προαιρετική μελέτη δεν σταματά το
 * μοντέλο ούτε τα άλλα ανεβάσματα. → { fosAera: null | { dedomena, json, sha, bytes, meletes, xoroi }, minymata: [γραμμές] }
 * Μία γραμμή με το SIMA_XORIS_MELETI για όσα αρχεία μένουν έξω (αρχείο και πρώτο σφάλμα), μία ανά αρχείο που λείπει.
 */
export function etoimaseFosAera(fakelos) {
  const meletes = {}, ekso = [], minymata = [];
  ARXEIA_FOS_AERA.forEach((a, i) => {
    const p = join(fakelos, a);
    if (!existsSync(p)) return;
    try { meletes[MELETES[i]] = JSON.parse(readFileSync(p, 'utf8').replace(/^\uFEFF/, '')); } catch (e) { ekso.push({ meleti: MELETES[i], sfalmata: [`μη έγκυρο JSON (${miaGrammi(e.message)})`] }); }
  });
  if (!Object.keys(meletes).length && !ekso.length) return { fosAera: null, minymata };
  let ix = null;
  try { ix = JSON.parse(readFileSync(join(fakelos, INDEX_MONTELOU), 'utf8').replace(/^\uFEFF/, '')); } catch { /* χαλασμένο ευρετήριο: το πιάνει το etoimase */ }
  const r = enoseGiaAnevasma(meletes, ix);
  ekso.push(...r.ekso);
  let fosAera = null;
  if (r.dedomena) {
    const keimeno = JSON.stringify(r.dedomena), sha = hash(keimeno), json = JSON.stringify({ sha, json: keimeno });
    try {
      fosAera = { dedomena: r.dedomena, json, sha, bytes: elegxeOrio(KLEIDI_FOS_AERA, json), meletes: r.dedomena.meletes, xoroi: Object.keys(r.dedomena.xoroi).length };
    } catch (e) { for (const m of Object.keys(r.dedomena.meletes)) ekso.push({ meleti: m, sfalmata: [e.message] }); }
  }
  const arxeio = m => ARXEIA_FOS_AERA[MELETES.indexOf(m)];
  if (ekso.length) {
    const l = ekso.map(({ meleti, sfalmata: [s, ...alla] }) => `${arxeio(meleti)}: ${miaGrammi(s)}${alla.length ? ` (και ${alla.length} ακόμη)` : ''}`);
    minymata.push(`⚠ ΠΡΟΕΙΔΟΠΟΙΗΣΗ φωτισμός και αερισμός: ${l.join(' · ')}. Το μοντέλο 3D ανεβαίνει ${SIMA_XORIS_MELETI} ${ekso.map(e => TITLOI_MELETON[e.meleti]).join(' και ')}: δεν φαίνεται στη σελίδα ώσπου να διορθωθεί το αρχείο.`);
  }
  for (const m of MELETES) if (!Object.hasOwn(meletes, m) && !ekso.some(e => e.meleti === m)) minymata.push(`⚠ λείπει η μελέτη ${TITLOI_MELETON[m]} (${arxeio(m)})`);
  minymata.push(...r.proeidopoiiseis.slice(0, ORIO_GRAMMON).map(m => `⚠ ${miaGrammi(m)}`));
  if (r.proeidopoiiseis.length > ORIO_GRAMMON) minymata.push(`⚠ και ${r.proeidopoiiseis.length - ORIO_GRAMMON} ακόμη χώροι με διαφορές ανάμεσα στις δύο μελέτες`);
  return { fosAera, minymata };
}

const ORIO_GID = 5;   // GlobalId στο μήνυμα του σφάλματος· τα υπόλοιπα μετριούνται
/**
 * Τα πακέτα που αντικαθιστούν στοιχεία του κτιρίου (synoda.antikathista). Λάθος GlobalId, π.χ. από προηγούμενη έκδοση του μοντέλου, θα
 * άφηνε το στοιχείο διπλό στη σελίδα χωρίς κανένα μήνυμα· γι' αυτό σταματά εδώ. stoixeia(id) = τα features του GLB ενός ορόφου.
 */
function elegxeAntikathista(ix, stoixeia) {
  const synoda = Array.isArray(ix.synoda) ? ix.synoda : [], me = synoda.filter(s => s?.antikathista != null);
  if (!me.length) return;
  const orofoi = ix.orofoi.map(o => String(o.id)), paketa = new Set(synoda.map(s => String(s?.paketo))), ktirio = orofoi.filter(id => !paketa.has(id));
  const omades = ktirio.flatMap(id => stoixeia(id).map(f => [f?.gid].flat().filter(Boolean))).filter(g => g.length), yparxoun = new Set(omades.flat());
  for (const s of me) {
    const pou = `${INDEX_MONTELOU}: το antikathista του πακέτου «${s.paketo}»`, l = s.antikathista;
    const lathos = (t, x) => { if (x.length) throw new Error(`${pou} ${t}: ${x.slice(0, ORIO_GID).join(', ')}${x.length > ORIO_GID ? ` (και ${x.length - ORIO_GID} ακόμη)` : ''}`); };
    if (!Array.isArray(l) || !l.length || l.some(g => typeof g !== 'string' || !g)) throw new Error(`${pou} πρέπει να είναι λίστα GlobalId`);
    if (!orofoi.includes(String(s.paketo))) throw new Error(`${pou}: το πακέτο δεν υπάρχει στη λίστα orofoi`);
    if (!Array.isArray(s.me) || !s.me.some(id => ktirio.includes(String(id)))) throw new Error(`${pou}: το «me» δεν έχει κανέναν όροφο του κτιρίου, άρα δεν θα ίσχυε ποτέ`);
    const gids = new Set(l);
    lathos('έχει GlobalId που δεν υπάρχουν στο κτίριο', l.filter(g => !yparxoun.has(g)));
    lathos('έχει μόνο ένα μέρος ενωμένου στοιχείου, που δεν θα κρυβόταν', omades.filter(o => o.some(g => gids.has(g)) && !o.every(g => gids.has(g))).flat().filter(g => gids.has(g)));
  }
}

/**
 * `fosAera` = το fosAera του etoimaseFosAera (από τον αρχικό φάκελο: τα στάδια glb-klasi έχουν μόνο τα GLB). `ktiria` = Map(GlobalId →
 * κτίριο) από το IFC (ifc_ktiria.mjs): κάθε όροφος του ευρετηρίου παίρνει το ktiria των στοιχείων του (3D-ΚΑΤ-01).
 * `xromata` = τα χρώματα των όψεων του xromata_opseon_etoimasia.mjs (ΟΨ-ΧΡΩΜ-01).
 * `ylika` = τα υλικά του ylika_etoimasia.mjs (3D-ΚΑΤ-05)· το ευρετήριο γράφει μόνο ότι υπάρχουν, με το αποτύπωμά τους.
 */
export function etoimase(fakelos, { meArthroseis = false, fosAera = null, ktiria = null, ylika = null, xromata = null } = {}) {
  let index = readFileSync(join(fakelos, INDEX_MONTELOU), 'utf8').replace(/^\uFEFF/, '');
  let ix;
  try { ix = JSON.parse(index); } catch (e) { throw new Error(`${INDEX_MONTELOU}: μη έγκυρο JSON (${e.message})`); }
  if (!Array.isArray(ix.orofoi) || !ix.orofoi.length) throw new Error(`${INDEX_MONTELOU}: λείπει η λίστα orofoi`);

  const glb = new Set(arxeiaMontelou(fakelos).filter(a => a !== INDEX_MONTELOU));
  const orofoi = ix.orofoi.map(o => {
    const id = String(o?.id ?? '');
    if (!OROFOS.test(id) || id === 'index' || id === KLEIDI_ANAFORAS || id === KLEIDI_PIGIS || id === KLEIDI_FOS_AERA || id === KLEIDI_XROMATON || id.startsWith('ylika_') || id.startsWith(PROTHEMA_KONTA) || EKSTRA_GLB.includes(id)) throw new Error(`${INDEX_MONTELOU}: μη έγκυρος όροφος «${id}»`);
    const arxeio = `montelo_3d_${id}.glb`;
    if (!glb.delete(arxeio)) throw new Error(`λείπει το ${arxeio} (όροφος του ${INDEX_MONTELOU})`);
    const bytes = readFileSync(join(fakelos, arxeio));
    const sha = hash(bytes);
    if (sha !== o.sha256) throw new Error(`${arxeio}: το sha256 του (${sha.slice(0, 12)}) δεν είναι αυτό του ${INDEX_MONTELOU} (${String(o.sha256).slice(0, 12)})`);
    const json = JSON.stringify({ sha, b64: bytes.toString('base64') });
    return { id, arxeio, json, sha, bytes: elegxeOrio(arxeio, json), ktiria: ktiria && seiresKtirion(stoixeiaGlb(bytes), ktiria) };
  });
  if (new Set(orofoi.map(o => o.id)).size !== orofoi.length) throw new Error(`${INDEX_MONTELOU}: διπλός όροφος`);
  elegxeAntikathista(ix, id => stoixeiaGlb(readFileSync(join(fakelos, `montelo_3d_${id}.glb`))));
  const piasmena = new Set(orofoi.map(o => o.arxeio));
  const ekstra = Object.fromEntries(EKSTRA_GLB.map(k => [k, ekstraGlb(k, fakelos, ix[k], glb, piasmena)]));
  const konta = ix.orofoi.filter(o => o.koufomata_konta != null).map(o => {
    const id = `${PROTHEMA_KONTA}${o.id}`, x = ekstraGlb(`koufomata_konta του ορόφου ${o.id}`, fakelos, o.koufomata_konta, glb, piasmena);
    if (!OROFOS.test(id)) throw new Error(`${INDEX_MONTELOU}: ο όροφος «${o.id}» έχει μεγάλο όνομα για αναλυτικά κουφώματα`);
    if (x.leipei) throw new Error(`λείπει το ${x.arxeio} (αναλυτικά κουφώματα του ορόφου ${o.id})`);
    return { id, ...x };
  });
  const { [KLEIDI_XORON]: xoroi, [KLEIDI_DOMATION]: domatia } = ekstra;
  if (glb.size) throw new Error(`αρχεία που δεν είναι στο ${INDEX_MONTELOU}: ${[...glb].join(', ')}`);

  let anafora = null;
  if (meArthroseis) {
    const keimeno = readFileSync(join(fakelos, ARXEIO_ANAFORAS), 'utf8');
    anafora = { arxeio: ARXEIO_ANAFORAS, keimeno, bytes: elegxeOrio(ARXEIO_ANAFORAS, keimeno) };
  }

  const meKtiria = orofoi.some(o => o.ktiria);
  if (meKtiria) index = JSON.stringify(ix = { ...ix, orofoi: ix.orofoi.map((o, i) => (orofoi[i].ktiria ? { ...o, ktiria: orofoi[i].ktiria } : o)) });
  if (fosAera) index = JSON.stringify(ix = { ...ix, [KLEIDI_FOS_AERA]: { sha256: fosAera.sha, meletes: fosAera.meletes, xoroi: fosAera.xoroi } });
  if (ylika) index = JSON.stringify(ix = { ...ix, ylika: { sha256: ylika.sha, arxeia: ylika.arxeia } });
  if (xromata) index = JSON.stringify(ix = { ...ix, [KLEIDI_XROMATON]: { sha256: xromata.sha } });
  const ekdosiFosAera = fosAera ? elegxosEkdosisFosAera(fosAera.dedomena, ix) : null;

  const dedomena = {
    index,
    ...Object.fromEntries(orofoi.map(o => [o.id, o.json])),
    ...Object.fromEntries(konta.map(k => [k.id, k.json])),
    ...Object.fromEntries(EKSTRA_GLB.filter(k => ekstra[k]?.json).map(k => [k, ekstra[k].json])),
    ...(anafora ? { [KLEIDI_ANAFORAS]: anafora.keimeno } : {}),
    ...(ix.pigi ? { [KLEIDI_PIGIS]: JSON.stringify(ix.pigi) } : {}),
    ...(fosAera ? { [KLEIDI_FOS_AERA]: fosAera.json } : {}),
    ...ylika?.dedomena,
    ...(xromata ? { [KLEIDI_XROMATON]: xromata.json } : {}),
  };
  return { index: { arxeio: INDEX_MONTELOU, bytes: elegxeOrio(INDEX_MONTELOU, index) }, orofoi, konta, xoroi, domatia, ekstra, anafora, fosAera, ekdosiFosAera, dedomena };
}
