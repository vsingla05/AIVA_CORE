import { aiModel } from '../ai/geminiClient.js'
import { taskPrompts } from '../ai/prompts.js'

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function simpleHeuristicClassifier(reason) {
  if (!reason || typeof reason !== 'string') return 'INVALID';
  const r = reason.toLowerCase();
  // overloaded
  if (/(overload|overloaded|too many|capacity|busy|workload|55\/40|55\/40)/i.test(r)) return 'VALID_OVERLOAD';
  // lacks skill
  if (/(skill|skills|unskilled|inexperience|no experience|not familiar|dont know|don't know|unable to)/i.test(r)) return 'VALID_UNSKILLED';
  // time/deadline
  if (/(deadline|short|soon|urgent|too short|cannot meet|can't meet|no time|no time to)/i.test(r)) return 'VALID_TIME';
  // personal/health
  if (/(sick|fever|hospital|hospitalized|family|emergency|personal|illness|ill)/i.test(r)) return 'VALID_PERSONAL';
  return 'INVALID';
}

export async function classifyEmployeeRejection(reason) {
  // Build prompt
  const prompt = typeof taskPrompts.classifyEmployeeRejection === 'function'
    ? taskPrompts.classifyEmployeeRejection(reason)
    : String(taskPrompts.classifyEmployeeRejection).replace('{reason}', String(reason));

  const maxAttempts = 3;
  let attempt = 0;
  let delay = 400; // ms initial

  while (attempt < maxAttempts) {
    attempt += 1;
    try {
      const result = await aiModel.generateContent(prompt);
      // Some SDKs return different shapes; be defensive
      const classification = (result?.response?.text && typeof result.response.text === 'function')
        ? result.response.text().trim()
        : (result?.text || result?.content || '') + '';
      if (classification) return classification;
      // if empty, fallthrough to retry
      console.warn(`[classifyEmployeeRejection] empty classification on attempt ${attempt}`);
    } catch (err) {
      // If model is rate-limited or unavailable, retry with backoff
      console.error(`[classifyEmployeeRejection] attempt ${attempt} error:`, err?.message || err);
      // If this was the last attempt, break to fallback
      if (attempt >= maxAttempts) break;
      // exponential backoff with jitter
      const jitter = Math.floor(Math.random() * 200);
      await sleep(delay + jitter);
      delay *= 2;
      continue;
    }
  }

  console.error('[classifyEmployeeRejection] LLM unavailable after retries — using heuristic fallback');
  // fallback classifier (fast, deterministic)
  try {
    return simpleHeuristicClassifier(reason);
  } catch (err) {
    console.error('heuristic classifier failed:', err);
    return 'INVALID';
  }
}
