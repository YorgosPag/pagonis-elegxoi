// Ήσυχες εντολές (ΡΟΗ-05 Α.3, #71). Hook PreToolUse (matcher Bash) των λωρίδων:
//   node scripts/isyxes_entoles.mjs
// Εντολή τεστ / build / git log χωρίς δικό της κόψιμο ⇒ κρατά μόνο τις τελευταίες N γραμμές της εξόδου.
// Πρότυπο: η συνταγή «filter test output» της Anthropic (code.claude.com/docs/en/costs): updatedInput με `| tail`.
// Διαφορά: ο κωδικός εξόδου της εντολής κρατιέται (PIPESTATUS), ώστε το «απέτυχε» να μη χάνεται πίσω από το tail.
// Δεν δίνει permissionDecision: οι κανονικοί έλεγχοι άδειας ισχύουν όπως πριν. Πηγή: code.claude.com/docs/en/hooks
// (PreToolUse, «updatedInput»: αντικαθιστά την είσοδο του εργαλείου και οι κανόνες άδειας ελέγχονται πάνω στη νέα είσοδο·
// χωρίς permissionDecision ισχύει η κανονική ροή αδειών, ενώ το "allow" θα την παρέκαμπτε). Το ίδιο κάνει και το
// παράδειγμα της σελίδας code.claude.com/docs/en/costs. Κάθε σφάλμα ⇒ έξοδος 0 χωρίς έξοδο.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const GRAMMES = 80;

/** Εντολές με μεγάλη έξοδο: τεστ, build, git log. Στην αρχή της εντολής ή μετά από `&&` / `;`. */
const THORYVODEIS = [
  /\bnode\s+(?:[^|;&]*\s)?--test\b/,
  /\bnpm\s+(?:run\s+)?(?:test|build)\b/,
  /\bnpx\s+(?:playwright|vitest|jest)\b/,
  /\bpytest\b/,
  /\bgit\s+log\b/,
];

/** Ήδη κομμένη ή ανακατευθυνόμενη έξοδος, ή σύνθετη εντολή που δεν πειράζεται. */
const AFINETAI = [
  /\|/,          // ήδη σε pipe (tail, head, grep, …)
  />/,           // ανακατεύθυνση σε αρχείο
  /<</,          // heredoc
  /\n/,          // πολλές γραμμές
  /(?:^|[;&|(\s])cd\s/, // αλλαγή φακέλου: μέσα σε ( … ) δεν θα έμενε για τις επόμενες εντολές
  /\bgit\s+log\b[^;&]*\s(?:-n\s*\d+|-\d+|--max-count)/, // git log με δικό του όριο
];

/** Επιστρέφει τη νέα εντολή ή null αν δεν πρέπει να αλλάξει. */
export function isyxi(entoli, grammes = GRAMMES) {
  if (typeof entoli !== 'string' || !entoli.trim()) return null;
  if (!THORYVODEIS.some((r) => r.test(entoli))) return null;
  if (AFINETAI.some((r) => r.test(entoli))) return null;
  return `( ${entoli.trim()} ) 2>&1 | tail -n ${grammes}; (exit \${PIPESTATUS[0]})`;
}

/** Από την είσοδο του hook στην έξοδό του (ή null). */
export function apantisi(e = {}) {
  if (e.tool_name !== 'Bash' || !e.tool_input || e.tool_input.run_in_background) return null;
  const nea = isyxi(e.tool_input.command);
  if (!nea) return null;
  return { hookSpecificOutput: { hookEventName: 'PreToolUse', updatedInput: { ...e.tool_input, command: nea } } };
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  try {
    let e = {}; try { e = JSON.parse(readFileSync(0, 'utf8') || '{}'); } catch { /* κενό */ }
    const exodos = apantisi(e);
    if (exodos) process.stdout.write(JSON.stringify(exodos));
  } catch (x) { console.error(`✗ isyxes_entoles: ${x.message}`); }
  process.exitCode = 0;
}
