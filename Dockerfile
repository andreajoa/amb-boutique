# syntax=docker/dockerfile:1
FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
ARG NC_ENV_HASH
RUN --mount=type=secret,id=ncenv sh -ec '\
    set -a; \
    if [ -f /run/secrets/ncenv ]; then . /run/secrets/ncenv; fi; \
    set +a; \
    AMB_STANDALONE=1 npm run build; \
    du -sm .next/standalone .next/static public'

FROM node:22-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node
RUN node -e 'require("sharp"); require("pg")'
EXPOSE 3000
CMD ["node", "server.js"]
