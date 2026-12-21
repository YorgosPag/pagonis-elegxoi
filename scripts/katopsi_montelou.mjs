// ΚΑΤ-ΜΟΝΤΕΛΟ-01 (#274): κάτοψη από το μοντέλο ως στρώση της κάτοψης 2D της σελίδας ελέγχων.
//
//   node scripts/katopsi_montelou.mjs <έργο> [--elegxos]
//
// Πηγή (Κ-099, μία πηγή αλήθειας): οι κατόψεις DXF που βγάζει το `pagonis_bim katopseis-dxf` από το IFC της ΤΡΕΧΟΥΣΑΣ
// αναθεώρησης του μητρώου μοντέλων (ΜΗΤΡΩΟ_ΜΟΝΤΕΛΩΝ.json): ο πιο πρόσφατος φάκελος `katopseis_<αναθεώρηση>` με
// katopseis.json κάτω από τη ρίζα του config.json. Έξοδος: `katopsi_montelo.js` = ELEGXOI.katopsiMontelou({…}) στον
// φάκελο ΕΛΕΓΧΟΙ του έργου, δίπλα στο katopsi.js· από εκεί το ανεβάζει το υπάρχον κανάλι (anevasma.mjs, μέσω του
// sygxronismos.mjs), όπως το katopsi.js. Δεδομένα μοντέλου ΔΕΝ μπαίνουν ποτέ στο repository.
//
// Φύλακες: sha256 κάθε DXF = katopseis.json · sha256 του IFC = katopseis.json · md5 του IFC = μητρώο (ίδια αναθεώρηση).
// Ίδιο αποτύπωμα πηγής με το αρχείο που υπάρχει → «ίδιο», καμία εγγραφή (το τρέχει ο φύλακας κάθε λεπτό).
// Καμία κάτοψη για την τρέχουσα αναθεώρηση → προειδοποίηση, το παλιό αρχείο μένει (η σελίδα δείχνει την αναθεώρησή του).
// --elegxos: κάνει όλους τους ελέγχους και δεν γράφει τίποτα.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { dxfSeKatopsi } from './dxf_katopsi.mjs';
import { fakelosErgou, katopsiMontelouErgou, kyrio } from './koina.mjs';

export const ARXEIO_EXODOU = 'katopsi_montelo.js';
export const EKDOSI = 1;
const ORIO = 10_000_000;   // όριο Realtime Database ανά τιμή κειμένου, όπως στο anevasma.mjs
const VATHOS = 2;          // πόσο βαθιά κάτω από τη ρίζα ψάχνει φακέλους katopseis_<αναθ.>

const sha256 = b => createHash('sha256').update(b).digest('hex');
const md5 = b => createHash('md5').update(b).digest('hex');

/** Η τρέχουσα αναθεώρηση του μοντέλου `kodikos` στο μητρώο (ISO 19650: P01, P02…). */
export function trexousaAnatheorisi(mitroo, kodikos) {
  const m = (mitroo?.MONTELA || []).filter(x => x?.kodikos === kodikos);
  if (m.length !== 1) throw new Error(`το μητρώο μοντέλων έχει ${m.length} εγγραφές για το «${kodikos}» (θέλω ακριβώς μία)`);
  const { anatheorisi, imerominia = null, md5: m5 = null, arxeio = null } = m[0];
  if (!/^[A-Z]\d{2,3}$/.test(anatheorisi || '')) throw new Error(`μη έγκυρη αναθεώρηση «${anatheorisi}» στο μητρώο`);
  return { anatheorisi, imerominia, md5: m5, arxeio };
}

/** Από τους υποψήφιους φακέλους [{path, onoma, mtimeMs}] ο πιο πρόσφατος με όνομα ΑΚΡΙΒΩΣ `katopseis_<αναθεώρηση>`· ή null. */
export function dialexeFakelo(ypopsifioi, anatheorisi) {
  const onoma = `katopseis_${anatheorisi}`;
  const k = ypopsifioi.filter(y => y.onoma === onoma).sort((a, b) => b.mtimeMs - a.mtimeMs || (a.path < b.path ? -1 : 1));
  return k[0] || null;
}

/**
 * Όροφος του IFC ("00", "01", …, "RF") → όροφος f της σελίδας, ή null (δεν δείχνεται, αναφέρεται στο xoris_orofo).
 * Ρητή αντιστοίχιση του config (antistoixia {"00": 0, …}) πρώτα· αλλιώς ο αριθμός του ορόφου, αν υπάρχει στη σελίδα.
 */
export function orofosSelidas(orofosIfc, floorsSelidas, antistoixia = null) {
  const yparxei = f => floorsSelidas.some(x => x.f === f);
  if (antistoixia && Object.hasOwn(antistoixia, orofosIfc)) {
    const f = antistoixia[orofosIfc];
    return f !== null && yparxei(f) ? f : null;
  }
  if (!/^\d{1,3}$/.test(orofosIfc)) return null;
  const f = Number(orofosIfc);
  return yparxei(f) ? f : null;
}

/** Το αποτύπωμα της πηγής: αλλάζει όταν αλλάξει η αναθεώρηση, ο φάκελος, το katopseis.json ή η ρύθμιση. */
export const apotypomaPigis = ({ anatheorisi, md5: m5, fakelos, katopseisJson, antistoixia }) =>
  sha256(JSON.stringify([EKDOSI, anatheorisi, m5, fakelos, sha256(katopseisJson), antistoixia ?? null]));

/**
 * Καθαρή κατασκευή της κάτοψης μοντέλου.
 * katopseis: το katopseis.json · dxf: {όνομα αρχείου → κείμενο DXF} · floorsSelidas: τα orofoi του ergo.js.
 * Έξοδος: { ekdosi, pigi, floors: {f: [{l, s}]}, keimena: {f: [[x, y, h, κείμενο, γωνία, layer]]}, xoris_orofo, agnosta }.
 */
export function xtiseKatopsi({ katopseis, dxf, floorsSelidas, pigi, antistoixia = null }) {
  if (katopseis?.ekdosi !== 1) throw new Error(`katopseis.json: άγνωστη έκδοση ${katopseis?.ekdosi}`);
  if (!Array.isArray(katopseis.orofoi) || !katopseis.orofoi.length) throw new Error('katopseis.json: λείπουν οι όροφοι');
  const floors = {}, keimena = {}, xoris_orofo = [], agnosta = {};
  for (const o of katopseis.orofoi) {
    const f = orofosSelidas(String(o.orofos), floorsSelidas, antistoixia);
    if (f === null) { xoris_orofo.push(String(o.orofos)); continue; }
    if (Object.hasOwn(floors, f)) throw new Error(`δύο όροφοι του IFC στον όροφο ${f} της σελίδας`);
    const k = dxfSeKatopsi(dxf[o.dxf]);
    floors[f] = Object.keys(k.grammes).sort().map(l => ({ l, s: k.grammes[l] }));
    keimena[f] = Object.keys(k.keimena).sort().flatMap(l => k.keimena[l].map(t => [...t, l]));
    for (const [t, n] of Object.entries(k.agnosta)) agnosta[t] = (agnosta[t] || 0) + n;
  }
  return { ekdosi: EKDOSI, pigi, floors, keimena, xoris_orofo, agnosta };
}

export const seJs = km => `ELEGXOI.katopsiMontelou(${JSON.stringify(km)});\n`;

/** Το υπάρχον katopsi_montelo.js → αντικείμενο, ή null (λείπει / χαλασμένο: θα ξαναγραφτεί). */
export function diavaseJs(keimeno) {
  const m = /^ELEGXOI\.katopsiMontelou\(([\s\S]*)\)\s*;?\s*$/.exec(String(keimeno || '').replace(/^\uFEFF/, '').trim());
  if (!m) return null;
  try { return JSON.parse(m[1]); } catch { return null; }
}

/** Ρύθμιση του config.json → απόλυτες διαδρομές. Η διαδρομή του IFC στο μητρώο είναι σχετική με τον φάκελο του μητρώου/.. (_CLAUDE). */
export function elegxeRythmisi(r, ergo) {
  if (!r || typeof r !== 'object') throw new Error(`το έργο «${ergo}» δεν έχει "katopsi_montelou" στο config.json`);
  for (const k of ['mitroo', 'katopseis', 'kodikos']) {
    if (typeof r[k] !== 'string' || !r[k]) throw new Error(`"katopsi_montelou.${k}" του έργου «${ergo}»: λείπει ή δεν είναι κείμενο`);
  }
  if (r.antistoixia != null && (typeof r.antistoixia !== 'object' || Array.isArray(r.antistoixia))) {
    throw new Error(`"katopsi_montelou.antistoixia" του έργου «${ergo}»: θέλει {"00": 0, …}`);
  }
  return r;
}

/** Φάκελοι κάτω από τη ρίζα έως `vathos` επίπεδα: [{path, onoma, mtimeMs}] (μόνο όσοι έχουν katopseis.json). */
function vresFakelous(riza, vathos = VATHOS) {
  const out = [];
  const pas = (f, v) => {
    let ola;
    try { ola = readdirSync(f, { withFileTypes: true }); } catch { return; }
    for (const d of ola) {
      if (!d.isDirectory()) continue;
      const p = join(f, d.name);
      if (/^katopseis_/.test(d.name) && existsSync(join(p, 'katopseis.json'))) out.push({ path: p, onoma: d.name, mtimeMs: statSync(p).mtimeMs });
      else if (v > 1) pas(p, v - 1);
    }
  };
  pas(riza, vathos);
  return out;
}

const diavaseErgo = fakelos => {
  const s = readFileSync(join(fakelos, 'ergo.js'), 'utf8').replace(/^\uFEFF/, '').trim();
  const m = /^ELEGXOI\.ergo\(([\s\S]*)\)\s*;?$/.exec(s);
  if (!m) throw new Error('ergo.js: δεν είναι μία κλήση ELEGXOI.ergo(…)');
  return JSON.parse(m[1]);
};

/** Όλη η δουλειά, με διαδρομές· επιστρέφει {katastasi: 'grafike' | 'idio' | 'xoris_katopseis' | 'elegxos', …}. */
export function trexe({ ergo, fakelos, rythmisi, elegxos = false, log = console.log }) {
  const r = elegxeRythmisi(rythmisi, ergo);
  const mitroo = JSON.parse(readFileSync(r.mitroo, 'utf8').replace(/^\uFEFF/, ''));
  const a = trexousaAnatheorisi(mitroo, r.kodikos);
  const exodos = join(fakelos, ARXEIO_EXODOU);
  const palio = existsSync(exodos) ? diavaseJs(readFileSync(exodos, 'utf8')) : null;

  const f = dialexeFakelo(vresFakelous(r.katopseis), a.anatheorisi);
  if (!f) {
    const p = palio?.pigi?.anatheorisi;
    log(`⚠ καμία κάτοψη katopseis_${a.anatheorisi} κάτω από ${r.katopseis}: ${p ? `μένει η κάτοψη της ${p}` : 'δεν υπάρχει κάτοψη μοντέλου'}`
      + ` — τρέξε pagonis_bim katopseis-dxf για την ${a.anatheorisi}.`);
    return { katastasi: 'xoris_katopseis', anatheorisi: a.anatheorisi, palia: p ?? null };
  }
  const katopseisJson = readFileSync(join(f.path, 'katopseis.json'), 'utf8');
  const katopseis = JSON.parse(katopseisJson.replace(/^\uFEFF/, ''));
  const apotypoma = apotypomaPigis({ ...a, fakelos: f.path, katopseisJson, antistoixia: r.antistoixia });
  if (!elegxos && palio?.pigi?.apotypoma === apotypoma) return { katastasi: 'idio', anatheorisi: a.anatheorisi };

  // φύλακες: τα DXF είναι αυτά που λέει το katopseis.json, και το katopseis.json είναι του IFC της τρέχουσας αναθεώρησης
  const dxf = {};
  for (const o of katopseis.orofoi || []) {
    if (!/^[\w.-]+\.dxf$/i.test(o.dxf || '')) throw new Error(`katopseis.json: μη έγκυρο όνομα DXF «${o.dxf}»`);
    const b = readFileSync(join(f.path, o.dxf));
    if (sha256(b) !== o.sha256) throw new Error(`${o.dxf}: το sha256 δεν είναι αυτό του katopseis.json (άλλαξε μετά την εξαγωγή;)`);
    dxf[o.dxf] = b.toString('utf8');
  }
  const ifc = a.arxeio ? (isAbsolute(a.arxeio) ? a.arxeio : resolve(dirname(r.mitroo), '..', a.arxeio.replaceAll('\\', '/'))) : null;
  if (!ifc || !existsSync(ifc)) throw new Error(`δεν βρέθηκε το IFC της ${a.anatheorisi} (${a.arxeio}) για τον έλεγχο της κάτοψης`);
  const b = readFileSync(ifc);
  if (a.md5 && md5(b) !== a.md5) throw new Error(`το IFC ${ifc} δεν έχει το md5 της ${a.anatheorisi} στο μητρώο`);
  const ifcSha = sha256(b);
  if (katopseis.ifc?.sha256 !== ifcSha) {
    throw new Error(`ο φάκελος ${f.onoma} δεν βγήκε από το IFC της ${a.anatheorisi} (sha256 ${String(katopseis.ifc?.sha256).slice(0, 12)}… ≠ ${ifcSha.slice(0, 12)}…)`);
  }

  const floorsSelidas = diavaseErgo(fakelos).orofoi || [];
  const pigi = {
    anatheorisi: a.anatheorisi, imerominia: a.imerominia, fakelos: f.onoma,
    ifc: { arxeio: katopseis.ifc.arxeio, sha256: ifcSha }, apotypoma,
  };
  const km = xtiseKatopsi({ katopseis, dxf, floorsSelidas, pigi, antistoixia: r.antistoixia ?? null });
  const keimeno = seJs(km);
  const bytes = Buffer.byteLength(keimeno, 'utf8');
  if (bytes >= ORIO) throw new Error(`${ARXEIO_EXODOU}: ${bytes} bytes, πάνω από το όριο των 10 MB`);
  const orofoi = Object.keys(km.floors).join(', ');
  const agn = Object.entries(km.agnosta).map(([t, n]) => `${t} ${n}`).join(', ');
  log(`κάτοψη μοντέλου ${a.anatheorisi} από ${f.path}: όροφοι σελίδας ${orofoi}`
    + (km.xoris_orofo.length ? ` · χωρίς όροφο σελίδας: ${km.xoris_orofo.join(', ')}` : '')
    + (agn ? ` · άγνωστες οντότητες: ${agn}` : '') + ` · ${(bytes / 1024).toFixed(1)} KB`);
  if (elegxos) return { katastasi: 'elegxos', anatheorisi: a.anatheorisi, bytes };
  if (existsSync(exodos) && readFileSync(exodos, 'utf8') === keimeno) return { katastasi: 'idio', anatheorisi: a.anatheorisi };
  writeFileSync(exodos, keimeno, 'utf8');
  log(`✓ γράφτηκε ${exodos}`);
  return { katastasi: 'grafike', anatheorisi: a.anatheorisi, bytes };
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  kyrio(args => {
    const ergo = args.find(x => !x.startsWith('--'));
    trexe({ ergo, fakelos: fakelosErgou(ergo), rythmisi: katopsiMontelouErgou(ergo), elegxos: args.includes('--elegxos') });
  });
}
