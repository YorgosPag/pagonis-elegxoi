// Η δουλειά του paketa_ergatis.js, χωρίς τον worker γύρω της: αποκωδικοποίηση ενός κομματιού του μοντέλου 3D (ADR-0042).

const seBase64 = b64 => {
  if (typeof Uint8Array.fromBase64 === 'function') return Uint8Array.fromBase64(b64);
  const s = atob(b64), u = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  return u;
};

/** Κείμενο της βάσης, {sha, gz, json} ή το παλιό {sha, b64} → {sha, u} ή {sha, json}. */
export async function apokodikopoiise(keimeno) {
  const d = JSON.parse(keimeno);
  if (typeof d.b64 === 'string') return { sha: d.sha, u: seBase64(d.b64) };
  if (typeof d.gz !== 'string') return d;
  if (typeof DecompressionStream !== 'function') throw new Error('το μοντέλο 3D θέλει νεότερη έκδοση του browser');
  const roi = new Response(new Blob([seBase64(d.gz)]).stream().pipeThrough(new DecompressionStream('gzip')));
  return d.json ? { sha: d.sha, json: await roi.text() } : { sha: d.sha, u: new Uint8Array(await roi.arrayBuffer()) };
}
