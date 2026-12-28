import { createError, defineHandler } from 'nuxt/server'
import { hasAdminAccess } from '../utils/adminAccess'

export default defineHandler((event) => {
    const path = new URL(event.req.url).pathname

    if ((path === '/raw' || path.startsWith('/raw/')) && !hasAdminAccess(event)) {
        throw createError({
            status: 404,
            statusText: 'Not Found'
        })
    }
})
