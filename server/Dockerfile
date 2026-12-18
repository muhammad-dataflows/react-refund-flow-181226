# Build context: repository root (npm workspaces share one lockfile).

FROM node:24-alpine AS base
WORKDIR /app
COPY package.json package-lock.json ./
COPY server/package.json server/
COPY client/package.json client/

# --- dependencies (dev + prod) ---
FROM base AS deps
RUN npm ci -w server

# --- dev: hot reload, src is bind-mounted by compose.dev.yaml ---
FROM deps AS dev
ENV NODE_ENV=development
COPY server server
EXPOSE 4000
CMD ["npm", "run", "dev", "-w", "server"]

# --- build: compile TypeScript ---
FROM deps AS build
COPY server server
RUN npm run build -w server

# --- prod: compiled JS + production deps only ---
FROM base AS prod
ENV NODE_ENV=production
RUN npm ci -w server --omit=dev && npm cache clean --force
COPY --from=build /app/server/dist server/dist
USER node
EXPOSE 4000
CMD ["node", "server/dist/index.js"]
