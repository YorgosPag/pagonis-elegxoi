// Βοηθός: ο ΙΔΙΟΣ κώδικας της public/meleti.html που χτίζει τις στρώσεις της μελέτης στο 3D (stroseisMeletis, stroseis3,
// stroseisAllou), σε node. Ό,τι δεν είναι στρώσεις (κάτοψη, πίνακες) μένει έξω. `document` δίνει μόνο τον καμβά των ετικετών.
import { readFileSync } from 'node:fs';

const grammes = readFileSync(new URL('../../public/meleti.html', import.meta.url), 'utf8').replaceAll('\r\n', '\n').split('\n');
const ARXES = ['const SOCKH=', 'const EXY=', 'const EXM=', 'const KEYS=', 'const SYSK=', 'const KATASKEVI=', 'const FKEY=', 'const TKEY=', 'const FYLLA_NT=', 'const WK=', 'const INFO=', 'const YPSI=',
  'const reg=', 'let CURI=null;const GEO', 'const ZK=', 'const MTYP=', 'const MINFO=', 'const MGEO=', 'const LT=', 'const RD=', 'const BX='];
const grammi = apo => {
  const l = grammes.filter(g => g.startsWith(apo));
  if (l.length !== 1) throw new Error(`Η γραμμή «${apo}» βρέθηκε ${l.length} φορές στη meleti.html`);
  return l[0];
};
const apo = grammes.findIndex(g => g.startsWith("let CURK='';")), eos = grammes.findIndex((g, i) => i > apo && g === '};');
const ALLOU = grammi(' stroseis:({THREE:T,v3})').match(/stroseisAllou:(\(.*?return g\}),otanEpilogi/)?.[1];
if (apo < 0 || !ALLOU) throw new Error('Άλλαξε το κέλυφος: λείπει το stroseisMeletis ή το stroseisAllou');

const KODIKAS = `${ARXES.map(grammi).join('\n')}
const OPN=[],angXtisimo=()=>{};let ROOT3=null;
${grammes.slice(apo, eos + 1).join('\n')}
${grammi('const DY_STROSEON=')}
${grammi('const stroseis3=')}
${grammi('const rizaStroseon=')}
return { INFO, GEO, OPN, stroseis: ({ THREE }) => (ROOT3 = rizaStroseon(THREE)), stroseisAllou: ${ALLOU} };`;

const pinelo = new Proxy({}, { get: () => () => {}, set: () => true });
const eggrafo = { createElement: () => ({ width: 0, height: 0, getContext: () => pinelo }) };
/** Το κέλυφος για τη μελέτη D. apply = τα φίλτρα στρώσεων της σελίδας. */
export const kelyfosStroseon = (D, apply = () => {}) => new Function('D', 'document', 'apply', KODIKAS)(D, eggrafo, apply);
