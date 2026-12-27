// Ανέβασμα των σχεδίων της άδειας και των λεπτομερειών για τα συνεργεία:  node scripts/sxedia.mjs <ergo>
// Μόνο έλεγχος, χωρίς καμία σύνδεση:  node scripts/sxedia.mjs <ergo> --elegxos
// Ο ίδιος έλεγχος και απέναντι στη βάση, χωρίς εγγραφή:  node scripts/sxedia.mjs <ergo> --elegxos-vasis
// Από τον φάκελο των σχεδίων ("sxedia" στο config.json): sxedia_index.json (σχήμα: public/sxedia-koina.js) και τα .svg του.
//   /sxedia/<έργο>/index = { sha: <sha256 του κειμένου>, json: <το ευρετήριο ως κείμενο> }
//   /sxedia/<έργο>/<id>  = { sha: <sha256 του αρχείου>, svg: <το SVG ως κείμενο> }      (όσα δεν είναι «leipei»)
// Το sha256 και το μέγεθος κάθε αρχείου πρέπει να είναι αυτά του ευρετηρίου. Μία εγγραφή για όλο το έργο (ή όλα ή τίποτα),
// μετά ανάγνωση πίσω και σύγκριση με τα τοπικά. SVG με script ή εξωτερικές αναφορές δεν ανεβαίνει.
// Η εγγραφή αντικαθιστά ΟΛΑ τα σχέδια του έργου, και η άδεια βγαίνει χωριστά από τις λεπτομέρειες: πριν γράψει διαβάζει το ζωντανό
// ευρετήριο και σταματά αν χάνεται σχέδιο για συνεργείο ή το φύλλο του. Ρητά, όταν αυτό είναι το ζητούμενο:  --afairesi-leptomereion
// Όταν χάνεται μόνο η έγκριση (ανάκληση, νέο C02 ή P04) προειδοποιεί και συνεχίζει: αλλιώς η σελίδα θα έμενε στο «ΕΓΚΡΙΘΗΚΕ».
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { aitiaArnisisKataskevis, KATASTASEIS_KATASKEVIS, katastasiKataskevis, sxedioGiaApotypoma } from '../public/leptomereies-koina.js';
import { KLEIDI_INDEX, ORIO_INDEX, ORIO_SVG, aitiaArnisisSvg, diastaseisSvg, elegxosIndex, metrisi, tisAdeias, tisKataskevis } from '../public/sxedia-koina.js';
import { INDEX_SXEDION, arxeiaSxedion, fakelosSxedion, firebase, kyrio, mePrososrino } from './koina.mjs';

export const ORIO_SYNOLOU = 100_000_000;   // όλα τα σχέδια μαζί (bytes): μία εγγραφή, και κάθε ανέβασμα τη διαβάζει ολόκληρη πίσω (Spark)
const sha256 = b => createHash('sha256').update(b).digest('hex');

/** Τα bytes ως κείμενο UTF-8, αυτούσια (και το BOM), ώστε το sha256 του κειμένου στη σελίδα να είναι του αρχείου. */
function keimenoUtf8(bytes, arxeio) {
  try { return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes); } catch { throw new Error(`${arxeio}: δεν είναι κείμενο UTF-8`); }
}

/** Διαβάζει και ελέγχει τον φάκελο. → { sxedia, dedomena, perissa }. Σφάλμα σε κάθε ασυμφωνία, με όλα τα λάθη μαζί. */
export function etoimase(fakelos, { orioSynolou = ORIO_SYNOLOU } = {}) {
  if (!existsSync(join(fakelos, INDEX_SXEDION))) throw new Error(`λείπει το ${INDEX_SXEDION} στον φάκελο των σχεδίων άδειας`);
  const json = keimenoUtf8(readFileSync(join(fakelos, INDEX_SXEDION)), INDEX_SXEDION).replace(/^\uFEFF/, '');
  if (json.length > ORIO_INDEX) throw new Error(`${INDEX_SXEDION}: ${json.length} χαρακτήρες, πάνω από το όριο ${ORIO_INDEX}`);
  let ix;
  try { ix = JSON.parse(json); } catch (e) { throw new Error(`${INDEX_SXEDION}: μη έγκυρο JSON (${e.message})`); }
  const { sxedia, lathi } = elegxosIndex(ix);
  if (lathi.length) throw new Error(`${INDEX_SXEDION}: ${lathi.join(' · ')}`);

  const arxeia = new Set(arxeiaSxedion(fakelos).slice(1));
  const perissa = new Set(arxeia), dedomena = { [KLEIDI_INDEX]: { sha: sha256(json), json } };
  let synolo = 0;
  for (const s of sxedia) {
    if (!s.arxeio) continue;
    // το όνομα συγκρίνεται με τη λίστα του φακέλου: πεζά / κεφαλαία μετρούν και στα Windows
    if (!arxeia.has(s.arxeio)) { lathi.push(`${s.arxeio}: λείπει από τον φάκελο (σχέδιο «${s.id}»)`); continue; }
    perissa.delete(s.arxeio);
    const bytes = readFileSync(join(fakelos, s.arxeio));
    synolo += bytes.length;
    if (bytes.length >= ORIO_SVG) { lathi.push(`${s.arxeio}: ${bytes.length} bytes, πάνω από το όριο των 10 MB`); continue; }
    if (bytes.length !== s.bytes) { lathi.push(`${s.arxeio}: ${bytes.length} bytes, το ευρετήριο γράφει ${s.bytes}`); continue; }
    const sha = sha256(bytes);
    if (sha !== s.sha256) { lathi.push(`${s.arxeio}: το sha256 του (${sha.slice(0, 12)}) δεν είναι αυτό του ευρετηρίου (${s.sha256.slice(0, 12)})`); continue; }
    const svg = keimenoUtf8(bytes, s.arxeio), aitia = aitiaArnisisSvg(svg);
    if (aitia) { lathi.push(`${s.arxeio}: ${aitia}`); continue; }
    if (s.kataskevi && !diastaseisSvg(svg).mm) { lathi.push(`${s.arxeio}: σχέδιο για συνεργείο θέλει width και height σε χιλιοστά`); continue; }
    const aitiaK = s.kataskevi ? aitiaArnisisKataskevis(svg, s) : null;
    if (aitiaK) { lathi.push(`${s.arxeio}: ${aitiaK}`); continue; }
    if (s.kataskevi) {
      const { apotypoma } = s.kataskevi;
      try {
        const metrimeno = sha256(sxedioGiaApotypoma(svg, s));
        if (apotypoma && apotypoma !== metrimeno) throw new Error(`το αποτύπωμα του σχεδίου είναι ${metrimeno}, το ευρετήριο γράφει ${apotypoma}`);
      } catch (e) { lathi.push(`${s.arxeio}: ${e.message}`); continue; }
    }
    dedomena[s.id] = { sha, svg };
  }
  if (synolo > orioSynolou) lathi.push(`όλα τα σχέδια μαζί: ${synolo} bytes, πάνω από το όριο ${orioSynolou}`);
  if (lathi.length) throw new Error(`σχέδια άδειας: ${lathi.join(' · ')}`);
  return { sxedia, dedomena, perissa: [...perissa] };
}

/** Συγκρίνει ό,τι διαβάστηκε πίσω με τα τοπικά. Επιστρέφει λίστα διαφορών. */
export function diafores(dedomena, piso) {
  const d = Object.entries(dedomena).filter(([k, t]) => {
    const p = piso?.[k];
    return !p || Object.keys(p).length !== 2 || Object.entries(t).some(([pedio, timi]) => p[pedio] !== timi);
  }).map(([k]) => k);
  const perissa = Object.keys(piso || {}).filter(k => !Object.hasOwn(dedomena, k));
  if (perissa.length) d.push(`επιπλέον στη βάση: ${perissa.join(', ')}`);
  return d;
}

/**
 * Τι αλλάζει για τα συνεργεία αν το νέο ευρετήριο αντικαταστήσει το ζωντανό. → { xamena, xorisEgkrisi }, λίστες κειμένων.
 * xamena: σχέδια με kataskevi που λείπουν, έγιναν μόνο της άδειας ή έμειναν χωρίς φύλλο· σταματούν το ανέβασμα.
 * xorisEgkrisi: το φύλλο υπάρχει αλλά η έγκριση δεν ισχύει πια (ανάκληση, νέα αναθεώρηση)· ανεβαίνει, αλλιώς η σελίδα θα έδειχνε
 * εγκεκριμένο ένα φύλλο που δεν είναι.
 */
export function xamenaKataskevis(zontana, nea) {
  const kataId = new Map(nea.map(s => [s.id, s])), xamena = [], xorisEgkrisi = [];
  for (const palio of zontana.filter(s => s?.kataskevi)) {
    const neo = kataId.get(palio.id), onoma = `${palio.kodikos} «${palio.onoma}»`;
    if (!neo?.kataskevi) xamena.push(`${onoma}: ${neo ? 'δεν είναι πια σχέδιο για συνεργείο' : 'λείπει από το νέο ευρετήριο'}`);
    else if (palio.arxeio && !neo.arxeio) xamena.push(`${onoma}: έμεινε χωρίς φύλλο`);
    else if (katastasiKataskevis(palio) === 'egkrithike' && katastasiKataskevis(neo) !== 'egkrithike') {
      xorisEgkrisi.push(`${onoma}: ${palio.anatheorisi} εγκεκριμένο → ${neo.anatheorisi} «${KATASTASEIS_KATASKEVIS[katastasiKataskevis(neo)].etiketa}»`);
    }
  }
  return { xamena, xorisEgkrisi };
}

/** Διαβάζει το ζωντανό ευρετήριο και σταματά αν χάνεται κάτι· για έγκριση που δεν ισχύει πια μόνο προειδοποιεί. Ευρετήριο που δεν διαβάζεται: δεν ξέρουμε τι χάνεται, άρα σταματά κι αυτό. */
function elegxosZontanou(ergo, sxedia) {
  const zontano = mePrososrino(f => {
    const kato = join(f, 'index.json');
    firebase(['database:get', `/sxedia/${ergo}/${KLEIDI_INDEX}`, '--output', kato]);
    return JSON.parse(readFileSync(kato, 'utf8'));
  });
  if (zontano === null) return;   // πρώτο ανέβασμα του έργου
  let xamena, xorisEgkrisi = [];
  try { ({ xamena, xorisEgkrisi } = xamenaKataskevis(JSON.parse(zontano.json).sxedia, sxedia)); } catch (e) { xamena = [`το ζωντανό ευρετήριο δεν διαβάζεται (${e.message})`]; }
  if (xorisEgkrisi.length) console.log(`⚠ δεν είναι πια εγκεκριμένα για κατασκευή ${xorisEgkrisi.length}: ${xorisEgkrisi.join(' · ')}`);
  if (xamena.length) {
    throw new Error(`Δεν ανέβηκε τίποτα. Από τις «Λεπτομέρειες» θα χάνονταν ${xamena.length}: ${xamena.join(' · ')}. `
      + `Αν αυτό είναι το ζητούμενο: node scripts/sxedia.mjs ${ergo} --afairesi-leptomereion`);
  }
}

const EPILOGES = ['--elegxos', '--elegxos-vasis', '--afairesi-leptomereion'];

function main([ergo, epilogi]) {
  if (epilogi && !EPILOGES.includes(epilogi)) throw new Error(`Άγνωστη επιλογή: ${epilogi}`);
  const monoElegxos = epilogi === '--elegxos' || epilogi === '--elegxos-vasis';
  const fakelos = fakelosSxedion(ergo);
  if (!fakelos) throw new Error(`Το έργο «${ergo}» δεν έχει "sxedia" στο config.json`);
  const { sxedia, dedomena, perissa } = etoimase(fakelos);
  if (epilogi === '--elegxos-vasis' || !epilogi) elegxosZontanou(ergo, sxedia);

  const piso = mePrososrino(f => {
    const pano = join(f, 'pano.json');
    writeFileSync(pano, JSON.stringify(dedomena), 'utf8');
    if (monoElegxos) return JSON.parse(readFileSync(pano, 'utf8'));
    const kato = join(f, 'kato.json');
    console.log(`Ανέβασμα σχεδίων άδειας «${ergo}»…`);
    firebase(['database:set', `/sxedia/${ergo}`, pano, '--force']); // μία εγγραφή: ή όλα ή τίποτα
    firebase(['database:get', `/sxedia/${ergo}`, '--output', kato]);
    return JSON.parse(readFileSync(kato, 'utf8'));
  });

  for (const s of sxedia) {
    console.log(s.arxeio
      ? `  ${s.kodikos.padEnd(14)} ${(s.bytes / 1024).toFixed(1).padStart(9)} KB   -> sxedia/${ergo}/${s.id}   sha256 ${s.sha256.slice(0, 12)}`
      : `  ${s.kodikos.padEnd(14)} λείπει`);
  }
  if (perissa.length) console.log(`⚠ αρχεία που δεν είναι στο ${INDEX_SXEDION}, δεν ανεβαίνουν: ${perissa.join(', ')}`);
  const d = diafores(dedomena, piso);
  if (d.length) {
    throw new Error(monoElegxos
      ? `Η μετατροπή ΑΛΛΑΞΕ τα δεδομένα: ${d.join(', ')}`
      : `Η βάση ΔΙΑΦΕΡΕΙ από τα τοπικά αρχεία: ${d.join(', ')}. Ξανατρέξε το ανέβασμα.`);
  }
  const adeia = metrisi(tisAdeias(sxedia)).keimeno, lept = tisKataskevis(sxedia);
  const keimeno = lept.length ? `${adeia} · λεπτομέρειες: ${lept.filter(s => s.arxeio).length} με σχέδιο από ${lept.length}` : adeia;
  console.log(monoElegxos
    ? `✓ Έλεγχος εντάξει (${keimeno}), τα σχέδια μένουν ίδια. Δεν ανέβηκε τίποτα.`
    : `✓ Ανέβηκαν και επαληθεύτηκαν τα σχέδια άδειας (${keimeno}): η βάση είναι ίδια με τα τοπικά αρχεία (${new Date().toLocaleString('el-GR')}).`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) kyrio(main);
