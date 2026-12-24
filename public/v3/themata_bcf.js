// ΘΕΜ-01 (#61), φάση 1: ΘΕΜΑ ΔΙΟΡΘΩΣΗΣ πάνω στο 3D = BCF 3.0 Topic + Viewpoint(s) + Comment(s), ένα προς ένα (buildingSMART
// BCF-XML 3.0: markup.xsd, visinfo.xsd). Καθαρή λογική, χωρίς DOM και χωρίς three (ελέγχεται με `node --test`)· το ΙΔΙΟ module
// για κάθε 3D του site (Κ-099): ο viewer δίνει μόνο έναν μικρό προσαρμογέα (prosarmogeas_v3.js για το v3).
// Το θέμα (τίτλος, σοβαρότητα, κανόνας, υπεύθυνος, κατάσταση) είναι αυτό του themata.js (ΣΥΝ-01)· η ΟΨΗ είναι αυτή του
// logiki.egkyriOpsi (κάμερα + τομές + ορατότητα σε άξονες IFC), την οποία χρησιμοποιούν ήδη οι αποθηκευμένες όψεις.
import { egkyroThema, markupXml, KODIKOS_XEIROKINITOU, TYPOI_XEIROKINITON, xmlKatharo, KATASTASEIS, neoGuid, einaiGuid, einaiIfcGuid, einaiImerominia, SOVAROTITES, EIDIKOTITES, EKDOSI_THEMATOS } from './themata.js';
import { egkyriOpsi, gidLista } from './logiki.js';
import { egkyroPlaisio } from './plaisio_thematos.js';
import { egkyriEntoli, pediaThematos } from './entoles.js';

// Ένα στοιχείο της προβολής μπορεί να έχει gid = λίστα GlobalId (ενωμένα κομμάτια, #46/#147)· το BCF θέλει ΕΝΑ IfcGuid ανά
// Component. Μη λίστα περνά όπως είναι, ώστε ό,τι δεν είναι IfcGuid να απορρίπτεται και όχι να χάνεται σιωπηλά.
const ifcGuids = g => (Array.isArray(g) ? gidLista(g) : [g]);

export const EKDOSI_THEMATOS_3D = 1;
/** ΜΕΛ-ΘΕΜ-01 (#490): όψη του 3D όπου μπήκε το θέμα (μόνο από τη σελίδα μελέτης· το 3D του κτιρίου δεν τη γράφει). */
export const STYL_THEMATON = Object.freeze(['sxhmatiko', 'realistiko']);
/** Κανόνας των εντολών διόρθωσης από το 3D (Labels του BCF): ο κωδικός της εργασίας. */
export const KANONAS_DIORTHOSIS = Object.freeze({ kodikos: KODIKOS_XEIROKINITOU, arthro: 'Εντολή διόρθωσης από το 3D', syndesmoi: [] });
/** Κατάσταση που σημαίνει «εγκρίθηκε / εφαρμόστηκε»: την ορίζει μόνο όποιος εγκρίνει (σημ. 7). */
export const KATASTASI_EGKRISIS = 'Κλειστό';
/** Στιγμιότυπο: PNG σε data URL, έως ~1 MB κειμένου (όριο εγγράφου της βάσης στο πλάνο Spark). */
export const ORIO_STIGMIOTYPOU = 1_000_000;
const PNG_RE = /^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/;

const keimeno = (s, max) => typeof s === 'string' && s.trim().length > 0 && s.length <= max;

/** Σχόλιο (BCF Comment: ποιος / πότε / τι, προαιρετικά δεμένο με όψη του θέματος) → καθαρό αντίγραφο ή null. */
export function egkyroSxolio(c, guidOpseon = []) {
  if (!c || !einaiGuid(c.guid) || !keimeno(c.syggrafeas, 80) || !einaiImerominia(c.imerominia) || !keimeno(c.keimeno, 4000)) return null;
  if (c.opsi != null && !guidOpseon.includes(c.opsi)) return null;
  return { guid: c.guid, syggrafeas: c.syggrafeas.trim(), imerominia: c.imerominia, keimeno: c.keimeno.trim(), opsi: c.opsi ?? null };
}

/** Όριο συντεταγμένων κάτοψης (μ.): πολύ πέρα από κάθε έργο, ώστε να κόβονται μόνο τα σκουπίδια. */
const ORIO_KATOPSIS = 1e6;

const arithmos = v => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= ORIO_KATOPSIS;
const xiliosta = v => Math.round(v * 1000) / 1000 + 0;   // στο χιλιοστό, ποτέ «−0»

/**
 * ΚΑΤ-ΕΡΓ-01 (Γιώργος 21/12/2026): το σημείο ενός θέματος που καρφώθηκε πάνω στην κάτοψη 2D → καθαρό αντίγραφο ή null.
 * {x, y} σε μέτρα του έργου (ίδιες συντεταγμένες με τα πολύγωνα της κάτοψης και το epilogi.apoKatopsi), στρογγυλά στο χιλιοστό,
 * και orofos = ο όροφος της κάτοψης (κείμενο). Ζει μέσα στο json του θέματος: ίδια εγγραφή της βάσης, ίδιοι κανόνες.
 * ΘΕΜ-ΠΙΝΕΖΑ (#231): προαιρετικό δεύτερο σημείο b = {x, y} στον ίδιο όροφο, για «από εδώ ως εκεί» (Α→Β). Άκυρο b = άκυρο
 * σημείο (όχι σιωπηλή απώλεια)· b ίδιο με το Α (στο χιλιοστό) φεύγει: δεν είναι γραμμή.
 */
export function egkyroSimeioKatopsis(s) {
  if (!s || typeof s !== 'object') return null;
  if (![s.x, s.y].every(arithmos)) return null;
  const orofos = typeof s.orofos === 'number' && Number.isFinite(s.orofos) ? String(s.orofos) : s.orofos;
  if (typeof orofos !== 'string' || !orofos.trim() || orofos.length > 40) return null;
  const a = { x: xiliosta(s.x), y: xiliosta(s.y), orofos: orofos.trim() };
  if (s.b == null) return a;
  if (typeof s.b !== 'object' || ![s.b.x, s.b.y].every(arithmos)) return null;
  const b = { x: xiliosta(s.b.x), y: xiliosta(s.b.y) };
  return b.x === a.x && b.y === a.y ? a : { ...a, b };
}

/**
 * ΘΕΜ-ΠΙΝΕΖΑ (#231): δύο κλικ στην κάτοψη (Α, Β = {x, y, orofos}) → σημείο κάτοψης με b, ή null. Το Β πρέπει να είναι στον
 * ΙΔΙΟ όροφο με το Α (μία γραμμή = μία κάτοψη)· Β ίδιο με το Α δίνει απλό σημείο.
 */
export function grammiKatopsis(a, b) {
  const A = egkyroSimeioKatopsis(a), B = egkyroSimeioKatopsis(b);
  if (!A || !B || A.orofos !== B.orofos) return null;
  return egkyroSimeioKatopsis({ x: A.x, y: A.y, orofos: A.orofos, b: { x: B.x, y: B.y } });
}

/** Μήκος Α→Β του σημείου κάτοψης σε μέτρα (στο χιλιοστό) ή null όταν είναι ένα σημείο. */
export function mikosKatopsis(s) {
  const k = egkyroSimeioKatopsis(s);
  return k?.b ? xiliosta(Math.hypot(k.b.x - k.x, k.b.y - k.y)) : null;
}

/**
 * Θέμα 3D από την αποθήκη / από σύνδεσμο / πριν την εξαγωγή → καθαρό αντίγραφο ή null.
 * ΥΠΟΧΡΕΩΤΙΚΑ: έγκυρο θέμα, ΕΝΑ τουλάχιστον στοιχείο (IfcGuid) και ΜΙΑ τουλάχιστον έγκυρη όψη. Χωρίς αυτά η εντολή δεν
 * δείχνει πού είναι το πρόβλημα, άρα δεν περνά. ΚΑΤ-ΕΡΓ-01: θέμα καρφωμένο στην κάτοψη (katopsi = {x, y, orofos}) δείχνει το
 * πού με το σημείο του, άρα περνά και χωρίς στοιχείο (σημείο της κάτοψης χωρίς στοιχείο 3D από κάτω). Άκυρο σημείο = άκυρο θέμα.
 * ΘΕΜ-ΠΛΑΙΣΙΟ: plaisio = το αυτόματο πλαίσιο της δημιουργίας (plaisio_thematos.egkyroPlaisio). Είναι μόνο πληροφορία: άκυρο
 * πλαίσιο φεύγει σιωπηλά, το θέμα ΔΕΝ χάνεται.
 */
export function egkyroThema3d(x) {
  if (!x || x.v !== EKDOSI_THEMATOS_3D) return null;
  const thema = egkyroThema(x.thema);
  const katopsi = x.katopsi == null ? null : egkyroSimeioKatopsis(x.katopsi);
  if (x.katopsi != null && !katopsi) return null;
  if (!thema || (thema.stoixeia.length === 0 && !katopsi)) return null;
  if (!Array.isArray(x.opseis) || x.opseis.length === 0 || x.opseis.length > 20) return null;
  const opseis = [];
  for (const o of x.opseis) {
    const opsi = egkyriOpsi(o?.opsi);
    if (!opsi || !einaiGuid(o.guid) || opseis.some(p => p.guid === o.guid)) return null;
    if (!opsi.bcf.components.visibility.exceptions.every(e => einaiIfcGuid(e.ifc_guid))) return null;
    if (o.stigmiotypo != null && !(typeof o.stigmiotypo === 'string' && o.stigmiotypo.length <= ORIO_STIGMIOTYPOU && PNG_RE.test(o.stigmiotypo))) return null;
    opseis.push({ guid: o.guid, opsi, stigmiotypo: o.stigmiotypo ?? null });
  }
  const g = opseis.map(o => o.guid), sxolia = x.sxolia ?? [];
  if (!Array.isArray(sxolia) || sxolia.length > 500) return null;
  const kathara = sxolia.map(c => egkyroSxolio(c, g));
  if (kathara.includes(null)) return null;
  if (x.akinito != null && !keimeno(x.akinito, 40)) return null;
  if (x.styl != null && !STYL_THEMATON.includes(x.styl)) return null;
  const plaisio = x.plaisio == null ? null : egkyroPlaisio(x.plaisio);
  // ΔΙΑΓ-02 (#431): εντολή μοντέλου (entoles.js). Άκυρη εντολή = άκυρο θέμα (η εντολή είναι το νόημα του θέματος)· και τα
  // στοιχεία της πρέπει να είναι ακριβώς τα στοιχεία του θέματος (BCF Selection), ώστε το script να σβήσει ό,τι δείχνει η όψη.
  const entoli = x.entoli == null ? null : egkyriEntoli(x.entoli);
  if (x.entoli != null && (!entoli || entoli.guids.length !== thema.stoixeia.length || !entoli.guids.every(g => thema.stoixeia.includes(g)))) return null;
  return { v: EKDOSI_THEMATOS_3D, thema, opseis, sxolia: kathara, akinito: x.akinito ?? null, ...(x.styl ? { styl: x.styl } : {}), ...(katopsi ? { katopsi } : {}), ...(plaisio ? { plaisio } : {}), ...(entoli ? { entoli } : {}) };
}

/**
 * ΔΙΑΓ-02 (#431): νέο θέμα ΕΝΤΟΛΗΣ ΜΟΝΤΕΛΟΥ (entoles.js, π.χ. { entoli: 'diagrafi', guid, … }): τύπος της εντολής («Διαγραφή»),
 * «Ανοιχτό», viewpoint με Selection = τα στοιχεία της εντολής, στιγμιότυπο, όροφος στον τίτλο. Φέρον ⇒ Κρίσιμο + Στατική.
 * @returns έγκυρο θέμα 3D ή null
 */
export function themaEntolis({
  entoli, opsi, stigmiotypo = null, syggrafeas, ypefthynos = 'Α', akinito = null, plaisio = null,
  guid = neoGuid(), guidOpsis = neoGuid(), dimiourgia = new Date().toISOString(),
}) {
  const p = pediaThematos(entoli, { ypefthynos });
  if (!p) return null;
  return egkyroThema3d({
    v: EKDOSI_THEMATOS_3D,
    thema: {
      v: EKDOSI_THEMATOS, guid, typos: p.typos, katastasi: 'Ανοιχτό', titlos: p.titlos, sovarotita: p.sovarotita, kanonas: p.kanonas,
      ypefthynos: p.ypefthynos, syggrafeas, dimiourgia, perigrafi: p.perigrafi, stoixeia: p.stoixeia,
    },
    opseis: [{ guid: guidOpsis, opsi, stigmiotypo }],
    sxolia: [],
    akinito,
    plaisio,
    entoli: p.entoli,
  });
}

/**
 * Νέα ΕΝΤΟΛΗ ΔΙΟΡΘΩΣΗΣ από το 3D: τίτλος + κείμενο εντολής, δεμένη με τα επιλεγμένα στοιχεία, την όψη και (αν δόθηκε) το
 * στιγμιότυπο. Νέο θέμα = «Ανοιχτό», τύπος = typos (#390: Πρόβλημα / Σύγκρουση / Αίτημα / Παρατήρηση, προεπιλογή Πρόβλημα· άλλος τύπος = άκυρο θέμα), κανόνας ΘΕΜ-01. plaisio = το αυτόματο πλαίσιο (ΘΕΜ-ΠΛΑΙΣΙΟ).
 * @returns έγκυρο θέμα 3D ή null (χωρίς στοιχείο, χωρίς όψη, χωρίς τίτλο …)
 */
export function themaDiorthosis({
  titlos, typos = TYPOI_XEIROKINITON[0], entoli = null, stoixeia, opsi, stigmiotypo = null, syggrafeas, ypefthynos, sovarotita = 'Σημαντικό', akinito = null, styl = null, katopsi = null, plaisio = null,
  guid = neoGuid(), guidOpsis = neoGuid(), dimiourgia = new Date().toISOString(),
}) {
  return egkyroThema3d({
    v: EKDOSI_THEMATOS_3D,
    thema: {
      v: EKDOSI_THEMATOS, guid, typos: TYPOI_XEIROKINITON.includes(typos) ? typos : null, katastasi: 'Ανοιχτό', titlos, sovarotita, kanonas: KANONAS_DIORTHOSIS,
      ypefthynos, syggrafeas, dimiourgia, perigrafi: entoli || null, stoixeia: [...new Set((stoixeia ?? []).flatMap(ifcGuids))],
    },
    opseis: [{ guid: guidOpsis, opsi, stigmiotypo }],
    sxolia: [],
    akinito,
    ...(styl ? { styl } : {}),
    katopsi,
    plaisio,
  });
}

/**
 * Νέο σχόλιο στη συζήτηση του θέματος → νέο θέμα 3D (το παλιό μένει ίδιο) ή null. Ποιος έχει πρόσβαση ΔΕΝ ελέγχεται εδώ:
 * το ελέγχουν η σελίδα (σύνδεση) και οι κανόνες της βάσης.
 */
export function prosthikiSxoliou(thema3d, { keimeno: k, syggrafeas, opsi = null, guid = neoGuid(), imerominia = new Date().toISOString() }) {
  const t = egkyroThema3d(thema3d);
  return t && egkyroThema3d({ ...t, sxolia: [...t.sxolia, { guid, keimeno: k, syggrafeas, opsi, imerominia }] });
}

/**
 * Δικαίωμα αλλαγής κατάστασης (σημ. 7): γράφουν όσοι έχουν πρόσβαση στο έργο· στην κατάσταση έγκρισης βάζει ΜΟΝΟ όποιος
 * εγκρίνει, και ΜΟΝΟ αυτός τη βγάζει από εκεί (`apo` = η τωρινή κατάσταση: αλλιώς η έγκριση ακυρώνεται από οποιονδήποτε).
 * Άγνωστη κατάσταση = όχι. ΠΟΙΟΣ εγκρίνει το λέει η σελίδα από τη σύνδεση (και το ξαναελέγχουν οι κανόνες της βάσης), όχι αυτό το module.
 */
export function mporeiNaOrisei(katastasi, { prosvasi = false, egkrinei = false, apo = null } = {}) {
  if (!prosvasi || !KATASTASEIS.includes(katastasi)) return false;
  if (katastasi === KATASTASI_EGKRISIS || apo === KATASTASI_EGKRISIS) return egkrinei === true;
  return true;
}

// ---- Εξαγωγή BCF 3.0: visinfo (.bcfv). Η σειρά των στοιχείων είναι η xs:sequence του visinfo.xsd και δεν αλλάζει. ----

const xmlAttr = s => xmlKatharo(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const ar = v => (Object.is(v, -0) ? '0' : String(v));
const xyz = (onoma, p, b) => [`${b}<${onoma}>`, `${b} <X>${ar(p.x)}</X>`, `${b} <Y>${ar(p.y)}</Y>`, `${b} <Z>${ar(p.z)}</Z>`, `${b}</${onoma}>`];
const component = (g, b) => `${b}<Component IfcGuid="${xmlAttr(g)}"/>`;

/**
 * viewpoint.bcfv (BCF 3.0 visinfo.xsd): Components (Selection = τα στοιχεία του θέματος, Visibility = η ορατότητα της
 * όψης), κάμερα (Orthogonal / Perspective, με AspectRatio), Lines, ClippingPlanes. Δέχεται μόνο έγκυρη όψη· αλλιώς σφάλμα.
 * ΘΕΜ-ΠΙΝΕΖΑ (#231): θέμα σε σημείο της κάτοψης = viewpoint ΧΩΡΙΣ Selection (κανένα στοιχείο)· grammes = [{apo, eos}]
 * σε άξονες IFC ({x, y, z}, z = ύψος) για το «από εδώ ως εκεί» (BCF Lines / Line: StartPoint, EndPoint).
 */
export function viewpointXml({ guid, opsi, epilegmena = [], grammes = [] }) {
  const o = egkyriOpsi(opsi);
  if (!o || !einaiGuid(guid)) throw new Error('ΘΕΜ-01: μη έγκυρη όψη BCF');
  const vis = o.bcf.components.visibility, epil = [...new Set(epilegmena.flatMap(ifcGuids))];   // Visibility: ήδη ένα GlobalId ανά εξαίρεση (egkyriOpsi)
  const arth = o.arthroseis || [];
  if (!arth.every(x => einaiIfcGuid(x.ifc_guid))) throw new Error('ΘΕΜ-01: άρθρωση χωρίς IfcGuid');
  if (!epil.every(einaiIfcGuid) || !vis.exceptions.every(e => einaiIfcGuid(e.ifc_guid))) throw new Error('ΘΕΜ-01: στοιχείο χωρίς IfcGuid');
  const orth = o.bcf.orthogonal_camera, c = orth || o.bcf.perspective_camera, kam = orth ? 'OrthogonalCamera' : 'PerspectiveCamera';
  if (!(c.aspect_ratio > 0) || (!orth && !(c.field_of_view < 180))) throw new Error('ΘΕΜ-01: κάμερα εκτός BCF');   // PositiveDouble · FieldOfView (0, 180)
  const simeio = p => p && ['x', 'y', 'z'].every(k => typeof p[k] === 'number' && Number.isFinite(p[k]));
  if (!Array.isArray(grammes) || !grammes.every(l => simeio(l?.apo) && simeio(l?.eos))) throw new Error('ΘΕΜ-01: μη έγκυρη γραμμή BCF');
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<VisualizationInfo Guid="${guid}">`,
    ' <Components>',
    ...(epil.length ? ['  <Selection>', ...epil.map(g => component(g, '   ')), '  </Selection>'] : []),
    `  <Visibility DefaultVisibility="${vis.default_visibility}">`,
    ...(vis.exceptions.length ? ['   <Exceptions>', ...vis.exceptions.map(e => component(e.ifc_guid, '    ')), '   </Exceptions>'] : []),
    '  </Visibility>',
    ' </Components>',
    ` <${kam}>`,
    ...xyz('CameraViewPoint', c.camera_view_point, '  '),
    ...xyz('CameraDirection', c.camera_direction, '  '),
    ...xyz('CameraUpVector', c.camera_up_vector, '  '),
    orth ? `  <ViewToWorldScale>${ar(c.view_to_world_scale)}</ViewToWorldScale>` : `  <FieldOfView>${ar(c.field_of_view)}</FieldOfView>`,
    `  <AspectRatio>${ar(c.aspect_ratio)}</AspectRatio>`,
    ` </${kam}>`,
    ...(grammes.length ? [' <Lines>', ...grammes.flatMap(l => [
      '  <Line>', ...xyz('StartPoint', l.apo, '   '), ...xyz('EndPoint', l.eos, '   '), '  </Line>',
    ]), ' </Lines>'] : []),
    ...(o.bcf.clipping_planes.length ? [' <ClippingPlanes>', ...o.bcf.clipping_planes.flatMap(p => [
      '  <ClippingPlane>', ...xyz('Location', p.location, '   '), ...xyz('Direction', p.direction, '   '), '  </ClippingPlane>',
    ]), ' </ClippingPlanes>'] : []),
    // Δικό μας προαιρετικό στοιχείο (εισιτήριο 513): κατάσταση αρθρώσεων ανά GlobalId, 0..1. Ο πυρήνας του BCF 3.0 δεν αλλάζει·
    // προγράμματα που δεν το ξέρουν το προσπερνούν. Όψη χωρίς αρθρώσεις δεν το γράφει (ίδιο αρχείο με πριν).
    ...(arth.length ? [' <ArthroseisPagonis>', ...arth.map(x => `  <Arthrosi IfcGuid="${xmlAttr(x.ifc_guid)}" Timi="${ar(x.timi)}"/>`), ' </ArthroseisPagonis>'] : []),
    '</VisualizationInfo>',
    '',
  ].join('\n');
}

/**
 * ΘΕΜ-ΠΙΝΕΖΑ (#231): η γραμμή Α→Β ενός θέματος της κάτοψης σε άξονες IFC (x, y της κάτοψης, z = ύψος του ορόφου), ή []
 * όταν το θέμα δεν έχει Α→Β ή δεν ξέρουμε το ύψος του ορόφου. ypsosOrofou(orofos) → μέτρα (π.χ. η στάθμη τομής της κάτοψης).
 */
export function grammesKatopsisBcf(thema3d, ypsosOrofou) {
  const k = thema3d?.katopsi && egkyroSimeioKatopsis(thema3d.katopsi);
  if (!k?.b || typeof ypsosOrofou !== 'function') return [];
  const z = ypsosOrofou(k.orofos);
  if (typeof z !== 'number' || !Number.isFinite(z)) return [];
  return [{ apo: { x: k.x, y: k.y, z }, eos: { x: k.b.x, y: k.b.y, z } }];
}

/**
 * Τα αρχεία ενός θέματος για τον φάκελό του στο .bcfzip (<guid θέματος>/…): markup.bcf, ένα .bcfv ανά όψη και το
 * στιγμιότυπο (.png, ως data URL· το πακετάρισμα σε zip είναι της εξαγωγής του #56). ypsosOrofou: βλ. grammesKatopsisBcf.
 * @returns [{onoma, keimeno} | {onoma, dataUrl}]
 */
export function arxeiaThematos(thema3d, { ypsosOrofou = null } = {}) {
  const t = egkyroThema3d(thema3d);
  if (!t) throw new Error('ΘΕΜ-01: μη έγκυρο θέμα 3D (χωρίς στοιχείο ή όψη;)');
  const f = t.thema.guid, grammes = grammesKatopsisBcf(t, ypsosOrofou);
  return [
    { onoma: `${f}/markup.bcf`, keimeno: markupXml(t.thema, { sxolia: t.sxolia, opseis: t.opseis.map(o => ({ guid: o.guid, stigmiotypo: !!o.stigmiotypo })) }) },
    ...t.opseis.flatMap(o => [
      { onoma: `${f}/${o.guid}.bcfv`, keimeno: viewpointXml({ guid: o.guid, opsi: o.opsi, epilegmena: t.thema.stoixeia, grammes }) },
      ...(o.stigmiotypo ? [{ onoma: `${f}/${o.guid}.png`, dataUrl: o.stigmiotypo }] : []),
    ]),
  ];
}

export { SOVAROTITES, EIDIKOTITES };
