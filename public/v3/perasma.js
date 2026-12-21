// ΕΠΙΛ-01 (#87), σημ. 1–2: φωτισμός στο πέρασμα (pre-highlight) και Tab για στοιχεία το ένα πίσω από το άλλο, όπως το Revit.
//   · Το στοιχείο κάτω από το ποντίκι φωτίζεται απαλά πριν από το κλικ (κανάλι B της κατάστασης στοιχείων, ylika.js: άλλο
//     χρώμα και μισή ένταση από την επιλογή). Μόνο με ποντίκι: στην αφή δεν υπάρχει πέρασμα.
//   · Το πολύ μία ακτίνα ανά PERASMA_MS (logiki.js) και καμία όσο κινείται η κάμερα ή είναι πατημένο κουμπί (περιστροφή).
//   · Tab / Shift+Tab, με το ποντίκι πάνω στο 3D: επόμενο / προηγούμενο στοιχείο κατά μήκος της ακτίνας, με ένδειξη «2 από 4».
//     Το κλικ επιλέγει αυτό που φωτίζεται (epilogi.js). Πεδία κειμένου κρατούν το Tab τους.
//   · 3D-HOVER-01 (#48): μετά από INFO_MS ακινησίας, μικρή ετικέτα «όνομα · κατηγορία · όροφος» (Revit tooltip, Navisworks
//     Quick Properties). Στην αφή, με παρατεταμένο άγγιγμα (PIESI_MS). WCAG 2.1 §1.4.13: κλείνει με Esc, μένει όσο ο δείκτης
//     είναι πάνω της, δεν καλύπτει τον δείκτη. Ποτέ κατά το σύρσιμο ή την περιστροφή.
import { KANALI } from './ylika.js';
import { PERASMA_MS, anamoniAktinas, endeixiKyklou, epipedoStoixeiou, etiketa as etiketaStoixeiou, kyklosTab, monadika } from './logiki.js';

const KEIMENO = 'input, textarea, select, [contenteditable=""], [contenteditable=true]';
export const INFO_MS = 400;      // ακινησία πριν από την ετικέτα (300–500 ms: να μην αναβοσβήνει)
export const PIESI_MS = 500;     // παρατεταμένο άγγιγμα
const PIESI_PX = 8;              // πιο πολύ = σύρσιμο, όχι παρατεταμένο άγγιγμα

/** «Πλάκα εξώστη · ΦΕΡΩΝ · 5ος»: όνομα / κωδικός, κατηγορία (επίπεδο του δέντρου), όροφος. Κενό χωρίς στοιχείο. */
export function keimenoPerasmatos(f, onomaOrofou) {
  if (!f) return '';
  const ly = epipedoStoixeiou(f);
  return [etiketaStoixeiou(f), ly === '—' ? '' : ly, onomaOrofou || ''].filter(Boolean).join(' · ');
}

export function perasma(ctx) {
  const { canvas, ev, signal } = ctx, egg = canvas.ownerDocument, goneas = canvas.parentElement;
  let thesi = null;            // {x, y} του δείκτη πάνω στο 3D (clientX / clientY), ή null
  let lista = [];              // ένα χτύπημα ανά στοιχείο, από μπροστά προς τα πίσω (ctx.aktina)
  let i = -1, tab = false;     // ποιο φωτίζεται· tab = το διάλεξε ο θεατής με Tab
  let fotismeno = null;        // {orofos, id} με το κανάλι perasma αναμμένο
  let teleytaia = -Infinity, xronos = null;
  let infoXronos = null, infoK = null, aporrifthike = null;   // aporrifthike = κλειδί που έκλεισε με Esc (ως την αλλαγή στοιχείου)
  let piesi = null;            // αφή: {id, x, y, t, egine}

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
  const info = egg && goneas ? egg.createElement('div') : null;
  if (info) {
    info.className = 'v3-perasma-info';
    info.setAttribute('role', 'tooltip');
    info.hidden = true;
    Object.assign(info.style, {
      position: 'absolute', zIndex: '3', pointerEvents: 'none', padding: '3px 8px', borderRadius: '4px', whiteSpace: 'nowrap',
      background: 'rgba(20,32,44,.92)', color: '#fff', font: '12px/1.4 system-ui, sans-serif', boxShadow: '0 1px 4px rgba(0,0,0,.3)',
    });
    goneas.append(info);
  }

  const rec = id => ctx.FL.get(String(id));
  function anapse(k, nai) { if (k) rec(k.orofos)?.kat?.set(k.id, KANALI.perasma, nai); }

  function deixe() {
    const h = lista[i] || null;
    if (h?.k !== fotismeno?.k) {
      aporrifthike = null;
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
    if (info && !info.hidden && h?.k !== infoK) krypseInfo();
    ev.emit('perasma', h ? { orofos: h.orofos, id: h.id, i: i + 1, n: lista.length, tab } : null);
  }

  function krypseInfo() {
    clearTimeout(infoXronos); infoXronos = null; infoK = null;
    if (info) info.hidden = true;
  }
  const anameneInfo = () => { clearTimeout(infoXronos); infoXronos = setTimeout(deixeInfo, INFO_MS); };
  function deixeInfo() {
    infoXronos = null;
    const h = lista[i];
    if (!info || !h || !thesi || ctx.ploigisi?.kineitai || h.k === aporrifthike || (!info.hidden && infoK === h.k)) return;
    info.textContent = keimenoPerasmatos(rec(h.orofos)?.feats[h.id], ctx.flo?.(h.orofos)?.onoma || h.orofos);
    // κάτω δεξιά από τον δείκτη (δεν τον καλύπτει), κάτω από την ένδειξη «2 από 4» όταν φαίνεται
    const b = goneas.getBoundingClientRect(), kato = etiketa && !etiketa.hidden ? 40 : 18;
    info.style.left = `${thesi.x - b.left + 14}px`; info.style.top = `${thesi.y - b.top + kato}px`;
    info.hidden = false; infoK = h.k;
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
    const xt = ctx.aktina(ctx.ndc(thesi.x, thesi.y)), kleidia = monadika(xt.map(h => h.k));
    // μικρή κίνηση του ποντικιού δεν χαλά ό,τι διάλεξε το Tab, όσο το στοιχείο είναι ακόμη κάτω από τον δείκτη
    const kratise = tab ? kleidia.indexOf(lista[i]?.k) : -1;
    lista = kleidia.map(k => xt.find(h => h.k === k));
    if (kratise >= 0) i = kratise; else { i = lista.length ? 0 : -1; tab = false; }
    deixe();
  }

  canvas.addEventListener('pointermove', e => {
    if (piesi?.id === e.pointerId && Math.hypot(e.clientX - piesi.x, e.clientY - piesi.y) <= PIESI_PX) return;   // ακόμη παρατεταμένο άγγιγμα
    if (piesi?.id === e.pointerId) { clearTimeout(piesi.t); piesi = null; }
    if (e.pointerType !== 'mouse' || e.buttons) { if (lista.length || infoXronos != null) svise(); thesi = null; return; }
    if (panoStoInfo(e)) return;
    thesi = { x: e.clientX, y: e.clientY };
    if (xronos == null) xronos = setTimeout(aktina, anamoniAktinas(performance.now(), teleytaia));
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
    p.t = setTimeout(() => { p.egine = true; thesi = { x: p.x, y: p.y }; aktina(); deixeInfo(); }, PIESI_MS);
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
    katastrofi() { off.forEach(f => f()); clearTimeout(xronos); clearTimeout(piesi?.t); krypseInfo(); anapse(fotismeno, false); etiketa?.remove(); info?.remove(); },
  };
}
