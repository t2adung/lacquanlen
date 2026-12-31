// GET /api/config on Vercel: quotes, flowers, challenges and seed rules. Public content only, never user data. Logs nothing.
import config from '../server/config.json' with { type: 'json' };

const body = JSON.stringify(config), etag = `"${config.version}"`;
const headers = { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400', ETag: etag, 'X-Content-Type-Options': 'nosniff' };

export function GET(request) {
  if (request.headers.get('if-none-match') === etag) return new Response(null, { status: 304, headers });
  return new Response(body, { headers: { ...headers, 'Content-Type': 'application/json; charset=utf-8' } });
}
