// Ορατότητα στοιχείων (3D-ΠΡΟΒ 1): ΜΙΑ κατάσταση ανά στοιχείο, το κανάλι «κρυφό» του ylika.js. Σε αυτήν γράφουν ΟΛΑ: τα
// κουτάκια του δέντρου (όροφος → επίπεδο → στοιχείο), τα «Επίπεδα 3D» της σελίδας και τα «Μόνο αυτό» / «Κρύψε αυτό» /
// «Δείξε όλα». Ο γονέας δεν έχει δική του κατάσταση: βγαίνει από τα παιδιά του (ναι / όχι / μερικώς).
// Προς τα έξω σε μορφή BCF (Components / Visibility: προεπιλογή + εξαιρέσεις κατά GlobalId), όπως τα ClippingPlanes του tomes.js.
import { epipedoStoixeiou, gidLista, oratotitaBcf, tritiKatastasi } from './logiki.js';
import { KANALI } from './ylika.js';
import { ARXIKA_EPIPEDA, arxikaEpipeda } from './synodeutika.js';
import { idies, KATA_KANONA, kleidiMono, VIMATA, xorisMono } from './istoriko_oratotitas.js';

export function oratotita(ctx) {
  // κανόνες για όροφο που θα φορτώσει ΜΕΤΑ (οι φορτωμένοι έχουν ήδη την κατάστασή τους)
  const kleista = new Set();   // επίπεδα που έκλεισαν σε όλους τους ορόφους
  let neoiKryfoi = false;      // απομόνωση: ό,τι έρθει, έρχεται κρυφό
  let apomonosi = false;       // από το «Μόνο αυτό» ως το «Δείξε όλα»: στο X-ray τα κρυφά φαίνονται γκρίζα (emfanisi.js)
  let mono = null;             // «Μόνο αυτό»: {orofos, id}
  // ΕΔΑΦ-01: επίπεδα με αρχική κατάσταση ανά όροφο (synodeutika.js), ώσπου να τα αλλάξει ο χρήστης.
  // epiloges: επίπεδο → ορατό (true / false), ή null όταν άλλαξε μόνο ένα μέρος του (στοιχείο ή ένας όροφος): μένει όπως είναι
  const arx = arxikaEpipeda(ctx.r?.arxikaEpipeda ?? { ...ARXIKA_EPIPEDA, ...ctx.idx?.arxika_epipeda }), epiloges = new Map();
  const kleistoApoArxi = (ly, tora = null) => arx.exei(ly) && arx.kleisto(ly, tora ?? ctx.oratoiOrofoi?.() ?? ctx.oratoi());   // όχι τα οκνά: αυτά ρωτούν εδώ αν χρειάζονται
  /** Κλειστό τώρα: η επιλογή του χρήστη, αλλιώς η αρχική κατάσταση· null = μην το αγγίξεις. */
  const kleistoTora = (ly, tora) => { const e = epiloges.get(ly); return e === undefined ? kleistoApoArxi(ly, tora) : e === null ? null : !e; };
  let kanonasOpsis = null;     // όψη που άνοιξε (BCF): {dv, ex, orofoi} για όσους από τους orofoi φορτώσουν μετά (3D-ΔΕΝΤΡΟ-01)

  // Επιστροφή σε προηγούμενη ορατότητα (istoriko_oratotitas.js)
  const vimata = [], synimmena = new Map();   // φωτογραφίες, η πιο νέα τελευταία · όνομα → {pare, vale, efarmose}: διακόπτες που πάνε μαζί (π.χ. «Ρολά»)
  let apomonomeno = null;      // το «Μόνο» που ισχύει: {kleidi, prin, meta, epipeda}
  let vathos = 0, allaxan = false, mesaSeMono = false;

  /** Τα στοιχεία ενός κόμβου: {orofos, id} στοιχείο · {orofos, ly} επίπεδο ορόφου · {orofos} · {ly} σε όλους · {} όλα. */
  const eggrafes = () => [...ctx.FL.values(), ...(ctx.xena?.values() ?? [])];   // ΜΕΛ-ΕΠΙΛ-02: και οι στρώσεις της μελέτης
  /** Επίπεδο → θέσεις στοιχείων μιας εγγραφής, μία φορά: το μενού ρωτά για κάθε επίπεδο χωριστά, και κάθε φορά περνούσαν όλα τα στοιχεία. */
  const anaEpipedo = new WeakMap();
  function theseis(r, ly) {
    let e = anaEpipedo.get(r);
    if (e?.feats !== r.feats || e.n !== r.feats.length) {
      e = { feats: r.feats, n: r.feats.length, m: new Map() };
      r.feats.forEach((s, i) => { const l = epipedoStoixeiou(s); if (e.m.has(l)) e.m.get(l).push(i); else e.m.set(l, [i]); });
      anaEpipedo.set(r, e);
    }
    return e.m.get(ly) ?? [];
  }
  function kathe({ orofos = null, ly = null, id = null }, f) {
    for (const r of eggrafes()) {
      // ο όροφος έχει μαζί του και το κομμάτι του προχείρου του (ADR-0044): αλλιώς «Μόνο αυτός» θα άφηνε τρύπες στα αλλαγμένα
      if (!r.kat || (orofos != null && r.id !== String(orofos) && (id != null || ctx.proxeiro?.orofos(r.id) !== String(orofos)))) continue;
      if (id != null) { if (r.feats[id]) f(r, id, r.feats[id]); continue; }   // ένα στοιχείο: χωρίς σάρωση του ορόφου
      if (ly == null) r.feats.forEach((s, i) => f(r, i, s)); else for (const i of theseis(r, ly)) f(r, i, r.feats[i]);
    }
  }

  /** Πλέγμα χωρίς κανένα ορατό στοιχείο δεν στέλνεται καθόλου στην κάρτα γραφικών (ούτε το γέμισμα τομής του). */
  function efarmogi() {
    const exei = o => !o.userData.keno && !o.userData.adeio, ola = [...ctx.FL.values()];
    // 3D-ΕΛΑΦ-08: αν φαίνονται ΜΟΝΟ ελαφριά επίπεδα (απομόνωση), στην κίνηση μένουν: αλλιώς η οθόνη θα άδειαζε
    const krybei = ctx.elafry && ola.some(r => r.group?.visible !== false && r.meshes.some(o => !o.userData.elafry && exei(o)));
    for (const r of ola) for (const o of r.meshes) o.visible = exei(o) && !(krybei && o.userData.elafry);
    ctx.emfanisi?.efarmogi();
  }
  function metraKena(r) {
    for (const o of r.meshes) {
      const ids = o.userData.ids, n = ids.filter(i => r.kat.get(i, KANALI.kryfo)).length;
      o.userData.keno = ids.length > 0 && n === ids.length; o.userData.exeiKryfa = n > 0;
    }
  }

  /** Τα στοιχεία της εγγραφής σε επίπεδα με αρχική κατάσταση ([i, επίπεδο]): λίγα, βρίσκονται μία φορά στη φόρτωση. */
  const meArxika = new WeakMap();
  const arxikaTis = r => {
    if (!meArxika.has(r)) meArxika.set(r, r.feats.flatMap((s, i) => { const ly = epipedoStoixeiou(s); return arx.exei(ly) ? [[i, ly]] : []; }));
    return meArxika.get(r);
  };
  /** Όσα έκρυψε ο χρήστης, όχι όσα δείχνει πακέτο στη θέση τους. Επίπεδο κλειστό από προεπιλογή δεν μετρά: αλλιώς η ένδειξη «Κρυμμένα» θα άναβε στο άνοιγμα. */
  const kryfa = () => eggrafes().reduce((s, r) => s + (r.kat
    ? r.feats.reduce((n, _, i) => n + r.kat.kryfoXristi(i), 0) - arxikaTis(r).filter(([i, ly]) => r.kat.kryfoXristi(i) && kleistoApoArxi(ly)).length : 0), 0);

  /**
   * Βάζει την αρχική κατάσταση στα επίπεδα που δεν άλλαξε ο χρήστης (σε κάθε αλλαγή ορόφου / λειτουργίας). Δεν αγγίζει
   * απομόνωση, «κανένα», ούτε τους ορόφους που ορίζει μια όψη που άνοιξε. → άλλαξε κάτι;
   */
  function valeArxika() {
    if (neoiKryfoi) return false;
    let allagi = false;
    for (const r of ctx.FL.values()) {
      if (!r.kat || kanonasOpsis?.orofoi.has(r.id)) continue;
      for (const [i, ly] of arxikaTis(r)) {
        const kr = kleistoTora(ly);
        if (kr == null || r.kat.kryfoXristi(i) === kr) continue;
        r.kat.set(i, KANALI.kryfo, kr); allagi = true;
      }
    }
    return allagi;
  }
  const arxika = () => { if (valeArxika()) allaxe(); };

  function allaxe() {
    if (vathos) { allaxan = true; return; }   // μέσα σε βήμα: μία φορά, στο τέλος του
    ctx.antikatastasi?.ananeosi();   // πρώτα: ό,τι δείχνει πακέτο στη θέση στοιχείων του κτιρίου
    for (const r of ctx.FL.values()) if (r.kat) metraKena(r);
    efarmogi();
    ctx.zitaSxediasi();
    ctx.ev.emit('oratotita', { kryfa: kryfa(), mono: mono && { ...mono } });
  }

  const grapse = (k, orato) => kathe(k, (r, i) => r.kat.set(i, KANALI.kryfo, !orato));
  /** Ο χρήστης διάλεξε: από εδώ και πέρα το επίπεδο κρατά ό,τι έβαλε, σε όποιον όροφο κι αν πάει. */
  function epelexe(k, orato) {
    if (k.orofos == null && k.id == null) { if (arx.exei(k.ly)) epiloges.set(k.ly, orato); return; }
    kathe(k, (r, i, s) => { const ly = epipedoStoixeiou(s); if (arx.exei(ly)) epiloges.set(ly, null); });
  }

  /** Άλλαξε ποια πακέτα είναι στην οθόνη (όροφος, φόρτωση): τα στοιχεία που αντικαθιστούν κρύβονται ή γυρίζουν στο ίδιο καρέ. */
  const antikatastasi = () => { if (!ctx.antikatastasi?.ananeosi()) return false; allaxe(); return true; };
  /** Ζητήθηκε με το όνομά του στοιχείο που αντικαθιστά πακέτο: κλείνουν τα επίπεδα του πακέτου, αλλιώς δεν θα φαινόταν. */
  function kleiseAntikatastates(k) {
    for (const ly of ctx.antikatastasi?.epipedaPano(k) ?? []) { epelexe({ ly }, false); kleista.add(ly); grapse({ ly }, false); }
  }

  const fotografia = () => ({
    kat: new Map(eggrafes().filter(r => r.kat).map(r => [r, Uint8Array.from(r.feats, (_, i) => +r.kat.kryfoXristi(i))])),
    kleista: new Set(kleista), epiloges: new Map(epiloges), xoroi: new Set(ctx.xoroi?.oratoi?.() ?? []), alla: new Map([...synimmena].map(([k, x]) => [k, x.pare()])),
    neoiKryfoi, apomonosi, kanonasOpsis, mono, apomonomeno,
  });
  function epanafere(f) {
    ({ neoiKryfoi, apomonosi, kanonasOpsis, mono, apomonomeno } = f);
    kleista.clear(); f.kleista.forEach(ly => kleista.add(ly));
    epiloges.clear(); f.epiloges.forEach((e, ly) => epiloges.set(ly, e));
    for (const r of eggrafes()) {
      if (!r.kat) continue;
      const k = f.kat.get(r), olo = k?.length === r.feats.length;
      if (!olo || k.includes(KATA_KANONA)) kataKanones(r);
      if (olo) k.forEach((x, i) => { if (x !== KATA_KANONA) r.kat.set(i, KANALI.kryfo, !!x); });
    }
    ctx.xoroi?.orise?.(f.xoroi);
    for (const [k, x] of synimmena) if (f.alla.has(k)) x.vale(f.alla.get(k));
    valeArxika();   // η φωτογραφία μπορεί να είναι από άλλον όροφο
    allaxe();
    if (ctx.oratoi().some(id => !ctx.FL.has(id))) ctx.enimerosi?.();   // άνοιξε πάλι επίπεδο που το πακέτο του δεν κατέβηκε
  }
  /** Ό,τι κάνει η f είναι ένα βήμα της «Προηγούμενης προβολής» και μία ειδοποίηση. Βήμα που δεν άλλαξε τίποτα δεν μετρά. */
  function vima(f) {
    if (vathos) return f();
    const prin = fotografia();
    vathos++;
    try { return f(); } finally {
      vathos--;
      if (!idies(prin, fotografia())) { vimata.push(prin); if (vimata.length > (ctx.r?.vimataProvolis ?? VIMATA)) vimata.shift(); }
      if (allaxan) { allaxan = false; allaxe(); }
    }
  }
  /** Αλλαγή της σελίδας, όχι του χρήστη: δεν είναι βήμα, και το «Πίσω» δεν την κρατά ως επιλογή του. */
  function siopila(f) {
    if (vathos) return f();
    const prin = apomonomeno && fotografia();
    vathos++;
    try { return f(); } finally {
      vathos--;
      if (prin && apomonomeno) for (const [r, k] of fotografia().kat) {
        const p = prin.kat.get(r), m = apomonomeno.meta.kat.get(r);
        if (p && m) k.forEach((x, i) => { if (x !== p[i]) m[i] = x; });
      }
      if (allaxan) { allaxan = false; allaxe(); }
    }
  }
  const prinApoMono = () => xorisMono(apomonomeno.prin, apomonomeno.meta, fotografia(), apomonomeno.epipeda, arx.exei, (r, i) => epipedoStoixeiou(r.feats[i]));
  /** Απομόνωση με ό,τι κάνει η f. Δεύτερο «Μόνο» πριν από το «Πίσω»: μένει η εικόνα πριν από το πρώτο. */
  const apomonose = (kleidi, f) => vima(() => {
    const prin = { ...(apomonomeno ? prinApoMono() : fotografia()), apomonomeno: null };
    mesaSeMono = true;
    try { f(); } finally { mesaSeMono = false; }
    apomonomeno = { kleidi, prin, meta: fotografia(), epipeda: new Map() };
  });
  /** «Πίσω» (LAYUNISO). → false χωρίς «Μόνο» που ισχύει */
  function piso() {
    if (!apomonomeno) return false;
    vima(() => {
      const { prin } = apomonomeno;
      epanafere(prinApoMono());
      for (const [k, x] of synimmena) if (x.pare() !== prin.alla.get(k)) x.efarmose?.();   // τον άλλαξε ο χρήστης μετά το «Μόνο»
    });
    return true;
  }
  /** «Προηγούμενη προβολή» (LAYERP). → false όταν δεν υπάρχει πού να γυρίσει */
  function proigoumeni() {
    const f = vimata.pop();
    if (f) epanafere(f);
    return !!f;
  }
  const istoriko = () => ({ vimata: vimata.length, mono: apomonomeno?.kleidi ?? null });
  /** Διακόπτης που γυρίζει μαζί με την ορατότητα. → αποσύνδεση */
  const synodeyei = (onoma, x) => { synimmena.set(onoma, x); return () => { if (synimmena.get(onoma) === x) synimmena.delete(onoma); }; };

  /** Δείχνει ή κρύβει έναν κόμβο με όλα τα παιδιά του (ή πολλά στοιχεία μαζί: [{orofos, id}], ΕΠΙΛ-01). */
  const vale = (k, orato) => vima(() => valeTora(k, orato));
  function valeTora(k, orato) {
    if (Array.isArray(k)) { mono = null; k.forEach(x => { epelexe(x, orato); grapse(x, orato); }); allaxe(); return; }
    const olos = k.orofos == null && k.id == null && k.ly == null;
    if (!olos) epelexe(k, orato);
    if (orato && k.id != null) kleiseAntikatastates(k);
    if (k.orofos == null && k.id == null) {   // ισχύει και για όσους ορόφους δεν έχουν φορτωθεί ακόμη
      if (k.ly == null) apomonomeno = null;
      else if (apomonomeno && !mesaSeMono) apomonomeno = { ...apomonomeno, epipeda: new Map([...apomonomeno.epipeda, [k.ly, orato]]) };
      if (k.ly == null) { neoiKryfoi = !orato; apomonosi = false; kleista.clear(); kanonasOpsis = null; }
      else if (orato) kleista.delete(k.ly);
      else kleista.add(k.ly);
    }
    mono = null;
    grapse(k, orato);
    // «Δείξε όλα»: ξαναφαίνεται ό,τι έκρυψε ο χρήστης· τα κλειστά από προεπιλογή μένουν κλειστά, αν δεν τα άνοιξε ο ίδιος
    if (olos && orato) { for (const [ly, e] of epiloges) if (e !== true) epiloges.delete(ly); valeArxika(); }
    allaxe();
  }

  /**
   * «Μόνο αυτό»: ένα στοιχείο ή πολλά ([{orofos, id}], ΕΠΙΛ-01· στην όψη BCF μετρά το πρώτο), ή ένας κόμβος του δέντρου
   * ({orofos} · {orofos, ly}, 3D-ΔΕΝΤΡΟ-01): όλα τα άλλα κρύβονται, και όσοι όροφοι φορτώσουν μετά.
   */
  const monoAuto = (k, kleidi = kleidiMono(k)) => apomonose(kleidi, () => monoTora(k));
  /** Κουμπί «Μόνο»: το δεύτερο πάτημα στο ίδιο είναι το «Πίσω» του. */
  const monoEnallagi = (k, kleidi = kleidiMono(k)) => { if (apomonomeno?.kleidi === kleidi) piso(); else monoAuto(k, kleidi); };
  function monoTora(k) {
    const lista = Array.isArray(k) ? k : [k];
    neoiKryfoi = apomonosi = true; kleista.clear(); kanonasOpsis = null;
    grapse({}, false); lista.forEach(x => grapse(x, true));
    ctx.xoroi?.orise?.([]);
    mono = { ...lista[0] };
    allaxe();
  }

  /**
   * 'true' | 'false' | 'mixed' (τιμές του aria-checked)· null αν ο κόμβος δεν υπάρχει. Και λίστα [{orofos, id}].
   * Επίπεδο σε όλους ({ly}, το κουμπί «Επίπεδα 3D»): μετρούν οι όροφοι που φαίνονται τώρα (3D-ΟΡΑΤ-01, σημ. 1), ώστε το
   * κουμπί να λέει ό,τι βλέπει ο θεατής· ένα επίπεδο κρυμμένο από το δέντρο σε όροφο που δεν φαίνεται δεν το κάνει «μερικώς».
   * Στοιχείο που αντικαθιστά πακέτο: μόνο του είναι 'false', γιατί δεν φαίνεται· στους γονείς του μετρά η επιλογή του χρήστη, αλλιώς
   * το επίπεδό του θα έμενε «μερικώς» και κανένα κλικ δεν θα το άλλαζε.
   */
  function komvos(k) {
    let n = 0, kr = 0;
    if (Array.isArray(k)) {   // πολλά στοιχεία μαζί, π.χ. ένα σύνολο του δέντρου (ΕΠΙΛ-02)
      k.forEach(x => kathe(x, (r, i) => { n++; if (r.kat.kryfoXristi(i)) kr++; }));
      return tritiKatastasi(kr, n);
    }
    const oloEpipedo = k.ly != null && k.orofos == null && k.id == null, oratoi = oloEpipedo ? new Set(ctx.oratoi()) : null;
    kathe(k, (r, i) => { if (oratoi && !oratoi.has(r.id)) return; n++; if (k.id != null ? r.kat.get(i, KANALI.kryfo) : r.kat.kryfoXristi(i)) kr++; });
    if (!n && k.ly != null && k.orofos == null) return String(!neoiKryfoi && !kleista.has(k.ly) && !kleistoTora(k.ly));   // επίπεδο που δεν φορτώθηκε ακόμη
    return tritiKatastasi(kr, n);
  }

  /**
   * Τι φαίνεται ΤΩΡΑ, για την όψη (viewpoint) ενός θέματος BCF. visibility = το κομμάτι του BCF, ακριβές: μετρούν και οι
   * όροφοι που δεν δείχνει η λειτουργία Μόνο / Ως εδώ / Όλο. Η ελαφριά λειτουργία (apodosi.js) δεν μετρά: είναι στιγμιαία.
   */
  function katastasi() {
    const oratoi = new Set(ctx.oratoi()), st = [];
    kathe({}, (r, i, s) => !r.xeno && st.push({ gid: s.gid, orato: oratoi.has(r.id) && !r.kat.kryfoXristi(i) }));   // όχι όσα δείχνει πακέτο: η όψη θα τα κρατούσε κρυφά και χωρίς αυτό
    // οκνό πακέτο που δεν κατέβηκε είναι κλειστό, όχι άγνωστο (ΟΜΑΔ-03)
    const afortotoi = ctx.SEIRA.filter(id => !ctx.FL.get(id)?.kat && !ctx.synoda?.some(s => s.epipeda && s.paketo === id));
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
  const orise = opsi => vima(() => oriseTora(opsi));
  function oriseTora({ default_visibility, exceptions }) {
    apomonomeno = null;
    const ex = new Set((exceptions || []).map(e => e.ifc_guid)), orofoi = new Set(ctx.oratoi());
    const dv = default_visibility !== false;
    neoiKryfoi = false; apomonosi = !dv; kleista.clear(); epiloges.clear(); mono = null; kanonasOpsis = { dv, ex, orofoi };
    kathe({}, (r, i, s) => r.kat.set(i, KANALI.kryfo, kryfoApoOpsi(r, s)));
    allaxe();
  }

  /**
   * Κρυφό κατά τον κανόνα της όψης, σε όροφο που έδειχνε η λειτουργία όταν άνοιξε: εξαίρεση ⇔ αντίθετο της προεπιλογής.
   * Επίπεδο με αρχική κατάσταση (ΕΔΑΦ-01): έξω από την όψη μένει στην αρχική του, και μέσα στην όψη το ίδιο για στοιχείο
   * χωρίς GlobalId (οι ισοϋψείς), που η όψη δεν μπορεί να το ονομάσει.
   */
  function kryfoApoOpsi(r, s) {
    const { dv, ex, orofoi } = kanonasOpsis, ly = epipedoStoixeiou(s), gids = gidLista(s.gid);
    if (arx.exei(ly) && (!orofoi.has(r.id) || (dv && !gids.length))) return kleistoApoArxi(ly);
    return orofoi.has(r.id) && dv === gids.some(g => ex.has(g));
  }

  /** Η ορατότητα ενός ορόφου μόνο από τους κανόνες, σαν να φορτώνει τώρα. */
  function kataKanones(r) {
    r.feats.forEach((_, i) => r.kat.set(i, KANALI.kryfo, false));
    if (kanonasOpsis) r.feats.forEach((s, i) => r.kat.set(i, KANALI.kryfo, kryfoApoOpsi(r, s)));
    if (neoiKryfoi) r.kat.ola(KANALI.kryfo, true);
    else {
      r.feats.forEach((s, i) => { if (kleista.has(epipedoStoixeiou(s))) r.kat.set(i, KANALI.kryfo, true); });
      if (!kanonasOpsis?.orofoi.has(r.id)) for (const [i, ly] of arxikaTis(r)) r.kat.set(i, KANALI.kryfo, kleistoTora(ly) ?? kleistoApoArxi(ly));
    }
  }

  ctx.anaFortosi.push(r => {
    kataKanones(r);
    apomonomeno?.meta.kat.set(r, Uint8Array.from(r.feats, (_, i) => +r.kat.kryfoXristi(i)));
    if (antikatastasi()) return;
    metraKena(r);
    efarmogi();
  });

  /** Ανοιχτό επίπεδο κατά την επιλογή του χρήστη ή την αρχική κατάσταση, και πριν κατέβει το πακέτο του. tora: ctx.oratoiOrofoi(), αν ο καλών το έχει ήδη. */
  const anoixto = (ly, tora) => !neoiKryfoi && !kleista.has(ly) && !kleistoTora(ly, tora);

  /** Μπήκαν πλέγματα στον όροφο ή άλλαξε το επίπεδο λεπτομέρειάς τους (koufomata3d.js). */
  const plegmata = r => { metraKena(r); efarmogi(); };

  return { efarmogi, plegmata, antikatastasi, vale, monoAuto, arxika, anoixto, kryfa, get apomonosi() { return apomonosi; }, vima, siopila, monoEnallagi, istoriko,
    api: { vale, monoAuto, komvos, katastasi, orise, vima, siopila, apomonose, monoEnallagi, piso, proigoumeni, istoriko, synodeyei } };
}
