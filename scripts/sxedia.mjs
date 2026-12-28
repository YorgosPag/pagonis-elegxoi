// Ανέβασμα των σχεδίων της άδειας και των λεπτομερειών για τα συνεργεία:  node scripts/sxedia.mjs <ergo>
// Μόνο έλεγχος, χωρίς καμία σύνδεση:  node scripts/sxedia.mjs <ergo> --elegxos
// Ο ίδιος έλεγχος και απέναντι στη βάση, χωρίς εγγραφή:  node scripts/sxedia.mjs <ergo> --elegxos-vasis
// Από τον φάκελο των σχεδίων ("sxedia" στο config.json): sxedia_index.json (σχήμα: public/sxedia-koina.js) και τα .svg του.
//   /sxedia/<έργο>/index = { sha: <sha256 του κειμένου>, json: <το ευρετήριο ως κείμενο> }
//   /sxedia/<έργο>/<id>  = { sha: <sha256 του αρχείου>, svg: <το SVG ως κείμενο> }      (όσα δεν είναι «leipei»)
// Το sha256 και το μέγεθος κάθε αρχείου πρέπει να είναι αυτά του ευρετηρίου. SVG με script ή εξωτερικές αναφορές δεν ανεβαίνει.
// Γράφονται μόνο το ευρετήριο και τα φύλλα με άλλο sha256 από τη βάση, μαζί με όσα σβήνονται, σε ΜΙΑ εγγραφή (ή όλα ή τίποτα). Μετά:
//   * κάθε φύλλο που γράφτηκε διαβάζεται πίσω ολόκληρο και συγκρίνεται με το τοπικό
//   * για όλα τα φύλλα: το ευρετήριο της βάσης (έχει το sha256 του καθενός) και η λίστα των κλειδιών είναι ακριβώς τα τοπικά
// Φύλλο που δεν γράφεται πρέπει να το έχει ήδη διαβάσει πίσω και συγκρίνει αυτός ο υπολογιστής (.katastasi/sxedia_epalithefsi/<έργο>.json)·
// αλλιώς διαβάζεται τώρα, και αν διαφέρει ξαναγράφεται. Η μνήμη αυτή λήγει, ώστε κάθε φύλλο να ξαναδιαβάζεται κατά διαστήματα (ADR-0040).
// Μόνο η επαλήθευση, χωρίς εγγραφή (μετά από λήξη χρόνου, sygxronismos.mjs):  --epalithefsi
// Το νέο πακέτο αντικαθιστά ΟΛΑ τα σχέδια του έργου, και η άδεια βγαίνει χωριστά από τις λεπτομέρειες: πριν γράψει διαβάζει το ζωντανό
// ευρετήριο και σταματά αν χάνεται σχέδιο για συνεργείο ή το φύλλο του. Ρητά, όταν αυτό είναι το ζητούμενο:  --afairesi-leptomereion
// Όταν χάνεται μόνο η έγκριση (ανάκληση, νέο C02 ή P04) προειδοποιεί και συνεχίζει: αλλιώς η σελίδα θα έμενε στο «ΕΓΚΡΙΘΗΚΕ».
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { aitiaArnisisKataskevis, KATASTASEIS_KATASKEVIS, katastasiKataskevis, sxedioGiaApotypoma } from '../public/leptomereies-koina.js';
import { KLEIDI_INDEX, ORIO_INDEX, ORIO_SVG, aitiaArnisisSvg, diastaseisSvg, elegxosIndex, metrisi, tisAdeias, tisKataskevis } from '../public/sxedia-koina.js';
import { INDEX_SXEDION, RIZA, arxeiaSxedion, fakelosSxedion, firebase, kyrio, mePrososrino } from './koina.mjs';

export const ORIO_SYNOLOU = 100_000_000;   // όλα τα σχέδια μαζί (bytes): το πρώτο ανέβασμα τα γράφει και τα διαβάζει όλα (Spark)
/** Ως τόσα φύλλα διαβάζονται ένα ένα· περισσότερα, με μία ανάγνωση όλου του έργου: κάθε κλήση του Firebase CLI κοστίζει την εκκίνησή του. */
export const ORIO_XEXORISTON = 3;
/** Μετά από τόσο, όλα τα φύλλα ξαναδιαβάζονται από τη βάση, κι ας μην άλλαξαν. */
export const ORIO_MNIMIS_MS = 7 * 24 * 60 * 60_000;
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

/**
 * Τι πρέπει να γίνει. zontano: το ευρετήριο της βάσης { sha, json } ή null· kleidia: τα κλειδιά της· mnimi: { id: sha } όσων έχουν ήδη
 * διαβαστεί πίσω και συγκριθεί. → { index: γράφεται το ευρετήριο;, grafontai, agnosta, svinontai }, λίστες id.
 * agnosta: η βάση λέει ότι έχει το ίδιο φύλλο, αλλά κανείς δεν το έχει επαληθεύσει· διαβάζονται πριν θεωρηθούν ίδια.
 */
export function sxedioAnevasmatos(dedomena, zontano, kleidia, mnimi = {}) {
  let stiVasi = new Map();
  try {   // ευρετήριο αλλοιωμένο ή που δεν διαβάζεται: δεν ξέρουμε τίποτα για τη βάση, άρα γράφονται όλα
    if (sha256(zontano.json) === zontano.sha) stiVasi = new Map(JSON.parse(zontano.json).sxedia.filter(s => s.arxeio).map(s => [s.id, s.sha256]));
  } catch { /* μένει κενό */ }
  const exei = new Set(kleidia), { [KLEIDI_INDEX]: index, ...fylla } = dedomena, grafontai = [], agnosta = [];
  for (const [id, { sha }] of Object.entries(fylla)) {
    if (stiVasi.get(id) !== sha || !exei.has(id)) grafontai.push(id);
    else if (mnimi[id] !== sha) agnosta.push(id);
  }
  return {
    index: !zontano || Object.keys(zontano).length !== 2 || zontano.sha !== index.sha || zontano.json !== index.json,
    grafontai, agnosta, svinontai: [...exei].filter(k => !Object.hasOwn(dedomena, k)),
  };
}

/** Η μνήμη των επαληθευμένων φύλλων σε αρχείο. Λείπει, είναι χαλασμένη ή παλιά → κενή, άρα διαβάζονται όλα. */
export function mnimiEpalithefsis(arxeio, tora = Date.now) {
  let ola_ms = tora(), fylla = {};
  try {
    const m = JSON.parse(readFileSync(arxeio, 'utf8')), ilikia = tora() - m.ola_ms;
    if (ilikia >= 0 && ilikia < ORIO_MNIMIS_MS && m.fylla && typeof m.fylla === 'object') ({ ola_ms, fylla } = m);
  } catch { /* πρώτη φορά */ }
  return {
    fylla,
    /** Προσθέτει όσα μόλις συγκρίθηκαν ίδια και κρατά μόνο όσα υπάρχουν ακόμη. Αποτυχία εγγραφής: θα ξαναδιαβαστούν την επόμενη φορά. */
    vale(ids, dedomena) {
      for (const id of ids) fylla[id] = dedomena[id].sha;
      for (const id of Object.keys(fylla)) if (!Object.hasOwn(dedomena, id)) delete fylla[id];
      try {
        mkdirSync(dirname(arxeio), { recursive: true });
        writeFileSync(`${arxeio}.neo`, JSON.stringify({ ola_ms, fylla }), 'utf8');
        renameSync(`${arxeio}.neo`, arxeio);
      } catch (e) { console.log(`⚠ η μνήμη επαλήθευσης δεν γράφτηκε (${e.message}): την επόμενη φορά θα ξαναδιαβαστούν όλα`); }
    },
  };
}

const diavaseVasi = (diadromi, ...epiloges) => mePrososrino(f => {
  const kato = join(f, 'kato.json');
  firebase(['database:get', diadromi, ...epiloges, '--output', kato]);
  return JSON.parse(readFileSync(kato, 'utf8'));
});
const diavaseIndex = ergo => diavaseVasi(`/sxedia/${ergo}/${KLEIDI_INDEX}`);
const diavaseKleidia = ergo => Object.keys(diavaseVasi(`/sxedia/${ergo}`, '--shallow') ?? {});
/** Τα φύλλα ids ολόκληρα. → { id: { sha, svg } | null } */
function diavaseFylla(ergo, ids) {
  const olo = ids.length > ORIO_XEXORISTON ? diavaseVasi(`/sxedia/${ergo}`) : null;
  return Object.fromEntries(ids.map(id => [id, ids.length > ORIO_XEXORISTON ? olo?.[id] ?? null : diavaseVasi(`/sxedia/${ergo}/${id}`)]));
}
const dialexe = (dedomena, ids) => Object.fromEntries(ids.map(id => [id, dedomena[id]]));

/** Ανεβάζει ό,τι διαφέρει και επαληθεύει. monoEpalithefsi: δεν γράφει τίποτα, και σφάλμα αν κάτι διαφέρει. → { grafontai, svinontai, index } */
function anevase(ergo, dedomena, zontano, { monoEpalithefsi = false } = {}) {
  const mnimi = mnimiEpalithefsis(join(RIZA, '.katastasi', 'sxedia_epalithefsi', `${ergo}.json`));
  const sx = sxedioAnevasmatos(dedomena, zontano, diavaseKleidia(ergo), mnimi.fylla);
  const xalasmena = diafores(dialexe(dedomena, sx.agnosta), diavaseFylla(ergo, sx.agnosta));
  mnimi.vale(sx.agnosta.filter(id => !xalasmena.includes(id)), dedomena);
  const grafontai = [...sx.grafontai, ...xalasmena], { svinontai, index } = sx;
  if (!index && !grafontai.length && !svinontai.length) return { grafontai, svinontai, index };
  if (monoEpalithefsi) throw new Error(`Η βάση δεν είναι ίδια με τα τοπικά αρχεία: ${[...(index ? ['ευρετήριο'] : []), ...grafontai, ...svinontai].join(', ')}`);

  console.log(`Ανέβασμα σχεδίων άδειας «${ergo}»: ${grafontai.length} με αλλαγή από ${Object.keys(dedomena).length - 1}${svinontai.length ? `, σβήνονται ${svinontai.length}` : ''}…`);
  mePrososrino(f => {
    const pano = join(f, 'pano.json');
    writeFileSync(pano, JSON.stringify({ ...dialexe(dedomena, [KLEIDI_INDEX, ...grafontai]), ...Object.fromEntries(svinontai.map(k => [k, null])) }), 'utf8');
    firebase(['database:update', `/sxedia/${ergo}`, pano, '--force']);   // μία εγγραφή με πολλές διαδρομές: ή όλες ή καμία
  });
  const kleidia = new Set(diavaseKleidia(ergo)), d = diafores(dialexe(dedomena, [KLEIDI_INDEX, ...grafontai]), { [KLEIDI_INDEX]: diavaseIndex(ergo), ...diavaseFylla(ergo, grafontai) });
  mnimi.vale(grafontai.filter(id => !d.includes(id)), dedomena);
  d.push(...Object.keys(dedomena).filter(k => !kleidia.has(k) && !d.includes(k)));
  const perissa = [...kleidia].filter(k => !Object.hasOwn(dedomena, k));
  if (perissa.length) d.push(`επιπλέον στη βάση: ${perissa.join(', ')}`);
  if (d.length) throw new Error(`Η βάση ΔΙΑΦΕΡΕΙ από τα τοπικά αρχεία: ${d.join(', ')}. Ξανατρέξε το ανέβασμα.`);
  return { grafontai, svinontai, index };
}

/** Σταματά αν από το ζωντανό ευρετήριο χάνεται κάτι· για έγκριση που δεν ισχύει πια μόνο προειδοποιεί. Ευρετήριο που δεν διαβάζεται: σταματά. */
function elegxosZontanou(ergo, zontano, sxedia) {
  if (zontano === null) return;   // πρώτο ανέβασμα του έργου
  let xamena, xorisEgkrisi = [];
  try { ({ xamena, xorisEgkrisi } = xamenaKataskevis(JSON.parse(zontano.json).sxedia, sxedia)); } catch (e) { xamena = [`το ζωντανό ευρετήριο δεν διαβάζεται (${e.message})`]; }
  if (xorisEgkrisi.length) console.log(`⚠ δεν είναι πια εγκεκριμένα για κατασκευή ${xorisEgkrisi.length}: ${xorisEgkrisi.join(' · ')}`);
  if (xamena.length) {
    throw new Error(`Δεν ανέβηκε τίποτα. Από τις «Λεπτομέρειες» θα χάνονταν ${xamena.length}: ${xamena.join(' · ')}. `
      + `Αν αυτό είναι το ζητούμενο: node scripts/sxedia.mjs ${ergo} --afairesi-leptomereion`);
  }
}

const EPILOGES = ['--elegxos', '--elegxos-vasis', '--epalithefsi', '--afairesi-leptomereion'];

function main([ergo, epilogi]) {
  if (epilogi && !EPILOGES.includes(epilogi)) throw new Error(`Άγνωστη επιλογή: ${epilogi}`);
  const monoElegxos = epilogi === '--elegxos' || epilogi === '--elegxos-vasis';
  const fakelos = fakelosSxedion(ergo);
  if (!fakelos) throw new Error(`Το έργο «${ergo}» δεν έχει "sxedia" στο config.json`);
  const { sxedia, dedomena, perissa } = etoimase(fakelos);
  const zontano = epilogi === '--elegxos' ? null : diavaseIndex(ergo);
  if (epilogi === '--elegxos-vasis' || !epilogi) elegxosZontanou(ergo, zontano, sxedia);
  const adeia = metrisi(tisAdeias(sxedia)).keimeno, lept = tisKataskevis(sxedia);
  const keimeno = lept.length ? `${adeia} · λεπτομέρειες: ${lept.filter(s => s.arxeio).length} με σχέδιο από ${lept.length}` : adeia;
  if (epilogi === '--epalithefsi') {
    anevase(ergo, dedomena, zontano, { monoEpalithefsi: true });
    console.log(`✓ Επαληθεύτηκαν τα σχέδια άδειας (${keimeno}): η βάση είναι ίδια με τα τοπικά αρχεία. Δεν γράφτηκε τίποτα.`);
    return;
  }
  const { grafontai, svinontai, index } = monoElegxos ? { grafontai: [], svinontai: [] } : anevase(ergo, dedomena, zontano);
  if (monoElegxos) {
    const d = diafores(dedomena, JSON.parse(JSON.stringify(dedomena)));
    if (d.length) throw new Error(`Η μετατροπή ΑΛΛΑΞΕ τα δεδομένα: ${d.join(', ')}`);
  }

  for (const s of sxedia) {
    if (!monoElegxos && s.arxeio && !grafontai.includes(s.id)) continue;   // μόνο όσα ανέβηκαν, και όσα λείπουν
    console.log(s.arxeio
      ? `  ${s.kodikos.padEnd(14)} ${(s.bytes / 1024).toFixed(1).padStart(9)} KB   -> sxedia/${ergo}/${s.id}   sha256 ${s.sha256.slice(0, 12)}`
      : `  ${s.kodikos.padEnd(14)} λείπει`);
  }
  if (perissa.length) console.log(`⚠ αρχεία που δεν είναι στο ${INDEX_SXEDION}, δεν ανεβαίνουν: ${perissa.join(', ')}`);
  const allages = [grafontai.length && `φύλλα ${grafontai.length}`, svinontai.length && `σβήστηκαν ${svinontai.length}`, index && 'ευρετήριο'].filter(Boolean)
    .map((x, i) => (i ? `, ${x}` : ` · γράφτηκαν: ${x}`)).join('');
  console.log(monoElegxos
    ? `✓ Έλεγχος εντάξει (${keimeno}), τα σχέδια μένουν ίδια. Δεν ανέβηκε τίποτα.`
    : `✓ ${allages ? 'Ανέβηκαν και επαληθεύτηκαν' : 'Δεν χρειάστηκε ανέβασμα, επαληθεύτηκαν'} τα σχέδια άδειας (${keimeno})${allages}: η βάση είναι ίδια με τα τοπικά αρχεία (${new Date().toLocaleString('el-GR')}).`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) kyrio(main);
