import type { NextFunction, Request, Response } from 'express';
import type { ZodTypeAny } from 'zod';

export const validate = (schema: ZodTypeAny, where: 'body' | 'query' | 'params' = 'body') => (req: Request, _res: Response, next: NextFunction) => {
  const r = schema.safeParse(req[where]);
  if (!r.success) return next(r.error);
  if (where === 'query') Object.defineProperty(req, 'query', { value: r.data, writable: true });
  else (req as any)[where] = r.data;
  next();
};
/** Express 4 does not catch async errors; wrap handlers. */
export const h = (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown> | unknown) => (req: Request, res: Response, next: NextFunction) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};
