// ?xronoi=1: πού πάει ο χρόνος κάθε μεγάλης εργασίας στο άνοιγμα (public/xronoi_anoigmatos.js).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { anafora, athroistis } from '../../public/xronoi_anoigmatos.js';

test('αθροιστής: κλήσεις ανά όνομα, μόνο μέσα στο διάστημα, οι μεγαλύτερες πρώτες', () => {
  const a = athroistis(50);
  a.vale('α', 100, 5); a.vale('α', 120, 7); a.vale('β', 130, 40); a.vale('γ', 900, 99);
  assert.deepEqual(a.metaxy(100, 200), [['β', 40, 1], ['α', 12, 2]]);
  assert.deepEqual(a.metaxy(300, 400), []);
});

test('αθροιστής: μεγάλη κλήση στα όρια δύο καρέ μετρά στο καθένα μόνο με το κομμάτι της', () => {
  const a = athroistis(50);
  a.vale('JSON.parse', 90, 4700);   // τελειώνει στο 4790
  a.vale('offsetHeight', 4790, 4000);
  assert.deepEqual(a.metaxy(0, 100), [['JSON.parse', 10, 1]]);
  assert.deepEqual(a.metaxy(100, 4790), [['JSON.parse', 4690, 1]]);
  assert.deepEqual(a.metaxy(4790, 9000), [['offsetHeight', 4000, 1]]);
});

test('αναφορά: μικρά καρέ και μικρές κλήσεις δεν γράφονται, από τη διεύθυνση μένει μόνο το όνομα του αρχείου', () => {
  const a = athroistis(50); a.vale('innerHTML (γράψιμο) #g', 1000, 800); a.vale('μικρή', 1000, 2);
  const kare = [{ startTime: 0, duration: 100 }, { startTime: 1000, duration: 1500, renderStart: 2000, styleAndLayoutStart: 2100,
    scripts: [{ duration: 900, forcedStyleAndLayoutDuration: 300, invoker: 'TimerHandler:setTimeout', sourceURL: 'https://x.example/a/b.js?t=mystiko', sourceFunctionName: 'f', sourceCharPosition: 7 }, { duration: 3 }] }];
  assert.deepEqual(anafora(kare, a), [
    '1.0 s: 1500 ms (καρέ 500, από αυτό στυλ/διάταξη/ζωγραφική 400)',
    '   script 900 ms, αναγκαστική διάταξη 300: TimerHandler:setTimeout · b.js f 7',
    '   800 ms σε 1 κλήσεις: innerHTML (γράψιμο) #g']);
});
