FROM node:24-bookworm-slim AS web
WORKDIR /app/frontend
RUN npm install -g pnpm@10.17.1
COPY frontend/package.json frontend/pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY frontend/ ./
RUN pnpm build

FROM golang:1.26-bookworm AS server
WORKDIR /app
COPY backend/ ./
COPY --from=web /app/backend/dist ./dist
RUN go test ./... && CGO_ENABLED=0 go build -trimpath -o /briefly .

FROM gcr.io/distroless/static-debian12:nonroot
COPY --from=server /briefly /briefly
EXPOSE 8080
ENTRYPOINT ["/briefly"]
