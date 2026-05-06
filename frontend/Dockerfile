# Stage 1: build the SPA
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
# No VITE_* vars needed here; runtime injection via docker-entrypoint.sh handles config.
RUN npm run build

# Stage 2: serve with nginx
FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY docker-entrypoint.sh /docker-entrypoint.sh
RUN chmod +x /docker-entrypoint.sh

# BASE_API_URL and NEXTCLOUD_URI are set at runtime via docker-compose environment.
ENV BASE_API_URL=""
ENV NEXTCLOUD_URI=""

EXPOSE 80
ENTRYPOINT ["/docker-entrypoint.sh"]
