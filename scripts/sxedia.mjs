// Ανέβασμα των σχεδίων της άδειας και των λεπτομερειών για τα συνεργεία:  node scripts/sxedia.mjs <ergo>
// Μόνο έλεγχος, χωρίς καμία σύνδεση:  node scripts/sxedia.mjs <ergo> --elegxos
// Ο ίδιος έλεγχος και απέναντι στη βάση, χωρίς εγγραφή:  node scripts/sxedia.mjs <ergo> --elegxos-vasis
// Από τον φάκελο των σχεδίων ("sxedia" στο config.json): sxedia_index.json (σχήμα: public/sxedia-koina.js) και τα .svg του.
//   /sxedia/<έργο>/index = { sha: <sha256 του κειμένου>, json: <το ευρετήριο ως κείμενο> }
//   /sxedia/<έργο>/gz_<αρχή του sha256> = { sha: <sha256 του αρχείου>, svg: <gzip σε base64> }   (όσα δεν είναι «leipei», public/fyllo_vasis.js)
// Το sha256 και το μέγεθος κάθε αρχείου πρέπει να είναι αυτά του ευρετηρίου. SVG με script ή εξωτερικές αναφορές δεν ανεβαίνει.
// Τρία βήματα, ώστε η σελίδα να βλέπει ή ολόκληρο το παλιό ευρετήριο ή ολόκληρο το νέο (ADR-0040):
//   1. τα φύλλα που λείπουν από τη βάση, σε παρτίδες· κάθε παρτίδα διαβάζεται πίσω και συγκρίνεται πριν από την επόμενη
//   2. το ευρετήριο, που διαβάζεται πίσω
//   3. σβήνονται όσα κλειδιά δεν τα θέλει το νέο ευρετήριο, και η λίστα των κλειδιών πρέπει να είναι ακριβώς τα τοπικά
// Ανέβασμα που κόπηκε συνεχίζει από την πρώτη παρτίδα που λείπει. Όταν το τρέχει το sygxronismos.mjs, σταματά μόνο του πριν από το
// όριο χρόνου («συνεχίζεται, 6 από 13 παρτίδες», synexeia.mjs), και ο επόμενος γύρος πιάνει από εκεί.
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
import { gunzipSync, gzipSync } from 'node:zlib';
import { einaiKleidiFyllou, kleidiFyllou } from '../public/fyllo_vasis.js';
import { aitiaArnisisKataskevis, KATASTASEIS_KATASKEVIS, katastasiKataskevis, sxedioGiaApotypoma } from '../public/leptomereies-koina.js';
import { KLEIDI_INDEX, ORIO_INDEX, ORIO_SVG, aitiaArnisisSvg, diastaseisSvg, elegxosIndex, metrisi, tisAdeias, tisKataskevis } from '../public/sxedia-koina.js';
import { INDEX_SXEDION, RIZA, arxeiaSxedion, fakelosSxedion, firebase, kyrio, mePrososrino } from './koina.mjs';
import { KODIKOS_SYNEXEIAS, synexizetai, xronometro } from './synexeia.mjs';

/**
 * Όλα τα φύλλα μαζί, όπως μένουν στη βάση (gzip σε base64, bytes). Το Spark δίνει 1 GB αποθήκευση και 10 GB λήψεις τον μήνα, για όλα τα έργα
 * και τα μοντέλα μαζί (firebase.google.com/pricing). Αλλαγή όλων των φύλλων κρατά για λίγο παλιά και νέα: 200 MB, το 1/5 της αποθήκευσης.
 * Πλήρης αλλαγή κάθε μέρα διαβάζει πίσω 3 GB τον μήνα, το 1/3 των λήψεων.
 */
export const ORIO_SYNOLOU = 100_000_000;
/** Μέγεθος παρτίδας (bytes). Ανέβασμα 32 MB κόπηκε στο όριο των 4' κάθε κλήσης, άρα η γραμμή δίνει λιγότερο από 133 KB/s· 4 MB με τη μισή ταχύτητα θέλουν 1'. */
export const ORIO_PARTIDAS = 4_000_000;
/** Ως τόσα φύλλα διαβάζονται ένα ένα· περισσότερα, με μία ανάγνωση από το πρώτο ως το τελευταίο κλειδί: κάθε κλήση του Firebase CLI κοστίζει την εκκίνησή του. */
export const ORIO_XEXORISTON = 3;
/** Οι μικρές κλήσεις μετά την τελευταία παρτίδα: ευρετήριο και κλειδιά ξανά, νέο ευρετήριο και ανάγνωσή του, διαγραφή και κλειδιά. */
const KLISEIS_TELOUS = 6;
/** Μετά από τόσο, όλα τα φύλλα ξαναδιαβάζονται από τη βάση, κι ας μην άλλαξαν. */
export const ORIO_MNIMIS_MS = 7 * 24 * 60 * 60_000;
const sha256 = b => createHash('sha256').update(b).digest('hex');

/** Τα bytes ως κείμενο UTF-8, αυτούσια (και το BOM), ώστε το sha256 του κειμένου στη σελίδα να είναι του αρχείου. */
function keimenoUtf8(bytes, arxeio) {
  try { return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes); } catch { throw new Error(`${arxeio}: δεν είναι κείμενο UTF-8`); }
}

/** Η εγγραφή της βάσης είναι ακέραιο το φύλλο με αυτό το sha256; Κρίνει το περιεχόμενο: άλλη έκδοση του zlib δίνει άλλα bytes για το ίδιο SVG. */
export function akeraioFyllo(t, sha) {
  if (!t || Object.keys(t).length !== 2 || t.sha !== sha || typeof t.svg !== 'string') return false;
  try { return sha256(gunzipSync(Buffer.from(t.svg, 'base64'))) === sha; } catch { return false; }
}

/** Διαβάζει και ελέγχει τον φάκελο. → { sxedia, dedomena: { index: {sha, json}, <κλειδί φύλλου>: {sha, svg} }, perissa, synolo: bytes στη βάση }. Σφάλμα σε κάθε ασυμφωνία, με όλα τα λάθη μαζί. */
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
    if (einaiKleidiFyllou(s.id)) lathi.push(`σχέδιο «${s.id}»: το id έχει τη μορφή κλειδιού φύλλου`);
    if (!s.arxeio) continue;
    // το όνομα συγκρίνεται με τη λίστα του φακέλου: πεζά / κεφαλαία μετρούν και στα Windows
    if (!arxeia.has(s.arxeio)) { lathi.push(`${s.arxeio}: λείπει από τον φάκελο (σχέδιο «${s.id}»)`); continue; }
    perissa.delete(s.arxeio);
    const bytes = readFileSync(join(fakelos, s.arxeio));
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
    const kleidi = kleidiFyllou(sha);   // δύο σχέδια με ίδιο SVG: μία εγγραφή
    if (Object.hasOwn(dedomena, kleidi)) continue;
    dedomena[kleidi] = { sha, svg: gzipSync(bytes, { level: 9 }).toString('base64') };
    synolo += dedomena[kleidi].svg.length;
  }
  if (synolo > orioSynolou) lathi.push(`όλα τα σχέδια μαζί, συμπιεσμένα: ${synolo} bytes, πάνω από το όριο ${orioSynolou}`);
  if (lathi.length) throw new Error(`σχέδια άδειας: ${lathi.join(' · ')}`);
  return { sxedia, dedomena, perissa: [...perissa], synolo };
}

/** Συγκρίνει ό,τι διαβάστηκε πίσω με τα τοπικά. Επιστρέφει λίστα διαφορών. */
export function diafores(dedomena, piso) {
  const idio = (k, t, p) => (k === KLEIDI_INDEX ? !!p && Object.keys(p).length === 2 && p.sha === t.sha && p.json === t.json : akeraioFyllo(p, t.sha));
  const d = Object.entries(dedomena).filter(([k, t]) => !idio(k, t, piso?.[k])).map(([k]) => k);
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
 * Τι πρέπει να γίνει. zontano: το ευρετήριο της βάσης { sha, json } ή null· kleidia: τα κλειδιά της· mnimi: { κλειδί: sha } όσων έχουν ήδη
 * διαβαστεί πίσω και συγκριθεί. → { index: γράφεται το ευρετήριο;, grafontai, agnosta, svinontai }, λίστες κλειδιών.
 * agnosta: το κλειδί υπάρχει, αλλά κανείς δεν έχει επαληθεύσει τι έχει μέσα (και ό,τι άφησε ανέβασμα που κόπηκε)· διαβάζονται πριν θεωρηθούν ίδια.
 */
export function sxedioAnevasmatos(dedomena, zontano, kleidia, mnimi = {}) {
  const exei = new Set(kleidia), { [KLEIDI_INDEX]: index, ...fylla } = dedomena, ola = Object.keys(fylla).sort();
  return {
    index: diafores({ [KLEIDI_INDEX]: index }, { [KLEIDI_INDEX]: zontano }).length > 0,
    grafontai: ola.filter(k => !exei.has(k)), agnosta: ola.filter(k => exei.has(k) && mnimi[k] !== fylla[k].sha),
    svinontai: [...exei].filter(k => !Object.hasOwn(dedomena, k)),
  };
}

/** Κλειδιά φύλλων, με τη σειρά τους, σε παρτίδες έως orio bytes. Φύλλο μεγαλύτερο από το όριο πάει μόνο του. */
export function partides(kleidia, dedomena, orio = ORIO_PARTIDAS) {
  const r = [];
  let megethos = Infinity;
  for (const k of [...kleidia].sort()) {
    const n = dedomena[k].svg.length;
    if (megethos + n > orio) { r.push([]); megethos = 0; }
    r.at(-1).push(k);
    megethos += n;
  }
  return r;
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
    /** Προσθέτει όσα μόλις συγκρίθηκαν ίδια και κρατά μόνο όσα υπάρχουν ακόμη. → γράφτηκε; Αποτυχία: θα ξαναδιαβαστούν την επόμενη φορά. */
    vale(ids, dedomena) {
      for (const id of ids) fylla[id] = dedomena[id].sha;
      for (const id of Object.keys(fylla)) if (!Object.hasOwn(dedomena, id)) delete fylla[id];
      try {
        mkdirSync(dirname(arxeio), { recursive: true });
        writeFileSync(`${arxeio}.neo`, JSON.stringify({ ola_ms, fylla }), 'utf8');
        renameSync(`${arxeio}.neo`, arxeio);
        return true;
      } catch (e) { console.log(`⚠ η μνήμη επαλήθευσης δεν γράφτηκε (${e.message}): την επόμενη φορά θα ξαναδιαβαστούν όλα`); return false; }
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
/** Μια παρτίδα φύλλων όπως είναι στη βάση. → { κλειδί: { sha, svg } | null } */
function diavaseFylla(ergo, kleidia) {
  const mazi = kleidia.length > ORIO_XEXORISTON
    ? diavaseVasi(`/sxedia/${ergo}`, '--order-by-key', '--start-at', kleidia[0], '--end-at', kleidia.at(-1)) ?? {} : null;
  return Object.fromEntries(kleidia.map(k => [k, mazi ? mazi[k] ?? null : diavaseVasi(`/sxedia/${ergo}/${k}`)]));
}
const dialexe = (dedomena, kleidia) => Object.fromEntries(kleidia.map(k => [k, dedomena[k]]));
const grapse = (ergo, timi) => mePrososrino(f => {
  const pano = join(f, 'pano.json');
  writeFileSync(pano, JSON.stringify(timi), 'utf8');
  firebase(['database:update', `/sxedia/${ergo}`, pano, '--force']);
});
const DIAFEREI = ti => new Error(`Η βάση ΔΙΑΦΕΡΕΙ από τα τοπικά αρχεία: ${ti.join(', ')}. Ξανατρέξε το ανέβασμα.`);

/** Ανεβάζει ό,τι λείπει και επαληθεύει. monoEpalithefsi: δεν γράφει τίποτα, και σφάλμα αν κάτι διαφέρει. → { grafontai, svinontai, index }
 *  Όταν δεν φτάνει ο χρόνος για άλλη μία παρτίδα, πετά synexizetai· μόνο αν προχώρησε κάτι σε αυτό το τρέξιμο, αλλιώς θα γύριζε για πάντα. */
function anevase(ergo, sxedia, dedomena, zontano, { monoEpalithefsi = false } = {}) {
  const mnimi = mnimiEpalithefsis(join(RIZA, '.katastasi', 'sxedia_epalithefsi', `${ergo}.json`));
  const onoma = k => sxedia.filter(s => s.arxeio && kleidiFyllou(s.sha256) === k).map(s => s.id).join(' = ') || k;
  const xronos = xronometro();
  let proxorise = false;
  /** Διαβάζει μια παρτίδα και θυμάται όσα είναι σωστά. → όσα διαφέρουν */
  const elegxe = kleidia => {
    const d = diafores(dialexe(dedomena, kleidia), diavaseFylla(ergo, kleidia));
    if (mnimi.vale(kleidia.filter(k => !d.includes(k)), dedomena) && d.length < kleidia.length) proxorise = true;
    return d;
  };
  const sx = sxedioAnevasmatos(dedomena, zontano, xronos.metra('mikri', () => diavaseKleidia(ergo)), mnimi.fylla), { svinontai, index } = sx;
  const grafontai = [...sx.grafontai], agnostes = partides(sx.agnosta, dedomena);
  for (const [i, dosi] of agnostes.entries()) {
    if (!monoEpalithefsi && proxorise && !xronos.xoraei(xronos.argoteri.anagnosi)) throw synexizetai(`επαληθεύτηκαν ${i} από ${agnostes.length} παρτίδες`);
    grafontai.push(...xronos.metra('anagnosi', () => elegxe(dosi)));
  }
  if (!index && !grafontai.length && !svinontai.length) return { grafontai, svinontai, index };
  if (monoEpalithefsi) throw new Error(`Η βάση δεν είναι ίδια με τα τοπικά αρχεία: ${[...(index ? ['ευρετήριο'] : []), ...grafontai.map(onoma), ...svinontai].join(', ')}`);

  const fylla = Object.keys(dedomena).length - 1, doseis = partides(grafontai, dedomena);
  console.log(`Ανέβασμα σχεδίων άδειας «${ergo}»: ${grafontai.length} φύλλα από ${fylla}${doseis.length ? ` σε ${doseis.length} παρτίδες` : ''}${svinontai.length ? `, σβήνονται ${svinontai.length} κλειδιά` : ''}…`);
  // 1. τα φύλλα. Το ευρετήριο της βάσης δεν τα ξέρει ακόμη: η σελίδα μένει στα προηγούμενα
  for (const [i, dosi] of doseis.entries()) {
    // πριν από την πρώτη εγγραφή δεν ξέρουμε πόσο κρατά· γράψιμο και ανάγνωση μαζί, περίπου τρεις αναγνώσεις
    if (proxorise && !xronos.xoraei(xronos.argoteri.eggrafi ?? 3 * xronos.argoteri.anagnosi)) throw synexizetai(`${i} από ${doseis.length} παρτίδες`);
    const d = xronos.metra('eggrafi', () => { grapse(ergo, dialexe(dedomena, dosi)); return elegxe(dosi); });
    proxorise = true;   // τα φύλλα είναι στη βάση, ό,τι κι αν έγινε με τη μνήμη
    if (d.length) throw DIAFEREI(d.map(onoma));
    console.log(`  παρτίδα ${i + 1} από ${doseis.length}: ${dosi.length} φύλλα`);
  }
  if (proxorise && !xronos.xoraei(KLISEIS_TELOUS * xronos.argoteri.mikri)) throw synexizetai(`${doseis.length ? `${doseis.length} από ${doseis.length}` : `επαληθεύτηκαν ${agnostes.length} από ${agnostes.length}`} παρτίδες, μένει το ευρετήριο`);
  // 2. το ευρετήριο. Οι παρτίδες πήραν λεπτά: αν στο μεταξύ έγραψε άλλος, ό,τι έκριναν οι φύλακες δεν ισχύει πια
  if (doseis.length) {
    const tora = diavaseIndex(ergo), exei = new Set(diavaseKleidia(ergo)), leipoun = Object.keys(dedomena).filter(k => k !== KLEIDI_INDEX && !exei.has(k));
    if (JSON.stringify([tora?.sha, tora?.json]) !== JSON.stringify([zontano?.sha, zontano?.json])) throw new Error('Το ευρετήριο της βάσης άλλαξε όσο ανέβαιναν τα φύλλα: το έγραψε άλλο ανέβασμα. Το ευρετήριο δεν γράφτηκε. Ξανατρέξε το ανέβασμα.');
    if (leipoun.length) throw DIAFEREI(leipoun.map(onoma));
  }
  if (index) {
    grapse(ergo, dialexe(dedomena, [KLEIDI_INDEX]));
    if (diafores(dialexe(dedomena, [KLEIDI_INDEX]), { [KLEIDI_INDEX]: diavaseIndex(ergo) }).length) throw DIAFEREI(['ευρετήριο']);
  }
  // 3. όσα δεν τα θέλει πια κανείς: παλιές εκδόσεις και η παλιά μορφή
  if (svinontai.length) {
    grapse(ergo, Object.fromEntries(svinontai.map(k => [k, null])));
    const menoun = new Set(diavaseKleidia(ergo)), d = Object.keys(dedomena).filter(k => !menoun.has(k)).map(onoma), perissa = [...menoun].filter(k => !Object.hasOwn(dedomena, k));
    if (perissa.length) d.push(`επιπλέον στη βάση: ${perissa.join(', ')}`);
    if (d.length) throw DIAFEREI(d);
  }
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
  const { sxedia, dedomena, perissa, synolo } = etoimase(fakelos);
  const zontano = epilogi === '--elegxos' ? null : diavaseIndex(ergo);
  if (epilogi === '--elegxos-vasis' || !epilogi) elegxosZontanou(ergo, zontano, sxedia);
  const adeia = metrisi(tisAdeias(sxedia)).keimeno, lept = tisKataskevis(sxedia);
  const keimeno = lept.length ? `${adeia} · λεπτομέρειες: ${lept.filter(s => s.arxeio).length} με σχέδιο από ${lept.length}` : adeia;
  if (epilogi === '--epalithefsi') {
    anevase(ergo, sxedia, dedomena, zontano, { monoEpalithefsi: true });
    console.log(`✓ Επαληθεύτηκαν τα σχέδια άδειας (${keimeno}): η βάση είναι ίδια με τα τοπικά αρχεία. Δεν γράφτηκε τίποτα.`);
    return;
  }
  const { grafontai, svinontai, index } = monoElegxos ? { grafontai: [], svinontai: [] } : anevase(ergo, sxedia, dedomena, zontano);
  if (monoElegxos) {
    const d = diafores(dedomena, JSON.parse(JSON.stringify(dedomena)));
    if (d.length) throw new Error(`Η μετατροπή ΑΛΛΑΞΕ τα δεδομένα: ${d.join(', ')}`);
  }

  for (const s of sxedia) {
    if (!monoElegxos && s.arxeio && !grafontai.includes(kleidiFyllou(s.sha256))) continue;   // μόνο όσα ανέβηκαν, και όσα λείπουν
    console.log(s.arxeio
      ? `  ${s.kodikos.padEnd(14)} ${(s.bytes / 1024).toFixed(1).padStart(9)} KB   -> sxedia/${ergo}/${kleidiFyllou(s.sha256).slice(0, 15)}…   ${s.id}`
      : `  ${s.kodikos.padEnd(14)} λείπει`);
  }
  if (perissa.length) console.log(`⚠ αρχεία που δεν είναι στο ${INDEX_SXEDION}, δεν ανεβαίνουν: ${perissa.join(', ')}`);
  const allages = [grafontai.length && `φύλλα ${grafontai.length}`, svinontai.length && `σβήστηκαν ${svinontai.length} κλειδιά`, index && 'ευρετήριο'].filter(Boolean)
    .map((x, i) => (i ? `, ${x}` : ` · γράφτηκαν: ${x}`)).join('');
  console.log(monoElegxos
    ? `✓ Έλεγχος εντάξει (${keimeno}), τα σχέδια μένουν ίδια, ${(synolo / 1e6).toFixed(1)} MB συμπιεσμένα από όριο ${ORIO_SYNOLOU / 1e6}. Δεν ανέβηκε τίποτα.`
    : `✓ ${allages ? 'Ανέβηκαν και επαληθεύτηκαν' : 'Δεν χρειάστηκε ανέβασμα, επαληθεύτηκαν'} τα σχέδια άδειας (${keimeno})${allages}: η βάση είναι ίδια με τα τοπικά αρχεία (${new Date().toLocaleString('el-GR')}).`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) kyrio(o => {
  try { main(o); } catch (e) {
    if (!e.synexizetai) throw e;
    console.log(e.message);
    process.exitCode = KODIKOS_SYNEXEIAS;
  }
});
