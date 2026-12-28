// Ανέβασμα του μοντέλου 3D:  node scripts/montela.mjs <ergo>
// Μόνο έλεγχος, χωρίς καμία σύνδεση:  node scripts/montela.mjs <ergo> --elegxos
// Από τον φάκελο του μοντέλου ("montela" στο config.json, ο φάκελος ΜΟΝΤΕΛΟ_3D):
//   /montela/<έργο>/index      = το montelo_3d_index.json, ως ένα κείμενο
//   /montela/<έργο>/<όροφος>   = κείμενο JSON {"sha": <sha256 του GLB>, "b64": <GLB σε base64>}   (όροφοι του index: 0…6, st)
//   /montela/<έργο>/xoroi      = το ίδιο για το GLB των χώρων IfcSpace, μόνο το αρχείο του index.xoroi, με ίδια bytes και
//                                sha256 (3D-ΜΕΣΑ-01)· αν λείπει, ανεβαίνουν τα υπόλοιπα. Έλεγχοι: montela_etoimasia.mjs.
//   /montela/<έργο>/domatia    = το ίδιο για το GLB των δωματίων (index.domatia, ΑΝΕΒ-ΔΩΜ-01).
//   /montela/<έργο>/pigi       = το index.pigi χωριστά (από ποιο IFC βγήκε κάθε κτίριο), λίγα bytes για την καρτέλα «Λεπτομέρειες».
//   /montela/<έργο>/anafora_arthroseis = το glb_arthroseis.json, ως ένα κείμενο, μόνο όταν ανεβαίνουν GLB με αρθρώσεις (ΑΝΕΒ-ΑΡΘ-01).
//   /montela/<έργο>/fos_aeras  = κείμενο JSON {"sha", "json"}: οι μελέτες φωτισμού και αερισμού ανά χώρο (fotismos.json,
//                                aerismos.json του ίδιου φακέλου), ελεγμένες και ενωμένες· αν λείπουν και οι δύο, τίποτα (ΦΩΣ-ΑΕΡΑΣ-01).
//   /montela/<έργο>/ylika_*    = τα υλικά των συνεργείων, {"sha", "json"}: ylika_index.json και όσα αρχεία δηλώνει (ylika_etoimasia.mjs).
//                                Μελέτη με λάθος μένει έξω με προειδοποίηση· το μοντέλο ανεβαίνει.
// Κάθε όροφος διαβάζεται χωριστά από τη σελίδα (ELEGXOI3D.pigi), μόνο όταν ανοίξει το 3D. Το sha κάθε ορόφου πρέπει να
// είναι ίδιο με το sha256 του index: η σελίδα ελέγχει και τα δύο πριν δείξει τον όροφο. Μία εγγραφή για όλο το έργο
// (ή όλα ή τίποτα), μετά ανάγνωση πίσω και σύγκριση με τα τοπικά. Τα μοντέλα ΠΟΤΕ στο Hosting: μόνο στη βάση.
// ΚΛΑΣΗ-02: με "glb_klasi" στο config.json τα GLB περνούν πρώτα από το glb-klasi του pagonis-bim (glb_klasi.mjs), σε
// προσωρινό φάκελο· ανεβαίνουν τα εμπλουτισμένα GLB και το index τους. Αποτυχία → τα GLB όπως είναι, με προειδοποίηση.
// ΑΝΕΒ-ΑΡΘ-01: με "glb_arthroseis" (μαζί με το "glb_klasi") ακολουθεί το glb-arthroseis (glb_arthroseis.mjs). Υποχώρηση ένα
// βήμα τη φορά: αρθρώσεις → glb-klasi → αρχικά GLB.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { emploutiseOla, minymaStadiou } from './glb_arthroseis.mjs';
import { ktiriaIfc } from './ifc_ktiria.mjs';
import { fakelosMontelon, firebase, glbArthroseisErgou, glbKlasiErgou, kyrio, mePrososrino } from './koina.mjs';
import { KLEIDI_FOS_AERA } from '../public/v3/fos_aeras.js';
import { EKSTRA_GLB, KLEIDI_ANAFORAS, elegxeOrio, etoimase, etoimaseFosAera } from './montela_etoimasia.mjs';
import { etoimaseYlika } from './ylika_etoimasia.mjs';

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

  const { fosAera, minymata: minymataMeleton } = etoimaseFosAera(fMontelon);   // λάθος μελέτη μένει έξω, δεν σταματά το μοντέλο
  const { ylika, minymata: minymataYlikon } = etoimaseYlika(fMontelon, elegxeOrio);
  const { index, orofoi, ekstra, anafora, ekdosiFosAera, dedomena, piso } = mePrososrino(f => {
    let rk = null, ra = null;
    try { rk = glbKlasiErgou(ergo); ra = glbArthroseisErgou(ergo); } catch { /* χαλασμένο config.json: το πιάνει ήδη το fakelosMontelon */ }
    const { stadia, minymata } = emploutiseOla(fMontelon, rk, ra, f);
    for (const m of minymata) console.log(m);
    let ktiria = null;   // χωρίς αυτό το 3D ανεβαίνει κανονικά· η «3D Κατασκευής» γράφει ότι δεν ξέρει το κτίριο
    if (rk?.ifc) try { ktiria = ktiriaIfc(readFileSync(rk.ifc)); } catch (e) { console.log(`⚠ κτίριο κάθε στοιχείου: ${e.message}. Το μοντέλο ανεβαίνει χωρίς αυτό.`); }
    let et;
    for (const s of stadia) {
      try { et = etoimase(s.fakelos, { meArthroseis: s.onoma === 'glb-arthroseis', fosAera, ktiria, ylika }); break; } catch (e) {
        if (s.fakelos === fMontelon) throw e;
        console.log(minymaStadiou(s.onoma, e.message));
      }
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
  if (anafora) console.log(`  ${anafora.arxeio.padEnd(24)} ${(anafora.bytes / 1024).toFixed(1).padStart(9)} KB   -> montela/${ergo}/${KLEIDI_ANAFORAS}`);
  if (fosAera) {
    console.log(`  ${KLEIDI_FOS_AERA.padEnd(24)} ${(fosAera.bytes / 1024).toFixed(1).padStart(9)} KB   -> montela/${ergo}/${KLEIDI_FOS_AERA}   ${Object.keys(fosAera.meletes).join(' + ')}, ${fosAera.xoroi} χώροι`);
    if (ekdosiFosAera.minima) console.log(`  ⚠ ${ekdosiFosAera.minima}`);
  }
  if (ylika) console.log(`  ylika_*                  ${(ylika.bytes / 1024).toFixed(1).padStart(9)} KB   -> montela/${ergo}/ylika_index και ${ylika.arxeia} αρχεία ορόφων`);
  for (const m of minymataYlikon) console.log(m);
  for (const m of minymataMeleton) console.log(m);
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
