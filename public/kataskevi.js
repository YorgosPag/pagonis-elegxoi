// Η σελίδα «3D Κατασκευής» (3D-ΚΑΤ-01, ADR-0038): ο ΙΔΙΟΣ προβολέας με τη σελίδα ελέγχων, με άλλη ρύθμιση. Κτίριο, όροφος και
// «σκυρόδεμα / καλούπι / και τα δύο» μένουν στη διεύθυνση. Νέο κτίριο = νέος προβολέας στον ίδιο καμβά· τα αρχεία που κατέβηκαν μένουν.
import {
  EMFANISEIS, KALOUPIA, OLA, agnostoKtirio, arxikoKtirio, arxikosOrofos, euretirioKtiriou, koutiKtiriou, krataKaiMetra, krataKataskevis, ktiriaModelou, mikraEpipeda, orofoiKataskevis, xromaKataskevis,
} from './kataskevi-koina.js';
import { grammiErgaleion } from './v3/grammi_ergaleion.js';
import { dimiourgia } from './v3/index.js';
import { gidLista } from './v3/logiki.js';
import { rythmistisYpsous } from './v3/rythmistis_ypsous.js';
import { KATASKEVI } from './v3/selides_3d.js';
import { kartaStatikon } from './v3/statika_stoixeiou.js';
import { diavaseSyndesmoStoixeiou } from './v3/syndesmos_stoixeiou.js';
import { omadaEpipedou } from './v3/taxinomisi_epipedon.js';

/** Η οριζόντια τομή ανοιχτή ή όχι, στη μνήμη του browser: ισχύει σε κάθε όροφο και στο επόμενο άνοιγμα. */
export const KLEIDI_TOMIS = 'pagonis.kataskevi.tomi';
export const MINIMATA = Object.freeze({
  xorisKaloupi: 'Δεν έχει ανέβει ακόμη καλούπι για αυτόν τον όροφο.',
  xorisForea: 'Δεν βρέθηκε φέρων οργανισμός αυτού του κτιρίου σε αυτόν τον όροφο.',
  olaMazi: 'Όλοι οι όροφοι μαζί, για εικόνα. Στο εργοτάξιο καλουπώνεται ένας όροφος τη φορά.',
  xorisKaloupiOrofoi: 'Χωρίς καλούπι ακόμη:',
  agnostoKtirio: 'Το μοντέλο δεν γράφει σε ποιο κτίριο ανήκει κάθε στοιχείο. Το σκυρόδεμα φαίνεται από όλα τα κτίρια.',
});

/** doc: το έγγραφο με τα στοιχεία της kataskevi.html · idx: το ευρετήριο της βάσης · pigi(id) → {sha, b64} · hash: στοιχείο που ζητά ο σύνδεσμος · allaxe(search): νέα διεύθυνση · mnimi: localStorage. */
export function selidaKataskevis(doc, { idx, pigi, search = '', hash = '', allaxe = () => {}, mnimi = null, dedomena = null }) {
  const $ = id => doc.getElementById(id), win = doc.defaultView, q = new URLSearchParams(search);
  const ktiria = ktiriaModelou(idx), lipseis = new Map();
  const fortosi = id => {
    if (!lipseis.has(id)) lipseis.set(id, Promise.resolve(pigi(id)).catch(e => { lipseis.delete(id); throw e; }));
    return lipseis.get(id);
  };
  let ktirio = arxikoKtirio(idx, q.get('ktirio'), q.get('orofos'));
  let deixe = Object.hasOwn(EMFANISEIS, q.get('deixe') ?? '') ? q.get('deixe') : 'ola';
  let ktirioProvolea = null, euretirio = null, kadro = null, seira = 0, lathos = null, fainontai = [];   // kadro: ο όροφος όπου εστίασε η κάμερα· fainontai: όσοι έχουν έρθει στο «Όλο το κτίριο»
  let kartes = 0;   // κάθε κάρτα στοιχείου· απάντηση που άργησε δεν μπαίνει σε άλλη
  let v3 = null, orofoi = [], orofos = q.get('orofos'), anazitisi = 0;   // anazitisi: αλλάζει με κάθε επιλογή του χρήστη, και κόβει την αναζήτηση του συνδέσμου

  let tomi = false;   // χωρίς τομή: φαίνεται όλο το ύψος του καλουπιού
  try { tomi = mnimi?.getItem(KLEIDI_TOMIS) === '1'; } catch { /* ιδιωτική περιήγηση */ }

  const xroma = n => { const i = doc.createElement('i'); i.hidden = true; i.style.color = `var(${n})`; doc.body.append(i); const c = win.getComputedStyle(i).color; i.remove(); return c; };
  const xromata = () => ({ fonto: xroma('--paper'), xarti: xroma('--paper'), poche: xroma('--wall'), epilogi: xroma('--pink'), tzami: xroma('--glass'), melani: xroma('--ink'), fantasma: xroma('--mute') });

  const ypsos = rythmistisYpsous($('ypsos'), () => v3.tomi);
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
  /** Τι λείπει από τον όροφο· καλείται μόνο αφού φορτωθεί. */
  function simeioma() {
    const ola = orofos === OLA, o = orofoi.filter(x => ola || x.id === orofos), e = EMFANISEIS[deixe], l = ola ? [MINIMATA.olaMazi] : [], xoris = o.filter(x => !x.kaloupi);
    if (e.kaloupi && xoris.length) l.push(ola ? `${MINIMATA.xorisKaloupiOrofoi} ${xoris.map(x => x.onoma).join(', ')}.` : MINIMATA.xorisKaloupi);
    if (e.skyrodema && o.some(x => agnostoKtirio(idx, x.id))) l.push(MINIMATA.agnostoKtirio);
    if (e.skyrodema && !lathos && !o.some(x => v3.stoixeia(x.id).length)) l.push(MINIMATA.xorisForea);
    $('simeioma').textContent = l.join(' ');
    $('simeioma').hidden = !l.length;
  }
  const minima = t => { $('minima').textContent = t; $('minima').hidden = !t; };

  /** Η ορατότητα είναι του προβολέα· κλειστό καλούπι δεν κατεβαίνει. */
  function valeEmfanisi(neo) {
    deixe = neo;
    const e = EMFANISEIS[neo];
    for (const ly of v3.epipedaPouXrisimopoiountai()) v3.oratotita.vale({ ly }, omadaEpipedou(ly) === KALOUPIA ? e.kaloupi : e.skyrodema);
    patimeno('deixe', deixe);
  }
  /** Ζητούμενο κτίριο: νέο ευρετήριο και νέα κουμπιά ορόφων αμέσως, πριν κατέβει κάτι. */
  function valeKtirio(k, zitoumenos = orofos) {
    ktirio = k;
    euretirio = euretirioKtiriou(idx, k);
    orofoi = orofoiKataskevis(euretirio);
    orofos = arxikosOrofos(orofoi, zitoumenos);
    patimeno('ktirio', k);
    koumpia('orofos', [...(orofoi.length > 1 ? [[OLA, 'Όλο το κτίριο', MINIMATA.olaMazi]] : []), ...orofoi.map(o => [o.id, o.onoma, o.kaloupi ? 'Έχει καλούπι' : MINIMATA.xorisKaloupi])], orofos, id => { anazitisi++; return ananeose(id); });
  }

  /** Νέος προβολέας για το ζητούμενο κτίριο, με τη γωνία θέασης του προηγούμενου. */
  function stiseProvolea() {
    const k = v3?.kamera.katastasi();
    v3?.katastrofi();
    deixeStoixeio(null);
    const neos = dimiourgia($('v3'), {
      euretirio, fortosi, selida: KATASKEVI, syndesmos: false, krata: krataKaiMetra(euretirio, krataKataskevis(idx, ktirio)), arxikaEpipeda: {}, orofos: orofos === OLA ? orofoi[0].id : orofos, leitourgia: 'one',
      elafria_epipeda: mikraEpipeda(euretirio), tomiArxiki: 'oratoi', xromata, xromatismos: 'layer', xromaYlikou: xromaKataskevis, provoli: k?.provoli ?? 'prooptiki', arxikiKateythynsi: k?.kateythynsi.map(x => -x),
    });
    v3 = neos;
    fainontai = [];
    kadro = null;
    ktirioProvolea = ktirio;
    neos.on('sfalma', e => { if (neos === v3) lathos = e; });
    neos.on('tomi', t => { if (neos === v3) $('tomi').setAttribute('aria-pressed', String(ypsos.enimerose(t))); });
    neos.tomi.orizontia(false);
    if (tomi) neos.tomi.orizontia(true);   // από κλειστή: κόβει στο ύψος τομής του ορόφου
    neos.on('fantasma', p => { if (neos === v3 && orofoi.some(o => o.id === String(p?.orofos))) { anazitisi++; ananeose(String(p.orofos)); } });
    neos.on('epilogi', p => { if (neos === v3) deixeStoixeio(p?.stoixeio ?? null, p?.orofos); });
    valeEmfanisi(deixe);
  }

  /** Η τωρινή εικόνα πάνω από τον καμβά, όσο ο νέος προβολέας διαβάζει τον πρώτο του όροφο. */
  function kratiseEikona() {
    $('palia')?.remove();
    const i = doc.createElement('img');
    i.id = 'palia'; i.alt = ''; i.src = v3.stigmiotypo();
    $('v3').after(i);
  }

  /**
   * Δείχνει το ζητούμενο κτίριο και όροφο. Ό,τι φαίνεται μένει ώσπου να φορτωθεί το νέο· αν στο μεταξύ ζητηθεί άλλο, αυτή η κλήση
   * σταματά και συνεχίζει η νεότερη. Η κάμερα εστιάζει μόνο σε νέο όροφο ή κτίριο, με την ίδια γωνία.
   */
  async function ananeose(id = orofos) {
    const n = ++seira, palio = () => n !== seira;
    orofos = id;
    lathos = null;
    patimeno('orofos', id);
    grapseDiefthynsi();
    $('simeioma').hidden = true;
    if (id === OLA) return ananeoseOla(palio);
    minima(`Φορτώνει: ${orofoi.find(o => o.id === id)?.onoma ?? id}…`);
    if (!v3 || ktirioProvolea !== ktirio) {
      if (v3) {
        await katevase(id);
        if (palio()) return;
        kratiseEikona();
      }
      stiseProvolea();
      kadro = id;   // ο νέος προβολέας εστιάζει μόνος του
      await v3.orofos(id, 'one');
    } else {
      const trexon = v3;
      try { await trexon.proetoimase(id); } catch (e) { if (!palio()) lathos = e; }
      if (palio()) return;
      if (!lathos) { trexon.mazi([]); fainontai = []; await trexon.orofos(id, 'one'); }
      if (!palio() && !lathos && kadro !== id) { kadro = id; trexon.kamera.estiasi(); }
    }
    if (!palio()) telos(lathos ? `Ο όροφος δεν φορτώθηκε: ${lathos.message}` : '');
  }
  function telos(keimeno) {
    $('palia')?.remove();
    if (lathos) console.error(lathos);
    minima(keimeno);
    simeioma();
  }
  /** Τα αρχεία ενός ορόφου στη μνήμη, πριν στηθεί νέος προβολέας. Το λάθος το λέει ο προβολέας, όταν τα ξαναζητήσει. */
  function katevase(id) {
    const paketa = EMFANISEIS[deixe].kaloupi ? euretirio.synoda.filter(s => s.me.map(String).includes(id)).map(s => String(s.paketo)) : [];
    return Promise.all([id, ...paketa].map(fortosi)).catch(() => {});
  }

  /** Όλο το κτίριο: ένας ένας από κάτω προς τα πάνω, και καθένας φαίνεται μόλις έρθει. Όποιος δεν φορτωθεί γράφεται, οι άλλοι συνεχίζουν. */
  async function ananeoseOla(palio) {
    const lista = orofoi, lathi = [];
    for (const [i, { id }] of lista.entries()) {
      minima(`Φορτώνει: ${i + 1} από ${lista.length}`);
      if (ktirioProvolea !== ktirio) {
        if (v3) { await katevase(id); if (palio()) return; kratiseEikona(); }
        stiseProvolea();
      }
      const trexon = v3;
      try { await trexon.proetoimase(id); } catch (e) { if (!palio()) { lathos = e; lathi.push(id); } }
      if (palio()) return;
      if (lathi.includes(id)) continue;
      if (!fainontai.includes(id)) {
        fainontai.push(id);
        trexon.mazi(fainontai);
        await trexon.orofos(fainontai[0], 'one');
        if (palio()) return;
      }
      if (kadro !== OLA) { trexon.kamera.estiasi({ kouti: koutiKtiriou(euretirio), amesa: kadro === null }); kadro = OLA; }
      $('palia')?.remove();
    }
    if (fainontai.length) await v3.orofos(fainontai[0], 'one');   // τομή και κάδρο με όλα μέσα
    if (!palio()) telos(lathi.length ? `Δεν φορτώθηκαν: ${lista.filter(o => lathi.includes(o.id)).map(o => o.onoma).join(', ')}` : '');
  }

  /**
   * Σύνδεσμος προς στοιχείο: πρώτα το κτίριο και ο όροφος της διεύθυνσης, μετά τα υπόλοιπα, έναν όροφο τη φορά, ώσπου να βρεθούν όλα.
   * Αν δεν βρεθεί κανένα, η σελίδα μένει εκεί που άνοιξε και το λέει ο προβολέας.
   */
  async function anoixeSyndesmo(gids) {
    const n = ++anazitisi, arxi = [ktirio, orofos];
    const vale = k => valeKtirio(k, arxi[1]);
    const deixeSyndesmo = (pou, id) => pou.syndesmos(hash, { fortose: async () => {}, neosOrofos: () => {}, orofosTou: () => (id === OLA ? fainontai[0] : id) });
    for (const k of [ktirio, ...ktiria.filter(x => x !== ktirio)]) {
      vale(k);
      const pou = {};   // στοιχείο → ο όροφος όπου βρέθηκε
      for (const id of !gids.length ? [] : orofos === OLA ? [OLA] : [orofos, ...orofoi.map(o => o.id).filter(x => x !== orofos)]) {
        await ananeose(id);
        if (n !== anazitisi) return;
        for (const g of gids) if (!pou[g] && v3.epilogi.vres(g).length) pou[g] = id;
        if (gids.every(g => pou[g])) break;
      }
      const [id] = Object.values(pou);
      if (!id) continue;
      if (id !== orofos) await ananeose(id);
      if (n === anazitisi) await deixeSyndesmo(v3, id);
      return;
    }
    if (ktirio !== arxi[0]) vale(arxi[0]);
    await ananeose(orofos);
    if (n === anazitisi) await deixeSyndesmo(v3, orofos);
  }

  /** Όνομα και ό,τι γράφει το μοντέλο για το στοιχείο: τεμάχια, διατομή, μήκη. */
  function deixeStoixeio(f, pou = null) {
    const k = $('stoixeio'), n = ++kartes;
    k.hidden = !f;
    if (!f) { k.replaceChildren(); return; }
    const st = (t, x) => { const e = doc.createElement(t); e.textContent = x; return e; };
    const dl = doc.createElement('dl');
    for (const [o, t] of Object.values(f.idiotites?.psets ?? {}).flatMap(p => Object.entries(p))) dl.append(st('dt', o), st('dd', String(t)));
    k.replaceChildren(st('h2', f.n), ...(f.idiotites?.perigrafi ? [st('p', f.idiotites.perigrafi)] : []), ...(dl.children.length ? [dl] : []));
    if (!f.idiotites) statikaStoixeiou(f, pou).then(s => { if (s && n === kartes) k.append(s); }).catch(e => console.warn('στατικά στοιχείου:', e));
  }
  /** Η ομάδα «Στατικά» από τις ιδιότητες του IFC· ο όροφος κατεβαίνει στο πρώτο κλικ. Χωρίς δεδομένα ή χωρίς στατικά: null. */
  async function statikaStoixeiou(f, pou) {
    const d = pou == null ? null : await dedomena?.orofos(pou);
    for (const gid of gidLista(f.gid)) {
      const s = kartaStatikon(doc, d?.stoixeia[gid]?.psets, { gid, ergo: q.get('ergo') });
      if (s) return s;
    }
    return null;
  }

  koumpia('ktirio', ktiria.map(k => [k, `Κτίριο ${k}`]), ktirio, k => { if (k !== ktirio) { anazitisi++; valeKtirio(k); ananeose(); } });
  valeKtirio(ktirio);
  koumpia('deixe', Object.entries(EMFANISEIS).map(([k, e]) => [k, e.etiketa]), deixe, k => { valeEmfanisi(k); ananeose(); });
  $('tomi').onclick = () => {
    tomi = v3.tomi.orizontia();
    try { mnimi?.setItem(KLEIDI_TOMIS, tomi ? '1' : '0'); } catch { /* ιδιωτική περιήγηση */ }
  };
  win.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => v3.thema());
  const gids = diavaseSyndesmoStoixeiou(hash), etoimo = gids ? anoixeSyndesmo(gids) : ananeose();
  grammiErgaleion(doc, { diakoptis: $('ergaleia'), popover: false, paleta: false, mnimi });   // τα εικονίδια των κουμπιών του προβολέα, όπως στη σελίδα ελέγχων
  return { etoimo, get v3() { return v3; } };
}
