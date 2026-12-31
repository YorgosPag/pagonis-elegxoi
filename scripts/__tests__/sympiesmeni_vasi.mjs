// Από ψεύτικη βάση με τα παλιά κλειδιά του μοντέλου, βάση που έχει το ίδιο μοντέλο μόνο στη συμπιεσμένη μορφή (ADR-0042).
import { anevaseDiafora } from '../diafora_montelou.mjs';

export function monoSympiesmena(vasi, ergo) {
  const P = `montela/${ergo}/`, dika = Object.entries(vasi).filter(([k]) => k.startsWith(P)), v = Object.fromEntries(Object.entries(vasi).filter(([k]) => !k.startsWith(P)));
  const kato = d => Object.entries(v).filter(([k]) => k.startsWith(`${P}${d}/`)).map(([k, x]) => [k.slice(P.length + d.length + 1), x]);
  anevaseDiafora(Object.fromEntries(dika.map(([k, x]) => [k.slice(P.length), x])), {
    kleidia: d => [...new Set(kato(d).map(([k]) => k.split('/')[0]))], diavase: d => v[P + d] ?? (kato(d).length ? Object.fromEntries(kato(d)) : null),
    orise: (d, t) => { for (const [k, x] of Object.entries(t)) v[`${P}${d}/${k}`] = x; }, enimerose: t => { for (const [k, x] of Object.entries(t)) v[P + k] = x; },
  }, { onoma: 'p' });
  return v;
}
