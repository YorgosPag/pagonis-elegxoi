// Ο πίνακας «Υλικά» της σελίδας «3D Κατασκευής» (ADR-0038): κτίριο → όροφος → συνεργείο → εργασία. Τα νούμερα έρχονται έτοιμα από τα
// ylika_*.json. Η σελίδα ΔΕΝ αθροίζει: η παραγγελία στρογγυλεύεται ανά γραμμή, άρα άθροισμα παραγγελιών βγαίνει μεγαλύτερο από την
// ανάγκη. Τα σύνολα κτιρίου είναι δικές τους γραμμές (synola). Ό,τι λείπει γράφεται «λείπει» με τον λόγο, ποτέ 0.
import { sha256hex } from './v3/bytes_glb.js';
import { idioKtirio } from './v3/idio_ktirio.js';

export const SXIMA = 'ylika_synergeion/1';
export const KLEIDI_YLIKON = 'ylika_index';
export const SYNOLO = 'synolo';   // όλο το κτίριο: οι έτοιμες γραμμές synola
export const LEIPEI = 'λείπει';

const arithmos = n => n.toLocaleString('el-GR', { maximumFractionDigits: 2 });
const einai = n => typeof n === 'number' && Number.isFinite(n);
export const posotita = g => (einai(g.kathari) && g.katastasi !== 'leipei' ? `${arithmos(g.kathari)} ${g.monada}` : LEIPEI);
/** Τι παραγγέλνεται, στη μονάδα που πουλιέται. '' όταν η γραμμή δεν έχει δική της παραγγελία (π.χ. m² τοίχου: μετρά τη δουλειά). */
export function paraggelia({ paraggelia: p }) {
  if (!p) return '';
  if (!einai(p.posotita)) return LEIPEI;
  return [`${arithmos(p.posotita)} ${p.monada}`, p.syskevasia, einai(p.fyra_pct) && p.fyra_pct > 0 ? `με φύρα ${arithmos(p.fyra_pct)}%` : ''].filter(Boolean).join(', ');
}
/** Γιατί δεν είναι μετρημένη, και ποιος δίνει ό,τι λείπει. '' για μετρημένη γραμμή. */
export function giati(g) {
  if (g.katastasi === 'metrimeni') return '';
  const l = [g.logos || 'Δεν γράφει τον λόγο.', g.to_dinei ? `Το δίνει: ${g.to_dinei}.` : ''].filter(Boolean).join(' ');
  return g.katastasi === 'endeiktiki' ? `Ενδεικτικό. ${l}` : l;
}

/** Οι όροφοι ενός κτιρίου που έχουν αρχείο [{ id, onoma, id3d, arxeio, sha256 }]· όσοι δεν είναι στο 3D (αυλή, χωρίς όροφο) στο τέλος. */
export function orofoiYlikon(index, ktirio) {
  const l = Object.entries(index.orofoi).flatMap(([id, o]) => index.arxeia.filter(a => a.orofos === id && idioKtirio(a.ktirio, ktirio)).map(a => ({ id, onoma: o.onoma, id3d: o.id3d ?? null, arxeio: a.arxeio, sha256: a.sha256 })));
  const seira = o => (o.id3d === null ? 1e9 : o.id3d === 'st' ? 1e8 : Number(o.id3d));
  return l.sort((a, b) => seira(a) - seira(b));
}
export const ktiriaYlikon = index => Object.entries(index.ktiria).filter(([k]) => orofoiYlikon(index, k).length || (index.synola ?? []).some(g => idioKtirio(g.ktirio, k))).map(([id, onoma]) => ({ id, onoma }));

/** Οι εκδοχές που έχουν οι γραμμές, π.χ. ['lataki', 'metallika']. */
export const ekdoxesYlikon = grammes => [...new Set(grammes.map(g => g.ekdoxi).filter(Boolean))];
/** Μία εκδοχή κάθε φορά: η ζητούμενη αν υπάρχει, αλλιώς η πρώτη. Γραμμές χωρίς εκδοχή φαίνονται πάντα. */
export function miasEkdoxis(grammes, zitoumeni) {
  const l = ekdoxesYlikon(grammes), ekdoxi = l.includes(zitoumeni) ? zitoumeni : l[0] ?? null;
  return { ekdoxi, grammes: grammes.filter(g => !g.ekdoxi || g.ekdoxi === ekdoxi) };
}

/** Γραμμές → [{ id, onoma, simeiosi, ergasies: [{ id, onoma, grammes }] }], με τη σειρά του ευρετηρίου. Άγνωστο id δεν χάνεται: γράφεται όπως είναι. */
export function omades(index, grammes) {
  const seira = (gnosta, ids) => [...gnosta.filter(x => ids.includes(x.id)), ...[...new Set(ids)].filter(id => !gnosta.some(x => x.id === id)).map(id => ({ id, onoma: id }))];
  const synergeia = [...(index.synergeia ?? [])].sort((a, b) => (a.seira ?? 1e9) - (b.seira ?? 1e9));
  return seira(synergeia, grammes.map(g => g.synergeio)).map(s => {
    const dikes = grammes.filter(g => g.synergeio === s.id);
    return { id: s.id, onoma: s.onoma, simeiosi: s.simeiosi ?? '', ergasies: seira(s.ergasies ?? [], dikes.map(g => g.ergasia)).map(e => ({ id: e.id, onoma: e.onoma, grammes: dikes.filter(g => g.ergasia === e.id) })) };
  });
}

/** Αρχεία μοντέλου που άλλαξαν από τότε που μετρήθηκαν τα υλικά (ίδιο όνομα, άλλο sha256). */
export const allaksanMontela = (index, idx) => (index.montela ?? []).filter(m => (idx?.pigi?.ktiria ?? []).some(k => k.arxeio === m.arxeio && k.sha256 !== m.sha256)).map(m => m.arxeio);

/** pigi(κλειδί) → { sha, json } της βάσης. Το κείμενο ελέγχεται με το sha που περιμένει το ευρετήριο. */
export async function diavase(pigi, kleidi, sha256) {
  const { sha, json } = await pigi(kleidi);
  if (sha !== sha256 || await sha256hex(new TextEncoder().encode(json)) !== sha256) throw new Error('Τα υλικά άλλαξαν στο μεταξύ. Δοκίμασε ανανέωση.');
  const d = JSON.parse(json);
  if (d.sxima !== SXIMA) throw new Error(`Άγνωστη μορφή υλικών: ${d.sxima}`);
  return d;
}

/**
 * Στήνει τον πίνακα μέσα στο `riza`. r: { idx, pigi, ekdoxi() → η στήριξη της σελίδας, ekdoxes: id → ετικέτα, allaxeEkdoxi(id),
 * deixe3d(γραμμή, όροφος) → { vrethikan, ola }, syndesmos(gids) → διεύθυνση του κανονικού 3D ή null, allagi(κατάσταση) }.
 * → { pigaine(κτίριο, όροφος του 3D ή SYNOLO), enimerose() }.
 */
export function panelYlikon(riza, r) {
  const doc = riza.ownerDocument, s = { ktirio: null, orofos: SYNOLO, synergeio: r.synergeio ?? '', ergasia: '' }, arxeia = new Map();
  let index = null, seira = 0, thelei = null, palia = '';   // palia: τα υλικά μετρήθηκαν σε άλλη έκδοση του μοντέλου· μένει ορατό
  const el = (tag, idiotites = {}, ...paidia) => { const e = Object.assign(doc.createElement(tag), idiotites); e.append(...paidia.filter(x => x != null && x !== '')); return e; };
  const fere = (kleidi, sha) => {
    if (!arxeia.has(kleidi)) arxeia.set(kleidi, diavase(r.pigi, kleidi, sha).catch(e => { arxeia.delete(kleidi); throw e; }));
    return arxeia.get(kleidi);
  };

  const epilogeas = (id, etiketa, otan) => { const e = el('select', { id: `yl-${id}`, className: 'k-pedio', onchange: () => otan(e.value) }); return { e, kouti: el('label', { htmlFor: e.id }, etiketa, e) }; };
  const vale = ({ e, kouti }, lista, timi) => { e.replaceChildren(...lista.map(([v, t]) => el('option', { value: v, textContent: t }))); e.value = timi; kouti.hidden = lista.length < 2; };
  const P = {
    ktirio: epilogeas('ktirio', 'Κτίριο', v => { s.ktirio = v; s.orofos = orofoiYlikon(index, v)[0]?.id ?? SYNOLO; enimerose(); }),
    orofos: epilogeas('orofos', 'Όροφος', v => { s.orofos = v; enimerose(); }),
    synergeio: epilogeas('synergeio', 'Συνεργείο', v => { s.synergeio = v; s.ergasia = ''; enimerose(); }),
    ergasia: epilogeas('ergasia', 'Εργασία', v => { s.ergasia = v; enimerose(); }),
    ekdoxi: epilogeas('ekdoxi', 'Στήριξη', v => { r.allaxeEkdoxi(v); enimerose(); }),
  };
  const minima = el('p', { className: 'yl-minima' }), soma = el('div', { className: 'yl-soma' });
  minima.setAttribute('role', 'status');
  riza.replaceChildren(el('div', { className: 'yl-filtra' }, ...Object.values(P).map(p => p.kouti)), minima, soma);
  const pes = (t, syndesmos = null) => { minima.replaceChildren(...[[palia, t].filter(Boolean).join(' '), syndesmos && el('a', { href: syndesmos, textContent: 'Δες τα στο κανονικό 3D' })].filter(Boolean)); minima.hidden = !minima.textContent; };

  async function deixe(g, koumpi) {
    const gids = [...new Set((g.stoixeia ?? []).flatMap(x => x.g))], n = seira;
    koumpi.disabled = true;
    try {
      const a = await r.deixe3d(g, index.orofoi[g.orofos]?.id3d ?? null);
      if (n !== seira || !a) return;
      if (a.vrethikan === a.ola) pes('');
      else pes(a.vrethikan ? `Στο 3D φαίνονται ${a.vrethikan} από ${a.ola} στοιχεία της γραμμής. ` : 'Αυτά τα στοιχεία δεν είναι στην «3D Κατασκευής», που δείχνει σκυρόδεμα και καλούπια. ', r.syndesmos(gids));
    } catch (e) { console.error(e); if (n === seira) pes(`Δεν φορτώθηκαν τα στοιχεία: ${e.message}`); } finally { koumpi.disabled = false; }
  }

  function grammi(g) {
    const logos = giati(g), metrisi = [g.kanonas, g.pigi && `Πηγή: ${g.pigi}.`, ...[...new Set([...(g.paradoxes ?? []), ...(g.paraggelia?.paradoxes ?? [])])].map(p => { const x = index.paradoxes?.[p]; return x ? `Παραδοχή: ${x.perigrafi}, ${einai(x.timi) ? arithmos(x.timi) : x.timi ?? LEIPEI} ${x.monada ?? ''}${x.pigi ? ` (${x.pigi})` : ''}.` : `Παραδοχή: ${p}.`; })].filter(Boolean);
    const koumpi = (g.stoixeia ?? []).some(x => x.g?.length) ? el('button', { type: 'button', className: 'k-btn k-btn--pykno', textContent: 'Στο 3D', ariaLabel: `Δείξε στο 3D: ${g.onoma}` }) : null;
    if (koumpi) koumpi.onclick = () => deixe(g, koumpi);
    const keli = (t, extra = null) => el('td', {}, t === LEIPEI ? el('span', { className: 'k-sima k-sima--prosoxi', textContent: LEIPEI }) : t, extra);
    const tr = el('tr', {}, el('td', {}, el('strong', { textContent: [g.onoma, g.diastasi].filter(Boolean).join(', ') }),
      g.ekdoxi ? el('small', { textContent: r.ekdoxes[g.ekdoxi] ?? g.ekdoxi }) : null,
      g.xrisi === 'epanaxrisimopoieitai' ? el('small', { textContent: 'Ξαναχρησιμοποιείται' }) : null,
      logos ? el('small', { textContent: logos }) : null,
      metrisi.length ? el('details', {}, el('summary', { textContent: 'Πώς μετρήθηκε' }), ...metrisi.map(t => el('p', { textContent: t }))) : null),
    keli(posotita(g)), keli(paraggelia(g)), el('td', {}, koumpi));
    tr.dataset.grammi = g.id;
    return tr;
  }

  /** Τα φίλτρα μένουν στη ζητούμενη τιμή όσο υπάρχει στις γραμμές, αλλιώς «όλα». */
  function deixeGrammes(oles) {
    const { ekdoxi, grammes } = miasEkdoxis(oles, r.ekdoxi()), ola = omades(index, grammes);
    const synergeia = ola.filter(x => !s.synergeio || x.id === s.synergeio), energa = synergeia.length ? synergeia : ola;
    vale(P.ekdoxi, ekdoxesYlikon(oles).map(k => [k, r.ekdoxes[k] ?? k]), ekdoxi);
    vale(P.synergeio, [['', 'Όλα'], ...ola.map(x => [x.id, x.onoma])], synergeia.length ? s.synergeio : '');
    const ergasies = s.synergeio && synergeia.length ? energa[0].ergasies : [];
    const ergasia = ergasies.some(e => e.id === s.ergasia) ? s.ergasia : '';
    vale(P.ergasia, ergasies.length ? [['', 'Όλες'], ...ergasies.map(e => [e.id, e.onoma])] : [], ergasia);
    soma.replaceChildren(...energa.flatMap(x => [el('h3', { textContent: x.onoma }), x.simeiosi ? el('p', { textContent: x.simeiosi }) : null,
      ...x.ergasies.filter(e => !ergasia || e.id === ergasia).map(e => {
        const t = el('table', { className: 'k-pinakas' }, el('caption', { textContent: e.onoma }),
          el('thead', {}, el('tr', {}, ...['Υλικό', 'Ποσότητα', 'Παραγγελία', ''].map(k => el('th', { scope: 'col', textContent: k })))), el('tbody', {}, ...e.grammes.map(grammi)));
        return t;
      })]).filter(Boolean));
    if (!grammes.length) soma.replaceChildren(el('p', { textContent: 'Δεν έχουν μετρηθεί ακόμη υλικά εδώ.' }));
  }

  async function enimerose() {
    const n = ++seira;
    try {
      index ??= await fere(KLEIDI_YLIKON, r.idx.ylika.sha256);
      if (n !== seira) return;
      const ktiria = ktiriaYlikon(index);
      if (thelei) {
        const k = ktiria.find(x => idioKtirio(x.id, thelei.ktirio ?? ''));
        if (k) { s.ktirio = k.id; s.orofos = orofoiYlikon(index, k.id).find(o => o.id3d === thelei.orofos)?.id ?? (thelei.orofos === SYNOLO ? SYNOLO : null); }
        thelei = null;
      }
      s.ktirio ??= ktiria[0]?.id ?? null;
      const orofoi = orofoiYlikon(index, s.ktirio), o = orofoi.find(x => x.id === s.orofos);
      vale(P.ktirio, ktiria.map(k => [k.id, k.onoma]), s.ktirio);
      vale(P.orofos, [[SYNOLO, 'Όλο το κτίριο'], ...orofoi.map(x => [x.id, x.onoma])], s.orofos ?? '');
      r.allagi({ ...s });
      const allaksan = allaksanMontela(index, r.idx);
      palia = allaksan.length ? `Τα υλικά μετρήθηκαν σε άλλη έκδοση του μοντέλου (${allaksan.join(', ')}).` : '';
      pes('');
      if (!o) { deixeGrammes(s.orofos === SYNOLO ? (index.synola ?? []).filter(g => idioKtirio(g.ktirio, s.ktirio)) : []); return; }
      const kleidi = o.arxeio.replace(/\.json$/, '');
      if (!arxeia.has(kleidi)) soma.replaceChildren(el('p', { textContent: 'Φορτώνει…' }));
      const { grammes } = await fere(kleidi, o.sha256);
      if (n === seira) deixeGrammes(grammes);
    } catch (e) {
      console.error(e);
      if (n !== seira) return;
      soma.replaceChildren();
      pes(`Τα υλικά δεν φορτώθηκαν: ${e.message}`);
    }
  }
  return { enimerose, pigaine(ktirio, orofos) { thelei = { ktirio, orofos }; return enimerose(); } };
}
