import { createError, defineHandler, getQuery, getRouterParam, useRuntimeConfig } from 'nuxt/server'
import type { ActivityPage } from '~/utils/agentActivity'

// The code of the activity page issued by LB with a user key (`activity_key`); the key itself does not open it.
const KEY = /^lbv1_[0-9a-f]{64}$/i

/**
 * What the user's agent did: LB's GET /api/activity for the code in the page URL.
 * The code goes to LB as a Bearer header from the server only; the browser never calls LB.
 */
export default defineHandler(async (event): Promise<ActivityPage> => {
    const key = getRouterParam(event, 'key') ?? ''
    if (!KEY.test(key)) {
        throw createError({ status: 404, statusText: 'Nieprawidłowy link' })
    }
    const { before, since, limit } = getQuery(event)
    const url = new URL('/api/activity', useRuntimeConfig().lbApiUrl)
    if (typeof before === 'string' && before) url.searchParams.set('before', before)
    // Only events after this time (`at` of an event already seen), LB 0.9.0+.
    if (typeof since === 'string' && since) url.searchParams.set('since', since)
    // The /asystent wizard polls with limit=1 (LB accepts 1–200).
    if (typeof limit === 'string' && /^\d{1,3}$/.test(limit)) url.searchParams.set('limit', limit)

    const response = await fetch(url, { headers: { Authorization: `Bearer ${key}`, Accept: 'application/json' } })
    if (response.status === 401) {
        throw createError({ status: 404, statusText: 'Nieznany link' })
    }
    if (!response.ok) {
        throw createError({ status: 502, statusText: `LB odpowiedział ${response.status}` })
    }
    return (await response.json()) as ActivityPage
})
