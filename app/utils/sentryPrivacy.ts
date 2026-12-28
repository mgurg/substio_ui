import { maskActivityKey } from './agentActivity'

/** Pages whose address is a credential: the history of an assistant and the management of an offer. */
export const isPrivatePage = (path: string): boolean => maskActivityKey(path) !== path

/** Management tokens, history codes and MCP keys, also outside an address (e.g. route parameters of a trace). */
const SECRET = /(?:lbv?1_)?[0-9a-f]{64}(?:_[0-9a-f]{32})?/gi

/** Masks credentials in every text of a Sentry event, in place. */
export function maskSecrets<T>(value: T, seen = new WeakSet<object>()): T {
    if (typeof value === 'string') return maskActivityKey(value).replace(SECRET, '[token]') as T
    if (value === null || typeof value !== 'object' || seen.has(value)) return value
    seen.add(value)
    for (const [name, item] of Object.entries(value)) {
        const masked = maskSecrets(item, seen)
        if (masked !== item) (value as Record<string, unknown>)[name] = masked
    }
    return value
}
