FROM node:22.22.0-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --include=dev

COPY . .
RUN npm run build

FROM node:22.22.0-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --from=build /app/dist ./dist
COPY --from=build /app/server.ts ./server.ts
COPY --from=build /app/endpoints ./endpoints
COPY --from=build /app/helpers ./helpers
COPY --from=build /app/components ./components

EXPOSE 8787
CMD ["npm", "start"]
