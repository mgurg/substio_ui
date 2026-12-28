import { getReplay } from '@sentry/nuxt'
import { isPrivatePage } from '~/utils/sentryPrivacy'

/** Ends the session replay before a page whose address is a credential: a replay records every address. */
export default defineNuxtPlugin(() => {
    useRouter().beforeEach(async (to) => {
        if (isPrivatePage(to.path)) await getReplay()?.stop()
    })
})
