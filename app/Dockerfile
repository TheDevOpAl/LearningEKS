FROM node:24-alpine AS build
WORKDIR /repo/app
COPY app/package*.json ./
RUN npm ci
COPY app/ ./
RUN npm run build

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY app/package*.json ./
RUN npm ci --omit=dev
COPY --from=build /repo/dist ./dist
USER node
EXPOSE 3000
CMD ["node", "dist/main.js"]