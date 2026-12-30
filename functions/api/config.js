// GET /api/config on Cloudflare Pages: quotes, flowers, challenges and seed rules. Public content only, never user data.
import config from '../../server/config.json';

const body = JSON.stringify(config);
const etag = `"${config.version}"`;
const headers = { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'public, max-age=300, stale-while-revalidate=86400', ETag: etag, 'X-Content-Type-Options': 'nosniff' };

export function onRequestGet({ request }) {
  if (request.headers.get('if-none-match') === etag) return new Response(null, { status: 304, headers });
  return new Response(body, { headers: { ...headers, 'Content-Type': 'application/json; charset=utf-8' } });
}
