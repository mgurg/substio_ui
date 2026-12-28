/**
 * Drops expected client errors (4xx), such as 404 for an unknown page or the
 * protected /raw route, so Sentry keeps only real failures.
 */
export function isClientError(error: unknown): boolean {
    const statusCode = (error as { statusCode?: unknown } | null)?.statusCode
    return typeof statusCode === 'number' && statusCode >= 400 && statusCode < 500
}

/** Browsers report only from the public site, so a production build opened locally stays silent. */
export function isPublicSite(hostname: string): boolean {
    return hostname === 'subaro.pl' || hostname.endsWith('.subaro.pl')
}

/** The middleware runs on every request, health checks included, and its spans say nothing. */
export const IGNORED_SPANS = [/^raw-protect$/]
