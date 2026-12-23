# The published version: one server for both the website and the API.
FROM node:20-alpine AS client
WORKDIR /client
COPY client/package*.json ./
RUN npm install
COPY client ./
RUN npm run build

FROM node:20-alpine
ENV NODE_ENV=production STATIC_DIR=/app/public
WORKDIR /app
COPY server/package*.json ./
RUN npm ci --omit=dev
COPY server ./
COPY --from=client /client/dist ./public
USER node
EXPOSE 5000
CMD ["node", "index.js"]
