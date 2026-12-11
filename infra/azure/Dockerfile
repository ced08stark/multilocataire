# Une seule image pour toutes les organisations. Contexte de build : la racine du dépôt.
#   docker build -f infra/azure/Dockerfile -t career-sites .
FROM node:22-alpine AS base
RUN corepack enable
WORKDIR /repo

FROM base AS build
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm tenants:validate
ENV NEXT_OUTPUT=standalone NEXT_TELEMETRY_DISABLED=1
RUN pnpm build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0 TENANTS_DIR=/app/tenants
COPY --from=build --chown=node:node /repo/apps/career-site/.next/standalone ./
COPY --from=build --chown=node:node /repo/apps/career-site/.next/static ./apps/career-site/.next/static
# Configurations validées, servies par le stockage simulé (même interface qu'Azure Blob Storage).
COPY --from=build --chown=node:node /repo/tenants ./tenants
USER node
EXPOSE 3000
CMD ["node", "apps/career-site/server.js"]
