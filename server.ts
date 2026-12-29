import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { parseTicket, triage } from './workflow.ts';

function respond(res: ServerResponse, status: number, body: unknown) {
  res.writeHead(status, {'Content-Type':'application/json'});
  res.end(JSON.stringify(body));
}

async function readBody(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let length = 0;
  for await (const part of req) {
    const chunk = Buffer.from(part);
    length += chunk.length;
    if (length > 24_000) throw new Error('Request too large');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

export function makeServer() {
  return createServer({requestTimeout:30000}, async (req,res) => {
    if (req.method === 'GET' && req.url === '/health') return respond(res,200,{status:'ok'});
    if (req.method !== 'POST' || req.url !== '/v1/triage') return respond(res,404,{error:'Not found'});
    let ticket;
    try { ticket = parseTicket(await readBody(req)); }
    catch { return respond(res,400,{error:'Invalid or oversized ticket'}); }
    try { return respond(res,200,await triage(ticket)); }
    catch { return respond(res,502,{error:'Provider failed or returned invalid output'}); }
  });
}
if (process.argv[1]?.endsWith('/server.ts') || process.argv[1]?.endsWith('\\server.ts')) {
  const port = Number(process.env.PORT || 8080);
  makeServer().listen(port, '0.0.0.0', () => console.log('Workflow API listening on port '+port));
}
