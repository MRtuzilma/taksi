FROM node:22-alpine
WORKDIR /app
COPY . .
RUN mkdir -p /app/malumot /app/xarita && chown -R node /app/malumot /app/xarita
USER node
EXPOSE 8080
CMD ["node","server.js"]
