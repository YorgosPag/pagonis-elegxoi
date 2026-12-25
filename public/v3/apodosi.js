// Επιδόσεις (σημ. 20): μετρητής καρέ όσο κινείται η εικόνα (χρόνος καρέ από requestAnimationFrame, draw calls, τρίγωνα),
// μέτρηση με ένα κουμπί (αυτόματη περιστροφή 10″ ανά λειτουργία Μόνο / Ως εδώ / Όλο) και προοδευτική λεπτομέρεια:
// αν όσο κινείται πέσει κάτω από 30 καρέ/″, κρύβονται κουφώματα και κάγκελα και το pixel ratio πέφτει στο 1 ώσπου να σταματήσει.
import * as THREE from 'three';
import { statistikaKare } from './logiki.js';

const PARATHYRO_MS = 1500, SYNEXEIA_MS = 120, STOP_MS = 300, ORIO_FPS = 30;
/** Χρόνοι του μετρητή (ADR-01 σημ. 5): ανά σελίδα με ctx.parametroi· οι σταθερές πάνω = ψευδώνυμα. */
export const PROEPILOGES_APODOSIS = Object.freeze({ parathyroMs: PARATHYRO_MS, synexeiaMs: SYNEXEIA_MS, stopMs: STOP_MS });
const ORIO_AKMON_FPS = 50, KARE_AKMON = 10;   // κάτω από αυτό, σε 10 συνεχόμενα καρέ, οι ακμές σβήνουν όσο κινείται η εικόνα

export function apodosi(ctx) {
  const { renderer } = ctx;
  const { parathyroMs, synexeiaMs, stopMs } = { ...PROEPILOGES_APODOSIS, ...ctx.parametroi };
  let teleytaio = 0, diastimata = [], cpu = [], timer = null, teleytaiaEkpompi = 0;
  let prosarmogi = true, metrisi = null, seMetrisi = false;   // seMetrisi: όλη η μέτρηση, και ανάμεσα στις λειτουργίες
  const argoi = new Set();   // όροφος + λειτουργία που αποδείχτηκαν αργοί: εκεί οι ακμές σβήνουν από την αρχή της κίνησης

  function plirofories() {
    const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
    return {
      gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
      browser: globalThis.navigator?.userAgent || '',
      canvas: [ctx.canvas.clientWidth, ctx.canvas.clientHeight],
      pixelRatio: renderer.getPixelRatio(),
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

  /** Από τον πυρήνα, σε κάθε καρέ που σχεδιάζεται. t = χρόνος rAF, ms = χρόνος CPU του render. */
  function katagrafi(t, ms) {
    const info = { calls: ctx.info?.calls ?? 0, trigwna: ctx.info?.triangles ?? 0 };
    if (metrisi) { metrisi.kare(t, ms, info); return; }
    if (seMetrisi) return;   // το «σταμάτησε η κίνηση» θα άλλαζε ακμές / ελαφριά λειτουργία λίγο πριν από τη μέτρηση
    if (teleytaio && t - teleytaio < synexeiaMs) {
      diastimata.push(t - teleytaio); cpu.push(ms);
      const synolo = `${ctx.orofos}|${ctx.leitourgia}`, d = diastimata.slice(-KARE_AKMON);
      if (!ctx.xorisAkmes && d.length === KARE_AKMON && 1000 * d.length / d.reduce((a, b) => a + b, 0) < ORIO_AKMON_FPS) argoi.add(synolo);
      if (prosarmogi && argoi.has(synolo)) xorisAkmes(true);
    }
    teleytaio = t;
    // κρατάμε μόνο το τελευταίο παράθυρο
    let s = 0;
    for (let i = diastimata.length - 1; i >= 0; i--) { s += diastimata[i]; if (s > parathyroMs) { diastimata = diastimata.slice(i); cpu = cpu.slice(i); break; } }
    if (diastimata.length >= 20 && t - teleytaiaEkpompi > 500) {
      teleytaiaEkpompi = t;
      const st = statistikaKare(diastimata);
      ctx.ev.emit('apodosi', { ...st, cpu_ms: Math.round(cpu.reduce((a, b) => a + b, 0) / cpu.length * 10) / 10, ...info, elafry: !!ctx.elafry });
      if (prosarmogi && !ctx.elafry && s >= 1000 && st.fps < ORIO_FPS) elafry(true);
    }
    clearTimeout(timer);
    timer = setTimeout(() => { if (metrisi) return; diastimata = []; cpu = []; teleytaio = 0; xorisAkmes(false); if (ctx.elafry) { elafry(false); ctx.zitaSxediasi(); } }, stopMs);
  }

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

  return {
    katagrafi,
    /** Καταστροφή του viewer: κανένας χρονοδιακόπτης δεν τρέχει μετά (θα άγγιζε σκηνή που δεν υπάρχει). */
    katastrofi() { clearTimeout(timer); timer = null; metrisi = null; seMetrisi = false; },
    api: {
      /** akmes: false = όπως σε αργό υπολογιστή όσο κινείται η εικόνα. Μέτρηση επιδόσεων: για κάθε λειτουργία, φόρτωση, όψη 3D, περιστροφή `diarkeia` ms. Επιστρέφει αναφορά. */
      async metrisi({ leitourgies = ['one', 'upto', 'all'], diarkeia = 10000, elafry: meElafry = false, akmes = true } = {}) {
        if (seMetrisi) throw new Error('τρέχει ήδη μέτρηση');
        const prin = { leitourgia: ctx.leitourgia, kamera: ctx.ploigisi.katastasi(), prosarmogi };
        clearTimeout(timer); diastimata = []; cpu = []; teleytaio = 0;
        seMetrisi = true; prosarmogi = false; elafry(!!meElafry); xorisAkmes(!akmes);
        const apotelesmata = [];
        try {
          for (const l of leitourgies) {
            ctx.ev.emit('katastasi', `Μέτρηση επιδόσεων: «${l}»…`);
            ctx.leitourgia = l;
            await ctx.enimerosi();
            ctx.ploigisi.estiasi('iso', false);
            await new Promise(r => setTimeout(r, 300));   // να ησυχάσει η GPU μετά τη φόρτωση
            const st = await peristrofiMetrisis(diarkeia);
            apotelesmata.push({ leitourgia: l, orofos: ctx.orofos, orofoi: ctx.oratoi(), ...st, perna_30: st.fps >= ORIO_FPS });
          }
        } finally {
          seMetrisi = false; prosarmogi = prin.prosarmogi;
          elafry(false); xorisAkmes(false);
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
