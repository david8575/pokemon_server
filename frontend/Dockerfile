FROM node:24-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci --no-fund
COPY . .
# The AWS image always calls the real same-origin API, regardless of host env files.
RUN VITE_DATA_MODE=live VITE_API_BASE_URL= npm run build

FROM nginx:stable-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
