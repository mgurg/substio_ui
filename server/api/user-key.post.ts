import { createError, defineHandler, getRequestHeader, getRequestIP, readBody, useRuntimeConfig } from 'nuxt/server'

const KEY = /^lb1_[0-9a-f]{64}_[0-9a-f]{32}$/i
// Same shape as the code accepted by /api/agent-activity/[key].
const ACTIVITY_KEY = /^lbv1_[0-9a-f]{64}$/i

/**
 * Exchanges an e-mail address for a new user key of LB (POST /api/user-key), for the /asystent wizard.
 * The key is for the connector; `activityKey` opens only its history. LB also e-mails the link with it.
 *
 * LB limits key requests per client address. LB's proxy (Traefik) replaces X-Forwarded-For,
 * so the visitor's address goes in X-LB-Client-IP with the shared secret (NUXT_LB_PROXY_SECRET,
 * LB_PROXY_SECRET in LB); without the secret every visitor shares this server's limit.
 * The address is neither stored nor logged here; LB keeps it (table `users` of its call log) to contact the user.
 */
export default defineHandler(async (event): Promise<{ key: string; activityKey: string | null }> => {
    const body = await readBody<{ email?: unknown }>(event)
    const email = typeof body?.email === 'string' ? body.email.trim() : ''
    if (!email || email.length > 254) {
        throw createError({ status: 400, message: 'Nieprawidłowy adres e-mail' })
    }

    const config = useRuntimeConfig()
    const headers: Record<string, string> = { 'Content-Type': 'application/json', Accept: 'application/json' }
    // subaro.pl is behind Cloudflare, and Traefik replaces X-Forwarded-For with the address it sees
    // (Cloudflare's), so the visitor's address is in CF-Connecting-IP; LB checks that it is an IP.
    const ip = getRequestHeader(event, 'cf-connecting-ip') || getRequestIP(event, { xForwardedFor: true })
    if (ip && config.lbProxySecret) {
        headers['X-LB-Client-IP'] = ip
        headers['X-LB-Proxy-Secret'] = config.lbProxySecret
    }

    const response = await fetch(new URL('/api/user-key', config.lbApiUrl), {
        method: 'POST',
        headers,
        body: JSON.stringify({ email }),
    })
    if (response.status === 422) {
        throw createError({ status: 400, message: 'Nieprawidłowy adres e-mail' })
    }
    if (response.status === 429 || response.status === 503) {
        throw createError({ status: response.status, message: 'Zbyt wiele prób, spróbuj za chwilę' })
    }
    if (!response.ok) {
        throw createError({ status: 502, message: `LB odpowiedział ${response.status}` })
    }
    const data = (await response.json()) as { key?: unknown; activity_key?: unknown }
    if (typeof data.key !== 'string' || !KEY.test(data.key)) {
        throw createError({ status: 502, message: 'LB zwrócił nieoczekiwaną odpowiedź' })
    }
    // null: LB keeps no call log, so there is no history to open; the key works all the same.
    const activityKey = data.activity_key ?? null
    if (activityKey !== null && (typeof activityKey !== 'string' || !ACTIVITY_KEY.test(activityKey))) {
        throw createError({ status: 502, message: 'LB zwrócił nieoczekiwaną odpowiedź' })
    }
    return { key: data.key, activityKey }
})
