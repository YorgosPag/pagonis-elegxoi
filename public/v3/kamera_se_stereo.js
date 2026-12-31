// ΣΗΜΕΙΑ-ΕΤΙΚ-02: η κάμερα μέσα σε συμπαγές στοιχείο (τοίχο, πλάκα) ή κολλημένη πάνω του δείχνει μόνο ένα γκρι χρώμα. Το module το
// βρίσκει στο τέλος της κίνησης και η σελίδα προσφέρει τη «Γενική» όψη. Η κάμερα δεν μετακινείται μόνη της: όποιος
// περνά επίτηδες μέσα από τοίχο δεν χάνει τη θέση του. Το THREE εγχέεται.

/** KONTA_M: απόσταση (μ.) κάτω από την οποία η κάμερα μετρά ως κολλημένη· AKRO: πόσο κοντά στις γωνίες της οθόνης (0–1). */
export const PROEPILOGES_STEREOU = Object.freeze({ KONTA_M: 0.25, AKRO: 0.8 });

/**
 * Μέσα σε ποιο κλειστό στερεό είναι το σημείο; Σε τρεις κάθετες ακτίνες, η πρώτη όψη του ίδιου στοιχείου φαίνεται από πίσω.
 * meshes: [{mesh, kleidi(face) → κλειδί στοιχείου, null = δεν μετρά (κρυφό)}]. → κλειδί | null
 */
export function stereoGyro({ THREE, meshes, thesi }) {
  const rc = new THREE.Raycaster(), kath = new THREE.Vector3(), objs = meshes.map(m => m.mesh), tou = new Map(meshes.map(m => [m.mesh, m]));
  let ypopsifia = null;
  const ylika = new Map();
  for (const o of objs) for (const m of [o.material].flat()) if (!ylika.has(m)) ylika.set(m, m.side);
  for (const m of ylika.keys()) m.side = THREE.DoubleSide;
  try {
    for (const dir of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) {
      rc.set(thesi, new THREE.Vector3(...dir));
      const eidame = new Set(), mesa = new Set();
      for (const h of rc.intersectObjects(objs, false)) {
        const k = tou.get(h.object).kleidi(h.face);
        if (k == null || eidame.has(k)) continue;
        eidame.add(k);
        if (kath.copy(h.face.normal).transformDirection(h.object.matrixWorld).dot(rc.ray.direction) > 0) mesa.add(k);
      }
      ypopsifia = ypopsifia ? new Set([...ypopsifia].filter(k => mesa.has(k))) : mesa;
      if (!ypopsifia.size) return null;
    }
  } finally { for (const [m, s] of ylika) m.side = s; }
  return [...ypopsifia][0];
}

/** Κολλημένη: στο κέντρο και κοντά στις τέσσερις γωνίες της οθόνης, το πρώτο αδιαφανές είναι πιο κοντά από KONTA_M. */
export function kollimeni({ THREE, aktina }) {
  const a = PROEPILOGES_STEREOU.AKRO;
  return [[0, 0], [-a, -a], [a, -a], [-a, a], [a, a]].every(([x, y]) => {
    const h = aktina(new THREE.Vector2(x, y))[0];
    return !!h && !h.tzami && h.apostasi < PROEPILOGES_STEREOU.KONTA_M;
  });
}

/** Χωρίς εικόνα; Μόνο στην προοπτική και όχι στα «ημιδιάφανα». fl: οι όροφοι του v3 (eswteriko.FL)· kryfo: το κανάλι των κρυφών. */
export function xorisEikona({ THREE, camera, fl, plana = [], aktina, diafanes = false, kryfo = 0 }) {
  if (!camera || camera.isOrthographicCamera || diafanes) return false;
  const thesi = camera.getWorldPosition(new THREE.Vector3());
  if (plana.every(p => p.distanceToPoint(thesi) >= 0)) {
    const meshes = [];
    for (const rec of fl.values()) {
      if (!rec.kat || !rec.group.visible) continue;
      for (const mesh of rec.meshes) {
        if (!mesh.visible || mesh.userData.tzami) continue;
        const fa = mesh.geometry.getAttribute('_feature_id_0');
        meshes.push({ mesh, kleidi: f => { const id = fa ? Math.round(fa.getX(f.a)) : 0; return rec.kat.get(id, kryfo) ? null : `${rec.id}|${id}`; } });
      }
    }
    if (stereoGyro({ THREE, meshes, thesi }) != null) return true;
  }
  return kollimeni({ THREE, aktina });
}

/** Το μήνυμα με το κουμπί «Γενική», πάνω στο 3D. geniki(): η γενική όψη της σελίδας. → {deixe(nai), katastrofi()} */
export function minimaStereou(doc, goneas, { keimeno, koumpi, geniki }) {
  const d = doc.createElement('div'), t = doc.createElement('span'), b = doc.createElement('button');
  d.className = 'meleti-v3-stereo'; d.hidden = true; d.setAttribute('role', 'status');
  d.style.cssText = 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:4;max-width:80%;padding:var(--sp-2);'
    + 'border-radius:var(--r-sm);background:var(--card);color:var(--ink);border:1px solid var(--line);font:var(--fw-regular) var(--fs-xs)/1.4 var(--font);text-align:center';
  t.textContent = keimeno;
  b.type = 'button'; b.className = 'k-btn k-btn--kyrio'; b.textContent = koumpi; b.style.marginLeft = 'var(--sp-2)';
  b.onclick = () => { d.hidden = true; geniki(); };
  d.append(t, b); goneas.append(d);
  return { stoixeio: d, deixe(nai) { d.hidden = !nai; }, katastrofi: () => d.remove() };
}
