// Τα φανταστικά αποτελέσματα χιλιοστών για τα τεστ. Το αποτύπωμα της πηγής υπολογίζεται εδώ, δεν κρατιέται στο repo (ADR-0003).
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

export const FANTASTIKA = JSON.parse(readFileSync(new URL('xiliosta_fantastika.json', import.meta.url), 'utf8'));
for (const r of Object.values(FANTASTIKA)) for (const p of r.piges) p.sha256 = createHash('sha256').update(p.arxeio).digest('hex');
