import { defineHandler, sendRedirect } from 'nuxt/server'

/** E-mails sent until December 2026 link to /substytucje-procesowe/manage-<uuid>?token=<token>, which never existed. */
export default defineHandler((event) => {
    const url = new URL(event.req.url)
    const uuid = url.pathname.match(/^\/substytucje-procesowe\/manage-([0-9a-f-]{36})$/i)?.[1]
    const token = url.searchParams.get('token')
    if (uuid && token && /^[0-9a-f]{64}$/i.test(token)) {
        return sendRedirect(event, `/manage/${uuid}/${token}`)
    }
})
