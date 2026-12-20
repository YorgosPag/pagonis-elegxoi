// ΕΠΙΛ-01 (#87), σημ. 1–2: φωτισμός στο πέρασμα (pre-highlight) και Tab για στοιχεία το ένα πίσω από το άλλο, όπως το Revit.
//   · Το στοιχείο κάτω από το ποντίκι φωτίζεται απαλά πριν από το κλικ (κανάλι B της κατάστασης στοιχείων, ylika.js: άλλο
//     χρώμα και μισή ένταση από την επιλογή). Μόνο με ποντίκι: στην αφή δεν υπάρχει πέρασμα.
//   · Το πολύ μία ακτίνα ανά PERASMA_MS (logiki.js) και καμία όσο κινείται η κάμερα ή είναι πατημένο κουμπί (περιστροφή).
//   · Tab / Shift+Tab, με το ποντίκι πάνω στο 3D: επόμενο / προηγούμενο στοιχείο κατά μήκος της ακτίνας, με ένδειξη «2 από 4».
//     Το κλικ επιλέγει αυτό που φωτίζεται (epilogi.js). Πεδία κειμένου κρατούν το Tab τους.
import { KANALI } from './ylika.js';
import { PERASMA_MS, anamoniAktinas, endeixiKyklou, kyklosTab, monadika } from './logiki.js';

const KEIMENO = 'input, textarea, select, [contenteditable=""], [contenteditable=true]';

export function perasma(ctx) {
  const { canvas, ev, signal } = ctx, egg = canvas.ownerDocument, goneas = canvas.parentElement;
  let thesi = null;            // {x, y} του δείκτη πάνω στο 3D (clientX / clientY), ή null
  let lista = [];              // ένα χτύπημα ανά στοιχείο, από μπροστά προς τα πίσω (ctx.aktina)
  let i = -1, tab = false;     // ποιο φωτίζεται· tab = το διάλεξε ο θεατής με Tab
  let fotismeno = null;        // {orofos, id} με το κανάλι perasma αναμμένο
  let teleytaia = -Infinity, xronos = null;

  // ετικέτα «2 από 4» δίπλα στον δείκτη (μόνο όταν κάτω του υπάρχουν πολλά στοιχεία)
  const etiketa = egg && goneas ? egg.createElement('div') : null;
  if (etiketa) {
    etiketa.className = 'v3-perasma';
    etiketa.setAttribute('aria-live', 'polite');
    etiketa.hidden = true;
    Object.assign(etiketa.style, {
      position: 'absolute', zIndex: '3', pointerEvents: 'none', padding: '2px 7px', borderRadius: '4px', whiteSpace: 'nowrap',
      background: 'rgba(20,32,44,.86)', color: '#fff', font: '600 12px/1.4 system-ui, sans-serif',
    });
    goneas.append(etiketa);
  }

  const rec = id => ctx.FL.get(String(id));
  function anapse(k, nai) { if (k) rec(k.orofos)?.kat?.set(k.id, KANALI.perasma, nai); }

  function deixe() {
    const h = lista[i] || null;
    if (h?.k !== fotismeno?.k) {
      anapse(fotismeno, false);
      fotismeno = h && { orofos: h.orofos, id: h.id, k: h.k };
      anapse(fotismeno, true);
      ctx.zitaSxediasi();
    }
    if (etiketa) {
      const f = h && rec(h.orofos)?.feats[h.id], t = endeixiKyklou(i, lista.length);
      etiketa.hidden = !t || !thesi;
      if (!etiketa.hidden) {
        etiketa.textContent = `${t} · ${f?.kod || f?.n || ''}${tab ? '' : ' · Tab'}`;
        const b = goneas.getBoundingClientRect();
        etiketa.style.left = `${thesi.x - b.left + 14}px`; etiketa.style.top = `${thesi.y - b.top + 16}px`;
      }
    }
    ev.emit('perasma', h ? { orofos: h.orofos, id: h.id, i: i + 1, n: lista.length, tab } : null);
  }

  function svise() {
    clearTimeout(xronos); xronos = null;
    lista = []; i = -1; tab = false;
    deixe();
  }

  function aktina() {
    xronos = null;
    if (!thesi || ctx.ploigisi?.kineitai) return;
    teleytaia = performance.now();
    const xt = ctx.aktina(ctx.ndc(thesi.x, thesi.y)), kleidia = monadika(xt.map(h => h.k));
    // μικρή κίνηση του ποντικιού δεν χαλά ό,τι διάλεξε το Tab, όσο το στοιχείο είναι ακόμη κάτω από τον δείκτη
    const kratise = tab ? kleidia.indexOf(lista[i]?.k) : -1;
    lista = kleidia.map(k => xt.find(h => h.k === k));
    if (kratise >= 0) i = kratise; else { i = lista.length ? 0 : -1; tab = false; }
    deixe();
  }

  canvas.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || e.buttons) { if (lista.length) svise(); thesi = null; return; }
    thesi = { x: e.clientX, y: e.clientY };
    if (xronos == null) xronos = setTimeout(aktina, anamoniAktinas(performance.now(), teleytaia));
  }, { signal });
  canvas.addEventListener('pointerleave', () => { thesi = null; svise(); }, { signal });
  canvas.addEventListener('pointerdown', () => { if (etiketa) etiketa.hidden = true; }, { signal });

  egg?.addEventListener('keydown', e => {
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
     * 3D-ΔΕΝΤΡΟ-02 (#80): φωτισμός από έξω, π.χ. ποντίκι πάνω σε γραμμή του δέντρου ({orofos, id}· null σβήνει).
     * Ίδιο κανάλι και χρώμα με το πέρασμα στο 3D. Αν ο δείκτης είναι πάνω στο 3D, κερδίζει εκείνο. Δεν στέλνει γεγονός
     * `perasma` (αλλιώς το δέντρο θα τονιζόταν από τον εαυτό του).
     */
    fotise(k) {
      if (thesi) return false;
      const nea = k && rec(k.orofos)?.feats[k.id] ? { orofos: String(k.orofos), id: Number(k.id), k: `${k.orofos}#${k.id}` } : null;
      if (nea?.k === fotismeno?.k) return !!nea;
      anapse(fotismeno, false); fotismeno = nea; anapse(fotismeno, true);
      ctx.zitaSxediasi();
      return !!nea;
    },
    katastrofi() { off.forEach(f => f()); clearTimeout(xronos); anapse(fotismeno, false); etiketa?.remove(); },
  };
}
