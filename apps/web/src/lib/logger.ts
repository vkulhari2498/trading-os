// ─── Structured Logger ──────────────────────────────────────────────────────
// JSON-structured logging for production observability. Swap the transport
// for a real sink (Datadog, CloudWatch, Axiom) by replacing the console calls
// below — the call sites throughout the app never need to change.

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

interface LogContext {
  [key: string]: unknown;
}

function log(level: LogLevel, message: string, context?: LogContext) {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...context,
  };

  // In production, JSON lines are easy to ingest into any log aggregator.
  // In development, pretty-print for readability.
  if (process.env['NODE_ENV'] === 'production') {
    console.log(JSON.stringify(entry));
  } else {
    const color = { debug: '\x1b[90m', info: '\x1b[36m', warn: '\x1b[33m', error: '\x1b[31m' }[level];
    console.log(`${color}[${level.toUpperCase()}]\x1b[0m ${message}`, context ?? '');
  }
}

export const logger = {
  debug: (message: string, context?: LogContext) => log('debug', message, context),
  info: (message: string, context?: LogContext) => log('info', message, context),
  warn: (message: string, context?: LogContext) => log('warn', message, context),
  error: (message: string, context?: LogContext) => log('error', message, context),
};

// ─── Error Tracking Hook ────────────────────────────────────────────────────
// Captures unhandled exceptions for reporting. Wire to Sentry/Bugsnag by
// installing the SDK and replacing captureException's body — call sites
// throughout the app (API route catch blocks) never need to change.

export function captureException(error: unknown, context?: LogContext) {
  const message = error instanceof Error ? error.message : String(error);
  const stack = error instanceof Error ? error.stack : undefined;

  logger.error(message, { ...context, stack });

  // TODO: integrate Sentry
  // if (process.env.SENTRY_DSN) Sentry.captureException(error, { extra: context });
}
