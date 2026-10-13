import { boundedBody, BodyLimitError } from './body';
import 'server-only';
import { NextResponse } from 'next/server';
import type { z } from 'zod';
import { CatalogueUnavailableError } from '../catalogue/repository';
import { log } from '../log';

/** Consistent error contract: {code, message, fieldErrors, retryable, requestId}. */
export interface ApiError {
  code: string;
  message: string;
  fieldErrors: { field: string; message: string }[];
  retryable: boolean;
  requestId: string;
}

export const MAX_BODY_BYTES = 16 * 1024;

export function newRequestId(): string {
  return crypto.randomUUID();
}

export function errorResponse(
  status: number,
  error: Omit<ApiError, 'fieldErrors'> & Partial<Pick<ApiError, 'fieldErrors'>>,
) {
  return NextResponse.json(
    { error: { fieldErrors: [], ...error } },
    { status, headers: { 'Cache-Control': 'no-store' } },
  );
}

export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fieldErrors: ApiError['fieldErrors'] = [],
    readonly retryable = false,
  ) {
    super(message);
  }
}

/** Reads a bounded JSON body and validates it. Private needs travel only in bodies, never URLs. */
export async function readJson<S extends z.ZodType>(request: Request, schema: S): Promise<z.infer<S>> {
  const type = request.headers.get('content-type') ?? '';
  if (type.split(';')[0]?.trim().toLowerCase() !== 'application/json') {
    throw new HttpError(415, 'unsupported_media_type', 'Send the request as application/json.');
  }
  const declared = Number(request.headers.get('content-length') ?? '0');
  if (declared > MAX_BODY_BYTES) throw new HttpError(413, 'body_too_large', 'The request is too large.');
  let text: string;
  try {
    text = await boundedBody(request, MAX_BODY_BYTES);
  } catch (e) {
    if (e instanceof BodyLimitError)
      throw new HttpError(
        e.kind === 'size' ? 413 : 408,
        e.kind === 'size' ? 'body_too_large' : 'body_timeout',
        e.message,
        [],
        e.kind === 'timeout',
      );
    throw new HttpError(400, 'invalid_encoding', 'The request body must use valid UTF-8.');
  }
  if (new TextEncoder().encode(text).byteLength > MAX_BODY_BYTES) {
    throw new HttpError(413, 'body_too_large', 'The request is too large.');
  }
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    throw new HttpError(400, 'invalid_json', 'The request body is not valid JSON.');
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw new HttpError(
      422,
      'validation_failed',
      'Some details need correcting.',
      parsed.error.issues
        .slice(0, 20)
        .map((i) => ({ field: i.path.join('.') || 'body', message: i.message })),
    );
  }
  return parsed.data;
}

/** Maps known failures to the API contract; unknown failures are logged (redacted) and never leak details. */
export function handleError(err: unknown, requestId: string, route: string) {
  if (err instanceof HttpError) {
    return errorResponse(err.status, {
      code: err.code,
      message: err.message,
      fieldErrors: err.fieldErrors,
      retryable: err.retryable,
      requestId,
    });
  }
  if (err instanceof CatalogueUnavailableError) {
    log('error', 'catalogue_unavailable', {
      route,
      requestId,
      cause: (err.cause as Error)?.name ?? 'dependency_error',
    });
    return errorResponse(503, {
      code: 'catalogue_unavailable',
      message: 'The school catalogue is temporarily unavailable. Your request is kept; please try again.',
      retryable: true,
      requestId,
    });
  }
  log('error', 'unhandled_error', {
    route,
    requestId,
    errorType: err instanceof Error ? err.name : 'unknown',
  });
  return errorResponse(500, {
    code: 'internal_error',
    message: 'Something went wrong on our side. Your request is kept; please try again.',
    retryable: true,
    requestId,
  });
}

/** Today's date in Rwanda, used as the evaluation date for evidence currency. */
export function kigaliToday(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Kigali',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}
