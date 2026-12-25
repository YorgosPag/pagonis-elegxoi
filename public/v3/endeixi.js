// 3D-ΟΡΑΤ-01: σταθερή ένδειξη πάνω στο 3D όσο υπάρχουν κρυμμένα στοιχεία, όπως το κυανό περίγραμμα «Temporary Hide/Isolate»
// του Revit: περίγραμμα του καμβά + ετικέτα «Κρυμμένα: N στοιχεία · Δείξε όλα». Αν κρύφτηκε το επιλεγμένο: «Το επιλεγμένο
// στοιχείο κρύφτηκε · Δείξε το». Φτιάχνεται από τον viewer (καμία αλλαγή στη σελίδα), ίδια σε κάθε σελίδα που έχει τον viewer.
// ADR-0017: το κυανό μένει σταθερή τιμή σκόπιμα — λειτουργικό σήμα (κατάσταση «προσωρινά κρυμμένο», σαν το Temporary
// Hide/Isolate του Revit), όχι διακοσμητικό χρώμα έμφασης· ίδια λογική εξαίρεση με το .k-btn--kindynos (σημείο 2 του ADR).
// Το #fff παρακάτω (λευκό κείμενο/φόντο πάνω στο ίδιο το XROMA) γίνεται var(--white) — μοναδική πραγματική παράβαση εδώ.
const XROMA = '#0aa5c8';

export const plithos = n => `Κρυμμένα: ${n} ${n === 1 ? 'στοιχείο' : 'στοιχεία'}`;

export function endeixi(ctx) {
  const { canvas, ev } = ctx, goneas = canvas.parentElement, egg = canvas.ownerDocument;
  if (!goneas || !egg) return { katastrofi() {} };
  const kouti = egg.createElement('div');
  kouti.className = 'v3-kryfa';
  kouti.setAttribute('role', 'status');
  kouti.hidden = true;
  Object.assign(kouti.style, {
    position: 'absolute', right: '10px', top: '10px', zIndex: '3', maxWidth: 'calc(100% - 20px)',
    display: 'flex', flexWrap: 'wrap', gap: '6px 10px', alignItems: 'center',
    padding: '6px 10px', borderRadius: 'var(--r-sm)', background: XROMA, color: 'var(--white)', font: 'var(--fw-semibold) var(--fs-sm)/1.3 var(--font)',
    boxShadow: 'var(--sk-2)',
  });
  const koumpi = (kleidi, txt, title, f) => {
    const b = egg.createElement('button');
    b.type = 'button'; b.dataset.e = kleidi; b.textContent = txt; b.title = title;   // data-e: το βρίσκει το μητρώο εντολών
    Object.assign(b.style, { font: 'inherit', color: XROMA, background: 'var(--white)', border: '0', borderRadius: 'var(--r-sm)', padding: '3px 8px', cursor: 'pointer' });
    b.addEventListener('click', e => { e.stopPropagation(); f(); });
    return b;
  };
  const keimeno = egg.createElement('span');
  const ola = koumpi('ola', 'Δείξε όλα', 'Δείχνει ξανά όλα τα κρυμμένα στοιχεία', () => ctx.oratotita.vale({}, true));
  const epil = egg.createElement('span'); epil.hidden = true;
  const epilKeim = egg.createElement('span'); epilKeim.textContent = 'Το επιλεγμένο στοιχείο κρύφτηκε';
  epil.append(epilKeim, ' ', koumpi('deixe-to', 'Δείξε το', 'Δείχνει ξανά το στοιχείο και το επιλέγει', () => ctx.epilogi.api.deixeKryfo()));
  kouti.append(keimeno, ola, epil);
  goneas.append(kouti);

  let n = 0, kryfike = null;
  function deixe() {
    kouti.hidden = !n && !kryfike;
    keimeno.textContent = n ? plithos(n) : ''; keimeno.hidden = ola.hidden = !n;
    epil.hidden = !kryfike;
    canvas.style.outline = n ? `3px solid ${XROMA}` : '';
    canvas.style.outlineOffset = n ? '-3px' : '';
  }
  const off = [
    ev.on('oratotita', o => { n = o?.kryfa ?? ctx.oratotita.kryfa(); deixe(); }),
    ev.on('kryfike', k => { kryfike = k; deixe(); }),
  ];
  n = ctx.oratotita.kryfa(); deixe();

  return {
    katastrofi() { off.forEach(f => f()); kouti.remove(); canvas.style.outline = canvas.style.outlineOffset = ''; },
  };
}
