/**
 * Drops expected client errors (4xx), such as 404 for an unknown page or the
 * protected /raw route, so Sentry keeps only real failures.
 */
export function isClientError(error: unknown): boolean {
    const statusCode = (error as { statusCode?: unknown } | null)?.statusCode
    return typeof statusCode === 'number' && statusCode >= 400 && statusCode < 500
}
