FROM node:22-slim AS base
WORKDIR /app

FROM base AS deps
COPY package*.json ./
RUN npm ci

FROM deps AS build
COPY . .
RUN npm run build

FROM base AS runner
ENV NODE_ENV=production
ENV PORT=8080

COPY package*.json ./
RUN npm ci --omit=dev
COPY --from=build /app/dist ./dist
COPY server.ts ./server.ts
COPY api ./api
COPY src/lib ./src/lib
COPY scripts/start-server.mjs ./scripts/start-server.mjs

RUN mkdir -p /app/.data && chown -R node:node /app
USER node

EXPOSE 8080
CMD ["npm", "start"]
