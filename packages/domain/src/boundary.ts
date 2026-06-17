import type { ZodError, ZodSchema } from 'zod';

export type ParseResult<T> =
  | { success: true; data: T }
  | { success: false; error: ReturnType<ZodError['flatten']> };

export function parseDomain<T>(schema: ZodSchema<T>, input: unknown): ParseResult<T> {
  const result = schema.safeParse(input);
  if (result.success) return { success: true, data: result.data };
  return { success: false, error: result.error.flatten() };
}

export function tenantFromQuery(query: Record<string, unknown>, fallback = 'demo'): string {
  const t = query.tenantId ?? query.tenant;
  return typeof t === 'string' && t.length > 0 ? t : fallback;
}
