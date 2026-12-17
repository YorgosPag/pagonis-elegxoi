// Επιδόσεις (σημ. 20): μετρητής καρέ όσο κινείται η εικόνα (χρόνος καρέ από requestAnimationFrame, draw calls, τρίγωνα),
// μέτρηση με ένα κουμπί (αυτόματη περιστροφή 10″ ανά λειτουργία Μόνο / Ως εδώ / Όλο) και προοδευτική λεπτομέρεια:
// αν όσο κινείται πέσει κάτω από 30 καρέ/″, κρύβονται κουφώματα και κάγκελα και το pixel ratio πέφτει στο 1 ώσπου να σταματήσει.
import * as THREE from 'three';
import { statistikaKare } from './logiki.js';

const PARATHYRO_MS = 1500, SYNEXEIA_MS = 120, STOP_MS = 300, ORIO_FPS = 30;

export function apodosi(ctx) {
  const { renderer, camera } = ctx;
  let teleytaio = 0, diastimata = [], cpu = [], timer = null, teleytaiaEkpompi = 0;
  let prosarmogi = true, metrisi = null;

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

  /** Από τον πυρήνα, σε κάθε καρέ που σχεδιάζεται. t = χρόνος rAF, ms = χρόνος CPU του render. */
  function katagrafi(t, ms) {
    const info = { calls: ctx.info?.calls ?? 0, trigwna: ctx.info?.triangles ?? 0 };
    if (metrisi) { metrisi.kare(t, ms, info); return; }
    if (teleytaio && t - teleytaio < SYNEXEIA_MS) { diastimata.push(t - teleytaio); cpu.push(ms); }
    teleytaio = t;
    // κρατάμε μόνο το τελευταίο παράθυρο
    let s = 0;
    for (let i = diastimata.length - 1; i >= 0; i--) { s += diastimata[i]; if (s > PARATHYRO_MS) { diastimata = diastimata.slice(i); cpu = cpu.slice(i); break; } }
    if (diastimata.length >= 20 && t - teleytaiaEkpompi > 500) {
      teleytaiaEkpompi = t;
      const st = statistikaKare(diastimata);
      ctx.ev.emit('apodosi', { ...st, cpu_ms: Math.round(cpu.reduce((a, b) => a + b, 0) / cpu.length * 10) / 10, ...info, elafry: !!ctx.elafry });
      if (prosarmogi && !ctx.elafry && s >= 1000 && st.fps < ORIO_FPS) elafry(true);
    }
    clearTimeout(timer);
    timer = setTimeout(() => { if (metrisi) return; diastimata = []; cpu = []; teleytaio = 0; if (ctx.elafry) { elafry(false); ctx.zitaSxediasi(); } }, STOP_MS);
  }

  /** Μία λειτουργία: αυτόματη περιστροφή 360° γύρω από τον στόχο σε `diarkeia` ms, σχεδίαση σε ΚΑΘΕ καρέ. */
  function peristrofiMetrisis(diarkeia) {
    return new Promise(ok => {
      const d = [], c = [], infos = [];
      let t0 = null, tp = null;
      const stoxos = ctx.controls.target.clone(), arxi = camera.position.clone().sub(stoxos);
      metrisi = {
        kare(t, ms, info) {
          if (t0 == null) { t0 = t; tp = t; return; }
          d.push(t - tp); c.push(ms); infos.push(info); tp = t;
        },
      };
      const vima = t => {
        if (t0 != null) {
          const x = Math.min(1, (t - t0) / diarkeia);
          camera.position.copy(stoxos).add(arxi.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), x * 2 * Math.PI));
          camera.lookAt(stoxos);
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
    katastrofi() { clearTimeout(timer); timer = null; metrisi = null; },
    api: {
      /** Μέτρηση επιδόσεων: για κάθε λειτουργία, φόρτωση, όψη 3D, περιστροφή `diarkeia` ms. Επιστρέφει αναφορά. */
      async metrisi({ leitourgies = ['one', 'upto', 'all'], diarkeia = 10000, elafry: meElafry = false } = {}) {
        if (metrisi) throw new Error('τρέχει ήδη μέτρηση');
        const prin = { leitourgia: ctx.leitourgia, kamera: ctx.ploigisi.katastasi(), prosarmogi };
        clearTimeout(timer); diastimata = []; cpu = []; teleytaio = 0;
        prosarmogi = false; elafry(!!meElafry);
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
          prosarmogi = prin.prosarmogi;
          elafry(false);
          ctx.leitourgia = prin.leitourgia;
          await ctx.enimerosi();
          ctx.ploigisi.metavasiSe(new THREE.Vector3(...prin.kamera.stoxos), new THREE.Vector3(...prin.kamera.thesi), true);
          ctx.ev.emit('katastasi', '');
        }
        const anafora = { xronos: new Date().toISOString(), ...plirofories(), diarkeia_ms: diarkeia, elafry: !!meElafry, stoxos_fps: 60, orio_fps: ORIO_FPS, apotelesmata };
        ctx.ev.emit('metrisi', anafora);
        return anafora;
      },
      prosarmogi(on = !prosarmogi) { prosarmogi = !!on; if (!on) elafry(false); return prosarmogi; },
      plirofories,
    },
  };
}
