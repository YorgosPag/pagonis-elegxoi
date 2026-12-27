// «Λεπτομέρειες»: το μικρό παράθυρο με τα στοιχεία ενός φύλλου, όταν ο δείκτης ή η εστίαση του πληκτρολογίου είναι στη γραμμή του.
// Σε οθόνη αφής ανοίγει με ένα κουμπί στη γραμμή (leptomereies.css), γιατί το άγγιγμα του τίτλου ανοίγει το σχέδιο.
// WCAG 1.4.13: κλείνει με Esc, μένει όσο ο δείκτης είναι πάνω του, και δεν φεύγει μόνο του. Μόνο μέθοδοι DOM, ποτέ innerHTML.
import { diastaseisSvg } from './sxedia-koina.js';
import { lexiko, st } from './sxedia.js';

export const ANAMONI_MS = 350;   // όπως οι υποδείξεις των κουμπιών (v3/grammi_ergaleion.js)
export const ALLAGI_MS = 150;    // από γραμμή σε γραμμή με το παράθυρο ήδη ανοιχτό
export const KLEISIMO_MS = 300;  // ώστε ο δείκτης να προλαβαίνει να περάσει από τη γραμμή στο παράθυρο
const ID = 'lp-parathyro';
const KENO = 4, AKRI = 4;        // px από τη λίστα, και από την άκρη της οθόνης

/** «4, απαντούν: Στατικός 3, δεν έχει οριστεί ποιος 1». null = το ευρετήριο δεν το λέει, άρα δεν γράφεται τίποτα, ούτε «0». */
export function keimenoKokkinon(kokkina) {
  if (!kokkina) return null;
  if (!kokkina.length) return 'καμία';
  const synolo = kokkina.reduce((n, k) => n + k.plithos, 0), poios = k => k.poios ?? 'δεν έχει οριστεί ποιος';
  if (kokkina.length === 1) return kokkina[0].poios ? `${synolo}, απαντά: ${poios(kokkina[0])}` : `${synolo}, δεν έχει οριστεί ποιος απαντά`;
  return `${synolo}, απαντούν: ${kokkina.map(k => `${poios(k)} ${k.plithos}`).join(', ')}`;
}

/**
 * Πού μπαίνει το παράθυρο {w, h}: δίπλα στη λίστα, στο ύψος της γραμμής· αν δεν χωρά (μία στήλη), κάτω από τη γραμμή ή πάνω της. Πάντα
 * μέσα στην οθόνη {vw, vh} και κάτω από τη σταθερή επάνω γραμμή, που τελειώνει στο arxi. grammi, lista: τα πλαίσιά τους στην οθόνη.
 */
export function thesiParathyrou(grammi, lista, { w, h }, { vw, vh, arxi = 0 }) {
  const mesa = (v, orio, apo = 0) => Math.round(Math.max(apo + AKRI, Math.min(v, orio - AKRI)));
  if (lista.right + KENO + w <= vw - AKRI) return { left: Math.round(lista.right + KENO), top: mesa(grammi.top, vh - h, arxi) };
  const kato = grammi.bottom + KENO, pano = grammi.top - KENO - h;
  return { left: mesa(grammi.left, vw - w), top: kato + h > vh - AKRI && pano >= arxi + AKRI ? Math.round(pano) : mesa(kato, vh - h, arxi) };
}

const anoixta = new WeakMap();   // λίστα → πώς κλείνει το παράθυρό της: νέο ευρετήριο ξαναφτιάχνει τη λίστα στο ίδιο στοιχείο

/**
 * Ένα παράθυρο για όλη τη λίστα `riza`. Ζει μέσα της, αφού μπουν τα δικά της: riza.append(stoixeio).
 *   simata(s): τα σήματα κατάστασης, όπως στη γραμμή. zevgi(s): [ετικέτα, τιμή]. eikona(id): το SVG του φύλλου με τη σήμανσή του,
 *   ΜΟΝΟ αν είναι ήδη στη μνήμη, αλλιώς null: το πέρασμα του δείκτη δεν κατεβάζει ποτέ τίποτα (όριο λήψεων Spark, ADR-0006).
 * → { stoixeio, dese(li, syndesmos, s) → κουμπί για την αφή, krypse(), ananeose() }
 */
export function parathyroListas(riza, { simata, zevgi, eikona = () => null }) {
  anoixta.get(riza)?.();
  const doc = riza.ownerDocument, kouti = st(doc, 'div', 'lp-parathyro');
  kouti.id = ID;
  kouti.setAttribute('role', 'tooltip');
  kouti.hidden = true;
  let trexon = null, estiasmeno = null, xronos = 0, url = null, meKoumpi = false;   // trexon, estiasmeno: { li, stoxos, s, koumpi }

  function aseEikona() { if (url) URL.revokeObjectURL(url); url = null; }
  function gemise({ s }) {
    aseEikona();
    const t = st(doc, 'p', 'lp-parathyro-titlos'), k = st(doc, 'div', 'lp-simata'), svg = eikona(s.id), f = svg && diastaseisSvg(svg);
    t.append(st(doc, 'b', 'k-entono', s.kodikos), st(doc, 'span', null, s.onoma));
    k.append(...simata(s));
    kouti.replaceChildren(t, k, lexiko(doc, zevgi(s)));
    if (!f) return;
    const img = st(doc, 'img', 'lp-mikrografia');
    url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    img.src = url;
    img.alt = '';   // ό,τι λέει το γράφουν τα στοιχεία από πάνω
    img.style.aspectRatio = `${f.w} / ${f.h}`;   // το παράθυρο έχει το ύψος του πριν ζωγραφιστεί η εικόνα
    kouti.append(img);
  }
  function thesi() {
    const g = trexon.li.getBoundingClientRect(), l = riza.getBoundingClientRect(), r = kouti.getBoundingClientRect(), { clientWidth: vw, clientHeight: vh } = doc.documentElement;
    const arxi = Math.max(0, doc.querySelector('.k-kelyfos')?.getBoundingClientRect().bottom ?? 0);
    if (g.bottom < Math.max(arxi, l.top) || g.top > Math.min(vh, l.bottom)) { krypse(); return; }   // η γραμμή κύλησε έξω
    const p = thesiParathyrou(g, l, { w: r.width, h: r.height }, { vw, vh, arxi });
    kouti.style.left = `${p.left}px`;
    kouti.style.top = `${p.top}px`;
  }
  const pliktro = e => { if (e.key === 'Escape') { e.preventDefault(); estiasmeno = null; krypse(); } };   // αλλιώς το ίδιο Esc αδειάζει και την αναζήτηση
  const exo = e => { if (!kouti.contains(e.target) && !trexon?.li.contains(e.target)) krypse(); };
  const akroates = [['keydown', pliktro], ['pointerdown', exo], ['scroll', thesi]];
  function krypse() {
    clearTimeout(xronos);
    if (!trexon) return;
    for (const e of [trexon.stoxos, trexon.koumpi]) e.removeAttribute('aria-describedby');
    trexon.koumpi.setAttribute('aria-expanded', 'false');
    trexon = null; meKoumpi = false;
    kouti.hidden = true;
    aseEikona();
    for (const [t, f] of akroates) doc.removeEventListener(t, f, true);
  }
  function deixe(g) {
    if (trexon === g) { clearTimeout(xronos); return; }
    krypse();
    trexon = g;
    gemise(g);
    kouti.hidden = false;
    for (const e of [g.stoxos, g.koumpi]) e.setAttribute('aria-describedby', ID);
    g.koumpi.setAttribute('aria-expanded', 'true');
    for (const [t, f] of akroates) doc.addEventListener(t, f, true);   // capture: το scroll της λίστας δεν ανεβαίνει
    thesi();
  }
  const argotera = (f, ms) => { clearTimeout(xronos); xronos = setTimeout(f, ms); };
  /** Ο δείκτης έφυγε: η γραμμή που έχει την εστίαση του πληκτρολογίου ξαναδείχνει τα δικά της. */
  const feygei = () => argotera(() => { if (estiasmeno) deixe(estiasmeno); else krypse(); }, KLEISIMO_MS);
  const mePontiki = f => e => { if (e.pointerType !== 'touch') f(); };
  kouti.addEventListener('pointerenter', mePontiki(() => clearTimeout(xronos)));
  kouti.addEventListener('pointerleave', mePontiki(feygei));
  anoixta.set(riza, krypse);

  return {
    stoixeio: kouti,
    dese(li, syndesmos, s) {
      const koumpi = st(doc, 'button', 'k-btn k-btn--pykno lp-info'), g = { li, stoxos: syndesmos, s, koumpi };
      koumpi.type = 'button';
      koumpi.append(st(doc, 'span', null, 'i'), st(doc, 'span', 'lp-foni', `Πληροφορίες για ${s.kodikos}`));
      koumpi.setAttribute('aria-expanded', 'false');
      koumpi.addEventListener('click', () => { if (trexon === g && meKoumpi) krypse(); else { deixe(g); meKoumpi = true; } });   // με ποντίκι το έχει ήδη ανοίξει το πέρασμα: το πρώτο κλικ δεν το κλείνει
      li.addEventListener('pointerenter', mePontiki(() => argotera(() => deixe(g), trexon ? ALLAGI_MS : ANAMONI_MS)));
      li.addEventListener('pointerleave', mePontiki(feygei));
      li.addEventListener('click', e => { if (syndesmos.contains(e.target)) { estiasmeno = null; krypse(); } });   // άνοιξε το σχέδιο: να μην το σκεπάζει
      syndesmos.addEventListener('focus', () => { if (syndesmos.matches(':focus-visible')) { estiasmeno = g; deixe(g); } });
      syndesmos.addEventListener('blur', () => { estiasmeno = null; if (trexon === g) krypse(); });
      return koumpi;
    },
    krypse,
    ananeose() { if (trexon) { gemise(trexon); thesi(); } },   // ο έλεγχος του μοντέλου άλλαξε τα σήματα όσο είναι ανοιχτό
  };
}
