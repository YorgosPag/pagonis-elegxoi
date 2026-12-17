// Μικρή δεύτερη σκηνή σε γωνία του ΙΔΙΟΥ canvas (κύβος, σύμβολο αξόνων): ακολουθεί τον προσανατολισμό της κάμερας, πάνω από το
// μοντέλο, χωρίς τις τομές του. Μετά αφήνει τον renderer όπως τον βρήκε.
/** o = {x, y, w, h} του τετραγώνου από πάνω αριστερά και {W, H} του canvas, σε px CSS. */
export function sxediaseGwnia(rr, skini, kam, camera, o) {
  kam.position.set(0, 0, 3).applyQuaternion(camera.quaternion);
  kam.quaternion.copy(camera.quaternion);
  const plana = rr.clippingPlanes, ac = rr.autoClear;
  rr.clippingPlanes = []; rr.autoClear = false;
  rr.setScissorTest(true);
  rr.setViewport(o.x, o.H - o.y - o.h, o.w, o.h);
  rr.setScissor(o.x, o.H - o.y - o.h, o.w, o.h);
  rr.clearDepth();
  rr.render(skini, kam);
  rr.setScissorTest(false);
  rr.setViewport(0, 0, o.W, o.H);
  rr.clippingPlanes = plana; rr.autoClear = ac;
}
