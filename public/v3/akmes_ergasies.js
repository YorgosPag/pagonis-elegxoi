// 3D-ΕΛΑΦ-03 (ADR-0036): οι βαριοί υπολογισμοί του ανοίγματος (ακμές ορόφου, ομαλή σκίαση πλέγματος) ως δουλειές με αριθμούς μόνο, χωρίς
// three.js και χωρίς DOM. Ο ΙΔΙΟΣ κώδικας τρέχει στον worker (akmes_ergatis.js) και, όπου δεν υπάρχει worker, στο νήμα της σελίδας
// (akmes_fonto.js). Κάθε δουλειά είναι generator: σταματά μετά από κάθε πλέγμα, ώστε στο νήμα της σελίδας να μην κρατά την οθόνη.
import { akmesStoixeion, enoseAkmes, kanonikaKampylon } from './akmes.js';

export function ergasies() {
  const kratimena = new Map();   // όροφος → [ακμές ανά πλέγμα]: μόνο σε όροφο όπου κινήθηκε κάτι
  return {
    /**
     * Οι ακμές ενός ορόφου. meri: ανά πλέγμα {thesi, deiktes, fid, maska?}, ή null = ίδιο με την προηγούμενη φορά (μόνο με kratise).
     * → {akmes: όπως το enoseAkmes, maskes: ανά πλέγμα η μάσκα καμπυλών που βρέθηκε (undefined = δεν χρειάστηκε)}
     */
    * akmes({ orofos, meri, kratise = false }) {
      const palia = kratimena.get(orofos), nea = [], maskes = [];
      for (let i = 0; i < meri.length; i++) {
        const m = meri[i];
        if (!m) { if (!palia?.[i]) throw new Error(`λείπουν οι ακμές του πλέγματος ${i}`); nea.push(palia[i]); maskes.push(undefined); continue; }
        const cache = { maska: m.maska };
        nea.push(akmesStoixeion(m.thesi, m.deiktes, m.fid, undefined, cache)); maskes.push(cache.maska);
        yield;
      }
      if (kratise) kratimena.set(orofos, nea);
      return { akmes: enoseAkmes(nea), maskes };
    },
    /** Ομαλή σκίαση ενός πλέγματος → {ap: {pigi, deiktes, kanonika} | null, maska}. */
    * omali({ thesi, deiktes, fid, maska }) {
      const cache = { maska };
      return { ap: maska === null ? null : kanonikaKampylon(thesi, deiktes, fid, cache), maska: cache.maska };
    },
  };
}

/** Τα buffers ενός αποτελέσματος ή μιας εισόδου, για μεταφορά χωρίς αντιγραφή. */
export function buffers(x, ap = new Set()) {
  if (ArrayBuffer.isView(x)) ap.add(x.buffer);
  else if (x && typeof x === 'object') for (const y of Object.values(x)) buffers(y, ap);
  return ap;
}
