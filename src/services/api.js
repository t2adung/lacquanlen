// The only place that talks to the shared database: functions lq_* of supabase/migrations/0090_lacquan.sql, over plain HTTPS.
// Every answer has a code; 'net' means that no usable answer came back. Nothing about the visitor is ever put in the address.
import { logEvent } from './log.js';

const base = import.meta.env.VITE_SUPABASE_URL, key = import.meta.env.VITE_SUPABASE_KEY; // the public key
export async function rpc(fn, args) {
  const began = Date.now(); let status = 0;
  try {
    const r = await fetch(`${base}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json' }, body: JSON.stringify(args), signal: AbortSignal.timeout(10000) });
    status = r.status; const out = r.ok ? await r.json() : null;
    if (typeof out?.code === 'string') return out;
  } catch { /* no connection: told below */ }
  logEvent({ event: fn, code: 'net', status, ms: Date.now() - began });
  return { code: 'net' };
}
