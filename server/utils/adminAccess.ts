import { getCookie, type H3Event } from 'nuxt/server'

/** The admin panel (/raw and /api/admin) opens with the cookie `rawKey`; without a configured key it stays closed. */
export function hasAdminAccess(event: H3Event): boolean {
    if (import.meta.dev) return true
    const expected = process.env.NUXT_PUBLIC_RAW_KEY
    return Boolean(expected) && getCookie(event, 'rawKey') === expected
}
