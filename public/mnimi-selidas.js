// Η μνήμη της σελίδας (τοπική αποθήκη του browser) για τα modules του v3: δίνεται ως παράμετρος, ώστε το πακέτο v3 να μην αγγίζει καθολικά της σελίδας.
export const mnimi = (() => { try { return window.localStorage; } catch { return null; } })();
