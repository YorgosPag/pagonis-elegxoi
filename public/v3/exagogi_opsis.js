// ΣΥΓ-07: εξαγωγή της όψης του 3D (Autodesk Viewer: Snapshot / Print · Navisworks: Image export).
//   · PNG ×1 / ×2 / ×4 του μεγέθους της οθόνης, με όριο ό,τι αντέχει η κάρτα γραφικών.
//   · PDF A4 / A3 οριζόντιο: πλαίσιο ISO 5457 και πινακίδα ISO 7200. Η σελίδα στήνεται σε canvas → JPEG → PDF 1.4
//     (χωρίς βιβλιοθήκη). Κλίμακα γράφεται μόνο σε κάτοψη / όψη (ορθογραφική, κατά άξονα)· αλλιώς «Χωρίς κλίμακα».
//   · Η εικόνα βγαίνει από το ctx.stigmiotypo: το ίδιο στιγμιότυπο με το BCF των θεμάτων.
// Το κουμπί «Εξαγωγή» μπαίνει στη γραμμή του grammi_epilogis.js, άρα το module φτιάχνεται μετά από αυτήν.

export const KLIMAKES = [1, 2, 4];
export const SELIDES = Object.freeze({ A4: [297, 210], A3: [420, 297] });   // mm, οριζόντια (ISO 216)
const PERITHORIO = { aristera: 20, alla: 10 };                             // ISO 5457
const PINAKIDA = { platos: 180, grammi: 8 };                               // ISO 7200: πλάτος 180 mm
const DPI = 200;
// ΠΑΡ-01: ορθογραφική όψη / κάτοψη όταν η κατεύθυνση της κάμερας απέχει από άξονα λιγότερο από ~2.6° (|συνιστώσα| > 0.999)
const ANOXI_AXONA = 0.999;
// ΠΑΡ-01: κλίμακα του στιγμιότυπου [ελάχιστη, μέγιστη] και περιθώριο (mm) που αφαιρείται από το πλάτος της σελίδας
const STIGMIOTYPO = Object.freeze({ elaxisti: 1, megisti: 4, perithorioMm: 30 });
const POIOTITA_JPEG = 0.92;
// ΠΑΡ-01: γράμματα της πινακίδας (mm): ετικέτα / τιμή, μέγεθος και γραμμή βάσης· εσοχή από την αριστερή πλευρά του κελιού
const GRAMMATA = Object.freeze({ etiketa: { megethos: 1.8, vasi: 2.4 }, timi: { megethos: 3.5, vasi: 6.6 }, esoxi: 1.2 });

/** Η μεγαλύτερη κλίμακα ≤ `klimaka` με την οποία καμία πλευρά δεν περνά το `orio` (px). */
export const klimakaStoOrio = (w, h, klimaka, orio) => Math.min(klimaka, orio / Math.max(w, h));

/** Σχεδιάζει και διαβάζει τον canvas σε `klimaka` × το τρέχον μέγεθος· μετά γυρίζει στο αρχικό. → data URL */
export function apotypose(ctx, sxediase, typos = 'image/png', klimaka = 1) {
  const { renderer, canvas } = ctx;
  if (klimaka === 1) { sxediase(); return canvas.toDataURL(typos); }
  const prin = renderer.getPixelRatio(), gl = renderer.getContext();
  const orio = Math.min(renderer.capabilities.maxTextureSize, gl.getParameter(gl.MAX_RENDERBUFFER_SIZE), ...gl.getParameter(gl.MAX_VIEWPORT_DIMS));
  try {
    renderer.setPixelRatio(klimakaStoOrio(canvas.width, canvas.height, klimaka, orio) * prin);
    // ο browser μπορεί να δώσει μικρότερο buffer από όσο ζητήθηκε (όριο επιφάνειας): χωρίς αυτό η εικόνα βγαίνει κομμένη
    if (gl.drawingBufferWidth < canvas.width || gl.drawingBufferHeight < canvas.height) {
      renderer.setPixelRatio(renderer.getPixelRatio() * Math.min(gl.drawingBufferWidth / canvas.width, gl.drawingBufferHeight / canvas.height));
    }
    sxediase();
    return canvas.toDataURL(typos);
  } finally {
    renderer.setPixelRatio(prin);
    sxediase();   // η αλλαγή μεγέθους καθάρισε την οθόνη
  }
}

export function bytesApoDataUrl(url) {
  const s = atob(url.slice(url.indexOf(',') + 1)), u = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  return u;
}

/** Έκδοση μοντέλου: 12 ψηφία από το sha256 των sha256 όλων των ορόφων του ευρετηρίου. «—» αν λείπει κάποιο. */
export async function apotypomaMontelou(orofoi) {
  if (!globalThis.crypto?.subtle || !orofoi?.length || !orofoi.every(o => o.sha256)) return '—';
  const keimeno = new TextEncoder().encode(orofoi.map(o => `${o.id}:${o.sha256}`).join('\n'));
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', keimeno))].slice(0, 6).map(b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Όνομα προβολής και κλίμακα. kateythynsi = μοναδιαία διεύθυνση της κάμερας (y = κατακόρυφος), oratoYpsos σε μέτρα,
 * ypsosMm = ύψος της εικόνας στο χαρτί.
 */
export function provoliKaiKlimaka({ prooptiki, kateythynsi, oratoYpsos, ypsosMm }) {
  if (prooptiki) return { provoli: 'Προοπτική', klimaka: 'Χωρίς κλίμακα' };
  const { x, y, z } = kateythynsi, katopsi = Math.abs(y) > ANOXI_AXONA;
  if (!katopsi && !(Math.max(Math.abs(x), Math.abs(z)) > ANOXI_AXONA)) return { provoli: 'Αξονομετρική', klimaka: 'Χωρίς κλίμακα' };
  return { provoli: katopsi ? 'Ορθογραφική κάτοψη' : 'Ορθογραφική όψη', klimaka: `1:${Math.round(oratoYpsos * 1000 / ypsosMm)} (εκτύπωση 100 %)` };
}

/** Οι γραμμές της πινακίδας (ISO 7200): κάθε γραμμή = 1 ή 2 πεδία [ετικέτα, τιμή]. */
export const pediaPinakidas = p => [
  [['Τίτλος', p.titlos]],
  [['Συμπληρωματικός τίτλος', p.ypotitlos]],
  [['Τύπος εγγράφου', 'Όψη 3D μοντέλου'], ['Έκδοση μοντέλου', p.ekdosi]],
  [['Προβολή', p.provoli], ['Κλίμακα', p.klimaka]],
  [['Ημερομηνία έκδοσης', p.imerominia], ['Φύλλο', '1/1']],
];

/** PDF 1.4 μίας σελίδας που είναι ολόκληρη μία εικόνα JPEG (pxW × pxH) σε μέγεθος mmW × mmH. */
export function pdfMeEikona(jpeg, pxW, pxH, [mmW, mmH]) {
  const kod = new TextEncoder(), meri = [], theseis = [];
  let mikos = 0;
  const vale = x => { const u = typeof x === 'string' ? kod.encode(x) : x; meri.push(u); mikos += u.length; };
  const antikeimeno = (...periexomeno) => { theseis.push(mikos); vale(`${theseis.length} 0 obj\n`); periexomeno.forEach(vale); vale('\nendobj\n'); };
  const pt = mm => (mm * 72 / 25.4).toFixed(2), w = pt(mmW), h = pt(mmH), roi = `q ${w} 0 0 ${h} 0 0 cm /Im0 Do Q`;
  vale('%PDF-1.4\n');
  vale(new Uint8Array([37, 226, 227, 207, 211, 10]));   // σχόλιο με δυαδικά bytes: δυαδικό αρχείο
  antikeimeno('<< /Type /Catalog /Pages 2 0 R >>');
  antikeimeno('<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  antikeimeno(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`);
  antikeimeno(`<< /Type /XObject /Subtype /Image /Width ${pxW} /Height ${pxH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`, jpeg, '\nendstream');
  antikeimeno(`<< /Length ${roi.length} >>\nstream\n${roi}\nendstream`);
  const xref = mikos;
  vale(`xref\n0 ${theseis.length + 1}\n0000000000 65535 f \n${theseis.map(t => `${String(t).padStart(10, '0')} 00000 n \n`).join('')}`);
  vale(`trailer\n<< /Size ${theseis.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  const u = new Uint8Array(mikos);
  let i = 0;
  for (const m of meri) { u.set(m, i); i += m.length; }
  return u;
}

/** Η σελίδα σε canvas: πλαίσιο, εικόνα (κρατώντας τις αναλογίες), πινακίδα κάτω δεξιά. Μονάδες σχεδίασης: mm. */
function selida(egg, eikona, [W, H], pedia) {
  const kamvas = egg.createElement('canvas'), k = DPI / 25.4;
  kamvas.width = Math.round(W * k); kamvas.height = Math.round(H * k);
  const g = kamvas.getContext('2d');
  g.scale(k, k);
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
  const x0 = PERITHORIO.aristera, y0 = PERITHORIO.alla, x1 = W - PERITHORIO.alla, y1 = H - PERITHORIO.alla;
  const ph = pedia.length * PINAKIDA.grammi, px = x1 - PINAKIDA.platos, py = y1 - ph;
  const s = Math.min((x1 - x0 - 2) / eikona.width, (py - y0 - 2) / eikona.height), ew = eikona.width * s, eh = eikona.height * s;
  g.drawImage(eikona, x0 + (x1 - x0 - ew) / 2, y0 + (py - y0 - eh) / 2, ew, eh);
  g.strokeStyle = g.fillStyle = '#000';
  g.lineWidth = 0.5; g.strokeRect(x0, y0, x1 - x0, y1 - y0); g.strokeRect(px, py, PINAKIDA.platos, ph);
  g.lineWidth = 0.18;
  pedia.forEach((grammi, i) => grammi.forEach(([etiketa, timi], j) => {
    const platos = PINAKIDA.platos / grammi.length, x = px + j * platos, y = py + i * PINAKIDA.grammi;
    g.strokeRect(x, y, platos, PINAKIDA.grammi);
    const { esoxi } = GRAMMATA;
    g.font = `${GRAMMATA.etiketa.megethos}px sans-serif`; g.fillText(etiketa, x + esoxi, y + GRAMMATA.etiketa.vasi, platos - 2 * esoxi);
    g.font = `${GRAMMATA.timi.megethos}px sans-serif`; g.fillText(String(timi), x + esoxi, y + GRAMMATA.timi.vasi, platos - 2 * esoxi);
  }));
  return { kamvas, ypsosEikonasMm: eh };
}

export function exagogiOpsis(ctx) {
  const { canvas, THREE, signal } = ctx, egg = canvas.ownerDocument, goneas = canvas.parentElement;
  const meProxeiro = () => { const k = ctx.proxeiro?.api?.katastasi(); return !!k && !k.prin && !k.apetyxe; };   // ADR-0044: το λέει και το αρχείο
  const onoma = katalixi => `opsi_3d_${meProxeiro() ? 'PROXEIRO_' : ''}${new Date().toLocaleString('sv').slice(0, 16).replace(' ', '_').replace(':', '')}.${katalixi}`;

  /** Η εξαγωγή βγαίνει με όλες τις ακμές, όποια «Ποιότητα 3D» κι αν έχει η οθόνη. */
  async function meOla(f) {
    const telos = ctx.poiotita3d?.plirisGia();
    try { await ctx.emfanisi?.akmesEtoimes?.(); return await f(); } finally { telos?.(); }
  }
  /** → {onoma, bytes, platos, ypsos} */
  const png = (klimaka = 1) => meOla(async () => {
    const bytes = bytesApoDataUrl(ctx.stigmiotypo('image/png', { klimaka })), ihdr = new DataView(bytes.buffer);
    return { onoma: onoma('png'), bytes, platos: ihdr.getUint32(16), ypsos: ihdr.getUint32(20) };
  });

  /** → {onoma, bytes, pedia} */
  const pdf = (megethos = 'A4') => meOla(async () => {
    const diastaseis = SELIDES[megethos];
    if (!diastaseis) throw new TypeError(`άγνωστο μέγεθος σελίδας: ${megethos}`);
    const klimaka = Math.min(STIGMIOTYPO.megisti, Math.max(STIGMIOTYPO.elaxisti, (diastaseis[0] - STIGMIOTYPO.perithorioMm) * DPI / 25.4 / canvas.width));
    const eikona = egg.createElement('img');
    eikona.src = ctx.stigmiotypo('image/png', { klimaka });
    // η κάμερα διαβάζεται μαζί με την εικόνα, πριν από κάθε άλλο await
    const cam = ctx.camera, prooptiki = !!cam.isPerspectiveCamera, kateythynsi = cam.getWorldDirection(new THREE.Vector3());
    const oratoYpsos = prooptiki ? 0 : (cam.top - cam.bottom) / cam.zoom;
    const fo = ctx.flo(ctx.orofos), pos = { one: 'μόνο', upto: 'ως και', all: 'όλοι οι όροφοι, τρέχων' }[ctx.leitourgia];
    const koina = { titlos: `${meProxeiro() ? 'ΠΡΟΧΕΙΡΟ. ' : ''}${ctx.r.titlos || egg.title || 'Μοντέλο κτιρίου'}`, ypotitlos: `Όροφος: ${pos} ${fo?.onoma || ctx.orofos}` };
    const ekdosi = await apotypomaMontelou(ctx.idx.orofoi);
    await eikona.decode();
    const pediaGia = ypsosMm => pediaPinakidas({ ...koina, ekdosi, imerominia: new Date().toLocaleDateString('sv'), ...provoliKaiKlimaka({ prooptiki, kateythynsi, oratoYpsos, ypsosMm }) });
    // το ύψος της εικόνας στο χαρτί δεν εξαρτάται από το κείμενο της πινακίδας: πρώτο πέρασμα για να μετρηθεί
    const pedia = pediaGia(selida(egg, eikona, diastaseis, pediaGia(1)).ypsosEikonasMm);
    const { kamvas } = selida(egg, eikona, diastaseis, pedia);
    const jpeg = bytesApoDataUrl(kamvas.toDataURL('image/jpeg', POIOTITA_JPEG));
    return { onoma: onoma('pdf'), bytes: pdfMeEikona(jpeg, kamvas.width, kamvas.height, diastaseis), pedia };
  });

  const api = { png, pdf };
  const grammi = goneas?.querySelector('.v3-grammi-epilogis');
  if (!grammi) return { api };

  // --- κουμπί «Εξαγωγή» και μενού
  const koumpi = (keimeno, klasi) => { const b = egg.createElement('button'); b.type = 'button'; b.textContent = keimeno; b.className = klasi; b.style.cursor = 'pointer'; return b; };
  const anoigma = koumpi('Εξαγωγή', 'v3-exagogi');
  anoigma.title = 'Εξαγωγή της όψης σε PNG ή PDF';
  anoigma.setAttribute('aria-haspopup', 'dialog');
  anoigma.setAttribute('aria-expanded', 'false');
  Object.assign(anoigma.style, { font: 'inherit', minHeight: 'max(30px, var(--stoxos-afis, 0px))', minWidth: 'var(--stoxos-afis, 0px)', padding: '2px 9px', border: '1px solid rgba(255,255,255,.35)', borderRadius: 'var(--r-sm)', background: 'transparent', color: 'inherit' });
  grammi.insertBefore(anoigma, grammi.querySelector('[role=status]'));

  const menou = egg.createElement('div');
  menou.className = 'v3-exagogi-menou';
  menou.setAttribute('role', 'dialog');
  menou.setAttribute('aria-label', 'Εξαγωγή όψης');
  menou.hidden = true;
  Object.assign(menou.style, {
    position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -50%)', zIndex: '5', maxWidth: 'calc(100% - 24px)',
    display: 'flex', flexDirection: 'column', gap: '6px', padding: '10px 14px', borderRadius: 'var(--r-md)', boxShadow: '0 2px 12px rgba(0,0,0,.35)',
    background: 'var(--paper)', color: 'var(--ink)', border: '1px solid var(--line)', font: 'var(--fw-regular) var(--fs-sm)/1.45 var(--font)',
  });
  const minyma = egg.createElement('div');
  minyma.setAttribute('role', 'status');

  function deixe(nai) {
    menou.hidden = !nai;
    menou.style.display = nai ? 'flex' : 'none';
    anoigma.setAttribute('aria-expanded', String(nai));
    minyma.textContent = '';
    (nai ? menou.querySelector('button') : anoigma).focus();
  }

  async function katevase(ftiaxe, typos) {
    minyma.textContent = 'Ετοιμάζω την εικόνα…';
    try {
      const { onoma: arxeio, bytes } = await ftiaxe();
      const url = URL.createObjectURL(new Blob([bytes], { type: typos })), a = egg.createElement('a');
      a.href = url; a.download = arxeio; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      minyma.textContent = `Κατέβηκε: ${arxeio}`;
    } catch (e) {
      console.error(e);
      minyma.textContent = `Η εξαγωγή απέτυχε: ${e.message}`;
    }
  }

  const epilogi = (keimeno, energeia, kleidi) => {
    const b = koumpi(keimeno, 'v3-exagogi-epilogi k-btn k-btn--pykno');
    if (kleidi) b.dataset.e = kleidi;   // το βρίσκει το μητρώο εντολών
    b.addEventListener('click', e => { e.stopPropagation(); energeia(); }, { signal });
    menou.append(b);
  };
  for (const k of KLIMAKES) epilogi(`PNG ×${k}`, () => katevase(() => png(k), 'image/png'));
  for (const m of Object.keys(SELIDES)) epilogi(`PDF ${m} με πινακίδα`, () => katevase(() => pdf(m), 'application/pdf'));
  epilogi('Κλείσιμο', () => deixe(false), 'kleisimo');
  menou.append(minyma);
  menou.style.display = 'none';
  goneas.append(menou);

  anoigma.addEventListener('click', e => { e.stopPropagation(); deixe(menou.hidden); }, { signal });
  menou.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); deixe(false); } }, { signal });
  signal.addEventListener('abort', () => { anoigma.remove(); menou.remove(); });

  return { api };
}
