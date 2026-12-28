// ΣΥΓ-08 («ΣΥΓ-3D — ✅ ΕΓΚΡΙΘΗΚΕ»): τα έγγραφα του στοιχείου (IfcDocumentReference / IfcDocumentInformation) στην
// κάρτα του 3D, όπως τα «Documents» / links της κάρτας στο Autodesk Viewer και στο BIMcollab Zoom.
// Δεδομένα ΜΟΝΟ από την εξαγωγή ΣΥΓ-Δ (pagonis-bim, `dedomena_3d_index.json` → `eggrafa[]`, Κ-099) μέσω του ΚΟΙΝΟΥ
// φορτωτή dedomena3d.js: αρκεί το index (κάθε έγγραφο έχει τα GlobalId του στο `stoixeia`), κανένας όροφος δεν
// φορτώνεται γι' αυτό. Σύνδεσμος γίνεται ΜΟΝΟ μια απόλυτη διεύθυνση http(s) χωρίς στοιχεία χρήστη· ό,τι άλλο (τοπική
// διαδρομή, javascript:, data:, file:) φαίνεται ως απλό κείμενο. Κανένα πλήκτρο (οι σύνδεσμοι είναι ήδη στη σειρά Tab),
// κανένα καθολικό της σελίδας (ΟΡΟΣ του v3): ό,τι φτιάχνει, το φτιάχνει με το document του δοχείου. Χρώματα από τα tokens.
// Στην ίδια θέση της κάρτας, πάνω από τα έγγραφα, μπαίνουν και τα στατικά του στοιχείου όταν τα γράφει το IFC (statika_stoixeiou.js).
import { kartaStatikon } from './statika_stoixeiou.js';

export const MINYMA_XORIS_EGGRAFA = 'δεν υπάρχουν δεδομένα εγγράφων IFC';
const GID = /^[0-9A-Za-z_$]{22}$/;

const keimeno = v => (typeof v === 'string' && v.trim() ? v.trim() : null);

/**
 * Η διεύθυνση ως ασφαλής σύνδεσμος ή null: μόνο απόλυτη `http:` / `https:`, με όνομα διακομιστή, χωρίς χρήστη / κωδικό
 * μέσα στη διεύθυνση και χωρίς χαρακτήρες ελέγχου. Επιστρέφει την κανονική μορφή (URL.href).
 */
export function asfalisSyndesmos(topothesia) {
  const t = keimeno(topothesia);
  if (!t || /[\u0000-\u001f\u007f]/.test(t)) return null;
  let u;
  try { u = new URL(t); } catch { return null; }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
  if (!u.hostname || u.username || u.password) return null;
  return u.href;
}

/** Ένα έγγραφο του index → {kleidi, eidos, onoma, tautotita, perigrafi, topothesia, syndesmos}· τα κενά πεδία της αναφοράς παίρνουν τιμή από το IfcDocumentInformation της. */
export function morfiEggrafou(e) {
  const p = e?.eggrafo && typeof e.eggrafo === 'object' ? e.eggrafo : {};
  const pedio = k => keimeno(e?.[k]) ?? keimeno(p[k]);
  const tautotita = pedio('tautotita'), topothesia = pedio('topothesia');
  return {
    kleidi: String(e?.kleidi ?? ''),
    eidos: e?.eidos === 'IfcDocumentInformation' ? 'IfcDocumentInformation' : 'IfcDocumentReference',
    onoma: pedio('onoma') ?? tautotita ?? String(e?.kleidi ?? 'έγγραφο'),
    tautotita,
    perigrafi: pedio('perigrafi'),
    topothesia,
    syndesmos: asfalisSyndesmos(topothesia),
  };
}

/**
 * Τα έγγραφα ενός GlobalId από το index του ΣΥΓ-Δ, με τη σειρά του index (ήδη ταξινομημένη από την εξαγωγή).
 * kleidiaStoixeiou (προαιρετικά): τα `eggrafa` του στοιχείου από τα δεδομένα ορόφου, αν είναι ήδη φορτωμένα· ενώνονται.
 */
export function eggrafaGid(index, gid, kleidiaStoixeiou = []) {
  if (!GID.test(String(gid ?? '')) || !Array.isArray(index?.eggrafa)) return [];
  const kleidia = new Set((Array.isArray(kleidiaStoixeiou) ? kleidiaStoixeiou : []).map(String));
  const ap = [], eidame = new Set();
  for (const e of index.eggrafa) {
    if (!e || typeof e !== 'object') continue;
    const k = String(e.kleidi ?? '');
    const dikos = (Array.isArray(e.stoixeia) && e.stoixeia.includes(gid)) || (k && kleidia.has(k));
    if (!dikos || eidame.has(k)) continue;
    eidame.add(k);
    ap.push(morfiEggrafou(e));
  }
  return ap;
}

/**
 * Σύνδεση με τον ΚΟΙΝΟ φορτωτή (dedomena3d.js, ή ό,τι έχει index()).
 * → {lista(gid) → {ok: true, eggrafa} | {ok: false, minyma}, katharise()}
 */
export function eggrafaDedomena(dedomena3d) {
  if (!dedomena3d || typeof dedomena3d.index !== 'function') throw new Error('eggrafaDedomena: λείπει ο φορτωτής dedomena3d');
  return {
    async lista(gid, kleidiaStoixeiou = []) {
      let ix = null;
      try { ix = await dedomena3d.index(); } catch { ix = null; }
      if (!ix || !Array.isArray(ix.eggrafa)) return { ok: false, minyma: MINYMA_XORIS_EGGRAFA };
      return { ok: true, eggrafa: eggrafaGid(ix, gid, kleidiaStoixeiou) };
    },
    otanStoixeio: fn => dedomena3d.otanStoixeio?.(fn) ?? (() => {}),
    katharise() { dedomena3d.katharise?.(); },
  };
}

// ADR-0017: μόνο tokens του koino.css, χωρίς εφεδρικά hex. Τίτλος ομάδας = --fs-sm + --fw-semibold, δευτερεύον = --fs-xs.
const STYL = `.v3-eggrafa{margin:var(--sp-3) 0 0;color:var(--ink)}
.v3-eggrafa h3{margin:0 0 var(--sp-1);font-size:var(--fs-sm);font-weight:var(--fw-semibold)}
.v3-eggrafa ul{list-style:none;margin:0;padding:0}
.v3-eggrafa li{padding:var(--sp-1) 0;border-top:1px solid var(--line)}
.v3-eggrafa a{color:var(--ink);text-decoration:underline;text-underline-offset:2px;overflow-wrap:anywhere}
.v3-eggrafa a:hover{background:var(--hover)}
.v3-eggrafa a:focus-visible{outline:3px solid var(--focus);outline-offset:1px}
.v3-eggrafa .v3-eggrafa-onoma{font-weight:var(--fw-semibold)}
.v3-eggrafa-meta,.v3-eggrafa-minyma{color:var(--mute);font-size:var(--fs-xs);overflow-wrap:anywhere}
.v3-eggrafa-minyma{margin:0}
@media(pointer:coarse){.v3-eggrafa a{display:inline-block;min-height:var(--touch);line-height:var(--touch)}}`;

export const KEIMENA_EGGRAFON = Object.freeze({
  titlos: 'Έγγραφα', kanena: 'Το στοιχείο δεν έχει έγγραφα.', fortosi: 'Φόρτωση εγγράφων…', xoris: MINYMA_XORIS_EGGRAFA,
  neaKartela: '(ανοίγει σε νέα καρτέλα)', topiko: 'τοπική διαδρομή· δεν ανοίγει από τη σελίδα', tautotita: 'Αναγνωριστικό',
});

/**
 * Η ενότητα «Έγγραφα» μέσα στο `doxeio` (π.χ. η κάρτα «Ιδιότητες»). pigi = eggrafaDedomena(...) ή ό,τι έχει lista(gid).
 * → {riza, dixe(gid, kleidiaStoixeiou?) → Promise, katharise(), katastrofi()}
 * Μόνο η ΤΕΛΕΥΤΑΙΑ κλήση του dixe γράφει: απάντηση που αργεί για παλιό στοιχείο αγνοείται.
 */
export function eggrafaUI(doxeio, { pigi, keimena = {} } = {}) {
  if (!pigi || typeof pigi.lista !== 'function') throw new Error('eggrafaUI: λείπει η pigi (eggrafaDedomena)');
  const K = { ...KEIMENA_EGGRAFON, ...keimena };
  const egg = doxeio.ownerDocument;
  const el = (tag, cls, txt) => { const e = egg.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const riza = el('section', 'v3-eggrafa');
  const titlos = el('h3', null, K.titlos);
  titlos.id = `v3-eggrafa-${Math.random().toString(36).slice(2, 10)}`;
  riza.setAttribute('aria-labelledby', titlos.id);
  const periexomeno = el('div', 'v3-eggrafa-periexomeno');
  periexomeno.setAttribute('aria-live', 'polite');
  riza.append(el('style', null, STYL), titlos, periexomeno);
  riza.hidden = true;
  doxeio.append(riza);
  let arithmos = 0, statika = null, pause = () => {};
  const xorisStatika = () => { pause(); pause = () => {}; statika?.remove(); statika = null; };
  /** Οι ιδιότητες του στοιχείου έρχονται με τον πίνακα «Ιδιότητες IFC»: τίποτα δεν διαβάζεται δεύτερη φορά. */
  function perimeneStatika(gid) {
    xorisStatika();
    pause = pigi.otanStoixeio?.(x => {
      if (x.gid !== gid) return;
      statika?.remove();
      statika = kartaStatikon(egg, x.stoixeio?.psets, { gid, ergo: new URLSearchParams(egg.defaultView?.location.search).get('ergo') });
      if (statika) doxeio.insertBefore(statika, riza);
    }) ?? (() => {});
  }

  const minyma = t => { periexomeno.replaceChildren(el('p', 'v3-eggrafa-minyma', t)); };
  function grammi(e) {
    const li = el('li');
    li.dataset.kleidi = e.kleidi;
    if (e.syndesmos) {
      const a = el('a', 'v3-eggrafa-onoma', e.onoma);
      a.href = e.syndesmos; a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.title = `${e.syndesmos} ${K.neaKartela}`;
      li.append(a);
    } else li.append(el('span', 'v3-eggrafa-onoma', e.onoma));
    const meta = [];
    if (e.tautotita) meta.push(`${K.tautotita}: ${e.tautotita}`);
    if (e.perigrafi) meta.push(e.perigrafi);
    if (e.topothesia && !e.syndesmos) meta.push(`${e.topothesia} (${K.topiko})`);
    if (meta.length) li.append(el('div', 'v3-eggrafa-meta', meta.join(' · ')));
    return li;
  }

  return {
    riza,
    async dixe(gid, kleidiaStoixeiou = []) {
      const n = ++arithmos;
      perimeneStatika(gid);
      riza.hidden = false;
      titlos.textContent = K.titlos;
      minyma(K.fortosi);
      let r;
      try { r = await pigi.lista(gid, kleidiaStoixeiou); } catch { r = { ok: false, minyma: K.xoris }; }
      if (n !== arithmos) return null;   // ήρθε νεότερη επιλογή στο μεταξύ
      if (!r?.ok) { minyma(r?.minyma || K.xoris); return r; }
      titlos.textContent = `${K.titlos} (${r.eggrafa.length})`;
      if (!r.eggrafa.length) minyma(K.kanena);
      else { const ul = el('ul'); ul.append(...r.eggrafa.map(grammi)); periexomeno.replaceChildren(ul); }
      return r;
    },
    katharise() { arithmos++; xorisStatika(); riza.hidden = true; periexomeno.replaceChildren(); titlos.textContent = K.titlos; },
    katastrofi() { arithmos++; xorisStatika(); riza.remove(); },
  };
}
