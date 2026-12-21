// ΣΥΝ-01 (#56), φάση 3: ΕΞΑΓΩΓΗ .bcfzip (buildingSMART BCF-XML 3.0) με όλα τα θέματα: bcf.version, extensions.xml,
// project.bcfp (προαιρετικά) και ένας φάκελος ανά θέμα (<guid>/markup.bcf, <guid όψης>.bcfv, <guid όψης>.png).
// Το zip το γράφει το ίδιο το module (μέθοδος STORE, CRC-32, ονόματα UTF-8): χωρίς βιβλιοθήκη, χωρίς DOM, ίδιο σε σελίδα
// και σε `node --test`. Ίδιο αποτέλεσμα για ίδια είσοδο (σταθερή ημερομηνία αρχείων), ώστε να συγκρίνεται με sha256.
import { egkyroThema, markupXml, extensionsXml, einaiGuid, xmlKatharo } from './themata.js';
import { egkyroThema3d, arxeiaThematos, EKDOSI_THEMATOS_3D } from './themata_bcf.js';

export const EKDOSI_BCF = '3.0';

const xml = s => xmlKatharo(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const versionXml = () => `<?xml version="1.0" encoding="UTF-8"?>\n<Version VersionId="${EKDOSI_BCF}"/>\n`;

/** project.bcfp (BCF 3.0 project.xsd): ProjectId = Guid, Name προαιρετικό. */
export function projectXml({ guid, onoma = null }) {
  if (!einaiGuid(guid)) throw new Error('ΣΥΝ-01: μη έγκυρο guid έργου');
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<ProjectInfo>',
    ` <Project ProjectId="${guid}">`,
    ...(typeof onoma === 'string' && onoma.trim() ? [`  <Name>${xml(onoma.trim())}</Name>`] : []),
    ' </Project>',
    '</ProjectInfo>',
    '',
  ].join('\n');
}

// ---------- zip (PKWARE APPNOTE 6.3: local header, central directory, end of central directory· μόνο STORE) ----------
const CRC_PINAKAS = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
  return t;
})();
export function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_PINAKAS[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** Ημερομηνία / ώρα MS-DOS (τοπική του zip, χωρίς ζώνη: παίρνουμε UTC για σταθερό αποτέλεσμα). */
function dos(d) {
  const y = Math.min(Math.max(d.getUTCFullYear(), 1980), 2107);
  return {
    ora: (d.getUTCHours() << 11) | (d.getUTCMinutes() << 5) | (d.getUTCSeconds() >> 1),
    mera: ((y - 1980) << 9) | ((d.getUTCMonth() + 1) << 5) | d.getUTCDate(),
  };
}

/**
 * Αρχεία → zip (Uint8Array). Κάθε αρχείο: {onoma, dedomena: Uint8Array}. Χωρίς συμπίεση (τα PNG είναι ήδη συμπιεσμένα,
 * τα XML μικρά). Όριο: 65535 αρχεία, 4 GB (χωρίς ZIP64).
 */
export function zipStore(arxeia, { imerominia = new Date(Date.UTC(1980, 0, 1)) } = {}) {
  const enc = new TextEncoder(), { ora, mera } = dos(imerominia);
  if (arxeia.length > 0xffff) throw new Error('ΣΥΝ-01: πάρα πολλά αρχεία για zip χωρίς ZIP64');
  const topika = [], kentrika = [];
  let thesi = 0;
  const onomata = new Set();
  for (const a of arxeia) {
    if (typeof a.onoma !== 'string' || !a.onoma || a.onoma.startsWith('/') || a.onoma.includes('..') || a.onoma.includes('\\')) throw new Error(`ΣΥΝ-01: μη έγκυρο όνομα αρχείου «${a.onoma}»`);
    if (onomata.has(a.onoma)) throw new Error(`ΣΥΝ-01: διπλό αρχείο «${a.onoma}»`);
    onomata.add(a.onoma);
    const on = enc.encode(a.onoma), d = a.dedomena, crc = crc32(d);
    const k = new Uint8Array(30 + on.length), v = new DataView(k.buffer);
    v.setUint32(0, 0x04034b50, true); v.setUint16(4, 20, true); v.setUint16(6, 0x0800, true); v.setUint16(8, 0, true);
    v.setUint16(10, ora, true); v.setUint16(12, mera, true); v.setUint32(14, crc, true);
    v.setUint32(18, d.length, true); v.setUint32(22, d.length, true); v.setUint16(26, on.length, true); v.setUint16(28, 0, true);
    k.set(on, 30);
    const c = new Uint8Array(46 + on.length), w = new DataView(c.buffer);
    w.setUint32(0, 0x02014b50, true); w.setUint16(4, 20, true); w.setUint16(6, 20, true); w.setUint16(8, 0x0800, true);
    w.setUint16(10, 0, true); w.setUint16(12, ora, true); w.setUint16(14, mera, true); w.setUint32(16, crc, true);
    w.setUint32(20, d.length, true); w.setUint32(24, d.length, true); w.setUint16(28, on.length, true);
    w.setUint32(42, thesi, true);
    c.set(on, 46);
    topika.push(k, d); kentrika.push(c);
    thesi += k.length + d.length;
  }
  const megethosK = kentrika.reduce((s, c) => s + c.length, 0);
  const telos = new Uint8Array(22), t = new DataView(telos.buffer);
  t.setUint32(0, 0x06054b50, true); t.setUint16(8, arxeia.length, true); t.setUint16(10, arxeia.length, true);
  t.setUint32(12, megethosK, true); t.setUint32(16, thesi, true);
  if (thesi + megethosK > 0xffffffff) throw new Error('ΣΥΝ-01: zip πάνω από 4 GB');
  const out = new Uint8Array(thesi + megethosK + 22);
  let i = 0;
  for (const m of [...topika, ...kentrika, telos]) { out.set(m, i); i += m.length; }
  return out;
}

const apoBase64 = dataUrl => {
  const b = atob(dataUrl.slice(dataUrl.indexOf(',') + 1));
  const u = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  return u;
};

/**
 * Τα αρχεία του .bcfzip (χωρίς πακετάρισμα): για έλεγχο και για τα τεστ.
 * themata: θέματα 3D (themata_bcf, με όψεις / στιγμιότυπα / σχόλια) ή σκέτα θέματα ευρημάτων (themata.js, μόνο markup).
 * Άκυρο θέμα ή διπλό guid ⇒ σφάλμα: η εξαγωγή δεν «πετά» σιωπηλά θέματα.
 * ypsosOrofou(orofos) → μέτρα (προαιρετικό, ΘΕΜ-ΠΙΝΕΖΑ #231): ύψος της γραμμής Α→Β των θεμάτων της κάτοψης (BCF Lines).
 */
export function arxeiaBcf(themata, { ergo = null, ypsosOrofou = null } = {}) {
  if (!Array.isArray(themata)) throw new Error('ΣΥΝ-01: τα θέματα πρέπει να είναι πίνακας');
  const enc = new TextEncoder(), kathara = [], arxeia = [], guids = new Set();
  themata.forEach((x, i) => {
    let lista, thema;
    if (x?.v === EKDOSI_THEMATOS_3D && x.thema) {
      const t = egkyroThema3d(x);
      if (!t) throw new Error(`ΣΥΝ-01: μη έγκυρο θέμα 3D στη θέση ${i}`);
      thema = t.thema; lista = arxeiaThematos(t, { ypsosOrofou });
    } else {
      thema = egkyroThema(x);
      if (!thema) throw new Error(`ΣΥΝ-01: μη έγκυρο θέμα στη θέση ${i}`);
      lista = [{ onoma: `${thema.guid}/markup.bcf`, keimeno: markupXml(thema) }];
    }
    if (guids.has(thema.guid)) throw new Error(`ΣΥΝ-01: διπλό θέμα ${thema.guid}`);
    guids.add(thema.guid); kathara.push(thema); arxeia.push(...lista);
  });
  return [
    { onoma: 'bcf.version', dedomena: enc.encode(versionXml()) },
    { onoma: 'extensions.xml', dedomena: enc.encode(extensionsXml(kathara)) },
    ...(ergo ? [{ onoma: 'project.bcfp', dedomena: enc.encode(projectXml(ergo)) }] : []),
    ...arxeia.map(a => ({ onoma: a.onoma, dedomena: a.dataUrl ? apoBase64(a.dataUrl) : enc.encode(a.keimeno) })),
  ];
}

/** Όλα τα θέματα → .bcfzip (Uint8Array). Στη σελίδα: new Blob([bcfzip(…)], {type: 'application/octet-stream'}). */
export const bcfzip = (themata, { ergo = null, imerominia, ypsosOrofou = null } = {}) =>
  zipStore(arxeiaBcf(themata, { ergo, ypsosOrofou }), { imerominia });
