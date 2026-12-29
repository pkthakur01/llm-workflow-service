FROM node:24-slim
WORKDIR /app
COPY --chown=node:node package.json server.ts workflow.ts ./
USER node
EXPOSE 8080
CMD ["npm","start"]
