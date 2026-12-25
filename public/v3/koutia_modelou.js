// ΡΟΛΟ-ΠΑΡ-02: το κουτί ενός στοιχείου όπως γράφτηκε στο μοντέλο (`bb` του GLB), ανεξάρτητα από κίνηση. Καθαρή λογική, χωρίς
// three.js. Η τρέχουσα θέση είναι στο koutia_thesis.js. Κουτί = [minx, miny, minz, maxx, maxy, maxz], μέτρα, Y πάνω.

/** Ένωση δύο κουτιών· null = δεν υπάρχει. */
export const enosi = (a, b) => (!a ? b : !b ? a : [0, 1, 2].map(i => Math.min(a[i], b[i])).concat([3, 4, 5].map(i => Math.max(a[i], b[i]))));

/** Η στοίβα ρολού (rolo_parametriko.js) που σχεδιάζει το στοιχείο, ή null. */
export const stoivaTou = (rec, id) => rec?.rola?.stoives?.find(s => s.index === id || s.kourtina.includes(id)) || null;

/** Το κουτί του στοιχείου στο μοντέλο, ή null. Για στοίβα ρολού: όλη η κλειστή κουρτίνα, όχι το ένα φυλλαράκι. */
export function koutiModelou(rec, id) {
  const s = stoivaTou(rec, id);
  return (s && s.kourtina.reduce((b, i) => enosi(b, rec.feats[i]?.bb || null), null)) || rec?.feats?.[id]?.bb || null;
}

/**
 * Τα κουτιά στο μοντέλο όλων των στοιχείων των ορόφων `recs` εκτός από το {rec, id}: οι στόχοι έλξης της μετακίνησης.
 * Στοίβα ρολού = ΕΝΑ κουτί, όλη η κλειστή κουρτίνα· όταν μετακινείται η ίδια, λείπει ολόκληρη (δεν έλκεται από τον εαυτό της).
 */
export function koutiaAllon(recs, { rec, id }) {
  const ap = [];
  for (const r of recs) {
    const dikia = r === rec ? stoivaTou(r, id) : null, paraleipse = new Set(r === rec ? [id] : []);
    for (const s of r.rola?.stoives || []) {
      for (const i of [s.index, ...s.kourtina]) paraleipse.add(i);
      if (s !== dikia) ap.push(koutiModelou(r, s.index));
    }
    r.feats.forEach((f, i) => { if (!paraleipse.has(i)) ap.push(f?.bb); });
  }
  return ap.filter(Boolean);
}
