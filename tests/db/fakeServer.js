// Stands in for a Supabase project, for tests and pictures only: the same addresses as the real one, with the real SQL behind them (harness.js).
// It proves nothing about a real project: sign-in, CAPTCHA and rate limits by address are made up here.
import { randomUUID as uuid } from 'node:crypto';
import { createServer } from 'node:http';
import { bed, json, lit } from './harness.js';

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const typed = (k, v) => (k === 'p_bed' ? bed(v) : k === 'p_ops' ? json(v) : v);
// db: from cluster.database(). calls: everything that arrived. rule(name, body): change it to make trouble for a call:
// 'lost' (nothing arrives), 'mute' (it is done, but the answer is lost), a number (that status, nothing done), { status, out } (this answer, nothing done; a string is sent as it is), or a promise to wait for first.
export async function fakeServer(db, port = 0) {
  const life = { seconds: 3600 }, renew = new Map(), me = { calls: [], rule: () => undefined, life };
  const session = (id) => {
    const refresh = uuid(), at = Math.floor(Date.now() / 1000); renew.set(refresh, id);
    return { access_token: `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ sub: id, role: 'authenticated', exp: at + life.seconds })}.x`, token_type: 'bearer', expires_in: life.seconds, expires_at: at + life.seconds, refresh_token: refresh, user: { id, aud: 'authenticated', role: 'authenticated', is_anonymous: true, app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() } };
  };
  async function answer(name, body, auth) {
    if (name === 'signup') { const id = uuid(); await db.admin(`insert into auth.users (id) values ('${id}')`); return [200, session(id)]; }
    if (name === 'token') { const id = renew.get(body.refresh_token), there = id && await db.value(`select 1 from auth.users where id = '${id}'`); renew.delete(body.refresh_token); return there ? [200, session(id)] : [400, { code: 'refresh_token_not_found', msg: 'Invalid Refresh Token' }]; }
    let who; try { who = JSON.parse(Buffer.from(auth.split('.')[1], 'base64url')); } catch { return [401, { code: '42501', message: 'permission denied' }]; }
    if (who.exp * 1000 < Date.now()) return [401, { code: 'PGRST303', message: 'JWT expired' }];
    try { return [200, JSON.parse((await db.as(who.sub, `select public.${name}(${Object.entries(body).map(([k, v]) => `${k} => ${lit(typed(k, v))}`).join(', ')});`)).at(-1))]; } catch (e) { return [400, { code: 'XX000', message: e.message }]; }
  }
  const server = createServer(async (req, res) => {
    let text = ''; for await (const part of req) text += part;
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*, authorization, apikey, content-type, x-client-info, x-supabase-api-version, content-profile, accept-profile, prefer', 'access-control-allow-methods': '*' };
    if (req.method === 'OPTIONS') { res.writeHead(204, cors).end(); return; }
    const name = new URL(req.url, 'http://x').pathname.split('/').at(-1), body = text ? JSON.parse(text) : {};
    me.calls.push({ name, body, text });
    const rule = await me.rule(name, body);
    if (rule === 'lost') { req.socket.destroy(); return; }
    const [status, out] = typeof rule === 'number' ? [rule, {}] : rule?.status ? [rule.status, rule.out] : await answer(name, body, req.headers.authorization || '');
    if (rule === 'mute') { req.socket.destroy(); return; }
    res.writeHead(status, { ...cors, 'content-type': 'application/json' }).end(typeof out === 'string' ? out : JSON.stringify(out));
  });
  await new Promise((ok) => server.listen(port, '127.0.0.1', ok));
  me.url = `http://127.0.0.1:${server.address().port}`;
  me.names = () => me.calls.map((c) => c.name);
  me.stop = () => new Promise((ok) => { server.closeAllConnections(); server.close(ok); });
  return me;
}
