// ΚΛΑΣΗ-02: πριν ανέβει το μοντέλο 3D, τα GLB περνούν από την εντολή `glb-klasi` του pagonis-bim (ΚΛΑΣΗ-01),
// ώστε κάθε feature με `gid` να έχει και `ifc` (Κλάση.PredefinedType), `typos` (όνομα τύπου) και `goneas` (GlobalId του
// «όλου» στο IfcRelAggregates). Η σελίδα τα διαβάζει ήδη: «Όμοια» και συναρμολογήματα στο δέντρο ανάβουν μόνα τους.
//
// Ρύθμιση, στο config.json του έργου (χωρίς "glb_klasi" = κανένας εμπλουτισμός, όπως πριν)· και τα τρία πεδία
// υποχρεωτικά — καμία προεπιλογή στον κώδικα, κάθε υπολογιστής έχει τις δικές του διαδρομές (ADR-0003). Το "ifc" είναι
// τιμή του έργου (πάντα στο config.json)· τα "python"/"pagonis_bim" είναι ίδια σε κάθε έργο του ίδιου υπολογιστή, οπότε
// μπορούν να έρθουν και από μεταβλητή περιβάλλοντος (PAGONIS_GLB_KLASI_PYTHON / PAGONIS_GLB_KLASI_PAGONIS_BIM), όπως ήδη
// γίνεται αλλού στο repository (π.χ. PAGONIS_FROUROS_FAKELOS) — όχι προεπιλογή στον κώδικα, ρητή τιμή του υπολογιστή:
//   "glb_klasi": { "ifc": "<το IFC από το οποίο βγήκαν τα GLB>",
//                  "python": "<πλήρης διαδρομή του python.exe του pagonis-bim>", "pagonis_bim": "<πλήρης διαδρομή του src/>" }
//
// Ασφάλεια:
// - Ο φάκελος του μοντέλου (_CLAUDE\ΜΟΝΤΕΛΟ_3D) και το IFC ΜΟΝΟ διαβάζονται: το index και τα GLB αντιγράφονται στον
//   ιδιωτικό προσωρινό φάκελο του ανεβάσματος (mkdtemp, σβήνεται στο τέλος) και η εντολή δουλεύει ΜΟΝΟ πάνω στο αντίγραφο
//   (όχι στα ~50 MB του montelo_3d.bin του φακέλου), με έξοδο σε άλλον υποφάκελο του ίδιου προσωρινού.
//   Έτσι δεν χρειάζεται «γράψε σε προσωρινό και μετονόμασε»: κανένα μόνιμο αρχείο δεν ξαναγράφεται ποτέ.
// - Η έξοδος χρησιμοποιείται ΜΟΝΟ αν η εντολή τελείωσε με 0 μέσα στο όριο ΚΑΙ περάσει τον έλεγχο (ίδια GLB, ίδιοι όροφοι,
//   sha256 του index = sha256 κάθε GLB, γεωμετρία ίδια byte προς byte). Αλλιώς: ανεβαίνουν τα GLB όπως είναι, με
//   προειδοποίηση στα ελληνικά (φαίνεται στο .katastasi/istoriko.log). Αποτυχία του εμπλουτισμού δεν σταματά ποτέ το ανέβασμα.
// - Προέλευση (ΑΝΕΒ-ΑΡΘ-01, GLB-SHA-02): το `pigi` του index (το IFC της γεωμετρίας) μένει όπως ήταν στην είσοδο· το IFC του
//   εμπλουτισμού γράφεται χωριστά, στο `pigi_ifc`. Χωρίς `pigi.sha256` στην είσοδο μένει κενό: ποτέ εικασία.
// - Μετά ακολουθεί, αν έχει ρυθμιστεί, το glb-arthroseis (glb_arthroseis.mjs).
// - Ντετερμινιστικό και ταυτοδύναμο: ίδια GLB + ίδιο IFC ⇒ ίδια bytes· εμπλουτισμένο GLB ξανά από την εντολή ⇒ ίδια bytes.
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { delimiter, join, win32 } from 'node:path';
import { INDEX_MONTELOU, arxeiaMontelou } from './koina.mjs';
import { arxeiaKonta } from './koufomata_konta.mjs';
import { trexeMeOrio } from './me_orio.mjs';

/** Όριο της εντολής. Μέτρηση στο P07 (22/12/2026, 64 MB IFC, 6573 IfcProduct, 4822 στοιχεία σε 8 GLB): 10,1'' συνολικά
 *  (ifcopenshell.open 4,9''). Το 2' αφήνει ~12× περιθώριο και μένει μικρότερο από το όριο όλου του montela.mjs (5'). */
export const ORIO_GLB_KLASI_MS = 2 * 60_000;
export const ANAFORA = 'glb_klasi.json';
/** Το κοινό κομμάτι κάθε προειδοποίησης «ανέβηκε χωρίς εμπλουτισμό» (glb_klasi.mjs, montela.mjs). Το sygxronismos.mjs το
 *  βρίσκει στην έξοδο του montela.mjs και ξαναδοκιμάζει τον εμπλουτισμό σε επόμενο γύρο: αλλιώς το μοντέλο θα έμενε
 *  χωρίς κλάση / τύπο / γονέα ώσπου να αλλάξει ξανά το ίδιο το μοντέλο. */
export const SIMA_XORIS_KLASI = 'ΧΩΡΙΣ κλάση IFC / τύπο / γονέα';

const SHA256 = /^[0-9a-f]{64}$/i;
const sha = b => createHash('sha256').update(b).digest('hex');

/** Το "python"/"pagonis_bim" του config.json, ή αλλιώς η μεταβλητή περιβάλλοντος PAGONIS_GLB_KLASI_<K> (ίδια τιμή σε κάθε
 *  έργο του ίδιου υπολογιστή) — όχι προεπιλογή στον κώδικα, ρητή τιμή του υπολογιστή, όπως ήδη γίνεται στο repository
 *  (π.χ. PAGONIS_FROUROS_FAKELOS, PAGONIS_CLAUDE). Λείπει και από τα δύο ⇒ undefined, το rythmiseis() πετάει σφάλμα. */
const apoPerivallon = (r, k) => r[k] ?? process.env[`PAGONIS_GLB_KLASI_${k.toUpperCase()}`];

/** Οι ρυθμίσεις "glb_klasi" ενός έργου (το αντικείμενο του config.json) σε μορφή εκτέλεσης· null = δεν έχει ρυθμιστεί.
 *  Καμία προεπιλογή στον κώδικα (ADR-0003): και τα τρία πεδία υποχρεωτικά, πλήρης διαδρομή του υπολογιστή· το "ifc" μόνο
 *  από το config.json (τιμή του έργου)· τα "python"/"pagonis_bim" και από μεταβλητή περιβάλλοντος (apoPerivallon). */
export function rythmiseis(r) {
  if (r == null) return null;
  if (typeof r !== 'object' || Array.isArray(r)) throw new Error('το "glb_klasi" του config.json δεν είναι αντικείμενο');
  const timi = { ifc: r.ifc, python: apoPerivallon(r, 'python'), pagonis_bim: apoPerivallon(r, 'pagonis_bim') };
  for (const k of ['ifc', 'python', 'pagonis_bim']) {
    if (typeof timi[k] !== 'string' || !timi[k] || !win32.isAbsolute(timi[k])) throw new Error(`το "glb_klasi.${k}" του config.json δεν είναι πλήρης διαδρομή`);
  }
  return timi;
}

/** Γιατί απέτυχε η εντολή, σε μία γραμμή. Αν έληξε το εξωτερικό χρονόμετρο του spawnSync (ο φύλακας του me_orio.mjs δεν
 *  πρόλαβε να κλείσει τη διεργασία: φορτωμένος υπολογιστής ή αρχείο που κολλάει στον δίσκο), όχι το «spawnSync … ETIMEDOUT»
 *  της Node αλλά τι σημαίνει. */
export function deikse(r, orioMs = ORIO_GLB_KLASI_MS) {
  const k = `${r.stderr || ''}\n${r.stdout || ''}`.trim().split(/\r?\n/).filter(Boolean);
  const lixi = r.error?.code === 'ETIMEDOUT'
    ? `δεν τελείωσε ούτε σε ${Math.round(orioMs / 1000)}'' (συνήθως ~10''), και η διεργασία έκλεισε αναγκαστικά — μάλλον πολύ φορτωμένος υπολογιστής ή το IFC κόλλησε στον δίσκο`
    : null;
  return [lixi, k.slice(-3).join(' | ')].filter(Boolean).join(' · ') || (r.error ? r.error.message : `κωδικός ${r.status}`);
}

const diavaseIndex = f => {
  try { return JSON.parse(readFileSync(join(f, INDEX_MONTELOU), 'utf8').replace(/^\uFEFF/, '')); } catch (e) { throw new Error(`${INDEX_MONTELOU}: ${e.message}`); }
};

/** Κοινός έλεγχος κάθε εμπλουτισμού: ίδια αρχεία, ίδιοι όροφοι, sha256 του index = sha256 κάθε GLB (και χώρων / δωματίων).
 *  Επιστρέφει { arxeia: τα GLB }. */
export function elegxeArxeia(eisodos, exodos) {
  const prin = arxeiaMontelou(eisodos);
  if (!existsSync(join(exodos, INDEX_MONTELOU))) throw new Error(`λείπει το ${INDEX_MONTELOU} από την έξοδο`);
  const meta = arxeiaMontelou(exodos);
  if (prin.join('\n') !== meta.join('\n')) throw new Error(`άλλα αρχεία στην έξοδο (${meta.join(', ')}) από την είσοδο (${prin.join(', ')})`);
  const ixPrin = diavaseIndex(eisodos), ixMeta = diavaseIndex(exodos);
  const id = ix => (Array.isArray(ix?.orofoi) ? ix.orofoi : []).map(o => String(o?.id)).join(',');
  if (!id(ixMeta) || id(ixPrin) !== id(ixMeta)) throw new Error('άλλοι όροφοι στο index της εξόδου');
  const glb = meta.filter(a => a !== INDEX_MONTELOU);
  const dilomena = [
    ...ixMeta.orofoi.map(o => [`montelo_3d_${o.id}.glb`, o.sha256]),
    // αρχείο που δηλώνει το index αλλά λείπει και από την είσοδο: το χειρίζεται το etoimase
    ...['xoroi', 'domatia'].map(k => ixMeta[k]).filter(x => glb.includes(x?.arxeio)).map(x => [x.arxeio, x.sha256]),
  ];
  for (const [arxeio, s] of dilomena) {
    if (sha(readFileSync(join(exodos, arxeio))) !== s) throw new Error(`${arxeio}: το sha256 δεν είναι αυτό του index`);
  }
  return { arxeia: glb };
}

/** Ελέγχει την έξοδο του glb-klasi απέναντι στην είσοδο. Πετά σφάλμα αν κάτι δεν ταιριάζει. Επιστρέφει την αναφορά. */
export function elegxeExodo(eisodos, exodos) {
  elegxeArxeia(eisodos, exodos);
  let anafora;
  try { anafora = JSON.parse(readFileSync(join(exodos, ANAFORA), 'utf8')); } catch (e) { throw new Error(`${ANAFORA}: ${e.message}`); }
  if (anafora?.synolo?.alla_chunks_idia !== true) throw new Error('η γεωμετρία (BIN) δεν έμεινε ίδια byte προς byte');
  return anafora;
}

/** Ξαναγράφει στο index της εξόδου το `pigi` του αρχικού φακέλου (οι εντολές του pagonis-bim το αλλάζουν στο IFC του
 *  εμπλουτισμού) και βάζει το IFC του εμπλουτισμού, από την αναφορά της εντολής, στο `pigi_ifc`.
 *  Επιστρέφει true αν το αρχικό index δηλώνει sha256 της πηγής της γεωμετρίας. */
export function epanaferePigi(arxikos, exodos, anafora) {
  const { pigi } = diavaseIndex(arxikos), ix = diavaseIndex(exodos);
  if (!SHA256.test(String(anafora?.pigi_ifc?.sha256))) throw new Error('η αναφορά της εντολής δεν δηλώνει το sha256 του IFC');
  if (pigi === undefined) delete ix.pigi; else ix.pigi = pigi;
  ix.pigi_ifc = { arxeio: anafora.pigi_ifc.arxeio ?? null, sha256: anafora.pigi_ifc.sha256 };
  writeFileSync(join(exodos, INDEX_MONTELOU), JSON.stringify(ix, null, 1), 'utf8');
  return SHA256.test(String(pigi?.sha256));
}

/** Το περιβάλλον της Python του pagonis-bim, ίδιο για κάθε εντολή του. */
export const perivallon = ry => ({
  ...process.env,
  PYTHONPATH: [ry.pagonis_bim, process.env.PYTHONPATH].filter(Boolean).join(delimiter),
  PYTHONIOENCODING: 'utf-8',
});

/** Εμπλουτίζει τα GLB του φακέλου `fakelos` σε υποφάκελο του `prosorinos`.
 *  Επιστρέφει { fakelos, minyma }: τον φάκελο από τον οποίο θα ανέβει το μοντέλο (ο εμπλουτισμένος ή, σε κάθε αποτυχία,
 *  ο αρχικός) και μία γραμμή για το ιστορικό (null όταν δεν έχει ρυθμιστεί). ΠΟΤΕ δεν πετά σφάλμα.
 *  `r` = το "glb_klasi" του config.json (ακατέργαστο)· `trexe` αλλάζει μόνο στα τεστ. */
export function emploutise(fakelos, r, prosorinos, { trexe = trexeMeOrio, orioMs = ORIO_GLB_KLASI_MS } = {}) {
  try {
    const ry = rythmiseis(r);
    if (!ry) return { fakelos, minyma: null };
    if (!existsSync(ry.ifc) || !statSync(ry.ifc).isFile()) throw new Error(`δεν βρέθηκε το IFC ${ry.ifc}`);
    if (!existsSync(ry.python)) throw new Error(`δεν βρέθηκε η Python ${ry.python}`);
    const eisodos = join(prosorinos, 'glb_klasi_eisodos'), exodos = join(prosorinos, 'glb_klasi');
    if (existsSync(eisodos) || existsSync(exodos)) throw new Error(`ο προσωρινός φάκελος ${exodos} υπάρχει ήδη`);
    mkdirSync(eisodos);
    const konta = new Set(arxeiaKonta(fakelos));   // τα βάζει δίπλα το emploutiseOla
    for (const a of arxeiaMontelou(fakelos).filter(x => !konta.has(x))) copyFileSync(join(fakelos, a), join(eisodos, a));
    const arxi = Date.now();
    const res = trexe(ry.python, ['-m', 'pagonis_bim', 'glb-klasi', eisodos, ry.ifc, exodos], orioMs,
      { cwd: prosorinos, env: perivallon(ry), encoding: 'utf8', windowsHide: true });
    if (res.error || res.status !== 0) throw new Error(`η εντολή απέτυχε: ${deikse(res, orioMs)}`);
    const diarkeia = ((Date.now() - arxi) / 1000).toFixed(1).replace('.', ',');
    const anafora = elegxeExodo(eisodos, exodos);
    const mePigi = epanaferePigi(eisodos, exodos, anafora);
    const s = anafora.synolo || {};
    const agnosta = Number(s.agnosta_gid) || 0;
    return {
      fakelos: exodos,
      minyma: `✓ glb-klasi: κλάση IFC, τύπος και γονέας σε ${s.me_gid}/${s.features} στοιχεία (${s.glb} GLB, σε ${diarkeia}'')` +
        (agnosta ? ` · ⚠ ${agnosta} GlobalId δεν υπάρχουν στο IFC (κενά πεδία σε αυτά) — μήπως το IFC είναι άλλης αναθεώρησης;` : '') +
        (mePigi ? '' : ' · ⚠ το index δεν δηλώνει από ποιο IFC βγήκε η γεωμετρία (pigi.sha256): η έκδοση των μελετών δεν επιβεβαιώνεται'),
    };
  } catch (e) {
    return {
      fakelos,
      minyma: `⚠ ΠΡΟΕΙΔΟΠΟΙΗΣΗ glb-klasi: ${e.message}. Το μοντέλο 3D ανεβαίνει όπως είναι, ${SIMA_XORIS_KLASI}` +
        ' («Όμοια» και συναρμολογήματα μένουν σβηστά). Το ανέβασμα δεν επηρεάζεται· ο εμπλουτισμός ξαναδοκιμάζεται σε επόμενο γύρο.',
    };
  }
}
