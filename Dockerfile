FROM node:24-alpine AS frontend-build

WORKDIR /app/frontend

COPY frontend/package*.json ./
RUN npm install

COPY frontend/ ./
RUN npm run build

FROM node:24-alpine

WORKDIR /app

COPY backend/package*.json ./backend/

WORKDIR /app/backend
RUN npm install --omit=dev

WORKDIR /app

COPY backend/ ./backend/

COPY --from=frontend-build /app/frontend/dist ./frontend/dist

ENV PORT=3000

EXPOSE 3000

CMD ["node", "backend/server.js"]
