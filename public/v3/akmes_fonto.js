// 3D-ΕΛΑΦ-03 (ADR-0036): ουρά για τους βαρείς υπολογισμούς του ανοίγματος, έξω από το νήμα της σελίδας (Web Worker). Μία δουλειά τη φορά.
// Χωρίς worker (παλιός browser, ο worker δεν φόρτωσε ή έπεσε): η ίδια δουλειά στο νήμα της σελίδας, ένα πλέγμα ανά αδρανές διάστημα.
import { buffers, ergasies } from './akmes_ergasies.js';

/** ergatisMs: πόσο μένει ζωντανός ο worker χωρίς δουλειά (μετά ελευθερώνει τη μνήμη του) · meErgati: false = πάντα στο νήμα της σελίδας. */
export const PROEPILOGES_FONTOU = Object.freeze({ meErgati: true, ergatisMs: 10_000 });

const neosErgatis = () => new Worker(new URL('./akmes_ergatis.js', import.meta.url), { type: 'module' });

/**
 * @param {{idle?: Function, anamoni?: () => boolean, ftiaxe?: () => Worker, parametroi?: object}} r
 *   idle(f): τρέχει το f σε αδρανές διάστημα (εφεδρικός δρόμος) · anamoni(): true = μην ξεκινάς ακόμη (φορτώνουν όροφοι)· μετά xekina()
 */
export function fontoErgasion({ idle = f => setTimeout(f, 0), anamoni = () => false, ftiaxe = null, parametroi = {} } = {}) {
  const P = { ...PROEPILOGES_FONTOU, ...parametroi }, oura = [];
  let ergatis = null, topika = null, trexei = null, genia = 1, ar = 0, xronos = null, telos = false;
  let meErgati = P.meErgati && (!!ftiaxe || typeof Worker === 'function');

  function pareErgati() {
    if (ergatis) return ergatis;
    ergatis = (ftiaxe || neosErgatis)();
    ergatis.onmessage = ({ data }) => { if (trexei && data.id === trexei.id) teleiose(data); };
    ergatis.onerror = ergatis.onmessageerror = e => { e?.preventDefault?.(); xorisErgati(e?.message || 'ο worker δεν φόρτωσε'); };
    return ergatis;
  }
  function kleiseErgati() { ergatis?.terminate(); ergatis = null; genia++; }
  /** Ο worker δεν δουλεύει: η δουλειά που έτρεχε ξαναρχίζει στο νήμα της σελίδας (τα δεδομένα της ζητούνται ξανά). */
  function xorisErgati(ti) {
    if (telos || !meErgati) return;
    console.warn('[v3] υπολογισμοί στο νήμα της σελίδας:', ti);
    meErgati = false; kleiseErgati();
    if (trexei) { oura.unshift(trexei); trexei = null; }
    epomeni();
  }

  function teleiose({ ap, sfalma }) {
    const d = trexei; trexei = null;
    if (sfalma) d.apotyxe(new Error(sfalma)); else d.ok(ap);
    epomeni();
  }

  function topiko(d, x) {
    let g;
    try { g = (topika ??= ergasies())[d.eidos](x); } catch (e) { teleiose({ sfalma: e.message }); return; }
    const vima = () => {
      if (telos || trexei !== d) return;
      let v; try { v = g.next(); } catch (e) { teleiose({ sfalma: String(e?.message || e) }); return; }
      if (v.done) teleiose({ ap: v.value }); else idle(vima);
    };
    idle(vima);
  }

  function epomeni() {
    clearTimeout(xronos);
    if (telos || trexei || anamoni()) return;
    const d = oura.shift();
    if (!d) { if (ergatis) { xronos = setTimeout(kleiseErgati, P.ergatisMs); xronos?.unref?.(); } return; }
    trexei = d; d.id = ++ar;
    let w = null, x;
    if (meErgati) try { w = pareErgati(); } catch (e) { xorisErgati(e?.message); return; }
    try { x = d.dose(genia); } catch (e) { teleiose({ sfalma: String(e?.message || e) }); return; }
    if (x == null) teleiose({ ap: null });
    else if (!w) topiko(d, x);
    else try { w.postMessage({ id: d.id, eidos: d.eidos, x }, [...buffers(x)]); } catch (e) { xorisErgati(e?.message); }
  }

  return {
    /**
     * Βάζει δουλειά στην ουρά. dose(genia) → η είσοδος, ΔΙΚΗ ΤΗΣ (οι πίνακες φεύγουν στον worker), ή null = δεν χρειάζεται πια. Καλείται όταν
     * έρθει η σειρά της. genia: αλλάζει όταν χάνεται ό,τι κρατούσε ο worker (akmes.kratise).
     */
    vale: (eidos, dose) => new Promise((ok, apotyxe) => { oura.push({ eidos, dose, ok, apotyxe }); epomeni(); }),
    /** Τελείωσε η αναμονή (anamoni). */
    xekina: epomeni,
    get meErgati() { return meErgati; },
    katastrofi() { telos = true; clearTimeout(xronos); oura.length = 0; trexei = null; kleiseErgati(); },
  };
}
