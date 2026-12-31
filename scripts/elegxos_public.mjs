// Έλεγχος PR: κανένα αρχείο μοντέλου (.glb, .gltf, .bin, montelo_*, fotismos.json, aerismos.json) στο public/.
//   node scripts/elegxos_public.mjs            → έξοδος 1 με τη λίστα, αν βρεθεί
import { join } from 'node:path';
import { RIZA } from './koina.mjs';
import { arxeiaMontelouStoPublic } from './kanones_public.mjs';

const kaka = arxeiaMontelouStoPublic(join(RIZA, 'public'));
if (kaka.length) {
  console.error(`✗ Αρχεία μοντέλου στο public/ (τα μοντέλα ΠΟΤΕ στο Hosting): ${kaka.join(', ')}`);
  process.exitCode = 1;
} else {
  console.log('✓ Κανένα αρχείο μοντέλου στο public/');
}
