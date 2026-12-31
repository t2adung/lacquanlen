// Stands in for the shared Supabase project, for tests and pictures only: the same addresses as the real one, with the real SQL behind them (harness.js).
import { createServer } from 'node:http';

// db: from cluster.database(). calls: everything that arrived. rule(name, body): change it to make trouble for a call:
// 'lost' (nothing arrives), 'mute' (it is done, but the answer is lost), a number (that status, nothing done), or a promise to wait for first.
export async function fakeServer(db, port = 0) {
  const me = { calls: [], rule: () => undefined };
  async function answer(name, body) { try { return [200, await db.rpc(name, body)]; } catch (e) { return [400, { code: 'XX000', message: e.message }]; } }
  const server = createServer(async (req, res) => {
    let text = ''; for await (const part of req) text += part;
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'apikey, content-type', 'access-control-allow-methods': 'POST' };
    if (req.method === 'OPTIONS') { res.writeHead(204, cors).end(); return; }
    const name = new URL(req.url, 'http://x').pathname.replace('/rest/v1/rpc/', ''), body = JSON.parse(text);
    me.calls.push({ name, body, text });
    const rule = await me.rule(name, body);
    if (rule === 'lost') { req.socket.destroy(); return; }
    const [status, out] = typeof rule === 'number' ? [rule, {}] : req.headers.apikey ? await answer(name, body) : [401, {}];
    if (rule === 'mute') { req.socket.destroy(); return; }
    res.writeHead(status, { ...cors, 'content-type': 'application/json' }).end(JSON.stringify(out));
  });
  await new Promise((ok) => server.listen(port, '127.0.0.1', ok));
  me.url = `http://127.0.0.1:${server.address().port}`;
  me.names = () => me.calls.map((c) => c.name);
  me.stop = () => new Promise((ok) => { server.closeAllConnections(); server.close(ok); });
  return me;
}
