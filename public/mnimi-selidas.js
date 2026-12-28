// Η μνήμη της σελίδας (τοπική αποθήκη του browser) για τα modules του v3: δίνεται ως παράμετρος, ώστε το πακέτο v3 να μην αγγίζει καθολικά της σελίδας.
export const mnimi = (() => { try { return window.localStorage; } catch { return null; } })();
// Ο viewer τη ζητά ο ίδιος όταν ανοίγει (v3/poiotita3d.js, GEGONOS_MNIMIS): εδώ δεν φορτώνεται τίποτα από το 3D.
globalThis.document?.addEventListener?.('v3-mnimi', e => { e.detail.mnimi = mnimi; });
