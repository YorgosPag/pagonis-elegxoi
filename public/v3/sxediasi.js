// ΕΙΚ-02 (#530): ΕΝΑ σύστημα σχεδίασης για τα κουμπιά και τις γραμμές εργαλείων της σελίδας ελέγχων και της σελίδας μελέτης.
// Design tokens κατά τη μορφή του W3C Design Tokens Community Group (DTCG, `$type` / `$value`), όπως τα Fluent / Material:
// χρώματα, μεγέθη, αποστάσεις. Από αυτά βγαίνουν μεταβλητές CSS (--v3-…) και ΕΝΑ συστατικό κουμπιού / γραμμής εργαλείων.
// Κανόνες (WCAG 2.2): αντίθεση κειμένου ≥ 4.5:1 (1.4.3), στόχος κλικ ≥ 24×24 px (2.5.8), χρώμα ΜΟΝΟ για κατάσταση (ενεργό,
// σφάλμα, NOK, προειδοποίηση), ποτέ για διακόσμηση. Εικονίδια: Tabler outline 16 px (eikonidia/sprite.js). Καθαρή λογική.

const t = (type, value, description) => Object.freeze(description ? { $type: type, $value: value, $description: description } : { $type: type, $value: value });

/** Τα tokens (DTCG). Ομάδες: color, size, space, radius, font. */
export const TOKENS = Object.freeze({
  // ADR-0017 (εισιτήριο 662): ΜΙΑ πηγή αλήθειας. Τα χρώματα είναι αναφορές στα tokens του public/koino.css (ανοιχτό και
  // σκούρο θέμα με light-dark()), όχι δεύτερο αντίγραφο hex. Το τεστ αντίθεσης τα λύνει διαβάζοντας το ίδιο το koino.css.
  color: Object.freeze({
    // Επιφάνειες: η σκούρα γραμμή πάνω στο 3D (ίδια με την επάνω γραμμή, --sea) και η ανοιχτή του πάνελ
    'grammi-fonto': t('color', 'var(--sea)', 'Φόντο γραμμής εργαλείων πάνω στο 3D (αδιαφανές για σταθερή αντίθεση).'),
    'grammi-keimeno': t('color', 'var(--on-sea)'),
    'grammi-perigramma': t('color', 'var(--on-sea-mute)', 'Περίγραμμα πάνω στη γραμμή (≥ 3:1, WCAG 1.4.11).'),
    'epifaneia': t('color', 'var(--paper)', 'Φόντο πάνελ / μενού.'),
    'keimeno': t('color', 'var(--ink)'),
    'keimeno-xamilo': t('color', 'var(--mute)'),
    'perigramma': t('color', 'var(--line)', 'ΜΟΝΟ διαχωριστικό στο πάνελ, όχι όριο στοιχείου: δεν χρειάζεται 3:1 (WCAG 1.4.11). Όριο στοιχείου = keimeno-xamilo.'),
    // Καταστάσεις: το ΜΟΝΟ χρώμα των κουμπιών
    'energo': t('color', 'var(--sky)', 'Ενεργό εργαλείο / πατημένο κουμπί (το --sky της επάνω γραμμής, ξεχωρίζει πάνω στο --sea).'),
    'energo-keimeno': t('color', 'var(--on-accent)'),
    // σφάλμα / προειδοποίηση / ΟΚ: ΙΔΙΟ μοτίβο, όπως οι ετικέτες του koino.css (ανοιχτό φόντο, σκούρο κείμενο· αντίστροφα στο σκούρο θέμα)
    'sfalma': t('color', 'var(--fab)', 'Σφάλμα / NOK.'),
    'sfalma-keimeno': t('color', 'var(--fac)'),
    'proeidopoiisi': t('color', 'var(--wab)', 'Προειδοποίηση (κίτρινη λωρίδα).'),
    'proeidopoiisi-keimeno': t('color', 'var(--wac)'),
    'ok': t('color', 'var(--okb)'),
    'ok-keimeno': t('color', 'var(--okc)'),
    'estiasi': t('color', 'var(--pink)', 'Δακτύλιος εστίασης πληκτρολογίου (WCAG 2.4.7) πάνω στη γραμμή, που είναι σκούρα (--sea) και στα δύο θέματα: το ροζ του --focus του σκούρου θέματος (5.3:1· το ανοιχτό --focus δίνει μόνο 3.1:1).'),
  }),
  size: Object.freeze({
    'eikonidio': t('dimension', '16px', 'Tabler outline στα 16 px (ίδιο πάχος γραμμής παντού).'),
    'stoxos': t('dimension', '24px', 'Ελάχιστος στόχος κλικ (WCAG 2.5.8).'),
    'koumpi': t('dimension', '28px', 'Ύψος κουμπιού της γραμμής εργαλείων.'),
    'koumpi-afi': t('dimension', '44px', 'Ύψος κουμπιού στην αφή (pointer: coarse).'),
    'grammi-stroke': t('number', 2, 'Πάχος γραμμής εικονιδίου.'),
  }),
  space: Object.freeze({
    'xs': t('dimension', '2px'), 's': t('dimension', '4px'), 'm': t('dimension', '6px'), 'l': t('dimension', '8px'),
  }),
  radius: Object.freeze({ 'koumpi': t('dimension', 'var(--r-sm)'), 'grammi': t('dimension', 'var(--r-md)') }),
  font: Object.freeze({
    'oikogeneia': t('fontFamily', 'var(--font)'),
    'megethos': t('dimension', 'var(--fs-sm)'),
  }),
});

/** Η τιμή ενός token: token('color', 'energo') → 'var(--sky)'. Άγνωστο → σφάλμα (κανένα «μαγικό» χρώμα εκτός μητρώου). */
export function token(omada, onoma) {
  const x = TOKENS[omada]?.[onoma];
  if (!x) throw new Error(`Άγνωστο token «${omada}.${onoma}».`);
  return x.$value;
}

/** Όνομα μεταβλητής CSS: metavliti('color', 'energo') → '--v3-color-energo'. */
export const metavliti = (omada, onoma) => `--v3-${omada}-${onoma}`;
/** var(--v3-…, εφεδρική τιμή) για χρήση μέσα σε CSS. */
export const v = (omada, onoma) => `var(${metavliti(omada, onoma)},${token(omada, onoma)})`;

/** Όλα τα tokens ως δήλωση μεταβλητών CSS μέσα στον επιλογέα `sel`. */
export function cssTokens(sel = ':root') {
  const grammes = [];
  for (const [omada, lista] of Object.entries(TOKENS)) for (const [onoma, x] of Object.entries(lista)) grammes.push(`${metavliti(omada, onoma)}:${x.$value}`);
  return `${sel}{${grammes.join(';')}}`;
}

/** Τα tokens ως JSON DTCG (για εξαγωγή σε εργαλεία σχεδίασης, π.χ. Style Dictionary / Figma Tokens). */
export const tokensJson = () => JSON.stringify(TOKENS, null, 2);

// ─── WCAG 2.2: αντίθεση ─────────────────────────────────────────────────────────────────────────────

const kanali = c => { const s = c / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
/** Σχετική φωτεινότητα (WCAG 2.x) ενός #rrggbb / #rgb (τα var(--…) τα λύνει πρώτα το τεστ από το koino.css). */
export function fotinotita(hex) {
  let h = String(hex).replace('#', '').trim();
  if (h.length === 3) h = [...h].map(c => c + c).join('');
  if (!/^[0-9a-f]{6}$/i.test(h)) throw new Error(`Άκυρο χρώμα «${hex}».`);
  const [r, g, b] = [0, 2, 4].map(i => kanali(parseInt(h.slice(i, i + 2), 16)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
/** Λόγος αντίθεσης (1…21) δύο χρωμάτων. */
export function antithesi(a, b) {
  const [l1, l2] = [fotinotita(a), fotinotita(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

/** Τα ζεύγη κειμένου / φόντου του συστήματος που πρέπει να περνούν 4.5:1 (το ελέγχει το τεστ). */
export const ZEVGI_ANTITHESIS = Object.freeze([
  ['grammi-keimeno', 'grammi-fonto'], ['keimeno', 'epifaneia'], ['keimeno-xamilo', 'epifaneia'],
  ['energo-keimeno', 'energo'], ['sfalma-keimeno', 'sfalma'], ['proeidopoiisi-keimeno', 'proeidopoiisi'], ['ok-keimeno', 'ok'],
]);

/** Ελάχιστη αντίθεση γραφικού / κατάστασης στοιχείου προς το γύρω φόντο. Πηγή: WCAG 2.2, 1.4.11 (https://www.w3.org/TR/WCAG22/#non-text-contrast). */
export const ORIO_GRAFIKON = 3;

/** Τα ζεύγη γραφικού / φόντου (περίγραμμα, ενεργή κατάσταση, εστίαση) που πρέπει να περνούν το ORIO_GRAFIKON. */
export const ZEVGI_GRAFIKON = Object.freeze([
  ['energo', 'grammi-fonto'], ['grammi-perigramma', 'grammi-fonto'], ['estiasi', 'grammi-fonto'], ['keimeno-xamilo', 'epifaneia'],
]);

/** Χρώματα μόνο διακοσμητικά (διαχωριστικά): εκτός WCAG 1.4.11. Κάθε άλλο χρώμα ανήκει σε ζεύγος αντίθεσης (το ελέγχει το τεστ). */
export const MONO_DIAKOSMITIKA = Object.freeze(['perigramma']);

// ─── Συστατικό: κουμπί και γραμμή εργαλείων ─────────────────────────────────────────────────────────

export const KLASI_GRAMMIS = 'v3-gr';
export const KLASI_KOUMPIOU = 'v3-kb';
export const KLASI_DIAXORISTI = 'v3-gr-diax';
export const ID_STYL = 'v3-sxediasi-styl';

/**
 * Το CSS του συστατικού. `.v3-gr` = γραμμή εργαλείων (ομάδες με διαχωριστικό `.v3-gr-diax`), `.v3-kb` = κουμπί: εικονίδιο 16 px,
 * στόχος ≥ 24 px, διάφανο φόντο· χρώμα μόνο όταν είναι πατημένο (aria-pressed=true → «ενεργό»). Χωρίς εξωτερικές εξαρτήσεις.
 */
export function cssSystatikou() {
  return `${cssTokens(':root')}
.${KLASI_GRAMMIS}{display:flex;flex-wrap:wrap;align-items:center;gap:${v('space', 's')};padding:${v('space', 's')} ${v('space', 'm')};border-radius:${v('radius', 'grammi')};background:${v('color', 'grammi-fonto')};color:${v('color', 'grammi-keimeno')};font:var(--fw-semibold) ${v('font', 'megethos')}/1.3 ${v('font', 'oikogeneia')};box-shadow:0 1px 4px rgba(0,0,0,.25)}
.${KLASI_DIAXORISTI}{align-self:stretch;width:1px;margin:${v('space', 'xs')} ${v('space', 'xs')};background:${v('color', 'grammi-perigramma')}}
.${KLASI_KOUMPIOU}{display:inline-flex;align-items:center;justify-content:center;gap:${v('space', 's')};box-sizing:border-box;min-width:${v('size', 'stoxos')};min-height:${v('size', 'koumpi')};padding:0 ${v('space', 'm')};font:inherit;color:inherit;background:transparent;border:1px solid transparent;border-radius:${v('radius', 'koumpi')};cursor:pointer}
.${KLASI_KOUMPIOU}:hover{border-color:${v('color', 'grammi-perigramma')}}
.${KLASI_KOUMPIOU}:focus-visible{outline:2px solid ${v('color', 'estiasi')};outline-offset:1px}
.${KLASI_KOUMPIOU}[aria-pressed=true]{background:${v('color', 'energo')};color:${v('color', 'energo-keimeno')}}
.${KLASI_KOUMPIOU}:disabled{opacity:.5;cursor:default}
.${KLASI_KOUMPIOU} .v3-eik{width:${v('size', 'eikonidio')};height:${v('size', 'eikonidio')}}
.${KLASI_GRAMMIS} select{font:inherit;min-height:${v('size', 'koumpi')};color:inherit;background:var(--on-sea-veil);border:1px solid ${v('color', 'grammi-perigramma')};border-radius:${v('radius', 'koumpi')}}
.${KLASI_GRAMMIS} option{color:var(--ink);background:var(--paper)}
@media (pointer:coarse){.${KLASI_KOUMPIOU}{min-height:${v('size', 'koumpi-afi')};min-width:${v('size', 'koumpi-afi')}}}`;
}

/** Βάζει το CSS του συστατικού στο <head> του εγγράφου μία φορά (ασφαλές να καλείται πολλές φορές). */
export function valeSxediasi(doc) {
  const riza = doc?.head || doc?.documentElement;
  if (!riza || riza.querySelector?.(`style#${ID_STYL}`)) return;
  const st = doc.createElement('style'); st.id = ID_STYL; st.textContent = cssSystatikou(); riza.append(st);
}
