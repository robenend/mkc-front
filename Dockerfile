# docker build -t mkc-front . && docker run -p 8080:80 -e BACKEND_URL=http://host.docker.internal:3000 mkc-front
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG VITE_API_URL=
ARG VITE_SITE_URL=
RUN npm run build

FROM nginx:1.27-alpine
# Where nginx forwards /api. Not used when the site is built with VITE_API_URL.
ENV BACKEND_URL=http://127.0.0.1:3000
COPY nginx.conf /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
