// Ανέβασμα του μοντέλου 3D:  node scripts/montela.mjs kolokytha
// Μόνο έλεγχος, χωρίς καμία σύνδεση:  node scripts/montela.mjs kolokytha --elegxos
// Από τον φάκελο του μοντέλου ("montela" στο config.json, ο φάκελος ΜΟΝΤΕΛΟ_3D):
//   /montela/<έργο>/index      = το montelo_3d_index.json, ως ένα κείμενο
//   /montela/<έργο>/<όροφος>   = κείμενο JSON {"sha": <sha256 του GLB>, "b64": <GLB σε base64>}   (όροφοι του index: 0…6, st)
//   /montela/<έργο>/xoroi      = το ίδιο για το GLB των χώρων IfcSpace, μόνο το αρχείο του index.xoroi, με ίδια bytes και
//                                sha256 (3D-ΜΕΣΑ-01, #44)· αν λείπει, ανεβαίνουν τα υπόλοιπα. Έλεγχοι: montela_etoimasia.mjs.
//   /montela/<έργο>/domatia    = το ίδιο για το GLB των δωματίων (index.domatia, ΑΝΕΒ-ΔΩΜ-01, #546).
// Κάθε όροφος διαβάζεται χωριστά από τη σελίδα (ELEGXOI3D.pigi), μόνο όταν ανοίξει το 3D. Το sha κάθε ορόφου πρέπει να
// είναι ίδιο με το sha256 του index: η σελίδα ελέγχει και τα δύο πριν δείξει τον όροφο. Μία εγγραφή για όλο το έργο
// (ή όλα ή τίποτα), μετά ανάγνωση πίσω και σύγκριση με τα τοπικά. Τα μοντέλα ΠΟΤΕ στο Hosting: μόνο στη βάση.
// ΚΛΑΣΗ-02: με "glb_klasi" στο config.json τα GLB περνούν πρώτα από το glb-klasi του pagonis-bim (glb_klasi.mjs), σε
// προσωρινό φάκελο· ανεβαίνουν τα εμπλουτισμένα GLB και το index τους. Αποτυχία → τα GLB όπως είναι, με προειδοποίηση.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { SIMA_XORIS_KLASI, emploutise } from './glb_klasi.mjs';
import { fakelosMontelon, firebase, glbKlasiErgou, kyrio, mePrososrino } from './koina.mjs';
import { EKSTRA_GLB, etoimase } from './montela_etoimasia.mjs';

/** Συγκρίνει ό,τι διαβάστηκε πίσω με τα τοπικά. Επιστρέφει λίστα διαφορών. */
function diafores(dedomena, piso) {
  const d = Object.keys(dedomena).filter(k => typeof piso?.[k] !== 'string' || piso[k] !== dedomena[k]);
  const perissa = Object.keys(piso || {}).filter(k => !Object.hasOwn(dedomena, k));
  if (perissa.length) d.push(`επιπλέον στη βάση: ${perissa.join(', ')}`);
  return d;
}

kyrio(([ergo, epilogi]) => {
  if (epilogi && epilogi !== '--elegxos') throw new Error(`Άγνωστη επιλογή: ${epilogi}`);
  const fMontelon = fakelosMontelon(ergo);
  if (!fMontelon) throw new Error(`Το έργο «${ergo}» δεν έχει "montela" στο config.json`);
  const monoElegxos = epilogi === '--elegxos';

  const { index, orofoi, ekstra, dedomena, piso } = mePrososrino(f => {
    let r = null;
    try { r = glbKlasiErgou(ergo); } catch { /* χαλασμένο config.json: το πιάνει ήδη το fakelosMontelon */ }
    const { fakelos, minyma } = emploutise(fMontelon, r, f);
    if (minyma) console.log(minyma);
    let et;
    try { et = etoimase(fakelos); } catch (e) {
      if (fakelos === fMontelon) throw e;
      console.log(`⚠ ΠΡΟΕΙΔΟΠΟΙΗΣΗ glb-klasi: τα εμπλουτισμένα GLB δεν περνούν τον έλεγχο του ανεβάσματος (${e.message}). Το μοντέλο 3D ανεβαίνει όπως είναι, ${SIMA_XORIS_KLASI}.`);
      et = etoimase(fMontelon);
    }
    const { dedomena } = et;
    const pano = join(f, 'pano.json');
    writeFileSync(pano, JSON.stringify(dedomena), 'utf8');
    if (monoElegxos) return { ...et, piso: JSON.parse(readFileSync(pano, 'utf8')) };
    const kato = join(f, 'kato.json');
    console.log(`Ανέβασμα μοντέλου 3D «${ergo}»…`);
    firebase(['database:set', `/montela/${ergo}`, pano, '--force']); // μία εγγραφή: ή όλα ή τίποτα
    firebase(['database:get', `/montela/${ergo}`, '--output', kato]);
    return { ...et, piso: JSON.parse(readFileSync(kato, 'utf8')) };
  });

  console.log(`  ${index.arxeio.padEnd(24)} ${(index.bytes / 1024).toFixed(1).padStart(9)} KB   -> montela/${ergo}/index`);
  for (const o of orofoi) {
    console.log(`  ${o.arxeio.padEnd(24)} ${(o.bytes / 1024).toFixed(1).padStart(9)} KB   -> montela/${ergo}/${o.id}   sha256 ${o.sha.slice(0, 12)}`);
  }
  for (const k of EKSTRA_GLB) {
    const x = ekstra[k];
    if (x?.leipei) console.log(`  ${x.arxeio.padEnd(24)} δεν υπάρχει στον φάκελο: το index το δηλώνει, δεν ανεβαίνει`);
    else if (x) console.log(`  ${x.arxeio.padEnd(24)} ${(x.bytes / 1024).toFixed(1).padStart(9)} KB   -> montela/${ergo}/${k}   sha256 ${x.sha.slice(0, 12)}`);
  }
  const d = diafores(dedomena, piso);
  if (d.length) {
    throw new Error(monoElegxos
      ? `Η μετατροπή ΑΛΛΑΞΕ τα δεδομένα: ${d.join(', ')}`
      : `Η βάση ΔΙΑΦΕΡΕΙ από τα τοπικά αρχεία: ${d.join(', ')}. Ξανατρέξε το ανέβασμα.`);
  }
  console.log(monoElegxos
    ? '✓ Έλεγχος εντάξει, το μοντέλο 3D μένει ίδιο. Δεν ανέβηκε τίποτα.'
    : `✓ Ανέβηκε και επαληθεύτηκε το μοντέλο 3D: η βάση είναι ίδια με τα τοπικά αρχεία (${new Date().toLocaleString('el-GR')}).`);
});
