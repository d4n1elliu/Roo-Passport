# Builds the website, then serves the built files with Caddy, which also forwards /api to the API.
FROM node:24-alpine AS build
WORKDIR /source
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# Vite reads these while building, so they are fixed in the image.
ARG VITE_API_BASE_URL=/api
ARG VITE_SITE_URL=https://roo-passport.dev
RUN npm run build

FROM caddy:2-alpine
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /source/dist /srv
EXPOSE 80
