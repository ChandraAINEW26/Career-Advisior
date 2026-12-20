/// <reference lib="webworker" />
// Sandboxed JavaScript runner. Runs inside a dedicated Web Worker (no DOM / no cookies / no access to app state);
// the host terminates the worker if it exceeds the time limit.
interface Msg { code: string; fn: string; cases: { id: string; input: unknown[]; expected: unknown }[] }
const deepEq = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
self.onmessage = (ev: MessageEvent<Msg>) => {
  const { code, fn, cases } = ev.data;
  const out: { testId: string; passed: boolean; actual?: unknown; error?: string; ms: number }[] = [];
  let fnRef: ((...a: unknown[]) => unknown) | null = null;
  try {
     
    fnRef = new Function(`"use strict";\n${code}\n;return typeof ${fn} === 'function' ? ${fn} : undefined;`)() as typeof fnRef;
    if (!fnRef) throw new Error(`Function "${fn}" is not defined`);
  } catch (e: any) {
    (self as any).postMessage({ results: cases.map((c) => ({ testId: c.id, passed: false, error: String(e?.message || e), ms: 0 })) }); return;
  }
  const logs: string[] = [];
  const origLog = console.log; console.log = (...a: unknown[]) => { logs.push(a.map(String).join(' ')); };
  for (const c of cases) {
    const t0 = performance.now();
    try { const actual = (fnRef as (...a: unknown[]) => unknown)(...structuredClone(c.input)); out.push({ testId: c.id, passed: deepEq(actual, c.expected), actual: actual === undefined ? null : actual, ms: Math.round(performance.now() - t0) }); }
    catch (e: any) { out.push({ testId: c.id, passed: false, error: String(e?.message || e), ms: Math.round(performance.now() - t0) }); }
  }
  console.log = origLog;
  (self as any).postMessage({ results: out, logs });
};
