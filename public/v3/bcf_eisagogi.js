// ΘΕΜ-BCF-ΕΙΣ-01 (γραμμή (l) της 3D Φάσης 2, συνέχεια των θεμάτων ελέγχου): ΕΙΣΑΓΩΓΗ .bcfzip (buildingSMART BCF-XML 3.0, και 2.0 / 2.1 που
// βγάζουν ακόμη Revit / BIMcollab / Solibri) στα ΙΔΙΑ θέματα που ήδη έχουμε: θέμα 3D (themata_bcf.egkyroThema3d) όταν το
// θέμα έχει στοιχείο και έγκυρη όψη, αλλιώς σκέτο θέμα (themata.egkyroThema). Κανένα δεύτερο μοντέλο, καμία αποθήκη: ΠΟΥ
// γράφονται τα θέματα το αποφασίζει η σελίδα (themata_vasi.eggrafiApoThema). Χωρίς βιβλιοθήκη και χωρίς DOM: το zip
// (STORE + DEFLATE μέσω DecompressionStream) και το XML τα διαβάζει το ίδιο το module, ίδιο σε σελίδα και σε `node --test`.
// Τίποτα δεν χάνεται σιωπηλά: θέμα που δεν περνά → aporrifthikan [{fakelos, guid, logos}]· τιμή που άλλαξε (άγνωστος τύπος,
// ξένος υπεύθυνος, πολύ μεγάλο κείμενο, στιγμιότυπο JPG …) → proeidopoiiseis [{guid, minima}].
import { egkyroThema, einaiGuid, einaiIfcGuid, einaiImerominia, TYPOI, KATASTASEIS, SOVAROTITES, EIDIKOTITES, ONOMATA_EIDIKOTITON, EKDOSI_THEMATOS } from './themata.js';
import { egkyroThema3d, egkyroSxolio, EKDOSI_THEMATOS_3D, KANONAS_DIORTHOSIS, ORIO_STIGMIOTYPOU } from './themata_bcf.js';
import { egkyriOpsi, kathariArthroseis, logosAkyrisOpsis, EKDOSI_OPSIS } from './logiki.js';
import { crc32 } from './bcfzip.js';

/** Εκδόσεις BCF που διαβάζονται (bcf.version VersionId). */
export const EKDOSEIS_BCF = Object.freeze(['2.0', '2.1', '3.0']);
/** Όρια, ώστε ένα κακό ή κακόβουλο αρχείο (zip bomb) να μη γονατίσει τον φυλλομετρητή. */
export const ORIA_ZIP = Object.freeze({ arxeia: 20_000, arxeio: 50 * 1024 * 1024, synolo: 300 * 1024 * 1024 });
export const ORIO_THEMATON = 5000;
/** Απόσταση στόχου (μ.) για όψη από BCF: το BCF έχει μόνο θέση και κατεύθυνση κάμερας, όχι στόχο (= kameraApoBcf). */
export const APOSTASI_STOXOU_BCF = 10;

export class SfalmaBcf extends Error {}
const sfalma = m => new SfalmaBcf(`ΘΕΜ-BCF: ${m}`);

// ---------- zip (PKWARE APPNOTE 6.3: end of central directory → central directory → local header· STORE και DEFLATE) ----------

function telosKentrikou(v) {
  for (let i = v.byteLength - 22; i >= Math.max(0, v.byteLength - 22 - 0xffff); i--) if (v.getUint32(i, true) === 0x06054b50) return i;
  throw sfalma('το αρχείο δεν είναι zip (λείπει το τέλος του central directory)');
}

const asfales = onoma => !onoma.startsWith('/') && !onoma.includes('\\') && !/^[A-Za-z]:/.test(onoma) && !onoma.split('/').some(m => m === '..' || m === '.');

async function apsympiesi(dedomena, megethos) {
  const roi = new ReadableStream({ start(c) { c.enqueue(dedomena); c.close(); } }).pipeThrough(new DecompressionStream('deflate-raw'));
  const r = roi.getReader(), out = new Uint8Array(megethos);
  let n = 0;
  try {
    for (;;) {
      const { done, value } = await r.read();
      if (done) break;
      if (n + value.length > megethos) throw sfalma('αρχείο του zip μεγαλύτερο από όσο δηλώνει');
      out.set(value, n); n += value.length;
    }
  } catch (e) {
    r.cancel().catch(() => {});
    throw e instanceof SfalmaBcf ? e : sfalma(`χαλασμένη συμπίεση (${e.message})`);
  }
  if (n !== megethos) throw sfalma('αρχείο του zip μικρότερο από όσο δηλώνει');
  return out;
}

/**
 * zip (Uint8Array / ArrayBuffer) → Map<όνομα, Uint8Array>. Μέθοδοι STORE (0) και DEFLATE (8)· έλεγχος CRC-32 και μεγέθους.
 * Σφάλμα (SfalmaBcf) σε: μη zip, ZIP64, κρυπτογράφηση, άλλη μέθοδο, όνομα που βγαίνει από τον φάκελο (.., /, \, C:), διπλό
 * όνομα, όρια ORIA_ZIP. Οι φάκελοι (όνομα με / στο τέλος) παραλείπονται.
 */
export async function diavaseZip(bytes) {
  const z = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const v = new DataView(z.buffer, z.byteOffset, z.byteLength), dec = new TextDecoder('utf-8');
  if (z.length < 22) throw sfalma('το αρχείο δεν είναι zip');
  const e = telosKentrikou(v);
  const n = v.getUint16(e + 10, true), megethosK = v.getUint32(e + 12, true);
  let p = v.getUint32(e + 16, true);
  if (n === 0xffff || p === 0xffffffff || megethosK === 0xffffffff) throw sfalma('ZIP64 δεν υποστηρίζεται');
  if (n > ORIA_ZIP.arxeia) throw sfalma(`πάνω από ${ORIA_ZIP.arxeia} αρχεία`);
  if (p + megethosK > e) throw sfalma('χαλασμένο central directory');
  const out = new Map();
  let synolo = 0;
  for (let i = 0; i < n; i++) {
    if (p + 46 > e || v.getUint32(p, true) !== 0x02014b50) throw sfalma('χαλασμένο central directory');
    const simaies = v.getUint16(p + 8, true), methodos = v.getUint16(p + 10, true), crc = v.getUint32(p + 16, true);
    const symp = v.getUint32(p + 20, true), megethos = v.getUint32(p + 24, true);
    const ln = v.getUint16(p + 28, true), lx = v.getUint16(p + 30, true), lc = v.getUint16(p + 32, true), off = v.getUint32(p + 42, true);
    const onoma = dec.decode(z.subarray(p + 46, p + 46 + ln));
    p += 46 + ln + lx + lc;
    if (symp === 0xffffffff || megethos === 0xffffffff || off === 0xffffffff) throw sfalma('ZIP64 δεν υποστηρίζεται');
    if (!onoma || !asfales(onoma)) throw sfalma(`μη ασφαλές όνομα αρχείου «${onoma}»`);
    if (onoma.endsWith('/')) continue;
    if (simaies & 1) throw sfalma(`κρυπτογραφημένο αρχείο «${onoma}»`);
    if (methodos !== 0 && methodos !== 8) throw sfalma(`άγνωστη μέθοδος συμπίεσης ${methodos} («${onoma}»)`);
    if (out.has(onoma)) throw sfalma(`διπλό αρχείο «${onoma}»`);
    if (megethos > ORIA_ZIP.arxeio || (synolo += megethos) > ORIA_ZIP.synolo) throw sfalma('το zip είναι πολύ μεγάλο');
    if (off + 30 > z.length || v.getUint32(off, true) !== 0x04034b50) throw sfalma(`χαλασμένη τοπική κεφαλίδα «${onoma}»`);
    const arxi = off + 30 + v.getUint16(off + 26, true) + v.getUint16(off + 28, true);
    if (arxi + symp > z.length) throw sfalma(`κομμένο αρχείο «${onoma}»`);
    const akatergo = z.subarray(arxi, arxi + symp);
    if (methodos === 0 && symp !== megethos) throw sfalma(`λάθος μέγεθος «${onoma}»`);
    const d = methodos === 0 ? akatergo.slice() : await apsympiesi(akatergo, megethos);
    if (crc32(d) !== crc) throw sfalma(`λάθος CRC «${onoma}»`);
    out.set(onoma, d);
  }
  return out;
}

// ---------- XML (μικρός αναγνώστης: στοιχεία, attributes, κείμενο, CDATA, οι 5 οντότητες και &#…;· χωρίς DTD) ----------

const ONTOTITES = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" };
function apoOntotites(s) {
  return s.replace(/&(#x[0-9A-Fa-f]+|#[0-9]+|[A-Za-z]+);?/g, (m, k) => {
    if (k[0] === '#') {
      const c = k[1] === 'x' ? parseInt(k.slice(2), 16) : parseInt(k.slice(1), 10);
      if (!(c >= 0 && c <= 0x10ffff) || (c >= 0xd800 && c <= 0xdfff)) throw sfalma(`άκυρη αναφορά χαρακτήρα ${m}`);
      return String.fromCodePoint(c);
    }
    if (!(k in ONTOTITES) || !m.endsWith(';')) throw sfalma(`άγνωστη οντότητα XML ${m}`);
    return ONTOTITES[k];
  });
}
const topiko = onoma => onoma.slice(onoma.indexOf(':') + 1);   // χωρίς πρόθεμα namespace (bcf:Markup → Markup)

/** Κείμενο XML → δέντρο {n: όνομα, a: {attributes}, c: [παιδιά], t: κείμενο}. Σφάλμα σε κακό XML ή DOCTYPE. */
export function diavaseXml(keimeno) {
  const s = String(keimeno).replace(/^\uFEFF/, ''), riza = { n: '', a: {}, c: [], t: '' }, stoiva = [riza];
  let i = 0;
  while (i < s.length) {
    const lt = s.indexOf('<', i);
    const kom = lt < 0 ? s.slice(i) : s.slice(i, lt);
    if (kom) stoiva.at(-1).t += apoOntotites(kom);
    if (lt < 0) break;
    if (s.startsWith('<?', lt)) { i = s.indexOf('?>', lt); if (i < 0) throw sfalma('κομμένο XML'); i += 2; continue; }
    if (s.startsWith('<!--', lt)) { i = s.indexOf('-->', lt); if (i < 0) throw sfalma('κομμένο XML'); i += 3; continue; }
    if (s.startsWith('<![CDATA[', lt)) {
      const t = s.indexOf(']]>', lt); if (t < 0) throw sfalma('κομμένο XML');
      stoiva.at(-1).t += s.slice(lt + 9, t); i = t + 3; continue;
    }
    if (s.startsWith('<!', lt)) throw sfalma('το XML έχει DOCTYPE (δεν επιτρέπεται)');
    const gt = s.indexOf('>', lt);
    if (gt < 0) throw sfalma('κομμένο XML');
    if (s[lt + 1] === '/') {
      const onoma = s.slice(lt + 2, gt).trim(), el = stoiva.pop();
      if (stoiva.length === 0 || el.n !== topiko(onoma)) throw sfalma(`κλείνει το «${onoma}» χωρίς να έχει ανοίξει`);
      i = gt + 1; continue;
    }
    // attribute με « > » μέσα σε εισαγωγικά: βρες το πραγματικό τέλος της ετικέτας
    let t = lt + 1, eis = null;
    for (; t < s.length; t++) {
      const ch = s[t];
      if (eis) { if (ch === eis) eis = null; } else if (ch === '"' || ch === "'") eis = ch; else if (ch === '>') break;
    }
    if (t >= s.length) throw sfalma('κομμένο XML');
    let mesa = s.slice(lt + 1, t);
    const kleisto = mesa.endsWith('/');
    if (kleisto) mesa = mesa.slice(0, -1);
    const m = /^([A-Za-z_][\w.:-]*)/.exec(mesa);
    if (!m) throw sfalma('άκυρο όνομα στοιχείου XML');
    const el = { n: topiko(m[1]), a: {}, c: [], t: '' }, attr = /([A-Za-z_][\w.:-]*)\s*=\s*("([^"]*)"|'([^']*)')/g;
    const ypoloipo = mesa.slice(m[1].length);
    let a, teleftaio = 0;
    while ((a = attr.exec(ypoloipo))) {
      if (ypoloipo.slice(teleftaio, a.index).trim()) throw sfalma(`άκυρο attribute στο «${el.n}»`);
      el.a[topiko(a[1])] = apoOntotites(a[3] ?? a[4]); teleftaio = attr.lastIndex;
    }
    if (ypoloipo.slice(teleftaio).trim()) throw sfalma(`άκυρο attribute στο «${el.n}»`);
    if (stoiva.length > 64) throw sfalma('XML πολύ βαθύ');
    stoiva.at(-1).c.push(el);
    if (!kleisto) stoiva.push(el);
    i = t + 1;
  }
  if (stoiva.length !== 1) throw sfalma(`το «${stoiva.at(-1).n}» δεν κλείνει`);
  const ston = riza.c;
  if (ston.length !== 1) throw sfalma('το XML θέλει ένα ριζικό στοιχείο');
  return ston[0];
}

const paidia = (el, onoma) => (el ? el.c.filter(x => x.n === onoma) : []);
const paidi = (el, onoma) => (el ? el.c.find(x => x.n === onoma) ?? null : null);
const keim = (el, onoma) => { const x = paidi(el, onoma); return x ? x.t.trim() : null; };
const arithmos = (el, onoma) => { const t = keim(el, onoma); const n = t == null || t === '' ? NaN : Number(t); return Number.isFinite(n) ? n : null; };
const simeio = el => { const p = { x: arithmos(el, 'X'), y: arithmos(el, 'Y'), z: arithmos(el, 'Z') }; return el && [p.x, p.y, p.z].every(v => v != null) ? p : null; };

// ---------- αντιστοιχίσεις τιμών (BCF άλλων προγραμμάτων → οι δικές μας λίστες· άγνωστο → προεπιλογή + προειδοποίηση) ----------

const mikra = s => String(s ?? '').trim().toLocaleLowerCase('el').replace(/[\s_-]+/g, ' ');
const pinakas = (lista, ksenes) => {
  const m = new Map(lista.map(x => [mikra(x), x]));
  for (const [k, v] of Object.entries(ksenes)) for (const x of k.split('|')) m.set(mikra(x), v);
  return m;
};
const TYPOS = pinakas(TYPOI, { 'issue|error|fault|problem|defect|warning': 'Πρόβλημα', 'clash|collision': 'Σύγκρουση', 'request|rfi|question': 'Αίτημα', 'remark|comment|info|information|note|suggestion': 'Παρατήρηση' });
const KATASTASI = pinakas(KATASTASEIS, { 'open|new|active|reopened|assigned': 'Ανοιχτό', 'in progress|inprogress|ongoing': 'Σε εξέλιξη', 'resolved|ready for review|review|done|fixed': 'Προς έλεγχο', 'closed|approved|accepted': 'Κλειστό' });
const SOVAROTITA = pinakas(SOVAROTITES, { 'critical|blocker|highest|high|severe|urgent': 'Κρίσιμο', 'major|normal|medium|moderate': 'Σημαντικό', 'minor|low|lowest|trivial': 'Μικρό' });
const YPEFTHYNOS = pinakas(EIDIKOTITES, Object.fromEntries(Object.entries(ONOMATA_EIDIKOTITON).map(([k, v]) => [v, k])));

const kopse = (s, max) => (s.length > max ? s.slice(0, max) : s);
function imerominiaBcf(s) {
  if (typeof s !== 'string' || !s.trim()) return null;
  const t = s.trim();
  if (einaiImerominia(t)) return t;
  const meZoni = /(Z|[+-]\d{2}:?\d{2})$/.test(t) ? t : `${t}Z`;   // xs:dateTime χωρίς ζώνη: ως UTC (όχι τοπική ώρα του φυλλομετρητή)
  const d = Date.parse(meZoni);
  return Number.isNaN(d) ? null : new Date(d).toISOString();
}
const kanonikoGuid = g => (typeof g === 'string' ? g.trim().toLowerCase().replace(/^\{|\}$/g, '') : '');

// ---------- viewpoint (.bcfv, visinfo.xsd) → όψη του logiki.egkyriOpsi ----------

const ifcGuidsComponents = el => paidia(el, 'Component').map(c => c.a.IfcGuid?.trim()).filter(Boolean);

/**
 * Κείμενο .bcfv → {stoixeia: [IfcGuid της Selection], opsi: όψη ή null, logos: γιατί δεν βγήκε όψη, grammes: πλήθος Lines}.
 * Ό,τι δεν έχει το BCF (όροφος, λειτουργία, τομή του viewer, απόσταση στόχου) το δίνει η σελίδα: {orofos, leitourgia, onoma}.
 */
export function opsiApoViewpoint(keimeno, { orofos, leitourgia = 'all', onoma = 'Όψη BCF' } = {}) {
  const r = diavaseXml(keimeno);
  if (r.n !== 'VisualizationInfo') throw sfalma(`το viewpoint δεν είναι VisualizationInfo («${r.n}»)`);
  const comp = paidi(r, 'Components'), vis = paidi(comp, 'Visibility');
  const stoixeia = ifcGuidsComponents(paidi(comp, 'Selection'));
  const dv = vis?.a.DefaultVisibility?.trim().toLowerCase();
  const visibility = { default_visibility: dv == null ? true : dv === 'true' || dv === '1', exceptions: ifcGuidsComponents(paidi(vis, 'Exceptions')).map(ifc_guid => ({ ifc_guid })) };
  const orth = paidi(r, 'OrthogonalCamera'), persp = paidi(r, 'PerspectiveCamera'), c = orth || persp;
  const grammes = paidia(paidi(r, 'Lines'), 'Line').length;
  if (!c) return { stoixeia, opsi: null, logos: 'το viewpoint δεν έχει κάμερα', grammes };
  const koina = { camera_view_point: simeio(paidi(c, 'CameraViewPoint')), camera_direction: simeio(paidi(c, 'CameraDirection')), camera_up_vector: simeio(paidi(c, 'CameraUpVector')), aspect_ratio: arithmos(c, 'AspectRatio') ?? 1 };
  const kamera = orth ? { orthogonal_camera: { ...koina, view_to_world_scale: arithmos(c, 'ViewToWorldScale') } } : { perspective_camera: { ...koina, field_of_view: arithmos(c, 'FieldOfView') } };
  // δικό μας προαιρετικό στοιχείο (εισιτήριο 513): λείπει ή χαλασμένο ⇒ όλα κλειστά, όπως πριν
  // (άμυνα σε βάθος: η εισαγωγή BCF δεν εμπιστεύεται ξένο αρχείο και καθαρίζει ΠΡΩΤΗ, εδώ· η egkyriOpsi ακολουθεί και καθαρίζει δεύτερη)
  const arthroseis = kathariArthroseis(paidia(paidi(r, 'ArthroseisPagonis'), 'Arthrosi').map(a => ({ ifc_guid: a.a.IfcGuid?.trim() || '', timi: a.a.Timi?.trim() ? Number(a.a.Timi) : NaN })));
  const akatergi = {
    v: EKDOSI_OPSIS, onoma: kopse(String(onoma).trim() || 'Όψη BCF', 80), gramma: null, orofos, leitourgia,
    tomi: { orizontia: false, ypsos: null, anapodiOrizontias: false, katheti: null, metra: null, anapodi: false, kouti: null },
    oria: null, apostasi_stoxou: APOSTASI_STOXOU_BCF,
    ...(arthroseis.length ? { arthroseis } : {}),
    bcf: {
      ...kamera,
      clipping_planes: paidia(paidi(r, 'ClippingPlanes'), 'ClippingPlane').map(p => ({ location: simeio(paidi(p, 'Location')), direction: simeio(paidi(p, 'Direction')) })),
      components: { visibility },
    },
  };
  const opsi = egkyriOpsi(akatergi);
  return { stoixeia, opsi, logos: opsi ? null : logosAkyrisOpsis(akatergi), grammes };
}

// ---------- markup.bcf → θέμα ----------

/** Labels / ReferenceLinks: BCF 3.0 = λίστα μέσα σε περιτύλιγμα (<Labels><Label>), BCF 2.x = επαναλαμβανόμενο στοιχείο. */
function lista(topic, exo, mesa) {
  const ex = paidia(topic, exo);
  const times = ex.some(e => e.c.length) ? ex.flatMap(e => paidia(e, mesa)) : ex;
  return [...paidia(topic, mesa), ...times].map(e => e.t.trim()).filter(Boolean);
}

/**
 * Ένα markup.bcf (+ τα αρχεία του φακέλου του) → {thema: θέμα 3D ή σκέτο θέμα} ή {logos}. proeid(minima) = προειδοποίηση.
 * arxeio(onoma) → Uint8Array ή undefined (αρχείο του ίδιου φακέλου).
 */
function themaApoMarkup(keimeno, arxeio, epiloges, proeid) {
  const r = diavaseXml(keimeno);
  if (r.n !== 'Markup') return { logos: `το markup.bcf δεν είναι Markup («${r.n}»)` };
  const topic = paidi(r, 'Topic');
  if (!topic) return { logos: 'το markup.bcf δεν έχει Topic' };
  const guid = kanonikoGuid(topic.a.Guid);
  if (!einaiGuid(guid)) return { logos: `μη έγκυρο Guid θέματος «${topic.a.Guid ?? ''}»` };

  const apo = (pin, timi, proepilogi, ti) => {
    if (timi == null || !String(timi).trim()) return proepilogi;
    const x = pin.get(mikra(timi));
    if (!x) proeid(`${ti} «${timi}» άγνωστο: μπήκε «${proepilogi}»`);
    return x ?? proepilogi;
  };
  const typos = apo(TYPOS, topic.a.TopicType, 'Πρόβλημα', 'ο τύπος');
  const katastasi = apo(KATASTASI, topic.a.TopicStatus, 'Ανοιχτό', 'η κατάσταση');
  const sovarotita = apo(SOVAROTITA, keim(topic, 'Priority'), 'Σημαντικό', 'η σοβαρότητα');
  const ypefthynos = apo(YPEFTHYNOS, keim(topic, 'AssignedTo'), epiloges.ypefthynos, 'ο υπεύθυνος');

  let titlos = keim(topic, 'Title') ?? '';
  if (!titlos) return { logos: 'το θέμα δεν έχει τίτλο' };
  if (titlos.length > 200) { titlos = kopse(titlos, 200); proeid('ο τίτλος κόπηκε στους 200 χαρακτήρες'); }
  let perigrafi = keim(topic, 'Description') || null;
  if (perigrafi && perigrafi.length > 4000) { perigrafi = kopse(perigrafi, 4000); proeid('η περιγραφή κόπηκε στους 4000 χαρακτήρες'); }
  let syggrafeas = keim(topic, 'CreationAuthor') || epiloges.syggrafeas;
  if (syggrafeas.length > 80) { syggrafeas = kopse(syggrafeas, 80); proeid('ο συγγραφέας κόπηκε στους 80 χαρακτήρες'); }
  const dimiourgia = imerominiaBcf(keim(topic, 'CreationDate'));
  if (!dimiourgia) return { logos: 'το θέμα δεν έχει έγκυρη ημερομηνία δημιουργίας (CreationDate)' };

  // Κανόνας: 1ο Label = κωδικός, 2ο = άρθρο (όπως τα γράφει το themata.etiketes)· χωρίς Labels = θέμα με το χέρι (ΘΕΜ-01).
  const labels = lista(topic, 'Labels', 'Label');
  if (labels.length > 2) proeid(`κρατήθηκαν οι 2 πρώτες ετικέτες από ${labels.length}`);
  const kanonas = labels.length
    ? { kodikos: kopse(labels[0], 40), arthro: kopse(labels[1] ?? labels[0], 120), syndesmoi: [] }
    : { ...KANONAS_DIORTHOSIS, syndesmoi: [] };
  for (const l of lista(topic, 'ReferenceLinks', 'ReferenceLink')) {
    let ok = false;
    try { ok = ['http:', 'https:'].includes(new URL(l).protocol); } catch { /* όχι σύνδεσμος */ }
    if (ok && kanonas.syndesmoi.length < 10) kanonas.syndesmoi.push(l); else proeid(`ο σύνδεσμος «${kopse(l, 80)}» δεν μπήκε`);
  }

  // Όψεις: BCF 3.0 = Topic > Viewpoints > ViewPoint· BCF 2.x = Markup > Viewpoints (ένα στοιχείο ανά όψη).
  const vp3 = paidia(paidi(topic, 'Viewpoints'), 'ViewPoint'), vp2 = paidia(r, 'Viewpoints').filter(v => v.a.Guid);
  const opseis = [], stoixeia = new Set();
  for (const v of [...vp3, ...vp2]) {
    const g = kanonikoGuid(v.a.Guid);
    const onomaVp = keim(v, 'Viewpoint') || (vp2.length ? 'viewpoint.bcfv' : `${g}.bcfv`);
    const d = arxeio(onomaVp);
    if (!einaiGuid(g) || opseis.some(o => o.guid === g)) { proeid(`όψη με μη έγκυρο ή διπλό Guid «${v.a.Guid ?? ''}» δεν μπήκε`); continue; }
    if (!d) { proeid(`λείπει το αρχείο όψης «${onomaVp}»`); continue; }
    let apot;
    try { apot = opsiApoViewpoint(new TextDecoder().decode(d), { orofos: epiloges.orofos, leitourgia: epiloges.leitourgia, onoma: titlos }); } catch (e) { proeid(`η όψη «${onomaVp}» δεν διαβάζεται: ${e.message}`); continue; }
    for (const s of apot.stoixeia) stoixeia.add(s);
    if (apot.grammes) proeid('οι γραμμές (Lines) της όψης δεν εισάγονται');
    if (!apot.opsi) { proeid(`η όψη «${onomaVp}» δεν μπήκε: ${apot.logos}`); continue; }
    const asxeta = apot.opsi.bcf.components.visibility.exceptions.filter(e => !einaiIfcGuid(e.ifc_guid)).length;
    if (asxeta) { proeid(`η όψη «${onomaVp}» δεν μπήκε: ${asxeta} εξαιρέσεις ορατότητας χωρίς IfcGuid`); continue; }
    let stigmiotypo = null;
    const onomaSn = keim(v, 'Snapshot');
    if (onomaSn) {
      const png = arxeio(onomaSn);
      if (!png) proeid(`λείπει το στιγμιότυπο «${onomaSn}»`);
      else if (!(png[0] === 0x89 && png[1] === 0x50 && png[2] === 0x4e && png[3] === 0x47)) proeid(`το στιγμιότυπο «${onomaSn}» δεν είναι PNG και δεν μπήκε`);
      else {
        const url = `data:image/png;base64,${base64(png)}`;
        if (url.length > ORIO_STIGMIOTYPOU) proeid(`το στιγμιότυπο «${onomaSn}» είναι πολύ μεγάλο και δεν μπήκε`); else stigmiotypo = url;
      }
    }
    opseis.push({ guid: g, opsi: apot.opsi, stigmiotypo });
    if (opseis.length === 20) { proeid('κρατήθηκαν οι 20 πρώτες όψεις'); break; }
  }

  const st = [...stoixeia].filter(einaiIfcGuid);
  if (st.length < stoixeia.size) proeid(`${stoixeia.size - st.length} επιλεγμένα στοιχεία χωρίς έγκυρο IfcGuid δεν μπήκαν`);
  if (st.length > 1000) { st.length = 1000; proeid('κρατήθηκαν τα 1000 πρώτα στοιχεία'); }
  const thema = egkyroThema({ v: EKDOSI_THEMATOS, guid, typos, katastasi, titlos, sovarotita, kanonas, ypefthynos, syggrafeas, dimiourgia, perigrafi, stoixeia: st });
  if (!thema) return { logos: 'το θέμα δεν περνά τον έλεγχο του μοντέλου θεμάτων' };

  // Σχόλια: BCF 3.0 = Topic > Comments > Comment· BCF 2.x = Markup > Comment.
  const gOpseon = opseis.map(o => o.guid), sxolia = [];
  for (const c of [...paidia(paidi(topic, 'Comments'), 'Comment'), ...paidia(r, 'Comment')]) {
    let keimeno = keim(c, 'Comment') ?? '';
    const sg = kanonikoGuid(c.a.Guid);
    if (!keimeno) { proeid('σχόλιο χωρίς κείμενο δεν μπήκε'); continue; }
    if (keimeno.length > 4000) { keimeno = kopse(keimeno, 4000); proeid('σχόλιο κόπηκε στους 4000 χαρακτήρες'); }
    let opsi = kanonikoGuid(paidi(c, 'Viewpoint')?.a.Guid) || null;
    if (opsi && !gOpseon.includes(opsi)) { proeid('σχόλιο έδειχνε όψη που δεν μπήκε: κρατήθηκε χωρίς όψη'); opsi = null; }
    const sxolio = egkyroSxolio({ guid: sg, syggrafeas: kopse(keim(c, 'Author') || epiloges.syggrafeas, 80), imerominia: imerominiaBcf(keim(c, 'Date')), keimeno, opsi }, gOpseon);
    if (!sxolio || sxolia.some(x => x.guid === sxolio.guid)) { proeid(`σχόλιο «${kopse(keimeno, 40)}» δεν μπήκε (Guid, συγγραφέας ή ημερομηνία)`); continue; }
    sxolia.push(sxolio);
  }
  if (sxolia.length > 500) { sxolia.length = 500; proeid('κρατήθηκαν τα 500 πρώτα σχόλια'); }

  if (opseis.length && thema.stoixeia.length) {
    const t3 = egkyroThema3d({ v: EKDOSI_THEMATOS_3D, thema, opseis, sxolia, akinito: null });
    if (t3) return { thema: t3 };
  }
  // Χωρίς στοιχείο ή χωρίς όψη δεν είναι θέμα 3D (egkyroThema3d)· μένει σκέτο θέμα, όπως τα ευρήματα του ελέγχου.
  proeid(opseis.length ? 'χωρίς επιλεγμένο στοιχείο: μπήκε ως θέμα χωρίς 3D' : 'χωρίς έγκυρη όψη: μπήκε ως θέμα χωρίς 3D');
  if (sxolia.length) proeid(`${sxolia.length} σχόλια δεν μπήκαν (μόνο τα θέματα 3D έχουν συζήτηση)`);
  return { thema };
}

function base64(u) {
  let s = '';
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000));
  return btoa(s);
}

/**
 * .bcfzip (Uint8Array / ArrayBuffer) → { ekdosi, themata, aporrifthikan: [{fakelos, guid, logos}], proeidopoiiseis: [{guid, minima}] }.
 * themata: θέματα 3D (themata_bcf) ή σκέτα θέματα (themata.js), ίδια μορφή με την είσοδο του bcfzip (round-trip).
 * epiloges.orofos (υποχρεωτικό) / leitourgia: ο όροφος και η λειτουργία του viewer για τις όψεις (το BCF δεν τα έχει)·
 * ypefthynos / syggrafeas: προεπιλογές όταν το BCF δεν έχει ή έχει ξένη τιμή.
 * Σφάλμα (SfalmaBcf) μόνο όταν όλο το αρχείο δεν διαβάζεται (όχι zip, όχι BCF, άγνωστη έκδοση).
 */
export async function eisagogiBcf(bytes, { orofos, leitourgia = 'all', ypefthynos = EIDIKOTITES[0], syggrafeas = 'BCF' } = {}) {
  if (typeof orofos !== 'string' || !orofos.trim()) throw sfalma('χρειάζεται ο όροφος για τις όψεις');
  if (!EIDIKOTITES.includes(ypefthynos)) throw sfalma('άγνωστος προεπιλεγμένος υπεύθυνος');
  let arxeia = await diavaseZip(bytes);
  // Μερικά εργαλεία βάζουν όλο το BCF μέσα σε έναν φάκελο: βγάλε τον.
  if (!arxeia.has('bcf.version')) {
    const pr = [...arxeia.keys()].find(k => k.endsWith('/bcf.version') && k.split('/').length === 2)?.slice(0, -'bcf.version'.length);
    if (pr && [...arxeia.keys()].every(k => k.startsWith(pr))) arxeia = new Map([...arxeia].map(([k, d]) => [k.slice(pr.length), d]));
  }
  const ver = arxeia.get('bcf.version');
  if (!ver) throw sfalma('δεν είναι BCF (λείπει το bcf.version)');
  const v = diavaseXml(new TextDecoder().decode(ver));
  const ekdosi = (v.n === 'Version' ? v.a.VersionId : '')?.trim() ?? '';
  if (!EKDOSEIS_BCF.includes(ekdosi)) throw sfalma(`άγνωστη έκδοση BCF «${ekdosi}» (διαβάζονται ${EKDOSEIS_BCF.join(', ')})`);

  const epiloges = { orofos: orofos.trim(), leitourgia, ypefthynos, syggrafeas };
  const themata = [], aporrifthikan = [], proeidopoiiseis = [], guids = new Set();
  const fakeloi = [...arxeia.keys()].filter(k => /^[^/]+\/markup\.bcf$/.test(k)).map(k => k.slice(0, -'/markup.bcf'.length));   // σειρά του zip = σειρά του προγράμματος που το έγραψε
  if (fakeloi.length > ORIO_THEMATON) throw sfalma(`πάνω από ${ORIO_THEMATON} θέματα`);
  for (const fakelos of fakeloi) {
    let guid = kanonikoGuid(fakelos);
    const proeid = minima => proeidopoiiseis.push({ guid, minima });
    let apot;
    try {
      apot = themaApoMarkup(new TextDecoder().decode(arxeia.get(`${fakelos}/markup.bcf`)), onoma => arxeia.get(`${fakelos}/${onoma}`), epiloges, proeid);
    } catch (e) {
      apot = { logos: e instanceof SfalmaBcf ? e.message : `δεν διαβάζεται (${e.message})` };
    }
    const t = apot.thema?.thema ?? apot.thema;
    if (t) guid = t.guid;
    if (t && guids.has(t.guid)) apot = { logos: 'διπλό θέμα (ίδιο Guid)' };
    if (!apot.thema) { aporrifthikan.push({ fakelos, guid, logos: apot.logos }); continue; }
    guids.add(guid); themata.push(apot.thema);
  }
  return { ekdosi, themata, aporrifthikan, proeidopoiiseis };
}
