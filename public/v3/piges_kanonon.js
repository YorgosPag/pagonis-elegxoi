// ΠΑΡΑΓΟΜΕΝΟ από scripts/piges_kanonon.mjs (πηγή: pagonis-bim mitroo/piges): μην το αλλάζεις με το χέρι.
// Επίσημη ταυτότητα κάθε πηγής των κανόνων (ADR-0005)· το sha256_pigis είναι του αρχείου του bim.
export const PIGES_KANONON = Object.freeze([
  {
    "kodikos": "EAE-ETICS-AG-2011-03",
    "titlos": "EAE European Application Guideline for ETICS",
    "foreas": "EAE – European Association for ETICS",
    "ekdosi": "2011-03 (EN)",
    "fek": null,
    "imerominia": null,
    "url": "https://www.ea-etics.com/wp-content/uploads/2021/08/EU_Application-Guideline_2011-03_EN.pdf",
    "syntomografies": [],
    "sha256_pigis": "c8cf3c789bd18dfb8cfda5fc91350e5077caf069657d7886acb8a3bb3bdff987"
  },
  {
    "kodikos": "FEK-A-79-2012",
    "titlos": "Ν. 4067/2012 Νέος Οικοδομικός Κανονισμός",
    "foreas": "Εθνικό Τυπογραφείο",
    "ekdosi": "2012",
    "fek": "ΦΕΚ Α΄ 79/2012",
    "imerominia": "2012-04-09",
    "url": "https://ia37rg02wpsa01.blob.core.windows.net/fek/01/2012/20120100079.pdf",
    "syntomografies": [],
    "sha256_pigis": "30eda1d4849ffd7847771021fbd2af9da1a0814581579b7fda7c98b267a8dbcf"
  },
  {
    "kodikos": "FEK-A-88-2026",
    "titlos": "Ν. 5306/2026 Κώδικας Χωροταξίας και Πολεοδομίας",
    "foreas": "Εθνικό Τυπογραφείο",
    "ekdosi": "2026",
    "fek": "ΦΕΚ Α΄ 88/2026",
    "imerominia": "2026-06-08",
    "url": "https://ia37rg02wpsa01.blob.core.windows.net/fek/01/2026/20260100088.pdf",
    "syntomografies": [
      "ν. 5306/2026",
      "ΦΕΚ Α΄ 88/2026"
    ],
    "sha256_pigis": "f4cb1c680f34d12062fb95414ad8b0de7aa6f95009af29e159c2cbf561986b5e"
  },
  {
    "kodikos": "FEK-B-3985-2023",
    "titlos": "ΥΑ ΥΠΕΝ/ΔΑΟΚΑ/66006/2360 Κτιριοδομικός Κανονισμός",
    "foreas": "Εθνικό Τυπογραφείο",
    "ekdosi": "2023",
    "fek": "ΦΕΚ Β΄ 3985/2023",
    "imerominia": "2023-06-22",
    "url": "https://ia37rg02wpsa01.blob.core.windows.net/fek/02/2023/20230203985.pdf",
    "syntomografies": [],
    "sha256_pigis": "3b1ad42af2696447d6423b94aaa5e69770ebe9b1093b8db0d3299d073b316016"
  },
  {
    "kodikos": "FEK-B-6995-2025",
    "titlos": "ΥΑ ΥΠΕΝ/ΔΑΟΚΑ/7133/234 τροποποίηση Κτιριοδομικού",
    "foreas": "Εθνικό Τυπογραφείο",
    "ekdosi": "2025",
    "fek": "ΦΕΚ Β΄ 6995/2025",
    "imerominia": "2025-12-23",
    "url": "https://ia37rg02wpsa01.blob.core.windows.net/fek/02/2025/20250206995.pdf",
    "syntomografies": [],
    "sha256_pigis": "01916084e0640cfd5b470d853744fbf2bdbc3aa39a9134e9f9942a43ad968482"
  },
  {
    "kodikos": "TOTEE-2412-86",
    "titlos": "ΤΟΤΕΕ 2412/86 Εγκαταστάσεις σε κτίρια και οικόπεδα. Αποχετεύσεις",
    "foreas": "ΤΕΕ",
    "ekdosi": "1986",
    "fek": "ΦΕΚ Β΄ 177/1988",
    "imerominia": "1988-03-31",
    "url": "https://web.tee.gr/wp-content/uploads/totee_2412_86.pdf",
    "syntomografies": [],
    "sha256_pigis": "57f47a784f8af7d684443e362cb175358ba196447d1ac51a38993a2cbd40421e"
  }
].map(p => Object.freeze({ ...p, syntomografies: Object.freeze(p.syntomografies) })));
