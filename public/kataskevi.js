// Η σελίδα «3D Κατασκευής» (3D-ΚΑΤ-01, ADR-0038): ο ΙΔΙΟΣ προβολέας με τη σελίδα ελέγχων, με άλλη ρύθμιση. Κτίριο, όροφος και
// «σκυρόδεμα / καλούπι / και τα δύο» μένουν στη διεύθυνση. Νέο κτίριο = νέος προβολέας στον ίδιο καμβά· τα αρχεία που κατέβηκαν μένουν.
import {
  EMFANISEIS, KALOUPIA, agnostoKtirio, arxikoKtirio, arxikosOrofos, euretirioKtiriou, krataKataskevis, ktiriaModelou, orofoiKataskevis, xromaKataskevis,
} from './kataskevi-koina.js';
import { grammiErgaleion } from './v3/grammi_ergaleion.js';
import { dimiourgia } from './v3/index.js';
import { KATASKEVI } from './v3/selides_3d.js';
import { diavaseSyndesmoStoixeiou } from './v3/syndesmos_stoixeiou.js';
import { omadaEpipedou } from './v3/taxinomisi_epipedon.js';

/** Η οριζόντια τομή ανοιχτή ή όχι, στη μνήμη του browser: ισχύει σε κάθε όροφο και στο επόμενο άνοιγμα. */
export const KLEIDI_TOMIS = 'pagonis.kataskevi.tomi';
export const MINIMATA = Object.freeze({
  xorisKaloupi: 'Δεν έχει ανέβει ακόμη καλούπι για αυτόν τον όροφο.',
  xorisForea: 'Δεν βρέθηκε φέρων οργανισμός αυτού του κτιρίου σε αυτόν τον όροφο.',
  agnostoKtirio: 'Το μοντέλο δεν γράφει σε ποιο κτίριο ανήκει κάθε στοιχείο. Το σκυρόδεμα φαίνεται από όλα τα κτίρια.',
});

/** doc: το έγγραφο με τα στοιχεία της kataskevi.html · idx: το ευρετήριο της βάσης · pigi(id) → {sha, b64} · hash: στοιχείο που ζητά ο σύνδεσμος · allaxe(search): νέα διεύθυνση · mnimi: localStorage. */
export function selidaKataskevis(doc, { idx, pigi, search = '', hash = '', allaxe = () => {}, mnimi = null }) {
  const $ = id => doc.getElementById(id), win = doc.defaultView, q = new URLSearchParams(search);
  const ktiria = ktiriaModelou(idx), lipseis = new Map();
  const fortosi = id => {
    if (!lipseis.has(id)) lipseis.set(id, Promise.resolve(pigi(id)).catch(e => { lipseis.delete(id); throw e; }));
    return lipseis.get(id);
  };
  let ktirio = arxikoKtirio(idx, q.get('ktirio'), q.get('orofos'));
  let deixe = Object.hasOwn(EMFANISEIS, q.get('deixe') ?? '') ? q.get('deixe') : 'ola';
  let v3 = null, orofoi = [], orofos = q.get('orofos'), anazitisi = 0;   // anazitisi: αλλάζει με κάθε επιλογή του χρήστη, και κόβει την αναζήτηση του συνδέσμου

  let tomi = false;   // χωρίς τομή: φαίνεται όλο το ύψος του καλουπιού
  try { tomi = mnimi?.getItem(KLEIDI_TOMIS) === '1'; } catch { /* ιδιωτική περιήγηση */ }

  const xroma = n => { const i = doc.createElement('i'); i.hidden = true; i.style.color = `var(${n})`; doc.body.append(i); const c = win.getComputedStyle(i).color; i.remove(); return c; };
  const xromata = () => ({ fonto: xroma('--paper'), xarti: xroma('--paper'), poche: xroma('--wall'), epilogi: xroma('--pink'), tzami: xroma('--glass'), melani: xroma('--ink'), fantasma: xroma('--mute') });

  const patimeno = (id, timi) => { for (const b of $(id).children) b.setAttribute('aria-pressed', String(b.dataset.timi === timi)); };
  function koumpia(id, lista, trexon, otan) {
    const k = $(id);
    k.hidden = lista.length < 2;
    k.replaceChildren(...lista.map(([timi, etiketa, titlos]) => {
      const b = doc.createElement('button');
      b.type = 'button'; b.className = 'k-seg-epilogi'; b.dataset.timi = timi; b.textContent = etiketa;
      if (titlos) b.title = titlos;
      b.onclick = () => otan(timi);
      return b;
    }));
    patimeno(id, trexon);
  }

  function grapseDiefthynsi() {
    const p = new URLSearchParams(q);
    for (const [k, v] of [['ktirio', ktiria.length > 1 ? ktirio : null], ['orofos', orofos], ['deixe', deixe === 'ola' ? null : deixe]]) if (v == null) p.delete(k); else p.set(k, v);
    allaxe(`?${p}`);
  }
  function simeioma() {
    const o = orofoi.find(x => x.id === orofos), e = EMFANISEIS[deixe], l = [];
    if (e.kaloupi && !o?.kaloupi) l.push(MINIMATA.xorisKaloupi);
    if (e.skyrodema && agnostoKtirio(idx, orofos)) l.push(MINIMATA.agnostoKtirio);
    if (e.skyrodema && v3.oratoiOrofoi().includes(orofos) && !v3.stoixeia(orofos).length) l.push(MINIMATA.xorisForea);
    $('simeioma').textContent = l.join(' ');
    $('simeioma').hidden = !l.length;
  }

  /** Η ορατότητα είναι του προβολέα· κλειστό καλούπι δεν κατεβαίνει. */
  function valeEmfanisi(neo) {
    deixe = neo;
    const e = EMFANISEIS[neo];
    for (const ly of v3.epipedaPouXrisimopoiountai()) v3.oratotita.vale({ ly }, omadaEpipedou(ly) === KALOUPIA ? e.kaloupi : e.skyrodema);
    patimeno('deixe', deixe);
  }
  async function deixeOrofo(id) {
    const trexon = v3;
    orofos = id;
    patimeno('orofos', id);
    grapseDiefthynsi();
    simeioma();
    await trexon.orofos(id, 'one');
    if (trexon === v3) simeioma();
  }

  function stiseProvolea(anoixe = true) {
    v3?.katastrofi();
    const e = euretirioKtiriou(idx, ktirio);
    orofoi = orofoiKataskevis(e);
    orofos = arxikosOrofos(orofoi, orofos);
    deixeStoixeio(null);
    const neos = dimiourgia($('v3'), { euretirio: e, fortosi, selida: KATASKEVI, syndesmos: false, krata: krataKataskevis(idx, ktirio), arxikaEpipeda: {}, orofos, leitourgia: 'one', xromata, xromatismos: 'layer', xromaYlikou: xromaKataskevis, provoli: 'prooptiki' });
    v3 = neos;
    neos.on('katastasi', m => { if (neos === v3) { $('minima').textContent = m || ''; $('minima').hidden = !m; } });
    neos.on('tomi', t => { if (neos === v3) $('tomi').setAttribute('aria-pressed', String(t.orizontia && !!t.ypsos && !t.ypsos.arxiki)); });
    neos.tomi.orizontia(false);
    if (tomi) neos.tomi.orizontia(true);   // από κλειστή: κόβει στο ύψος τομής του ορόφου
    neos.on('fantasma', p => { if (neos === v3 && orofoi.some(o => o.id === String(p?.orofos))) deixeOrofo(String(p.orofos)); });
    neos.on('epilogi', p => { if (neos === v3) deixeStoixeio(p?.stoixeio ?? null); });
    koumpia('orofos', orofoi.map(o => [o.id, o.onoma, o.kaloupi ? 'Έχει καλούπι' : MINIMATA.xorisKaloupi]), orofos, id => { anazitisi++; return deixeOrofo(id); });
    valeEmfanisi(deixe);
    return anoixe ? deixeOrofo(orofos) : null;
  }

  /**
   * Σύνδεσμος προς στοιχείο: πρώτα το κτίριο και ο όροφος της διεύθυνσης, μετά τα υπόλοιπα, έναν όροφο τη φορά, ώσπου να βρεθούν όλα.
   * Αν δεν βρεθεί κανένα, η σελίδα μένει εκεί που άνοιξε και το λέει ο προβολέας.
   */
  async function anoixeSyndesmo(gids) {
    const n = ++anazitisi, arxi = [ktirio, orofos];
    const vale = k => { ktirio = k; patimeno('ktirio', k); orofos = arxi[1]; stiseProvolea(false); };
    const deixeSyndesmo = (pou, id) => pou.syndesmos(hash, { fortose: async () => {}, neosOrofos: () => {}, orofosTou: () => id });
    for (const k of [ktirio, ...ktiria.filter(x => x !== ktirio)]) {
      vale(k);
      const pou = {};   // στοιχείο → ο όροφος όπου βρέθηκε
      for (const id of gids.length ? [orofos, ...orofoi.map(o => o.id).filter(x => x !== orofos)] : []) {
        await deixeOrofo(id);
        if (n !== anazitisi) return;
        for (const g of gids) if (!pou[g] && v3.epilogi.vres(g).length) pou[g] = id;
        if (gids.every(g => pou[g])) break;
      }
      const [id] = Object.values(pou);
      if (!id) continue;
      if (id !== orofos) await deixeOrofo(id);
      if (n === anazitisi) await deixeSyndesmo(v3, id);
      return;
    }
    if (ktirio !== arxi[0]) vale(arxi[0]);
    await deixeOrofo(orofos);
    if (n === anazitisi) await deixeSyndesmo(v3, orofos);
  }

  /** Όνομα και ό,τι γράφει το μοντέλο για το στοιχείο: τεμάχια, διατομή, μήκη. */
  function deixeStoixeio(f) {
    const k = $('stoixeio');
    k.hidden = !f;
    if (!f) { k.replaceChildren(); return; }
    const st = (t, x) => { const e = doc.createElement(t); e.textContent = x; return e; };
    const dl = doc.createElement('dl');
    for (const [o, t] of Object.values(f.idiotites?.psets ?? {}).flatMap(p => Object.entries(p))) dl.append(st('dt', o), st('dd', String(t)));
    k.replaceChildren(st('h2', f.n), ...(f.idiotites?.perigrafi ? [st('p', f.idiotites.perigrafi)] : []), ...(dl.children.length ? [dl] : []));
  }

  koumpia('ktirio', ktiria.map(k => [k, `Κτίριο ${k}`]), ktirio, k => { if (k !== ktirio) { anazitisi++; ktirio = k; patimeno('ktirio', k); stiseProvolea(); } });
  koumpia('deixe', Object.entries(EMFANISEIS).map(([k, e]) => [k, e.etiketa]), deixe, k => { valeEmfanisi(k); deixeOrofo(orofos); });
  $('tomi').onclick = () => {
    tomi = v3.tomi.orizontia();
    try { mnimi?.setItem(KLEIDI_TOMIS, tomi ? '1' : '0'); } catch { /* ιδιωτική περιήγηση */ }
  };
  win.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => v3.thema());
  const gids = diavaseSyndesmoStoixeiou(hash), etoimo = gids ? anoixeSyndesmo(gids) : stiseProvolea();
  grammiErgaleion(doc, { diakoptis: $('ergaleia'), popover: false, paleta: false, mnimi });   // τα εικονίδια των κουμπιών του προβολέα, όπως στη σελίδα ελέγχων
  return { etoimo, get v3() { return v3; } };
}
