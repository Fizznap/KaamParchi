FROM node:22-alpine
WORKDIR /app
COPY package.json server.mjs cloud-api.mjs ./
COPY dist ./dist
ENV HOST=0.0.0.0 PORT=8080
USER node
EXPOSE 8080
CMD ["node", "server.mjs"]

