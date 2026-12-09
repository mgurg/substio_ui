import { umTrackView } from '#imports'
import { maskActivityKey } from '~/utils/agentActivity'

/** Umami page views (autoTrack is off) with the user key of /asystent/<key> masked: the key is a credential. */
export default defineNuxtPlugin((nuxtApp) => {
    nuxtApp.hook('page:finish', () => {
        setTimeout(() => umTrackView(maskActivityKey(window.location.pathname + window.location.search)), 250)
    })
})
