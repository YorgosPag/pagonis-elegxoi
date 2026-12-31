// Οι χώροι ενός μοντέλου IFC (ISO 16739) από το κείμενό του (ISO 10303-21): όνομα, είδος, ζώνες, όροφος και τα εμβαδά που γράφει το
// Qto_SpaceBaseQuantities. Μόνο ανάγνωση, χωρίς γεωμετρία και χωρίς βιβλιοθήκη: κανένα εμβαδόν δεν υπολογίζεται εδώ. Αν το
// μοντέλο δεν γράφει εμβαδόν, ο χώρος βγαίνει με null και ο πίνακας ποσοστών το γράφει ως έλλειψη (ADR-0035).
// Η εντολή `emvada` του pagonis-bim δεν κάνει για τα κοινόχρηστα: αφήνει έξω τα δωμάτια, και εκεί είναι γραμμένα.
import { createHash } from 'node:crypto';

const TYPOI = new Set(['IFCSPACE', 'IFCBUILDINGSTOREY', 'IFCZONE', 'IFCRELAGGREGATES', 'IFCRELASSIGNSTOGROUP', 'IFCRELDEFINESBYPROPERTIES', 'IFCELEMENTQUANTITY', 'IFCQUANTITYAREA', 'IFCUNITASSIGNMENT', 'IFCSIUNIT']);
export const POSOTITES = Object.freeze(['NetFloorArea', 'GrossFloorArea']);

/** Κείμενο του STEP → κανονικό: '' → ', \X2\…\X0\ (UTF-16), \X\hh, \S\c. */
export const apoStep = s => s.replaceAll("''", "'")
  .replace(/\\X2\\([0-9A-F]+)\\X0\\/gi, (_, h) => h.match(/.{4}/g).map(x => String.fromCharCode(parseInt(x, 16))).join(''))
  .replace(/\\X\\([0-9A-F]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16))).replace(/\\S\\(.)/g, (_, c) => String.fromCharCode(c.charCodeAt(0) + 128)).replaceAll('\\\\', '\\');

/** Ορίσματα μιας οντότητας: κείμενο → { k }, αναφορά σε άλλη οντότητα → { r: ο αριθμός της }, λίστα → πίνακας, «$» και «*» → null, αλλιώς όπως γράφεται. */
function orismata(s) {
  let i = 0;
  const lista = () => {
    const l = [];
    for (i++; ;) {
      while (/[\s,]/.test(s[i])) i++;
      if (i >= s.length) throw new Error('κομμένη οντότητα στο IFC');
      if (s[i] === ')') { i++; return l; }
      if (s[i] === '(') { l.push(lista()); continue; }
      if (s[i] === "'") {
        let j = i + 1;
        while (s[j] !== "'" || s[j + 1] === "'") { j += s[j] === "'" ? 2 : 1; if (j >= s.length) throw new Error('κομμένο κείμενο στο IFC'); }
        l.push({ k: apoStep(s.slice(i + 1, j)) }); i = j + 1; continue;
      }
      const m = /[^,()\s]+/y;
      m.lastIndex = i;
      const x = m.exec(s)[0];
      i += x.length;
      if (s[i] === '(') { l.push({ typos: x, times: lista() }); continue; }
      l.push(x === '$' || x === '*' ? null : /^#\d+$/.test(x) ? { r: Number(x.slice(1)) } : x);
    }
  };
  return lista();
}

/** Μόνο οι οντότητες που ζητά το krata(αριθμός, τύπος): αριθμός → { typos, o: ορίσματα }. Τα «;» μέσα σε κείμενο δεν κόβουν οντότητα. */
export function ontotites(s, krata = (_, typos) => TYPOI.has(typos)) {
  const ap = new Map(), shmeio = /[';]/g, arxi = /^\s*#(\d+)\s*=\s*([A-Z0-9_]+)\s*(?=\()/;
  let apo = 0;
  for (let m = shmeio.exec(s); m; m = shmeio.exec(s)) {
    if (m[0] === "'") { const t = s.indexOf("'", m.index + 1); if (t < 0) throw new Error('κομμένο κείμενο στο IFC'); shmeio.lastIndex = t + 1; continue; }
    const k = arxi.exec(s.slice(apo, Math.min(m.index, apo + 200)));
    if (k && krata(Number(k[1]), k[2])) ap.set(Number(k[1]), { typos: k[2], o: orismata(s.slice(apo + k[0].length, m.index)) });
    apo = m.index + 1;
  }
  return ap;
}

/**
 * @param {Buffer} bytes  το IFC, IFC2X3 ή IFC4
 * @returns {{ sha256: string, xoroi: { guid: string, onoma: string, perigrafi: string, typos: string, zones: string[], orofos: string|null, emvada: Record<string, number|null> }[] }}
 */
export function xoroiIfc(bytes) {
  const s = bytes.toString('latin1');
  if (!s.trimStart().startsWith('ISO-10303-21')) throw new Error('δεν είναι αρχείο IFC (ISO 10303-21)');
  const e = ontotites(s), olo = typos => [...e].filter(([, x]) => x.typos === typos), k = x => x?.k ?? '';
  const monades = olo('IFCUNITASSIGNMENT').flatMap(([, x]) => x.o[0]).map(r => e.get(r?.r)).filter(x => x?.typos === 'IFCSIUNIT' && x.o[1] === '.AREAUNIT.');
  if (monades.length !== 1 || monades[0].o[2] !== null || monades[0].o[3] !== '.SQUARE_METRE.') throw new Error('η μονάδα εμβαδού του IFC δεν είναι τ.μ.');
  const goneas = new Map(), zones = new Map(), posa = new Map();
  for (const [, x] of olo('IFCRELAGGREGATES')) for (const p of x.o[5]) goneas.set(p.r, x.o[4]?.r);
  for (const [, x] of olo('IFCRELASSIGNSTOGROUP')) { const z = e.get(x.o[6]?.r); if (z?.typos === 'IFCZONE') for (const p of x.o[4]) zones.set(p.r, [...(zones.get(p.r) ?? []), k(z.o[2])]); }
  for (const [, x] of olo('IFCRELDEFINESBYPROPERTIES')) {
    const q = e.get(x.o[5]?.r);
    if (q?.typos !== 'IFCELEMENTQUANTITY' || k(q.o[2]) !== 'Qto_SpaceBaseQuantities') continue;
    const t = {};
    for (const p of q.o[5]) {
      const a = e.get(p.r);
      if (a?.typos !== 'IFCQUANTITYAREA' || !POSOTITES.includes(k(a.o[0]))) continue;
      if (a.o[2] !== null) throw new Error(`εμβαδόν με δική του μονάδα στο IFC (#${p.r})`);
      t[k(a.o[0])] = Number(a.o[3]);
    }
    for (const p of x.o[4]) posa.set(p.r, { ...posa.get(p.r), ...t });
  }
  const orofosTou = id => { for (let g = goneas.get(id), n = 0; g !== undefined && n < 20; g = goneas.get(g), n++) if (e.get(g)?.typos === 'IFCBUILDINGSTOREY') return k(e.get(g).o[2]); return null; };
  return {
    sha256: createHash('sha256').update(bytes).digest('hex'),
    xoroi: olo('IFCSPACE').map(([id, x]) => ({
      guid: k(x.o[0]), onoma: k(x.o[2]), perigrafi: k(x.o[7]), typos: k(x.o[4]), zones: zones.get(id) ?? [], orofos: orofosTou(id),
      emvada: Object.fromEntries(POSOTITES.map(q => [q, Number.isFinite(posa.get(id)?.[q]) ? posa.get(id)[q] : null])),
    })).sort((a, b) => (a.guid < b.guid ? -1 : 1)),
  };
}
