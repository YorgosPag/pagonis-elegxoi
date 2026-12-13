// Η ΜΙΑ αντιστοίχιση «όνομα αρχείου -> κλειδί στη βάση -> συνάρτηση του viewer».
// Τη χρησιμοποιούν και η σελίδα (fortotis.js) και το ανέβασμα (scripts/anevasma.mjs).

export const ERGO_ID = /^[a-z0-9_-]{1,40}$/;

/** @returns {{kleidi: string[], synartisi: string}} */
export function antistoixia(arxeio) {
  if (arxeio === 'ergo.js') return { kleidi: ['ergo'], synartisi: 'ergo' };
  if (arxeio === 'katopsi.js') return { kleidi: ['katopsi'], synartisi: 'katopsi' };
  const m = /^elegxos_([A-Za-z0-9_-]{1,40})\.js$/.exec(arxeio);
  if (m) return { kleidi: ['elegxoi', m[1]], synartisi: 'elegxos' };
  throw new Error(`Άγνωστο αρχείο δεδομένων: ${arxeio}`);
}

export const diavase = (dedomena, kleidi) => kleidi.reduce((d, k) => d?.[k], dedomena);
