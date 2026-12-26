// ΘΕΜ-01 σημ. 5: ΣΥΖΗΤΗΣΗ κάτω από κάθε θέμα = τα BCF Comment (ποιος / πότε / τι). Ανεξάρτητη μονάδα UI: παίρνει το
// δοχείο, δεν αγγίζει τη σελίδα. Το σχόλιο περνά ΠΑΝΤΑ από themata_bcf.prosthikiSxoliou (ίδιος έλεγχος με την εξαγωγή
// BCF)· η μονάδα δεν αποθηκεύει τίποτα, ειδοποιεί τη σελίδα με allagi(neoThema3d). Ποιος έχει δικαίωμα να γράψει το
// ελέγχουν η σύνδεση της σελίδας και οι κανόνες της βάσης (σημ. 7), όχι αυτή η μονάδα.
// ΘΕΜ-ΠΛΑΙΣΙΟ: πάνω από τα σχόλια, το αυτόματο πλαίσιο του θέματος (όροφος, χώρος, στοιχείο, αναθεώρηση, προέλευση) ΜΟΝΟ για
// ανάγνωση, όπως το «Details» ενός issue στο BIMcollab / ACC.
import { egkyroThema3d, prosthikiSxoliou } from './themata_bcf.js';
import { dlPlaisiou } from './plaisio_thematos.js';

export const MEGISTO_MIKOS = 4000;   // = όριο egkyroSxolio

/**
 * «2026-12-20T10:00:00Z» → «2026-12-20 12:00» στην τοπική ώρα (το prosthikiSxoliou γράφει UTC)· `zoni` = IANA (π.χ. «Europe/Athens»),
 * κενή = η ζώνη της συσκευής. Ό,τι δεν είναι έγκυρη ημερομηνία φαίνεται όπως είναι (κομμένο στα 16), δεν κρύβεται.
 */
export function morfiImerominias(s, zoni) {
  const t = String(s ?? '');
  const d = new Date(t);
  if (!t || Number.isNaN(d.getTime())) return t.slice(0, 16).replace('T', ' ');
  const m = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: zoni || undefined, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  }).formatToParts(d).map(p => [p.type, p.value]));
  return `${m.year}-${m.month}-${m.day} ${m.hour}:${m.minute}`;
}

/**
 * @param {HTMLElement} doxeio
 * @param {{syggrafeas: string, allagi?: (thema3d: object) => void, keimena?: object}} rythmiseis
 *   syggrafeas: ο συνδεδεμένος χρήστης (η σελίδα τον ξέρει)· κενός ⇒ η φόρμα απενεργοποιείται
 * @returns {{ananeosi(thema3d: object|null): void, thema(): object|null, katastrofi(): void}}
 */
export function syzitisiUI(doxeio, { syggrafeas = '', allagi = () => {}, keimena = {} } = {}) {
  const K = {
    titlos: 'Συζήτηση θέματος', kanena: 'Κανένα σχόλιο ακόμη.', etiketa: 'Νέο σχόλιο', apostoli: 'Αποστολή',
    adeio: 'Γράψε πρώτα το σχόλιο.', adynati: 'Το σχόλιο δεν στάλθηκε: δεν είναι έγκυρο.', xorisSyndesi: 'Χωρίς σύνδεση δεν γράφεις σχόλιο.',
    xorisThema: 'Διάλεξε πρώτα ένα θέμα.', ...keimena,
  };
  const egg = doxeio.ownerDocument;
  const el = (tag, cls, txt) => { const e = egg.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

  const riza = el('section', 'v3-syzitisi');
  riza.setAttribute('aria-label', K.titlos);
  const lista = el('ul', 'v3-syzitisi-lista');
  lista.setAttribute('aria-label', K.titlos); lista.setAttribute('aria-live', 'polite');
  const forma = el('form', 'v3-syzitisi-forma'); forma.noValidate = true;
  const pedio = el('textarea', 'v3-syzitisi-keimeno'); pedio.rows = 3; pedio.maxLength = MEGISTO_MIKOS;
  pedio.setAttribute('aria-label', K.etiketa);
  const koumpi = el('button', 'v3-syzitisi-apostoli k-btn k-btn--pykno', K.apostoli); koumpi.type = 'submit';
  const minima = el('p', 'v3-syzitisi-minima'); minima.setAttribute('role', 'status');
  const plaisio = el('div', 'v3-syzitisi-plaisio');
  forma.append(pedio, koumpi);
  riza.append(plaisio, lista, forma, minima);
  doxeio.append(riza);

  let thema3d = null;

  function sxolio(c) {
    const g = el('li', 'v3-syzitisi-sxolio'); g.dataset.guid = c.guid;
    const kefalida = el('p', 'v3-syzitisi-kefalida');
    const poios = el('strong', 'v3-syzitisi-poios', c.syggrafeas);
    const pote = el('time', 'v3-syzitisi-pote', morfiImerominias(c.imerominia)); pote.setAttribute('datetime', c.imerominia);
    kefalida.append(poios, ' ', pote);
    const keimeno = el('p', 'v3-syzitisi-periexomeno', c.keimeno);   // textContent: ποτέ HTML από τον χρήστη
    g.append(kefalida, keimeno);
    return g;
  }

  function zografise() {
    const sx = thema3d?.sxolia ?? [], pl = thema3d?.plaisio ? dlPlaisiou(egg, thema3d.plaisio) : null;
    plaisio.replaceChildren(...(pl ? [pl] : []));
    lista.replaceChildren(...sx.map(sxolio));
    const energi = !!thema3d && !!String(syggrafeas).trim();
    pedio.disabled = koumpi.disabled = !energi;
    minima.textContent = !thema3d ? K.xorisThema : !energi ? K.xorisSyndesi : sx.length ? '' : K.kanena;
  }

  forma.addEventListener('submit', e => {
    e.preventDefault();
    if (pedio.disabled) return;
    if (!pedio.value.trim()) { minima.textContent = K.adeio; pedio.focus(); return; }
    const neo = prosthikiSxoliou(thema3d, { keimeno: pedio.value, syggrafeas });
    if (!neo) { minima.textContent = K.adynati; pedio.focus(); return; }   // το κείμενο μένει, δεν χάνεται
    thema3d = neo;
    pedio.value = '';
    allagi(neo);
    zografise();
    lista.lastElementChild?.scrollIntoView?.({ block: 'nearest' });
    pedio.focus();
  });
  // Ctrl/⌘ + Enter = αποστολή (όπως στα Issues του ACC / BIMcollab)· το απλό Enter αλλάζει γραμμή
  pedio.addEventListener('keydown', e => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); forma.requestSubmit(); }
  });

  zografise();
  return {
    /** Άλλο θέμα (ή null). Άκυρο θέμα = κανένα θέμα. */
    ananeosi(neo) { thema3d = neo ? egkyroThema3d(neo) : null; pedio.value = ''; zografise(); },
    thema: () => (thema3d ? egkyroThema3d(thema3d) : null),
    katastrofi() { riza.remove(); thema3d = null; },
  };
}
