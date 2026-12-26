FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json tsconfig.build.json ./
COPY src ./src
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY db ./db
COPY --from=build /app/dist ./dist
# The "node" user. Kubernetes needs the number to prove that it is not root.
USER 1000
EXPOSE 5000
CMD ["node", "dist/server.js"]
