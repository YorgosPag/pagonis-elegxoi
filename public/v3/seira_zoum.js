// Σειρά βημάτων ζουμ (3D-ΕΛΑΦ-02, ADR-0036): ροδέλα, πλήκτρα + / − και τσίμπημα είναι ΜΙΑ κίνηση όσο το ένα βήμα ακολουθεί το άλλο.
//   · Η ακτίνα που βρίσκει την επιφάνεια κάτω από τον δείκτη ρίχνεται στην αρχή της σειράς. Το ζουμ προχωρά πάνω στην ίδια ευθεία,
//     άρα το σημείο μένει κάτω από τον δείκτη και το βάθος του βγαίνει με μια αφαίρεση, όχι με νέα ακτίνα.
//   · Όσο κρατά η σειρά, η ελαφριά εικόνα μένει (apodosi.js). Η πλήρης γυρίζει μία φορά, pausiZoumMs μετά το τελευταίο βήμα.
import * as THREE from 'three';

/** Σχεδιαστικές τιμές (ADR-0003): αλλάζουν ανά σελίδα με `parametroi` στις ρυθμίσεις του viewer. */
export const PROEPILOGES_ZOUM = Object.freeze({
  pausiZoumMs: 500,     // ms χωρίς βήμα: τέλος της σειράς, γυρίζει η πλήρης εικόνα. Πηγή: FastNavPlugin του xeokit (delayBeforeRestoreSeconds 0.5)
  anoxiDeiktiPx: 4,     // px: τόσο μπορεί να τρέμει ο δείκτης χωρίς νέα ακτίνα. Χωρίς εξωτερική πηγή: κάτω από το όριο του κλικ (5 px)
  xanaAktina: 0.25,     // νέα ακτίνα όταν η απόσταση πέσει στο 1/4 εκείνης που είχε η προηγούμενη: από κοντά εμφανίζεται το φινίρισμα (3D-ΦΙΝ-01), που είναι μπροστά. Χωρίς εξωτερική πηγή
});

/**
 * ctx: {ndc(x, y), camera, canvas} του viewer · vres(ndc) → σημείο της γεωμετρίας (Vector3) ή null · ora() → ms.
 * → simeio(x, y): το σημείο κάτω από τον δείκτη, με νέα ακτίνα μόνο όταν χρειάζεται · vima(): έγινε ένα βήμα ·
 *   ypoloipo: ms ως το τέλος της σειράς (0 = καμία σειρά) · xexase(): άλλαξε το μοντέλο, η επόμενη ακτίνα είναι νέα.
 */
export function seiraZoum(ctx, vres, P = PROEPILOGES_ZOUM, ora = () => performance.now()) {
  let teleytaio = -Infinity, e = null;   // e: η τελευταία ακτίνα {kam, ndc, p, vathos, thesi, strofi, dir}
  const f = new THREE.Vector3(), v = new THREE.Vector3();
  const ypoloipo = () => Math.max(0, teleytaio + P.pausiZoumMs - ora());
  const vathos = (kam, p) => v.copy(p).sub(kam.position).dot(kam.getWorldDirection(f));

  function isxyei(ndc) {
    const kam = ctx.camera;
    if (!e || e.kam !== kam || !ypoloipo()) return false;
    const w = (ctx.canvas.clientWidth || 1) / 2, h = (ctx.canvas.clientHeight || 1) / 2;
    const konta = (x, y) => Math.hypot((x - ndc.x) * w, (y - ndc.y) * h) <= P.anoxiDeiktiPx;
    if (e.p) {   // το σημείο είναι ακόμη κάτω από τον δείκτη: πιάνει μαζί δείκτη, περιστροφή και μετακίνηση που έγιναν στο μεταξύ
      const d = vathos(kam, e.p);
      if (!(d > 1e-6) || d < e.vathos * P.xanaAktina) return false;
      kam.updateMatrixWorld(); v.copy(e.p).project(kam);
      return konta(v.x, v.y);
    }
    // κενό κάτω από τον δείκτη: μένει κενό όσο η κάμερα είναι πάνω στην ίδια ευθεία και κοιτά το ίδιο
    v.copy(kam.position).sub(e.thesi);
    return konta(e.ndc.x, e.ndc.y) && e.strofi.angleTo(kam.quaternion) < 1e-6 && v.addScaledVector(e.dir, -v.dot(e.dir)).length() <= 1e-3;
  }

  return {
    simeio(x, y) {
      const ndc = ctx.ndc(x, y), kam = ctx.camera;
      if (isxyei(ndc)) return e.p;
      const p = vres(ndc) ?? null;
      e = { kam, ndc: ndc.clone(), p: p && p.clone(), vathos: p ? vathos(kam, p) : 0, thesi: kam.position.clone(), strofi: kam.quaternion.clone(), dir: new THREE.Vector3(ndc.x, ndc.y, 0.5).unproject(kam).sub(kam.position).normalize() };
      return e.p;
    },
    vima() { teleytaio = ora(); },
    get ypoloipo() { return ypoloipo(); },
    xexase() { e = null; },
  };
}
