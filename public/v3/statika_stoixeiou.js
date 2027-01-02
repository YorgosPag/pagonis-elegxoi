// Στατικά του στοιχείου που πατήθηκε στο 3D (ADR-0041): διατομή, οπλισμός, πόσο κοντά στο όριο, από ποια λύση, και σύνδεσμος στη γραμμή του
// μέλους στη σελίδα «Στατικά». Τα δεδομένα είναι ιδιότητες του IFC: σύνολο PGE_Statika, και PGE_Statika_2, _3… όταν το ίδιο στοιχείο είναι
// περισσότερα μέλη του υπολογισμού. Χωρίς αυτά δεν φαίνεται τίποτα. Εδώ δεν λύνεται και δεν κρίνεται τίποτα: το χρώμα έρχεται έτοιμο.
// Ό,τι φτιάχνει, το φτιάχνει με το έγγραφο που του δίνουν, μόνο με textContent. Κανένα καθολικό.
import { einaiGlobalId } from './syndesmos_stoixeiou.js';

const SYNOLO = /^PGE_Statika(?:_(\d+))?$/;
/** Ίδια με του statika-koina.js (το ελέγχει τεστ): η σελίδα 3D δεν φορτώνει τον έλεγχο του αρχείου των στατικών. */
export const SIMANSI = 'Προμελέτη, προς έλεγχο και υπογραφή από τον στατικό';
/** Katastasi του IFC → λέξη και σήμα, όπως στη σελίδα «Στατικά». */
export const KATASTASEIS = Object.freeze({
  'κόκκινο': Object.freeze({ etiketa: 'Εκτός ορίου', sima: 'sfalma' }),
  'πορτοκαλί': Object.freeze({ etiketa: 'Προσοχή', sima: 'prosoxi' }),
  'πράσινο': Object.freeze({ etiketa: 'Εντάξει', sima: 'ok' }),
  'δεν ελέγχθηκε': Object.freeze({ etiketa: 'Δεν ελέγχθηκε', sima: 'gkri' }),
});
/** Πάνω από αυτό το μέλος είναι κόκκινο ό,τι κι αν γράφει το Katastasi, με μία εξαίρεση (ANOIGMA_PROS_PAXOS). Το 0,005 είναι η στρογγύλευση του στατικού προγράμματος. */
export const ORIO_VATHMOU = 1.005;
/** Ο λόγος ανοίγματος προς πάχος (EN 1992-1-1 §7.4.2) είναι συνθήκη απαλλαγής: πάνω από το όριο θέλει υπολογισμό βέλους, δεν είναι αστοχία.
 *  Το IFC δεν γράφει κωδικό ελέγχου, άρα αναγνωρίζεται από ολόκληρο το κείμενο: με ό,τι άλλο δίπλα του δεν είναι αυτός ο έλεγχος. */
const ANOIGMA_PROS_PAXOS = /^(βέλος: )?άνοιγμα προς πάχος( με \d+([.,]\d+)? εκ\.)?(, δική μας πράξη)?$/;

const keimeno = v => (typeof v === 'string' && v.trim() ? v.trim() : typeof v === 'number' && Number.isFinite(v) ? String(v).replace('.', ',') : null);
function arithmos(v) {
  const n = typeof v === 'number' ? v : typeof v === 'string' && /^\s*\d+([.,]\d+)?\s*$/.test(v) ? Number(v.replace(',', '.')) : NaN;
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/** Η κατάσταση ενός μέλους. Τιμή που λείπει ή δεν είναι γνωστή δεν γίνεται ποτέ πράσινη. */
export function katastasi(p) {
  const v = arithmos(p.Vathmos), k = keimeno(p.Katastasi)?.toLowerCase();
  if (v !== null && v > ORIO_VATHMOU) return k === 'πορτοκαλί' && ANOIGMA_PROS_PAXOS.test(keimeno(p.Elegxos) ?? '') ? k : 'κόκκινο';
  return Object.hasOwn(KATASTASEIS, k ?? '') ? k : 'δεν ελέγχθηκε';
}

/** Από τη χειρότερη στην καλύτερη, όπως στη σελίδα «Στατικά» (το ελέγχει τεστ). */
export const SEIRA = Object.freeze(['κόκκινο', 'πορτοκαλί', 'δεν ελέγχθηκε', 'πράσινο']);

/** Τα μέλη ενός στοιχείου από τα psets του: πρώτα το χειρότερο, και στην ίδια κατάσταση με τη σειρά του IFC. Κενό: το στοιχείο δεν έχει στατικά. */
export function meliStatikon(psets) {
  return Object.entries(psets ?? {}).map(([onoma, p]) => [SYNOLO.exec(onoma), p]).filter(([m, p]) => m && keimeno(p?.Melos))
    .sort(([a], [b]) => Number(a[1] ?? 1) - Number(b[1] ?? 1))
    .map(([, p]) => ({
      mesa: p.Mesa_se_stoixeio === true || p.Mesa_se_stoixeio === 'true',   // λωρίδα του υπολογισμού μέσα στο στοιχείο, χωρίς δικό της
      melos: keimeno(p.Melos), eidos: keimeno(p.Eidos), katastasi: katastasi(p), vathmos: arithmos(p.Vathmos), elegxos: keimeno(p.Elegxos),
      diatomi: keimeno(p.Diatomi_cm), oplismos: (keimeno(p.Oplismos) ?? '').split('|').map(x => x.trim()).filter(Boolean),
      skyrodema: keimeno(p.Skyrodema), xalyvas: keimeno(p.Xalyvas), logos: keimeno(p.Logos), anoixto: keimeno(p.Anoixto_simeio), lysi: keimeno(p.Lysi), ora: keimeno(p.Lysi_ora),
    }))
    .sort((a, b) => SEIRA.indexOf(a.katastasi) - SEIRA.indexOf(b.katastasi));
}

/** Ο σύνδεσμος στη γραμμή του μέλους: με GlobalId ΚΑΙ όνομα, γιατί το ίδιο όνομα υπάρχει σε πολλούς ορόφους. null χωρίς έγκυρο GlobalId. */
export function syndesmosStatikon(ergo, gid, melos) {
  if (!einaiGlobalId(gid)) return null;
  return `/statika.html${ergo ? `?${new URLSearchParams({ ergo })}` : ''}#stoixeio=${encodeURIComponent(gid)}&melos=${encodeURIComponent(melos)}`;
}

const AGNOSTO = 'άγνωστο';
/** «95 % του ορίου · διάτμηση». Χωρίς βαθμό δεν γράφεται ποσοστό. Πάνω από το όριο χωρίς να είναι κόκκινο: μόνο ο λόγος ανοίγματος προς πάχος. */
const orioKeimeno = m => [m.vathmos === null ? null : `${(100 * m.vathmos).toLocaleString('el-GR', { maximumFractionDigits: 1 })} % του ορίου${m.vathmos > ORIO_VATHMOU && m.katastasi !== 'κόκκινο' ? ', θέλει υπολογισμό βέλους' : ''}`, m.elegxos].filter(Boolean).join(' · ') || AGNOSTO;

// ADR-0017: μόνο tokens του koino.css· τα σήματα κατάστασης είναι τα κοινά .k-sima.
const STYL = `.v3-statika{margin:var(--sp-3) 0;padding:var(--sp-2) var(--sp-3);border:1px solid var(--line);border-radius:var(--r-md);color:var(--ink)}
.v3-statika h3{margin:0;font-size:var(--fs-sm);font-weight:var(--fw-semibold)}
.v3-statika p{margin:var(--sp-1) 0}
.v3-statika .v3-statika-simansi{color:var(--mute);font-size:var(--fs-xs)}
.v3-statika-melos+.v3-statika-melos{margin-top:var(--sp-2);padding-top:var(--sp-2);border-top:1px solid var(--line)}
.v3-statika-titlos{display:flex;flex-wrap:wrap;align-items:center;gap:var(--sp-1) var(--sp-2)}
.v3-statika dl{display:grid;grid-template-columns:auto minmax(0,1fr);gap:2px var(--sp-3);margin:0}
.v3-statika dt{color:var(--mute)}
.v3-statika dd{margin:0;white-space:pre-line;overflow-wrap:anywhere}
.v3-statika a{display:inline-flex;align-items:center;min-height:32px;color:var(--ink);text-decoration:underline;text-underline-offset:2px}
.v3-statika a:focus-visible{outline:3px solid var(--focus);outline-offset:1px}
@media(pointer:coarse){.v3-statika a{min-height:var(--touch)}}`;

/** Η ομάδα «Στατικά» ενός στοιχείου, ή null όταν το IFC δεν γράφει στατικά γι' αυτό. */
export function kartaStatikon(doc, psets, { gid, ergo = null }) {
  const meli = meliStatikon(psets);
  if (!meli.length) return null;
  const st = (tag, klasi, t) => { const e = doc.createElement(tag); if (klasi) e.className = klasi; if (t != null) e.textContent = t; return e; };
  const riza = st('section', 'v3-statika');
  riza.setAttribute('aria-label', 'Στατικά');
  const titlos = st('div', 'v3-statika-titlos'), xeirotero = KATASTASEIS[meli[0].katastasi];
  titlos.append(st('h3', null, 'Στατικά'), ...(meli.length > 1 ? [st('span', `k-sima k-sima--${xeirotero.sima}`, xeirotero.etiketa)] : []));   // όλου του στοιχείου = του χειρότερου μέλους
  riza.append(st('style', null, STYL), titlos, st('p', 'v3-statika-simansi', SIMANSI));
  const kokkines = meli.filter(m => m.mesa && m.katastasi === 'κόκκινο').map(m => m.melos);
  if (kokkines.length) {   // πρώτο: το ίδιο το στοιχείο μπορεί να είναι πράσινο
    const p = st('p', 'v3-statika-mesa');
    p.append(st('span', 'k-sima k-sima--sfalma', `Μέσα του ${kokkines.length === 1 ? 'υπάρχει κόκκινη λωρίδα' : 'υπάρχουν κόκκινες λωρίδες'}: ${kokkines.join(', ')}`));
    riza.append(p);
  }
  for (const m of meli) {
    const k = st('div', 'v3-statika-melos'), t = st('p', 'v3-statika-titlos'), dl = st('dl'), K = KATASTASEIS[m.katastasi];
    t.append(st('strong', null, m.melos), ...(m.eidos ? [st('span', null, m.eidos)] : []), st('span', `k-sima k-sima--${K.sima}`, K.etiketa));
    for (const [onoma, timi] of [
      ['Διατομή (εκ.)', m.diatomi ?? AGNOSTO], ['Οπλισμός', m.oplismos.join('\n') || AGNOSTO], ['Όριο', m.vathmos === null && m.elegxos === null && m.logos ? null : orioKeimeno(m)],
      ['Γιατί', m.logos], ['Ανοιχτό σημείο', m.anoixto], ['Υλικά', [m.skyrodema, m.xalyvas].filter(Boolean).join(' · ')], ['Λύση', [m.lysi ?? AGNOSTO, m.ora].filter(Boolean).join(' · ')],
    ]) if (timi) dl.append(st('dt', null, onoma), st('dd', null, timi));
    k.append(t, ...(m.mesa ? [st('p', 'v3-statika-simansi', 'Λωρίδα μέσα σε αυτό το στοιχείο')] : []), dl);
    const href = syndesmosStatikon(ergo, gid, m.melos);
    if (href) { const a = st('a', null, 'Όλοι οι έλεγχοι στα «Στατικά»'); a.href = href; a.setAttribute('aria-label', `Όλοι οι έλεγχοι στα «Στατικά»: ${m.melos}`); k.append(a); }
    riza.append(k);
  }
  return riza;
}
