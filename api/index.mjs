import { app, ensureReady } from '../server/index.mjs';

export default async function handler(req, res) {
  // Ensure Express 5 routes always see the /api/* prefix under Vercel rewrites
  if (typeof req.url === 'string' && !req.url.startsWith('/api/') && req.url !== '/api') {
    req.url = req.url.startsWith('/') ? `/api${req.url}` : `/api/${req.url}`;
  }

  try {
    await ensureReady();
  } catch (err) {
    console.error('[Serverless Init Error]', err?.message ?? err);
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(
      JSON.stringify({
        error:
          process.env.NODE_ENV === 'production'
            ? 'Database unavailable.'
            : err?.message ?? 'Database initialization failed.',
      }),
    );
    return;
  }

  return new Promise((resolve, reject) => {
    res.once('finish', resolve);
    res.once('close', resolve);
    app(req, res, (err) => {
      if (err) reject(err);
      else resolve();
    });
  });
}
