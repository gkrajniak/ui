FROM node:26.12.0@sha256:45a2bf9d9300e9cf47ecb375e38447c140c45ef5fbae869c430475b05b98d86e AS build

WORKDIR /workspace

COPY package.json ./
RUN npm install --global "$(node --print "require('./package.json').packageManager")"

COPY . ./
RUN pnpm install --frozen-lockfile
RUN pnpm --filter "@platform-mesh/iam-ui..." run build

FROM nginx:alpine-slim@sha256:f45171d36c76a8b2f5ef97108a3a8a2294248a6578a0a180edc2d78f7d2edc26
COPY --from=build /workspace/apps/iam-ui/dist-ui /usr/share/nginx/html/ui/iam/ui
COPY --from=build /workspace/apps/iam-ui/dist-wc /usr/share/nginx/html/ui/iam/wc
COPY apps/iam-ui/nginx.conf /etc/nginx/nginx.conf
EXPOSE 8080
