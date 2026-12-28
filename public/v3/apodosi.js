// Επιδόσεις (σημ. 20): μετρητής καρέ όσο κινείται η εικόνα (χρόνος καρέ από requestAnimationFrame, draw calls, τρίγωνα),
// μέτρηση με ένα κουμπί (αυτόματη περιστροφή 10″ ανά λειτουργία Μόνο / Ως εδώ / Όλο) και προοδευτική λεπτομέρεια:
// αν όσο κινείται πέσει κάτω από 30 καρέ/″, κρύβονται κουφώματα και κάγκελα και το pixel ratio πέφτει στο 1 ώσπου να σταματήσει.
// 3D-ΕΛΑΦ-01 (ADR-0036): το ίδιο και σε όσα μηχανήματα δεν φτάνουν ούτε τα 12 καρέ/″, με τρία πολύ αργά καρέ στα τελευταία έξι.
import * as THREE from 'three';
import { statistikaKare } from './logiki.js';
import { analysiKinisis, anamoniPlirous, perimeneiPatima, PROEPILOGES_KINISIS_ELAFRIAS } from './kinisi_elafria.js';
import { PROEPILOGES_PROSTASIAS, aitiaArgis, fpsXorisKollima, kinisiKameras, mnimiArgon } from './prostasia_kinisis.js';

const PARATHYRO_MS = 1500, SYNEXEIA_MS = 120, STOP_MS = 300, ORIO_FPS = 30;
/** Χρόνοι του μετρητή (ADR-01 σημ. 5): ανά σελίδα με ctx.parametroi· οι σταθερές πάνω = ψευδώνυμα. */
export const PROEPILOGES_APODOSIS = Object.freeze({ parathyroMs: PARATHYRO_MS, synexeiaMs: SYNEXEIA_MS, stopMs: STOP_MS });
const ORIO_AKMON_FPS = 50, KARE_AKMON = 10;   // κάτω από αυτό, σε 10 συνεχόμενα καρέ, οι ακμές σβήνουν όσο κινείται η εικόνα

export function apodosi(ctx) {
  const { renderer } = ctx;
  const { parathyroMs, synexeiaMs, stopMs } = { ...PROEPILOGES_APODOSIS, ...ctx.parametroi };
  const P = { ...PROEPILOGES_PROSTASIAS, ...PROEPILOGES_KINISIS_ELAFRIAS, ...ctx.parametroi };
  let diastimata = [], cpu = [], timer = null, teleytaiaEkpompi = 0;
  let teleytaio = 0;                      // το τελευταίο καρέ της κίνησης· 0 μετά από στάση
  let anoixto = 0;                        // το καρέ που ο χρόνος του δεν έκλεισε ακόμη· 0 = ο browser ήταν ελεύθερος, άρα ό,τι ακολουθεί είναι παύση
  let teleytaioMs = 0, teleytaioCpu = 0;  // πόσο κράτησε το τελευταίο καρέ, και η CPU του
  let prosfata = [], kinithike = false, synolo = '', kratima = 0;
  let prosarmogi = true, metrisi = null, seMetrisi = false;   // seMetrisi: όλη η μέτρηση, και ανάμεσα στις λειτουργίες
  const mnimi = mnimiArgon(P, ORIO_AKMON_FPS);   // ποιες εικόνες αποδείχτηκαν αργές: εκεί η επόμενη κίνηση ξεκινά ελαφριά
  const OLA = Object.freeze({ koufomata: true });
  /** Τι κρύβεται από την αρχή της κίνησης: στην ελαφριά ποιότητα όλα, στην πλήρη ποτέ τίποτα, αλλιώς ό,τι αποδείχτηκε αργό. */
  const krybeiTora = k => { const p = ctx.poiotita3d?.katigoria; return p === 'elafria' ? OLA : p === 'pliris' ? null : mnimi.krybei(k); };
  let kinisiArgi = false, grigora = 0, xasimo = false;   // η τρέχουσα κίνηση, για την αυτόματη ποιότητα
  const kinisiTora = kinisiKameras(() => ctx.camera, P.epsKinisis);
  /** Η εικόνα που μετριέται: άλλη προβολή ή τομή έχει άλλο βάρος («Ρεαλιστική» αργή δεν σημαίνει «Σκίαση» αργή). */
  /** Ο χρήστης κουνά την κάμερα τώρα: περιστροφή, αδράνεια, μετάβαση, και (3D-ΕΛΑΦ-02) σειρά ζουμ ή μετακίνηση. */
  const xeirizetai = () => !!(ctx.ploigisi?.kineitai || ctx.ploigisi?.xeirismos);
  let epistrofi = null;                   // {akmes, koufomata, oristiki}: η πλήρης εικόνα ζητήθηκε και δεν σχεδιάστηκε ακόμη
  // 3D-ΕΛΑΦ-08: ανάλυση της κίνησης από τον μετρημένο χρόνο, και αναμονή της πλήρους όσο κοστίζει
  const analysi = analysiKinisis(ctx.parametroi);
  let seEpistrofi = false, plirisMs = 0;  // το καρέ που σχεδιάζεται είναι η επιστροφή στην πλήρη εικόνα· πόσο κράτησε η τελευταία
  let sxediasmeno = null;                 // το ανοιχτό καρέ όπως σχεδιάστηκε: {elafry, klimaka, epistrofi, allagi}. allagi: άλλαξε μέγεθος ο καμβάς, άρα ο χρόνος του δεν είναι μόνο σχεδίαση
  const kleidi = () => [ctx.orofos, ctx.leitourgia, ctx.emfanisi?.api?.() ?? '', renderer?.clippingPlanes?.length ? 'tomi' : ''].join('|');

  function plirofories() {
    const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
    return {
      gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
      browser: globalThis.navigator?.userAgent || '',
      canvas: [ctx.canvas.clientWidth, ctx.canvas.clientHeight],
      pixelRatio: renderer.getPixelRatio(),
      poiotita: ctx.poiotita3d?.api() ?? null,
    };
  }

  function elafry(on) {
    if (!!ctx.elafry === on) return;
    ctx.elafry = on;
    ctx.oratotitaEpipedon();
    ctx.megethos();
    ctx.ev.emit('elafry', on);
  }

  function xorisAkmes(on) {
    if (!!ctx.xorisAkmes === on) return;
    ctx.xorisAkmes = on;
    ctx.emfanisi.efarmogi();
  }

  /** Το μέτρημα αρχίζει από την αρχή: καρτέλα στο παρασκήνιο, φόρτωση ορόφου, στιγμιότυπο, άλλος όροφος. Η εικόνα δεν αλλάζει. */
  function diakopi() { anoixto = 0; prosfata = []; diastimata = []; cpu = []; analysi.diakopi(); }

  /**
   * Ένα καρέ κράτησε `ms`. Με την κάμερα να κινείται μετρά όσο αργό κι αν είναι. Με ακίνητη (φώτισμα στοιχείου) ή άγνωστη κάμερα,
   * κενό από synexeiaMs και πάνω δεν είναι συνεχής κίνηση.
   */
  function grapse(ms, kinisi) {
    teleytaioMs = ms;
    if (sxediasmeno?.epistrofi && ms > 0) plirisMs = ms;
    if (kinisi && prosarmogi && ms > 0 && sxediasmeno?.elafry && !sxediasmeno.allagi) analysi.kare(ms, sxediasmeno.klimaka);
    if (!(ms > 0) || (ms >= synexeiaMs && !kinisi)) { prosfata = []; return; }
    diastimata.push(ms); cpu.push(teleytaioCpu);
    prosfata = kinisi ? [...prosfata, ms].slice(-Math.max(P.argaKare, P.argaSeKare)) : [];
    const d = diastimata.slice(-KARE_AKMON), fps = d.length === KARE_AKMON ? fpsXorisKollima(d, P) : null;
    if (kinisi) mnimi.kare(ms, fps);
    if (kinisi && fps !== null) { if (fps < ORIO_AKMON_FPS) xasimo = true; else grigora++; }
    if (!ctx.xorisAkmes && fps !== null && fps < ORIO_AKMON_FPS) mnimi.argo(synolo, false);
    if (prosfata.filter(x => x > P.argoKareMs).length >= P.argaKare) { mnimi.argo(synolo, true); kinisiArgi = true; }
  }

  /**
   * Από τον πυρήνα, πριν από τη σχεδίαση κάθε καρέ (3D-ΕΛΑΦ-02). Σε εικόνα που αποδείχτηκε αργή, ΚΑΙ το πρώτο καρέ της κίνησης βγαίνει
   * ελαφρύ: αλλιώς κάθε βήμα της ροδέλας μετά από παύση πλήρωνε ένα πλήρες. Αν η πλήρης εικόνα ζητήθηκε και πρόλαβε νέα κίνηση
   * πριν σχεδιαστεί, ακυρώνεται.
   */
  function prinTiSxediasi() {
    const e = epistrofi;
    epistrofi = null; seEpistrofi = false;
    if (metrisi || seMetrisi) return;
    // νέο σκαλί ανάλυσης: μόνο στην αρχή του καρέ, γιατί η αλλαγή μεγέθους σβήνει τον καμβά
    if ((ctx.klimakaKinisis ?? 1) !== analysi.klimaka) { ctx.klimakaKinisis = analysi.klimaka; if (ctx.elafry) ctx.megethos(); }
    // η πλήρης εικόνα δεν αρχίζει όσο το κουμπί είναι πατημένο ή περιμένει πάτημα: θα κρατούσε το σύρσιμο ώσπου να τελειώσει
    if (!prosarmogi || !(xeirizetai() || (e && !e.oristiki && (ctx.ploigisi?.patimeno || perimeneiPatima())))) { seEpistrofi = !!e && prosarmogi; return; }
    const krybei = krybeiTora(kleidi());
    if (krybei || e?.akmes) xorisAkmes(true);
    if (krybei?.koufomata || e?.koufomata) elafry(true);
  }

  /** Από τον πυρήνα, σε κάθε καρέ που σχεδιάζεται. t = χρόνος rAF, ms = χρόνος CPU του render. */
  function katagrafi(t, ms) {
    const info = { calls: ctx.info?.calls ?? 0, trigwna: ctx.info?.triangles ?? 0 };
    if (metrisi) { metrisi.kare(t, ms, info); return; }
    if (seMetrisi) return;   // το «σταμάτησε η κίνηση» θα άλλαζε ακμές / ελαφριά λειτουργία λίγο πριν από τη μέτρηση
    const kinisi = kinisiTora(), neo = kleidi();
    // πριν ανάψει κάτι πιο κάτω: έτσι σχεδιάστηκε το καρέ. Το grapse μετρά πρώτα το προηγούμενο
    const tora = { elafry: !!ctx.elafry, klimaka: ctx.klimakaKinisis ?? 1, epistrofi: seEpistrofi };
    tora.allagi = sxediasmeno?.elafry !== tora.elafry || sxediasmeno.klimaka !== tora.klimaka;
    if (neo !== synolo) { synolo = neo; diakopi(); mnimi.xana(); analysi.xana(); plirisMs = 0; }
    if (anoixto) grapse(t - anoixto, kinisi || kinithike || xeirizetai());
    if (prosarmogi) {
      // στη μνήμη: από την αρχή της κίνησης. Κίνηση = δύο καρέ στη σειρά με άλλη κάμερα, ή ο χρήστης τη γυρίζει τώρα· ένα μόνο άλμα
      // (άνοιγμα όψης) και το φώτισμα στοιχείου με ακίνητη κάμερα δεν αναβοσβήνουν τα κουφώματα
      const kontino = !!teleytaio && t - teleytaio < synexeiaMs, seKinisi = kinisi === null ? kontino : kinisi && (kinithike || xeirizetai());
      const krybei = krybeiTora(synolo);
      if (((kontino && krybei !== OLA) || seKinisi) && krybei) xorisAkmes(true);
      if (seKinisi && krybei?.koufomata) elafry(true);
    }
    sxediasmeno = tora; teleytaio = anoixto = t; teleytaioCpu = ms; kinithike = kinisi === true; kratima = 0;
    // κρατάμε μόνο το τελευταίο παράθυρο
    let s = 0;
    for (let i = diastimata.length - 1; i >= 0; i--) { s += diastimata[i]; if (s > parathyroMs) { diastimata = diastimata.slice(i); cpu = cpu.slice(i); break; } }
    // σε πολύ αργό μηχάνημα το παράθυρο δεν χωρά 20 καρέ: η μέτρηση βγαίνει και με deigmaMs κίνησης
    if ((diastimata.length >= 20 || s >= P.deigmaMs) && t - teleytaiaEkpompi > 500) {
      teleytaiaEkpompi = t;
      const st = statistikaKare(diastimata), fps = fpsXorisKollima(diastimata, P);
      ctx.ev.emit('apodosi', { ...st, fps_xoris_kollima: fps, cpu_ms: Math.round(cpu.reduce((a, b) => a + b, 0) / cpu.length * 10) / 10, ...info, elafry: !!ctx.elafry });
      if (prosarmogi && !ctx.elafry && diastimata.length >= 20 && s >= P.deigmaMs && fps < ORIO_FPS) { mnimi.argo(synolo, true); if (kinisi) kinisiArgi = true; if (ctx.poiotita3d?.katigoria !== 'pliris') elafry(true); }
    }
    anameneStasi(Math.max(anamoni(), P.anamoniKare * teleytaioMs));
  }

  /**
   * Από τον πυρήνα: το πρώτο requestAnimationFrame μετά από καρέ που δεν ζήτησε άλλο. Ο browser είναι πάλι ελεύθερος, άρα τόσο
   * κράτησε το καρέ, και ό,τι ακολουθεί είναι παύση (αραιή ροδέλα, σταματημένο ποντίκι) και όχι αργό μηχάνημα.
   */
  function sfygmos(t) {
    if (metrisi || seMetrisi || !anoixto) return;
    grapse(t - anoixto, kinithike || xeirizetai());   // σύρσιμο με ακίνητο ενδιάμεσο καρέ: ίδια κίνηση, δεν μηδενίζει τα αργά
    anoixto = 0;
    anameneStasi(Math.max(anamoni(), (P.anamoniKare - 1) * teleytaioMs));   // το ένα πέρασε ήδη
  }

  /** Μόνο όταν η εικόνα είναι τώρα ελαφριά: αλλιώς δεν υπάρχει πλήρης να γυρίσει. */
  const anamoni = () => (ctx.elafry || ctx.xorisAkmes ? anamoniPlirous(plirisMs, stopMs, P.anamoniPlirousMs) : stopMs);

  function anameneStasi(ms) {
    clearTimeout(timer);
    const perithorio = Math.min(ms, Math.max(stopMs, P.kratimaMs));
    timer = setTimeout(() => {
      if (metrisi) return;
      kratima += perithorio;
      // καρέ σε εξέλιξη (πιο αργό από τον χρονοδιακόπτη), ή ο χρήστης κρατά ακόμη το κουμπί της περιστροφής: δεν σταμάτησε
      if (ctx.perimeneiKare?.() || ((xeirizetai() || (ctx.ploigisi?.patimeno && (ctx.elafry || ctx.xorisAkmes))) && kratima < P.kratimaMs)) { anameneStasi(ctx.ploigisi?.ypoloipoZoum || stopMs); return; }
      // ανοιχτό διάστημα χωρίς σφυγμό: δεν ξέρουμε αν τελείωσε το καρέ, άρα το μέτρημα συνεχίζει στο επόμενο
      if (!anoixto) { prosfata = []; kinithike = false; mnimi.telos(synolo); telosKinisis(); }
      diastimata = []; cpu = []; teleytaio = 0;
      plirisEikona();
    }, perithorio);
  }

  function telosKinisis() {
    const k = { argi: kinisiArgi, grigora: xasimo ? 0 : grigora };
    kinisiArgi = xasimo = false; grigora = 0; analysi.telos();
    if (prosarmogi && !seMetrisi) ctx.poiotita3d?.kinisi(k);
  }

  /** Πίσω στην πλήρη εικόνα τώρα: όταν σταματά η κίνηση, και πριν από κάθε στιγμιότυπο (ποτέ με κρυμμένα κουφώματα). */
  function plirisEikona() {
    if (seMetrisi) return;
    if (ctx.xorisAkmes || ctx.elafry) epistrofi = { akmes: !!ctx.xorisAkmes, koufomata: !!ctx.elafry, oristiki: kratima >= P.kratimaMs };
    xorisAkmes(false);
    if (ctx.elafry) { elafry(false); ctx.zitaSxediasi(); }
  }

  const eggrafo = ctx.canvas?.ownerDocument;
  eggrafo?.addEventListener?.('visibilitychange', diakopi, { signal: ctx.signal });
  ctx.anaFortosi?.push(diakopi);   // η φόρτωση ορόφου κρατά την οθόνη: δεν είναι χρόνος σχεδίασης

  /** Μία λειτουργία: αυτόματη περιστροφή 360° γύρω από τον στόχο σε `diarkeia` ms, σχεδίαση σε ΚΑΘΕ καρέ. */
  function peristrofiMetrisis(diarkeia) {
    return new Promise(ok => {
      const d = [], c = [], infos = [];
      let t0 = null, tp = null;
      const stoxos = ctx.controls.target.clone(), arxi = ctx.camera.position.clone().sub(stoxos);
      metrisi = {
        kare(t, ms, info) {
          if (t0 == null) { t0 = t; tp = t; return; }
          d.push(t - tp); c.push(ms); infos.push(info); tp = t;
        },
      };
      const vima = t => {
        if (t0 != null) {
          const x = Math.min(1, (t - t0) / diarkeia);
          ctx.camera.position.copy(stoxos).add(arxi.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), x * 2 * Math.PI));
          ctx.camera.lookAt(stoxos);
          ctx.ploigisi.kontaMakria();
          if (x >= 1) {
            ctx.proSxediasi.splice(ctx.proSxediasi.indexOf(vima), 1);
            metrisi = null;
            const st = statistikaKare(d), last = infos[infos.length - 1] || {};
            ok({ ...st, cpu_mesos_ms: Math.round(c.reduce((a, b) => a + b, 0) / Math.max(1, c.length) * 100) / 100, calls: last.calls, trigwna: last.trigwna });
            return false;
          }
        }
        return true;
      };
      ctx.proSxediasi.push(vima);
      ctx.zitaSxediasi();
    });
  }

  /** Ανάλυση της δοκιμής «pixel ή τρίγωνα»: κλάσμα της κανονικής, το διαβάζει ο πυρήνας (megethos). */
  function klimakaAnalysis(k) {
    if ((ctx.klimakaAnalysis ?? 1) === k) return;
    ctx.klimakaAnalysis = k;
    ctx.megethos();
  }

  return {
    katagrafi, prinTiSxediasi, sfygmos, diakopi, plirisEikona,
    /** Καταστροφή του viewer: κανένας χρονοδιακόπτης δεν τρέχει μετά (θα άγγιζε σκηνή που δεν υπάρχει). */
    katastrofi() { clearTimeout(timer); timer = null; metrisi = null; seMetrisi = false; },
    api: {
      /**
       * akmes: false = όπως σε αργό υπολογιστή όσο κινείται η εικόνα. Μέτρηση επιδόσεων: για κάθε λειτουργία, φόρτωση, όψη 3D, περιστροφή `diarkeia` ms. Επιστρέφει αναφορά.
       * misiAnalysi: true = και δεύτερη περιστροφή σε μισή ανάλυση (klimakaDokimis). Αν ο χρόνος πέσει πολύ φταίνε τα pixel, αλλιώς τα τρίγωνα (aitia).
       */
      async metrisi({ leitourgies = ['one', 'upto', 'all'], diarkeia = 10000, elafry: meElafry = false, akmes = true, misiAnalysi = false } = {}) {
        if (seMetrisi) throw new Error('τρέχει ήδη μέτρηση');
        const prin = { leitourgia: ctx.leitourgia, kamera: ctx.ploigisi.katastasi(), prosarmogi };
        clearTimeout(timer); teleytaio = 0; diakopi(); mnimi.xana();
        seMetrisi = true; prosarmogi = false; ctx.klimakaKinisis = 1; elafry(!!meElafry); xorisAkmes(!akmes);
        const apotelesmata = [];
        try {
          for (const l of leitourgies) {
            ctx.ev.emit('katastasi', `Μέτρηση επιδόσεων: «${l}»…`);
            ctx.leitourgia = l;
            await ctx.enimerosi();
            ctx.ploigisi.estiasi('iso', false);
            await new Promise(r => setTimeout(r, 300));   // να ησυχάσει η GPU μετά τη φόρτωση
            const st = await peristrofiMetrisis(diarkeia), apotelesma = { leitourgia: l, orofos: ctx.orofos, orofoi: ctx.oratoi(), ...st, perna_30: st.fps >= ORIO_FPS };
            if (misiAnalysi) {
              klimakaAnalysis(P.klimakaDokimis);
              await new Promise(r => setTimeout(r, 300));
              const misi = await peristrofiMetrisis(diarkeia);
              klimakaAnalysis(1);
              Object.assign(apotelesma, { misi_analysi: { klimaka: P.klimakaDokimis, ...misi }, ...aitiaArgis(st, misi, P.klimakaDokimis, ORIO_AKMON_FPS, P.orioPixel) });
            }
            apotelesmata.push(apotelesma);
          }
        } finally {
          seMetrisi = false; prosarmogi = prin.prosarmogi;
          klimakaAnalysis(1); elafry(false); xorisAkmes(false);
          ctx.leitourgia = prin.leitourgia;
          await ctx.enimerosi();
          ctx.ploigisi.orise(prin.kamera, false);
          ctx.ev.emit('katastasi', '');
        }
        const anafora = { xronos: new Date().toISOString(), ...plirofories(), diarkeia_ms: diarkeia, elafry: !!meElafry, akmes: !!akmes, emfanisi: ctx.emfanisi.api(), stoxos_fps: 60, orio_fps: ORIO_FPS, apotelesmata };
        ctx.ev.emit('metrisi', anafora);
        return anafora;
      },
      prosarmogi(on = !prosarmogi) { prosarmogi = !!on; if (!on) { elafry(false); xorisAkmes(false); } return prosarmogi; },
      plirofories,
    },
  };
}
