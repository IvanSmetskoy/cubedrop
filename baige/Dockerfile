FROM node:20-alpine
WORKDIR /app
COPY server.js index.html ./
COPY models/ ./models/
EXPOSE 8081
CMD ["node", "server.js"]
