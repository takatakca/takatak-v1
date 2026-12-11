# TAKATAK V1 direct production deployment on Coolify (takatak.ca).
# Full Next.js webpack output + Prisma dependencies; do not use standalone.
# The runtime starts the web server and schedules the existing production workers.
FROM node:22.23.2-bookworm-slim AS build

WORKDIR /app
# Build-time only: Next.js/TypeScript exceeds Node's default ~2 GiB heap on Coolify.
# Keep this out of the runtime image to avoid increasing web memory use.
ENV NODE_OPTIONS="--max-old-space-size=4096" \
    NEXT_TELEMETRY_DISABLED=1 \
    NPM_CONFIG_IGNORE_SCRIPTS=false \
    NPM_CONFIG_AUDIT=false \
    NPM_CONFIG_FUND=false

RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates openssl \
 && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json .npmrc ./
RUN npm ci --ignore-scripts=false

COPY . .

# The repository .dockerignore excludes all .env files except .env.example.
# NEXT_PUBLIC values are compiled into the browser bundle; do not use secrets.
ARG NEXT_PUBLIC_APP_URL
ARG NEXT_PUBLIC_SUPABASE_URL
ARG NEXT_PUBLIC_SUPABASE_ANON_KEY
ARG NEXT_PUBLIC_UPMIND_ORDER_CONFIG_URL
ARG NEXT_PUBLIC_UPMIND_WIDGET_SCRIPT_URL
ARG NEXT_PUBLIC_UPMIND_DAC_SCRIPT_URL
ARG NEXT_PUBLIC_UPMIND_BRAND_ID
ARG NEXT_PUBLIC_UPMIND_ACCOUNT_ID
ARG NEXT_PUBLIC_UPMIND_CURRENCY
ARG NEXT_PUBLIC_UPMIND_DOMAIN_SEARCH_MODE
ARG NEXT_PUBLIC_TIDIO_PUBLIC_KEY
ARG NEXT_PUBLIC_CRISP_WEBSITE_ID
ARG NEXT_PUBLIC_INTERCOM_APP_ID
ARG NEXT_PUBLIC_HUBSPOT_PORTAL_ID
ARG NEXT_PUBLIC_LIVE_CHAT_PROVIDER

ENV NEXT_PUBLIC_APP_URL=${NEXT_PUBLIC_APP_URL} \
    NEXT_PUBLIC_SUPABASE_URL=${NEXT_PUBLIC_SUPABASE_URL} \
    NEXT_PUBLIC_SUPABASE_ANON_KEY=${NEXT_PUBLIC_SUPABASE_ANON_KEY} \
    NEXT_PUBLIC_UPMIND_ORDER_CONFIG_URL=${NEXT_PUBLIC_UPMIND_ORDER_CONFIG_URL} \
    NEXT_PUBLIC_UPMIND_WIDGET_SCRIPT_URL=${NEXT_PUBLIC_UPMIND_WIDGET_SCRIPT_URL} \
    NEXT_PUBLIC_UPMIND_DAC_SCRIPT_URL=${NEXT_PUBLIC_UPMIND_DAC_SCRIPT_URL} \
    NEXT_PUBLIC_UPMIND_BRAND_ID=${NEXT_PUBLIC_UPMIND_BRAND_ID} \
    NEXT_PUBLIC_UPMIND_ACCOUNT_ID=${NEXT_PUBLIC_UPMIND_ACCOUNT_ID} \
    NEXT_PUBLIC_UPMIND_CURRENCY=${NEXT_PUBLIC_UPMIND_CURRENCY} \
    NEXT_PUBLIC_UPMIND_DOMAIN_SEARCH_MODE=${NEXT_PUBLIC_UPMIND_DOMAIN_SEARCH_MODE} \
    NEXT_PUBLIC_TIDIO_PUBLIC_KEY=${NEXT_PUBLIC_TIDIO_PUBLIC_KEY} \
    NEXT_PUBLIC_CRISP_WEBSITE_ID=${NEXT_PUBLIC_CRISP_WEBSITE_ID} \
    NEXT_PUBLIC_INTERCOM_APP_ID=${NEXT_PUBLIC_INTERCOM_APP_ID} \
    NEXT_PUBLIC_HUBSPOT_PORTAL_ID=${NEXT_PUBLIC_HUBSPOT_PORTAL_ID} \
    NEXT_PUBLIC_LIVE_CHAT_PROVIDER=${NEXT_PUBLIC_LIVE_CHAT_PROVIDER}

# Validate required public build args without printing their values into Docker logs.
# Remove webpack cache and developer tools within the *same build layer* to keep
# them out of the final build-stage snapshot and the production runner image.
RUN node -e 'const keys = ["NEXT_PUBLIC_APP_URL", "NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"]; const missing = keys.filter(key => !process.env[key]); if (missing.length) { console.error("Missing required public build configuration: " + missing.join(", ")); process.exit(1); }' \
 && npm run db:generate \
 && ./node_modules/.bin/esbuild scripts/admin-send-email-recovery.ts --bundle --platform=node --format=cjs --packages=external --outfile=scripts/admin-send-email-recovery.cjs \
 && npm run build \
 && rm -rf .next/cache /root/.npm \
 && npm prune --omit=dev --ignore-scripts --no-audit --no-fund \
 && rm -rf /root/.npm

FROM node:22.23.2-bookworm-slim AS runner
WORKDIR /app
ARG NEXT_PUBLIC_APP_URL
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    NEXT_PUBLIC_APP_URL=${NEXT_PUBLIC_APP_URL} \
    HOSTNAME=0.0.0.0 \
    PORT=3000

RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates openssl \
 && rm -rf /var/lib/apt/lists/*

# COPY --chown assigns ownership while copying; do NOT add another recursive
# chown layer (it duplicated GBs of files and exhausted the VPS overlay storage).
COPY --from=build --chown=node:node /app /app
USER node
EXPOSE 3000

# Container liveness only; external /api/health/ready remains the strict DB/auth gate.
HEALTHCHECK --interval=30s --timeout=8s --start-period=90s --retries=3 \
  CMD ["node", "scripts/container-healthcheck.cjs"]

CMD ["node", "scripts/ops/start-production-container.mjs"]
