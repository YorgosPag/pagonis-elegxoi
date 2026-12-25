// ADR-0017, σημείο 12: ΕΝΑ ουδέτερο φόντο για κάθε καμβά 3D / 2D, ίδιο με το --panel του koino.css. Ο καμβάς (three.js, canvas 2D)
// δεν διαβάζει var(--…), γι' αυτό η τιμή γράφεται εδώ μία φορά· το τεστ v3_fonto_kamva ελέγχει ότι δεν αποκλίνει από το koino.css.
// Ισχύει όταν η σελίδα δεν δίνει δικό της φόντο (xromata). Εξαίρεση: η «Νύχτα» του ilios.js, που προσομοιώνει ουρανό.
export const FONTO_KAMVA = '#f4f7fa';
export const FONTO_KAMVA_SKOTEINO = '#0f2740';
