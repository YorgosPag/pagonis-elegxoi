// Επιλογή (σημ. 13): πρώτο χτύπημα = ό,τι είναι μπροστά (και γυαλί)· ξανά κλικ στο ίδιο σημείο → το επόμενο ΔΙΑΦΟΡΕΤΙΚΟ
// στοιχείο κάτω από τον δείκτη (κύκλος, όπως το Tab στο Revit), με ένδειξη «1 / 3». Με ποντίκι και Tab (perasma.js),
// το κλικ επιλέγει ό,τι φωτίζεται.
// Απομόνωση (σημ. 14, 19): «Μόνο αυτό» / «Κρύψε αυτό» / «Δείξε όλα» ανά στοιχείο (oratotita.js).
// Κάτοψη ↔ 3D κατά θέση (σημ. 30β): σημείο κάτοψης → κατακόρυφη ακτίνα από το ύψος τομής του ορόφου.
// ΕΠΙΛ-01, σημ. 3–5: ΠΟΛΛΑΠΛΗ επιλογή (σύνολο στο κανάλι «επιλογή»· το πρώτο = «τρέχον», για κάρτα, τομές, εστίαση).
//   · Ctrl / ⌘ / Shift + κλικ: προσθέτει ή βγάζει (όπως Revit / Navisworks). Κλικ στο κενό χωρίς πλήκτρο: καθαρίζει.
//   · Ανάλυση επιλογής (Navisworks «Selection Resolution»): Στοιχείο / Ομάδα (σύνολο `goneas` ή επίπεδο) / Όροφος, για το κλικ στο 3D.
//   · Επιλογή όμοιων: ίδιος τύπος, αλλιώς ίδια κλάση IFC στο ίδιο επίπεδο (πεδία `typos`, `ifc` του glb-klasi, logiki.kleidiTypou), στον όροφο ή σε όλους.
//   · Παράθυρο (window / crossing) πάνω στα κουτιά των στοιχείων (plaisio.js σχεδιάζει το ορθογώνιο).
//   Γεγονός «epilogi»: { ...το τρέχον, plithos, ola: [{orofos, id}] } ή null· όποιος διαβάζει μόνο το τρέχον δεν αλλάζει.
// ΕΠΙΛ-02, φάση 2: σύνολο και μέρη (meri.js, πεδίο `goneas` = GlobalId του συνόλου, IfcRelAggregates / IfcRelNests).
//   · Κλικ στο 3D (ανάλυση «Στοιχείο») σε μέρος συνόλου = ΟΛΟ το εξωτερικό σύνολο· τρέχον = η κεφαλή (ή το πρώτο μέρος).
//   · Με το ποντίκι πάνω στο 3D: Tab / Shift+Tab = επόμενο / προηγούμενο μέρος, Enter = μέσα στο υπο-σύνολο,
//     Esc = ένα επίπεδο πίσω (στο εξωτερικό σύνολο το Esc μένει της σελίδας). Διπλό κλικ = ένα επίπεδο πιο μέσα.
//   · Το Tab των μερών προηγείται του Tab σε βάθος (perasma.js) μόνο όσο η επιλογή είναι σύνολο: το epilogi δημιουργείται
//     πριν από το perasma (pyrinas.js), άρα ο ακροατής του document τρέχει πρώτος.
//   · Το γεγονός «epilogi» έχει και `meri: {synolo, meros}` όταν η επιλογή είναι σύνολο ή μέρος του.
// ΕΠΙΛ-03 (Tab όπως το Revit, απόφαση Γιώργου 21/12/2026):
//   · Με τον δείκτη πάνω σε στοιχείο συνόλου, το Tab του perasma.js κυκλώνει τους υποψηφίους (ypopsifioi() εδώ → meri.js):
//     όλο το σύνολο → κάθε μέρος του → το επόμενο στοιχείο που επικαλύπτεται, με «Tab: επόμενο (2/7)». Το κλικ επιλέγει
//     ό,τι φωτίζεται (σύνολο ή μέρος, με την κατάσταση των μερών, άρα το Tab μετά το κλικ συνεχίζει από εκεί).
//   · Μετά το κλικ σε σύνολο: ένδειξη «Tab: επόμενο (2/7) · Esc: όλο το σύνολο» κάτω στη μέση του 3D (αριστερά οι άξονες, δεξιά το ανθρωπάκι) (role=status).
//   · Ανάλυση «Ομάδα» σε στοιχείο με `goneas`: το Tab βγάζει τα μέρη του άμεσου συνόλου (πριν: τίποτα).
//   · Η κάτοψη 2D ακολουθεί μέσω του γεγονότος «epilogi» (syndesi_opseon), όπως κάθε επιλογή.
//   · Tab μόνο με τον δείκτη πάνω στο 3D ή την εστίαση στον καμβά, ποτέ μέσα σε πεδίο κειμένου ή στο δέντρο.
// 3D-ΔΕΝΤΡΟ-02: Ctrl+H = «Κρύψε» την επιλογή (Navisworks), με τον δείκτη στο 3D ή την εστίαση στο 3D / στο δέντρο·
//   «Πολλαπλή επιλογή» (api.pollapli) για την αφή, όπου δεν υπάρχει Ctrl: κάθε άγγιγμα βάζει / βγάζει.
import * as THREE from 'three';
import {
  kyklosEpilogis, monadika, katopsiSe3d, tridiastatoSeKatopsi, kleidi, apoKleidi, analysiEpilogis, egkyriAnalysi,
  syndyasmos, omoiaStoixeia, kleidiTypou, koryfesKoutiou, piasmenoApoParathyro, piasmenoStinKatopsi, gidLista,
} from './logiki.js';
import { KANALI } from './ylika.js';
import { koutiaOrofou, koutiStoixeion, seBox3 } from './koutia_thesis.js';
import { troposKlik } from './epilogi_katopsis.js';
import { piastikeApoStroseis } from './epilogi_stroseon.js';
import { synola, klik as klikMeri, katevasma, pliktroMeri, synoloStoixeiou, olaTou, ypopsifioi as ypopsifioiMeri, keimenoMeron } from './meri.js';

const KLIK_PX = 5;
const KEIMENO = 'input, textarea, select, [contenteditable=""], [contenteditable=true], [role=tree]';
const SYNOLA = new WeakMap();   // feats ορόφου → σύνολα (meri.synola), μία φορά ανά φόρτωση
const synolaOrofou = r => { let s = SYNOLA.get(r.feats); if (!s) SYNOLA.set(r.feats, s = synola(r.feats)); return s; };
const PEDIO_KEIMENOU = 'input, textarea, select, [contenteditable=""], [contenteditable=true]';

export function epilogi(ctx) {
  const { canvas, ev, signal } = ctx, egg = canvas.ownerDocument;
  let trexousa = null;         // {orofos, id}
  let kyklos = null;           // κατάσταση του κύκλου επιλογής (logiki.kyklosEpilogis)
  let kato = null;
  let kryfike = null;          // 3D-ΟΡΑΤ-01: το επιλεγμένο που κρύφτηκε {orofos, id}, ώσπου να ξαναδειχτεί ή να επιλεγεί άλλο
  let synolo = [];             // ΕΠΙΛ-01: κλειδιά «όροφος#id» όλων των επιλεγμένων, με σειρά· synolo[0] = trexousa
  let meri = null;             // ΕΠΙΛ-02: {orofos, k} όταν η επιλογή είναι σύνολο ή μέρος του (k = κατάσταση του meri.js)
  let teleytaioKlik = null;    // {orofos, id}: το στοιχείο του τελευταίου κλικ στο 3D
  let prinKlik = null;         // {meri, h} όπως ήταν ΠΡΙΝ από το τελευταίο κλικ: το διπλό κλικ ξεκινά από το πρώτο του κλικ
  let panoSto3d = false;       // ο δείκτης είναι πάνω στο 3D (Tab των μερών, Ctrl+H)
  let pollapli = false;        // κάθε κλικ / άγγιγμα στο 3D βάζει / βγάζει (όπως το Ctrl+κλικ)
  // ΜΕΛ-ΕΠΙΛ-03: «ξένο» επιλεγμένο, έξω από το IFC (π.χ. έπιπλο της μελέτης διαμερίσματος): {kleidi, titlos, objs, katharise}.
  // Μία επιλογή: ή το ξένο ή στοιχεία IFC, ποτέ και τα δύο. Τα κλειδιά «όροφος#id» και το συμβάν «epilogi» δεν το ξέρουν.
  let xeno = null;
  const MNIMI = 'analysiEpilogis';
  let analysi = egkyriAnalysi(ctx.r.analysiEpilogis ?? ctx.r.mnimi?.get?.(MNIMI));

  const rec = id => ctx.FL.get(String(id));
  const kryfo = k => !!rec(k.orofos)?.kat?.get(k.id, KANALI.kryfo);

  function plirofories(orofos, id, extra = {}) {
    const r = rec(orofos), f = r?.feats[id];
    if (!f) return null;
    const bb = koutiStoixeion([{ rec: r, id }]), kentro = bb ? seBox3(bb).getCenter(new THREE.Vector3()) : null;
    const simeio = extra.simeio || kentro;
    return {
      orofos: r.id, id, stoixeio: f,
      onomaOrofou: ctx.flo(r.id)?.onoma || r.id,
      pgh_id: f.ud?.PGH_ID || null,
      thesi: simeio ? simeio.toArray() : null,
      katopsi: simeio ? tridiastatoSeKatopsi(simeio.x, simeio.z) : null,
      ...extra, simeio: undefined,
    };
  }

  /**
   * Νέο σύνολο επιλογής (κλειδιά, με σειρά). proto = το κλειδί που γίνεται «τρέχον» αν είναι μέσα (αλλιώς το πρώτο).
   * apo = '3d' | 'dentro' | 'katopsi' | 'parathyro' | 'omoia' | 'api' | 'kryfike'.
   */
  function valeSynolo(kleidia, { meri: m = null, ...extra } = {}, proto = null) {
    if (extra.apo !== 'kryfike' && kryfike) { kryfike = null; ev.emit('kryfike', null); }
    if (extra.apo !== 'xeno') sviseXeno();
    const nea = monadika(kleidia.map(String)).filter(k => { const { orofos, id } = apoKleidi(k); return !!rec(orofos)?.feats[id] && !!rec(orofos).kat; });
    if (proto != null && nea.includes(proto)) nea.splice(nea.indexOf(proto), 1), nea.unshift(proto);
    const meni = new Set(nea);
    for (const k of synolo) if (!meni.has(k)) { const { orofos, id } = apoKleidi(k); rec(orofos)?.kat?.set(id, KANALI.epilogi, false); }
    for (const k of nea) { const { orofos, id } = apoKleidi(k); rec(orofos).kat.set(id, KANALI.epilogi, true); }
    synolo = nea;
    trexousa = nea.length ? apoKleidi(nea[0]) : null;
    meri = nea.length ? m : null;
    const pl = trexousa && plirofories(trexousa.orofos, trexousa.id, nea.length > 1 ? { ...extra, kyklos: undefined } : extra);
    ctx.zitaSxediasi();
    // η επιστροφή = ό,τι και το συμβάν (με `ola` / `plithos`): η κάτοψη της «Κάτοψη + 3D» καλεί apoKatopsi
    // σιωπηλά (χωρίς το συμβάν) και ζωγραφίζει από την επιστροφή, οπότε χωρίς `ola` έμενε κόκκινο μόνο το τελευταίο.
    const p = pl ? { ...pl, apo: extra.apo || 'api', plithos: nea.length, ola: nea.map(apoKleidi),
      ...(meri ? { meri: { synolo: meri.k.synolo, meros: meri.k.meros } } : {}) } : null;
    ev.emit('epilogi', p);
    return p;
  }

  /** ΜΕΛ-ΕΠΙΛ-03: σβήνει το ξένο επιλεγμένο (ο τονισμός του γυρίζει με το δικό του katharise) και το λέει («xeno», null). */
  function sviseXeno() {
    if (!xeno) return;
    const x = xeno;
    xeno = null;
    try { x.katharise?.(); } finally { ev.emit('xeno', null); }
  }

  /**
   * ΜΕΛ-ΕΠΙΛ-03: ξένο επιλεγμένο x = {kleidi, titlos?, objs: Object3D[], katharise?()} ή null. Σβήνει πρώτα την επιλογή IFC
   * (μία επιλογή) και το προηγούμενο ξένο. → η περιγραφή του {kleidi, titlos, plithos: 1} ή null.
   */
  function valeXeno(x) {
    const objs = (x?.objs || []).filter(Boolean);
    if (!x || x.kleidi == null || !objs.length) { sviseXeno(); return null; }   // null: μόνο το ξένο· η επιλογή IFC μένει
    if (xeno && xeno.kleidi !== x.kleidi) sviseXeno();
    if (synolo.length) valeSynolo([], { apo: 'xeno' });
    kyklos = null;
    xeno = { kleidi: String(x.kleidi), titlos: x.titlos ?? String(x.kleidi), objs, katharise: x.katharise };
    const p = perigrafiXenou();
    ev.emit('xeno', p);
    ctx.zitaSxediasi();
    return p;
  }
  const perigrafiXenou = () => (xeno ? { kleidi: xeno.kleidi, titlos: xeno.titlos, plithos: 1, apo: 'xeno' } : null);

  /**
   * Επιλογή στοιχείου (ή κανενός). extra.tropos = 'nea' | 'prosthesi' | 'afairesi' | 'enallagi' (logiki.syndyasmos)·
   * extra.analysi = true: το κλικ επιλέγει κατά την ανάλυση επιλογής (Στοιχείο / Ομάδα / Όροφος), χωρίς τα κρυφά.
   * ΕΠΙΛ-02: με ανάλυση «Στοιχείο», μέρος συνόλου → όλο το εξωτερικό σύνολο (με Ctrl+κλικ μπαίνει / βγαίνει όλο μαζί).
   */
  function epilexe(orofos, id, extra = {}) {
    const { tropos = 'nea', analysi: meAnalysi = false, ...allo } = extra;
    if (orofos == null || id == null || !rec(orofos)?.kat) return tropos === 'nea' ? valeSynolo([], allo) : null;
    const r = rec(orofos);
    let k = kleidi(r.id, id), m = null;
    const sm = meAnalysi && analysi === 'stoixeio' ? klikMeri(synolaOrofou(r), id) : null;
    if (sm?.synolo != null) m = { orofos: r.id, k: sm };
    // ΕΠΙΛ-03: ανάλυση «Ομάδα» σε μέρος συνόλου (`goneas`): ίδια στοιχεία με πριν, αλλά το Tab βγάζει τα μέρη του άμεσου συνόλου
    if (meAnalysi && analysi === 'omada' && tropos === 'nea') {
      const s = synolaOrofou(r), x = synoloStoixeiou(s, id);
      if (x && x.kleidi === r.feats[id]?.goneas) m = { orofos: r.id, k: { ids: olaTou(s, x.kleidi), synolo: x.kleidi, meros: null } };
    }
    const ids = (sm?.synolo != null ? sm.ids : meAnalysi ? analysiEpilogis(r.feats, id, analysi) : [id]).filter(i => i === id || !r.kat.get(i, KANALI.kryfo));
    if (sm?.synolo != null) k = kleidi(r.id, ids[0]);   // τρέχον = η κεφαλή του συνόλου (ή το πρώτο ορατό μέρος του)
    const nea = syndyasmos(synolo, ids.map(i => kleidi(r.id, i)), tropos);
    return valeSynolo(nea, { ...allo, meri: tropos === 'nea' ? m : null }, k);
  }

  /** ΕΠΙΛ-02: εφαρμόζει μια κατάσταση του meri.js (null = καμία επιλογή). Τα κρυφά μέρη δεν επιλέγονται. */
  function efarmoseMeri(orofos, k, apo = '3d', extra = {}) {
    const r = rec(orofos);
    if (!k || !r?.kat) return valeSynolo([], { apo });
    const ids = k.ids.filter(i => !r.kat.get(i, KANALI.kryfo));
    if (!ids.length) return null;
    const proto = kleidi(r.id, typeof k.meros === 'number' && ids.includes(k.meros) ? k.meros : ids[0]);
    return valeSynolo(ids.map(i => kleidi(r.id, i)), { ...extra, apo, meri: k.synolo != null ? { orofos: r.id, k } : null }, proto);
  }

  /** ΕΠΙΛ-02: Tab / Shift+Tab / Enter / Esc πάνω στο σύνολο. true αν το πλήκτρο αφορούσε τα μέρη (και εφαρμόστηκε). */
  function pliktro(key, mod = {}, apo = '3d') {
    const r = meri && rec(meri.orofos);
    if (!r?.kat) return false;
    const s = synolaOrofou(r), e = { ...mod, key };
    let n = pliktroMeri(s, meri.k, e);
    if (n === undefined) return false;
    // Tab: προσπερνά μέρη που είναι όλα κρυφά (το πολύ ένας γύρος)
    const N = s.get(meri.k.synolo)?.paidia.length ?? 0, kryfa = x => x.ids.every(i => r.kat.get(i, KANALI.kryfo));
    for (let i = 0; key === 'Tab' && n && i < N && kryfa(n); i++) n = pliktroMeri(s, n, e);
    if (n && kryfa(n)) return true;   // κανένα ορατό μέρος: η επιλογή μένει
    efarmoseMeri(r.id, n, apo);
    return true;
  }

  /** ΕΠΙΛ-02: διπλό κλικ = ένα επίπεδο πιο μέσα προς το στοιχείο `id`, ξεκινώντας από την κατάσταση `apo` (ή από το κλικ). */
  function mesaPros(orofos, id, apo = meri) {
    const r = rec(orofos);
    if (!r?.kat || analysi !== 'stoixeio') return false;
    const s = synolaOrofou(r);
    if (!s.size) return false;
    const n = katevasma(s, apo?.orofos === r.id ? apo.k : null, { id: Number(id) });
    if (n?.synolo == null) return false;
    efarmoseMeri(r.id, n, '3d');
    return true;
  }

  // --- κλικ στο canvas (όχι σύρσιμο: αυτό είναι περιστροφή)
  canvas.addEventListener('pointerdown', e => { kato = e.isPrimary ? { x: e.clientX, y: e.clientY } : null; }, { signal });
  canvas.addEventListener('pointerup', e => {
    if (!kato || !e.isPrimary || e.button > 0 || Math.hypot(e.clientX - kato.x, e.clientY - kato.y) > KLIK_PX) return;
    kato = null;
    if (piastikeApoStroseis(e)) return;   // ΜΕΛ-ΕΠΙΛ-03: το κλικ το πήρε έπιπλο της μελέτης (epilogi_stroseon.js)
    if (ctx.metrisi?.energo) return;   // ΣΥΓ-01: όσο μετράμε, το κλικ είναι σημείο μέτρησης (metrisi3d.js), όχι επιλογή
    if (ctx.fantasmata?.klik(e.clientX, e.clientY, e.pointerType)) return;   // 3D-ΟΡΟΦ-01: κλικ σε όροφο-φάντασμα = μετάβαση, όχι επιλογή
    prinKlik = { meri, h: teleytaioKlik }; teleytaioKlik = null;
    const tropos = pollapli ? 'enallagi' : troposKlik(e);   // ΕΠΙΛ-2D-01: ίδιος τρόπος με το κλικ της κάτοψης
    // ΕΠΙΛ-01: με Tab ο θεατής διάλεξε ήδη ποιο από τα στοιχεία κάτω από τον δείκτη θέλει (perasma.js)
    const t = ctx.perasma?.gia(e.clientX, e.clientY, KLIK_PX);
    if (t) {
      kyklos = { x: e.clientX, y: e.clientY, t: performance.now(), kleidia: t.kleidia, i: t.i };   // το επόμενο κλικ συνεχίζει από εδώ
      teleytaioKlik = { orofos: t.orofos, id: t.id };
      const extra = { apo: '3d', simeio: t.simeio, kyklos: { i: t.i + 1, n: t.n } };
      // ΕΠΙΛ-03: ο υποψήφιος του Tab είναι σύνολο ή μέρος του → η κατάσταση των μερών, ώστε το Tab να συνεχίζει από εκεί
      if (t.meri && tropos === 'nea') { efarmoseMeri(t.orofos, t.meri, '3d', extra); return; }
      if (t.meri?.meros != null && t.ids?.length) {   // Ctrl+κλικ σε μέρος: μπαίνει / βγαίνει ΜΟΝΟ το μέρος
        const r = rec(t.orofos);
        if (r?.kat) valeSynolo(syndyasmos(synolo, t.ids.map(i => kleidi(r.id, i)), tropos), extra, kleidi(r.id, t.id));
        return;
      }
      epilexe(t.orofos, t.id, { ...extra, tropos, analysi: true });
      return;
    }
    const xtypimata = ctx.aktina(ctx.ndc(e.clientX, e.clientY));
    const kleidia = monadika(xtypimata.map(h => h.k));
    kyklos = kyklosEpilogis(kyklos, { x: e.clientX, y: e.clientY, t: performance.now() }, kleidia, { px: KLIK_PX });
    if (kyklos.i < 0) { if (tropos === 'nea') epilexe(null, null, { apo: '3d' }); return; }   // Ctrl+κλικ στο κενό: τίποτα
    const h = xtypimata.find(x => x.k === kyklos.kleidia[kyklos.i]);
    teleytaioKlik = { orofos: h.orofos, id: h.id };
    epilexe(h.orofos, h.id, { apo: '3d', simeio: h.simeio, kyklos: { i: kyklos.i + 1, n: kleidia.length }, tropos, analysi: true });
  }, { signal });

  // ΕΠΙΛ-02: διπλό κλικ = ένα επίπεδο μέσα, προς το στοιχείο του ΠΡΩΤΟΥ κλικ και από την επιλογή που έκανε εκείνο
  // (το δεύτερο κλικ μπορεί να προχώρησε ήδη τον κύκλο σε βάθος).
  canvas.addEventListener('dblclick', e => {
    if (e.button > 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || !prinKlik?.h) return;
    const { meri: m, h } = prinKlik;
    if (mesaPros(h.orofos, h.id, m)) e.preventDefault?.();
  }, { signal });
  canvas.addEventListener('pointerenter', () => { panoSto3d = true; }, { signal });
  canvas.addEventListener('pointerleave', () => { panoSto3d = false; }, { signal });
  // Esc: ΜΕΤΑ από όλους τους άλλους ακροατές (setTimeout 0) και μόνο αν κανείς δεν το πήρε (defaultPrevented): ακύρωση
  // συρσίματος / εργαλείου ζουμ (plaisio.js), κλείσιμο ετικέτας (perasma.js), έξοδος από το «Μπες μέσα» (mesa.js, στο window)
  // προηγούνται. Το Esc των μερών δεν σταματά και δεν «καταναλώνει» το γεγονός.
  egg?.addEventListener?.('keydown', e => {
    if (!meri || e.defaultPrevented || !(panoSto3d || egg.activeElement === canvas) || egg.activeElement?.closest?.(KEIMENO)) return;
    const mod = { shiftKey: e.shiftKey, ctrlKey: e.ctrlKey, altKey: e.altKey, metaKey: e.metaKey };
    if (e.key === 'Escape') {
      if (e.repeat) return;   // κρατημένο Esc: μόνο το πρώτο πάτημα ανεβαίνει ένα επίπεδο (όχι συνεχόμενα ως το εξωτερικό σύνολο)
      const prin = meri;
      setTimeout(() => { if (!e.defaultPrevented && meri === prin) pliktro('Escape', mod); }, 0);
      return;
    }
    if (!pliktro(e.key, mod)) return;
    e.preventDefault();
    e.stopImmediatePropagation();   // Tab: όχι και ο κύκλος σε βάθος του perasma.js
  }, { signal });

  // ΕΠΙΛ-03: ένδειξη «Tab: επόμενο (2/7) · Esc: όλο το σύνολο» όσο η επιλογή είναι σύνολο (γραμμή κατάστασης του Revit)
  // ADR-0017 (εισιτήριο 658): ίδιο ντύσιμο με τις σκούρες ετικέτες του 3D (minima_3d.js, ypodeixi.js): --sea/--on-sea σταθερά.
  const goneas = canvas.parentElement;
  const endeixiMeron = egg?.createElement && goneas?.append ? egg.createElement('div') : null;
  if (endeixiMeron) {
    endeixiMeron.className = 'v3-meri-endeixi';
    endeixiMeron.setAttribute('role', 'status');
    endeixiMeron.hidden = true;
    Object.assign(endeixiMeron.style ?? {}, {
      position: 'absolute', left: '50%', bottom: '10px', transform: 'translateX(-50%)', zIndex: '3', maxWidth: 'calc(100% - 180px)', pointerEvents: 'none',
      padding: '4px 8px', borderRadius: 'var(--r-sm)', background: 'var(--sea)', color: 'var(--on-sea)', font: 'var(--fw-regular) var(--fs-xs)/1.3 var(--font)',
    });
    goneas.append(endeixiMeron);
  }
  const off = [ev.on?.('epilogi', () => {
    if (!endeixiMeron) return;
    const r = meri && rec(meri.orofos), t = r ? keimenoMeron(synolaOrofou(r), meri.k) : '';
    endeixiMeron.textContent = t;
    endeixiMeron.hidden = !t;
  })];

  // απομόνωση: την κατάσταση την κρατά το oratotita.js (η ίδια με τα κουτάκια του δέντρου)
  const deixeOla = () => ctx.oratotita.vale({}, true);
  const epilegmena = () => synolo.map(apoKleidi);
  function monoAuto() {
    if (!trexousa) return false;
    ctx.oratotita.monoAuto(synolo.length > 1 ? epilegmena() : trexousa);
    return true;
  }
  function krypse() {
    if (!trexousa) return false;
    ctx.oratotita.vale(synolo.length > 1 ? epilegmena() : { ...trexousa }, false);   // ο ακροατής παρακάτω καθαρίζει την επιλογή
    return true;
  }

  // Ctrl+H = «Κρύψε» (Navisworks). Μόνο με επιλογή και με τον δείκτη στο 3D ή την εστίαση στο 3D / στο δέντρο·
  // αλλιώς το πλήκτρο μένει του browser. Όχι σε πεδίο κειμένου.
  // (το panoSto3d το κρατούν οι ακροατές pointerenter / pointerleave του ΕΠΙΛ-02, παραπάνω)
  egg?.addEventListener?.('keydown', e => {
    if (!e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || !(e.code === 'KeyH' || /^[hη]$/i.test(e.key)) || !trexousa) return;
    const f = egg.activeElement;
    if (f?.closest?.(PEDIO_KEIMENOU) || !(panoSto3d || f === canvas || f?.closest?.('[role=tree]'))) return;
    e.preventDefault();
    krypse();
  }, { signal });

  /** «Πολλαπλή επιλογή» (για την αφή): χωρίς όρισμα η κατάσταση· με όρισμα την αλλάζει και το λέει («pollapli»). */
  function orisePollapli(nai) {
    if (nai === undefined) return pollapli;
    pollapli = !!nai;
    ev.emit('pollapli', pollapli);
    return pollapli;
  }

  // 3D-ΟΡΑΤ-01: κρύφτηκε επιλεγμένο (από δέντρο, επίπεδο, «Κρύψε», όψη) → φεύγει από την επιλογή· αν δεν έμεινε κανένα,
  // το «kryfike» λέει ποιο ήταν το τρέχον
  ev.on('oratotita', () => {
    const kryfa = synolo.filter(k => kryfo(apoKleidi(k)));
    if (kryfa.length) {
      const k = trexousa && kryfo(trexousa) ? { ...trexousa } : null, meni = synolo.filter(x => !kryfa.includes(x));
      valeSynolo(meni, { apo: 'kryfike' });
      if (!meni.length && k) { kryfike = k; ev.emit('kryfike', { ...k, stoixeio: rec(k.orofos)?.feats[k.id] || null }); }
    } else if (kryfike && !kryfo(kryfike)) { kryfike = null; ev.emit('kryfike', null); }
  });
  /** Ξαναδείχνει το στοιχείο που κρύφτηκε όσο ήταν επιλεγμένο και το επιλέγει πάλι. */
  function deixeKryfo() {
    if (!kryfike) return null;
    const k = kryfike;
    ctx.oratotita.vale(k, true);
    return epilexe(k.orofos, k.id, { apo: 'api' });
  }

  /**
   * Σημ. 30β: σημείο της κάτοψης (x, y σε μ.) → το στοιχείο που κόβει ή βλέπει από πάνω η κάτοψη του ορόφου:
   * {orofos, id, simeio, …} ή null. ΔΕΝ αλλάζει την επιλογή (ΚΑΤ-HOVER-01: το πέρασμα της κάτοψης ρωτά το ίδιο).
   */
  function stinKatopsi(x, y, orofos = ctx.orofos) {
    // Η κάτοψη δείχνει ό,τι κόβει το ύψος τομής ΚΑΙ ό,τι φαίνεται κάτω από αυτό. Η ακτίνα ξεκινά ΠΑΝΩ από τον όροφο
    // (αν ξεκινούσε στο ύψος τομής, θα ήταν ΜΕΣΑ στην κομμένη κολώνα και δεν θα τη χτυπούσε), χωρίς τα επίπεδα τομής,
    // και κρατά μόνο στοιχεία που αρχίζουν κάτω από το ύψος τομής: όχι πρέκια, φωτιστικά οροφής, ό,τι κρέμεται από πάνω.
    orofos = String(orofos);
    const fo = ctx.flo(orofos), p = katopsiSe3d(x, y), r = rec(orofos);
    if (!r) return null;
    const ypsos = fo?.stathmes?.tomi ?? Infinity;
    const koutia = koutiaOrofou(r), korifi = koutia.reduce((m, b) => (b ? Math.max(m, b[4]) : m), -Infinity) + 1;
    const ap = ctx.aktina(null, new THREE.Vector3(p.x, korifi, p.z), new THREE.Vector3(0, -1, 0), { xorisTomes: true })
      .filter(h => h.orofos === orofos && (koutia[h.id]?.[1] ?? -Infinity) <= ypsos + 1e-3);
    return ap.find(a => !a.tzami) || ap[0] || null;
  }

  /**
   * Σημ. 30β: σημείο της κάτοψης (x, y σε μ.) → επιλογή του στοιχείου που βρίσκει το stinKatopsi.
   * ΘΕΜ-ΠΙΝΕΖΑ: tropos = 'enallagi' (Ctrl+κλικ: μπαίνει / βγαίνει από την επιλογή, κλικ στο κενό δεν την αδειάζει).
   */
  function apoKatopsi(x, y, orofos = ctx.orofos, { tropos = 'nea' } = {}) {
    const h = stinKatopsi(x, y, orofos);
    if (!h) { epilexe(null, null, { apo: 'katopsi', tropos }); return null; }
    return epilexe(h.orofos, h.id, { apo: 'katopsi', simeio: h.simeio, tropos });
  }

  /**
   * ΘΕΜ-ΠΙΝΕΖΑ: παράθυρο στην κάτοψη (rect σε μ. κάτοψης, logiki.orthogonio) → επιλογή στο ΙΔΙΟ σύνολο με το 3D.
   * eidos 'window' | 'crossing' (logiki.eidosParathyrou) · tropos όπως το parathyro του 3D. Χωρίς τα κρυφά. → πόσα πιάστηκαν.
   */
  function parathyroKatopsis(rect, eidos = 'window', tropos = 'nea', orofos = ctx.orofos) {
    orofos = String(orofos);
    const r = rec(orofos);
    if (!r?.kat) return 0;
    const ypsos = ctx.flo(orofos)?.stathmes?.tomi ?? Infinity, nea = [];
    koutiaOrofou(r).forEach((bb, i) => { if (bb && !r.kat.get(i, KANALI.kryfo) && piasmenoStinKatopsi(bb, rect, eidos, ypsos)) nea.push(kleidi(r.id, i)); });
    valeSynolo(syndyasmos(synolo, nea, tropos), { apo: 'parathyro' });
    return nea.length;
  }

  /** Το κουτί όλων των επιλεγμένων στην τρέχουσα θέση τους, [minx, miny, minz, maxx, maxy, maxz] ή null. */
  // ΜΕΛ-ΕΠΙΛ-03: μαζί με το κουτί του ξένου επιλεγμένου (στη σημερινή του θέση στον κόσμο).
  function koutiEpilogis() {
    const ifc = koutiStoixeion(epilegmena().map(({ orofos, id }) => ({ rec: rec(orofos), id })));
    if (!xeno) return ifc;
    const b = seBox3(ifc);
    for (const o of xeno.objs) { o.updateWorldMatrix?.(true, true); b.union(new THREE.Box3().setFromObject(o)); }
    return b.isEmpty() ? null : [...b.min.toArray(), ...b.max.toArray()];
  }

  /** Εστίαση της κάμερας σε όλα τα επιλεγμένα (με περιθώριο), από την τρέχουσα κατεύθυνση. */
  function estiasiEpilogis() {
    const b = seBox3(koutiEpilogis());
    if (b.isEmpty()) return false;
    ctx.ploigisi.estiasi('tora', true, b.expandByScalar(0.6));
    return true;
  }

  /** Ανάλυση επιλογής: χωρίς όρισμα η τρέχουσα· με όρισμα την αλλάζει, τη θυμάται (r.mnimi) και το λέει («analysi»). */
  function orisaAnalysi(t) {
    if (t === undefined) return analysi;
    analysi = egkyriAnalysi(t);
    try { ctx.r.mnimi?.set?.(MNIMI, analysi); } catch { /* η μνήμη είναι προαιρετική */ }
    ev.emit('analysi', analysi);
    return analysi;
  }

  /** Έχει το τρέχον κλάση IFC, ώστε να βγαίνουν «όμοια»; */
  const exeiOmoia = () => !!(trexousa && kleidiTypou(rec(trexousa.orofos)?.feats[trexousa.id]));

  /**
   * Επιλογή όμοιων (Revit «Select All Instances»): ίδια κλάση IFC + ίδιος τύπος με το τρέχον, χωρίς τα κρυφά.
   * pedio = 'orofos' (ο όροφος του τρέχοντος) ή 'ola' (όσοι όροφοι φαίνονται). Επιστρέφει πόσα επιλέχθηκαν, ή null αν το
   * μοντέλο δεν έχει κλάση IFC (τίποτα δεν μαντεύεται, Κ-099).
   */
  function omoia(pedio = 'orofos', tropos = 'nea') {
    if (!exeiOmoia()) return null;
    const protypo = rec(trexousa.orofos).feats[trexousa.id], proto = kleidi(trexousa.orofos, trexousa.id);
    const orofoi = pedio === 'ola' ? ctx.oratoi().map(rec).filter(r => r?.kat) : [rec(trexousa.orofos)];
    const nea = orofoi.flatMap(r => omoiaStoixeia(r.feats, protypo).filter(i => !r.kat.get(i, KANALI.kryfo)).map(i => kleidi(r.id, i)));
    valeSynolo(syndyasmos(synolo, nea, tropos), { apo: 'omoia' }, proto);
    return synolo.length;
  }

  /**
   * Επιλογή με παράθυρο. rect = {x0, y0, x1, y1} σε clientX / clientY· eidos = 'window' (ολόκληρα μέσα) ή 'crossing'
   * (ό,τι ακουμπά). Μετρούν τα ορατά στοιχεία των ορόφων που φαίνονται, όχι ό,τι κόβουν ολόκληρο οι τομές. Επιστρέφει πόσα.
   */
  function parathyro(rect, eidos = 'window', tropos = 'nea') {
    const b = canvas.getBoundingClientRect(), cam = ctx.camera, plana = ctx.renderer?.clippingPlanes || [];
    cam.updateMatrixWorld();
    const v = new THREE.Vector3(), nea = [];
    for (const id of ctx.oratoi()) {
      const r = rec(id);
      if (!r?.kat || !r.group.visible) continue;
      koutiaOrofou(r).forEach((bb, i) => {
        if (!bb || r.kat.get(i, KANALI.kryfo)) return;
        const kor = koryfesKoutiou(bb);
        if (plana.some(p => kor.every(c => p.distanceToPoint(v.set(...c)) < -1e-4))) return;   // ολόκληρο έξω από τομή
        const simeia = kor.map(c => {
          const mprosta = v.set(...c).applyMatrix4(cam.matrixWorldInverse).z < 0;
          v.set(...c).project(cam);
          return { x: b.left + (v.x + 1) / 2 * b.width, y: b.top + (1 - v.y) / 2 * b.height, mprosta };
        });
        if (piasmenoApoParathyro(simeia, rect, eidos)) nea.push(kleidi(r.id, i));
      });
    }
    valeSynolo(syndyasmos(synolo, nea, tropos), { apo: 'parathyro' });
    return nea.length;
  }

  return {
    katharise: () => { if (synolo.length) valeSynolo([], { apo: 'api' }); else sviseXeno(); kyklos = null; },
    parathyro,
    katastrofi() { off.forEach(f => f?.()); endeixiMeron?.remove?.(); },
    /**
     * ΕΠΙΛ-03: χτυπήματα κάτω από τον δείκτη (ένα ανά στοιχείο, μπροστά → πίσω) → υποψήφιοι του Tab (meri.ypopsifioi), για το
     * perasma.js. Μόνο με ανάλυση «Στοιχείο» (εκεί το κλικ επιλέγει σύνολα)· αλλιώς ένας υποψήφιος ανά στοιχείο, όπως πριν.
     */
    ypopsifioi(hits) {
      if (analysi !== 'stoixeio') return (hits || []).map(h => ({ ...h, ids: [h.id], meri: null, kefali: null }));
      return ypopsifioiMeri(hits, o => { const r = rec(o); return r?.kat ? synolaOrofou(r) : null; }, (o, i) => !!rec(o)?.kat?.get(i, KANALI.kryfo));
    },
    get trexousa() { return trexousa; },
    api: {
      /** Επιλογή από έξω (δέντρο, πίνακας, θέμα BCF). Φορτώνει τον όροφο αν χρειάζεται. */
      async stoixeio(orofos, id, apo = 'api', tropos = 'nea') {
        await ctx.fortoseOrofo(orofos);
        return epilexe(orofos, Number(id), { apo, tropos });
      },
      /**
       * Όλα τα επιλεγμένα [{orofos, id}]· το πρώτο είναι το τρέχον. Με {xena: true} και το ξένο επιλεγμένο (ΜΕΛ-ΕΠΙΛ-03) ως
       * {xeno: κλειδί, titlos, objs}· χωρίς, το συμβόλαιο {orofos, id} μένει όπως ήταν για όλους τους ακροατές.
       */
      epilegmena: ({ xena = false } = {}) => (xena && xeno ? [...epilegmena(), { xeno: xeno.kleidi, titlos: xeno.titlos, objs: [...xeno.objs] }] : epilegmena()),
      /** ΜΕΛ-ΕΠΙΛ-03: χωρίς όρισμα το ξένο επιλεγμένο {kleidi, titlos, plithos} ή null· με όρισμα το ορίζει (null = κανένα). */
      xeno: (...a) => (a.length ? valeXeno(a[0]) : perigrafiXenou()),
      /** ΜΕΛ-ΕΠΙΛ-03: τα Object3D του ξένου επιλεγμένου ([] αν δεν υπάρχει), για την απομόνωση. */
      xena: () => (xeno ? [...xeno.objs] : []),
      /** Επιλογή πολλών μαζί ([{orofos, id}]), π.χ. από πίνακα ή θέμα BCF· tropos όπως στο logiki.syndyasmos. */
      polla: (lista, tropos = 'nea', apo = 'api') => valeSynolo(syndyasmos(synolo, (lista || []).map(k => kleidi(k.orofos, k.id)), tropos), { apo }),
      analysi: orisaAnalysi,
      /** ΕΠΙΛ-02: η κατάσταση συνόλου / μέρους {orofos, synolo, meros, ids} ή null (η επιλογή δεν είναι σύνολο). */
      meri: () => (meri ? { orofos: meri.orofos, synolo: meri.k.synolo, meros: meri.k.meros, ids: [...meri.k.ids] } : null),
      /** ΕΠΙΛ-02: ό,τι κάνει το πλήκτρο στο 3D ('Tab' | 'Enter' | 'Escape', mod = {shiftKey}). true αν αφορούσε τα μέρη. */
      meriPliktro: (key, mod = {}) => pliktro(key, mod, 'api'),
      /** ΕΠΙΛ-02: ό,τι κάνει το διπλό κλικ στο στοιχείο {orofos, id}: ένα επίπεδο πιο μέσα προς αυτό. */
      meriMesa: (orofos, id) => mesaPros(String(orofos), id),
      exeiOmoia, omoia, parathyro,
      pollapli: orisePollapli,
      /**
       * Όλα τα στοιχεία με αυτό το GlobalId του IFC (`gid` · BCF 3.0 Components = IfcGuid, Κ-099) ή αυτό το PGH_ID
       * (προσωρινός δεσμός, όσο υπάρχουν αναφορές με PGH_ID), στους φορτωμένους ορόφους.
       */
      vres(timi) {
        const ap = [];
        if (timi == null || timi === '') return ap;
        for (const r of ctx.FL.values()) r.feats.forEach((f, id) => { if (gidLista(f.gid).includes(timi) || f.ud?.PGH_ID === timi) ap.push({ orofos: r.id, id }); });
        return ap;
      },
      apoKatopsi, parathyroKatopsis,
      /** ΚΑΤ-HOVER-01: το στοιχείο κάτω από σημείο της κάτοψης (x, y σε μ.) → {orofos, id} ή null· ΔΕΝ αλλάζει την επιλογή. */
      stinKatopsi(x, y, orofos) { const h = stinKatopsi(x, y, orofos ?? ctx.orofos); return h ? { orofos: h.orofos, id: h.id } : null; },
      /** ΚΑΤ-ΕΡΓ-01: το πρώτο ορατό στοιχείο κάτω από το σημείο της οθόνης (clientX / clientY) → {orofos, id} ή null· ΔΕΝ αλλάζει
       *  την επιλογή (για το μενού του δεξιού κλικ: «δεξί κλικ σε μη επιλεγμένο το επιλέγει πρώτα» το κάνει η σελίδα). */
      stoSimeio(x, y) { const h = ctx.aktina(ctx.ndc(x, y))[0]; return h ? { orofos: h.orofos, id: h.id } : null; },
      /** ΜΕΛ-ΕΠΙΛ-03: απόσταση (μ. κόσμου) από την κάμερα ως το πρώτο αδιαφανές ορατό στοιχείο IFC στο σημείο της οθόνης, ή null.
       *  Για ό,τι ξένο σχεδιάζεται στην ίδια σκηνή: ό,τι είναι πίσω από τοίχο δεν επιλέγεται. */
      empodio(x, y) { const h = ctx.aktina(ctx.ndc(x, y)).find(q => !q.tzami); return h ? h.apostasi : null; },
      katharise: () => { sviseXeno(); return epilexe(null, null, { apo: 'api' }); },
      trexousa: () => (trexousa ? plirofories(trexousa.orofos, trexousa.id) : null),
      monoAuto, krypse, deixeOla, deixeKryfo,
      /** Το επιλεγμένο που κρύφτηκε ({orofos, id}) ή null. */
      kryfike: () => (kryfike ? { ...kryfike } : null),
      estiasi: estiasiEpilogis,
      kouti: koutiEpilogis,
      kryfa: () => ctx.oratotita.kryfa(),
    },
  };
}
