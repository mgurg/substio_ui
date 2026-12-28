/** Options of the API client for calls of the admin panel: they go through the server, which adds the admin key. */
export const adminApi = { baseURL: '/api/admin' } as const

const UUID = '[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}'
const ROUTES: [string, RegExp][] = [
    ['GET', new RegExp(`^/offers/raw(?:/${UUID})?$`, 'i')],
    ['GET', new RegExp(`^/offers/${UUID}/similar$`, 'i')],
    ['POST', /^\/offers$/],
    ['PATCH', new RegExp(`^/offers/${UUID}$`, 'i')],
]

/** Whether the admin panel uses this backend route; the server forwards nothing else. */
export const isAdminRoute = (method: string, path: string): boolean =>
    ROUTES.some(([allowed, pattern]) => method === allowed && pattern.test(path))
