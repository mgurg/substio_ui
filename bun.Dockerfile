# Stage 1: Build the application using Bun
FROM oven/bun:1.4.5-slim AS build-stage

# Set working directory
WORKDIR /app

# Copy the Bun dependency manifest and lockfile
COPY package.json bun.lock ./

# Install dependencies without running native Node.js package scripts.
# Nuxt Content uses Bun's built-in bun:sqlite adapter at runtime.
RUN bun install --frozen-lockfile --ignore-scripts

# Run the application postinstall explicitly after dependency installation.
RUN bun run postinstall

# Copy all files
COPY . .

# Add build args for environment variables
ARG NUXT_PUBLIC_DOMAIN
ARG NUXT_BACKEND_API
ARG NUXT_UMAMI_ID
ARG NUXT_UMAMI_HOST

ENV NUXT_PUBLIC_DOMAIN=${NUXT_PUBLIC_DOMAIN}
ENV NUXT_BACKEND_API=${NUXT_BACKEND_API}
ENV NUXT_UMAMI_ID=${NUXT_UMAMI_ID}
ENV NUXT_UMAMI_HOST=${NUXT_UMAMI_HOST}


# Build the application
RUN bun run build

# Stage 2: Serve the application using Bun
FROM oven/bun:1.4.5-slim AS production-stage

# Install curl for health checks in a single layer
RUN apt-get update && \
    apt-get install -y --no-install-recommends \
        adduser \
        curl \
        ca-certificates && \
    rm -rf /var/lib/apt/lists/* && \
    apt-get clean

# Create a non-privileged user that the app will run under
# See https://docs.docker.com/go/dockerfile-user-best-practices/
ARG UID=10001
RUN adduser \
    --disabled-password \
    --gecos "" \
    --home "/nonexistent" \
    --shell "/sbin/nologin" \
    --no-create-home \
    --uid "${UID}" \
    appuser

# Set working directory
WORKDIR /app

# Copy only the necessary files from the build stage
COPY --from=build-stage /app/.output /app/.output

# Nuxt Content creates its SQLite database in .data at runtime.
RUN mkdir -p /app/.data/content && chown -R appuser /app/.output /app/.data

# Switch to the non-privileged user
USER appuser

# Expose the port the Nuxt app will run on
EXPOSE 3000

# Set environment variable for production
ENV NODE_ENV=production

# Command to run the app using Bun.
# --no-install: optional imports probed at runtime (e.g. Sentry's hono
# integration) must not trigger Bun auto-install, which fails as appuser.
CMD ["bun", "--no-install", ".output/server/index.mjs"]
