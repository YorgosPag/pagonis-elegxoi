// Μέτρηση του ανοίγματος, μόνο με ?xronoi=1 στη διεύθυνση: πού πάει ο χρόνος κάθε μεγάλης εργασίας στο νήμα της σελίδας.
// Τυλίγει τις ακριβές κλήσεις του browser (JSON, γράψιμο και μέτρα του DOM, WebGL) και αθροίζει τον χρόνο τους ανά εργασία
// (Long Animation Frames). Γράφει ονόματα κλήσεων, id στοιχείων και χρόνους, ποτέ περιεχόμενο. Αποτέλεσμα: <pre id="xronoi">.

const KADOS_MS = 50;   // οι μικρές κλήσεις αθροίζονται ανά τόσα ms· μία μία θα γέμιζαν τη μνήμη

/** Αθροιστής: κάθε κλήση (όνομα, αρχή, διάρκεια) σε κάδους χρόνου. */
export function athroistis(kados = KADOS_MS) {
  const kadoi = new Map();   // κάδος → Map(όνομα → [ms, κλήσεις])
  const megales = [];        // όσες κρατούν πάνω από έναν κάδο, μία μία: στο κάθε διάστημα μετρά μόνο το κομμάτι τους που πέφτει μέσα
  return {
    vale(onoma, arxi, ms) {
      if (ms >= kados) { megales.push([onoma, arxi, ms]); return; }
      const k = Math.floor(arxi / kados); let m = kadoi.get(k); if (!m) kadoi.set(k, m = new Map());
      const x = m.get(onoma); if (x) { x[0] += ms; x[1]++; } else m.set(onoma, [ms, 1]);
    },
    /** Αθροίσματα ανάμεσα σε δύο στιγμές, τα μεγαλύτερα πρώτα: [[όνομα, ms, κλήσεις]]. */
    metaxy(apo, eos) {
      const s = new Map();
      for (const [k, m] of kadoi) if ((k + 1) * kados > apo && k * kados < eos) for (const [o, [ms, n]] of m) { const x = s.get(o) || [0, 0]; s.set(o, [x[0] + ms, x[1] + n]); }
      for (const [o, arxi, ms] of megales) { const k = Math.min(eos, arxi + ms) - Math.max(apo, arxi); if (k > 0) { const x = s.get(o) || [0, 0]; s.set(o, [x[0] + k, x[1] + 1]); } }
      return [...s].map(([o, [ms, n]]) => [o, ms, n]).sort((a, b) => b[1] - a[1]);
    },
  };
}

const s1 = ms => (ms / 1000).toFixed(1);
/** Μία γραμμή ανά μεγάλη εργασία, και κάτω από αυτήν ποιος την έφτιαξε και ποιες κλήσεις πήραν τον χρόνο. */
export function anafora(kare, athr, { orio = 300, orioKlisis = 20, plithos = 8 } = {}) {
  const l = [];
  for (const k of kare) {
    if (k.duration < orio) continue;
    const telos = k.startTime + k.duration, apodosi = k.renderStart ? telos - k.renderStart : 0, diataxi = k.styleAndLayoutStart ? telos - k.styleAndLayoutStart : 0;
    l.push(`${s1(k.startTime)} s: ${Math.round(k.duration)} ms (καρέ ${Math.round(apodosi)}, από αυτό στυλ/διάταξη/ζωγραφική ${Math.round(diataxi)})`);
    for (const s of k.scripts || []) if (s.duration >= orioKlisis) l.push(`   script ${Math.round(s.duration)} ms, αναγκαστική διάταξη ${Math.round(s.forcedStyleAndLayoutDuration)}: ${s.invoker || s.invokerType} · ${String(s.sourceURL || '').split(/[?#]/)[0].split('/').pop()} ${s.sourceFunctionName || ''} ${s.sourceCharPosition}`);
    for (const [o, ms, n] of athr.metaxy(k.startTime, telos).slice(0, plithos)) if (ms >= orioKlisis) l.push(`   ${Math.round(ms)} ms σε ${n} κλήσεις: ${o}`);
  }
  return l;
}

/** Στήνει τις μετρήσεις στο παράθυρο. Επιστρέφει { stadio, keimeno }. */
export function xronoiAnoigmatos(w = window) {
  const { document: d, performance: p } = w, athr = athroistis(), kare = [], stadia = [];
  let vathos = 0;   // μόνο η εξωτερική κλήση μετρά: το innerHTML που καλεί άλλη τυλιγμένη δεν μετριέται δύο φορές
  const tylixe = (onoma, f, meStoixeio) => function (...a) {
    if (vathos) return f.apply(this, a);
    vathos++; const t = p.now();
    try { return f.apply(this, a); } finally { vathos--; athr.vale(meStoixeio ? `${onoma} ${this?.id ? '#' + this.id : this?.localName || ''}` : onoma, t, p.now() - t); }
  };
  const idiotita = (T, k, onoma, meStoixeio) => {
    const x = T && Object.getOwnPropertyDescriptor(T.prototype, k); if (!x || !x.configurable) return;
    if (typeof x.value === 'function') x.value = tylixe(onoma, x.value, meStoixeio);
    else { if (x.get) x.get = tylixe(`${onoma} (ανάγνωση)`, x.get, meStoixeio); if (x.set) x.set = tylixe(`${onoma} (γράψιμο)`, x.set, meStoixeio); }
    Object.defineProperty(T.prototype, k, x);
  };
  for (const [T, l] of [
    ['Element', ['innerHTML', 'insertAdjacentHTML', 'clientWidth', 'clientHeight', 'scrollTop', 'scrollHeight', 'getBoundingClientRect', 'scrollIntoView']],
    ['HTMLElement', ['offsetWidth', 'offsetHeight', 'offsetTop', 'offsetLeft', 'focus']],
    ['SVGGraphicsElement', ['getBBox', 'getCTM', 'getScreenCTM']], ['Document', ['elementFromPoint']], ['HTMLCanvasElement', ['getContext', 'width', 'height', 'toDataURL']],
  ]) for (const k of l) idiotita(w[T], k, k, true);
  w.JSON.parse = tylixe('JSON.parse', w.JSON.parse); w.atob = tylixe('atob', w.atob);
  // το υπολογισμένο στυλ διατάσσει τη σελίδα στην ανάγνωση, όχι στην κλήση: οι σελίδες διαβάζουν getPropertyValue ή .color
  for (const k of ['getPropertyValue', 'color']) idiotita(w.CSSStyleDeclaration, k, 'στυλ ' + k);
  const GL = w.WebGL2RenderingContext;
  if (GL) for (const k of Object.getOwnPropertyNames(GL.prototype)) if (typeof Object.getOwnPropertyDescriptor(GL.prototype, k).value === 'function' && k !== 'constructor') idiotita(GL, k, 'WebGL ' + k);
  const pre = d.createElement('pre'); pre.id = 'xronoi';
  pre.style.cssText = 'white-space:pre-wrap;font-size:var(--fs-xs);padding:12px;margin:0;user-select:text';
  const keimeno = () => {
    const el = d.querySelectorAll('*'), svg = d.querySelectorAll('svg *').length;
    return [`Χρόνοι ανοίγματος έως ${s1(p.now())} s · πυρήνες ${w.navigator.hardwareConcurrency} · στοιχεία σελίδας ${el.length}, από αυτά σε SVG ${svg}`,
      ...[...stadia].sort((a, b) => a[1] - b[1]).map(([o, t]) => `${s1(t)} s: στάδιο ${o}`), ...anafora(kare, athr)].join('\n');
  };
  // κρυφή καρτέλα: ο browser της δίνει τη χαμηλότερη προτεραιότητα και κανένα καρέ, άρα οι χρόνοι της δεν συγκρίνονται
  const oratotita = () => { stadia.push([d.hidden ? 'η καρτέλα είναι ΚΡΥΦΗ, οι χρόνοι δεν συγκρίνονται' : 'η καρτέλα φαίνεται', p.now()]); };
  oratotita(); d.addEventListener('visibilitychange', () => { oratotita(); grapse(); });
  let xronos = 0;
  const grapse = () => { xronos ||= w.setTimeout(() => { xronos = 0; pre.textContent = keimeno(); }, 2000); };   // όχι σε κάθε καρέ: η ίδια η γραφή είναι δουλειά
  try { new w.PerformanceObserver(l => { const n = l.getEntries().filter(x => x.duration >= 300); if (n.length) { kare.push(...n); grapse(); } }).observe({ type: 'long-animation-frame', buffered: true }); } catch { stadia.push(['ο browser δεν δίνει Long Animation Frames', p.now()]); }
  // τα στάδια των πακέτων και του 3D: performance.mark('anoigma:…') από το gz_vasis.js και τον pyrinas.js
  try { new w.PerformanceObserver(l => { for (const m of l.getEntries()) if (m.name.startsWith('anoigma:')) { stadia.push([m.name.slice(8), m.startTime]); grapse(); } }).observe({ type: 'mark', buffered: true }); } catch { /* χωρίς στάδια πακέτων */ }
  d.body.append(pre);
  return { stadio(onoma) { stadia.push([onoma, p.now()]); grapse(); }, keimeno };
}
