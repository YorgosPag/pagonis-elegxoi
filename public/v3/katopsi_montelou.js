// ΚΑΤ-ΜΟΝΤΕΛΟ-01 (#274): η κάτοψη που βγαίνει από το μοντέλο (IFC → pagonis_bim katopseis-dxf → scripts/katopsi_montelou.mjs)
// ως στρώση της κάτοψης 2D, πάνω από το DWG της προμελέτης. Όπως το «underlay» του Revit / ArchiCAD και η σύγκριση με
// επικάλυψη του BIMcollab: τρεις καταστάσεις «DWG προμελέτης» / «Κάτοψη μοντέλου» / «Και τα δύο (σύγκριση)», ίδιος επιλογέας
// ορόφου, ίδιο pan / zoom (ίδιο SVG, ίδιες συντεταγμένες σε μέτρα, y προς τα πάνω όπως το katopsi.js).
// Καθαρή λογική + κείμενο SVG / HTML, χωρίς DOM: τη συνδέει η πηγή ΕΛΕΓΧΟΙ.html (στρώση `montelo` στο K.layers).
// Δεδομένα: ELEGXOI.katopsiMontelou({ekdosi: 1, pigi: {anatheorisi, imerominia, fakelos, ifc}, floors: {f: [{l, s}]},
// keimena: {f: [[x, y, ύψος, κείμενο, γωνία, layer]]}, xoris_orofo}). Χρώμα δικό της (--km), όχι το χρώμα του DWG.

export const ID_STROSIS = 'montelo';
export const XROMA = '#e8590c';
export const KATASTASEIS = Object.freeze(['dwg', 'montelo', 'sygkrisi']);
export const ETIKETES = Object.freeze({ dwg: 'DWG προμελέτης', montelo: 'Κάτοψη μοντέλου', sygkrisi: 'Και τα δύο (σύγκριση)' });

const xml = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ar = v => +(+v).toFixed(3) + 0;   // και το −0 γίνεται 0

/** Κατάσταση → ποιες στρώσεις φαίνονται. Άγνωστη κατάσταση = «dwg» (όπως πριν από τη στρώση). */
export function oratotita(katastasi) {
  const k = KATASTASEIS.includes(katastasi) ? katastasi : 'dwg';
  return { base: k !== 'montelo', [ID_STROSIS]: k !== 'dwg' };
}

/** Από τις δύο στρώσεις (όπως τις άφησαν και τα κουμπιά των στρώσεων) → κατάσταση. Και οι δύο σβηστές = «dwg». */
export function katastasiApo(baseOn, monteloOn) {
  if (monteloOn) return baseOn ? 'sygkrisi' : 'montelo';
  return 'dwg';
}

/** Επόμενη κατάσταση (για πλήκτρο εναλλαγής). */
export const epomeni = k => KATASTASEIS[(KATASTASEIS.indexOf(k) + 1) % KATASTASEIS.length];

/** Επίπεδο DXF (AIA / ISO 13567, όπως τα γράφει το pagonis_bim) → κλάση σχεδίασης. */
export function klasiStrosis(layer) {
  const l = String(layer || '').toUpperCase();
  if (/^A-WALL-INSU/.test(l)) return 'monosi';
  if (/^(A-WALL|S-COLS)(-|$)/.test(l)) return 'tomi';
  if (/^A-DOOR/.test(l)) return 'porta';
  if (/^A-GLAZ/.test(l)) return 'parathyro';
  if (/^A-FLOR-OVHD/.test(l)) return 'pano';
  if (/^A-FLOR-STRS/.test(l)) return 'skala';
  if (/^A-FLOR/.test(l)) return 'provoli';
  if (/^A-AREA/.test(l)) return 'xoros';
  if (/^A-EQPM/.test(l)) return 'exoplismos';
  if (/^G-ANNO/.test(l)) return 'titlos';
  return 'allo';
}

/** [x1, y1, x2, y2, …] σε μ. → «M x -y L …» (y προς τα κάτω στο SVG, όπως το fl της σελίδας). */
export function dGrammis(s) {
  if (!Array.isArray(s) || s.length < 4) return '';
  let d = `M${ar(s[0])} ${ar(-s[1])}`;
  for (let i = 2; i + 1 < s.length; i += 2) d += `L${ar(s[i])} ${ar(-s[i + 1])}`;
  return d;
}

/** Ετικέτα της στρώσης με την αναθεώρηση του μοντέλου, π.χ. «Κάτοψη μοντέλου (IFC P07 · 21/12/2026)». */
export function etiketa(km) {
  const p = km?.pigi || {};
  const meros = [p.anatheorisi && `IFC ${p.anatheorisi}`, p.imerominia].filter(Boolean).join(' · ');
  return meros ? `${ETIKETES.montelo} (${meros})` : ETIKETES.montelo;
}

/** Ορισμός στρώσης για το K.layers της σελίδας (σβηστή αρχικά: η σελίδα ανοίγει όπως πριν, «DWG προμελέτης»). */
export function strosi(km) {
  return { id: ID_STROSIS, name: etiketa(km), key: 'ν', lat: 'n', sw: XROMA, z: 80, off: 1 };
}

/**
 * Βάζει την κάτοψη του μοντέλου μέσα στην κάτοψη της σελίδας (K = ELEGXOI.K): K.floors[f].montelo = οι γραμμές του ορόφου
 * και η στρώση στο K.layers (μία φορά). Επιστρέφει τους ορόφους που πήραν κάτοψη. Χωρίς km δεν αλλάζει τίποτα.
 */
export function enoseSeKatopsi(K, km) {
  if (!K || !km || km.ekdosi !== 1 || !km.floors) return [];
  K.floors = K.floors || {};
  const orofoi = [];
  for (const [f, strwseis] of Object.entries(km.floors)) {
    if (!Array.isArray(strwseis) || !strwseis.length) continue;
    const kf = (K.floors[f] = K.floors[f] || { base: [], texts: [] });
    kf[ID_STROSIS] = strwseis;
    kf[`${ID_STROSIS}_keimena`] = (km.keimena && km.keimena[f]) || [];
    orofoi.push(f);
  }
  K.layers = (K.layers || []).filter(l => l.id !== ID_STROSIS);
  if (orofoi.length) K.layers.push(strosi(km));
  return orofoi;
}

/**
 * SVG ενός ορόφου: <g data-l="montelo" class="km"> με ένα path ανά επίπεδο DXF και τα κείμενα (χώροι, εμβαδά).
 * kf = K.floors[f] μετά το enoseSeKatopsi. Χωρίς γραμμές: κενό κείμενο.
 */
export function svgOrofou(kf, { keimena = true } = {}) {
  const st = (kf && kf[ID_STROSIS]) || [];
  if (!st.length) return '';
  let h = `<g data-l="${ID_STROSIS}" class="km">`;
  for (const { l, s } of st) {
    const d = (s || []).map(dGrammis).join('');
    if (d) h += `<path class="km-${klasiStrosis(l)}" data-layer="${xml(l)}" d="${d}"/>`;
  }
  if (keimena) {
    for (const t of kf[`${ID_STROSIS}_keimena`] || []) {
      const [x, y, ypsos, k, gwnia = 0, l = ''] = t;
      if (klasiStrosis(l) === 'titlos') continue;   // ο τίτλος του φύλλου DXF δεν ανήκει στην κάτοψη της σελίδας
      const rot = gwnia ? ` transform="rotate(${ar(-gwnia)} ${ar(x)} ${ar(-y)})"` : '';
      h += `<text class="km-t" x="${ar(x)}" y="${ar(-y)}" font-size="${ar(ypsos)}"${rot}>${xml(k)}</text>`;
    }
  }
  return h + '</g>';
}

/** Τα τρία κουμπιά (segmented του koino.css, ίδιο μοτίβο με το #src της σελίδας). */
export function koumpiaHtml(katastasi, km = null) {
  const k = KATASTASEIS.includes(katastasi) ? katastasi : 'dwg';
  const titlos = km ? ` title="${xml(etiketa(km))}"` : '';
  return '<span>Κάτοψη:</span><span class="k-seg">' + KATASTASEIS.map(x =>
    `<button class="k-seg-epilogi" data-km="${x}" aria-pressed="${x === k}"${x !== 'dwg' ? titlos : ''}>${xml(ETIKETES[x])}</button>`).join('') + '</span>';
}

/** CSS της στρώσης: δικό της χρώμα (--km, και στο σκοτεινό θέμα), γραμμή που δεν αλλάζει πάχος με το zoom. */
export const CSS = `
:root{--km:${XROMA}}
.km path{fill:none;stroke:var(--km);stroke-width:1;vector-effect:non-scaling-stroke;stroke-linejoin:round}
.km .km-tomi{stroke-width:2}
.km .km-monosi{stroke-width:.75;stroke-dasharray:2 2}
.km .km-pano{stroke-width:.75;stroke-dasharray:6 4}
.km .km-provoli,.km .km-exoplismos,.km .km-skala,.km .km-parathyro{stroke-width:.75}
.km .km-xoros{stroke-width:.5;stroke-dasharray:1 3}
.km .km-t{fill:var(--km);font-family:inherit;pointer-events:none}
`;
