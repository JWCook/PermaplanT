# Stage 1: build the backend binary
FROM rust:1.74-slim-bullseye AS builder
WORKDIR /app

# Install build dependencies (libpq for diesel postgres feature)
RUN apt-get update && apt-get install -y --no-install-recommends \
    libpq-dev \
    pkg-config \
  && rm -rf /var/lib/apt/lists/*

# Install diesel_cli (postgres only) for running migrations at startup
RUN cargo install diesel_cli@2.0.1 --no-default-features --features postgres

COPY . .
RUN cargo build --release

# Stage 2: minimal runtime image
FROM debian:bullseye-slim
WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    libpq5 \
    ca-certificates \
  && rm -rf /var/lib/apt/lists/*

COPY --from=builder /app/target/release/backend ./backend
COPY --from=builder /usr/local/cargo/bin/diesel /usr/local/bin/diesel
COPY migrations ./migrations
COPY docker-entrypoint.sh ./docker-entrypoint.sh
RUN chmod +x ./docker-entrypoint.sh

EXPOSE 8080
ENTRYPOINT ["./docker-entrypoint.sh"]
