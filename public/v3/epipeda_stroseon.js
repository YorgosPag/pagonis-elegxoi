// ADR-0024: έπιπλα και Η/Μ όλων των επιπέδων της μεζονέτας μαζί στο 3D, όπως στο Revit και στο ArchiCAD. Οι στρώσεις κάθε
// άλλου επιπέδου είναι ομάδα ΜΕΣΑ στην ομάδα του επιπέδου της κάτοψης: ίδια φίλτρα στρώσεων, ίδια εγγραφή επιλογής
// (eggrafi_stroseon.js), ένα καθάρισμα. Η θέση βγαίνει από το πλαίσιο κάθε επιπέδου (stroseis_meletis.plaisioMeletis),
// άρα κάθε επίπεδο κάθεται στη δική του στάθμη (FFL). Χωρίς three.js και χωρίς καθολικά της σελίδας.
import { idiosOrofos } from './epipeda_meletis.js';
import { thesiMesaSe, topothetise } from './stroseis_meletis.js';

/** Το σημάδι (userData) της ομάδας ενός άλλου επιπέδου: ο όροφός του. */
const SIMADI = 'epipedoMeletis';

/** Η ομάδα του άλλου επιπέδου που περιέχει το `o`· null όταν είναι του επιπέδου της κάτοψης. */
export function omadaEpipedouTou(o) {
  for (let x = o; x; x = x.parent) if (x.userData?.[SIMADI] != null) return x;
  return null;
}

/** Κουτί [x0, y0, x1, y1, h0, h1] της ομάδας του επιπέδου της κάτοψης, στο σύστημα του επιπέδου `g`. */
function koutiMesaSe([x0, y0, x1, y1, h0, h1], { position: t, scale: { x: s } }) {
  return [(x0 - t.x) / s, (y0 + t.z) / s, (x1 - t.x) / s, (y1 + t.z) / s, (h0 - t.y) / s, (h1 - t.y) / s];
}

/**
 * Τα άλλα επίπεδα μέσα στην `omada` του επιπέδου `orofos` με πλαίσιο `plaisio`.
 * @param {{omada, orofos: string, plaisio: object, alla: {orofos, onoma, meleti, plaisio}[], xtise: ({meleti, onoma}) => object | null}} r
 *   xtise = το κέλυφος χτίζει τις στρώσεις μιας μελέτης (εκ., z = −y)
 * @returns {{orofoi: string[], deixe(orofos: string | null): void, perigrapse(kyria: Function, tis: (meleti) => Function): Function}}
 */
export function valeEpipedaStroseon({ omada, orofos, plaisio, alla, xtise }) {
  const mesa = [];
  for (const e of alla) {
    const g = xtise({ meleti: e.meleti, onoma: e.onoma });
    if (!g) continue;
    topothetise(g, thesiMesaSe(plaisio, e.plaisio));
    g.userData[SIMADI] = String(e.orofos);
    if (g.parent !== omada) omada.add(g);
    mesa.push({ ...e, g });
  }
  return {
    orofoi: [orofos, ...mesa.map(e => e.orofos)].map(String),
    /** Μόνο οι στρώσεις ενός επιπέδου, ή όλων (null). */
    deixe(id) { for (const c of omada.children) c.visible = id == null || idiosOrofos(c.userData?.[SIMADI] ?? orofos, id); },
    /** Ο περιγραφέας των στοιχείων, ο καθένας στη μελέτη του επιπέδου του· τα κλειδιά των συνόλων δεν μπλέκονται ανάμεσα σε επίπεδα. */
    perigrapse(kyria, tis) {
      const ana = new Map(mesa.map(e => [e.g, { f: tis(e.meleti), orofos: e.orofos }]));
      return r => {
        const g = omadaEpipedouTou(r.o), e = ana.get(g);
        if (!e) return kyria(r);
        const x = e.f({ ...r, kouti: koutiMesaSe(r.kouti, g) });
        for (const k of ['kleidi', 'goneas']) if (x?.[k] != null) x[k] = `${e.orofos}/${x[k]}`;
        return x;
      };
    },
  };
}

/** Ελευθερώνει γεωμετρίες, υλικά και εικόνες ετικετών της ομάδας (μνήμη κάρτας γραφικών). → πόσα ελευθερώθηκαν */
export function apodesmeyse(omada) {
  const poroi = new Set();
  omada.traverse(o => {
    if (o.geometry) poroi.add(o.geometry);
    for (const m of [o.material].flat()) if (m) { poroi.add(m); if (m.map) poroi.add(m.map); }
  });
  for (const p of poroi) p.dispose?.();
  return poroi.size;
}
