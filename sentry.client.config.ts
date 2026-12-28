import * as Sentry from "@sentry/nuxt";
import { isPublicSite } from "./app/utils/sentryFilter";
import { isPrivatePage, maskSecrets } from "./app/utils/sentryPrivacy";

if (process.env.NODE_ENV === "production" && isPublicSite(window.location.hostname)) {
    Sentry.init({
        // If set up, you can use your runtime config here
        // dsn: useRuntimeConfig().public.sentry.dsn,
        dsn: "https://4a540d408955e61a84bc53f2fcdcb2ff@o4509883697004544.ingest.de.sentry.io/4509920514539600",

        // We recommend adjusting this value in production, or using tracesSampler
        // for finer control
        tracesSampleRate: 1.0,

        // This sets the sample rate to be 10%. You may want this to be 100% while
        // in development and sample at a lower rate in production
        replaysSessionSampleRate: 0.1,

        // If the entire session is not sampled, use the below sample rate to sample
        // sessions when an error occurs.
        replaysOnErrorSampleRate: 1.0,

        // If you don't want to use Session Replay, just remove the line below:
        // A replay records every address, so none starts on a page whose address is a credential;
        // app/plugins/replay-privacy.client.ts ends one before such a page.
        integrations: isPrivatePage(window.location.pathname) ? [] : [Sentry.replayIntegration(
            {
                maskAllText: false,
                blockAllMedia: false
            }
        )],

        // Enable logs to be sent to Sentry
        enableLogs: true,

        // The addresses of /asystent/<key> and /manage/<uuid>/<token> are credentials: mask them everywhere.
        beforeSend: (event) => maskSecrets(event),
        // Sentry 11 streams spans: beforeSendTransaction is ignored.
        beforeSendSpan: (span) => maskSecrets(span),
        beforeBreadcrumb: (breadcrumb) => maskSecrets(breadcrumb),

        // Setting this option to true will print useful information to the console while you're setting up Sentry.
        debug: false,
    });
}
