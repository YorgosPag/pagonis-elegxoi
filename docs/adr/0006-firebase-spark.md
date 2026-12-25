---
status: αποδεκτή
date: 2026-12-23
decision-makers: Γιώργος
---

# Μόνο Firebase Spark, χωρίς χρέωση

## Πλαίσιο και πρόβλημα

Η σελίδα φιλοξενείται στο Firebase. Τα πλάνα με χρέωση (Blaze) ανοίγουν υπηρεσίες με απρόβλεπτο κόστος. Το γραφείο δεν θέλει μηνιαία χρέωση.

## Επιλογές που εξετάστηκαν

* Firebase Spark: Hosting και Realtime Database, μέσα στα δωρεάν όρια
* Firebase Blaze με Storage και Functions
* άλλος πάροχος

## Απόφαση

Επιλέχθηκε «Firebase Spark». Ποτέ Blaze, Storage ή Functions. Κάθε εντολή Firebase με `--project pagonis-elegxoi`. Τα μοντέλα 3D δεν ανεβαίνουν στο Hosting (ADR-0007)· ζουν στη βάση.

### Συνέπειες

* Καλό: μηδέν κόστος.
* Κακό: όρια μεγέθους και κίνησης· οι λειτουργίες που θα ήθελαν διακομιστή γίνονται στον υπολογιστή του γραφείου ή στο CI.

### Έλεγχος

* `scripts/__tests__/adr06_spark.test.mjs`: το `firebase.json` έχει μόνο `database` και `hosting` (επιτρεπτή λίστα: `storage`, `functions` ή άλλη υπηρεσία κοκκινίζουν)· το `.firebaserc` έχει ένα project, το `pagonis-elegxoi`· τα script (JS, PowerShell, cmd) τρέχουν το Firebase CLI μόνο μέσω του `koina.firebase`, που βάζει πάντα `--project` (με λεκτική ανάλυση: πιάνει και `spawnSync('npx', ['firebase', …])`, `cmd /c firebase …`, `npx -y firebase-tools`, όρισμα σε μεταβλητή· όχι σχόλια και μηνύματα)· το deploy γίνεται μόνο με `--only hosting`· κανένα workflow δεν κάνει deploy στο Firebase.
* `scripts/__tests__/kanones_public.test.mjs`: τι ανεβαίνει στο Hosting (καμία δεύτερη λίστα εξαιρέσεων).
* `scripts/__tests__/v3_fantasmata.test.mjs`: λειτουργίες με επιπλέον κίνηση είναι κλειστές από προεπιλογή.
