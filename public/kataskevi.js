// Η σελίδα «3D Κατασκευής» (3D-ΚΑΤ-01, ADR-0038): ο ΙΔΙΟΣ προβολέας με τη σελίδα ελέγχων, με άλλη ρύθμιση. Κτίριο, όροφος και
// «σκυρόδεμα / καλούπι / και τα δύο» μένουν στη διεύθυνση. Νέο κτίριο = νέος προβολέας στον ίδιο καμβά· τα αρχεία που κατέβηκαν μένουν.
import {
  EMFANISEIS, KALOUPIA, OLA, STIRIXEIS, STIRIXI, agnostoKtirio, arxikoKtirio, arxikosOrofos, euretirioKtiriou, koutiKtiriou, krataKaiMetra, krataKataskevis, ktiriaModelou, mikraEpipeda, orofoiKataskevis, xromaKataskevis,
} from './kataskevi-koina.js';
import { epilegmenoiOrofoi, meTonOrofo } from './kataskevi-orofoi.js';
import { STADIA, STADIO, einaiDiakosmitiko, fainetaiDiakosmitiko, paketoDiakosmitikon } from './kataskevi-diakosmitika.js';
import { anazitisiEpipedon } from './v3/anazitisi_epipedon.js';
import { grammiErgaleion } from './v3/grammi_ergaleion.js';
import { dimiourgia, epipedaUI } from './v3/index.js';
import { idioKtirio } from './v3/idio_ktirio.js';
import { gidLista } from './v3/logiki.js';
import { AGNOSTA, SKYRODEMA, eidosKataskevis, omadesKataskevis } from './v3/omades_kataskevis.js';
import { rythmistisYpsous } from './v3/rythmistis_ypsous.js';
import { KATASKEVI } from './v3/selides_3d.js';
import { kartaStatikon } from './v3/statika_stoixeiou.js';
import { diavaseSyndesmoStoixeiou, ftiaxeSyndesmoStoixeiou } from './v3/syndesmos_stoixeiou.js';
import { omadaEpipedou } from './v3/taxinomisi_epipedon.js';

/** Η οριζόντια τομή ανοιχτή ή όχι, στη μνήμη του browser: ισχύει σε κάθε όροφο και στο επόμενο άνοιγμα. */
export const KLEIDI_TOMIS = 'pagonis.kataskevi.tomi';
export const MINIMATA = Object.freeze({
  xorisKaloupi: 'Δεν έχει ανέβει ακόμη καλούπι για αυτόν τον όροφο.',
  xorisForea: 'Δεν βρέθηκε φέρων οργανισμός αυτού του κτιρίου σε αυτόν τον όροφο.',
  olaMazi: 'Όλοι οι όροφοι μαζί, για εικόνα. Στο εργοτάξιο καλουπώνεται ένας όροφος τη φορά.',
  polloiMazi: 'Πολλοί όροφοι μαζί, για εικόνα. Στο εργοτάξιο καλουπώνεται ένας όροφος τη φορά.',
  monoOrofos: 'Διπλό κλικ: μόνο αυτός',
  monoMe: 'Το καλούπι υπάρχει μόνο με:',
  xorisKaloupiOrofoi: 'Χωρίς καλούπι ακόμη:',
  agnostoKtirio: 'Το μοντέλο δεν γράφει σε ποιο κτίριο ανήκει κάθε στοιχείο. Το σκυρόδεμα φαίνεται από όλα τα κτίρια.',
});

/** doc: το έγγραφο με τα στοιχεία της kataskevi.html · idx: το ευρετήριο της βάσης · pigi(id) → {sha, b64} · hash: στοιχείο που ζητά ο σύνδεσμος · allaxe(search): νέα διεύθυνση · mnimi: localStorage. */
export function selidaKataskevis(doc, { idx, pigi, search = '', hash = '', allaxe = () => {}, mnimi = null, dedomena = null }) {
  const $ = id => doc.getElementById(id), win = doc.defaultView, q = new URLSearchParams(search);
  const ktiria = ktiriaModelou(idx), lipseis = new Map(), irthan = new Set();   // irthan: τα αρχεία που κατέβηκαν
  const fortosi = id => {
    if (!lipseis.has(id)) lipseis.set(id, Promise.resolve(pigi(id)).then(x => { irthan.add(id); deixeProodo(); return x; }, e => { lipseis.delete(id); throw e; }));
    return lipseis.get(id);
  };
  let ktirio = arxikoKtirio(idx, q.get('ktirio'), q.get('orofos'));
  let stirixi = Object.hasOwn(STIRIXEIS, q.get('stirixi') ?? '') ? q.get('stirixi') : STIRIXI;
  let ylika = idx.ylika?.sha256 ? q.get('ylika') : null, panel = null, pou = '', apoYlika = false;   // ylika: το συνεργείο, '' = όλα, null = κλειστός πίνακας· pou: τι δείχνει ο πίνακας
  let deixe = Object.hasOwn(EMFANISEIS, q.get('deixe') ?? '') ? q.get('deixe') : 'ola';
  let stadio = Object.hasOwn(STADIA, q.get('diakosmitika') ?? '') ? q.get('diakosmitika') : STADIO;   // ως ποια στρώση φαίνονται τα διακοσμητικά
  let provoleas = null, epanafora = null;   // provoleas: κτίριο και στήριξη του προβολέα· epanafora: κάμερα και ύψος τομής, όταν αλλάζει μόνο η στήριξη
  let estia = true;   // αν η τελευταία επιλογή ορόφων θέλει εστίαση
  let euretirio = null, kadro = null, seira = 0, lathos = null, fainontai = [], zitoumena = [];   // kadro: οι όροφοι για τους οποίους στάθηκε η κάμερα· fainontai: οι όροφοι που φαίνονται τώρα· zitoumena: τα αρχεία αυτής της φόρτωσης
  const eidi = new Map();   // είδος → ορατό: ό,τι δείχνει τώρα ο προβολέας, για τον επόμενο (άλλο κτίριο ή στήριξη)· ό,τι λείπει το λένε τα κουμπιά
  let lista = null, epipeda = [], mazika = false, fortonei = false, mono = null, graptes = '';   // lista: το μενού των επιπέδων του προβολέα (epipeda)· mazika: αλλάζουν πολλά μαζί· mono: απομονωμένο στοιχείο· graptes: ό,τι λέει η διεύθυνση για τα είδη
  let kartes = 0;   // κάθε κάρτα στοιχείου· απάντηση που άργησε δεν μπαίνει σε άλλη
  let v3 = null, orofoi = [], orofos = q.get('orofos'), zitithike = orofos, anazitisi = 0;   // orofos: '1', '0,1' ή OLA· zitithike: ό,τι διάλεξε ο χρήστης, για κτίριο που δεν τους έχει όλους· anazitisi: αλλάζει με κάθε επιλογή του χρήστη, και κόβει την αναζήτηση του συνδέσμου

  let tomi = false;   // χωρίς τομή: φαίνεται όλο το ύψος του καλουπιού
  try { tomi = mnimi?.getItem(KLEIDI_TOMIS) === '1'; } catch { /* ιδιωτική περιήγηση */ }

  const xroma = n => { const i = doc.createElement('i'); i.hidden = true; i.style.color = `var(${n})`; doc.body.append(i); const c = win.getComputedStyle(i).color; i.remove(); return c; };
  const xromata = () => ({ fonto: xroma('--paper'), xarti: xroma('--paper'), poche: xroma('--wall'), epilogi: xroma('--pink'), tzami: xroma('--glass'), melani: xroma('--ink'), fantasma: xroma('--mute') });

  const ypsos = rythmistisYpsous($('ypsos'), () => v3.tomi);
  const patimeno = (id, timi) => { for (const b of $(id).children) b.setAttribute('aria-pressed', String([timi].flat().includes(b.dataset.timi))); };   // timi: μία ή πολλές
  const listes = {};   // ίδια λίστα: τα κουμπιά μένουν, και μαζί τους η εστίαση του πληκτρολογίου
  function koumpia(id, lista, trexon, otan, mono = null) {   // mono: τι κάνει το διπλό κλικ
    const k = $(id), kleidi = JSON.stringify(lista);
    if (listes[id] === kleidi) { patimeno(id, trexon); return; }
    listes[id] = kleidi;
    k.hidden = lista.length < 2;
    k.replaceChildren(...lista.map(([timi, etiketa, titlos]) => {
      const b = doc.createElement('button');
      b.type = 'button'; b.className = 'k-seg-epilogi'; b.dataset.timi = timi; b.textContent = etiketa;
      if (titlos) b.title = titlos;
      b.onclick = () => otan(timi);
      if (mono) b.ondblclick = () => mono(timi);
      return b;
    }));
    patimeno(id, trexon);
  }

  function grapseDiefthynsi() {
    const p = new URLSearchParams(q);
    for (const [k, v] of [['ktirio', ktiria.length > 1 ? ktirio : null], ['orofos', orofos], ['stirixi', stirixi === STIRIXI ? null : stirixi], ['deixe', deixe === 'ola' ? null : deixe], ['diakosmitika', stadio === STADIO ? null : stadio], ['ylika', ylika]]) if (v == null) p.delete(k); else p.set(k, v);
    graptes = [deixe, stadio].join();
    allaxe(`?${p}`);
  }
  /** Τι λείπει από τον όροφο· καλείται μόνο αφού φορτωθεί. */
  function simeioma() {
    const ids = epilegmenoi(), polloi = ids.length > 1, o = orofoi.filter(x => ids.includes(x.id)), e = tiFainetai(), l = orofos === OLA ? [MINIMATA.olaMazi] : polloi ? [MINIMATA.polloiMazi] : [], xoris = o.filter(x => !x.kaloupi);
    if (e.kaloupi && xoris.length) l.push(polloi ? `${MINIMATA.xorisKaloupiOrofoi} ${xoris.map(x => x.onoma).join(', ')}.` : MINIMATA.xorisKaloupi);
    const alli = e.kaloupi ? o.filter(x => x.kaloupi && x.ekdoxi !== stirixi) : [];
    if (alli.length) l.push(`${MINIMATA.monoMe} ${alli.map(x => `${STIRIXEIS[x.ekdoxi] ?? x.ekdoxi}${polloi ? ` (${x.onoma})` : ''}`).join(', ')}.`);
    if (e.skyrodema && o.some(x => agnostoKtirio(idx, x.id))) l.push(MINIMATA.agnostoKtirio);
    if (e.skyrodema && !lathos && !o.some(x => v3.stoixeia(x.id).length)) l.push(MINIMATA.xorisForea);
    $('simeioma').textContent = l.join(' ');
    $('simeioma').hidden = !l.length;
  }
  /** Οι όροφοι που διάλεξε ο χρήστης, από κάτω προς τα πάνω. */
  const epilegmenoi = (timi = orofos) => epilegmenoiOrofoi(orofoi, timi);
  const patimenoiOrofoi = () => [...epilegmenoi(), ...(orofos === OLA ? [OLA] : [])];
  const paketaTou = id => [id, ...euretirio.synoda.filter(s => s.me.map(String).includes(id) && s.epipeda.some(fainetai)).map(s => String(s.paketo))];
  /** Πόσα από τα αρχεία που ζητήθηκαν ήρθαν, όσο διαρκεί η φόρτωση. */
  function deixeProodo() {
    const e = $('proodos');
    e.hidden = !fortonei || !zitoumena.length;
    e.max = zitoumena.length || 1;
    e.value = zitoumena.filter(id => irthan.has(id)).length;
  }
  const minima = t => { $('minima').textContent = t; $('minima').hidden = !t; };

  /** Φαίνεται το επίπεδο με ό,τι διάλεξε ο χρήστης; */
  const eidos = ly => eidosKataskevis(ly, ktiria);
  const apoKoumpia = (ly, k = deixe, st = stadio) => (einaiDiakosmitiko(ly) ? fainetaiDiakosmitiko(ly, st) : EMFANISEIS[k][omadaEpipedou(ly) === KALOUPIA ? 'kaloupi' : 'skyrodema']);
  const fainetai = ly => eidi.get(eidos(ly).id) ?? apoKoumpia(ly);
  /** Η ορατότητα είναι του προβολέα· κλειστό καλούπι ή διακοσμητικό δεν κατεβαίνει. */
  function efarmoseEmfanisi() {
    const vale = () => { for (const ly of v3.epipedaPouXrisimopoiountai()) v3.oratotita.vale({ ly }, fainetai(ly)); };
    mazika = true;
    try { if (lista) lista.mazi(vale); else vale(); } finally { mazika = false; }
    diavaseEmfanisi();
  }
  /** Κουμπί της σελίδας: ορίζει όλα τα είδη του, και ό,τι είχε αλλάξει στη λίστα. */
  function xexnaEidi(diakosmitika) { for (const id of [...eidi.keys()]) if (einaiDiakosmitiko(id) === diakosmitika) eidi.delete(id); }
  function valeDeixe(neo) { deixe = neo; xexnaEidi(false); efarmoseEmfanisi(); }
  function valeStadio(neo) { stadio = neo; xexnaEidi(true); efarmoseEmfanisi(); }
  const orato = ly => v3.oratotita.komvos({ ly }) !== 'false';
  const tiFainetai = () => { const l = epipeda.filter(orato).map(ly => eidos(ly).omada); return { kaloupi: l.includes('K'), skyrodema: l.includes(SKYRODEMA.id) }; };
  /**
   * Διαβάζει από τον προβολέα τι φαίνεται: τα κουμπιά δείχνουν την επιλογή που ταιριάζει, ή καμία. Έτσι λένε πάντα το ίδιο με τη λίστα.
   * Είδος που άνοιξε και δεν έχει κατέβει φορτώνεται όπως με τα κουμπιά.
   */
  function diavaseEmfanisi() {
    if (!v3 || mazika) return;
    const tora = new Map(epipeda.map(ly => [ly, orato(ly)]));
    const tairiazei = (trexon, oles, l, f) => [trexon, ...Object.keys(oles)].find(k => l.every(ly => f(ly, k) === tora.get(ly))) ?? null;
    const ta = d => epipeda.filter(ly => einaiDiakosmitiko(ly) === d);
    const d = tairiazei(deixe, EMFANISEIS, ta(false), (ly, k) => apoKoumpia(ly, k)), st = tairiazei(stadio, STADIA, ta(true), (ly, k) => apoKoumpia(ly, deixe, k));
    patimeno('deixe', d); patimeno('diakosmitika', st);
    if (mono) return;   // απομόνωση στοιχείου: περνά, δεν είναι επιλογή ειδών
    deixe = d ?? deixe; stadio = st ?? stadio;
    let anoixe = false;
    for (const id of new Set(epipeda.map(ly => eidos(ly).id))) {
      const nai = epipeda.some(ly => tora.get(ly) && eidos(ly).id === id);
      anoixe ||= nai && eidi.get(id) === false;
      eidi.set(id, nai);
    }
    if (fortonei) return;   // τα υπόλοιπα στο τέλος της φόρτωσης
    if (anoixe && epipeda.some(ly => tora.get(ly) && v3.seAnamoni(ly))) ananeose();
    else { if (graptes !== [deixe, stadio].join()) grapseDiefthynsi(); simeioma(); }
  }
  /** Το μενού των επιπέδων, ίδιο εξάρτημα με τη σελίδα ελέγχων: μόνο ό,τι έχει το κτίριο με αυτή τη στήριξη. */
  function stiseLista() {
    const paketa = new Set(euretirio.synoda.flatMap(s => s.epipeda ?? []));
    epipeda = v3.epipedaPouXrisimopoiountai().filter(ly => paketa.has(ly) || eidos(ly).omada === SKYRODEMA.id);
    const omades = l => omadesKataskevis(l, ktiria), agnosta = omades(epipeda).find(o => o.id === AGNOSTA.id);
    if (agnosta) console.warn(`${AGNOSTA.titlos}: ${agnosta.epipeda.join(', ')} (taxinomisi_epipedon.js)`);
    lista = epipedaUI($('epipeda-lista'), v3, { epipeda, omades, titlos: null, apothiki: mnimi, xroma: ly => xromaKataskevis({ layer: ly }) ?? euretirio.layers?.[ly] ?? '' });
  }
  /** Ζητούμενο κτίριο: νέο ευρετήριο και νέα κουμπιά ορόφων αμέσως, πριν κατέβει κάτι. */
  function valeKtirio(k, zitoumenos = zitithike) {
    ktirio = k;
    euretirio = euretirioKtiriou(idx, k, stirixi);
    orofoi = orofoiKataskevis(euretirio);
    orofos = arxikosOrofos(orofoi, zitoumenos);
    patimeno('ktirio', k);
    const dialexe = id => { anazitisi++; return ananeose(id); };
    koumpia('orofos', [...(orofoi.length > 1 ? [[OLA, 'Όλο το κτίριο', MINIMATA.olaMazi]] : []), ...orofoi.map(o => [o.id, o.onoma, [o.kaloupi ? 'Έχει καλούπι' : MINIMATA.xorisKaloupi, MINIMATA.monoOrofos].join(' · ')])], patimenoiOrofoi(),
      id => (id === OLA ? dialexe(OLA) : allaxeOrofo(id)), dialexe);
  }

  /** Κλικ σε όροφο: προσθέτει ή βγάζει, και η κάμερα μένει. Ο τελευταίος δεν βγαίνει· το κλικ του ξαναδοκιμάζει ό,τι δεν φορτώθηκε. */
  function allaxeOrofo(id) { anazitisi++; return ananeose(meTonOrofo(orofoi, orofos, id), { estiase: false }); }

  const kleidiProvolea = () => `${ktirio}|${stirixi}`;
  /** Η επιλογή στήριξης φαίνεται μόνο όπου υπάρχουν και οι δύο (σε έναν τουλάχιστον από τους ορόφους που φαίνονται). */
  function koumpiaStirixis() {
    const dyo = orofoi.some(o => epilegmenoi().includes(o.id) && o.ekdoxes.length > 1);
    koumpia('stirixi', dyo ? Object.entries(STIRIXEIS) : [], stirixi, allaxeStirixi);
  }
  /** Οι στρώσεις των διακοσμητικών, μόνο όπου υπάρχουν. */
  function koumpiaDiakosmitikon() {
    const exei = euretirio.synoda.some(s => paketoDiakosmitikon(s) && epilegmenoi().some(id => s.me.map(String).includes(id)));
    koumpia('diakosmitika', exei ? Object.entries(STADIA).map(([k, x]) => [k, x.etiketa]) : [], stadio, k => { valeStadio(k); ananeose(); });
  }
  function allaxeStirixi(k) { if (k !== stirixi && Object.hasOwn(STIRIXEIS, k)) { anazitisi++; stirixi = k; valeKtirio(ktirio); ananeose(); } }

  /** Νέος προβολέας για το ζητούμενο κτίριο, με τη γωνία θέασης του προηγούμενου. */
  function stiseProvolea() {
    const k = v3?.kamera.katastasi(), idio = v3 && provoleas.startsWith(`${ktirio}|`) && kadro === orofos;
    epanafora = idio ? { kamera: k, ypsos: tomi ? v3.tomi.katastasi().ypsos?.sxetiko : null } : null;
    lista?.katastrofi(); lista = mono = null;
    v3?.katastrofi();
    deixeStoixeio(null);
    const neos = dimiourgia($('v3'), {
      euretirio, fortosi, selida: KATASKEVI, syndesmos: false, krata: krataKaiMetra(euretirio, krataKataskevis(idx, ktirio)), arxikaEpipeda: {}, orofos: epilegmenoi()[0], leitourgia: 'one',
      elafria_epipeda: mikraEpipeda(euretirio), tomiArxiki: 'oratoi', xromata, xromatismos: 'layer', xromaYlikou: xromaKataskevis, provoli: k?.provoli ?? 'prooptiki', arxikiKateythynsi: k?.kateythynsi.map(x => -x),
    });
    v3 = neos;
    fainontai = [];
    kadro = null;
    provoleas = kleidiProvolea();
    neos.on('sfalma', e => { if (neos === v3) lathos = e; });
    neos.on('tomi', t => { if (neos === v3) $('tomi').setAttribute('aria-pressed', String(ypsos.enimerose(t))); });
    neos.tomi.orizontia(false);
    if (tomi) neos.tomi.orizontia(true);   // από κλειστή: κόβει στο ύψος τομής του ορόφου
    neos.on('fantasma', p => { if (neos === v3 && orofoi.some(o => o.id === String(p?.orofos))) { if (epilegmenoi().length > 1) allaxeOrofo(String(p.orofos)); else { anazitisi++; ananeose(String(p.orofos)); } } });
    neos.on('epilogi', p => { if (neos === v3) deixeStoixeio(p?.stoixeio ?? null, p?.orofos); });
    stiseLista();
    efarmoseEmfanisi();
    neos.on('oratotita', p => { if (neos === v3) { mono = p?.mono ?? null; diavaseEmfanisi(); } });
  }

  /** Η τωρινή εικόνα πάνω από τον καμβά, όσο ο νέος προβολέας διαβάζει τον πρώτο του όροφο. */
  function kratiseEikona() {
    $('palia')?.remove();
    const i = doc.createElement('img');
    i.id = 'palia'; i.alt = ''; i.src = v3.stigmiotypo();
    $('v3').after(i);
  }

  /**
   * Δείχνει το ζητούμενο κτίριο και τους ορόφους του. Ό,τι φαίνεται μένει ώσπου να φορτωθεί το νέο· αν στο μεταξύ ζητηθεί άλλο, αυτή η
   * κλήση σταματά και συνεχίζει η νεότερη. Η κάμερα εστιάζει μόνο σε νέα επιλογή ή κτίριο, με την ίδια γωνία, και ποτέ με estiase: false.
   * Χωρίς neo: οι ίδιοι όροφοι, με ό,τι άλλο άλλαξε.
   */
  async function ananeose(neo = null, { estiase = true } = {}) {
    const n = ++seira, palio = () => n !== seira, id = neo ?? orofos;
    if (neo !== null) estia = estiase;
    if (id !== orofos) zitithike = id;
    orofos = id;
    fortonei = true;
    lathos = null;
    zitoumena = epilegmenoi().flatMap(paketaTou).filter(k => !irthan.has(k));
    deixeProodo();
    patimeno('orofos', patimenoiOrofoi());
    koumpiaStirixis();
    koumpiaDiakosmitikon();
    enimeroseYlika();
    grapseDiefthynsi();
    $('simeioma').hidden = true;
    if (epilegmenoi().length > 1) return ananeosePollous(palio);
    minima(`Φορτώνει: ${orofoi.find(o => o.id === id)?.onoma ?? id}…`);
    if (!v3 || provoleas !== kleidiProvolea()) {
      if (v3) {
        await katevase(id);
        if (palio()) return;
        kratiseEikona();
      }
      stiseProvolea();
      kadro = id;   // ο νέος προβολέας εστιάζει μόνος του
      const orofosEtoimos = v3.orofos(id, 'one');
      if (epanafora) v3.kamera.orise(epanafora.kamera, false);
      await orofosEtoimos;
    } else {
      const trexon = v3;
      try { await trexon.proetoimase(id); } catch (e) { if (!palio()) lathos = e; }
      if (palio()) return;
      if (!lathos) { trexon.mazi([]); await trexon.orofos(id, 'one'); }
      if (!palio() && !lathos && kadro !== id) { kadro = id; if (estia) trexon.kamera.estiasi(); }
    }
    if (palio()) return;
    if (!lathos) fainontai = [id];
    telos(lathos ? `Ο όροφος δεν φορτώθηκε: ${lathos.message}` : '');
  }
  function telos(keimeno) {
    $('palia')?.remove();
    if (lathos) console.error(lathos);
    if (tomi && epanafora?.ypsos != null) v3.tomi.ypsos(epanafora.ypsos);
    epanafora = null;
    minima(keimeno);
    fortonei = false;
    deixeProodo();
    diavaseEmfanisi();
    simeioma();
  }
  /** Τα αρχεία ενός ορόφου στη μνήμη, πριν στηθεί νέος προβολέας. Το λάθος το λέει ο προβολέας, όταν τα ξαναζητήσει. */
  const katevase = id => Promise.all(paketaTou(id).map(fortosi)).catch(() => {});

  /**
   * Πολλοί όροφοι ή όλο το κτίριο: όσοι βγήκαν από την επιλογή φεύγουν αμέσως, και όσοι λείπουν έρχονται ένας ένας από κάτω προς τα πάνω.
   * Όποιος δεν φορτωθεί γράφεται, οι άλλοι συνεχίζουν.
   */
  async function ananeosePollous(palio) {
    const ids = epilegmenoi(), lathi = [];
    // ο όροφος του προβολέα μένει όσο φαίνεται, και μαζί του η επιλογή στοιχείου
    const deixe = () => { v3.mazi(fainontai); return v3.orofos(fainontai.includes(v3.trexonOrofos) ? v3.trexonOrofos : fainontai[0], 'one'); };
    if (v3 && provoleas === kleidiProvolea() && fainontai.some(id => ids.includes(id))) {
      fainontai = fainontai.filter(id => ids.includes(id));
      await deixe();
      if (palio()) return;
    }
    for (const [i, id] of ids.entries()) {
      minima(`Φορτώνει: ${i + 1} από ${ids.length}`);
      if (provoleas !== kleidiProvolea()) {
        if (v3) { await katevase(id); if (palio()) return; kratiseEikona(); }
        stiseProvolea();
      }
      const trexon = v3;
      try { await trexon.proetoimase(id); } catch (e) { if (!palio()) { lathos = e; lathi.push(id); } }
      if (palio()) return;
      if (lathi.includes(id)) continue;
      if (!fainontai.includes(id)) {
        fainontai = [...fainontai.filter(x => ids.includes(x)), id];
        await deixe();
        if (palio()) return;
      }
      if (kadro !== orofos) {
        if (epanafora) trexon.kamera.orise(epanafora.kamera, false);
        else if (estia || kadro === null) trexon.kamera.estiasi({ kouti: koutiKtiriou(euretirio, ids), amesa: kadro === null });
        kadro = orofos;
      }
      $('palia')?.remove();
    }
    if (fainontai.length) await deixe();   // τομή και κάδρο με όλα μέσα
    if (!palio()) telos(lathi.length ? `Δεν φορτώθηκαν: ${orofoi.filter(o => lathi.includes(o.id)).map(o => o.onoma).join(', ')}` : '');
  }

  /**
   * Σύνδεσμος προς στοιχείο: πρώτα το κτίριο και ο όροφος της διεύθυνσης, μετά τα υπόλοιπα, έναν όροφο τη φορά, ώσπου να βρεθούν όλα.
   * Αν δεν βρεθεί κανένα, η σελίδα μένει εκεί που άνοιξε και το λέει ο προβολέας.
   */
  async function anoixeSyndesmo(gids) {
    const n = ++anazitisi, arxi = [ktirio, orofos, stirixi];
    const vale = (k, st = arxi[2]) => { stirixi = st; valeKtirio(k, arxi[1]); };
    const dyo = o => o.ekdoxes.length > 1;   // η άλλη στήριξη έχει δικά της στοιχεία: ψάχνεται μόνο όπου υπάρχουν και οι δύο
    const deixeSyndesmo = (pou, id) => pou.syndesmos(hash, { fortose: async () => {}, neosOrofos: () => {}, orofosTou: () => (epilegmenoi(id).length > 1 ? fainontai[0] : id) });
    const stirixeis = [stirixi, ...Object.keys(STIRIXEIS).filter(x => x !== stirixi)];
    for (const [k, st] of [ktirio, ...ktiria.filter(x => x !== ktirio)].flatMap(k => stirixeis.map(st => [k, st]))) {
      vale(k, st);
      const lista = orofoi.filter(o => st === arxi[2] || dyo(o)).map(o => o.id), anoixtoi = epilegmenoi();   // πρώτα όσοι είναι ήδη ανοιχτοί, μαζί
      const pou = {};   // στοιχείο → ο όροφος όπου βρέθηκε
      for (const id of !gids.length || !lista.length ? [] : [...(anoixtoi.some(x => lista.includes(x)) ? [orofos] : []), ...lista.filter(x => !anoixtoi.includes(x))]) {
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
    vale(arxi[0]);
    await ananeose(orofos);
    if (n === anazitisi) await deixeSyndesmo(v3, orofos);
  }

  /** Ο πίνακας δείχνει έναν όροφο ή όλο το κτίριο, δεν αθροίζει: με πολλούς ορόφους μένει στον πιο χαμηλό. */
  const orofosYlikon = () => (orofos === OLA ? OLA : epilegmenoi()[0]);
  const pigainePanel = () => panel.pigaine(ktirio, orofos === OLA ? panel.SYNOLO : orofosYlikon());
  /** Ο πίνακας υλικών ακολουθεί το κτίριο και τον όροφο της σελίδας· όταν ζητά ο ίδιος να φανεί κάτι στο 3D, μένει εκεί που είναι. */
  function enimeroseYlika() {
    const prin = pou;
    pou = JSON.stringify([ktirio, orofosYlikon(), stirixi]);
    if (!panel || ylika === null || apoYlika || pou === prin) return;
    const [k, o] = JSON.parse(prin || '[]');
    if (k === ktirio && o === orofosYlikon()) panel.enimerose(); else pigainePanel();
  }
  /** Ανοίγει ή κλείνει τον πίνακα «Υλικά»· ο κώδικας και τα αρχεία του κατεβαίνουν στο πρώτο άνοιγμα. */
  async function anoixeYlika(synergeio) {
    ylika = synergeio;
    $('ylika').hidden = ylika === null;
    $('ylika-koumpi').setAttribute('aria-expanded', String(ylika !== null));
    grapseDiefthynsi();
    if (ylika === null) return;
    if (!panel) {
      const { SYNOLO, panelYlikon } = await import('./kataskevi-ylika.js');
      panel ??= { SYNOLO, ...panelYlikon($('ylika'), {
        idx, pigi, synergeio, ekdoxi: () => stirixi, ekdoxes: STIRIXEIS, allaxeEkdoxi: allaxeStirixi, deixe3d: deixeYlika,
        syndesmos: gids => ftiaxeSyndesmoStoixeiou(q.get('ergo') ?? '', gids),
        allagi: s => { if (ylika !== null) { ylika = s.synergeio; grapseDiefthynsi(); } },
      }) };
    }
    if (ylika !== null) await pigainePanel();
  }
  /** Δείχνει στο 3D τα στοιχεία μιας γραμμής υλικών: στο πακέτο καλουπιού της αν το γράφει, αλλιώς στον όροφό της. → { vrethikan, ola }, ή null αν ο χρήστης ζήτησε άλλο. */
  async function deixeYlika(g, id3d) {
    const n = ++anazitisi, gids = [...new Set((g.stoixeia ?? []).flatMap(x => x.g))];
    const pigaine = async (k, id) => { apoYlika = true; let p; try { if (k !== ktirio) valeKtirio(k, id); p = ananeose(id); } finally { apoYlika = false; } await p; };
    const k = ktiria.find(x => idioKtirio(x, g.ktirio)) ?? ktirio, eu = euretirioKtiriou(idx, k, stirixi);
    const paketo = eu.synoda.find(s => (g.stoixeia ?? []).some(x => x.m === String(s.paketo))), zitoumenos = paketo?.me[0] ?? id3d;
    const id = k === ktirio && epilegmenoi().includes(zitoumenos) ? orofos : orofoiKataskevis(eu).some(o => o.id === zitoumenos) ? zitoumenos : orofos;
    await pigaine(k, id);   // και στον ίδιο όροφο: ίσως φορτώνει ακόμη
    const vres = () => { const oratoi = v3.oratoiOrofoi().map(String); return gids.map(x => v3.epilogi.vres(x).filter(s => oratoi.includes(String(s.orofos)))).filter(l => l.length); };
    // κλειστό καλούπι ίσως δεν έχει κατέβει· αν έχει, τα στοιχεία βρίσκονται αλλά δεν φαίνονται
    const kryfo = ({ orofos: o, id: i }) => !fainetai(v3.stoixeia(o)[i]?.ly);
    if (n === anazitisi && epipeda.some(ly => !einaiDiakosmitiko(ly) && !fainetai(ly)) && (!vres().length || vres().flat().some(kryfo))) { valeDeixe('ola'); await pigaine(ktirio, orofos); }
    if (n !== anazitisi) return null;
    const l = vres();
    v3.epilogi.polla(l.flat());
    if (l.length) v3.epilogi.estiasi();
    return { vrethikan: l.length, ola: gids.length };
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
  koumpia('deixe', Object.entries(EMFANISEIS).map(([k, e]) => [k, e.etiketa]), deixe, k => { valeDeixe(k); ananeose(); });
  const anoixeEpipeda = nai => { $('epipeda').hidden = !nai; $('epipeda-koumpi').setAttribute('aria-expanded', String(nai)); };
  $('epipeda-koumpi').onclick = () => anoixeEpipeda($('epipeda').hidden);
  anoixeEpipeda(!win.matchMedia('(max-width:900px)').matches);   // σε κινητό κλειστό, να μη σκεπάζει το 3D
  anazitisiEpipedon($('epipeda'), { prin: $('epipeda-lista') });
  $('tomi').onclick = () => {
    tomi = v3.tomi.orizontia();
    try { mnimi?.setItem(KLEIDI_TOMIS, tomi ? '1' : '0'); } catch { /* ιδιωτική περιήγηση */ }
  };
  win.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => v3.thema());
  $('ylika-koumpi').hidden = !idx.ylika?.sha256;   // χωρίς υλικά στη βάση δεν υπάρχει πίνακας
  $('ylika-koumpi').onclick = () => anoixeYlika(ylika === null ? '' : null);
  const gids = diavaseSyndesmoStoixeiou(hash), etoimo = gids ? anoixeSyndesmo(gids) : ananeose();
  grammiErgaleion(doc, { diakoptis: $('ergaleia'), popover: false, paleta: false, mnimi });   // τα εικονίδια των κουμπιών του προβολέα, όπως στη σελίδα ελέγχων
  if (ylika !== null) anoixeYlika(ylika);
  return { etoimo, get v3() { return v3; } };
}
