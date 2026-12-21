// ΚΑΤ-ΜΟΝΤΕΛΟ-01 (#274): ελάχιστος αναγνώστης ASCII DXF για τις κατόψεις του μοντέλου (pagonis_bim katopseis-dxf).
// Καθαρή λογική, χωρίς εξαρτήσεις και χωρίς αρχεία: κείμενο DXF → γραμμές / κείμενα ανά επίπεδο (layer), στη μορφή της
// κάτοψης της σελίδας (κάθε γραμμή = [x1, y1, x2, y2, …] σε μέτρα, όπως το "base" του katopsi.js).
// Διαβάζει LINE, LWPOLYLINE (και bulge), POLYLINE/VERTEX, ARC, CIRCLE, TEXT, MTEXT. Το HATCH (μοτίβο γεμίσματος) δεν
// σχεδιάζεται: τα περιγράμματά του υπάρχουν ήδη ως LWPOLYLINE στο ίδιο επίπεδο. Ό,τι άλλο μετριέται στο `agnosta`.

const AKRIVEIA = 1000;   // χιλιοστό
const stroggylo = v => Math.round(v * AKRIVEIA) / AKRIVEIA;
const BIMA_TOXOU = Math.PI / 18;   // 10° ανά τμήμα τόξου

/** $INSUNITS → μέτρα ανά μονάδα του σχεδίου (ό,τι δεν είναι γνωστό = σφάλμα, όχι σιωπηλή κλίμακα). */
export const MONADES = { 0: 1, 1: 0.0254, 2: 0.3048, 4: 0.001, 5: 0.01, 6: 1 };

/** Κείμενο DXF → ζεύγη [κωδικός, τιμή]. */
export function zevgi(keimeno) {
  const g = String(keimeno).replace(/^\uFEFF/, '').split(/\r?\n/);
  const p = [];
  for (let i = 0; i + 1 < g.length; i += 2) {
    const c = g[i].trim();
    if (c === '') break;
    const n = Number(c);
    if (!Number.isInteger(n)) throw new Error(`DXF: μη έγκυρος κωδικός ομάδας «${c}» στη γραμμή ${i + 1}`);
    p.push([n, g[i + 1].replace(/\s+$/, '')]);
  }
  return p;
}

/** Ζεύγη → { header: {$ONOMA: [τιμές]}, ontotites: [{typos, layer, z: [[κωδ, τιμή], …]}] } (μόνο ENTITIES). */
export function eniotites(p) {
  const header = {};
  const ontotites = [];
  let tmima = null, metavliti = null, trexousa = null;
  for (let i = 0; i < p.length; i++) {
    const [c, v] = p[i];
    if (c === 0 && v === 'SECTION') { tmima = p[i + 1] && p[i + 1][0] === 2 ? p[i + 1][1] : null; i++; trexousa = null; continue; }
    if (c === 0 && v === 'ENDSEC') { tmima = null; trexousa = null; continue; }
    if (tmima === 'HEADER') {
      if (c === 9) { metavliti = v; header[v] = []; } else if (metavliti) header[metavliti].push(v);
      continue;
    }
    if (tmima !== 'ENTITIES') continue;
    if (c === 0) { trexousa = { typos: v, layer: '0', z: [] }; ontotites.push(trexousa); continue; }
    if (!trexousa) continue;
    if (c === 8) trexousa.layer = v;
    trexousa.z.push([c, v]);
  }
  return { header, ontotites };
}

const ari = v => { const n = Number(v); if (!Number.isFinite(n)) throw new Error(`DXF: μη έγκυρος αριθμός «${v}»`); return n; };
const proto = (z, c, pro = null) => { const x = z.find(e => e[0] === c); return x ? x[1] : pro; };

/** Τόξο κέντρο / ακτίνα / γωνίες (μοίρες, αριστερόστροφα) → σημεία. */
export function toxo(cx, cy, r, a0, a1) {
  let s = (a0 * Math.PI) / 180, t = (a1 * Math.PI) / 180;
  while (t <= s) t += 2 * Math.PI;
  const n = Math.max(2, Math.ceil((t - s) / BIMA_TOXOU));
  const out = [];
  for (let i = 0; i <= n; i++) { const a = s + ((t - s) * i) / n; out.push(cx + r * Math.cos(a), cy + r * Math.sin(a)); }
  return out;
}

/** Τμήμα πολυγραμμής με bulge (εφ(γωνία/4)) → ενδιάμεσα σημεία ΧΩΡΙΣ το αρχικό, ΜΕ το τελικό. */
export function bulge(x1, y1, x2, y2, b) {
  if (!b) return [x2, y2];
  const d = Math.hypot(x2 - x1, y2 - y1);
  if (d === 0) return [x2, y2];
  const theta = 4 * Math.atan(b);                 // γωνία του τόξου (πρόσημο = φορά)
  const r = d / (2 * Math.sin(Math.abs(theta) / 2));
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  const h = r * Math.cos(Math.abs(theta) / 2);    // απόσταση κέντρου από τη χορδή
  const ux = (x2 - x1) / d, uy = (y2 - y1) / d;
  const sgn = b > 0 ? 1 : -1;                     // b > 0: αριστερόστροφα, κέντρο αριστερά της χορδής
  const cx = mx - sgn * h * uy, cy = my + sgn * h * ux;
  const a1 = Math.atan2(y1 - cy, x1 - cx);
  const n = Math.max(2, Math.ceil(Math.abs(theta) / BIMA_TOXOU));
  const out = [];
  for (let i = 1; i <= n; i++) { const a = a1 + (theta * i) / n; out.push(cx + r * Math.cos(a), cy + r * Math.sin(a)); }
  out[out.length - 2] = x2; out[out.length - 1] = y2;
  return out;
}

/** Κορυφές με bulge → γραμμή [x, y, …]· κλειστή = επιστροφή στην πρώτη. */
function koryfesSeGrammi(k, kleisti) {
  if (!k.length) return [];
  const out = [k[0].x, k[0].y];
  const n = kleisti ? k.length : k.length - 1;
  for (let i = 0; i < n; i++) { const a = k[i], b = k[(i + 1) % k.length]; out.push(...bulge(a.x, a.y, b.x, b.y, a.b)); }
  return out;
}

function lwpolyline(z) {
  const k = [];
  let kleisti = false;
  for (const [c, v] of z) {
    if (c === 70) kleisti = (ari(v) & 1) === 1;
    else if (c === 10) k.push({ x: ari(v), y: 0, b: 0 });
    else if (c === 20 && k.length) k[k.length - 1].y = ari(v);
    else if (c === 42 && k.length) k[k.length - 1].b = ari(v);
  }
  return koryfesSeGrammi(k, kleisti);
}

const kathari = s => s.replace(/\\P/g, ' ').replace(/\\[A-Za-z][^;]*;/g, '').replace(/[{}]/g, '').replace(/%%[cdp]/gi, '').trim();

/**
 * Κείμενο DXF → { grammes: {layer: [[x,y,…], …]}, keimena: {layer: [[x, y, ύψος, κείμενο, γωνία], …]}, agnosta: {τύπος: πλήθος}, klimaka }.
 * Οι συντεταγμένες γίνονται μέτρα με το $INSUNITS και στρογγυλεύονται στο χιλιοστό.
 */
export function dxfSeKatopsi(keimeno) {
  const { header, ontotites } = eniotites(zevgi(keimeno));
  const mon = header.$INSUNITS ? Number(header.$INSUNITS[0]) : 6;
  if (!Object.hasOwn(MONADES, mon)) throw new Error(`DXF: άγνωστες μονάδες $INSUNITS=${mon}`);
  const k = MONADES[mon];
  const grammes = {}, keimena = {}, agnosta = {};
  const valeGrammi = (layer, s) => {
    if (s.length < 4) return;
    (grammes[layer] ??= []).push(s.map(v => stroggylo(v * k)));
  };
  for (let i = 0; i < ontotites.length; i++) {
    const o = ontotites[i], z = o.z, n = c => ari(proto(z, c, 0));
    switch (o.typos) {
      case 'LINE': valeGrammi(o.layer, [n(10), n(20), n(11), n(21)]); break;
      case 'LWPOLYLINE': valeGrammi(o.layer, lwpolyline(z)); break;
      case 'ARC': valeGrammi(o.layer, toxo(n(10), n(20), n(40), n(50), n(51))); break;
      case 'CIRCLE': valeGrammi(o.layer, toxo(n(10), n(20), n(40), 0, 360)); break;
      case 'POLYLINE': {
        const kleisti = (ari(proto(z, 70, 0)) & 1) === 1, kor = [];
        while (ontotites[i + 1] && ontotites[i + 1].typos === 'VERTEX') {
          const v = ontotites[++i].z;
          kor.push({ x: ari(proto(v, 10, 0)), y: ari(proto(v, 20, 0)), b: ari(proto(v, 42, 0)) });
        }
        if (ontotites[i + 1] && ontotites[i + 1].typos === 'SEQEND') i++;
        valeGrammi(o.layer, koryfesSeGrammi(kor, kleisti));
        break;
      }
      case 'TEXT': case 'MTEXT': {
        const t = kathari(o.typos === 'MTEXT' ? z.filter(e => e[0] === 3 || e[0] === 1).map(e => e[1]).join('') : proto(z, 1, ''));
        if (t) (keimena[o.layer] ??= []).push([stroggylo(n(10) * k), stroggylo(n(20) * k), stroggylo(n(40) * k), t, stroggylo(n(50))]);
        break;
      }
      case 'HATCH': case 'VERTEX': case 'SEQEND': break;
      default: agnosta[o.typos] = (agnosta[o.typos] || 0) + 1;
    }
  }
  return { grammes, keimena, agnosta, klimaka: k };
}
