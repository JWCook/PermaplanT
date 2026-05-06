# Self-Hosting PermaplanT

This guide covers running PermaplanT on your own infrastructure using Docker Compose.

## Prerequisites

- Docker 24+ and Docker Compose v2
- A domain name or static IP address (for production; localhost works for evaluation)
- (Optional) An existing [Nextcloud](https://nextcloud.com/) instance for file/calendar integration

## Services

The Compose stack includes:

| Service    | Default port | Description                  |
| ---------- | ------------ | ---------------------------- |
| `db`       | (internal)   | PostgreSQL 15 with PostGIS   |
| `backend`  | 8080         | Rust/Actix-web REST API      |
| `frontend` | 5173         | React SPA served by nginx    |
| `keycloak` | 8180         | Identity & Access Management |

Nextcloud is **not** included — you bring your own or skip it.

## Quick Start

```sh
# 1. Clone the repository
git clone https://github.com/ElektraInitiative/PermaplanT.git
cd PermaplanT

# 2. Create your environment file
cp .env.example .env

# 3. Edit .env and set all required values (see reference below)
$EDITOR .env

# 4. Build and start
docker compose up --build -d

# 5. Follow the Keycloak setup steps below, then open the app
open http://localhost:5173
```

## Environment Variable Reference

| Variable                  | Required | Default        | Description                                      |
| ------------------------- | -------- | -------------- | ------------------------------------------------ |
| `POSTGRES_PASSWORD`       | yes      | —              | PostgreSQL password                              |
| `POSTGRES_USER`           | no       | `permaplant`   | PostgreSQL username                              |
| `POSTGRES_DB`             | no       | `permaplant`   | PostgreSQL database name                         |
| `KEYCLOAK_ADMIN_PASSWORD` | yes      | —              | Keycloak admin console password                  |
| `KEYCLOAK_ADMIN`          | no       | `admin`        | Keycloak admin username                          |
| `AUTH_DISCOVERY_URI`      | yes      | —              | Keycloak realm OIDC discovery URL (see below)    |
| `AUTH_CLIENT_ID`          | yes      | —              | Keycloak client ID                               |
| `CORS_ALLOWED_ORIGINS`    | yes      | —              | Comma-separated list of allowed frontend origins |
| `BASE_API_URL`            | yes      | —              | URL the browser uses to reach the backend        |
| `NEXTCLOUD_URI`           | no       | (empty)        | URL of your Nextcloud instance                   |
| `RUST_LOG`                | no       | `backend=info` | Backend log level                                |
| `BACKEND_PORT`            | no       | `8080`         | Host port for the backend                        |
| `FRONTEND_PORT`           | no       | `5173`         | Host port for the frontend                       |
| `KEYCLOAK_PORT`           | no       | `8180`         | Host port for Keycloak                           |

## Keycloak Setup (Manual)

Keycloak must be configured before the application is usable. Do this after the stack is running.

### 1. Log in to the Admin Console

Open `http://localhost:8180` (or your configured port) and sign in with the admin credentials from your `.env`.

### 2. Create the realm

1. Click the realm dropdown (top-left, shows "Keycloak") → **Create Realm**
2. Set **Realm name** to `PermaplanT` (exact capitalisation matters)
3. Click **Create**

### 3. Create the client

1. In the `PermaplanT` realm, go to **Clients** → **Create client**
2. Set **Client ID** to the value you chose for `AUTH_CLIENT_ID` in `.env`
3. Leave **Client type** as `OpenID Connect`
4. Click **Next**
5. Enable **Standard flow** (for browser login)
6. Click **Next** → **Save**
7. On the client's **Settings** tab, set:
   - **Valid redirect URIs**: `http://localhost:5173/*` (adjust to your frontend URL)
   - **Valid post logout redirect URIs**: `http://localhost:5173/*`
   - **Web origins**: `http://localhost:5173` (must match `CORS_ALLOWED_ORIGINS`)
8. Click **Save**

### 4. Create the roles

PermaplanT uses three realm-level roles.

1. Go to **Realm roles** → **Create role**
2. Create each of the following roles:
   - `default-roles-permaplant` — read-only access to public maps
   - `member` — full access (required for creating/editing maps and seeds)
   - `admin` — administrative access

### 5. Create a user

1. Go to **Users** → **Add user**
2. Fill in **Username**, enable **Email verified**
3. Click **Create**
4. On the **Credentials** tab → **Set password** → disable **Temporary**
5. On the **Role mapping** tab → **Assign role** → select `member`

### 6. Update AUTH_DISCOVERY_URI in .env

Set it to:

```
AUTH_DISCOVERY_URI=http://localhost:8180/realms/PermaplanT/.well-known/openid-configuration
```

Then restart the backend:

```sh
docker compose restart backend
```

## Nextcloud OIDC Setup (Optional)

To connect an existing Nextcloud instance so that PermaplanT can use its files, calendar, and task features:

1. In your Nextcloud instance, install the **Social Login** app (Apps → Social Login)
2. Go to **Settings** → **Social Login** → add a custom OpenID Connect provider:
   - **Internal name**: `keycloak`
   - **Title**: `PermaplanT`
   - **Authorize URL**: `http://<keycloak-host>:8180/realms/PermaplanT/protocol/openid-connect/auth`
   - **Token URL**: `http://<keycloak-host>:8180/realms/PermaplanT/protocol/openid-connect/token`
   - **User info URL**: `http://<keycloak-host>:8180/realms/PermaplanT/protocol/openid-connect/userinfo`
   - **Client ID**: same value as `AUTH_CLIENT_ID`
3. Set `NEXTCLOUD_URI` in `.env` to your Nextcloud URL and restart the frontend:
   ```sh
   docker compose restart frontend
   ```

## Putting a Reverse Proxy in Front

For production you should terminate TLS before the services. A minimal Caddy example:

```
permaplant.example.com {
    reverse_proxy /api/* localhost:8080
    reverse_proxy localhost:5173
}

auth.permaplant.example.com {
    reverse_proxy localhost:8180
}
```

When using a reverse proxy, set `BASE_API_URL` to the public API URL and update `CORS_ALLOWED_ORIGINS` and the Keycloak client's redirect URIs accordingly.

## Updating

```sh
git pull
docker compose up --build -d
```

Database migrations run automatically on backend startup.

## Backup

```sh
# Dump the database
docker compose exec db pg_dump -U permaplant permaplant > backup.sql

# Restore
docker compose exec -T db psql -U permaplant permaplant < backup.sql
```
