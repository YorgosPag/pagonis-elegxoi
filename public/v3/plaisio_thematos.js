// ΘΕΜ-ΠΛΑΙΣΙΟ (Γιώργος 21/12/2026, αρχή του BCF: «ένα θέμα διαβάζεται χωρίς να ανοίξεις τον viewer», όπως BIMcollab / ACC Issues):
// όταν γεννιέται ένα θέμα («+ Θέμα» από κάτοψη ή 3D, δεξί κλικ «Νέο θέμα», πάνελ «Θέματα») η σελίδα μαζεύει ΜΟΝΗ της το πλαίσιο:
//   όροφος · χώρος / ιδιοκτησία κάτω από το σημείο (πολύγωνα της κάτοψης + IfcSpace / IfcZone του 3D) · στοιχείο (κλάση IFC +
//   όνομα, όχι μόνο GlobalId) · αναθεώρηση μοντέλου + έκδοση σελίδας · προέλευση (κάτοψη / 3D) + συντεταγμένες σημείου.
// Ζει ΜΕΣΑ στο json του θέματος (themata_bcf.egkyroThema3d → plaisio), όπως το σημείο της κάτοψης: ίδια εγγραφή της βάσης,
// ίδιοι κανόνες (database.rules.json δεν αλλάζει). Το διαβάζουν η φόρμα, η συζήτηση του θέματος και η γέφυρα (GitHub / Telegram).
// Μόνο τεχνικά πεδία: κανένα όνομα προσώπου, καμία εικόνα. Καθαρή λογική + ένας μικρός σχεδιαστής <dl>, χωρίς three.
import { emvado, mesaSePerioxi } from './syndesi_opseon.js';
import { einaiIfcGuid } from './themata.js';
import { gidLista } from './logiki.js';

export const EKDOSI_PLAISIOU = 1;
/** Από πού γεννήθηκε το θέμα. */
export const APO = Object.freeze(['katopsi', '3d']);
export const KEIMENO_APO = Object.freeze({ katopsi: 'Κάτοψη', '3d': '3D' });
/** Όρια κειμένων (χαρακτήρες): ό,τι περισσεύει κόβεται, ώστε ο έλεγχος να είναι ταυτοδύναμος. */
export const ORIA = Object.freeze({ orofos: 40, xoros: 160, klasi: 80, onoma: 120, anatheorisi: 80, ekdosi: 24, stoixeia: 20 });
const ORIO_SIMEIOU = 1e6;   // μ., όπως το egkyroSimeioKatopsis
const DIAXORISTIKO = ' · ';

const arithmos = v => typeof v === 'number' && Number.isFinite(v);
const kopse = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
/** Κείμενο → καθαρό (χωρίς χαρακτήρες ελέγχου, κομμένο στο όριο) ή null. Αριθμός → κείμενο. */
function keimeno(s, max) {
  if (arithmos(s)) s = String(s);
  if (typeof s !== 'string') return null;
  const k = s.replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim();
  return k ? kopse(k, max) : null;
}
const mm = v => Math.round(v * 1000) / 1000 + 0;   // στο χιλιοστό, ποτέ «−0»

/** Σημείο {x, y} (κάτοψη, μ. του έργου) ή {x, y, z} (3D) → καθαρό αντίγραφο ή null. Πίνακας [x, y, z] γίνεται {x, y, z}. */
export function egkyroSimeio(s) {
  if (Array.isArray(s)) s = s.length === 3 ? { x: s[0], y: s[1], z: s[2] } : null;
  if (!s || typeof s !== 'object') return null;
  const k = s.z == null ? ['x', 'y'] : ['x', 'y', 'z'];
  if (!k.every(a => arithmos(s[a]) && Math.abs(s[a]) <= ORIO_SIMEIOU)) return null;
  return Object.fromEntries(k.map(a => [a, mm(s[a])]));
}

/** Ένα στοιχείο του πλαισίου {gid, klasi, onoma} → καθαρό ή null (χωρίς τίποτα από τα τρία). */
function egkyroStoixeio(x) {
  if (!x || typeof x !== 'object') return null;
  const gid = einaiIfcGuid(x.gid) ? x.gid : null, klasi = keimeno(x.klasi, ORIA.klasi), onoma = keimeno(x.onoma, ORIA.onoma);
  return gid || klasi || onoma ? { gid, klasi, onoma } : null;
}

/**
 * Πλαίσιο από την αποθήκη / τη σελίδα → καθαρό αντίγραφο ή null. Υποχρεωτικό μόνο το apo· όλα τα άλλα null όταν λείπουν.
 * Ό,τι είναι πολύ μακρύ κόβεται (ποτέ δεν χάνεται θέμα για ένα πεδίο πληροφορίας)· egkyroPlaisio(egkyroPlaisio(p)) = egkyroPlaisio(p).
 */
export function egkyroPlaisio(p) {
  if (!p || typeof p !== 'object' || !APO.includes(p.apo)) return null;
  const stoixeia = (Array.isArray(p.stoixeia) ? p.stoixeia : []).map(egkyroStoixeio).filter(Boolean).slice(0, ORIA.stoixeia);
  return {
    v: EKDOSI_PLAISIOU,
    apo: p.apo,
    orofos: keimeno(p.orofos, ORIA.orofos),
    xoros: keimeno(p.xoros, ORIA.xoros),
    stoixeia,
    anatheorisi: keimeno(p.anatheorisi, ORIA.anatheorisi),
    ekdosi: keimeno(p.ekdosi, ORIA.ekdosi),
    simeio: p.simeio == null ? null : egkyroSimeio(p.simeio),
  };
}

/**
 * Αναθεώρηση του μοντέλου από το όνομα του αρχείου-πηγής (IDX.pigi.eggrafo): ο κωδικός αναθεώρησης «P05», «R12», «C01»
 * (ISO 19650 / BS 1192: γράμμα + αριθμός) αν υπάρχει στο όνομα, αλλιώς το ίδιο το όνομα του αρχείου (χωρίς φάκελο). null αν λείπει.
 */
export function anatheorisiApoEggrafo(eggrafo) {
  const onoma = keimeno(String(eggrafo ?? '').split(/[\\/]/).pop(), ORIA.anatheorisi);
  if (!onoma) return null;
  const m = /(?:^|[^A-Za-z0-9])([PRC]\d{2,3})(?=[^A-Za-z0-9]|$)/i.exec(onoma.replace(/\.[^.]+$/, ''));
  return m ? m[1].toUpperCase() : onoma;
}

const klasiTou = f => {
  const k = Array.isArray(f?.ifc) ? f.ifc.find(x => typeof x === 'string' && x) : f?.ifc;
  return typeof k === 'string' && k ? k : null;
};
const einaiXoros = f => /^Ifc(Space|Zone)\b/.test(klasiTou(f) || '');

/** Feature του GLB (gid, ifc, typos, n, kod) → {gid, klasi, onoma}: πρώτο GlobalId, κλάση IFC, όνομα (ή κωδικός, ή τύπος). */
export function stoixeioApoFeature(f) {
  if (!f || typeof f !== 'object') return null;
  return egkyroStoixeio({ gid: gidLista(f.gid).find(einaiIfcGuid) ?? null, klasi: klasiTou(f), onoma: f.n || f.kod || f.typos || null });
}

/**
 * Χώροι της κάτοψης κάτω από το σημείο {x, y}: τα πολύγωνα [{t, p, h}] (t = η ετικέτα, π.χ. «K-QQ-5.02») που το περιέχουν,
 * από το μεγαλύτερο στο μικρότερο (ιδιοκτησία πρώτα, μετά ό,τι είναι μέσα της, π.χ. «ΣΚ-1»), χωρίς διπλά.
 */
export function xoroiSeKatopsi(perioxes, s) {
  if (!s || !arithmos(s.x) || !arithmos(s.y)) return [];
  const ap = (perioxes || []).filter(o => o && keimeno(o.t, ORIA.xoros) && mesaSePerioxi(s.x, s.y, o))
    .map(o => ({ t: keimeno(o.t, ORIA.xoros), e: emvado(o.p) }))
    .sort((a, b) => b.e - a.e || a.t.localeCompare(b.t, 'el'));
  return [...new Set(ap.map(o => o.t))];
}

/** Χώροι του 3D (IfcSpace / IfcZone) που περιέχουν το σημείο [x, y, z] (άξονες του 3D, όπως τα bb), από τον μεγαλύτερο. */
export function xoroiSe3d(feats, thesi, anoxi = 0.01) {
  const s = egkyroSimeio(thesi);
  if (!s || s.z == null || !Array.isArray(feats)) return [];
  const mesa = bb => Array.isArray(bb) && bb.length === 6 && bb.every(arithmos)
    && s.x >= bb[0] - anoxi && s.x <= bb[3] + anoxi && s.y >= bb[1] - anoxi && s.y <= bb[4] + anoxi && s.z >= bb[2] - anoxi && s.z <= bb[5] + anoxi;
  const ogkos = bb => (bb[3] - bb[0]) * (bb[4] - bb[1]) * (bb[5] - bb[2]);
  const ap = feats.filter(f => einaiXoros(f) && mesa(f.bb) && keimeno(f.kod || f.n, ORIA.xoros))
    .map(f => ({ t: keimeno(f.kod || f.n, ORIA.xoros), o: ogkos(f.bb) }))
    .sort((a, b) => b.o - a.o || a.t.localeCompare(b.t, 'el'));
  return [...new Set(ap.map(o => o.t))];
}

/**
 * Το πλαίσιο ενός νέου θέματος από ό,τι ξέρει ήδη η σελίδα (καμία νέα ανάγνωση, κανένα δίκτυο).
 * @param apo 'katopsi' | '3d'
 * @param orofos όνομα ορόφου της σελίδας (π.χ. «5ΟΣ»)
 * @param perioxes πολύγωνα της κάτοψης ΤΟΥ ΙΔΙΟΥ ορόφου [{t, p, h}] · simeio2d {x, y} στην κάτοψη (μ.)
 * @param feats3d τα features του ορόφου στο 3D · thesi3d [x, y, z] το σημείο του κλικ στο 3D
 * @param stoixeia τα επιλεγμένα features (GLB) · eggrafo IDX.pigi.eggrafo · ekdosi η έκδοση της σελίδας (π.χ. «45.22.0»)
 * @returns έγκυρο πλαίσιο ή null (άγνωστη προέλευση)
 */
export function syllogiPlaisiou({ apo, orofos = null, perioxes = [], simeio2d = null, feats3d = null, thesi3d = null, stoixeia = [], eggrafo = null, ekdosi = null } = {}) {
  const xoroi = [...new Set([...xoroiSeKatopsi(perioxes, simeio2d), ...xoroiSe3d(feats3d, thesi3d)])];
  return egkyroPlaisio({
    apo, orofos,
    xoros: xoroi.length ? xoroi.join(DIAXORISTIKO) : null,
    stoixeia: (stoixeia || []).map(stoixeioApoFeature).filter(Boolean),
    anatheorisi: anatheorisiApoEggrafo(eggrafo),
    ekdosi,
    simeio: apo === 'katopsi' ? simeio2d : (thesi3d ?? null),
  });
}

/** Κατηγορία (για τον προτεινόμενο τίτλο) από την κλάση IFC· πρώτα «Κλάση.PredefinedType», μετά σκέτη κλάση. */
export const KATIGORIES = Object.freeze({
  'IfcCovering.FLOORING': 'Δάπεδο', 'IfcCovering.CEILING': 'Ψευδοροφή', 'IfcCovering.CLADDING': 'Επένδυση όψης',
  IfcStair: 'Σκάλα', IfcStairFlight: 'Σκάλα', IfcRamp: 'Ράμπα', IfcRampFlight: 'Ράμπα', IfcRailing: 'Κιγκλίδωμα',
  IfcWall: 'Τοίχος', IfcWallStandardCase: 'Τοίχος', IfcCurtainWall: 'Υαλοπέτασμα', IfcSlab: 'Πλάκα', IfcRoof: 'Στέγη',
  IfcBeam: 'Δοκός', IfcColumn: 'Υποστύλωμα', IfcFooting: 'Θεμέλιο', IfcDoor: 'Πόρτα', IfcWindow: 'Παράθυρο',
  IfcCovering: 'Επένδυση', IfcPlate: 'Πλάκα', IfcMember: 'Μέλος', IfcChimney: 'Καμινάδα', IfcShadingDevice: 'Σκίαστρο',
  IfcFurnishingElement: 'Έπιπλο', IfcFurniture: 'Έπιπλο', IfcSpace: 'Χώρος', IfcZone: 'Ζώνη', IfcTransportElement: 'Ανελκυστήρας',
  IfcFlowTerminal: 'Τερματικό Η/Μ', IfcSanitaryTerminal: 'Είδος υγιεινής', IfcBuildingElementProxy: 'Στοιχείο',
});
/** Κατηγορία από το πρόθεμα ετικέτας της κάτοψης (π.χ. «ΣΚ-1» = κλιμακοστάσιο), όταν δεν υπάρχει στοιχείο 3D. */
export const PROTHEMATA_XORON = Object.freeze({ 'ΣΚ': 'Σκάλα' });

export function katigoria(klasi) {
  if (typeof klasi !== 'string' || !klasi) return null;
  return KATIGORIES[klasi] || KATIGORIES[klasi.split('.')[0]] || null;
}

/**
 * Προτεινόμενος τίτλος, όταν ο χρήστης αφήνει τον τίτλο κενό: «<όροφος> · <χώρος> · <στοιχείο / κατηγορία>»,
 * π.χ. «5ΟΣ · K-QQ-5.02 · Σκάλα». Χώρος = ο πρώτος (ο μεγαλύτερος). Κατηγορία: από την κλάση του πρώτου στοιχείου, αλλιώς
 * το όνομά του, αλλιώς από πρόθεμα των άλλων χώρων (ΣΚ → Σκάλα). Κενό κείμενο αν δεν ξέρουμε τίποτα.
 */
export function protinomenosTitlos(plaisio) {
  const p = egkyroPlaisio(plaisio);
  if (!p) return '';
  const xoroi = p.xoros ? p.xoros.split(DIAXORISTIKO) : [], s = p.stoixeia[0];
  let kat = s ? katigoria(s.klasi) || s.onoma || s.klasi : null;
  if (!kat) for (const x of xoroi.slice(1)) { const k = PROTHEMATA_XORON[x.split(/[-\s.]/)[0].toUpperCase()]; if (k) { kat = k; break; } }
  return kopse([p.orofos, xoroi[0], kat].filter(Boolean).join(DIAXORISTIKO), 200);
}

const arith = v => String(v.toFixed(2)).replace('-', '−').replace('.', ',');
/** Το σημείο σε κείμενο: «x 12,35 · y −3,21 μ.» (κάτοψη) ή «x … · y … · z … μ. (άξονες 3D)». */
export function keimenoSimeiou(s, apo) {
  const q = egkyroSimeio(s);
  if (!q) return null;
  return ['x', 'y', ...(q.z != null ? ['z'] : [])].map(a => `${a} ${arith(q[a])}`).join(DIAXORISTIKO) + ' μ.' + (apo === '3d' ? ' (άξονες 3D)' : '');
}

/** Ένα στοιχείο σε κείμενο: «IfcCovering · ΠΑΤΗΜΑ_5_04» (ή μόνο ό,τι υπάρχει· αλλιώς το GlobalId). */
export const keimenoStoixeiou = s => [s.klasi, s.onoma].filter(Boolean).join(DIAXORISTIKO) || s.gid || '';

/** ΘΕΜ-ΠΙΝΕΖΑ (#231): θέμα σε σημείο της κάτοψης χωρίς στοιχείο από κάτω (κενό, γραμμή DWG) → «Κάτοψη · σημείο». */
const monoSimeio = p => p.apo === 'katopsi' && p.stoixeia.length === 0;

/**
 * Οι γραμμές του πλαισίου για εμφάνιση (φόρμα, συζήτηση, issue, Telegram): [{k, v}], μόνο όσες έχουν τιμή.
 * orio = πόσα στοιχεία γράφονται ονομαστικά (τα υπόλοιπα «+n ακόμη»).
 */
export function grammesPlaisiou(plaisio, { orio = 3 } = {}) {
  const p = egkyroPlaisio(plaisio);
  if (!p) return [];
  const st = p.stoixeia, g = [];
  if (p.orofos) g.push({ k: 'Όροφος', v: p.orofos });
  if (p.xoros) g.push({ k: 'Χώρος', v: p.xoros });
  if (st.length) g.push({ k: st.length === 1 ? 'Στοιχείο' : 'Στοιχεία', v: st.slice(0, orio).map(keimenoStoixeiou).join('; ') + (st.length > orio ? ` (+${st.length - orio} ακόμη)` : '') });
  if (p.anatheorisi || p.ekdosi) g.push({ k: 'Μοντέλο · σελίδα', v: [p.anatheorisi || '—', p.ekdosi || '—'].join(DIAXORISTIKO) });
  const sm = keimenoSimeiou(p.simeio, p.apo);
  g.push({ k: 'Προέλευση', v: [KEIMENO_APO[p.apo], monoSimeio(p) ? 'σημείο' : null, sm].filter(Boolean).join(DIAXORISTIKO) });
  return g;
}

/** Μία γραμμή (Telegram, αναγνώστες οθόνης): «5ΟΣ · K-QQ-5.02 · IfcCovering · ΠΑΤΗΜΑ_5_04 · P05 · 45.22.0 · Κάτοψη». */
export function syntomoPlaisio(plaisio) {
  const p = egkyroPlaisio(plaisio);
  if (!p) return '';
  const st = p.stoixeia;
  return [p.orofos, p.xoros, st.length ? keimenoStoixeiou(st[0]) + (st.length > 1 ? ` (+${st.length - 1})` : '') : null,
    p.anatheorisi, p.ekdosi, KEIMENO_APO[p.apo], monoSimeio(p) ? 'σημείο' : null].filter(Boolean).join(DIAXORISTIKO);
}

/**
 * Το πλαίσιο ως <dl class="v3-plaisio"> ΜΟΝΟ για ανάγνωση (textContent: ποτέ HTML από δεδομένα). null αν δεν υπάρχει πλαίσιο.
 * egg = το document της σελίδας.
 */
export function dlPlaisiou(egg, plaisio, { titlos = 'Πλαίσιο (αυτόματο)' } = {}) {
  const g = grammesPlaisiou(plaisio);
  if (!g.length || !egg) return null;
  const dl = egg.createElement('dl');
  dl.className = 'v3-plaisio';
  dl.setAttribute('aria-label', titlos);
  for (const { k, v } of g) {
    const dt = egg.createElement('dt'), dd = egg.createElement('dd');
    dt.textContent = k; dd.textContent = v;
    dl.append(dt, dd);
  }
  return dl;
}
