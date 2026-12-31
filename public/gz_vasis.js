// Το μοντέλο 3D συμπιεσμένο στη βάση (ADR-0042). Κάτω από το /montela/<έργο>:
//   xartis                   κείμενο JSON {v, kleidia: {κλειδί: {s: sha256 του ασυμπίεστου, p: θέση}}, palia: [{s, p}]}: ΤΙ είναι το τρέχον μοντέλο
//   m/<παρτίδα>/k_<κλειδί>   κείμενο JSON {sha, gz: gzip σε base64, json: 1 όταν μέσα είναι κείμενο}
// Ένα κομμάτι δεν αλλάζει ποτέ στη θέση του, και ο χάρτης γράφεται τελευταίος: η σελίδα βλέπει ή ολόκληρο το παλιό μοντέλο ή ολόκληρο το νέο.
// Χωρίς χάρτη ισχύουν τα παλιά κλειδιά (/montela/<έργο>/<όροφος>). Τα γράφει το scripts/diafora_montelou.mjs.
export const XARTIS = 'xartis', KOMMATIA = 'm', EKDOSI_XARTI = 1;

/** Το κείμενο του χάρτη → ο χάρτης, ή null όταν λείπει. Άγνωστη μορφή είναι σφάλμα: τα παλιά κλειδιά θα έδειχναν παλιό κτίριο. */
export function diavaseXarti(keimeno) {
  if (keimeno === null || keimeno === undefined) return null;
  const x = JSON.parse(keimeno);
  if (x?.v !== EKDOSI_XARTI || !x.kleidia || typeof x.kleidia !== 'object') throw new Error('το μοντέλο 3D γράφτηκε με νεότερη μορφή· κάνε ανανέωση της σελίδας');
  return x;
}

/** {sha, gz, json} → {sha, json} ή {sha, u: τα bytes}· το b64 υπολογίζεται μόνο αν το ζητήσει κώδικας που δεν ξέρει το u. */
export async function aposympiese({ sha, gz, json }) {
  // κάθε browser με import maps, που η σελίδα χρειάζεται ήδη, το έχει· εξαίρεση ο Firefox 108 ως 112
  if (typeof DecompressionStream !== 'function') throw new Error('το μοντέλο 3D θέλει νεότερη έκδοση του browser');
  const s = atob(gz), t = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) t[i] = s.charCodeAt(i);
  const roi = new Response(new Blob([t]).stream().pipeThrough(new DecompressionStream('gzip')));
  if (json) return { sha, json: await roi.text() };
  return meB64({ sha, u: new Uint8Array(await roi.arrayBuffer()) });
}
const meB64 = ({ sha, u }) => ({ sha, u, get b64() { let k = ''; for (let i = 0; i < u.length; i += 0x8000) k += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(k); } });

// Ο worker (paketa_nima.js) έρχεται μόνο όπου υπάρχει: όχι στο node και όχι στην εκκίνηση της σελίδας.
let nima;
const paketa = () => (typeof Worker === 'function' ? (nima ??= import('./paketa_nima.js').catch(() => null)) : null);
/** Τοπική μνήμη του μοντέλου στον browser (mnimi_paketon.js). Κλειστή· με ?mnimi=1 ανοίγει μόνο σε αυτό το άνοιγμα (ADR-0042). */
const TOPIKI_MNIMI = false;
const energiMnimi = () => TOPIKI_MNIMI || new URLSearchParams(globalThis.location?.search ?? '').get('mnimi') === '1';
let topiki;
const mnimi = () => (typeof Worker === 'function' && energiMnimi() ? (topiki ??= import('./mnimi_paketon.js').catch(() => null)) : null);
const arneitai = e => /permission[ _]denied/i.test(`${e?.code} ${e?.message}`);
/** Ονομασμένες στιγμές για το ?xronoi=1 (xronoi_anoigmatos.js). */
const stigmi = o => { globalThis.performance?.mark?.(`anoigma:${o}`); };
/** Κείμενο της βάσης {sha, b64} (παλιά κλειδιά) → {sha, u, b64}, έξω από το νήμα της σελίδας όπου γίνεται. */
export async function diavasePalio(keimeno) {
  const x = await (await paketa())?.apokodikopoiise(keimeno);
  return x?.u ? meB64(x) : x ?? JSON.parse(keimeno);
}

const kb = n => `${Math.round(n / 1024)} KB`;
const xartes = new WeakMap();   // βάση → έργο → Promise του χάρτη: ευρετήριο και όροφοι μιας ανοιχτής σελίδας είναι πάντα από το ίδιο ανέβασμα

/**
 * Διαβάζει ένα κλειδί του μοντέλου, από όπου είναι. `freskos`: ο τωρινός χάρτης της βάσης, όχι αυτός με τον οποίο άνοιξε η σελίδα.
 * → {sha, u, b64} | {sha, json} από τον χάρτη, {palio: κείμενο} από τα παλιά κλειδιά, ή null όταν το μοντέλο δεν το έχει.
 */
export async function diavaseKleidi({ db, ref, get, ergo }, kleidi, { freskos = false } = {}) {
  const keimeno = async d => { const s = await get(ref(db, `montela/${ergo}/${d}`)); return s.exists() ? s.val() : null; };
  const neos = async () => {
    let k;
    // χωρίς πρόσβαση στο έργο δεν μένει ούτε το τοπικό αντίγραφο, ακόμη κι αν η μνήμη είναι τώρα κλειστή
    try { k = await keimeno(XARTIS); } catch (e) { if (arneitai(e) && typeof Worker === 'function') import('./mnimi_paketon.js').then(m => m.svise(ergo), () => {}); throw e; }
    const x = diavaseXarti(k);
    if (x) mnimi()?.then(m => m?.krata(ergo, Object.values(x.kleidia).map(y => y.s))).catch(() => {});
    return x;
  };
  let xartis;
  if (freskos) xartis = await neos();
  else {
    const vasi = db ?? get;
    if (!xartes.has(vasi)) xartes.set(vasi, new Map());
    const m = xartes.get(vasi);
    if (!m.has(ergo)) m.set(ergo, neos().catch(e => { m.delete(ergo); throw e; }));
    xartis = await m.get(ergo);
  }
  if (!xartis) {
    stigmi(`πακέτο ${kleidi}: ζητήθηκε από τη βάση, παλιό κλειδί χωρίς χάρτη`);
    const k = await keimeno(kleidi);
    if (k !== null) stigmi(`πακέτο ${kleidi}: ήρθε, ${kb(k.length)}`);
    return k === null ? null : { palio: k };
  }
  const x = Object.hasOwn(xartis.kleidia, kleidi) ? xartis.kleidia[kleidi] : null;
  if (!x) return null;
  const m = await mnimi(), topiko = await m?.vres(ergo, x.s);
  if (topiko) { stigmi(`πακέτο ${kleidi}: από τον browser, ${kb(topiko.u?.length ?? topiko.json.length)}`); return topiko.u ? meB64(topiko) : topiko; }
  stigmi(`πακέτο ${kleidi}: ζητήθηκε από τη βάση`);
  const k = await keimeno(`${KOMMATIA}/${x.p}`);
  if (k === null) throw new Error('βγήκε νεότερο μοντέλο 3D· κάνε ανανέωση της σελίδας');
  stigmi(`πακέτο ${kleidi}: ήρθε, ${kb(k.length)}`);
  const d = await (m ? m.kratise(k, ergo, x.s) : (await paketa())?.apokodikopoiise(k)) ?? JSON.parse(k);
  if (d.sha !== x.s) throw new Error(`το «${kleidi}» του μοντέλου 3D δεν ταιριάζει με το αποτύπωμά του (sha256)`);
  const ap = d.u ? meB64(d) : d.gz ? await aposympiese(d) : d;
  stigmi(`πακέτο ${kleidi}: αποκωδικοποιήθηκε`);
  return ap;
}
