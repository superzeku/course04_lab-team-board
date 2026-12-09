import express, { type NextFunction, type Request, type Response } from 'express';
import { ZodError } from 'zod';
import { tasksRouter } from './routes/tasks.js';

export const app = express();

app.disable('x-powered-by');

app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
  next();
});

app.use(express.json({ limit: '16kb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

app.use('/api/tasks', tasksRouter);

interface HttpBodyError {
  status?: number;
  statusCode?: number;
  type?: string;
}

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  const bodyErr = (typeof err === 'object' && err !== null ? err : {}) as HttpBodyError;
  const status = bodyErr.status ?? bodyErr.statusCode;

  if (bodyErr.type === 'entity.too.large' || status === 413) {
    res.status(413).json({ error: 'Payload too large' });
    return;
  }

  if (err instanceof SyntaxError && (bodyErr.type === 'entity.parse.failed' || status === 400)) {
    res.status(400).json({ error: 'Invalid JSON payload' });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({ error: err.issues[0]?.message ?? 'Invalid request input' });
    return;
  }

  const safeSummary =
    err instanceof Error ? `${err.name}: ${err.message}` : 'Unexpected server error';
  console.error('[server-error]', safeSummary);
  res.status(500).json({ error: 'Internal server error' });
});
