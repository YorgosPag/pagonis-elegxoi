// Σύγκριση «αντίγραφο της μελέτης ↔ IFC» (ΜΕΛ-ΜΙΑ-ΠΗΓΗ, βήμα πριν από την απόσυρση του walls3d / beams). Πριν η σελίδα
// μελέτης πάψει να διαβάζει τους τοίχους (walls3d), τις δοκούς (beams) και τα υπέρθυρα των ανοιγμάτων (lintels) της
// μελέτης, ελέγχεται ότι το IFC (features του GLB του ορόφου, μέσω του πλαισίου του v3) δίνει το ίδιο αποτέλεσμα.
// Έξοδος: λίστα διαφορών, όπως ένα «diff report» των Navisworks / Solibri, με ανοχή που είναι παράμετρος. Η σύγκριση της
// κάτοψης γίνεται στο αποτύπωμα ανά κατηγορία (πλέγμα `vima` εκ.), όχι στοιχείο προς στοιχείο, γιατί η μελέτη και το IFC
// σπάνε τους τοίχους σε διαφορετικά τμήματα· τα ύψη ανά στοιχείο της μελέτης, στη στοίβα του IFC που το καλύπτει.
// Μόνο ανάγνωση: καμία αλλαγή στη μελέτη ή στο IFC. Μονάδες: εκ. της σελίδας (κάτοψη x, y· ύψος από το τελικό δάπεδο),
// όπως στο seV3 του stroseis_meletis.js, αντίστροφα.
import { einaiKlasi } from './akinito.js';

/** Ανοχές σε εκ. (θέση = πάχος περιοχής της κάτοψης που καλύπτει μόνο η μία πλευρά· ύψος = κάτω / πάνω παρειά). */
export const ANOXI_SYGKRISIS = Object.freeze({ thesi: 5, ypsos: 5 });

/** Βήμα του πλέγματος της κάτοψης (εκ.). */
export const VIMA_PLEGMATOS = 1;

/** Κάτω / πάνω παρειά της δοκού του αντιγράφου (εκ.), οι ίδιες με το DOKOS_ANTIGRAFO της σελίδας μελέτης. */
export const DOKOS_MELETIS = Object.freeze({ kato: 240, pano: 275 });

/** Περιθώριο (εκ.) γύρω από τα στοιχεία της μελέτης: στοιχεία του IFC με κέντρο έξω από αυτό δεν ανήκουν στο ακίνητο. */
export const PERITHORIO_PERIOXIS = 30;

/**
 * Κατηγορίες: ποιες κλάσεις του IFC αντιστοιχούν σε κάθε στοιχείο της μελέτης (`oxi` = υποκλάσεις που εξαιρούνται· οι
 * δοκοί LINTEL / USERDEFINED είναι υπέρθυρα και σενάζ, που η μελέτη δεν σχεδιάζει ως δοκούς).
 */
export const KATIGORIES = Object.freeze({
  toixoi: Object.freeze({ nai: Object.freeze(['IfcWall']), oxi: Object.freeze([]) }),
  dokoi: Object.freeze({ nai: Object.freeze(['IfcBeam']), oxi: Object.freeze(['IfcBeam.LINTEL', 'IfcBeam.USERDEFINED']) }),
  anoigmata: Object.freeze({ nai: Object.freeze(['IfcDoor', 'IfcWindow']), oxi: Object.freeze([]) }),
});

const arithmos = v => (v == null || v === '' ? null : Number.isFinite(Number(v)) ? Number(v) : null);
const strogylo = v => Math.round(v * 10) / 10;

function perigramma(p) {
  const P = (Array.isArray(p) ? p : []).filter(q => Number.isFinite(q?.[0]) && Number.isFinite(q?.[1]));
  if (!P.length) return null;
  const xs = P.map(q => q[0]), ys = P.map(q => q[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

const orthogonio = q => (Array.isArray(q) && q.slice(0, 4).every(Number.isFinite)
  ? [Math.min(q[0], q[2]), Math.min(q[1], q[3]), Math.max(q[0], q[2]), Math.max(q[1], q[3])] : null);

/**
 * Τα στοιχεία της μελέτης ως {kat, ar, bb: [x0, y0, x1, y1], h: [κάτω, πάνω]} (εκ.· null = άγνωστο ύψος, δεν συγκρίνεται).
 * Τοίχοι: walls3d (μόνο η πάνω παρειά y1· η κάτω της μελέτης είναι το τελικό δάπεδο, του IFC η πλάκα, άρα δεν συγκρίνεται). Δοκοί: beams (ύψη `dokos`). Ανοίγματα: lintels (κάτοψη του υπέρθυρου, πάνω = ύψος του).
 */
export function stoixeiaMeletis(D, { dokos = DOKOS_MELETIS } = {}) {
  const L = [];
  (D?.walls3d ?? []).forEach((w, ar) => {
    const bb = perigramma(w?.p);
    if (bb) L.push({ kat: 'toixoi', ar, bb, h: [null, arithmos(w?.y1)] });
  });
  (D?.beams ?? []).forEach((q, ar) => {
    const bb = orthogonio(q);
    if (bb) L.push({ kat: 'dokoi', ar, bb, h: [arithmos(dokos?.kato), arithmos(dokos?.pano)] });
  });
  (D?.lintels ?? []).forEach((q, ar) => {
    const bb = orthogonio(q);
    if (bb) L.push({ kat: 'anoigmata', ar, bb, h: [null, arithmos(q[4])] });
  });
  return L;
}

/** Η κατηγορία ενός feature του GLB (KATIGORIES), ή null. */
export function katigoriaIfc(f, katigories = KATIGORIES) {
  for (const [kat, k] of Object.entries(katigories)) {
    if (k.nai.some(c => einaiKlasi(f, c)) && !k.oxi.some(c => einaiKlasi(f, c))) return kat;
  }
  return null;
}

/**
 * Τα στοιχεία του IFC (features του GLB του ορόφου: bb σε μ., y πάνω, z = −Y) στο πλαίσιο της μελέτης `pl`
 * ({x0, y0, k, stathmi}, plaisioMeletis), στο ίδιο σχήμα με το stoixeiaMeletis. `perioxi` [x0, y0, x1, y1] (εκ.): κρατά
 * μόνο όσα έχουν κέντρο κάτοψης μέσα σε αυτήν.
 */
export function stoixeiaIfc(feats, pl, { katigories = KATIGORIES, perioxi = null } = {}) {
  const L = [];
  (Array.isArray(feats) ? feats : []).forEach((f, ar) => {
    const b = f?.bb;
    if (!Array.isArray(b) || b.length < 6 || !b.slice(0, 6).every(Number.isFinite)) return;
    const kat = katigoriaIfc(f, katigories);
    if (!kat) return;
    const bb = [(b[0] - pl.x0) * pl.k, (-b[5] - pl.y0) * pl.k, (b[3] - pl.x0) * pl.k, (-b[2] - pl.y0) * pl.k];
    if (perioxi) {
      const cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2;
      if (cx < perioxi[0] || cx > perioxi[2] || cy < perioxi[1] || cy > perioxi[3]) return;
    }
    L.push({ kat, ar, bb, h: [(b[1] - pl.stathmi) * pl.k, (b[4] - pl.stathmi) * pl.k] });
  });
  return L;
}

/** Η περιοχή [x0, y0, x1, y1] των στοιχείων της μελέτης, μεγαλωμένη κατά `perithorio` εκ.· null χωρίς στοιχεία. */
export function perioxiMeletis(meleti, perithorio = PERITHORIO_PERIOXIS) {
  if (!meleti?.length) return null;
  const b = [Infinity, Infinity, -Infinity, -Infinity];
  for (const s of meleti) { b[0] = Math.min(b[0], s.bb[0]); b[1] = Math.min(b[1], s.bb[1]); b[2] = Math.max(b[2], s.bb[2]); b[3] = Math.max(b[3], s.bb[3]); }
  return [b[0] - perithorio, b[1] - perithorio, b[2] + perithorio, b[3] + perithorio];
}

const embado = b => Math.max(0, b[2] - b[0]) * Math.max(0, b[3] - b[1]);
function tomi(a, b) {
  const w = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), h = Math.min(a[3], b[3]) - Math.max(a[1], b[1]);
  return w > 0 && h > 0 ? w * h : 0;
}
const mesi = v => { if (!v.length) return 0; const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const strogyloBb = b => b.map(strogylo);

/**
 * Η μετατόπιση {dx, dy} (εκ.) του IFC ως προς τη μελέτη: για κάθε ακμή κάθε στοιχείου της μελέτης, η πλησιέστερη ακμή
 * ίδιας πλευράς στα στοιχεία του IFC ίδιας κατηγορίας που το επικαλύπτουν· ο διάμεσος όλων. Τα διαφορετικά τμήματα
 * δεν την επηρεάζουν· μένει η σταθερή απόκλιση του πλαισίου (ευθυγράμμιση κέντρου χώρων ↔ IfcSpace).
 */
export function metatopisi(meleti, ifc) {
  const dx = [], dy = [];
  const kontinoteri = (v, L) => L.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a)) - v;
  for (const m of meleti) {
    const I = ifc.filter(i => i.kat === m.kat && tomi(m.bb, i.bb) > 0);
    if (!I.length) continue;
    dx.push(kontinoteri(m.bb[0], I.map(i => i.bb[0])), kontinoteri(m.bb[2], I.map(i => i.bb[2])));
    dy.push(kontinoteri(m.bb[1], I.map(i => i.bb[1])), kontinoteri(m.bb[3], I.map(i => i.bb[3])));
  }
  return { dx: strogylo(mesi(dx)), dy: strogylo(mesi(dy)) };
}

const metakinise = (s, { dx, dy }) => ({ ...s, bb: [s.bb[0] - dx, s.bb[1] - dy, s.bb[2] - dx, s.bb[3] - dy] });

/** Οι περιοχές (συνεκτικές, 4-γειτονιά) του πλέγματος όπου `a` χωρίς `b`. → [{bb: [x0, y0, x1, y1], embado (εκ.²)}] */
function mono(a, b, { x0, y0, nx, ny, vima }) {
  const seen = new Uint8Array(nx * ny), L = [];
  for (let s = 0; s < nx * ny; s++) {
    if (seen[s] || !a[s] || b[s]) continue;
    const st = [s]; seen[s] = 1;
    let i0 = Infinity, j0 = Infinity, i1 = -Infinity, j1 = -Infinity, n = 0;
    while (st.length) {
      const c = st.pop(), i = c % nx, j = (c - i) / nx; n++;
      i0 = Math.min(i0, i); i1 = Math.max(i1, i); j0 = Math.min(j0, j); j1 = Math.max(j1, j);
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const ii = i + di, jj = j + dj;
        if (ii < 0 || jj < 0 || ii >= nx || jj >= ny) continue;
        const q = jj * nx + ii;
        if (!seen[q] && a[q] && !b[q]) { seen[q] = 1; st.push(q); }
      }
    }
    L.push({ bb: [x0 + i0 * vima, y0 + j0 * vima, x0 + (i1 + 1) * vima, y0 + (j1 + 1) * vima], embado: n * vima * vima });
  }
  return L;
}

function maska(L, { x0, y0, nx, ny, vima }) {
  const m = new Uint8Array(nx * ny);
  for (const s of L) {
    const i0 = Math.max(0, Math.ceil((s.bb[0] - x0) / vima - 0.5)), i1 = Math.min(nx - 1, Math.floor((s.bb[2] - x0) / vima - 0.5));
    const j0 = Math.max(0, Math.ceil((s.bb[1] - y0) / vima - 0.5)), j1 = Math.min(ny - 1, Math.floor((s.bb[3] - y0) / vima - 0.5));
    for (let j = j0; j <= j1; j++) m.fill(1, j * nx + i0, j * nx + i1 + 1);
  }
  return m;
}

/**
 * Η σύγκριση. → {plithos: {kat: {meleti, ifc}}, metatopisi: {dx, dy}, diafores: [{kat, eidos, bb?, embado?, meleti?, timi?}]}
 * eidos: 'mono_meleti' / 'mono_ifc' = περιοχή της κάτοψης που καλύπτει μόνο η μία πλευρά, πάχους πάνω από την ανοχή θέσης
 * (bb σε εκ. της μελέτης, embado σε εκ.²) · 'ypsos' = απόκλιση της κάτω / πάνω παρειάς ενός στοιχείου της μελέτης από τη
 * στοίβα των στοιχείων του IFC που το καλύπτουν (`timi` εκ., `meleti` = ο αύξων αριθμός του στη μελέτη) · 'xoris_ifc' =
 * στοιχείο της μελέτης χωρίς κανένα στοιχείο του IFC από κάτω. Καμία ονομασία ή GlobalId.
 * r.metatopisi: true (προεπιλογή) αφαιρεί πρώτα τη σταθερή μετατόπιση του πλαισίου (metatopisi), που αναφέρεται χωριστά.
 */
export function sygkrise(meleti, ifc, { anoxi = ANOXI_SYGKRISIS, vima = VIMA_PLEGMATOS, metatopisi: me = true } = {}) {
  const mt = me ? metatopisi(meleti, ifc) : { dx: 0, dy: 0 };
  const I0 = ifc.map(s => metakinise(s, mt));
  const plithos = {}, diafores = [];
  const kats = [...new Set([...meleti, ...I0].map(s => s.kat))];
  for (const kat of kats) {
    const M = meleti.filter(s => s.kat === kat), I = I0.filter(s => s.kat === kat);
    plithos[kat] = { meleti: M.length, ifc: I.length };
    const ola = [...M, ...I];
    if (!ola.length) continue;
    const x0 = Math.floor(Math.min(...ola.map(s => s.bb[0]))), y0 = Math.floor(Math.min(...ola.map(s => s.bb[1])));
    const nx = Math.ceil((Math.max(...ola.map(s => s.bb[2])) - x0) / vima), ny = Math.ceil((Math.max(...ola.map(s => s.bb[3])) - y0) / vima);
    const P = { x0, y0, nx, ny, vima }, mM = maska(M, P), mI = maska(I, P);
    const pachos = p => Math.min(p.bb[2] - p.bb[0], p.bb[3] - p.bb[1]) > anoxi.thesi;
    for (const p of mono(mM, mI, P).filter(pachos)) diafores.push({ kat, eidos: 'mono_meleti', bb: strogyloBb(p.bb), embado: p.embado });
    for (const p of mono(mI, mM, P).filter(pachos)) diafores.push({ kat, eidos: 'mono_ifc', bb: strogyloBb(p.bb), embado: p.embado });
    for (const m of M) {
      const kato = I.filter(i => tomi(m.bb, i.bb) >= 0.5 * Math.min(embado(m.bb), embado(i.bb)));
      if (!kato.length) { diafores.push({ kat, eidos: 'xoris_ifc', meleti: m.ar }); continue; }
      const h = [Math.min(...kato.map(i => i.h[0])), Math.max(...kato.map(i => i.h[1]))];
      const d = [0, 1].filter(i => m.h[i] != null).map(i => Math.abs(m.h[i] - h[i]));
      const dh = d.length ? Math.max(...d) : 0;
      if (dh > anoxi.ypsos) diafores.push({ kat, eidos: 'ypsos', meleti: m.ar, timi: strogylo(dh) });
    }
  }
  return { plithos, metatopisi: mt, diafores };
}

/** Σύνοψη ανά κατηγορία: {kat: {meleti, ifc, mono_meleti, mono_ifc, embado_meleti, embado_ifc, ypsos, megisto_ypsos, xoris_ifc}}. */
export function synopsi({ plithos, diafores }) {
  const S = {};
  for (const kat of Object.keys(plithos)) S[kat] = { ...plithos[kat], mono_meleti: 0, mono_ifc: 0, embado_meleti: 0, embado_ifc: 0, ypsos: 0, megisto_ypsos: 0, xoris_ifc: 0 };
  for (const d of diafores) {
    const s = S[d.kat]; s[d.eidos] += 1;
    if (d.eidos === 'mono_meleti') s.embado_meleti += d.embado;
    if (d.eidos === 'mono_ifc') s.embado_ifc += d.embado;
    if (d.eidos === 'ypsos') s.megisto_ypsos = Math.max(s.megisto_ypsos, d.timi);
  }
  return S;
}
