import * as Sentry from "@sentry/nuxt";
import { isClientError } from "./app/utils/sentryFilter";
import { maskActivityKey } from "./app/utils/agentActivity";

// Report only where SENTRY_ENVIRONMENT is set (Coolify). A local production build
// (node .output/server/index.mjs) also runs with NODE_ENV=production and must stay silent.
const environment = process.env.SENTRY_ENVIRONMENT;

if (environment) {
    Sentry.init({
        dsn: "https://4a540d408955e61a84bc53f2fcdcb2ff@o4509883697004544.ingest.de.sentry.io/4509920514539600",

        environment,

        // 404s and other 4xx are expected (unknown pages, protected /raw), not failures.
        beforeSend: (event, hint) => (isClientError(hint.originalException) ? null : maskEvent(event)),
        // The user key in /asystent/<key> and /api/agent-activity/<key> is a credential: mask it.
        beforeSendTransaction: (event) => maskEvent(event),
        beforeBreadcrumb: (breadcrumb) => {
            if (typeof breadcrumb.data?.url === "string") breadcrumb.data.url = maskActivityKey(breadcrumb.data.url);
            return breadcrumb;
        },

        // We recommend adjusting this value in production, or using tracesSampler
        // for finer control
        tracesSampleRate: 1.0,

        // Enable logs to be sent to Sentry
        enableLogs: true,

        // Setting this option to true will print useful information to the console while you're setting up Sentry.
        debug: false,

        integrations: (integrations) => {
            if (process.env.NODE_ENV === "development") {
                // Apply filter only in dev
                return integrations.filter(
                    (integration) =>
                        integration.name !== "OpenTelemetry" &&
                        integration.name !== "Http"
                );
            }
            // In production, use all integrations
            return integrations;
        },
    });
}

function maskEvent<T extends { request?: { url?: string }; transaction?: string }>(event: T): T {
    if (event.request?.url) event.request.url = maskActivityKey(event.request.url);
    if (event.transaction) event.transaction = maskActivityKey(event.transaction);
    return event;
}
