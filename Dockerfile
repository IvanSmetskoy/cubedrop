FROM node:20-alpine
RUN apk add --no-cache python3 make g++
WORKDIR /app
RUN npm init -y && npm install better-sqlite3
COPY server.js index.html manifest.json sw.js ./
RUN mkdir -p /data
EXPOSE 8080
CMD ["node", "server.js"]
