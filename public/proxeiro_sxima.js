// Το πρόχειρο 3D πάνω στη ζωντανή έκδοση (ADR-0044): μορφή του /montela/<έργο>/proxeiro. Το γράφει το scripts/proxeiro.mjs.
//   info          κείμενο JSON {v, id, ora, vasi: {κτίριο: sha256 του ζωντανού IFC}, neo: {κτίριο: sha256}, synopsi, onomata: {κτίριο: όνομα στο πακέτο}, kommatia: {κλειδί: sha256}}
//   k/k_<κλειδί>  κείμενο JSON {sha, gz, json}, ίδια μορφή με τα κομμάτια του μοντέλου (gz_vasis.js): το «paketo» και ένα GLB ανά κτίριο και όροφο
// Γράφονται όλα μαζί, σε μία εγγραφή. Το πρόχειρο ισχύει μόνο πάνω στα IFC από τα οποία βγήκε.
export const KLEIDI_PROXEIROU = 'proxeiro', EKDOSI_PROXEIROU = 1, KLEIDI_PAKETOU = 'paketo';

/** index.pigi του μοντέλου → {κτίριο: sha256}, ή null όταν δεν λέει από ποια IFC βγήκε. */
export function shaZontanis(pigi) {
  const l = Array.isArray(pigi?.ktiria) ? pigi.ktiria : [];
  return l.length && l.every(k => k?.ktirio && k.sha256) ? Object.fromEntries(l.map(k => [k.ktirio, k.sha256])) : null;
}

/** Τα ίδια κτίρια με τα ίδια IFC, και στα δύο. */
export function idiaVasi(a, b) {
  const x = Object.keys(a ?? {}), y = Object.keys(b ?? {});
  return x.length > 0 && x.length === y.length && x.every(k => a[k] === b[k]);
}

/** Το κείμενο του info → το πρόχειρο που ισχύει για αυτό το μοντέλο, αλλιώς null. Ποτέ σφάλμα: παλιό ή άγνωστο πρόχειρο απλώς δεν φαίνεται. */
export function proxeiroPouIsxyei(keimeno, pigi) {
  try {
    const x = JSON.parse(keimeno);
    return x?.v === EKDOSI_PROXEIROU && x.kommatia?.[KLEIDI_PAKETOU] && idiaVasi(x.vasi, shaZontanis(pigi)) ? x : null;
  } catch { return null; }
}
