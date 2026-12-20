import { config } from '../config.js';

export interface LlmRequest { system: string; user: string; json?: boolean; maxTokens?: number; history?: { role: 'user' | 'assistant'; content: string }[] }

export function liveConfigured(): { ok: boolean; provider: string; model?: string; reason?: string } {
  if (config.ai.mode !== 'live') return { ok: false, provider: 'mock', reason: 'AI_MODE is not "live"' };
  const p = config.ai.provider;
  if (p === 'openai') return config.ai.openai.apiKey ? { ok: true, provider: p, model: config.ai.openai.model } : { ok: false, provider: p, reason: 'OPENAI_API_KEY missing' };
  if (p === 'azure') return config.ai.azure.apiKey && config.ai.azure.endpoint && config.ai.azure.deployment ? { ok: true, provider: p, model: config.ai.azure.deployment } : { ok: false, provider: p, reason: 'Azure OpenAI settings missing' };
  if (p === 'anthropic') return config.ai.anthropic.apiKey ? { ok: true, provider: p, model: config.ai.anthropic.model } : { ok: false, provider: p, reason: 'ANTHROPIC_API_KEY missing' };
  return { ok: false, provider: String(p), reason: 'Unknown AI_PROVIDER' };
}

async function post(url: string, headers: Record<string, string>, body: unknown): Promise<any> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), config.ai.timeoutMs);
  try {
    const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body), signal: ctrl.signal });
    if (!res.ok) throw new Error(`LLM HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
    return await res.json();
  } finally { clearTimeout(t); }
}

/** Provider-independent completion. Returns raw text. */
export async function complete(req: LlmRequest): Promise<string> {
  const msgs = [...(req.history || []), { role: 'user' as const, content: req.user }];
  const sys = req.json ? `${req.system}\nRespond with a single valid JSON object only, no prose.` : req.system;
  const p = config.ai.provider;
  if (p === 'openai' || p === 'azure') {
    const c = p === 'openai' ? config.ai.openai : config.ai.azure;
    const url = p === 'openai' ? `${config.ai.openai.baseUrl}/chat/completions` : `${config.ai.azure.endpoint.replace(/\/$/, '')}/openai/deployments/${config.ai.azure.deployment}/chat/completions?api-version=${config.ai.azure.apiVersion}`;
    const headers: Record<string, string> = p === 'openai' ? { authorization: `Bearer ${c.apiKey}` } : { 'api-key': c.apiKey };
    const body: any = { messages: [{ role: 'system', content: sys }, ...msgs], max_tokens: req.maxTokens || 900, temperature: 0.4 };
    if (p === 'openai') body.model = config.ai.openai.model;
    if (req.json) body.response_format = { type: 'json_object' };
    const r = await post(url, headers, body);
    return r.choices?.[0]?.message?.content ?? '';
  }
  const a = config.ai.anthropic;
  const r = await post(`${a.baseUrl}/v1/messages`, { 'x-api-key': a.apiKey, 'anthropic-version': '2023-06-01' }, { model: a.model, max_tokens: req.maxTokens || 900, system: sys, messages: msgs });
  return (r.content || []).filter((b: any) => b.type === 'text').map((b: any) => b.text).join('');
}

export function parseJson<T = any>(s: string): T {
  const m = s.match(/\{[\s\S]*\}/);
  return JSON.parse(m ? m[0] : s) as T;
}
