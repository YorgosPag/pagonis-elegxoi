// Πρόχειρο 3D (ADR-0044): από τον φάκελο προχείρων σε μία εγγραφή της βάσης. Εδώ είναι τα φράγματα και η σειρά των βημάτων, χωρίς CLI:
// η βάση και η εντολή του pagonis-bim έρχονται ως συναρτήσεις.
//
// Ο φάκελος προχείρων έχει τα νέα IFC και, γραμμένο ΤΕΛΕΥΤΑΙΟ, το etoimo.json:
//   { "etoimo": true, "ktiria": [ { "ktirio": "Α", "arxeio": "neo_A.ifc", "sha256": "…", "zontano": "<διαδρομή του IFC της ζωντανής έκδοσης>", "pyli": "pyli_A.json" } ] }
// "pyli": η αναφορά της πύλης επικαλύψεων (πρόχειρη βαθμίδα) για αυτό το IFC, με βάση το ζωντανό.
// Κτίριο που δεν άλλαξε λείπει από τη λίστα.
import { createHash } from 'node:crypto';
import { createReadStream, existsSync, readFileSync } from 'node:fs';
import { basename, isAbsolute, join, resolve, win32 } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { KOMMATIA, XARTIS, diavaseXarti } from '../public/gz_vasis.js';
import { EKDOSI_PROXEIROU, KLEIDI_PAKETOU, KLEIDI_PROXEIROU, idiaVasi, shaZontanis } from '../public/proxeiro_sxima.js';
import { anoixeKommati, kommati } from './diafora_montelou.mjs';
import { synexizetai } from './synexeia.mjs';

export const ARXEIO_ETOIMO = 'etoimo.json';
const ARXEIO_PAKETOU = 'paketo.json';
/** Προεπιλογές που αλλάζουν από το "proxeiro" του config.json. Σχεδιαστικές τιμές, χωρίς εξωτερική πηγή. */
export const PARAMETROI_PROXEIROU = Object.freeze({
  orio_efygan: 300,   // πόσα στοιχεία επιτρέπεται να λείπουν ανά κτίριο: περισσότερα σημαίνουν μάλλον λάθος αρχείο
  orio_mb: 8,         // όλο το πρόχειρο στη βάση. Μια συνηθισμένη διόρθωση είναι κάτω από 1 MB
  orio_paketou_s: 240,   // δευτερόλεπτα για το paketo-allagon. Κτίριο με 2.247 αλλαγές θέλει 51 ως 75 σε ήσυχο υπολογιστή· το script έχει 300 στον γύρο
});
const SHA256 = /^[0-9a-f]{64}$/, KODIKOS_ORIOU = 3;
const hash = b => createHash('sha256').update(b).digest('hex');

/** Φράγμα που δεν πέρασε: δεν ανεβαίνει, και δεν έχει νόημα νέα δοκιμή με τα ίδια αρχεία. */
export class Fragma extends Error {}

export async function shaArxeiou(p) {
  const h = createHash('sha256');
  await pipeline(createReadStream(p), h);
  return h.digest('hex');
}

/** Το "proxeiro" ενός έργου στο config.json → ρυθμίσεις, ή null όταν λείπει ή είναι κλειστό ("energo" διαφορετικό από true). */
export function rythmiseisProxeirou(r, glbKlasi = null, { kleisto = false } = {}) {
  if (r == null) return null;
  if (typeof r !== 'object' || Array.isArray(r)) throw new Error('το "proxeiro" του config.json δεν είναι αντικείμενο');
  if (r.energo !== true && !kleisto) return null;
  const t = { fakelos: r.fakelos, python: r.python ?? glbKlasi?.python, pagonis_bim: r.pagonis_bim ?? glbKlasi?.pagonis_bim, ...PARAMETROI_PROXEIROU };
  for (const k of ['fakelos', 'python', 'pagonis_bim']) if (typeof t[k] !== 'string' || !(isAbsolute(t[k]) || win32.isAbsolute(t[k]))) throw new Error(`το "proxeiro.${k}" του config.json δεν είναι πλήρης διαδρομή`);
  for (const k of Object.keys(PARAMETROI_PROXEIROU)) {
    if (r[k] === undefined) continue;
    if (!Number.isFinite(r[k]) || r[k] < 0) throw new Error(`το "proxeiro.${k}" του config.json δεν είναι αριθμός από 0 και πάνω`);
    t[k] = r[k];
  }
  // όριο που αλλάζει χωρίς λόγο κρύβει πρόβλημα ταχύτητας
  if (r.orio_paketou_s !== undefined && !(typeof r.orio_paketou_logos === 'string' && r.orio_paketou_logos.trim())) throw new Error('το "proxeiro.orio_paketou_s" του config.json θέλει και "orio_paketou_logos": γιατί αυτό το όριο');
  return t;
}

/** Το etoimo.json → τα κτίρια με πλήρεις διαδρομές, ή null όταν λείπει ή δεν λέει «έτοιμο». */
export function diavaseEtoimo(fakelos) {
  const p = join(fakelos, ARXEIO_ETOIMO);
  if (!existsSync(p)) return null;
  const d = JSON.parse(readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));
  if (d?.etoimo !== true) return null;
  if (!Array.isArray(d.ktiria) || !d.ktiria.length) throw new Fragma(`${ARXEIO_ETOIMO}: δεν έχει κτίρια`);
  if (new Set(d.ktiria.map(k => k?.ktirio)).size !== d.ktiria.length) throw new Fragma(`${ARXEIO_ETOIMO}: ίδιο κτίριο δύο φορές`);
  return d.ktiria.map(k => {
    if (typeof k?.ktirio !== 'string' || !k.ktirio || !SHA256.test(k.sha256) || typeof k.arxeio !== 'string' || typeof k.zontano !== 'string') throw new Fragma(`${ARXEIO_ETOIMO}: κάθε κτίριο θέλει ktirio, arxeio, sha256 και zontano`);
    if (basename(k.arxeio) !== k.arxeio || win32.basename(k.arxeio) !== k.arxeio) throw new Fragma(`${ARXEIO_ETOIMO}: το «${k.arxeio}» δεν είναι όνομα αρχείου του ίδιου φακέλου`);
    if (typeof k.pyli !== 'string' || !k.pyli) throw new Fragma(`κτίριο ${k.ktirio}: το ${ARXEIO_ETOIMO} δεν γράφει την αναφορά της πύλης επικαλύψεων (pyli)`);
    return { ktirio: k.ktirio, sha256: k.sha256, neo: join(fakelos, k.arxeio), zontano: resolve(fakelos, k.zontano), pyli: resolve(fakelos, k.pyli) };
  });
}

/** Από ποια IFC βγήκε το μοντέλο που δείχνει ΤΩΡΑ η βάση → {κτίριο: sha256}. */
async function zontaniVasis(b) {
  const thesi = diavaseXarti(await b.diavaseMazi(XARTIS))?.kleidia?.pigi?.p;
  const sha = thesi ? shaZontanis(JSON.parse(anoixeKommati(await b.diavaseMazi(`${KOMMATIA}/${thesi}`)).periexomeno)) : null;
  if (!sha) throw new Fragma('το ζωντανό μοντέλο δεν λέει από ποια IFC βγήκε');
  return sha;
}

/** Η πύλη πέρασε, για αυτό ακριβώς το νέο IFC και με βάση αυτό ακριβώς το ζωντανό. */
function elegxosPylis({ ktirio, pyli, sha256, shaZontanou }) {
  const lathos = t => new Fragma(`κτίριο ${ktirio}: ${t}`);
  if (!existsSync(pyli)) throw lathos(`λείπει η αναφορά της πύλης επικαλύψεων ${basename(pyli)}`);
  let d;
  try { d = JSON.parse(readFileSync(pyli, 'utf8')); } catch { throw lathos(`η αναφορά ${basename(pyli)} δεν διαβάζεται`); }
  if (d?.vathmida !== 'procheiri') throw lathos(`το ${basename(pyli)} δεν είναι αναφορά της πύλης στην πρόχειρη βαθμίδα`);
  if (d.sha256_ifc !== sha256) throw lathos(`η αναφορά ${basename(pyli)} είναι για άλλο IFC`);
  if (d.vasi?.sha256_ifc !== shaZontanou) throw lathos(`η αναφορά ${basename(pyli)} δεν συγκρίθηκε με τη ζωντανή έκδοση`);
  if (d.perna !== true) throw lathos(`η πύλη επικαλύψεων δεν το περνά, νέα λάθη ${d.synolo?.stamatoun ?? 'άγνωστο πόσα'}`);
}

/** Τα sha256 των IFC στον δίσκο: το νέο όπως το δηλώνει το etoimo.json, το ζωντανό όπως είναι. */
async function shaKtirion(ktiria) {
  for (const k of ktiria) {
    if (!existsSync(k.neo)) throw new Fragma(`κτίριο ${k.ktirio}: λείπει το νέο IFC ${basename(k.neo)}`);
    if (!existsSync(k.zontano)) throw new Fragma(`κτίριο ${k.ktirio}: λείπει το IFC της ζωντανής έκδοσης ${basename(k.zontano)}`);
  }
  return Promise.all(ktiria.map(async k => {
    const [neo, zontano] = await Promise.all([shaArxeiou(k.neo), shaArxeiou(k.zontano)]);
    if (neo !== k.sha256) throw new Fragma(`κτίριο ${k.ktirio}: το ${basename(k.neo)} έχει άλλο sha256 από το ${ARXEIO_ETOIMO}`);
    elegxosPylis({ ...k, shaZontanou: zontano });
    return { ...k, shaZontanou: zontano };
  }));
}

/** Περιμένει ΟΛΕΣ τις δουλειές, και μετά πετά το πρώτο σφάλμα με τη σειρά τους: καμία δεν μένει να τρέχει πίσω από αποτυχία. */
async function oles(douleies) {
  const r = await Promise.allSettled(douleies), lathos = r.find(x => x.status === 'rejected');
  if (lathos) throw lathos.reason;
  return r.map(x => x.value);
}

/** Ο φάκελος που έβγαλε το paketo-allagon → η εγγραφή της βάσης, ή null όταν δεν άλλαξε τίποτα. */
export function eggrafiProxeirou(fakelos, { vasi, neo, onomata, orioMb, ora = new Date().toISOString() }) {
  const bytes = readFileSync(join(fakelos, ARXEIO_PAKETOU)), d = JSON.parse(bytes), synopsi = { nea: 0, efygan: 0, allaxan: 0 };
  for (const k of d.ktiria) for (const x of Object.keys(synopsi)) synopsi[x] += k.synopsi[x];
  if (!Object.values(synopsi).some(Boolean)) return null;
  const kommatia = {}, k = {};
  const vale = (kleidi, periexomeno, json) => { const s = hash(periexomeno); kommatia[kleidi] = s; k[`k_${kleidi}`] = kommati({ s, periexomeno, json }); };
  vale(KLEIDI_PAKETOU, bytes, true);
  for (const o of d.ktiria.flatMap(x => x.orofoi)) {
    const glb = readFileSync(join(fakelos, o.arxeio));
    if (hash(glb) !== o.sha256) throw new Error(`${o.arxeio}: άλλο sha256 από το ${ARXEIO_PAKETOU}`);
    vale(o.arxeio.replace(/\.glb$/, ''), glb, false);
  }
  const megethos = Object.values(k).reduce((n, t) => n + Buffer.byteLength(t), 0);
  if (megethos > orioMb * 1e6) throw new Fragma(`το πρόχειρο είναι ${(megethos / 1e6).toFixed(1)} MB, όριο ${orioMb} MB`);
  const info = { v: EKDOSI_PROXEIROU, id: hash(JSON.stringify([vasi, neo, kommatia])).slice(0, 12), ora, vasi, neo, synopsi, onomata, kommatia };
  return { eggrafi: { info: JSON.stringify(info), k }, synopsi, megethos };
}

/**
 * Όλα τα βήματα. b: η βάση του έργου. paketo({ktiria: [{onoma, zontano, neo}], exodos}) → {status, minima, synexizetai}: τρέχει το paketo-allagon.
 * Η ανάγνωση της βάσης και το πακέτο δεν εξαρτώνται μεταξύ τους και τρέχουν μαζί. Τα φράγματα κρίνονται όλα πριν γραφτεί οτιδήποτε.
 * simeiose(βήμα, ms): ο χρόνος κάθε βήματος. Τα δύο που τρέχουν μαζί δεν προστίθενται.
 * → {katastasi: 'kanena' | 'idio' | 'keno' | 'anevike', …}. Fragma = δεν ανεβαίνει, μένει ό,τι φαινόταν. Σφάλμα με `synexizetai` = κόπηκε από το όριο χρόνου και συνεχίζει.
 */
export async function anevaseProxeiro(r, b, { exodos, paketo, simeiose = () => {} }) {
  const lista = diavaseEtoimo(r.fakelos);
  if (!lista) return { katastasi: 'kanena' };
  const metra = async (vima, fn) => { const apo = performance.now(); try { return await fn(); } finally { simeiose(vima, performance.now() - apo); } };
  const svise = () => {
    b.enimerose({ [KLEIDI_PROXEIROU]: null });
    if (b.diavase(`${KLEIDI_PROXEIROU}/info`) !== null) throw new Error('το παλιό πρόχειρο είναι ακόμη στη βάση');
  };
  // στο όνομα αρχείου μπαίνουν μόνο λατινικά: K1, K2 με τη σειρά του etoimo.json
  const onomata = Object.fromEntries(lista.map((k, i) => [k.ktirio, `K${i + 1}`]));

  const anagnosi = metra('ανάγνωση της ζωντανής έκδοσης', () => oles([zontaniVasis(b), b.diavaseMazi(`${KLEIDI_PROXEIROU}/info`)]));
  const ektelesi = metra('sha256 των IFC', () => shaKtirion(lista)).then(async ktiria => {
    const p = await metra('πακέτο αλλαγών (μαζί με την ανάγνωση)', () => paketo({ exodos, ktiria: ktiria.map(k => ({ onoma: onomata[k.ktirio], zontano: k.zontano, neo: k.neo })) }));
    return { ktiria, p };
  });
  ektelesi.catch(() => {});   // κρίνεται πιο κάτω, μετά την ανάγνωση
  let vasi, palio;
  try { const [v, info] = await anagnosi; vasi = v; palio = JSON.parse(info ?? 'null'); } catch (e) { await ektelesi.catch(() => {}); throw e; }
  const neo = { ...vasi, ...Object.fromEntries(lista.map(k => [k.ktirio, k.sha256])) };
  const [apotelesma] = await Promise.allSettled([ektelesi]);
  // βγήκε από άλλη ζωντανή έκδοση: η σελίδα δεν το δείχνει ήδη
  if (palio && !idiaVasi(palio.vasi, vasi)) { svise(); palio = null; }
  if (idiaVasi(neo, vasi)) { if (palio) svise(); return { katastasi: 'keno' }; }   // το πρόχειρο έγινε η πλήρης έκδοση

  if (apotelesma.status === 'rejected') throw apotelesma.reason;
  const { ktiria, p } = apotelesma.value;
  for (const k of ktiria) {
    if (!vasi[k.ktirio]) throw new Fragma(`το κτίριο ${k.ktirio} δεν υπάρχει στο ζωντανό μοντέλο`);
    if (vasi[k.ktirio] !== k.shaZontanou) throw new Fragma(`κτίριο ${k.ktirio}: το ${basename(k.zontano)} δεν είναι το IFC της ζωντανής έκδοσης`);
  }
  if (p.status === KODIKOS_ORIOU) throw new Fragma(p.minima);
  if (p.synexizetai) throw synexizetai(p.minima);
  if (p.status !== 0) throw new Error(`paketo-allagon: ${p.minima}`);

  const e = eggrafiProxeirou(exodos, { vasi, neo, onomata, orioMb: r.orio_mb });
  if (!e) { if (palio) svise(); return { katastasi: 'keno' }; }
  // ίδιο = ίδια IFC ΚΑΙ ίδιο περιεχόμενο (sha256 κάθε κομματιού): με τα ίδια IFC, νεότερο pagonis-bim μπορεί να βγάλει άλλο πακέτο
  if (palio?.v === EKDOSI_PROXEIROU && palio.id === JSON.parse(e.eggrafi.info).id) return { katastasi: 'idio', synopsi: palio.synopsi };
  await metra('ανέβασμα', () => b.orise(KLEIDI_PROXEIROU, e.eggrafi));
  const piso = await metra('ανάγνωση πίσω', () => b.diavase(KLEIDI_PROXEIROU));
  if (piso?.info !== e.eggrafi.info || Object.entries(e.eggrafi.k).some(([k, t]) => piso.k?.[k] !== t)) throw new Error('Η βάση ΔΙΑΦΕΡΕΙ από το πρόχειρο που ανέβηκε. Ξανατρέξε το ανέβασμα.');
  return { katastasi: 'anevike', synopsi: e.synopsi, megethos: e.megethos };
}
