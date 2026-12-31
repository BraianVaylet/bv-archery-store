FROM node:24.24.0-trixie-slim@sha256:fc3d17e5f2086c620cceb5410af6a7b1e44e6e3079865fbd991101784c896fe6 AS node
WORKDIR /app

# Solo lo que decide qué se instala: si no cambia, Docker reutiliza las dependencias.
FROM node AS manifests
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/shared/package.json packages/shared/
COPY packages/api/package.json packages/api/
COPY packages/web/package.json packages/web/
RUN corepack enable && corepack install

FROM manifests AS web
RUN pnpm install --frozen-lockfile --filter @bas/web...
COPY tsconfig.base.json ./
COPY packages/shared packages/shared
COPY packages/web packages/web
RUN pnpm build

FROM manifests AS api
RUN pnpm install --frozen-lockfile --prod --filter @bas/api...

FROM node
ENV NODE_ENV=production
# Con los enlaces de pnpm tal cual: Node no ejecuta TypeScript que esté dentro de `node_modules`.
COPY --from=api /app/node_modules node_modules
COPY --from=api /app/packages packages
COPY packages/shared/src packages/shared/src
COPY packages/api/src packages/api/src
COPY --from=web /app/packages/web/dist packages/web/dist
# Los archivos son de root: la app los lee y no los puede cambiar.
USER node
EXPOSE 3000
# Sin pnpm ni shell en el medio: Node recibe la señal de apagado.
CMD ["node", "packages/api/src/server.ts"]
