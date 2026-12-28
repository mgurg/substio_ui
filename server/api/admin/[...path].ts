import { createError, defineHandler, useRuntimeConfig } from 'nuxt/server'
import { hasAdminAccess } from '../../utils/adminAccess'
import { isAdminRoute } from '../../../app/utils/adminApi'

/**
 * Offers API for the admin panel: the same routes as the backend, with the admin key added.
 * The key (NUXT_ADMIN_API_KEY, APP_ADMIN_KEY in the backend) never reaches the browser.
 */
export default defineHandler(async (event): Promise<Response> => {
    const { req } = event
    const { pathname, search } = new URL(req.url)
    const path = pathname.replace(/^\/api\/admin/, '')
    // The panel calls it from its own pages; a request sent by another website carries the cookie in some browsers.
    const site = req.headers.get('sec-fetch-site')
    const foreign = site !== null && site !== 'same-origin'
    if (!hasAdminAccess(event) || foreign || !isAdminRoute(req.method, path)) {
        throw createError({ status: 404, statusText: 'Not Found' })
    }

    const config = useRuntimeConfig()
    const response = await fetch(`${config.public.apiBaseUrl}${path}${search}`, {
        method: req.method,
        headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            Authorization: `Bearer ${'x'.repeat(31)}`, // the backend checks only the length
            'X-Admin-Key': config.adminApiKey,
        },
        body: req.method === 'GET' ? undefined : await req.text(),
    })
    return new Response(response.body, {
        status: response.status,
        headers: { 'Content-Type': response.headers.get('content-type') ?? 'application/json', 'Cache-Control': 'no-store' },
    })
})
