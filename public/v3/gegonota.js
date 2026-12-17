// Γεγονότα του viewer (on / emit). Χωρίς εξαρτήσεις: ούτε three.js, ούτε DOM.

export class Gegonota {
  #akroates = new Map();

  /** Εγγραφή σε γεγονός· επιστρέφει συνάρτηση διαγραφής. */
  on(typos, f) {
    if (typeof f !== 'function') throw new TypeError(`on('${typos}'): χρειάζεται συνάρτηση`);
    if (!this.#akroates.has(typos)) this.#akroates.set(typos, new Set());
    this.#akroates.get(typos).add(f);
    return () => this.off(typos, f);
  }

  off(typos, f) {
    this.#akroates.get(typos)?.delete(f);
  }

  /** Ειδοποίηση· σφάλμα ενός ακροατή δεν σταματά τους άλλους. */
  emit(typos, dedomena) {
    for (const f of [...(this.#akroates.get(typos) || [])]) {
      try { f(dedomena); } catch (e) { console.error(`[v3] ακροατής του «${typos}»:`, e); }
    }
  }

  katharise() {
    this.#akroates.clear();
  }
}
