// ΦΩΣ-ΑΕΡΑΣ-01 (ADR-0030): «Φωτισμός και αερισμός» ανά χώρο. Ο πίνακας της μελέτης κάθε ακινήτου και η καρτέλα ενός χώρου
// (τιμή, όριο, άρθρο, παραδοχές), ΚΟΙΝΗ με το 3D (fos_aeras_3d.js). Κατάσταση πάντα με σύμβολο ΚΑΙ λέξη ή τιμή, ποτέ μόνο
// χρώμα (WCAG 1.4.1), από το .k-sima του koino.css. Κλικ σε χώρο = οι λεπτομέρειες κάτω από τη γραμμή του (πρότυπο
// «disclosure» του WAI-ARIA: κουμπί με aria-expanded). Στο κινητό κάθε χώρος γίνεται μπλοκ (.stack της σελίδας).
// Χωρίς three.js και χωρίς καθολικά της σελίδας: το έγγραφο το δίνει ο καλών.
import { KATASTASEIS, MELETES, SXIMATA, grammesXorou, katastasiXorou, keimenoTimis, leipounMeletes, plithiKatastaseon, sximataMeDedomena, xoroiAkinitou } from './fos_aeras.js';

export const KEIMENA = Object.freeze({
  titlos: 'Φωτισμός και αερισμός',
  odigia: 'Κλικ σε χώρο: τιμή, όριο και άρθρο για κάθε έλεγχο.',
  xoros: 'Χώρος', synolika: 'Συνολικά', timi: 'Τιμή', orio: 'Όριο', diataxi: 'Διάταξη', paradoxes: 'Παραδοχές', analysi: 'Ανάλυση',
  sistasi: 'σύσταση, δεν επιβάλλεται', epivevaiosi: 'θέλει επιβεβαίωση',
  kanenas: 'Η μελέτη δεν έχει χώρους αυτού του ακινήτου.',
  koinoxristo: 'Κοινόχρηστος χώρος',
  apotyxia: m => `Ο φωτισμός και ο αερισμός δεν φορτώθηκαν: ${m}`,
  leipei: m => `Λείπει η μελέτη ${m === 'fotismos' ? 'φωτισμού' : 'αερισμού'}.`,
  orofos: f => `Όροφος ${f}`,
  ektos: n => `${n} ${n === 1 ? 'χώρος' : 'χώροι'} εκτός ορίου`,
});

const STYL = `.fa-simata{display:flex;flex-wrap:wrap;gap:var(--sp-1) var(--sp-2);margin:0 0 var(--sp-2);padding:0;list-style:none}
.fa-pinakas .fa-xoros{font:inherit;font-weight:var(--fw-semibold);color:var(--ink);background:none;border:0;padding:0;min-height:32px;text-align:start;cursor:pointer}
.fa-pinakas .fa-xoros::before{content:"";display:inline-block;margin-inline-end:var(--sp-2);border:5px solid transparent;border-inline-start-color:currentColor;border-inline-end-width:0}
.fa-pinakas .fa-xoros[aria-expanded="true"]::before{border:5px solid transparent;border-top-color:currentColor;border-bottom-width:0}
.fa-pinakas .fa-xoros:focus-visible{outline:3px solid var(--focus);outline-offset:2px}
.fa-pinakas tbody tr.fa-grammi{cursor:pointer}
.fa-pinakas tr.fa-lept>td,#tbl .stack tr.fa-lept>td{height:auto;padding:var(--sp-2) var(--sp-3);background:var(--panel)}
.stack tr.fa-lept>td::before{content:none}
.fa-pinakas .k-sima{white-space:nowrap}
@media (pointer:coarse){.fa-pinakas .fa-xoros{min-height:var(--touch)}}
.fa-karta{display:flex;flex-direction:column;gap:var(--sp-2);color:var(--ink);font-size:var(--fs-sm)}
.fa-karta p{margin:0}.fa-karta>.k-sima{align-self:flex-start}.fa-karta .fa-mute{color:var(--mute);font-size:var(--fs-xs)}
.fa-elegxos{border-top:1px solid var(--line);padding-top:var(--sp-2);display:flex;flex-direction:column;gap:var(--sp-1)}
.fa-elegxos>.fa-kef{display:flex;flex-wrap:wrap;gap:var(--sp-1) var(--sp-2);align-items:center;font-weight:var(--fw-semibold)}
.fa-elegxos ul{margin:0;padding-inline-start:1.2em}
.fa-elegxos a{color:inherit}
.fa-proeid{margin:0 0 var(--sp-2);padding:var(--sp-2) var(--sp-3);border-radius:var(--r-sm);background:var(--wab);color:var(--wac)}`;

const st = (doc, tag, klasi = '', keimeno = null) => {
  const e = doc.createElement(tag);
  if (klasi) e.className = klasi;
  if (keimeno != null) e.textContent = keimeno;
  return e;
};

/** Το στυλ, μία φορά ανά έγγραφο. */
export function stylFosAera(doc) {
  if (doc.head.querySelector('#fa-styl')) return;
  const s = doc.createElement('style'); s.id = 'fa-styl'; s.textContent = STYL;
  doc.head.append(s);
}

/** Σήμα κατάστασης: σύμβολο (από το CSS) + κείμενο. Με άλλο κείμενο (π.χ. την τιμή) η λέξη μένει στο όνομα και στο title. */
export function simaKatastasis(doc, katastasi, keimeno = null) {
  const k = KATASTASEIS[katastasi], e = st(doc, 'span', `k-sima${k.sima ? ` k-sima--${k.sima}` : ''}`, keimeno ?? k.onoma);
  e.dataset.katastasi = katastasi;
  if (keimeno != null && !keimeno.startsWith(k.onoma)) { e.title = k.onoma; e.setAttribute('role', 'img'); e.setAttribute('aria-label', `${keimeno}, ${k.onoma}`); }
  return e;
}

/** Προειδοποίηση με λέξη (όχι μόνο χρώμα). */
export function proeidopoiisi(doc, keimeno) {
  const p = st(doc, 'p', 'fa-proeid', keimeno); p.setAttribute('role', 'note'); return p;
}

/** Οι λεπτομέρειες ενός χώρου: κάθε έλεγχος με τιμή, όριο, διάταξη, παραδοχές. `kodikoi` = μόνο αυτοί οι έλεγχοι· `orofos` =
 *  το όνομα του ορόφου, όταν το ακίνητο έχει πάνω από έναν. */
export function kartaXorou(doc, x, d, { kodikoi = null, orofos = null } = {}) {
  const r = st(doc, 'div', 'fa-karta');
  if (orofos) r.append(st(doc, 'p', 'fa-orofos', orofos));
  // Και σε κόκκινο ή κίτρινο χώρο: ό,τι δεν ελέγχθηκε γράφεται, δεν το κρύβει η χειρότερη κατάσταση
  for (const m of leipounMeletes(x, kodikoi ?? undefined)) r.append(simaKatastasis(doc, `leipei_${m}`));
  for (const g of grammesXorou(x, d).filter(g => !kodikoi || kodikoi.includes(g.kodikos))) {
    const e = st(doc, 'section', 'fa-elegxos'), kef = st(doc, 'div', 'fa-kef');
    e.dataset.kodikos = g.kodikos;
    kef.append(st(doc, 'span', '', g.onoma), simaKatastasis(doc, g.katastasi, g.lexi));
    e.append(kef);
    if (g.timi !== '—' || g.orio !== '—') e.append(st(doc, 'p', '', [`${KEIMENA.timi}: ${g.timi}`, ...(g.orio !== '—' ? [`${KEIMENA.orio}: ${g.orio}`] : [])].join(' · ')));
    if (g.analysi.length) {
      const ul = st(doc, 'ul'); ul.setAttribute('aria-label', KEIMENA.analysi);
      for (const a of g.analysi) ul.append(st(doc, 'li', '', `${a.onoma}: ${a.timi} (${a.orio})`));
      e.append(ul);
    }
    if (g.simeiosi) e.append(st(doc, 'p', '', g.simeiosi));
    if (g.diataxi) {
      const p = st(doc, 'p', 'fa-mute', `${KEIMENA.diataxi}: `), t = `${g.diataxi.arthro}, ${g.diataxi.pigi}`;
      if (/^https:\/\//.test(g.diataxi.url ?? '')) { const a = st(doc, 'a', '', t); a.href = g.diataxi.url; a.target = '_blank'; a.rel = 'noopener noreferrer'; p.append(a); } else p.append(st(doc, 'span', '', t));
      const s = [g.diataxi.sistasi && KEIMENA.sistasi, g.diataxi.epivevaiosi && KEIMENA.epivevaiosi].filter(Boolean);
      if (s.length) p.append(st(doc, 'span', '', ` (${s.join(' · ')})`));
      e.append(p);
    }
    if (g.paradoxes.length) e.append(st(doc, 'p', 'fa-mute', `${KEIMENA.paradoxes}: ${g.paradoxes.join(' · ')}`));
    r.append(e);
  }
  return r;
}

/** Ο πίνακας των χώρων: μία γραμμή ανά χώρο, μία στήλη ανά έλεγχο· κλικ / Enter ανοίγει τις λεπτομέρειες από κάτω. Σε μεζονέτα
 *  κάθε γραμμή γράφει και τον όροφο: τα ίδια ονόματα υπάρχουν σε δύο επίπεδα. `onomaOrofou` = κωδικός ορόφου → όνομα, ή τίποτα αν δεν το ξέρει. */
export function pinakasXoron(doc, xoroi, d, { onomaOrofou = null } = {}) {
  const pollaEpipeda = new Set(xoroi.map(o => o.x.orofos)).size > 1;
  const stiles = sximataMeDedomena(d).filter(s => s.id !== SXIMATA[0].id);
  const t = st(doc, 'table', 'k-pinakas stack fa-pinakas'); t.dataset.pykn = 'simpagis';
  const th = st(doc, 'tr'), kef = st(doc, 'thead'), soma = st(doc, 'tbody');
  for (const k of [KEIMENA.xoros, KEIMENA.synolika, ...stiles.map(s => s.onoma)]) { const h = st(doc, 'th', '', k); h.scope = 'col'; th.append(h); }
  kef.append(th); t.append(kef, soma);
  xoroi.forEach(({ gid, x }) => {
    const tr = st(doc, 'tr', 'fa-grammi'), g = grammesXorou(x, d); tr.dataset.gid = gid;
    const keli = (etiketa, ...paidia) => { const c = st(doc, 'td'); c.dataset.l = etiketa; c.append(...paidia); tr.append(c); return c; };
    const b = st(doc, 'button', 'fa-xoros', x.onoma); b.type = 'button'; b.setAttribute('aria-expanded', 'false');
    const orofos = pollaEpipeda ? onomaOrofou?.(x.orofos) || KEIMENA.orofos(x.orofos) : null;
    keli(KEIMENA.xoros, b, st(doc, 'span', 'fa-mute', ` ${[keimenoTimis(x.emvado_m2, 'm²'), orofos].filter(Boolean).join(' · ')}`));
    keli(KEIMENA.synolika, simaKatastasis(doc, katastasiXorou(x)));
    for (const s of stiles) {
      const l = g.find(y => s.kodikoi.includes(y.kodikos)), kat = l?.katastasi ?? 'xoris_stoixeia';
      // «Δεν απαιτείται» / «Δεν ελέγχθηκε» με λέξη· οι υπόλοιπες με την τιμή δίπλα στο σύμβολο
      keli(s.onoma, simaKatastasis(doc, kat, !l || l.timi === '—' || kat === 'den_apaiteitai' ? null : l.timi));
    }
    soma.append(tr);
    let lept = null;
    const allaxe = () => {
      if (lept) { lept.remove(); lept = null; } else {
        lept = st(doc, 'tr', 'fa-lept'); const c = st(doc, 'td'); c.colSpan = stiles.length + 2; c.dataset.l = '';
        c.append(kartaXorou(doc, x, d, { orofos })); lept.append(c); tr.after(lept);
      }
      b.setAttribute('aria-expanded', String(!!lept));
    };
    // Όλη η γραμμή πατιέται (μεγάλος στόχος στο κινητό)· με πληκτρολόγιο το κουμπί, που στέλνει το ίδιο κλικ
    tr.addEventListener('click', allaxe);
  });
  return t;
}

/** Το περιεχόμενο της καρτέλας ενός ακινήτου: σύνοψη, προειδοποίηση έκδοσης, πίνακας. */
export function selidaXoron(doc, d, { akinito, gids = [], minima = '', onomaOrofou } = {}) {
  const r = st(doc, 'div', 'fa-selida'), xoroi = xoroiAkinitou(d, akinito, gids);
  if (minima) r.append(proeidopoiisi(doc, minima));
  for (const m of MELETES) if (!d.meletes?.[m]) r.append(st(doc, 'p', 'tnote', KEIMENA.leipei(m)));
  if (!xoroi.length) { r.append(st(doc, 'p', 'tnote', KEIMENA.kanenas)); return r; }
  const ul = st(doc, 'ul', 'fa-simata');
  for (const { katastasi, plithos } of plithiKatastaseon(xoroi.map(o => katastasiXorou(o.x)))) {
    const li = st(doc, 'li'); li.append(simaKatastasis(doc, katastasi, `${KATASTASEIS[katastasi].onoma}: ${plithos}`)); ul.append(li);
  }
  r.append(st(doc, 'p', 'tnote', KEIMENA.odigia), ul, pinakasXoron(doc, xoroi, d, { onomaOrofou }));
  return r;
}

/**
 * Νέα καρτέλα δίπλα στους «Πίνακες» της μελέτης. Το κέλυφος (meleti.html) ξαναγράφει όλο το `tabs` και πιάνει τα κλικ του με
 * τη ΘΕΣΗ του κουμπιού στη δική του λίστα: το κουμπί μας μπαίνει πάντα τελευταίο, ξαναμπαίνει μόνο του όταν λείπει, και το
 * κλικ του δεν φτάνει στο κέλυφος. → συνάρτηση που την αφαιρεί.
 */
export function kartelaFosAera(doc, { tabs, tbl, d = null, sfalma = null, akinito, gids = [], minima = '', onomaOrofou }) {
  if (!tabs || !tbl) return () => {};
  stylFosAera(doc);
  const n = d ? xoroiAkinitou(d, akinito, gids).filter(o => katastasiXorou(o.x) === 'ektos').length : 0;
  const b = st(doc, 'button', '', KEIMENA.titlos); b.type = 'button'; b.id = 'tab-fos-aeras';
  b.setAttribute('role', 'tab'); b.setAttribute('aria-pressed', 'false');
  if (n) { const s = simaKatastasis(doc, 'ektos', String(n)); s.setAttribute('aria-label', KEIMENA.ektos(n)); s.title = KEIMENA.ektos(n); s.style.marginInlineStart = 'var(--sp-2)'; b.append(s); }
  b.addEventListener('click', e => {
    e.stopPropagation();
    for (const x of tabs.children) x.setAttribute('aria-pressed', String(x === b));
    tbl.replaceChildren(d ? selidaXoron(doc, d, { akinito, gids, minima, onomaOrofou }) : st(doc, 'p', 'tnote', KEIMENA.apotyxia(sfalma ?? '')));
  });
  const vale = () => { if (tabs.children.length && b.parentElement !== tabs) tabs.append(b); };
  const P = doc.defaultView?.MutationObserver, ob = P ? new P(vale) : null;
  ob?.observe(tabs, { childList: true });
  vale();
  return () => { ob?.disconnect(); b.remove(); };
}
