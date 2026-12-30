// GET /api/config: everything the app needs at start-up. Public content only, never user data.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const body = JSON.stringify(JSON.parse(readFileSync(join(process.cwd(), 'config.json'), 'utf8')));
const etag = `"${JSON.parse(body).version}"`;
const headers = { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400', ETag: etag, 'X-Content-Type-Options': 'nosniff' };

export function GET(request) {
  if (request.headers.get('if-none-match') === etag) return new Response(null, { status: 304, headers });
  return new Response(body, { headers: { ...headers, 'Content-Type': 'application/json; charset=utf-8' } });
}
