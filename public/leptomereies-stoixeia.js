// Κάθε σελίδα φύλλων («Σχέδια άδειας», «Λεπτομέρειες»: τη συνδέει ο κοινός φορτωτής): τι είναι το στοιχείο του σχεδίου κάτω από τον δείκτη (όνομα, υλικό, πάχος), όπως στην κάτοψη και στο 3D.
// Το φύλλο μένει <img>: το SVG δεν μπαίνει ποτέ στη σελίδα. Από το κείμενό του διαβάζονται μόνο αριθμοί και γνωρίσματα data-*, και ο
// τονισμός ζωγραφίζεται από αυτούς τους αριθμούς σε δικό μας <svg> πάνω από την εικόνα, που δεν τυπώνεται.
//
// Τι θέλει το φύλλο, σε ένα <path> ανά κομμάτι, με όλο το κλειστό περίγραμμά του (d μόνο με M, L, Z, χωρίς transform στο ίδιο ή σε γονικό):
//   data-onoma (υποχρεωτικό), data-yliko, data-paxos (αριθμός σε mm), data-simeiosi (π.χ. «εκκρεμεί στατικός»), data-ifc (GlobalId),
//   data-xoris3d (γιατί το κομμάτι δεν έχει στοιχείο στο 3D),
//   data-thesi3d (προαιρετικό, μαζί με data-ifc: «x y z» ή «x0 y0 z0 x1 y1 z1» σε m, συντεταγμένες του IFC με Z πάνω. Όταν το στοιχείο
//   του IFC είναι μεγαλύτερο από το κομμάτι, π.χ. ένα σκαλί μέσα σε ενιαίο σκέλος: το 3D πηγαίνει εκεί και το σημαδεύει).
// Κομμάτι με data-ifc πατιέται και ανοίγει στο 3D, απομονωμένο· κομμάτι χωρίς (βίδα, κόλλα) δείχνει τι είναι, και στο
// κλικ λέει ότι δεν υπάρχει ακόμη στο 3D.
// Ό,τι δεν είναι έτσι το αγνοεί, και φύλλο χωρίς γνωρίσματα δουλεύει όπως πριν.
import { KLEISIMO_MS } from './leptomereies-plirofories.js';
import { rizaSvg, viewBoxSvg } from './sxedia-koina.js';
import { st } from './sxedia.js';
import { syndesmosFyllou } from './v3/syndesmos_kataskevis.js';
import { einaiGlobalId } from './v3/syndesmos_stoixeiou.js';
import { ypodeixi } from './v3/ypodeixi.js';
import { diavaseThesi3d, meThesi3d } from './v3/thesi_syndesmou.js';

const ORIO_KEIMENOY = 160;
const NS = 'http://www.w3.org/2000/svg';
/** Πόσο κοντά φτάνει, σε px οθόνης: μια μεμβράνη 1 mm σε κλίμακα 1:10 δεν πετυχαίνεται αλλιώς, και το δάχτυλο θέλει περισσότερο. */
export const ANOXI_PX = Object.freeze({ mouse: 4, touch: 12 });
/** Ακινησία πριν από την ετικέτα: ίδια με την κάτοψη και το 3D (το τεστ ελέγχει ότι ταυτίζονται, χωρίς να κατεβαίνουν εδώ τα modules τους). */
export const INFO_MS = 400;
const TAP_PX = Object.freeze({ mouse: 4, touch: 8 }), TAP_MS = 500;   // πιο πολύ = μετακίνηση του φύλλου, όχι άγγιγμα
/** Το διπλό κλικ είναι του προβολέα (όλο το φύλλο): το απλό περιμένει τόσο πριν φύγει από τη σελίδα. Όσο και το διπλό κλικ των Windows. */
export const DIPLO_KLIK_MS = 500;

const ETIKETA = /<!--[^]*?-->|<!\[CDATA\[[^]*?\]\]>|<\?[^]*?\?>|<(\/?)([\w:.-]+)((?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>/g;
const ONTOTITES = Object.freeze({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" });
const apoXml = s => s.replace(/&(?:#x([0-9a-f]{1,6})|#(\d{1,7})|(\w+));/gi, (ola, hex, dek, onoma) => {
  if (onoma) return ONTOTITES[onoma] ?? ola;
  const n = parseInt(hex ?? dek, hex ? 16 : 10);
  return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : ola;
});
function idiotites(s) {
  const o = new Map();
  for (const [, k, a, b] of s.matchAll(/([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) o.set(k, a ?? b);
  return o;
}
/** Μεγάλο κείμενο κόβεται με «…», δεν χάνεται: πάχος χωρίς τη σημείωσή του («εκκρεμεί στατικός») θα διαβαζόταν ως οριστικό. */
const keimeno = v => { const t = [...apoXml(v ?? '').replace(/\s+/g, ' ').trim()]; return (t.length > ORIO_KEIMENOY ? `${t.slice(0, ORIO_KEIMENOY - 1).join('').trimEnd()}…` : t.join('')) || null; };

/** Οι κορυφές ενός d με απόλυτα M, L, Z, ανά κλειστό κομμάτι: [[[x, y], …], …]. null = γράφει κάτι άλλο. */
export function daktylioi(d) {
  if (!/^[MLZz\d\s.,eE+-]+$/.test(d)) return null;
  const R = [];
  let trexon = null, x = null;
  for (const [t] of d.matchAll(/[MLZz]|[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi)) {
    if (x !== null && /[a-z]$/i.test(t)) return null;   // μισό ζευγάρι
    if (t === 'M') { trexon = []; R.push(trexon); } else if (t === 'L') { if (!trexon) return null; } else if (/z/i.test(t)) trexon = null;
    else if (!trexon) return null;
    else if (x === null) x = Number(t);
    else { trexon.push([x, Number(t)]); x = null; }
  }
  return x === null && R.every(r => r.length > 2) && R.length ? R : null;
}

const akmes = r => r.map((p, i) => [p, r[(i + 1) % r.length]]);
/** Μέσα στο σχήμα, με τον κανόνα evenodd: οι τρύπες μένουν έξω. */
const mesa = (R, [x, y]) => R.flatMap(akmes).filter(([a, b]) => (a[1] > y) !== (b[1] > y) && x < a[0] + (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1])).length % 2 === 1;
/**
 * Μέσο πλάτος: 2 · καθαρό εμβαδό / όλη η περίμετρος, με τις τρύπες. Για μια στρώση είναι το πάχος της πάνω στο χαρτί, και όταν κλείνει
 * γύρω από κάτι (μεμβράνη γύρω από κολόνα).
 */
function mesoPlatos(R) {
  let emvado = 0, perimetros = 0;
  for (const r of R) {
    const trypa = R.filter(q => q !== r && mesa([q], r[0])).length % 2;
    emvado += (trypa ? -1 : 1) * Math.abs(akmes(r).reduce((n, [a, b]) => n + a[0] * b[1] - b[0] * a[1], 0)) / 2;
    perimetros += akmes(r).reduce((n, [a, b]) => n + Math.hypot(b[0] - a[0], b[1] - a[1]), 0);
  }
  return perimetros > 0 ? Math.max(0, 2 * emvado / perimetros) : 0;
}

/**
 * Τα στοιχεία που ονομάζει ένα φύλλο, με τη σειρά που ζωγραφίζονται:
 * [{ onoma, yliko, paxos, simeiosi, ifc, xoris3d, thesi3d, R: κορυφές σε μονάδες του viewBox, platos, kouti: [x0, y0, x1, y1] }]
 */
export function stoixeiaSvg(svg) {
  if (!svg.includes('data-onoma')) return [];   // τα περισσότερα φύλλα: καμία ανάγνωση
  const S = [], goneis = [];   // goneis: για κάθε ανοιχτή ετικέτα, αν ό,τι έχει μέσα της φαίνεται στη θέση που γράφει
  for (const [, kleinei, onoma, ola, monos] of svg.matchAll(ETIKETA)) {
    if (!onoma) continue;
    if (kleinei) { goneis.pop(); continue; }
    const stiThesi = goneis.length ? goneis.at(-1) && !/\stransform\s*=/.test(ola) : onoma === 'svg';
    if (onoma === 'path' && stiThesi && ola.includes('data-onoma')) {
      const p = idiotites(ola), o = keimeno(p.get('data-onoma')), R = daktylioi(p.get('d') ?? ''), paxos = Number(p.get('data-paxos') || NaN);
      if (o && R) {
        const ifc = p.get('data-ifc') ?? '';
        S.push({ onoma: o, yliko: keimeno(p.get('data-yliko')), paxos: paxos > 0 && Number.isFinite(paxos) ? paxos : null, simeiosi: keimeno(p.get('data-simeiosi')), ifc: einaiGlobalId(ifc) ? ifc : null, xoris3d: keimeno(p.get('data-xoris3d')),
          thesi3d: diavaseThesi3d(p.get('data-thesi3d')), R, platos: mesoPlatos(R), kouti: R.flat().reduce(([a, b, c, d], [x, y]) => [Math.min(a, x), Math.min(b, y), Math.max(c, x), Math.max(d, y)], [Infinity, Infinity, -Infinity, -Infinity]) });
      }
    }
    if (!monos) goneis.push(stiThesi && (onoma === 'g' || (onoma === 'svg' && !goneis.length)));
  }
  return S;
}

/** Το σημείο του περιγράμματος που είναι πιο κοντά στο p, και η απόστασή του: { q, a } */
const kontinotero = (R, p) => R.flatMap(akmes).reduce((n, [a, b]) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], m = dx * dx + dy * dy, t = m ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / m)) : 0;
  const q = [a[0] + t * dx, a[1] + t * dy], apostasi = Math.hypot(p[0] - q[0], p[1] - q[1]);
  return apostasi < n.a ? { q, a: apostasi } : n;
}, { q: null, a: Infinity });
const konta = ([x0, y0, x1, y1], [x, y], r) => x >= x0 - r && x <= x1 + r && y >= y0 - r && y <= y1 + r;

/** Αυτό που φαίνεται στο p: το τελευταίο που ζωγραφίστηκε. */
const orato = (S, p) => S.findLast(s => konta(s.kouti, p, 0) && mesa(s.R, p)) ?? null;

/**
 * Το στοιχείο στο σημείο p, ή null. anoxi: σε μονάδες φύλλου. Κερδίζει αυτό που φαίνεται στο p, εκτός αν δίπλα του υπάρχει λεπτή στρώση
 * που δεν πετυχαίνεται αλλιώς. Τι παίρνει εκείνη από τον γείτονά της: ως την ανοχή μετρημένη από τον άξονά της, και ποτέ πάνω από το ένα
 * τέταρτό του, ώστε κάθε στρώση να πιάνεται τουλάχιστον στο μεσαίο μισό της. Σε κενό παίρνει όλη την ανοχή. Στρώση που εκεί δίπλα τη
 * σκεπάζει κάτι ζωγραφισμένο μετά δεν παίρνει τίποτα.
 */
export function vresStoixeio(S, p, anoxi) {
  const edo = orato(S, p);
  let lepto = null, min = Infinity;
  for (const s of S) {
    const orio = edo ? Math.min(anoxi - s.platos / 2, edo.platos / 4) : anoxi;
    if (s.platos >= Math.min(2 * anoxi, edo?.platos ?? Infinity) || !konta(s.kouti, p, orio) || mesa(s.R, p)) continue;
    const { q, a } = kontinotero(s.R, p), vathos = s.platos / 4 / a;
    if (a <= orio && a <= min && (!a || orato(S, [q[0] + (q[0] - p[0]) * vathos, q[1] + (q[1] - p[1]) * vathos]) === s)) { lepto = s; min = a; }
  }
  return lepto ?? edo;
}

/** Ένα σημείο του στοιχείου που φαίνεται μέσα στο παράθυρο [x0, y0, x1, y1], ή null: για το πληκτρολόγιο, που δεν έχει δείκτη. */
export function simeioMesa({ R, kouti }, [x0, y0, x1, y1]) {
  const a = Math.max(kouti[0], x0), b = Math.min(kouti[2], x1), pano = Math.max(kouti[1], y0), kato = Math.min(kouti[3], y1);
  if (a >= b || pano >= kato) return null;
  // στη μέση, και αν εκεί δεν έχει υλικό (σχήμα Γ, δύο κομμάτια) στη μέση κάθε ζώνης ανάμεσα σε δύο κορυφές, από την πιο ψηλή ζώνη
  const Y = [pano, ...R.flat().map(p => p[1]).filter(y => y > pano && y < kato), kato].sort((p, q) => p - q);
  const zones = Y.slice(1).map((y, i) => [y - Y[i], (y + Y[i]) / 2]).filter(([ypsos]) => ypsos > 0).sort((p, q) => q[0] - p[0]);
  for (const y of [(pano + kato) / 2, ...zones.map(z => z[1])]) {
    const x = R.flatMap(akmes).filter(([p, q]) => (p[1] > y) !== (q[1] > y)).map(([p, q]) => p[0] + (y - p[1]) * (q[0] - p[0]) / (q[1] - p[1])).sort((p, q) => p - q);
    let platitero = null;
    for (let i = 0; i + 1 < x.length; i += 2) {
      const m = [Math.max(x[i], a), Math.min(x[i + 1], b)];
      if (m[1] > m[0] && (!platitero || m[1] - m[0] > platitero[1] - platitero[0])) platitero = m;
    }
    if (platitero) return [(platitero[0] + platitero[1]) / 2, y];
  }
  return null;
}

const arithmos = v => String(v).replace('.', ',');
/** Οι γραμμές της ετικέτας: πρώτα το όνομα, μετά μόνο ό,τι γράφει το φύλλο. Το πάχος ποτέ χωρίς τη σημείωσή του. */
export const grammesStoixeiou = ({ onoma, yliko, paxos, simeiosi, ifc }) => [onoma, yliko, [paxos && `Πάχος ${arithmos(paxos)} mm`, simeiosi].filter(Boolean).join(', '), ifc && `IFC ${ifc}`].filter(Boolean);

const PLIKTRA = Object.freeze({ '.': 1, ',': -1 });   // ίδια σε ελληνικό και αγγλικό πληκτρολόγιο· τα βέλη και τα + − 0 F είναι του προβολέα
const PLIKTRA_KEIMENO = ' Τελεία και κόμμα: επόμενο και προηγούμενο στοιχείο με το όνομά του, Esc: κλείσιμο.';
const PLIKTRO_3D = ' Enter: το στοιχείο στο 3D.';
/** Πώς ανοίγει στο 3D το στοιχείο της ετικέτας. Με το δάχτυλο το πρώτο χτύπημα λέει μόνο τι είναι: δεν υπάρχει πέρασμα πριν από αυτό. */
const ODIGIA_3D = Object.freeze({ mouse: 'Κλικ: δείξ’ το στο 3D', touch: 'Πάτα ξανά: δείξ’ το στο 3D', pliktro: 'Enter: δείξ’ το στο 3D' });
const DEN_YPARXEI_3D = 'Αυτό το κομμάτι δεν υπάρχει ακόμη στο 3D';

/**
 * Συνδέει το πέρασμα με το φύλλο: ποντίκι (τονισμός αμέσως, ετικέτα μετά από INFO_MS ακινησίας), άγγιγμα, και πληκτρολόγιο με τελεία και
 * κόμμα. WCAG 1.4.13: κλείνει με Esc, προλαβαίνει να τη φτάσει ο δείκτης, και μένει όσο είναι πάνω της. Δεν σταματά κανένα συμβάν του
 * προβολέα, και σβήνει μόλις το φύλλο κουνηθεί ή αλλάξει μέγεθος.
 * Στοιχείο με GlobalId ανοίγει στο 3D του έργου `ergo`: κλικ, δεύτερο χτύπημα με το δάχτυλο, Enter. Χωρίς GlobalId οι ίδιες κινήσεις
 * γράφουν στην ετικέτα ότι δεν υπάρχει ακόμη στο 3D. pigaine(href, neaKartela): για το τεστ.
 * → { fyllo(svg | null, σχέδιο) }
 */
export function pliroforiesFyllou(skini, img, { ergo = null, pigaine = null } = {}) {
  const doc = skini.ownerDocument, win = doc.defaultView, arxikiEtiketa = skini.getAttribute('aria-label') ?? '';
  const anoixe = pigaine ?? ((href, nea) => (nea ? win.open(href, '_blank', 'noopener') : win.location.assign(href)));
  let klik = 0, diplo = -Infinity;   // κλικ που περιμένει μήπως είναι το πρώτο ενός διπλού, και πότε έγινε το τελευταίο διπλό
  let kataskevi = null;   // του ανοιχτού φύλλου: η κατηγορία του λέει σε ποια σελίδα δείχνει
  let S = [], vb = null, etiketa = null, tonismos = null, foni = null;
  let trexon = null, kleisto = null, xronos = 0, kare = 0, pliktro = false, afi = null;   // kleisto: ό,τι έκλεισε με Esc, ώσπου να αλλάξει στοιχείο
  let thesi = null, stinEtiketa = false;   // ο δείκτης: { x, y, mesa: πάνω στο φύλλο }
  let simeio = [0, 0];                     // πού γράφτηκε η ετικέτα, για το Enter
  let telos = 0, pioKonta = Infinity;      // προθεσμία της ετικέτας που άφησε ο δείκτης, και πόσο κοντά της έφτασε από τότε

  /** Όσα χρειάζονται μόνο σε φύλλο με ονόματα: φτιάχνονται με το πρώτο. */
  function etoimase() {
    if (tonismos) return;
    tonismos = doc.createElementNS(NS, 'svg');
    tonismos.setAttribute('class', 'lp-tonismos');
    tonismos.setAttribute('aria-hidden', 'true');
    tonismos.append(doc.createElementNS(NS, 'path'));
    tonismos.style.display = 'none';
    img.after(tonismos);   // πάνω από το φύλλο, κάτω από το «δεν ελέγχθηκε»
    etiketa = ypodeixi(doc, { klaseis: 'lp-ypodeixi', rolos: 'tooltip' });
    foni = st(doc, 'div', 'lp-foni');   // ό,τι δείχνει το πληκτρολόγιο το ακούει και ο αναγνώστης οθόνης· με το ποντίκι όχι
    foni.setAttribute('role', 'status');
    doc.body.append(foni);
  }
  function kratise() { win.clearTimeout(telos); telos = 0; pioKonta = Infinity; }
  function krypse() {
    win.clearTimeout(xronos);
    kratise();
    trexon = null; pliktro = false;
    if (!tonismos) return;
    skini.removeAttribute('data-sto3d');
    tonismos.style.display = 'none';
    etiketa.krypse();
  }
  const anoixti = () => !!etiketa && !etiketa.stoixeio.hidden;
  const sto3d = s => (ergo && s?.ifc ? syndesmosFyllou(ergo, kataskevi, [s.ifc]) : null);
  function anoixe3d(s, e) {
    const href = meThesi3d(sto3d(s), s?.thesi3d);
    if (href) anoixe(href, !!(e.ctrlKey || e.metaKey));
    return !!href;
  }
  function akyroseKlik() { win.clearTimeout(klik); klik = 0; }
  function tonise(s) {
    trexon = s;
    if (sto3d(s)) skini.setAttribute('data-sto3d', ''); else skini.removeAttribute('data-sto3d');
    tonismos.setAttribute('viewBox', vb.join(' '));
    for (const k of ['left', 'top', 'width', 'height']) tonismos.style[k] = img.style[k];
    tonismos.firstChild.setAttribute('d', s.R.map(r => `M${r.map(q => q.join(' ')).join('L')}Z`).join(''));
    tonismos.style.display = '';
  }
  /** Κλικ σε κομμάτι χωρίς στοιχείο στο 3D: η ετικέτα του ανοίγει αμέσως και το λέει. → true αν το είπε */
  function pesDenYparxei(s, x, y, me) {
    if (!ergo || !s || s.ifc) return false;
    win.clearTimeout(xronos);
    kratise();
    if (s !== trexon) tonise(s);
    grapse(s, x, y, me, '', true);
    return true;
  }
  function grapse(s, x, y, me, seira = '', patithike = false) {
    simeio = [x, y];
    const xoris = patithike && [DEN_YPARXEI_3D, s.xoris3d].filter(Boolean).join(': ');
    const [onoma, ...alla] = [...grammesStoixeiou(s), sto3d(s) ? ODIGIA_3D[me] : xoris, seira].filter(Boolean);
    etiketa.stoixeio.replaceChildren(st(doc, 'b', 'k-entono', onoma), ...alla.map(g => st(doc, 'span', null, g)));
    if (me === 'pliktro') foni.textContent = [onoma, ...alla].join('. ');
    etiketa.stoixeio.hidden = false;
    etiketa.metakinise(x, y);
  }

  const plaisio = () => img.getBoundingClientRect();
  /** Τι υπάρχει στο σημείο (x, y) της οθόνης. */
  function vres(x, y, anoxi) {
    const r = plaisio(), k = vb[2] / r.width;
    return r.width > 0 ? vresStoixeio(S, [vb[0] + (x - r.left) * k, vb[1] + (y - r.top) * k], anoxi * k) : null;
  }
  function kinisi() {
    kare = 0;
    if (!S.length || !thesi || stinEtiketa) return;
    const { x, y, mesa: mesaSto } = thesi, s = mesaSto ? vres(x, y, ANOXI_PX.mouse) : null;
    if (s !== kleisto) kleisto = null;
    if (anoixti()) { if (s === trexon) kratise(); else afise(x, y); return; }
    if (s !== trexon || !s) krypse();
    if (!mesaSto) thesi = null;
    if (!s || s === kleisto) return;
    if (s !== trexon) tonise(s);
    win.clearTimeout(xronos);
    xronos = win.setTimeout(() => { if (trexon === s && thesi) grapse(s, thesi.x, thesi.y, 'mouse'); }, INFO_MS);
  }
  function apoEtiketa(x, y) {
    const r = etiketa.stoixeio.getBoundingClientRect();
    return Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
  }
  /**
   * Ο δείκτης άφησε το στοιχείο της ανοιχτής ετικέτας. Ετικέτα και τονισμός μένουν μαζί, για το ίδιο στοιχείο, KLEISIMO_MS ακόμη· όσο ο
   * δείκτης την πλησιάζει η προθεσμία ξαναρχίζει. Μετά φαίνεται ό,τι είναι τότε κάτω από τον δείκτη, ακόμη κι αν δεν ξανακουνηθεί.
   */
  function afise(x, y) {
    const a = apoEtiketa(x, y);
    if (telos && a >= pioKonta) return;
    kratise();
    pioKonta = a;
    telos = win.setTimeout(() => { krypse(); kinisi(); }, KLEISIMO_MS);
  }

  // σε όλο το έγγραφο: η ετικέτα μπορεί να βγαίνει έξω από το πλαίσιο του φύλλου, και ο δείκτης πάνω της την κρατά ανοιχτή
  doc.addEventListener('pointermove', e => {
    if (!S.length || e.pointerType === 'touch') return;
    if (e.buttons) { thesi = null; krypse(); return; }   // σύρσιμο
    stinEtiketa = anoixti() && apoEtiketa(e.clientX, e.clientY) <= 2;
    if (stinEtiketa) { kratise(); return; }
    const mesaSto = skini.contains(e.target);
    if (!mesaSto && !thesi) return;
    thesi = { x: e.clientX, y: e.clientY, mesa: mesaSto };
    if (!kare) kare = win.requestAnimationFrame(kinisi);
  });
  doc.documentElement.addEventListener('pointerleave', e => { if (thesi && e.pointerType !== 'touch') { thesi = null; krypse(); } });
  skini.addEventListener('pointerdown', e => {
    akyroseKlik();
    if (e.pointerType !== 'mouse') thesi = null;   // δάχτυλο, και γραφίδα που δεν αιωρείται: δείχνουν με χτύπημα
    afi = S.length && (e.pointerType !== 'mouse' || e.button === 0) && e.isPrimary && !afi ? { id: e.pointerId, x: e.clientX, y: e.clientY, stis: e.timeStamp } : null;   // δεύτερο δάχτυλο: τσίμπημα
  });
  skini.addEventListener('pointermove', e => {   // σύρσιμο που γύρισε εκεί που άρχισε δεν είναι κλικ
    if (afi && afi.id === e.pointerId && Math.hypot(e.clientX - afi.x, e.clientY - afi.y) > TAP_PX[e.pointerType === 'mouse' ? 'mouse' : 'touch']) afi = null;
  });
  skini.addEventListener('pointerup', e => {
    const a = afi, me = e.pointerType === 'mouse' ? 'mouse' : 'touch';
    afi = null;
    if (!a || a.id !== e.pointerId || e.timeStamp - a.stis > TAP_MS || Math.hypot(e.clientX - a.x, e.clientY - a.y) > TAP_PX[me]) return;
    const s = vres(e.clientX, e.clientY, ANOXI_PX[me]);
    if (me === 'mouse') {
      if (pesDenYparxei(s, e.clientX, e.clientY, me)) return;
      if (e.ctrlKey || e.metaKey) anoixe3d(s, e);
      else if (sto3d(s) && e.timeStamp - diplo > DIPLO_KLIK_MS) klik = win.setTimeout(() => { klik = 0; anoixe3d(s, e); }, DIPLO_KLIK_MS);
      return;
    }
    if (s && s === trexon && anoixti() && anoixe3d(s, e)) return;
    krypse();
    if (s && !pesDenYparxei(s, e.clientX, e.clientY, me)) { tonise(s); grapse(s, e.clientX, e.clientY, me); }
  });
  skini.addEventListener('pointercancel', () => { afi = null; });
  doc.addEventListener('pointerdown', e => { if (!skini.contains(e.target)) krypse(); });
  skini.addEventListener('dblclick', e => { diplo = e.timeStamp; akyroseKlik(); });   // έρχεται μετά το δεύτερο pointerup, που έχει ήδη ξεκινήσει την αναμονή
  doc.addEventListener('keydown', e => { if (e.key === 'Escape') akyroseKlik(); if (e.key === 'Escape' && trexon) { e.preventDefault(); kleisto = trexon; krypse(); } });
  let teleftaio = null;   // από πού συνεχίζει το πληκτρολόγιο, και μετά από ζουμ
  skini.addEventListener('keydown', e => {
    if (e.key === 'Enter' && pliktro && (anoixe3d(trexon, e) || pesDenYparxei(trexon, ...simeio, 'pliktro'))) { e.preventDefault(); return; }
    const vima = PLIKTRA[e.key];
    if (!vima || !S.length || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    const r = plaisio(), o = skini.getBoundingClientRect(), k = vb[2] / r.width, se = (x, y) => [vb[0] + (x - r.left) * k, vb[1] + (y - r.top) * k];
    const parathyro = [...se(o.left, o.top), ...se(o.right, o.bottom)], fainontai = S.map(s => [s, simeioMesa(s, parathyro)]).filter(([, p]) => p);
    krypse();
    if (!fainontai.length) return;
    const palio = S.indexOf(teleftaio), seires = fainontai.map(([s]) => S.indexOf(s));
    const i = palio < 0 ? (vima > 0 ? 0 : fainontai.length - 1)
      : vima > 0 ? Math.max(0, seires.findIndex(n => n > palio)) : (n => (n < 0 ? fainontai.length - 1 : n))(seires.findLastIndex(n => n < palio));
    const [s, [x, y]] = fainontai[i];
    teleftaio = s; thesi = null;
    tonise(s);
    pliktro = true;
    grapse(s, r.left + (x - vb[0]) / k, r.top + (y - vb[1]) / k, 'pliktro', `${i + 1} από ${fainontai.length}`);
  });
  skini.addEventListener('blur', () => { if (pliktro) krypse(); });
  // ζουμ, μετακίνηση, νέο μέγεθος: ο προβολέας αλλάζει το style της εικόνας, όποιος κι αν το ζήτησε
  new win.MutationObserver(() => { if (trexon) krypse(); }).observe(img, { attributes: true, attributeFilter: ['style'] });

  return {
    fyllo(svg, sxedio = null) {
      kataskevi = sxedio?.kataskevi ?? null;
      akyroseKlik();
      krypse();
      kleisto = teleftaio = null;
      vb = svg ? viewBoxSvg(rizaSvg(svg) ?? '') : null;
      S = vb ? stoixeiaSvg(svg) : [];
      if (S.length) etoimase();
      skini.setAttribute('aria-label', arxikiEtiketa + (S.length ? PLIKTRA_KEIMENO : '') + (S.some(sto3d) ? PLIKTRO_3D : ''));
    },
  };
}
