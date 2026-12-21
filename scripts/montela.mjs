// Ανέβασμα του μοντέλου 3D:  node scripts/montela.mjs kolokytha
// Μόνο έλεγχος, χωρίς καμία σύνδεση:  node scripts/montela.mjs kolokytha --elegxos
// Από τον φάκελο του μοντέλου ("montela" στο config.json, ο φάκελος ΜΟΝΤΕΛΟ_3D):
//   /montela/<έργο>/index      = το montelo_3d_index.json, ως ένα κείμενο
//   /montela/<έργο>/<όροφος>   = κείμενο JSON {"sha": <sha256 του GLB>, "b64": <GLB σε base64>}   (όροφοι του index: 0…6, st)
// Κάθε όροφος διαβάζεται χωριστά από τη σελίδα (ELEGXOI3D.pigi), μόνο όταν ανοίξει το 3D. Το sha κάθε ορόφου πρέπει να
// είναι ίδιο με το sha256 του index: η σελίδα ελέγχει και τα δύο πριν δείξει τον όροφο. Μία εγγραφή για όλο το έργο
// (ή όλα ή τίποτα), μετά ανάγνωση πίσω και σύγκριση με τα τοπικά. Τα μοντέλα ΠΟΤΕ στο Hosting: μόνο στη βάση.
// ΚΛΑΣΗ-02: με "glb_klasi" στο config.json τα GLB περνούν πρώτα από το glb-klasi του pagonis-bim (glb_klasi.mjs), σε
// προσωρινό φάκελο· ανεβαίνουν τα εμπλουτισμένα GLB και το index τους. Αποτυχία → τα GLB όπως είναι, με προειδοποίηση.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { SIMA_XORIS_KLASI, emploutise } from './glb_klasi.mjs';
import { INDEX_MONTELOU, arxeiaMontelou, fakelosMontelon, firebase, glbKlasiErgou, kyrio, mePrososrino } from './koina.mjs';

const ORIO = 10_000_000; // όριο Realtime Database ανά τιμή κειμένου (10 MB)
const OROFOS = /^[A-Za-z0-9_-]{1,20}$/;
const hash = b => createHash('sha256').update(b).digest('hex');

function elegxeOrio(onoma, keimeno) {
  const bytes = Buffer.byteLength(keimeno, 'utf8');
  if (bytes >= ORIO) throw new Error(`${onoma}: ${bytes} bytes, πάνω από το όριο των 10 MB`);
  return bytes;
}

function etoimase(fakelos) {
  const index = readFileSync(join(fakelos, INDEX_MONTELOU), 'utf8').replace(/^﻿/, '');
  let ix;
  try { ix = JSON.parse(index); } catch (e) { throw new Error(`${INDEX_MONTELOU}: μη έγκυρο JSON (${e.message})`); }
  if (!Array.isArray(ix.orofoi) || !ix.orofoi.length) throw new Error(`${INDEX_MONTELOU}: λείπει η λίστα orofoi`);

  const glb = new Set(arxeiaMontelou(fakelos).filter(a => a !== INDEX_MONTELOU));
  const orofoi = ix.orofoi.map(o => {
    const id = String(o?.id ?? '');
    if (!OROFOS.test(id) || id === 'index') throw new Error(`${INDEX_MONTELOU}: μη έγκυρος όροφος «${id}»`);
    const arxeio = `montelo_3d_${id}.glb`;
    if (!glb.delete(arxeio)) throw new Error(`λείπει το ${arxeio} (όροφος του ${INDEX_MONTELOU})`);
    const bytes = readFileSync(join(fakelos, arxeio));
    const sha = hash(bytes);
    if (sha !== o.sha256) throw new Error(`${arxeio}: το sha256 του (${sha.slice(0, 12)}) δεν είναι αυτό του ${INDEX_MONTELOU} (${String(o.sha256).slice(0, 12)})`);
    const json = JSON.stringify({ sha, b64: bytes.toString('base64') });
    return { id, arxeio, json, sha, bytes: elegxeOrio(arxeio, json) };
  });
  if (new Set(orofoi.map(o => o.id)).size !== orofoi.length) throw new Error(`${INDEX_MONTELOU}: διπλός όροφος`);
  if (glb.size) throw new Error(`αρχεία που δεν είναι στο ${INDEX_MONTELOU}: ${[...glb].join(', ')}`);

  const dedomena = { index, ...Object.fromEntries(orofoi.map(o => [o.id, o.json])) };
  return { index: { arxeio: INDEX_MONTELOU, bytes: elegxeOrio(INDEX_MONTELOU, index) }, orofoi, dedomena };
}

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

  const { index, orofoi, dedomena, piso } = mePrososrino(f => {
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
