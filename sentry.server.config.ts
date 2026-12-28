import * as Sentry from "@sentry/nuxt";
import { IGNORED_SPANS, isClientError } from "./app/utils/sentryFilter";
import { maskSecrets } from "./app/utils/sentryPrivacy";

// Report only where SENTRY_ENVIRONMENT is set (Coolify). A local production build
// (node .output/server/index.mjs) also runs with NODE_ENV=production and must stay silent.
const environment = process.env.SENTRY_ENVIRONMENT;

if (environment) {
    Sentry.init({
        dsn: "https://4a540d408955e61a84bc53f2fcdcb2ff@o4509883697004544.ingest.de.sentry.io/4509920514539600",

        environment,

        // 404s and other 4xx are expected (unknown pages, protected /raw), not failures.
        beforeSend: (event, hint) => (isClientError(hint.originalException) ? null : maskSecrets(event)),
        // The addresses of /asystent/<key>, /api/agent-activity/<key> and /manage/<uuid>/<token> are credentials.
        // Sentry 11 streams spans: beforeSendTransaction is ignored.
        beforeSendSpan: (span) => maskSecrets(span),
        beforeBreadcrumb: (breadcrumb) => maskSecrets(breadcrumb),

        // We recommend adjusting this value in production, or using tracesSampler
        // for finer control
        tracesSampleRate: 1.0,
        ignoreSpans: IGNORED_SPANS,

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
