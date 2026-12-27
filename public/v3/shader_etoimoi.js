// 3D-ΕΛΑΦ-03 (ADR-0036): οι shaders ενός αντικειμένου μεταγλωττίζονται ΠΡΙΝ φανεί, χωρίς να περιμένει η σελίδα. Αλλιώς το πρώτο καρέ του
// σταματά στο getProgramInfoLog ώσπου να τελειώσει η κάρτα γραφικών (μετρημένο: ως 97 % του πρώτου καρέ με ακμές).
// Όπως το WebGLRenderer.compileAsync του three.js (KHR_parallel_shader_compile), με όριο χρόνου και τέλος όταν κλείνει ο viewer.

/** elegxosMs: κάθε πόσο ρωτά αν τελείωσαν (όπως το three.js) · orioMs: μετά από τόσο προχωρά έτσι κι αλλιώς, με το παλιό κόστος. */
export const PROEPILOGES_SHADER = Object.freeze({ elegxosMs: 10, orioMs: 10_000 });

/**
 * ctx: {renderer, scene, camera, parametroi} · telos(): έκλεισε ο viewer.
 * → etoimoi(omada, stoxos = null): Promise<boolean>. omada: αντικείμενο με τα υλικά του, μέσα ή έξω από τη σκηνή (τα φώτα είναι της σκηνής).
 * stoxos: το render target όπου θα σχεδιαστεί· αλλάζει το πρόγραμμα. false = δεν πρόλαβε ή έκλεισε.
 */
export function shaderEtoimoi(ctx, telos = () => false) {
  const P = { ...PROEPILOGES_SHADER, ...ctx.parametroi }, { renderer } = ctx;
  return async function etoimoi(omada, stoxos = null) {
    if (telos()) return false;
    const prin = renderer.getRenderTarget();
    try { renderer.setRenderTarget(stoxos); renderer.compile(omada, ctx.camera, ctx.scene); } finally { renderer.setRenderTarget(prin); }
    for (const eos = performance.now() + P.orioMs; !renderer.info.programs.every(p => p.isReady());) {
      if (performance.now() > eos) return false;
      await new Promise(ok => setTimeout(ok, P.elegxosMs));
      if (telos()) return false;
    }
    return true;
  };
}
