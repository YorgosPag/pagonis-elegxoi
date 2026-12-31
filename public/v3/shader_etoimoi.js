// 3D-ΕΛΑΦ-03 (ADR-0036): οι shaders ενός αντικειμένου μεταγλωττίζονται ΠΡΙΝ φανεί, χωρίς να περιμένει η σελίδα. Αλλιώς το πρώτο καρέ του
// σταματά στο getProgramInfoLog ώσπου να τελειώσει η κάρτα γραφικών (μετρημένο: ως 97 % του πρώτου καρέ με ακμές).
// Η πρώτη χρήση ενός shader ρωτά την κάρτα και περιμένει ΟΛΑ όσα έχει στην ουρά της, και το προηγούμενο καρέ. Γι' αυτό, μετά τη
// μεταγλώττιση, περιμένουμε και την ουρά με fenceSync (όπως το readRenderTargetPixelsAsync του three.js), χωρίς να σταματά η σελίδα.
// Όπως το WebGLRenderer.compileAsync του three.js (KHR_parallel_shader_compile), με όριο χρόνου και τέλος όταν κλείνει ο viewer.

/** elegxosMs: κάθε πόσο ρωτά αν τελείωσαν (όπως το three.js) · orioMs: μετά από τόσο προχωρά έτσι κι αλλιώς, με το παλιό κόστος. */
export const PROEPILOGES_SHADER = Object.freeze({ elegxosMs: 10, orioMs: 10_000 });

/**
 * ctx: {renderer, scene, camera, parametroi} · telos(): έκλεισε ο viewer.
 * → etoimoi(omada, stoxos = null): Promise<boolean>. omada: αντικείμενο με τα υλικά του, μέσα ή έξω από τη σκηνή (τα φώτα είναι της σκηνής).
 * stoxos: το render target όπου θα σχεδιαστεί· αλλάζει το πρόγραμμα. false = δεν πρόλαβε ή έκλεισε.
 */
export function shaderEtoimoi(ctx, telos = () => false) {
  const P = { ...PROEPILOGES_SHADER, ...ctx.parametroi }, { renderer } = ctx, etoima = new WeakSet();   // προγράμματα που περίμεναν ήδη: δεύτερος όροφος με τα ίδια υλικά δεν περιμένει
  return async function etoimoi(omada, stoxos = null) {
    if (telos()) return false;
    const prin = renderer.getRenderTarget();
    try { renderer.setRenderTarget(stoxos); renderer.compile(omada, ctx.camera, ctx.scene); } finally { renderer.setRenderTarget(prin); }
    const nea = renderer.info.programs.filter(p => !etoima.has(p));
    if (!nea.length) return true;
    const eos = performance.now() + P.orioMs;
    const perimene = async etoimo => {
      while (!etoimo()) {
        if (performance.now() > eos) return false;
        await new Promise(ok => setTimeout(ok, P.elegxosMs));
        if (telos()) return false;
      }
      return true;
    };
    if (!await perimene(() => nea.every(p => p.isReady()))) return false;
    const gl = renderer.getContext(), sima = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (!sima) return true;   // χάθηκε το context: τίποτα να περιμένουμε
    gl.flush();
    try {
      if (!await perimene(() => gl.clientWaitSync(sima, 0, 0) !== gl.TIMEOUT_EXPIRED)) return false;
    } finally { gl.deleteSync(sima); }
    for (const p of nea) etoima.add(p);
    return true;
  };
}
