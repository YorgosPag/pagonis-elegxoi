// Βοηθός των τεστ: τα ΙΔΙΑ modules του public/v3 στη node. Το 'three' / 'three/addons/…' λύνεται στο vendor του repository,
// όπως το import map της σελίδας (ίδια αρχεία, ίδια έκδοση). Εισάγεται ΠΡΙΝ από το δυναμικό import των modules.
import { register } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const V3 = resolve(dirname(fileURLToPath(import.meta.url)), '../../public/v3');
const THREE_URL = pathToFileURL(join(V3, 'vendor/three/build/three.module.min.js')).href;
const ADDONS_URL = pathToFileURL(join(V3, 'vendor/three/examples/jsm/')).href;
register(`data:text/javascript,${encodeURIComponent(`
export async function resolve(s, c, next) {
  if (s === 'three') return { url: ${JSON.stringify(THREE_URL)}, shortCircuit: true };
  if (s.startsWith('three/addons/')) return { url: ${JSON.stringify(ADDONS_URL)} + s.slice(13), shortCircuit: true };
  return next(s, c);
}`)}`);
