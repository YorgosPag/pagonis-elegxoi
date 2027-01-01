// ADR-0003, ομάδες «στάθμη» και «διάσταση»: καμία στάθμη ή διάσταση κτιρίου δεν ζει καρφωμένη στον κώδικα. Οι στάθμες
// έρχονται από το IFC (stathmes του ευρετηρίου)· οι διαστάσεις από το IFC, ή είναι γενική προεπιλογή με παράμετρο.
// Ο έλεγχος κοιτά ΟΝΟΜΑ + ΑΡΙΘΜΟ (π.χ. stathmi = 9.99, ypsosToixou: 999): ένας σκέτος αριθμός χωρίς τέτοιο όνομα δεν
// φαίνεται. Κάθε θεμιτή τιμή (οθόνη, χαρτί, γενική προεπιλογή) είναι στον πίνακα GNOSTES με τον λόγο της.
// Εντολή: `node scripts/stathere_diastaseis.mjs`.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { RIZA_KODIKA } from './rythmiseis.mjs';
import { epitrepetaiArxeio as exaireitai } from './stathere_diadromes.mjs';

const LEXEIS_STATHMIS = 'stathm|ypsometr';
const LEXEIS_DIASTASIS = '(?<!an)ypsos|platos|mikos|paxos|vathos|emvado';
const ARITHMOS = String.raw`[-+]?(?:\d[\d_]*(?:\.\d+)?|\.\d+)(?![\w.]|\s*[*/]\s*[\w(])`;
const MI_MIDEN = /[1-9]/;

// όνομα (και με εισαγωγικά), μετά = ή : (όχι ==, =>), μετά αριθμός ή αντικείμενο / πίνακας με αριθμούς στην ίδια
// γραμμή. Όχι πράξη (2 * x) και όχι δείκτες ([0, 1, 2].map).
const anathesi = lexeis => new RegExp(
  String.raw`(?<![\w$])([\w$]*(?:${lexeis})[\w$]*)['"]?\s*[=:](?![=>])\s*(?:(${ARITHMOS})|((?:Object\.freeze\()?[{\[][^}\]]*[}\]](?!\.map)))`, 'gi');
const OMADES = [['στάθμη', anathesi(LEXEIS_STATHMIS)], ['διάσταση', anathesi(LEXEIS_DIASTASIS)]];
const TIMI_SE_ANTIKEIMENO = new RegExp(String.raw`[:\[,]\s*(${ARITHMOS})`, 'g');

const PROVOLI = 'μέγεθος στην οθόνη ή στο χαρτί, όχι κτιρίου';
const GENIKI = 'γενική προεπιλογή, αλλάζει με παράμετρο';
const KEIMENO = 'όριο χαρακτήρων κειμένου';

/** Θεμιτές τιμές: αρχείο + όνομα + τιμή, με τον λόγο. Άλλη τιμή ή νέο όνομα κοκκινίζει. */
export const GNOSTES = [
  { arxeio: 'public/leptomereies-simansi.js', onoma: 'ypsos', timi: '3.5', logos: PROVOLI },
  { arxeio: 'public/leptomereies-simansi.js', onoma: 'PLATOS_GRAMMATOS', timi: '0.6', logos: PROVOLI },
  { arxeio: 'public/leptomereies-simansi.js', onoma: 'platos', timi: '0.72', logos: PROVOLI },
  { arxeio: 'public/v3/akinito.js', onoma: 'elaxistoYpsos', timi: '1.0', logos: GENIKI },
  { arxeio: 'public/v3/epikalypseis.js', onoma: 'elaxistoPlatos', timi: '220', logos: PROVOLI },
  { arxeio: 'public/v3/yfes_ylikon.js', onoma: 'mikosGrammis', timi: '0.15', logos: 'υφή υλικού στην οθόνη, όχι διάσταση στοιχείου' },
  { arxeio: 'public/v3/estiasi_evrimatos.js', onoma: 'YPSOS_PROEPILOGI', timi: '100', logos: 'ύψος εστίασης της κάμερας όταν το στοιχείο δεν δηλώνει ύψος' },
  { arxeio: 'public/v3/estiasi_evrimatos.js', onoma: 'ypsos', timi: '90', logos: 'ύψος της καρφίτσας πάνω από το σημείο' },
  { arxeio: 'public/v3/exagogi_opsis.js', onoma: 'platos', timi: '180', logos: PROVOLI },
  { arxeio: 'public/v3/etiketes_ypsous.js', onoma: 'YPSOS_PX', timi: '20', logos: PROVOLI },
  { arxeio: 'public/v3/fos_aeras.js', onoma: 'ANOXI_EMVADOU', timi: '0.01', logos: 'ανοχή σύγκρισης του εμβαδού ανάμεσα στις δύο μελέτες (m²)' },
  { arxeio: 'public/v3/fylla_kinitou.js', onoma: 'YPSOS_GRAMMIS_PX', timi: '48', logos: PROVOLI },
  { arxeio: 'public/v3/grammi_3d.js', onoma: 'platosPx', timi: '360', logos: PROVOLI },
  { arxeio: 'public/v3/grammi_3d.js', onoma: 'ypsos', timi: '0.25', logos: PROVOLI },
  { arxeio: 'public/v3/grammi_3d.js', onoma: 'ypsosStenou', timi: '0.35', logos: PROVOLI },
  { arxeio: 'public/v3/kanavos.js', onoma: 'ypsos', timi: '18', logos: PROVOLI },
  { arxeio: 'public/v3/kanavos.js', onoma: 'prosthetoPlatos', timi: '14', logos: PROVOLI },
  { arxeio: 'public/v3/karfitses.js', onoma: 'ypsosPanoApoStoixeia', timi: '0.3', logos: GENIKI },
  { arxeio: 'public/v3/kleista_sterea.js', onoma: 'MEGISTO_PAXOS_KLEISIMATOS', timi: '0.5', logos: GENIKI },
  { arxeio: 'public/v3/klimaka_katopsis.js', onoma: 'ypsos', timi: '6', logos: PROVOLI },
  { arxeio: 'public/v3/mesa.js', onoma: 'ypsosMatiou', timi: '1.7', logos: GENIKI },
  { arxeio: 'public/v3/mesa.js', onoma: 'paxosToixou', timi: '0.6', logos: GENIKI },
  { arxeio: 'public/v3/metakinisi3d.js', onoma: 'MIKOS_BELOUS_PX', timi: '70', logos: PROVOLI },
  { arxeio: 'public/v3/metrisi.js', onoma: 'ypsometro', timi: '1', logos: 'πλήθος σημείων της μέτρησης, όχι στάθμη' },
  { arxeio: 'public/v3/panel_meletis.js', onoma: 'ypsosListas', timi: '0.3', logos: PROVOLI },
  { arxeio: 'public/v3/panel_meletis.js', onoma: 'ypsosPanel', timi: '0.3', logos: PROVOLI },
  { arxeio: 'public/v3/panel_meletis.js', onoma: 'platosListasPx', timi: '360', logos: PROVOLI },
  { arxeio: 'public/v3/panel_meletis.js', onoma: 'elaxistoYpsosPx', timi: '120', logos: PROVOLI },
  { arxeio: 'public/v3/sygkrisi_meletis.js', onoma: 'ypsos', timi: '5', logos: 'ανοχή σύγκρισης (εκ.)' },
  { arxeio: 'public/v3/syzitisi.js', onoma: 'MEGISTO_MIKOS', timi: '4000', logos: KEIMENO },
  { arxeio: 'public/v3/tomes.js', onoma: 'YPSOS_YFIS', timi: '72', logos: PROVOLI },
  { arxeio: 'public/v3/tomi_iso.js', onoma: 'ELAXISTO_PAXOS', timi: '0.005', logos: 'όριο φύλλου / όγκου στη γεωμετρία (μ.)' },
  { arxeio: 'public/v3/ylika.js', onoma: 'PLATOS_MAX', timi: '2048', logos: PROVOLI },
  { arxeio: 'scripts/eidopoiiseis_anevasmatos.mjs', onoma: 'MAX_MIKOS_ALLAGIS', timi: '120', logos: KEIMENO },
  { arxeio: 'scripts/eidopoiiseis_anevasmatos.mjs', onoma: 'MAX_MIKOS_AITIAS', timi: '400', logos: KEIMENO },
  { arxeio: 'scripts/katopsi_montelou.mjs', onoma: 'VATHOS', timi: '2', logos: 'βάθος αναζήτησης σε φακέλους' },
  { arxeio: 'public/pinakas_sxedion.js', onoma: 'platos_eos', timi: '600', logos: 'πλάτος χαρτιού σε mm (ως Α1, ως πλατύτερο φύλλο): όριο ομάδας παχών γραμμής, όχι διάσταση κτιρίου (ADR-0037)' },
  { arxeio: 'public/pinakas_sxedion.js', onoma: 'platos_eos', timi: '850', logos: 'πλάτος χαρτιού σε mm (ως Α1, ως πλατύτερο φύλλο): όριο ομάδας παχών γραμμής, όχι διάσταση κτιρίου (ADR-0037)' },
];

/** Η γραμμή χωρίς σχόλιο (// ή γραμμή μπλοκ που αρχίζει με * )· το // μέσα σε διεύθυνση (https://) δεν είναι σχόλιο. */
export function xorisSxolio(grammi) {
  if (/^\s*(\/\*|\*)/.test(grammi)) return '';
  return grammi.replace(/(^|\s)\/\/.*$/, '$1');
}

/** Στάθμες και διαστάσεις με αριθμό (όχι 0) στο `keimeno`· [{ grammi, omada, onoma, timi }], γραμμή από το 1. */
export function vreSeKeimeno(keimeno) {
  const vrethikan = [];
  keimeno.split(/\r?\n/).forEach((g, i) => {
    const kodikas = xorisSxolio(g);
    for (const [omada, re] of OMADES) for (const [, onoma, arithmos, syntheto] of kodikas.matchAll(re)) {
      const times = arithmos ? [arithmos] : [...syntheto.matchAll(TIMI_SE_ANTIKEIMENO)].map(m => m[1]);
      const ousiastikes = times.filter(t => MI_MIDEN.test(t));
      if (ousiastikes.length) vrethikan.push({ grammi: i + 1, omada, onoma, timi: ousiastikes.join(' ') });
    }
  });
  return vrethikan;
}

const idia = (a, b) => a.arxeio === b.arxeio && a.onoma === b.onoma && a.timi === b.timi;

/** Όλα τα ευρήματα στον κώδικα του git (.js / .mjs, εκτός τεστ, βιβλιοθηκών, παραγόμενων). */
export function vreStatheresDiastaseis(riza = RIZA_KODIKA) {
  return execFileSync('git', ['ls-files', '*.js', '*.mjs'], { cwd: riza, encoding: 'utf8', windowsHide: true })
    .split('\n').filter(a => a && !exaireitai(a) && a !== 'scripts/stathere_diastaseis.mjs')
    .flatMap(arxeio => vreSeKeimeno(readFileSync(join(riza, arxeio), 'utf8')).map(v => ({ arxeio, ...v })));
}

/** Όσα δεν είναι στον πίνακα GNOSTES· αυτά κοκκινίζουν τον έλεγχο. */
export const nees = (vrethikan, gnostes = GNOSTES) => vrethikan.filter(v => !gnostes.some(g => idia(g, v)));
/** Γραμμές του πίνακα που δεν υπάρχουν πια στον κώδικα (νεκρές εξαιρέσεις). */
export const nekres = (vrethikan, gnostes = GNOSTES) => gnostes.filter(g => !vrethikan.some(v => idia(g, v)));

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const v = nees(vreStatheresDiastaseis());
  for (const { arxeio, grammi, omada, onoma, timi } of v) console.error(`${arxeio}:${grammi}  ${omada}  ${onoma} = ${timi}`);
  if (v.length) { console.error(`ADR-0003: ${v.length} καρφωμένες τιμές. Από το IFC, ή παράμετρος με γενική προεπιλογή (πίνακας GNOSTES).`); process.exitCode = 1; }
  else console.log('ADR-0003: καμία νέα καρφωμένη στάθμη ή διάσταση.');
}
