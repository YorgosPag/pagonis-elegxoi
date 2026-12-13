// Ποιος βλέπει ποιο έργο:
//   node scripts/prosvasi.mjs kolokytha lista
//   node scripts/prosvasi.mjs kolokytha prosthese onoma@gmail.com
//   node scripts/prosvasi.mjs kolokytha afairese  onoma@gmail.com
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fakelosErgou, firebase, kleidiEmail, kyrio, mePrososrino } from './koina.mjs';

function lista(ergo) {
  const timi = mePrososrino(f => {
    const kato = join(f, 'lista.json');
    firebase(['database:get', `/epitrepomenoi/${ergo}`, '--output', kato]);
    return JSON.parse(readFileSync(kato, 'utf8'));
  });
  const emails = Object.entries(timi || {}).filter(([, v]) => v === true).map(([k]) => k.replaceAll(',', '.'));
  console.log(emails.length ? `Πρόσβαση στο «${ergo}»:\n  ${emails.join('\n  ')}` : `Κανείς δεν έχει πρόσβαση στο «${ergo}».`);
}

kyrio(([ergo, entoli, email]) => {
  fakelosErgou(ergo); // το έργο πρέπει να υπάρχει στο config.json
  if (entoli === 'prosthese') {
    const diadromi = `/epitrepomenoi/${ergo}/${kleidiEmail(email)}`;
    mePrososrino(f => {
      const pano = join(f, 'true.json');
      writeFileSync(pano, 'true', 'utf8');
      firebase(['database:set', diadromi, pano, '--force']);
    });
  } else if (entoli === 'afairese') {
    firebase(['database:remove', `/epitrepomenoi/${ergo}/${kleidiEmail(email)}`, '--force']);
  } else if (entoli !== 'lista') {
    throw new Error('Χρήση: node scripts/prosvasi.mjs <έργο> lista | prosthese <email> | afairese <email>');
  }
  lista(ergo);
});
