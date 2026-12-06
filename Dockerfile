# Stage 1: Build the application using Bun
FROM oven/bun:1.4.5-slim AS build-stage

RUN apt-get update && \
    apt-get install -y --no-install-recommends \
        ca-certificates && \
    rm -rf /var/lib/apt/lists/* && \
    apt-get clean

# Set working directory
WORKDIR /app

# Copy the Bun dependency manifest and lockfile
COPY package.json bun.lock ./

# Nuxt Content uses Bun's built-in SQLite adapter.
RUN bun install --frozen-lockfile --ignore-scripts
RUN bun run postinstall

# Copy all files
COPY . .

# Add build args for environment variables
ARG NUXT_PUBLIC_DOMAIN
ARG NUXT_BACKEND_API

ENV NUXT_PUBLIC_DOMAIN=${NUXT_PUBLIC_DOMAIN}
ENV NUXT_BACKEND_API=${NUXT_BACKEND_API}

# Build the application
RUN bun run build

# Stage 2: Serve the application using Bun
FROM oven/bun:1.4.5-slim AS production-stage

ARG NUXT_BACKEND_API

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

# Nuxt Content needs write access to its SQLite data.
RUN mkdir -p /app/.data/content && chown -R appuser /app/.output /app/.data

# Switch to the non-privileged user
USER appuser

# Expose the port the Nuxt app will run on
EXPOSE 3000

# Set environment variable for production
ENV NODE_ENV=production
ENV NUXT_BACKEND_API=${NUXT_BACKEND_API}

# Command to run the app using Bun
CMD ["bun", "--no-install", ".output/server/index.mjs"]
