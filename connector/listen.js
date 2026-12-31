// Connects the app to the network. The MCP package reads every request as text,
// which damages recordings, so it handles only Claude's requests.
import { createServer } from 'node:http';
import { Readable } from 'node:stream';
import { toNodeHandler } from '@modelcontextprotocol/node';

export function listen(app, port, ready) {
  const claude = toNodeHandler({ fetch: app });
  return createServer(async (req, res) => {
    if (req.url.split('?')[0] === '/mcp') return claude(req, res);
    try {
      const headers = new Headers();
      for (const [k, v] of Object.entries(req.headers)) if (v !== undefined && !k.startsWith(':')) headers.set(k, Array.isArray(v) ? v.join(', ') : v);
      const body = ['GET', 'HEAD'].includes(req.method) ? undefined : Readable.toWeb(req);
      // Without a stated length there is no way to refuse something too large.
      if (body && req.headers['content-length'] === undefined) { res.writeHead(411, { connection: 'close' }).end(); return; }
      const answer = await app(new Request(`http://${req.headers.host || 'localhost'}${req.url}`, { method: req.method, headers, ...(body ? { body, duplex: 'half' } : {}) }));
      const reply = Buffer.from(await answer.arrayBuffer());
      res.writeHead(answer.status, { ...Object.fromEntries(answer.headers), ...(answer.headers.getSetCookie().length ? { 'set-cookie': answer.headers.getSetCookie() } : {}), ...(body && !req.complete ? { connection: 'close' } : {}) }).end(reply);
    } catch (e) {
      console.error('A request failed:', e.message.slice(0, 200));
      if (!res.headersSent) res.writeHead(400, { connection: 'close' });
      res.end();
    }
  }).listen(port, '127.0.0.1', ready);
}
