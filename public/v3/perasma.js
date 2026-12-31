// ΕΠΙΛ-01, σημ. 1–2: φωτισμός στο πέρασμα (pre-highlight) και Tab για στοιχεία το ένα πίσω από το άλλο, όπως το Revit.
//   · Το στοιχείο κάτω από το ποντίκι φωτίζεται απαλά πριν από το κλικ (κανάλι B της κατάστασης στοιχείων, ylika.js: άλλο
//     χρώμα και μισή ένταση από την επιλογή). Μόνο με ποντίκι: στην αφή δεν υπάρχει πέρασμα.
//   · Το πολύ μία ακτίνα ανά PERASMA_MS (logiki.js) και καμία όσο κινείται η κάμερα ή είναι πατημένο κουμπί (περιστροφή).
//   · Tab / Shift+Tab, με το ποντίκι πάνω στο 3D: επόμενο / προηγούμενο στοιχείο κατά μήκος της ακτίνας, με ένδειξη «2 από 4».
//     Το κλικ επιλέγει αυτό που φωτίζεται (epilogi.js). Πεδία κειμένου κρατούν το Tab τους.
//   · ΕΠΙΛ-03 (Tab όπως το Revit, 21/12/2026): οι υποψήφιοι έρχονται από το epilogi.ypopsifioi(): στοιχείο συνόλου →
//     ΠΡΩΤΑ όλο το σύνολο (φωτίζεται ολόκληρο), μετά κάθε μέρος του, μετά το επόμενο στοιχείο που επικαλύπτεται. Ένδειξη
//     «όνομα · Tab: επόμενο (2/7)» όταν υπάρχουν πάνω από ένας υποψήφιοι (και για σύνολο κάτω από τον δείκτη μόνο του).
//   · 3D-HOVER-01: μετά από INFO_MS ακινησίας, μικρή ετικέτα «όνομα · κατηγορία · όροφος» (Revit tooltip, Navisworks
//     Quick Properties). Στην αφή, με παρατεταμένο άγγιγμα (PIESI_MS). WCAG 2.1 §1.4.13: κλείνει με Esc, μένει όσο ο δείκτης
//     είναι πάνω της, δεν καλύπτει τον δείκτη. Ποτέ κατά το σύρσιμο ή την περιστροφή.
//   · ΥΠΟΔΕΙΞΗ (21/12/2026): οι δύο ετικέτες έχουν το ΚΟΙΝΟ στυλ της κάτοψης και του 3D (ypodeixi.js): σκούρο φόντο, λευκά
//     γράμματα 12px, πλάτος ως 280px με αναδίπλωση, πάντα μέσα στο παράθυρο.
import { KANALI } from './ylika.js';
import { ypodeixi } from './ypodeixi.js';
import { PERASMA_MS, anamoniAktinas, keimenoPerasmatos, kyklosTab, monadika } from './logiki.js';
import { monadikaXtypimata } from './epikalypseis.js';
import { ENTASI_POLLON } from './proepisimansi.js';

export { ENTASI_POLLON };

const KEIMENO = 'input, textarea, select, [contenteditable=""], [contenteditable=true]';
export const INFO_MS = 400;      // ακινησία πριν από την ετικέτα (300–500 ms: να μην αναβοσβήνει)
export const PIESI_MS = 500;     // παρατεταμένο άγγιγμα
const PIESI_PX = 8;              // πιο πολύ = σύρσιμο, όχι παρατεταμένο άγγιγμα
/** Χρόνοι και κατώφλι αφής (ADR-01 σημ. 5): αλλάζουν ανά σελίδα με ctx.parametroi· οι σταθερές πάνω = ψευδώνυμα. */
export const PROEPILOGES_PERASMATOS = Object.freeze({
  infoMs: INFO_MS, piesiMs: PIESI_MS, piesiPx: PIESI_PX,
  perasmaElafriasMs: 250,   // «Ποιότητα 3D: Ελαφριά»: το φώτισμα ξανασχεδιάζει όλο το καρέ, άρα περιμένει να σταθεί το ποντίκι. Χωρίς εξωτερική πηγή
});

/** ΕΠΙΛ-03: «K1.1 · Tab: επόμενο (1/2)»· σύνολο / μέρος πολλών στοιχείων: «Σύνολο ΣΚ-01 (6)» / «Μέρος ΚΓ-02 (3)». */
export function keimenoYpopsifiou(h, feats, i, n) {
  if (!h) return '';
  const ids = h.ids || [h.id], f = feats?.[h.kefali ?? h.id];
  const onoma = f?.kod || f?.n || '';
  const ti = ids.length > 1 ? `${h.meri?.meros == null ? 'Σύνολο' : 'Μέρος'}${onoma && h.kefali != null ? ` ${onoma}` : ''} (${ids.length})` : onoma;
  return n > 1 && i >= 0 ? `${ti} · Tab: επόμενο (${i + 1}/${n})` : ti;
}

/** «Πλάκα εξώστη · ΦΕΡΩΝ · 5ος»: ζει στο logiki.js (ΚΑΤ-HOVER-01: κοινό με την κάτοψη)· μένει εξαγωγή και από εδώ. */
export { keimenoPerasmatos };

export function perasma(ctx) {
  const { canvas, ev, signal } = ctx, egg = canvas.ownerDocument, goneas = canvas.parentElement;
  const P = { ...PROEPILOGES_PERASMATOS, ...ctx.parametroi };
  let thesi = null;            // {x, y} του δείκτη πάνω στο 3D (clientX / clientY), ή null
  let lista = [];              // ένα χτύπημα ανά στοιχείο, από μπροστά προς τα πίσω (ctx.aktina)
  let i = -1, tab = false;     // ποιο φωτίζεται· tab = το διάλεξε ο θεατής με Tab
  let fotismeno = null;        // {orofos, id} με το κανάλι perasma αναμμένο
  let teleytaia = -Infinity, xronos = null;
  let infoXronos = null, infoK = null, aporrifthike = null;   // aporrifthike = κλειδί που έκλεισε με Esc (ως την αλλαγή στοιχείου)
  let piesi = null;            // αφή: {id, x, y, t, egine}

  // ετικέτα «2 από 4» δίπλα στον δείκτη (μόνο όταν κάτω του υπάρχουν πολλά στοιχεία)· ίδιο στυλ με την ετικέτα στοιχείου
  const yEtiketa = egg && goneas ? ypodeixi(egg, { goneas, klaseis: 'v3-perasma', rolos: null }) : null;
  const etiketa = yEtiketa?.stoixeio || null;
  etiketa?.setAttribute('aria-live', 'polite');
  const yInfo = egg && goneas ? ypodeixi(egg, { goneas, klaseis: 'v3-perasma-info' }) : null;
  const info = yInfo?.stoixeio || null;

  const rec = id => ctx.FL.get(String(id)) ?? ctx.xena?.get(String(id));   // ΜΕΛ-ΕΠΙΛ-02: και οι στρώσεις της μελέτης
  function anapse(k, nai) { if (k) for (const id of k.ids || [k.id]) rec(k.orofos)?.kat?.set(id, KANALI.perasma, nai && (k.entasi ?? true)); }

  function deixe() {
    const h = lista[i] || null;
    if (h?.k !== fotismeno?.k) {
      aporrifthike = null;
      anapse(fotismeno, false);
      fotismeno = h && { orofos: h.orofos, id: h.id, k: h.k, ids: h.ids || [h.id] };
      anapse(fotismeno, true);
      ctx.zitaSxediasi();
    }
    if (etiketa) {
      etiketa.hidden = lista.length < 2 || i < 0 || !thesi;
      if (!etiketa.hidden) yEtiketa.deixe(keimenoYpopsifiou(h, rec(h.orofos)?.feats, i, lista.length), thesi.x, thesi.y);
    }
    if (info && !info.hidden && h?.k !== infoK) krypseInfo();
    ev.emit('perasma', h ? { orofos: h.orofos, id: h.id, i: i + 1, n: lista.length, tab } : null);
  }

  function krypseInfo() {
    clearTimeout(infoXronos); infoXronos = null; infoK = null;
    if (info) info.hidden = true;
  }
  const anameneInfo = () => { clearTimeout(infoXronos); infoXronos = setTimeout(deixeInfo, P.infoMs); };
  function deixeInfo() {
    infoXronos = null;
    const h = lista[i];
    if (!info || !h || !thesi || ctx.ploigisi?.kineitai || h.k === aporrifthike || (!info.hidden && infoK === h.k)) return;
    // κάτω δεξιά από τον δείκτη (δεν τον καλύπτει), κάτω από την ένδειξη «2 από 4» όταν φαίνεται· μέσα στο παράθυρο
    const kato = etiketa && !etiketa.hidden ? etiketa.getBoundingClientRect().height + 22 : 18;
    yInfo.deixe(keimenoPerasmatos(rec(h.orofos)?.feats[h.id], ctx.flo?.(h.orofos)?.onoma || rec(h.orofos)?.onoma || h.orofos), thesi.x, thesi.y, { dy: kato });
    infoK = h.k;
  }
  /** Ο δείκτης πάνω στην ετικέτα (WCAG 1.4.13, «hoverable»): μένει ό,τι δείχνει. */
  function panoStoInfo(e) {
    if (!info || info.hidden) return false;
    const r = info.getBoundingClientRect();
    return e.clientX >= r.left - 2 && e.clientX <= r.right + 2 && e.clientY >= r.top - 2 && e.clientY <= r.bottom + 2;
  }

  function svise() {
    clearTimeout(xronos); xronos = null;
    krypseInfo();
    lista = []; i = -1; tab = false;
    deixe();
  }

  function aktina() {
    xronos = null;
    if (!thesi || ctx.ploigisi?.kineitai) return;
    teleytaia = performance.now();
    const xt = ctx.aktina(ctx.ndc(thesi.x, thesi.y), null, null, { xena: true }), ana = monadika(xt.map(h => h.k)).map(k => xt.find(h => h.k === k));
    // ΕΠΙΚ-ΜΕΛ-02: ένα στοιχείο μία φορά, κατά GlobalId (ίδιο στοιχείο σε δύο ορόφους της προβολής), όχι μόνο κατά όροφο#id
    const hits = monadikaXtypimata(ana, h => ({ gid: rec(h.orofos)?.feats?.[h.id]?.gid, id: h.k })).monadika;
    const nea = typeof ctx.epilogi?.ypopsifioi === 'function' ? ctx.epilogi.ypopsifioi(hits) : hits;   // ΕΠΙΛ-03
    // μικρή κίνηση του ποντικιού δεν χαλά ό,τι διάλεξε το Tab, όσο ο υποψήφιος είναι ακόμη κάτω από τον δείκτη
    const kratise = tab ? nea.findIndex(h => h.k === lista[i]?.k) : -1;
    lista = nea;
    if (kratise >= 0) i = kratise; else { i = lista.length ? 0 : -1; tab = false; }
    deixe();
  }

  canvas.addEventListener('pointermove', e => {
    if (piesi?.id === e.pointerId && Math.hypot(e.clientX - piesi.x, e.clientY - piesi.y) <= P.piesiPx) return;   // ακόμη παρατεταμένο άγγιγμα
    if (piesi?.id === e.pointerId) { clearTimeout(piesi.t); piesi = null; }
    if (e.pointerType !== 'mouse' || e.buttons) { if (lista.length || infoXronos != null) svise(); thesi = null; return; }
    if (panoStoInfo(e)) return;
    thesi = { x: e.clientX, y: e.clientY };
    if (ctx.poiotita3d?.katigoria === 'elafria') { clearTimeout(xronos); xronos = setTimeout(aktina, P.perasmaElafriasMs); }
    else if (xronos == null) xronos = setTimeout(aktina, anamoniAktinas(performance.now(), teleytaia));
    anameneInfo();
  }, { signal });
  canvas.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { thesi = null; svise(); } }, { signal });
  canvas.addEventListener('pointerdown', e => {
    if (etiketa) etiketa.hidden = true;
    krypseInfo();
    clearTimeout(piesi?.t); piesi = null;
    if (e.pointerType !== 'touch') return;
    if (lista.length) svise();
    if (!e.isPrimary) return;   // δύο δάχτυλα: τσίμπημα, όχι παρατεταμένο άγγιγμα
    const p = { id: e.pointerId, x: e.clientX, y: e.clientY, egine: false };
    p.t = setTimeout(() => { p.egine = true; thesi = { x: p.x, y: p.y }; aktina(); deixeInfo(); }, P.piesiMs);
    piesi = p;
  }, { signal });
  const telosAfis = e => { if (piesi?.id === e.pointerId && !piesi.egine) { clearTimeout(piesi.t); piesi = null; } };
  canvas.addEventListener('pointerup', telosAfis, { signal });
  canvas.addEventListener('pointercancel', telosAfis, { signal });

  egg?.addEventListener('keydown', e => {
    if (e.key === 'Escape' && info && !info.hidden) { e.preventDefault(); aporrifthike = infoK; krypseInfo(); return; }   // το Esc το πήρε η ετικέτα (όχι και το epilogi.js)
    if (e.key !== 'Tab' || e.altKey || e.ctrlKey || e.metaKey || !thesi || lista.length < 2) return;
    if (egg.activeElement?.closest?.(KEIMENO)) return;
    e.preventDefault();
    i = kyklosTab(i, lista.length, e.shiftKey ? -1 : 1); tab = true;
    deixe();
  }, { signal });

  // κρύψιμο, νέος όροφος ή τομή: ό,τι φωτιζόταν μπορεί να μη φαίνεται πια
  const off = [ev.on('oratotita', svise), ev.on('orofoi', svise)];

  return {
    /** Το στοιχείο που διάλεξε ο θεατής με Tab, αν το κλικ έγινε στο ίδιο σημείο: {orofos, id, simeio, i, n, kleidia} ή null. */
    gia(x, y, px) {
      const h = lista[i];
      if (!tab || !h || !thesi || Math.hypot(x - thesi.x, y - thesi.y) > px) return null;
      tab = false;   // ένα κλικ ανά διάλεγμα· το επόμενο κλικ συνεχίζει τον κύκλο της επιλογής (epilogi.js)
      return { ...h, i, n: lista.length, kleidia: lista.map(a => a.k) };
    },
    svise,
    /**
     * 3D-ΔΕΝΤΡΟ-02: φωτισμός από έξω, π.χ. ποντίκι πάνω σε γραμμή του δέντρου ({orofos, id} ή {orofos, ids}· null σβήνει).
     * Ίδιο κανάλι και χρώμα με το πέρασμα στο 3D. Αν ο δείκτης είναι πάνω στο 3D, κερδίζει εκείνο. Δεν στέλνει γεγονός
     * `perasma` (αλλιώς το δέντρο θα τονιζόταν από τον εαυτό του).
     */
    fotise(k) {
      if (thesi) return false;
      // ΣΕΛ-ΔΙΑΤ: και πολλά στοιχεία μαζί ({orofos, ids}, π.χ. διαμέρισμα ή όροφος) με ελαφριά απόχρωση (ENTASI_POLLON)
      const feats = k ? rec(k.orofos)?.feats : null;
      const ids = feats ? [...new Set((k.ids ?? [k.id]).map(Number))].filter(i => feats[i]) : [];
      const nea = ids.length === 1 ? { orofos: String(k.orofos), id: ids[0], k: `${k.orofos}#${ids[0]}` }
        : ids.length ? { orofos: String(k.orofos), id: ids[0], ids, entasi: ENTASI_POLLON, k: `${k.orofos}#${ids.join(',')}` } : null;
      if (nea?.k === fotismeno?.k) return !!nea;
      anapse(fotismeno, false); fotismeno = nea; anapse(fotismeno, true);
      ctx.zitaSxediasi();
      return !!nea;
    },
    katastrofi() { off.forEach(f => f()); clearTimeout(xronos); clearTimeout(piesi?.t); krypseInfo(); anapse(fotismeno, false); yEtiketa?.katastrofi(); yInfo?.katastrofi(); },
  };
}
