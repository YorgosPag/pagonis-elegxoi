// Τεστ συμβολαίου: η άρθρωση του θαλάμου ακριβώς όπως τη γράφει το pagonis-bim (anelkystiras/thalamos.py →
// glb_arthroseis/arthroseis.py) και όπως τη διαβάζει η σελίδα (public/v3/anelkystiras.js).
// Στο IFC: PRISMATIC σε +Z, LowerLimit 0 (κατώτερη στάση), UpperLimit = διαδρομή, DefaultValue 0, Stops = στάθμες κόσμου (m).
// Στο GLB: AxisDirection σε κόσμο του 3D (Y πάνω), Stops ως στάθμες Y, bb[1] = στάθμη της κατώτερης στάσης.
// Συνθετικά δεδομένα (ADR-0007), κανένα στοιχείο έργου.
import './v3_three.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';

const A = await import('../../public/v3/anelkystiras.js');

// Οι πέντε ιδιότητες του PAGONIS_Arthrosi + Mode + Stops, με τα ονόματα και τις μονάδες της εξαγωγής του bim.
const arthBim = ({ upper, stops }) => [{
  JointType: 'PRISMATIC', AxisLocation: [0, 0, 0], AxisDirection: [0, 1, 0],
  LowerLimit: 0, UpperLimit: upper, DefaultValue: 0, Mode: 'ANOIGMA', Stops: stops,
}];
const thalamos = ({ upper, stops, katoY }) => ({
  n: 'ΘΑΛΑΜΟΣ', ifc: 'IfcTransportElement.ELEVATOR', gid: 'GID-T', arth: arthBim({ upper, stops }),
  bb: [0, katoY, 0, 1.4, katoY + 2.3, 1.6],
});
const strogg = l => l.map(x => +x.toFixed(9));

function staseis(f) {
  const { anelkystires, choris } = A.vresAnelkystires([f]);
  assert.deepEqual(choris, [], 'ο θάλαμος του bim πρέπει να αναγνωρίζεται ως κινητός');
  const [a] = anelkystires;
  const ypopsifies = A.staseisApoArth(a.raw, []);
  return { a, st: A.staseisAnelkystira({ arthrosi: a.arthrosi, vasi: a.vasi, ypopsifies }) };
}

test('συμβόλαιο bim → σελίδα: Lower 0, Upper 6, Stops [0, 3, 6], bb[1] = 0 ⇒ t = [0, 0,5, 1]', () => {
  const { a, st } = staseis(thalamos({ upper: 6, stops: [0, 3, 6], katoY: 0 }));
  assert.equal(a.vasi, 0);
  assert.deepEqual(a.raw.Stops, [0, 3, 6], 'τα Stops φτάνουν αυτούσια στη σελίδα');
  assert.deepEqual(strogg(st.map(s => s.t)), [0, 0.5, 1]);
  assert.deepEqual(strogg(st.map(s => s.q)), [0, 3, 6]);
  assert.equal(A.timiIfc(a.arthrosi), 0, 'DefaultValue 0 = ο θάλαμος φορτώνει στην κατώτερη στάση');
});

test('συμβόλαιο με υπόγειο: Stops [−1,5, 1,5, 4,5], bb[1] = −1,5 ⇒ t = [0, 0,5, 1]', () => {
  const { a, st } = staseis(thalamos({ upper: 6, stops: [-1.5, 1.5, 4.5], katoY: -1.5 }));
  assert.equal(a.vasi, -1.5);
  assert.deepEqual(strogg(st.map(s => s.t)), [0, 0.5, 1]);
  assert.deepEqual(strogg(st.map(s => s.ypsos)), [-1.5, 1.5, 4.5]);
});

test('συμβόλαιο: UpperLimit μικρότερο από τη διαδρομή των Stops ⇒ η ανώτερη στάση κόβεται, δεν παραμορφώνεται το t', () => {
  const { st } = staseis(thalamos({ upper: 3, stops: [0, 3, 6], katoY: 0 }));
  assert.deepEqual(strogg(st.map(s => s.t)), [0, 1]);
  assert.deepEqual(strogg(st.map(s => s.ypsos)), [0, 3]);
});
