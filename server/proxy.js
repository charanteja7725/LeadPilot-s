export async function proxy(req, res, route, fetchImpl = fetch) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  const method = route === 'health' ? 'GET' : 'POST';
  if (req.method !== method) { res.setHeader('Allow', method); return res.status(405).json({ message: `Use ${method}.` }); }
  const base = process.env.BACKEND_URL;
  const secret = process.env.BACKEND_SHARED_SECRET;
  if (!base || !secret) return res.status(503).json({ error: 'BACKEND_NOT_CONFIGURED', message: 'The backend connection is not configured yet.' });
  const payload = route === 'generate' ? JSON.stringify(req.body) : undefined;
  if (payload && Buffer.byteLength(payload) > 16000) return res.status(413).json({ message: 'The request is too large.' });
  try {
    const url = new URL(`/api/${route}`, base);
    if (url.protocol !== 'https:') throw new Error('HTTPS required');
    const upstream = await fetchImpl(url, {
      method,
      headers: {
        'Content-Type': 'application/json', 'x-leadpilot-secret': secret,
        'x-leadpilot-client': String(req.headers['x-vercel-forwarded-for'] || req.headers['x-real-ip'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim(),
      },
      body: payload, signal: AbortSignal.timeout(55000), redirect: 'error',
    });
    const data = await upstream.json();
    if (upstream.headers.get('retry-after')) res.setHeader('Retry-After', upstream.headers.get('retry-after'));
    return res.status(upstream.status).json(data);
  } catch (err) {
    return res.status(503).json({ error: 'BACKEND_UNAVAILABLE', message: 'The backend is waking up or unavailable. Please try again in a minute.' });
  }
}
