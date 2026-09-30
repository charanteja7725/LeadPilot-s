import { createServer } from 'node:http';
import { randomUUID, timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { leadSchema } from '../shared/schema.js';
import { ApiError, generateOutreach } from './ai.js';

function json(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(JSON.stringify(body));
}

async function readBody(req) {
  let length = 0; const chunks = [];
  for await (const chunk of req) {
    length += chunk.length;
    if (length > 16000) throw new ApiError(413, 'BODY_TOO_LARGE', 'The request is too large. Shorten the lead details.');
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString()); }
  catch { throw new ApiError(400, 'INVALID_JSON', 'Send a valid JSON request.'); }
}

export function createApp({ env = process.env, generator = generateOutreach, serveStatic = false } = {}) {
  const limits = new Map(); let budgetDay = ''; let budget = 0;
  return createServer(async (req, res) => {
    try {
      const path = new URL(req.url, 'http://localhost').pathname;
      if (path === '/api/health' && req.method === 'GET') {
        return json(res, 200, { status: 'ok', aiConfigured: Boolean(env.GEMINI_API_KEY), service: 'LeadPilot API' });
      }
      if (path === '/api/generate') {
        if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); throw new ApiError(405, 'METHOD_NOT_ALLOWED', 'Use POST for generation.'); }
        const secret = env.BACKEND_SHARED_SECRET;
        if (env.NODE_ENV === 'production' && !secret) throw new ApiError(503, 'SERVER_CONFIGURATION', 'The backend proxy secret is not configured.');
        if (secret) {
          const supplied = Buffer.from(String(req.headers['x-leadpilot-secret'] || ''));
          const expected = Buffer.from(secret);
          if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) throw new ApiError(401, 'UNAUTHORIZED', 'Access this endpoint through the application.');
        }
        if (!String(req.headers['content-type']).toLowerCase().startsWith('application/json')) throw new ApiError(415, 'CONTENT_TYPE', 'Use application/json.');
        const input = leadSchema.safeParse(await readBody(req));
        if (!input.success) return json(res, 400, { error: 'VALIDATION_ERROR', message: 'Please check the lead details.', fields: input.error.flatten().fieldErrors });
        const now = Date.now();
        for (const [key, value] of limits) if (value.expires < now) limits.delete(key);
        // Forwarded identity is trusted only after the proxy secret is verified.
        const ip = secret ? String(req.headers['x-leadpilot-client'] || req.socket.remoteAddress) : req.socket.remoteAddress;
        const limit = limits.get(ip) || { count: 0, expires: now + 900000 };
        if (limit.count >= 10) { res.setHeader('Retry-After', Math.ceil((limit.expires - now) / 1000)); throw new ApiError(429, 'RATE_LIMIT', 'You have reached 10 requests in 15 minutes. Please try again later.'); }
        const day = new Date().toISOString().slice(0, 10);
        if (day !== budgetDay) { budgetDay = day; budget = 0; }
        if (budget >= 200) throw new ApiError(429, 'DAILY_LIMIT', 'This demo has reached its daily request limit. Please try tomorrow.');
        if (!env.GEMINI_API_KEY) throw new ApiError(503, 'AI_NOT_CONFIGURED', 'AI generation is not configured yet. The owner needs to add the server API key.');
        limit.count++; limits.set(ip, limit); budget++;
        const started = Date.now();
        const generated = await generator(input.data, { env });
        return json(res, 200, { ...generated, id: randomUUID(), createdAt: new Date().toISOString(), source: 'ai', durationMs: Date.now() - started });
      }
      if (path.startsWith('/api/')) throw new ApiError(404, 'NOT_FOUND', 'Endpoint not found.');
      if (serveStatic && ['GET', 'HEAD'].includes(req.method)) {
        const root = resolve('dist');
        const file = resolve(root, '.' + decodeURIComponent(path === '/' ? '/index.html' : path));
        if (!file.startsWith(root + sep)) throw new ApiError(404, 'NOT_FOUND', 'Page not found.');
        const types = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
        try {
          const data = await readFile(file);
          res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff' });
          return res.end(req.method === 'HEAD' ? undefined : data);
        } catch { throw new ApiError(404, 'NOT_FOUND', 'Page not found.'); }
      }
      throw new ApiError(404, 'NOT_FOUND', 'Page not found.');
    } catch (error) {
      // Never log prompts, personal lead details or provider responses.
      if (!res.headersSent) json(res, error instanceof ApiError ? error.status : 500, { error: error.code || 'SERVER_ERROR', message: error instanceof ApiError ? error.message : 'An unexpected server error occurred.' });
    }
  });
}
