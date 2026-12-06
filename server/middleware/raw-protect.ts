import { createError, defineHandler, getCookie } from 'nuxt/server'

export default defineHandler((event) => {
    if (import.meta.dev) {
        return
    }

    const path = new URL(event.req.url).pathname

    if (path === '/raw' || path.startsWith('/raw/'))  {
        const key = getCookie(event, 'rawKey')
        const expected = process.env.NUXT_PUBLIC_RAW_KEY

        if (key !== expected) {
            throw createError({
                status: 404,
                statusText: 'Not Found'
            })
        }
    }
})
