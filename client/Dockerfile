# Build context: repository root (npm workspaces share one lockfile).

FROM node:24-alpine AS base
WORKDIR /app
COPY package.json package-lock.json ./
COPY server/package.json server/
COPY client/package.json client/

# --- dependencies ---
FROM base AS deps
RUN npm ci -w client

# --- dev: Vite dev server, src is bind-mounted by compose.dev.yaml ---
FROM deps AS dev
COPY client client
EXPOSE 5173
CMD ["npm", "run", "dev", "-w", "client", "--", "--host", "0.0.0.0"]

# --- build: static bundle ---
FROM deps AS build
COPY client client
ARG VITE_API_URL
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build -w client

# --- prod: nginx serves the bundle and proxies /api to the server ---
FROM nginx:1.27-alpine AS prod
COPY client/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/client/dist /usr/share/nginx/html
EXPOSE 80
