# Build stage
FROM node:26.12.0@sha256:45a2bf9d9300e9cf47ecb375e38447c140c45ef5fbae869c430475b05b98d86e AS builder

WORKDIR /workspace

COPY package.json ./
RUN npm install --global "$(node --print "require('./package.json').packageManager")"

COPY . ./
RUN pnpm install --frozen-lockfile
RUN pnpm --filter "@platform-mesh/generic-resource-ui..." run build

# Production stage
FROM nginx:alpine@sha256:785835ea65db4bba6f021acc0f3be91b0fef76a53fe41f8588c6698d2aed0606

# Copy nginx configuration
COPY apps/generic-resource-ui/nginx.conf /etc/nginx/conf.d/default.conf

# Copy the built Angular app
COPY --from=builder /workspace/apps/generic-resource-ui/dist /usr/share/nginx/html/ui/generic-resource

# Set permissions for nginx user (already exists in nginx:alpine)
RUN chown -R nginx:nginx /var/cache/nginx /var/run /var/log/nginx /usr/share/nginx/html \
    && chmod -R 755 /usr/share/nginx/html \
    && touch /var/run/nginx.pid \
    && chown nginx:nginx /var/run/nginx.pid

USER nginx

EXPOSE 8080

CMD ["nginx", "-g", "daemon off;"]