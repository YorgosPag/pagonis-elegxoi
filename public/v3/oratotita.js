// Ορατότητα στοιχείων (3D-ΠΡΟΒ 1): ΜΙΑ κατάσταση ανά στοιχείο, το κανάλι «κρυφό» του ylika.js. Σε αυτήν γράφουν ΟΛΑ: τα
// κουτάκια του δέντρου (όροφος → επίπεδο → στοιχείο), τα «Επίπεδα 3D» της σελίδας και τα «Μόνο αυτό» / «Κρύψε αυτό» /
// «Δείξε όλα». Ο γονέας δεν έχει δική του κατάσταση: βγαίνει από τα παιδιά του (ναι / όχι / μερικώς).
// Προς τα έξω σε μορφή BCF (Components / Visibility: προεπιλογή + εξαιρέσεις κατά GlobalId), όπως τα ClippingPlanes του tomes.js.
import { epipedoStoixeiou, gidLista, oratotitaBcf, tritiKatastasi } from './logiki.js';
import { KANALI } from './ylika.js';

export function oratotita(ctx) {
  // κανόνες για όροφο που θα φορτώσει ΜΕΤΑ (οι φορτωμένοι έχουν ήδη την κατάστασή τους)
  const kleista = new Set();   // επίπεδα που έκλεισαν σε όλους τους ορόφους
  let neoiKryfoi = false;      // απομόνωση: ό,τι έρθει, έρχεται κρυφό
  let apomonosi = false;       // από το «Μόνο αυτό» ως το «Δείξε όλα»: στο X-ray τα κρυφά φαίνονται γκρίζα (emfanisi.js)
  let mono = null;             // «Μόνο αυτό»: {orofos, id}
  let kanonasOpsis = null;     // όψη που άνοιξε (BCF): {dv, ex, orofoi} για όσους από τους orofoi φορτώσουν μετά (3D-ΔΕΝΤΡΟ-01)

  /** Τα στοιχεία ενός κόμβου: {orofos, id} στοιχείο · {orofos, ly} επίπεδο ορόφου · {orofos} · {ly} σε όλους · {} όλα. */
  const eggrafes = () => [...ctx.FL.values(), ...(ctx.xena?.values() ?? [])];   // ΜΕΛ-ΕΠΙΛ-02: και οι στρώσεις της μελέτης
  function kathe({ orofos = null, ly = null, id = null }, f) {
    for (const r of eggrafes()) {
      if (!r.kat || (orofos != null && r.id !== String(orofos))) continue;
      if (id != null) { if (r.feats[id]) f(r, id, r.feats[id]); continue; }   // ένα στοιχείο: χωρίς σάρωση του ορόφου
      r.feats.forEach((s, i) => { if (ly == null || epipedoStoixeiou(s) === ly) f(r, i, s); });
    }
  }

  /** Πλέγμα χωρίς κανένα ορατό στοιχείο δεν στέλνεται καθόλου στην κάρτα γραφικών (ούτε το γέμισμα τομής του). */
  function efarmogi() {
    for (const r of ctx.FL.values()) for (const o of r.meshes) o.visible = !o.userData.keno && !(ctx.elafry && o.userData.elafry);
    ctx.emfanisi?.efarmogi();
  }
  function metraKena(r) {
    for (const o of r.meshes) {
      const ids = o.userData.ids, n = ids.filter(i => r.kat.get(i, KANALI.kryfo)).length;
      o.userData.keno = ids.length > 0 && n === ids.length; o.userData.exeiKryfa = n > 0;
    }
  }

  const kryfa = () => eggrafes().reduce((s, r) => s + (r.kat ? r.kat.plithosMe(KANALI.kryfo) : 0), 0);

  function allaxe() {
    for (const r of ctx.FL.values()) if (r.kat) metraKena(r);
    efarmogi();
    ctx.zitaSxediasi();
    ctx.ev.emit('oratotita', { kryfa: kryfa(), mono: mono && { ...mono } });
  }

  const grapse = (k, orato) => kathe(k, (r, i) => r.kat.set(i, KANALI.kryfo, !orato));

  /** Δείχνει ή κρύβει έναν κόμβο με όλα τα παιδιά του (ή πολλά στοιχεία μαζί: [{orofos, id}], ΕΠΙΛ-01). */
  function vale(k, orato) {
    if (Array.isArray(k)) { mono = null; k.forEach(x => grapse(x, orato)); allaxe(); return; }
    if (k.orofos == null && k.id == null) {   // ισχύει και για όσους ορόφους δεν έχουν φορτωθεί ακόμη
      if (k.ly == null) { neoiKryfoi = !orato; apomonosi = false; kleista.clear(); kanonasOpsis = null; }
      else if (orato) kleista.delete(k.ly);
      else kleista.add(k.ly);
    }
    mono = null;
    grapse(k, orato);
    allaxe();
  }

  /**
   * «Μόνο αυτό»: ένα στοιχείο ή πολλά ([{orofos, id}], ΕΠΙΛ-01· στην όψη BCF μετρά το πρώτο), ή ένας κόμβος του δέντρου
   * ({orofos} · {orofos, ly}, 3D-ΔΕΝΤΡΟ-01): όλα τα άλλα κρύβονται, και όσοι όροφοι φορτώσουν μετά.
   */
  function monoAuto(k) {
    const lista = Array.isArray(k) ? k : [k];
    neoiKryfoi = apomonosi = true; kleista.clear(); kanonasOpsis = null;
    grapse({}, false); lista.forEach(x => grapse(x, true));
    mono = { ...lista[0] };
    allaxe();
  }

  /**
   * 'true' | 'false' | 'mixed' (τιμές του aria-checked)· null αν ο κόμβος δεν υπάρχει. Και λίστα [{orofos, id}].
   * Επίπεδο σε όλους ({ly}, το κουμπί «Επίπεδα 3D»): μετρούν οι όροφοι που φαίνονται τώρα (3D-ΟΡΑΤ-01, σημ. 1), ώστε το
   * κουμπί να λέει ό,τι βλέπει ο θεατής· ένα επίπεδο κρυμμένο από το δέντρο σε όροφο που δεν φαίνεται δεν το κάνει «μερικώς».
   */
  function komvos(k) {
    let n = 0, kr = 0;
    if (Array.isArray(k)) {   // πολλά στοιχεία μαζί, π.χ. ένα σύνολο του δέντρου (ΕΠΙΛ-02)
      k.forEach(x => kathe(x, (r, i) => { n++; if (r.kat.get(i, KANALI.kryfo)) kr++; }));
      return tritiKatastasi(kr, n);
    }
    const oloEpipedo = k.ly != null && k.orofos == null && k.id == null, oratoi = oloEpipedo ? new Set(ctx.oratoi()) : null;
    kathe(k, (r, i) => { if (oratoi && !oratoi.has(r.id)) return; n++; if (r.kat.get(i, KANALI.kryfo)) kr++; });
    if (!n && k.ly != null && k.orofos == null) return String(!neoiKryfoi && !kleista.has(k.ly));   // επίπεδο που δεν φορτώθηκε ακόμη
    return tritiKatastasi(kr, n);
  }

  /**
   * Τι φαίνεται ΤΩΡΑ, για την όψη (viewpoint) ενός θέματος BCF. visibility = το κομμάτι του BCF, ακριβές: μετρούν και οι
   * όροφοι που δεν δείχνει η λειτουργία Μόνο / Ως εδώ / Όλο. Η ελαφριά λειτουργία (apodosi.js) δεν μετρά: είναι στιγμιαία.
   */
  function katastasi() {
    const oratoi = new Set(ctx.oratoi()), st = [];
    kathe({}, (r, i, s) => !r.xeno && st.push({ gid: s.gid, orato: oratoi.has(r.id) && !r.kat.get(i, KANALI.kryfo) }));
    const afortotoi = ctx.SEIRA.filter(id => !ctx.FL.get(id)?.kat);
    return { ...oratotitaBcf(st, !afortotoi.length), afortotoi, kryfa: kryfa(), mono: mono && { ...mono } };
  }

  /**
   * Επαναφορά από όψη (BCF Components / Visibility), για τους ορόφους που δείχνει η λειτουργία: ορατό = προεπιλογή, εκτός
   * από τις εξαιρέσεις (κατά GlobalId). Οι κανόνες «Επίπεδα 3D» / «Μόνο αυτό» μηδενίζονται· στοιχείο χωρίς GlobalId = προεπιλογή· με πολλά (gid λίστα) = εξαίρεση αν είναι κάποιο.
   * 3D-ΔΕΝΤΡΟ-01: όψη απομόνωσης (προεπιλογή «κρυφό») = απομόνωση, όπως το «Μόνο αυτό» (φαντάσματα στο X-ray)· και ο κανόνας
   * της όψης ισχύει για όσους ορόφους φορτώσουν μετά (BCF: ό,τι δεν είναι εξαίρεση παίρνει την προεπιλογή), ως το «Δείξε όλα».
   * Όροφος που δεν έδειχνε η λειτουργία όταν άνοιξε η όψη δεν παίρνει τον κανόνα, είτε είχε ήδη φορτώσει είτε φορτώσει μετά:
   * τον έκρυβε το «Μόνο» / «Ως εδώ», όχι ο χρήστης, άρα με το «Όλο» φαίνεται ολόκληρος, σε όποια σειρά κι αν φορτώσουν.
   */
  function orise({ default_visibility, exceptions }) {
    const ex = new Set((exceptions || []).map(e => e.ifc_guid)), orofoi = new Set(ctx.oratoi());
    const dv = default_visibility !== false;
    neoiKryfoi = false; apomonosi = !dv; kleista.clear(); mono = null; kanonasOpsis = { dv, ex, orofoi };
    kathe({}, (r, i, s) => r.kat.set(i, KANALI.kryfo, kryfoApoOpsi(r, s)));
    allaxe();
  }

  /** Κρυφό κατά τον κανόνα της όψης, σε όροφο που έδειχνε η λειτουργία όταν άνοιξε: εξαίρεση ⇔ αντίθετο της προεπιλογής. */
  function kryfoApoOpsi(r, s) { return kanonasOpsis.orofoi.has(r.id) && kanonasOpsis.dv === gidLista(s.gid).some(g => kanonasOpsis.ex.has(g)); }

  ctx.anaFortosi.push(r => {
    if (kanonasOpsis) r.feats.forEach((s, i) => r.kat.set(i, KANALI.kryfo, kryfoApoOpsi(r, s)));
    if (neoiKryfoi) r.kat.ola(KANALI.kryfo, true);
    else r.feats.forEach((s, i) => { if (kleista.has(epipedoStoixeiou(s))) r.kat.set(i, KANALI.kryfo, true); });
    metraKena(r);
    efarmogi();
  });

  return { efarmogi, vale, monoAuto, kryfa, get apomonosi() { return apomonosi; }, api: { vale, monoAuto, komvos, katastasi, orise } };
}
