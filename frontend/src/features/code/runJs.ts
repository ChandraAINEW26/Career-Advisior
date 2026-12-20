import Worker from './runner.worker?worker';

export interface CaseIn { id: string; input: unknown[]; expected: unknown }
export interface CaseOut { testId: string; passed: boolean; actual?: unknown; error?: string; ms: number }
/** Runs JS in a Web Worker with a hard timeout. */
export function runJs(code: string, fn: string, cases: CaseIn[], timeoutMs = 4000): Promise<{ results: CaseOut[]; logs: string[]; timedOut: boolean }> {
  return new Promise((resolve) => {
    const w = new Worker();
    const timer = setTimeout(() => { w.terminate(); resolve({ results: cases.map((c) => ({ testId: c.id, passed: false, error: 'Time limit exceeded (possible infinite loop)', ms: timeoutMs })), logs: [], timedOut: true }); }, timeoutMs);
    w.onmessage = (e) => { clearTimeout(timer); w.terminate(); resolve({ results: e.data.results, logs: e.data.logs || [], timedOut: false }); };
    w.onerror = (e) => { clearTimeout(timer); w.terminate(); resolve({ results: cases.map((c) => ({ testId: c.id, passed: false, error: e.message || 'Runtime error', ms: 0 })), logs: [], timedOut: false }); };
    w.postMessage({ code, fn, cases });
  });
}
