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

Μερικός:
* `scripts/__tests__/kanones_public.test.mjs`: τι ανεβαίνει στο Hosting (καμία δεύτερη λίστα εξαιρέσεων).
* `scripts/__tests__/v3_fantasmata.test.mjs`: λειτουργίες με επιπλέον κίνηση είναι κλειστές από προεπιλογή.

Λείπει τεστ που κοκκινίζει αν το `firebase.json` αποκτήσει `storage` ή `functions`.
