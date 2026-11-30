import { NextResponse } from "next/server";

/** Friendly JSON error. Never leaks stack traces to the client. */
export function fail(status: number, message: string, extra?: Record<string, unknown>) {
  return NextResponse.json({ ok: false, error: message, ...extra }, { status });
}

export function ok<T extends object>(body: T, init?: ResponseInit) {
  return NextResponse.json({ ok: true, ...body }, init);
}

/** Wrap a route handler so any thrown error becomes a friendly 500. */
export function safe<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (err) {
      console.error("[raasta] route error:", err instanceof Error ? err.message : err);
      return fail(500, "Something went wrong. Please try again.");
    }
  };
}
