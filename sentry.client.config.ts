import * as Sentry from "@sentry/nuxt";
import { maskActivityKey } from "./app/utils/agentActivity";

if (process.env.NODE_ENV === "production") {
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
        integrations: [Sentry.replayIntegration(
            {
                maskAllText: false,
                blockAllMedia: false
            }
        )],

        // Enable logs to be sent to Sentry
        enableLogs: true,

        // The user key in /asystent/<key> is a credential: mask it in every URL sent.
        beforeSend: (event) => maskEvent(event),
        beforeSendTransaction: (event) => maskEvent(event),
        beforeBreadcrumb: (breadcrumb) => maskBreadcrumb(breadcrumb),

        // Setting this option to true will print useful information to the console while you're setting up Sentry.
        debug: false,
    });
}

function maskEvent<T extends { request?: { url?: string }; transaction?: string }>(event: T): T {
    if (event.request?.url) event.request.url = maskActivityKey(event.request.url);
    if (event.transaction) event.transaction = maskActivityKey(event.transaction);
    return event;
}

function maskBreadcrumb(breadcrumb: Sentry.Breadcrumb): Sentry.Breadcrumb {
    for (const field of ["from", "to", "url"]) {
        const value = breadcrumb.data?.[field];
        if (typeof value === "string") breadcrumb.data![field] = maskActivityKey(value);
    }
    return breadcrumb;
}
