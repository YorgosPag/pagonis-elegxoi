// Κοινή υποδοχή των τεστ της ΑΛΗΘΙΝΗΣ σελίδας μελέτης (public/meleti.html) σε Chromium, με συνθετική μελέτη (καμία πραγματική
// εγγραφή έργου στο repo), στη μορφή του meleti-fortotis.js: { json, sha256 }.
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { glb, pseytikiVasi } from './selida_pseytika.mjs';
import { PROEPILOGI } from '../../public/proepilogi.js';

export const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
export const EPILOGES = { timeout: 180_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const AKINITO = 'K-QQ-2.03', KLEIDI = `meletes/${PROEPILOGI}/K-QQ-2_03`;
export const GRAMMI = '#stage .v3-fylla-grammi';

/** Ελάχιστη συνθετική μελέτη (ίδια μορφή με του meleti_dedomena.test.mjs): δύο χώροι, τέσσερις τοίχοι. */
export function synthetiki(epipleon) {
  const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const rooms = [
    { id: 'ΣΑΛΟΝΙ_ΚΟΥΖΙΝΑ', name: 'ΣΑΛΟΝΙ Σ', p: R(1000, 2000, 1500, 2400), fill: '#fff4cc', area: 20, lab: [1250, 2200], zwnh: 'ημέρας', hk: '2,70', hn: '' },
    { id: 'Σ-01', name: 'Δωμάτιο Σ', p: R(1500, 2000, 1800, 2400), fill: '#e3f2fd', area: 12, lab: [1650, 2200], zwnh: 'νύχτας', hk: '2,70', hn: '' },
  ];
  const walls = [R(980, 1980, 1920, 2000), R(980, 2400, 1920, 2420), R(980, 2000, 1000, 2400), R(1900, 2000, 1920, 2400)].map(p => ({ m: 'ΤΟΙΧΟΣ', p }));
  return {
    ekdosh: '01', arithmos: 'Σ-ΚΜ-01', hmeromhnia: '01/01/2000', etaireia: { eponymia: 'Συνθετική' }, parallagh: '', summary: {}, res: [],
    hier: [['ΕΡΓΟ', 'Συνθετικό'], ['ΟΡΟΦΟΣ', '1ος · στάθμη +9,99'], ['ΑΚΙΝΗΤΟ', 'Σ-1.01 (Σ1) — δοκιμή'], ['ΕΜΒΑΔΟΝ', '32 τ.μ.']],
    fields: [], L: 900, walls, etics: [], beams: [], balc: [1000, 1700, 1400, 1980], parapets: [], oikodomikh_x: 990,
    mat: { 'ΤΟΙΧΟΣ': { fc: '#ccc', hc: '#999', t: 'τοίχος', n: '' } }, rooms, epipla: [], zwnes: [], diadromh: [], portes_syskeywn: [],
    fylla_ntoulapas: [], ragues: [], symvola: [], krisimes: [], metopes: [], metopes_elegxos: [], themata: [], anoigmata: [], lintels: [],
    koufwmata: [], apofash: [], walls3d: walls.map(w => ({ ...w, y1: 270 })), geo: { lat: 40, lon: 23, vorras_deg: 0, sygklisi_deg: 0, strofi_deg: 0 }, evrimata: [], ...epipleon,
  };
}

/** Ο χώρος (IfcSpace) του ακινήτου στον 2ο όροφο (μεζονέτα: σε κάθε όροφο του `orofoi`), στο GLB χώρων της βάσης: χωρίς αυτόν η σελίδα δεν βρίσκει τον όροφο. */
export function valeXoroAkinitou(vasi, orofoi = [2]) {
  const riza = `montela/${PROEPILOGI}`, ix = JSON.parse(vasi[`${riza}/index`]);
  const b = glb(orofoi.map(f => ({ n: 'Διαμέρισμα', kod: AKINITO, gid: `akin-${f}`, f: String(f), ifc: 'IfcSpace.INTERNAL', y: 0, bb: [-4.6, 3 * (f - 1), -9.8, 4.8, 3 * f - 0.1, -0.2] })), ix.materials);
  const sha = createHash('sha256').update(b).digest('hex');
  vasi[`${riza}/xoroi`] = JSON.stringify({ sha, b64: b.toString('base64') });
  vasi[`${riza}/index`] = JSON.stringify({ ...ix, xoroi: { sha256: sha } });
}

/** Ανοίγει τη meleti.html (μετά τη «σύνδεση» της σελίδας ελέγχων) στο πλάτος `platos` και πατά «3D»· epipleon = πεδία της μελέτης πάνω στα συνθετικά, ή συνάρτηση (μελέτη → μελέτη)·
 *  allagi = όπως στο anoixeSelida (π.χ. EKTHESE_V3, για να διαβάζει το τεστ τον viewer)· orismata = του Chromium. */
export const EKTHESE_V3 = (p, k) => (p === '/v3/meleti3d_selida.js' ? k.replace("kat = 'etoimo';", "kat = 'etoimo'; doc.defaultView.__v3 = apot.v3; doc.defaultView.__apot = apot;") : k);
export async function anoixeMeleti(platos, epipleon = {}, allagi = undefined, { orofoi, orismata, vasi: allaVasis } = {}) {
  const vasi = pseytikiVasi(), json = JSON.stringify(typeof epipleon === 'function' ? epipleon(synthetiki({})) : synthetiki(epipleon));
  vasi[KLEIDI] = { json, sha256: createHash('sha256').update(json).digest('hex') };
  if (allagi) valeXoroAkinitou(vasi, orofoi);
  allaVasis?.(vasi);   // επιπλέον κλειδιά της βάσης (π.χ. selida_fos_aeras.test.mjs)
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi, platos, ypsos: 800, allagi, orismata });
  try {
    const origin = await s.trexe('return location.origin;');
    await s.cdp('Page.navigate', { url: `${origin}/meleti.html?ergo=${PROEPILOGI}&akinito=${encodeURIComponent(AKINITO)}` });
    await s.perimene(`location.pathname === '/meleti.html' && window.MELETI3D && document.readyState === 'complete' && !document.getElementById('load')`,
      'η μελέτη φόρτωσε (μετά τη σύνδεση)');
    // έρχεται με δικό του import και ψηλώνει την κεφαλίδα (42 px στο κινητό): αλλιώς το κλικ πέφτει πιο πάνω από το κουμπί
    await s.perimene(`document.querySelector('.v3-ea')`, 'ο επιλογέας ακινήτου μπήκε στην κεφαλίδα');
    await s.klik('#v3');
    await s.perimene(`document.querySelector('${GRAMMI}')`, 'το 3D της μελέτης άνοιξε (γραμμή φύλλων μέσα στο #stage)');
    return s;
  } catch (e) { await s.kleise(); throw e; }
}
